import {Hono} from 'hono';
import {bodyLimit} from 'hono/body-limit';
import {cors} from 'hono/cors';
import {filtersFrom, sizeOf} from './audience.js';
import {TRIGGERS} from './automations.js';
import {GOALS} from './campaigns.js';
import {found, is, period, pick, Refused, rowId} from './check.js';
import {COLUMNS, EXPORT} from './contacts.js';
import {MAX_UPLOAD} from './media.js';
import {writeTable} from './sheets.js';
import {ACTIONS, VARIABLES} from './templates.js';

const SECURE = {
  'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'x-robots-tag': 'noindex, nofollow', 'cache-control': 'no-store',
  'content-security-policy': `default-src 'none'; frame-ancestors 'none'; sandbox`, 'strict-transport-security': 'max-age=31536000',
};
// What a browser may show from a student. Anything else, such as a web page or an SVG with a script, is only a download.
const SHOWN = /^(?:image\/(?:jpeg|png|webp|gif)|application\/pdf|(?:audio|video)\/[\w.+-]+)(?:;.*)?$/;
const READS = 900; // requests a minute for one person. An open inbox asks about every four seconds.
const WRITES = 240;
const EXPORTS = 10;
const CAMPAIGN = ['draft', 'scheduled', 'preparing', 'running', 'paused', 'completed', 'cancelled', 'failed'];
const TIME = new Intl.DateTimeFormat('en-GB', {timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short'});
const time = (value) => (value ? TIME.format(new Date(value)) : null);

const listOf = (text, allowed) => {
  const all = String(text || '').split(',').filter((one) => allowed.includes(one));
  return all.length ? all : null;
};
const pageOf = (query) => ({page: Math.min(10_000, Math.max(1, Number.parseInt(query.page, 10) || 1)), size: Math.min(100, Math.max(1, Number.parseInt(query.size, 10) || 50))});

/**
 * Everything that is reachable over the web: Meta's webhook, the health check, and the management API of the CRM's
 * WhatsApp Business section. Every address under /manage needs the sign-in of a Super Admin, which SRU Buddy checks.
 */
export function createApp(parts) {
  const {config, missing, canReceive, canSend, db, inbound, access, audit, inbox, contacts, segments, templates, media, campaigns, automations, reports, prefs, money, crm, jobs, system, log} = parts;
  const app = new Hono();

  app.use('*', async (c, next) => {
    await next();
    for (const [name, value] of Object.entries(SECURE)) if (!c.res.headers.has(name)) c.res.headers.set(name, value);
  });
  app.onError((error, c) => {
    if (error instanceof Refused) return c.json({error: error.message, ...error.more}, error.status);
    if (error instanceof SyntaxError) return c.json({error: 'The request is not complete.'}, 400);
    log('request_failed', {path: c.req.routePath, reason: error.code || error.name});
    return c.json({error: 'Something went wrong here. Please try again.'}, 500);
  });
  app.notFound((c) => c.json({error: 'There is nothing at this address.'}, 404));

  app.get('/', (c) => c.json({service: 'SRU Buddy from SR University on WhatsApp'}));
  app.get('/health', async (c) => {
    const state = await system.alive();
    return c.json(state, state.status === 'down' ? 503 : 200);
  });
  for (const path of ['/webhook', '/api/whatsapp']) {
    app.get(path, (c) => inbound.GET(c.req.raw));
    app.post(path, (c) => inbound.POST(c.req.raw));
  }

  // ---- The CRM's side ----

  const manage = new Hono();
  manage.use('*', cors({
    origin: (origin) => (config.origins.includes(origin) ? origin : null), allowMethods: ['GET', 'POST', 'PATCH', 'DELETE'],
    allowHeaders: ['x-admin-key', 'content-type', 'x-file-name'], exposeHeaders: ['content-disposition'], maxAge: 7200,
  }));

  const counts = new Map();
  /** Keeps one person, or a stolen sign-in, from overloading the service or emptying the CRM. */
  function allow(actor, kind, most) {
    const minute = Math.floor(Date.now() / 60_000);
    const key = `${kind}:${actor}`;
    const now = counts.get(key);
    const count = now?.minute === minute ? now.count + 1 : 1;
    counts.set(key, {minute, count});
    if (counts.size > 2000) for (const [each, one] of counts) if (one.minute !== minute) counts.delete(each);
    if (count > most) throw new Refused(429, 'That was a lot at once. Please wait a minute.');
  }

  manage.use('*', async (c, next) => {
    const address = (c.req.header('x-forwarded-for') || '').split(',')[0].trim();
    let person;
    try {
      person = await access(c.req.header('x-admin-key'), address);
    } catch (error) {
      if (error.status === 403) await audit('Signed in without Super Admin access', 'access.refused', null, {path: c.req.path.replace(/\d+/g, ':id').slice(0, 120)}, 'refused').catch(() => {});
      throw error;
    }
    allow(person.actor, c.req.method === 'GET' ? 'read' : 'write', c.req.method === 'GET' ? READS : WRITES);
    c.set('actor', person.actor);
    c.set('token', person.token);
    return next();
  });
  const small = bodyLimit({maxSize: 1_048_576, onError: () => { throw new Refused(413, 'This is too large.'); }});
  const large = bodyLimit({maxSize: MAX_UPLOAD, onError: () => { throw new Refused(413, 'This file is too large. WhatsApp takes at most 16 MB.'); }});

  const read = (path, work) => manage.get(path, async (c) => c.json(await work(c) ?? {ok: true}));
  /** A request that changes something. Who did what goes into the audit log, also when it was refused. */
  const act = (method, path, action, work, {limit = small, about = () => ({})} = {}) => manage.on(method, path, limit, async (c) => {
    const actor = c.get('actor');
    const target = c.req.param('id') || null;
    try {
      const result = await work(c, {actor, id: target ? rowId(target) : null, body: limit === small ? await bodyOf(c) : null});
      if (action) await audit(actor, action, target ?? result?.id ?? null, about(result, c) || {});
      return c.json(result ?? {ok: true});
    } catch (error) {
      if (action && error instanceof Refused) await audit(actor, action, target, {reason: error.message.slice(0, 200)}, 'refused').catch(() => {});
      throw error;
    }
  });
  const bodyOf = async (c) => {
    const text = await c.req.text();
    return text ? JSON.parse(text) : {};
  };
  const id = (c) => rowId(c.req.param('id'));
  const fileName = (c) => { try { return decodeURIComponent(c.req.header('x-file-name') || ''); } catch { return ''; } };

  /** A download. Every one is noted with the number of rows, because it takes students' details out of the system. */
  async function download(c, name, columns, rows) {
    const format = c.req.query('format') === 'csv' ? 'csv' : 'xlsx';
    const file = await writeTable(format, columns, rows);
    await audit(c.get('actor'), `export.${name}`, c.req.param('id') || null, {rows: rows.length, format});
    const day = new Date().toLocaleDateString('en-CA', {timeZone: 'Asia/Kolkata'});
    return c.body(file.data, 200, {'content-type': file.type, 'content-disposition': `attachment; filename="sru-whatsapp-${name}-${day}.${format}"`});
  }
  const exporting = (c) => allow(c.get('actor'), 'export', EXPORTS);
  const person = (row) => row.name || row.profile_name || null;

  read('/access', (c) => ({actor: c.get('actor')}));
  read('/options', async () => ({
    ...await contacts.options(), variables: VARIABLES, actions: Object.fromEntries(Object.entries(ACTIONS).map(([name, [title]]) => [name, title])), triggers: TRIGGERS, goals: GOALS,
    columns: Object.keys(COLUMNS), can_send: canSend, can_receive: canReceive, mock: config.mock, testing: !config.everyone,
  }));
  read('/pulse', async () => ({...await inbox.pulse(), can_send: canSend}));

  // Reports
  const range = (c, days) => ({...period(c.req.query(), days), unit: c.req.query('unit')});
  read('/overview', (c) => reports.overview(range(c)));
  for (const name of ['series', 'students', 'questions', 'funnel', 'campaigns', 'billing', 'failures']) read(`/reports/${name}`, (c) => reports[name](range(c)));
  read('/reports/answers', (c) => reports.answers({...range(c), topic: c.req.query('topic') || null, sentiment: c.req.query('sentiment') || null, unanswered: c.req.query('unanswered') === 'true', ...pageOf(c.req.query())}));
  const STATES = ['queued', 'sending', 'sent', 'delivered', 'read', 'failed', 'cancelled'];
  const deliveries = (c) => ({...period(c.req.query()), status: listOf(c.req.query('status'), STATES), author: listOf(c.req.query('author'), ['buddy', 'staff', 'campaign', 'automation'])?.[0] || null});
  read('/deliveries', async (c) => {
    const {page, size} = pageOf(c.req.query());
    const rows = await reports.deliveries({...deliveries(c), page, size});
    return {items: rows.slice(0, size), more: rows.length > size, page};
  });
  manage.get('/deliveries/export', async (c) => {
    exporting(c);
    return download(c, 'deliveries', [['Student', person], ['WhatsApp number', (m) => `+${m.wa_id}`], ['From', (m) => m.author], ['Campaign', (m) => m.campaign], ['Status', (m) => m.status], ['Reason', (m) => m.error], ['Category', (m) => m.category],
      ['Estimated cost (₹)', (m) => m.cost], ['Written', (m) => time(m.created_at)], ['Sent', (m) => time(m.sent_at)], ['Delivered', (m) => time(m.delivered_at)], ['Read', (m) => time(m.read_at)]], await reports.deliveries({...deliveries(c), all: true}));
  });
  manage.get('/reports/series/export', async (c) => {
    exporting(c);
    const {items} = await reports.series(range(c));
    return download(c, 'activity', [['From', (d) => d.day], ['Students who wrote', (d) => d.students], ['Messages received', (d) => d.replies], ['Sent', (d) => d.sent], ['Delivered', (d) => d.delivered], ['Read', (d) => d.read], ['Failed', (d) => d.failed], ['New contacts', (d) => d.contacts], ['Estimated cost (₹)', (d) => d.cost]], items);
  });
  manage.get('/reports/campaigns/export', async (c) => {
    exporting(c);
    return download(c, 'campaigns', [['Campaign', (r) => r.name], ['Template', (r) => r.template], ['Language', (r) => r.language], ['Started', (r) => time(r.started_at)], ['Students', (r) => r.total], ['Sent', (r) => r.sent], ['Delivered', (r) => r.delivered], ['Read', (r) => r.read],
      ['Replied', (r) => r.replied], ['Results', (r) => r.converted], ['Failed', (r) => r.failed], ['Left out', (r) => r.skipped], ['Estimated cost (₹)', (r) => r.cost]], await reports.campaigns(range(c)));
  });

  // Inbox
  act('POST', '/inbox', null, (c, {body}) => inbox.list(body));
  read('/chats/:id/messages', (c) => inbox.messages(id(c), {before: c.req.query('before') ? rowId(c.req.query('before')) : null}));
  act('POST', '/chats/:id/seen', null, (c, {id: chat}) => inbox.seen(chat).then(() => null));
  act('POST', '/chats/:id/messages', 'chat.message', (c, {id: chat, body, actor}) => inbox.send(chat, body, actor), {about: (row) => ({kind: row.kind, repeated: Boolean(row.existed)})});
  act('POST', '/chats/:id/suggest', 'chat.suggestion', (c, {id: chat}) => inbox.suggest(chat));
  manage.on('POST', '/chats/:id/control', small, async (c) => {
    const body = await bodyOf(c);
    const result = await inbox.control(id(c), body, c.get('actor'));
    await audit(c.get('actor'), `chat.${body.action}`, c.req.param('id'));
    return c.json(result);
  });
  act('POST', '/chats/:id/notes', 'chat.note', (c, {id: chat, body, actor}) => inbox.note(chat, body, actor));
  act('DELETE', '/notes/:id', 'chat.note_deleted', (c, {id: note}) => inbox.removeNote(note).then(() => null));
  act('POST', '/chats/:id/follow-ups', 'follow_up.planned', (c, {id: chat, body, actor}) => inbox.followUp(chat, body, actor), {about: (row) => ({kind: row.kind})});
  read('/follow-ups', (c) => inbox.followUps({status: listOf(c.req.query('status'), ['pending', 'due', 'done', 'cancelled', 'failed']) || undefined}));
  act('POST', '/follow-ups/:id', 'follow_up.finished', (c, {id: plan, body}) => inbox.finishFollowUp(plan, pick(body, {status: is.oneOf('done', 'cancelled')}, ['status']).status), {about: (row) => ({status: row.status})});
  manage.get('/messages/:id/file', async (c) => {
    const file = await inbox.media(id(c));
    return c.body(file.body, 200, {'content-type': SHOWN.test(file.mime || '') ? file.mime : 'application/octet-stream', ...(file.size && {'content-length': String(file.size)})});
  });
  read('/scheduled', async () => ({
    campaigns: (await campaigns.list({status: ['scheduled'], size: 100})).items, follow_ups: await inbox.followUps({status: ['pending']}), automations: await automations.waiting(),
  }));

  // Contacts
  act('POST', '/contacts/search', null, (c, {body}) => {
    const {filters, ...view} = pick(body, {filters: is.any, page: is.whole({low: 1, high: 100_000}), size: is.whole({low: 1, high: 100}), sort: is.oneOf('recent', 'score', 'name', 'new')});
    return contacts.list(filtersFrom(filters), view);
  });
  act('POST', '/contacts', 'contact.added', (c, {body, actor}) => contacts.add(body, actor));
  act('POST', '/contacts/bulk', 'contact.bulk', (c, {body, actor}) => contacts.bulk(body, actor), {about: (row) => row});
  act('POST', '/contacts/from-crm', 'contact.from_crm', (c, {body, actor}) => contacts.fromCrm(c.get('token'), body, actor), {about: (row) => row});
  manage.on('POST', '/contacts/export', small, async (c) => {
    exporting(c);
    const rows = await contacts.all(filtersFrom((await bodyOf(c)).filters));
    return download(c, 'contacts', EXPORT.map(([title, value]) => [title, /^(?:Last message|Added)$/.test(title) ? (row) => time(value(row)) : value]), rows);
  });
  read('/contacts/:id', (c) => contacts.profile(id(c)));
  act('PATCH', '/contacts/:id', 'contact.changed', (c, {id: contact, body, actor}) => contacts.edit(contact, body, {actor, token: c.get('token')}));
  act('DELETE', '/contacts/:id', 'contact.deleted', (c, {id: contact}) => contacts.remove(contact).then(() => null));
  act('POST', '/contacts/:id/crm', 'contact.linked', async (c, {id: contact}) => {
    const lead = await crm.link(c.get('token'), await contacts.one(contact));
    return {found: Boolean(lead), lead, contact: await contacts.profile(contact)};
  }, {about: (row) => ({found: row.found})});
  read('/contacts/:id/crm', async (c) => {
    const contact = await contacts.one(id(c));
    return contact.lead_id ? found(await crm.history(c.get('token'), contact.lead_id), 'This lead') : {none: true};
  });
  act('POST', '/imports', 'import.uploaded', async (c, {actor}) => contacts.upload(fileName(c) || 'list.csv', Buffer.from(await c.req.arrayBuffer()), actor), {limit: large, about: (row) => ({rows: row.total})});
  act('POST', '/imports/:id/check', null, (c, {id: upload, body}) => contacts.checkImport(upload, body));
  act('POST', '/imports/:id/finish', 'import.finished', (c, {id: upload, body, actor}) => contacts.finishImport(upload, body, actor), {about: ({examples: _, ...row}) => row});
  read('/imports', () => contacts.imports());

  // Segments
  read('/segments', () => segments.list());
  act('POST', '/segments/size', null, (c, {body}) => sizeOf(db, filtersFrom(body.filters)));
  act('POST', '/segments', 'segment.created', (c, {body, actor}) => segments.create(body, actor));
  act('PATCH', '/segments/:id', 'segment.changed', (c, {id: segment, body}) => segments.change(segment, body));
  act('DELETE', '/segments/:id', 'segment.deleted', (c, {id: segment}) => segments.remove(segment).then(() => null));

  // Templates
  read('/templates', (c) => templates.list(c.req.query()));
  act('POST', '/templates', 'template.created', (c, {body, actor}) => templates.create(body, actor));
  act('POST', '/templates/sync', 'template.synced', (c, {actor}) => templates.sync(actor), {about: (row) => row});
  read('/templates/:id', (c) => templates.get(id(c)));
  read('/templates/:id/versions', (c) => templates.versions(id(c)));
  act('PATCH', '/templates/:id', 'template.changed', (c, {id: template, body, actor}) => templates.change(template, body, actor));
  act('DELETE', '/templates/:id', 'template.deleted', (c, {id: template}) => templates.remove(template).then(() => null));
  act('POST', '/templates/:id/duplicate', 'template.duplicated', (c, {id: template, actor}) => templates.duplicate(template, actor));
  act('POST', '/templates/:id/submit', 'template.submitted', (c, {id: template, body}) => {
    if (body.confirm !== true) throw new Refused(422, 'Confirm that the template goes to Meta for review.');
    return templates.submit(template);
  });

  // Files
  read('/media', (c) => media.list({kind: listOf(c.req.query('kind'), ['image', 'video', 'document'])?.[0] || null}));
  act('POST', '/media', 'media.added', async (c, {actor}) => media.add(fileName(c), Buffer.from(await c.req.arrayBuffer()), actor), {limit: large, about: (row) => ({kind: row.kind, size: row.size})});
  manage.get('/media/:id/file', async (c) => {
    const file = await media.file(id(c));
    return c.body(file.data, 200, {'content-type': file.mime, 'cache-control': 'private, max-age=86400', etag: `"${file.sha256.slice(0, 20)}"`});
  });
  act('DELETE', '/media/:id', 'media.deleted', (c, {id: file}) => media.remove(file).then(() => null));

  // Campaigns
  read('/campaigns', (c) => campaigns.list({status: listOf(c.req.query('status'), CAMPAIGN), search: c.req.query('search'), ...pageOf(c.req.query())}));
  act('POST', '/campaigns', 'campaign.created', (c, {body, actor}) => campaigns.create(body, actor));
  read('/campaigns/:id', (c) => campaigns.get(id(c)));
  act('PATCH', '/campaigns/:id', 'campaign.changed', (c, {id: campaign, body}) => campaigns.change(campaign, body));
  act('DELETE', '/campaigns/:id', 'campaign.deleted', (c, {id: campaign}) => campaigns.remove(campaign).then(() => null));
  read('/campaigns/:id/estimate', (c) => campaigns.estimate(id(c)));
  read('/campaigns/:id/preview', (c) => campaigns.preview(id(c)));
  act('POST', '/campaigns/:id/test', 'campaign.tested', (c, {id: campaign, body, actor}) => campaigns.test(campaign, body, actor));
  act('POST', '/campaigns/:id/confirm', 'campaign.confirmed', (c, {id: campaign, body, actor}) => campaigns.confirm(campaign, body, actor), {about: (row) => ({recipients: row.estimate.recipients, cost: row.estimate.cost, send_at: row.send_at})});
  act('POST', '/campaigns/:id/pause', 'campaign.paused', (c, {id: campaign, actor}) => campaigns.pause(campaign, `Paused by ${actor}`));
  act('POST', '/campaigns/:id/resume', 'campaign.resumed', (c, {id: campaign}) => campaigns.resume(campaign));
  act('POST', '/campaigns/:id/cancel', 'campaign.cancelled', (c, {id: campaign}) => campaigns.cancel(campaign));
  act('POST', '/campaigns/:id/duplicate', 'campaign.duplicated', (c, {id: campaign, actor}) => campaigns.duplicate(campaign, actor));
  const RECIPIENT = ['pending', 'sending', 'sent', 'delivered', 'read', 'failed', 'skipped', 'unknown'];
  read('/campaigns/:id/recipients', async (c) => {
    const {page, size} = pageOf(c.req.query());
    const rows = await campaigns.recipients(id(c), {status: listOf(c.req.query('status'), RECIPIENT), replied: c.req.query('replied') === 'true', page, size});
    return {items: rows.map(({found: _, ...row}) => row), total: rows[0]?.found ?? 0, page, size};
  });
  manage.get('/campaigns/:id/export', async (c) => {
    exporting(c);
    await campaigns.one(id(c));
    return download(c, 'campaign', [['Student', person], ['WhatsApp number', (r) => `+${r.wa_id}`], ['Programme', (r) => r.programme], ['Status', (r) => r.status], ['Reason', (r) => r.error || r.reason], ['Sent', (r) => time(r.sent_at)], ['Delivered', (r) => time(r.delivered_at)],
      ['Read', (r) => time(r.read_at)], ['Replied', (r) => time(r.replied_at)], ['Result', (r) => time(r.converted_at)], ['Estimated cost (₹)', (r) => r.cost]],
    await campaigns.recipients(id(c), {status: listOf(c.req.query('status'), RECIPIENT), all: true}));
  });

  // Automations
  read('/automations', () => automations.list());
  act('POST', '/automations', 'automation.created', (c, {body, actor}) => automations.create(body, actor));
  read('/automations/:id', (c) => automations.get(id(c)));
  act('PATCH', '/automations/:id', 'automation.changed', (c, {id: automation, body}) => automations.change(automation, body));
  act('DELETE', '/automations/:id', 'automation.deleted', (c, {id: automation}) => automations.remove(automation).then(() => null));
  act('POST', '/automations/:id/enable', 'automation.switched', (c, {id: automation, body}) => automations.enable(automation, pick(body, {enabled: is.flag}, ['enabled']).enabled), {about: (row) => ({enabled: row.enabled})});
  act('POST', '/automations/:id/duplicate', 'automation.duplicated', (c, {id: automation, actor}) => automations.duplicate(automation, actor));

  // Settings, connection and the audit log
  read('/settings', () => prefs.get());
  act('PATCH', '/settings', 'settings.changed', async (c, {body, actor}) => {
    const faults = prefs.faults(body);
    const [name] = Object.keys(faults);
    if (name) throw new Refused(422, `${name.replace(/([A-Z])/g, ' $1').toLowerCase().replace(/^./, (letter) => letter.toUpperCase())} ${faults[name]}.`, {field: name});
    return prefs.save(body, actor).then((saved) => { c.set('changed', Object.keys(body)); return saved; });
  }, {about: (row, c) => ({changed: c.get('changed')})});
  read('/system', async (c) => ({...await system.state(new URL(c.req.url).host), missing, room: await money.room()}));
  read('/system/profile', () => system.front());
  act('POST', '/system/profile', 'system.profile_changed', () => system.dress(), {about: (row) => ({before: row.before})});
  act('POST', '/system/retry', 'system.jobs_retried', () => jobs.retry(), {about: (row) => row});
  const logged = ({query, all = false}) => {
    const {page, size} = pageOf(query);
    const {from, until} = query.from || query.to ? period(query) : {from: null, until: null};
    return db.q(`SELECT id, at, actor, action, target, outcome, detail FROM audit WHERE ($1::text IS NULL OR actor ILIKE '%' || $1 || '%') AND ($2::text IS NULL OR action LIKE $2 || '%') AND ($3::text IS NULL OR outcome = $3)
        AND ($6::timestamptz IS NULL OR at >= $6) AND ($7::timestamptz IS NULL OR at < $7) ORDER BY id DESC LIMIT $4 OFFSET $5`,
      [query.actor?.replace(/[\\%_]/g, '\\$&') || null, query.action?.replace(/[\\%_]/g, '\\$&') || null, query.outcome || null, all ? 50_000 : size + 1, all ? 0 : (page - 1) * size, from, until]);
  };
  read('/audit', async (c) => {
    const {page, size} = pageOf(c.req.query());
    const rows = await logged({query: c.req.query()});
    return {items: rows.slice(0, size), more: rows.length > size, page};
  });
  manage.get('/audit/export', async (c) => {
    exporting(c);
    return download(c, 'audit', [['When', (r) => time(r.at)], ['Who', (r) => r.actor], ['What', (r) => r.action], ['About', (r) => r.target], ['Outcome', (r) => r.outcome], ['Details', (r) => JSON.stringify(r.detail)]], await logged({query: c.req.query(), all: true}));
  });

  app.route('/manage/v1', manage);
  return app;
}
