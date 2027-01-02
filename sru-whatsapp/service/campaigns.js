import {mayChat} from '../lib/config.js';
import {FILTERS, MAY_WRITE, where} from './audience.js';
import {found, is, pick, Refused} from './check.js';
import {BRAKE} from './meta.js';
import {valuesOf} from './outbox.js';
import {isQuiet} from './preferences.js';
import {messageFrom, neededBy, VARIABLES} from './templates.js';
import {waNumber} from './people.js';

/** What counts as a result of a campaign. */
export const GOALS = ['reply', 'estimate', 'application', 'counsellor'];
const TRIES = 4;
const REPEAT = {daily: '1 day', weekly: '7 days', monthly: '1 month'};
/** Where each personal detail is kept, to count beforehand who doesn't have it. */
const HAS = {
  student_name: `c.name IS NOT NULL`, course_name: `c.programme IS NOT NULL`, course_short: `c.programme IS NOT NULL`, application_id: `c.application_id IS NOT NULL`,
  scholarship_amount: `coalesce((c.scholarship->>'percent')::numeric, 0) > 0`, semester_fee: `c.scholarship ? 'sem1'`, counsellor_name: `c.counsellor_name IS NOT NULL`,
};

const variable = (name, value) => pick(value, {use: is.oneOf(...Object.keys(VARIABLES)), text: is.text({most: 200, empty: true}), otherwise: is.text({most: 100, empty: true})});
export const variables = (name, value) => Object.fromEntries(Object.entries(value || {}).slice(0, 40).filter(([key]) => /^\w{1,60}$/.test(key)).map(([key, one]) => [key, variable(key, one)]));

/** One student's details under the template's own names. What staff typed for everyone comes first, then the student's own. */
export function detailsFor(content, chosen, contact, settings) {
  const own = valuesOf(contact, settings);
  return Object.fromEntries(neededBy(content).map((name) => {
    const {use, text, otherwise} = chosen?.[name] || {};
    return [name, text || own[use || name] || otherwise || null];
  }));
}

const AUDIENCE = is.object({segment_id: is.whole({low: 1, empty: true}), filters: is.object(FILTERS)});
const FIELDS = {
  name: is.text({most: 120}), template_id: is.whole({low: 1, empty: true}), media_id: is.whole({low: 1, empty: true}), variables, audience: AUDIENCE,
  send_at: is.time(), repeats: is.oneOf(null, 'daily', 'weekly', 'monthly'), repeat_until: is.time(), spend_limit: is.amount, goal: is.oneOf(null, ...GOALS),
};

const COUNTS = `count(r.contact_id) AS total, count(*) FILTER (WHERE r.status = 'pending') AS pending, count(*) FILTER (WHERE r.status = 'sending') AS sending,
  count(*) FILTER (WHERE r.status IN ('sent', 'delivered', 'read')) AS sent, count(*) FILTER (WHERE r.status IN ('delivered', 'read')) AS delivered, count(*) FILTER (WHERE r.status = 'read') AS read,
  count(*) FILTER (WHERE r.status IN ('failed', 'unknown')) AS failed, count(*) FILTER (WHERE r.status = 'skipped') AS skipped, count(r.replied_at) AS replied, count(r.converted_at) AS converted`;

export function createCampaigns({db, config, canSend, prefs, money, templates, outbox, log}) {
  const one = async (id) => found(await db.one('SELECT * FROM campaigns WHERE id = $1', [id]), 'This campaign');
  const only = (campaign, states, doing) => { if (!states.includes(campaign.status)) throw new Refused(409, `A campaign that is ${campaign.status} can’t be ${doing}.`); };

  async function filtersOf({audience}) {
    if (!audience?.segment_id) return audience?.filters || null;
    const segment = await db.one('SELECT filters FROM segments WHERE id = $1', [audience.segment_id]);
    if (!segment) throw new Refused(422, 'The segment of this campaign no longer exists.', {field: 'audience'});
    return segment.filters;
  }

  /** Who of the audience gets the message, and why the others don't. */
  async function count(campaign, content, settings) {
    const filters = await filtersOf(campaign);
    if (!filters) throw new Refused(422, 'Choose who gets this campaign.', {field: 'audience'});
    const {sql, values} = where(filters);
    const absent = [];
    for (const name of neededBy(content)) {
      const {use, text, otherwise} = campaign.variables?.[name] || {};
      if (text || otherwise) continue;
      const source = use || name;
      if (HAS[source]) absent.push([name, `NOT coalesce(${HAS[source]}, false)`]);
      else if (!valuesOf({}, settings)[source]) throw new Refused(422, source === 'payment_link' ? 'Add the university’s payment page in Settings first.' : `Say what “${name}” should be.`, {field: 'variables', variable: name});
    }
    const testers = !config.mock && !config.everyone ? ` AND c.wa_id = ANY($${values.push([...config.testers])})` : '';
    const ready = `${MAY_WRITE}${testers}`;
    const lacks = absent.length ? `(${absent.map(([, test]) => test).join(' OR ')})` : 'false';
    const row = await db.one(`SELECT count(*) AS total, count(*) FILTER (WHERE ${ready} AND NOT ${lacks}) AS recipients, count(*) FILTER (WHERE ${ready} AND ${lacks}) AS missing_details,
      count(*) FILTER (WHERE c.consent = 'unknown') AS no_consent, count(*) FILTER (WHERE c.consent IN ('refused', 'withdrawn')) AS opted_out,
      count(*) FILTER (WHERE c.consent = 'granted' AND c.stage IN ('do_not_contact', 'rejected', 'lost')) AS closed
      ${absent.map(([name, test], index) => `, count(*) FILTER (WHERE ${ready} AND ${test}) AS lack_${index}`).join('')} FROM contacts c WHERE ${sql}`, values);
    const lacking = Object.fromEntries(absent.map(([name], index) => [name, row[`lack_${index}`]]).filter(([, number]) => number));
    absent.forEach((_, index) => delete row[`lack_${index}`]);
    return {...row, lacking, testing: Boolean(testers), sql, values, ready};
  }

  /** What stops this campaign from starting, in words for staff. */
  function problems({campaign, template, size, cost, budget, rate}) {
    const list = [];
    if (!canSend) list.push('WhatsApp is not connected yet.');
    if (template.status !== 'APPROVED') list.push('Meta has not approved this template yet.');
    if (!size.recipients) list.push('Nobody in this audience can get the message.');
    if (rate > 0 && !budget.monthlyBudget) list.push('No monthly budget is set. Paid campaigns can start once a budget is saved in Billing.');
    else if (cost > budget.left) list.push(`The estimate of ₹${cost.toFixed(2)} is more than what is left of this month’s budget (₹${budget.left.toFixed(2)}).`);
    const limit = Math.min(...[campaign.spend_limit, budget.campaignLimit || null].filter((value) => value !== null && value !== undefined), Infinity);
    if (cost > limit) list.push(`The estimate of ₹${cost.toFixed(2)} is more than this campaign may cost (₹${Number(limit).toFixed(2)}).`);
    return list;
  }

  async function estimateOf(campaign) {
    if (!campaign.template_id) throw new Refused(422, 'Choose a template first.', {field: 'template_id'});
    const template = await templates.get(campaign.template_id);
    const settings = await prefs.get();
    const [size, rate, budget, room] = await Promise.all([count(campaign, template.content, settings), money.rate(template.category), money.budget(), money.room()]);
    const {sql, values, ready, ...shown} = size;
    const cost = Math.round(size.recipients * rate * 100) / 100;
    return {
      ...shown, category: template.category, rate, cost, rates: {from: settings.ratesFrom, checked: settings.ratesCheckedOn}, budget, room,
      days: Math.max(1, Math.ceil(size.recipients / Math.max(1, room.most))), minutes: Math.ceil(size.recipients / settings.sendRate / 60),
      problems: problems({campaign, template, size, cost, budget, rate}), at: new Date().toISOString(),
    };
  }

  const campaigns = {
    one,
    async list({status = null, search = null, page = 1, size = 30} = {}) {
      const rows = await db.q(`SELECT c.id, c.name, c.category, c.status, c.note, c.send_at, c.repeats, c.goal, c.parent_id, c.created_by, c.created_at, c.started_at, c.finished_at, c.estimate, t.name AS template, t.language, s.*,
          (SELECT coalesce(sum(cost), 0) FROM messages m WHERE m.campaign_id = c.id) AS cost, count(*) OVER () AS found
        FROM campaigns c LEFT JOIN templates t ON t.id = c.template_id CROSS JOIN LATERAL (SELECT ${COUNTS} FROM campaign_recipients r WHERE r.campaign_id = c.id) s
        WHERE ($1::text[] IS NULL OR c.status = ANY($1)) AND ($2::text IS NULL OR c.name ILIKE '%' || $2 || '%') ORDER BY c.id DESC LIMIT $3 OFFSET $4`,
      [status, search?.replace(/[\\%_]/g, '\\$&') || null, size, (page - 1) * size]);
      return {items: rows.map(({found: _, ...row}) => row), total: rows[0]?.found ?? 0, page, size};
    },

    async get(id) {
      const campaign = await one(id);
      const [counts, cost, reasons, template] = await Promise.all([
        db.one(`SELECT ${COUNTS} FROM campaign_recipients r WHERE r.campaign_id = $1`, [id]),
        db.one('SELECT coalesce(sum(cost), 0) AS cost FROM messages WHERE campaign_id = $1', [id]),
        db.q(`SELECT status, reason, count(*) AS count FROM campaign_recipients WHERE campaign_id = $1 AND reason IS NOT NULL GROUP BY 1, 2 ORDER BY 3 DESC LIMIT 20`, [id]),
        campaign.template_id ? templates.get(campaign.template_id).catch(() => null) : null,
      ]);
      return {...campaign, ...counts, ...cost, reasons, template};
    },

    async create(body, actor) {
      const given = pick(body, FIELDS, ['name']);
      if (given.template_id) await templates.get(given.template_id);
      const row = await db.one('INSERT INTO campaigns (name, created_by) VALUES ($1, $2) RETURNING id', [given.name, actor]);
      return campaigns.change(row.id, given, true);
    },

    async change(id, body, clean = false) {
      const before = await one(id);
      only(before, ['draft'], 'changed');
      const given = clean ? body : pick(body, FIELDS);
      const next = {...before, ...given};
      if (next.template_id) next.category = (await templates.get(next.template_id)).category;
      await db.q(`UPDATE campaigns SET name = $2, template_id = $3, media_id = $4, variables = $5, audience = $6, send_at = $7, repeats = $8, repeat_until = $9, spend_limit = $10, goal = $11, category = $12, updated_at = now() WHERE id = $1`,
        [id, next.name, next.template_id || null, next.media_id || null, next.variables || {}, next.audience || {}, next.send_at, next.repeats, next.repeat_until, next.spend_limit, next.goal, next.category]);
      return campaigns.get(id);
    },

    async duplicate(id, actor) {
      const row = await one(id);
      const copy = await db.one(`INSERT INTO campaigns (name, category, template_id, media_id, variables, audience, spend_limit, goal, created_by)
        SELECT left('Copy of ' || name, 120), category, template_id, media_id, variables, audience, spend_limit, goal, $2 FROM campaigns WHERE id = $1 RETURNING id`, [row.id, actor]);
      return campaigns.get(copy.id);
    },

    async remove(id) {
      only(await one(id), ['draft'], 'deleted');
      await db.q('DELETE FROM campaigns WHERE id = $1', [id]);
    },

    estimate: async (id) => estimateOf(await one(id)),

    /** How the message looks for a few real students of the audience, and for whom a detail is missing. */
    async preview(id) {
      const campaign = await one(id);
      if (!campaign.template_id) throw new Refused(422, 'Choose a template first.', {field: 'template_id'});
      const [template, settings, filters] = [await templates.get(campaign.template_id), await prefs.get(), await filtersOf(campaign)];
      const {sql, values} = where(filters || {});
      const people = filters ? await db.q(`SELECT c.* FROM contacts c WHERE ${MAY_WRITE} AND ${sql} ORDER BY c.id LIMIT 5`, values) : [];
      return people.map((contact) => {
        const result = messageFrom(template, detailsFor(template.content, campaign.variables, contact, settings), {});
        return {contact: {id: contact.id, name: contact.name || contact.profile_name, wa_id: contact.wa_id}, missing: result.missing || [], shown: result.message?.shown || null};
      });
    },

    /** One real message to a number of the team, before anyone else gets it. */
    async test(id, body, actor) {
      const campaign = await one(id);
      const waId = waNumber(pick(body, {phone: is.text({most: 30})}, ['phone']).phone);
      if (!waId) throw new Refused(422, 'This is not a full mobile number.', {field: 'phone'});
      if (!campaign.template_id) throw new Refused(422, 'Choose a template first.', {field: 'template_id'});
      const template = await templates.get(campaign.template_id);
      if (!canSend) throw new Refused(409, 'WhatsApp is not connected yet.');
      if (template.status !== 'APPROVED') throw new Refused(409, 'Meta has to approve the template before a test can be sent.');
      if (!config.mock && !mayChat(config, waId)) throw new Refused(422, 'While testing, messages can go only to the test numbers.', {field: 'phone'});
      const settings = await prefs.get();
      const contact = await db.one(`INSERT INTO contacts (wa_id, source) VALUES ($1, 'manual') ON CONFLICT (wa_id) DO UPDATE SET updated_at = now() RETURNING *`, [waId]);
      if (['refused', 'withdrawn'].includes(contact.consent)) throw new Refused(409, 'This number has asked for no messages.', {field: 'phone'});
      const samples = Object.fromEntries(neededBy(template.content).map((name) => [name, template.content.samples?.[name] || VARIABLES[name]?.[1] || 'Example']));
      const own = detailsFor(template.content, campaign.variables, contact, settings);
      const content = withMedia(template.content, campaign.media_id);
      const {message} = messageFrom({...template, content}, Object.fromEntries(Object.keys(samples).map((name) => [name, own[name] || samples[name]])), await templates.files(content));
      const row = await outbox.write(db, contact.id, {message, author: 'staff', actor, category: template.category.toLowerCase(), media: content.header?.media_id || null});
      const {outcome, reason} = await outbox.deliver(row.id);
      if (outcome !== 'sent') throw new Refused(502, `The test was not sent: ${reason || 'WhatsApp did not answer.'}`);
      return {sent: true};
    },

    /**
     * The Super Admin has seen the number of students and the estimated cost and agrees to both. If either has grown
     * since, they have to look again. Only from here on can anything be sent.
     */
    async confirm(id, body, actor) {
      const campaign = await one(id);
      only(campaign, ['draft'], 'sent');
      const agreed = pick(body, {recipients: is.whole(), cost: is.amount, send_at: is.time({future: true}), agree: is.flag}, ['recipients', 'cost', 'agree']);
      if (!agreed.agree) throw new Refused(422, 'Confirm the number of students and the cost first.');
      const estimate = await estimateOf(campaign);
      if (estimate.problems.length) throw new Refused(409, estimate.problems[0], {problems: estimate.problems});
      if (estimate.recipients > agreed.recipients || estimate.cost > agreed.cost + 0.01) throw new Refused(409, 'The audience or the cost has changed. Please check the new estimate.', {estimate});
      const at = agreed.send_at || campaign.send_at || new Date();
      if (campaign.repeats && !campaign.repeat_until) throw new Refused(422, 'Choose until when this campaign repeats.', {field: 'repeat_until'});
      const template = await templates.get(campaign.template_id);
      const content = withMedia(template.content, campaign.media_id);
      const row = await db.one(`UPDATE campaigns SET status = 'scheduled', note = NULL, send_at = $2, estimate = $3, content = $4, confirmed_by = $5, confirmed_at = now(), updated_at = now() WHERE id = $1 AND status = 'draft' RETURNING id`,
        [id, at, estimate, {name: template.name, language: template.language, category: template.category, content}, actor]);
      if (!row) throw new Refused(409, 'This campaign was already confirmed.');
      log('campaign_confirmed', {campaign: id, recipients: estimate.recipients});
      return campaigns.get(id);
    },

    async pause(id, note = 'Paused by staff') {
      const row = await db.one(`UPDATE campaigns SET status = 'paused', note = $2, updated_at = now() WHERE id = $1 AND status IN ('scheduled', 'preparing', 'running') RETURNING id`, [id, note]);
      if (!row) only(await one(id), [], 'paused');
      return campaigns.get(id);
    },
    async resume(id) {
      const campaign = await one(id);
      only(campaign, ['paused'], 'resumed');
      const template = await templates.get(campaign.template_id);
      if (template.status !== 'APPROVED') throw new Refused(409, 'Meta has paused or withdrawn this template.');
      await db.q(`UPDATE campaigns SET status = CASE WHEN started_at IS NULL THEN 'scheduled' ELSE 'running' END, note = NULL, updated_at = now() WHERE id = $1`, [id]);
      return campaigns.get(id);
    },
    async cancel(id) {
      const campaign = await one(id);
      only(campaign, ['scheduled', 'preparing', 'running', 'paused'], 'cancelled');
      await db.tx(async (t) => {
        await t.q(`UPDATE campaigns SET status = 'cancelled', note = NULL, finished_at = now(), updated_at = now() WHERE id = $1`, [id]);
        await t.q(`UPDATE campaign_recipients SET status = 'skipped', reason = 'cancelled' WHERE campaign_id = $1 AND status = 'pending'`, [id]);
        await t.q(`UPDATE campaigns SET status = 'cancelled', finished_at = now() WHERE parent_id = $1 AND status = 'scheduled'`, [id]);
      });
      return campaigns.get(id);
    },

    recipients: (id, {status = null, replied = false, page = 1, size = 50, all = false} = {}) => db.q(`SELECT c.id, c.name, c.profile_name, c.wa_id, c.programme, r.status, r.reason, r.attempts, r.sent_at, m.delivered_at, m.read_at, r.replied_at, r.converted_at,
        m.error, m.cost, count(*) OVER () AS found FROM campaign_recipients r JOIN contacts c ON c.id = r.contact_id LEFT JOIN messages m ON m.id = r.message_id
      WHERE r.campaign_id = $1 AND ($2::text[] IS NULL OR r.status = ANY($2)) AND (NOT $3 OR r.replied_at IS NOT NULL) ORDER BY r.contact_id LIMIT $4 OFFSET $5`,
    [id, status, replied, all ? 200_000 : size, all ? 0 : (page - 1) * size]),

    // ---- The sender. Only one server at a time runs these. ----

    /** Turns campaigns whose time has come into their list of students. */
    async begin() {
      const due = await db.q(`SELECT * FROM campaigns WHERE status = 'scheduled' AND send_at <= now() ORDER BY send_at LIMIT 5`);
      for (const campaign of due) {
        try {
          const estimate = await estimateOf(campaign); // things may have changed since it was confirmed
          if (estimate.problems.length) {
            await campaigns.pause(campaign.id, estimate.problems[0]);
            continue;
          }
          const size = await count(campaign, campaign.content.content, await prefs.get());
          await db.tx(async (t) => {
            await t.q(`INSERT INTO campaign_recipients (campaign_id, contact_id) SELECT ${Number(campaign.id)}, c.id FROM contacts c WHERE ${size.ready} AND ${size.sql} ON CONFLICT DO NOTHING`, size.values);
            await t.q(`UPDATE campaigns SET status = 'running', started_at = coalesce(started_at, now()), updated_at = now() WHERE id = $1`, [campaign.id]);
            if (campaign.repeats) {
              await t.q(`INSERT INTO campaigns (name, category, template_id, content, media_id, variables, audience, status, send_at, repeats, repeat_until, parent_id, spend_limit, goal, estimate, confirmed_by, confirmed_at, created_by)
                SELECT name, category, template_id, content, media_id, variables, audience, 'scheduled', send_at + $2::interval, repeats, repeat_until, coalesce(parent_id, id), spend_limit, goal, estimate, confirmed_by, confirmed_at, created_by
                FROM campaigns WHERE id = $1 AND send_at + $2::interval <= repeat_until`, [campaign.id, REPEAT[campaign.repeats]]);
            }
          });
          log('campaign_started', {campaign: campaign.id});
        } catch (error) {
          log('campaign_not_started', {campaign: campaign.id, reason: error.code || error.name});
          await campaigns.pause(campaign.id, error instanceof Refused ? error.message : 'The list of students could not be made. Resume to try again.').catch(() => {});
        }
      }
      return due.length;
    },

    /** Sends the next few messages. Gives back how many were tried. */
    async step(most) {
      const settings = await prefs.get();
      const running = await db.q(`SELECT c.*, t.status AS template_status FROM campaigns c LEFT JOIN templates t ON t.id = c.template_id WHERE c.status = 'running' ORDER BY c.started_at LIMIT 10`);
      if (!running.length || isQuiet(settings)) return 0;
      const room = await money.room();
      let left = Math.min(most, room.left);
      let tried = 0;
      for (const [index, campaign] of running.entries()) {
        if (campaign.template_status !== 'APPROVED') {
          await campaigns.pause(campaign.id, 'Meta has paused or withdrawn this template.');
          continue;
        }
        const share = Math.ceil(left / (running.length - index));
        if (share < 1) break;
        const rate = await money.rate(campaign.category);
        const budget = await money.budget();
        const spent = (await db.one('SELECT coalesce(sum(cost), 0) AS cost FROM messages WHERE campaign_id = $1', [campaign.id])).cost;
        const own = Math.min(campaign.spend_limit ?? Infinity, budget.campaignLimit || Infinity) - spent;
        const afford = rate > 0 ? Math.floor((Math.min(budget.left, own) + 1e-9) / rate) : Infinity;
        if (afford < 1) {
          await campaigns.pause(campaign.id, budget.left < rate ? 'This month’s budget is used up.' : 'This campaign has reached its spending limit.');
          continue;
        }
        const taken = await db.q(`UPDATE campaign_recipients r SET status = 'sending', attempts = attempts + 1, next_at = now() FROM (SELECT contact_id FROM campaign_recipients
            WHERE campaign_id = $1 AND status = 'pending' AND next_at <= now() ORDER BY next_at, contact_id LIMIT $2 FOR UPDATE SKIP LOCKED) n
          WHERE r.campaign_id = $1 AND r.contact_id = n.contact_id RETURNING r.contact_id, r.attempts`, [campaign.id, Math.min(share, afford)]);
        if (!taken.length) {
          await finish(campaign.id);
          continue;
        }
        left -= taken.length;
        tried += taken.length;
        const files = await templates.files(campaign.content.content).catch((error) => error);
        if (files instanceof Error) {
          await db.q(`UPDATE campaign_recipients SET status = 'pending', attempts = attempts - 1 WHERE campaign_id = $1 AND contact_id = ANY($2)`, [campaign.id, taken.map((each) => each.contact_id)]);
          await campaigns.pause(campaign.id, files.message);
          continue;
        }
        const people = new Map((await db.q('SELECT * FROM contacts WHERE id = ANY($1)', [taken.map((each) => each.contact_id)])).map((contact) => [contact.id, contact]));
        await Promise.all(taken.map((each) => sendOne(campaign, people.get(each.contact_id), each.attempts, {settings, files, rate})
          .catch((error) => log('campaign_send_error', {campaign: campaign.id, reason: error.code || error.name}))));
      }
      return tried;
    },

    /** Puts back what a stopped server had taken but not sent. A message that may have gone out is never repeated. */
    recover: () => db.q(`WITH stuck AS (SELECT r.campaign_id, r.contact_id, r.message_id FROM campaign_recipients r LEFT JOIN messages m ON m.id = r.message_id
        WHERE r.status = 'sending' AND r.next_at < now() - interval '3 minutes' AND (m.id IS NULL OR m.status = 'queued')),
      dropped AS (UPDATE messages SET status = 'cancelled', error = 'The server restarted before this was sent.' WHERE id IN (SELECT message_id FROM stuck))
      UPDATE campaign_recipients r SET status = 'pending', message_id = NULL FROM stuck WHERE r.campaign_id = stuck.campaign_id AND r.contact_id = stuck.contact_id RETURNING r.contact_id`),
  };

  const withMedia = (content, mediaId) => (mediaId && content.header && content.header.type !== 'text' ? {...content, header: {...content.header, media_id: mediaId}} : content);

  async function sendOne(campaign, contact, attempt, {settings, files, rate}) {
    const settle = (status, reason, next = null) => db.q(`UPDATE campaign_recipients SET status = $3, reason = $4, next_at = coalesce($5, next_at), sent_at = CASE WHEN $3 = 'sent' THEN coalesce(sent_at, now()) ELSE sent_at END
      WHERE campaign_id = $1 AND contact_id = $2 AND status = 'sending'`, [campaign.id, contact.id, status, reason, next]);
    // Consent can have changed since the list was made
    if (contact.consent !== 'granted' || ['do_not_contact', 'rejected', 'lost'].includes(contact.stage)) return settle('skipped', contact.consent === 'granted' ? 'closed' : 'opted_out');
    const {content} = campaign.content;
    const made = messageFrom(campaign.content, detailsFor(content, campaign.variables, contact, settings), files);
    if (made.missing) return settle('skipped', `missing:${made.missing.join(',')}`);
    const row = await db.tx(async (t) => {
      const message = await outbox.write(t, contact.id, {message: made.message, author: 'campaign', actor: campaign.confirmed_by, ref: `c-${campaign.id}-${contact.id}-${attempt}`, campaign: campaign.id,
        category: campaign.category.toLowerCase(), media: content.header?.media_id || null});
      if (message) await t.q('UPDATE campaign_recipients SET message_id = $3 WHERE campaign_id = $1 AND contact_id = $2', [campaign.id, contact.id, message.id]);
      return message;
    });
    if (!row) return settle('unknown', 'unconfirmed');
    const {outcome, code, reason} = await outbox.deliver(row.id);
    if (outcome === 'sent') {
      await db.q('UPDATE messages SET cost = coalesce(cost, $2) WHERE id = $1', [row.id, rate]);
      return settle('sent', null);
    }
    if (outcome === 'lost') return null; // Meta's report will tell, or it is marked as unconfirmed
    await db.q(`UPDATE messages SET status = CASE WHEN status = 'queued' THEN 'failed' ELSE status END WHERE id = $1`, [row.id]);
    if (BRAKE.has(code)) {
      await settle('pending', null, new Date(Date.now() + 60_000));
      await db.q('UPDATE campaign_recipients SET attempts = greatest(0, attempts - 1), message_id = NULL WHERE campaign_id = $1 AND contact_id = $2 AND message_id = $3', [campaign.id, contact.id, row.id]);
      await campaigns.pause(campaign.id, `Meta has stopped campaign messages for now: ${reason || code}`).catch(() => {});
      return null;
    }
    if (outcome === 'busy' && attempt < TRIES) return settle('pending', String(code || 'busy'), new Date(Date.now() + 60_000 * 2 ** (attempt - 1) * (config.mock ? 0.02 : 1)));
    return settle('failed', String(code || 'refused'));
  }

  const finish = (id) => db.q(`UPDATE campaigns SET status = 'completed', finished_at = now(), updated_at = now() WHERE id = $1 AND status = 'running'
    AND NOT EXISTS (SELECT FROM campaign_recipients WHERE campaign_id = $1 AND status IN ('pending', 'sending'))`, [id]);

  return campaigns;
}
