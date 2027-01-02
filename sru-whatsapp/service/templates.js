import {found, is, pick, Refused} from './check.js';
import {fillIn} from './outbox.js';

/** What the details in a message are called, with a sample for Meta's reviewers. */
export const VARIABLES = {
  student_name: ['Student’s name', 'Mahesh'],
  course_name: ['Programme', 'B.Tech Computer Science and Engineering'],
  course_short: ['Programme, short', 'CSE'],
  application_id: ['Application number', 'SRU27-1042'],
  admission_year: ['Admission year', '2027'],
  scholarship_amount: ['Scholarship', '30% of tuition'],
  semester_fee: ['Semester 1 fee', '₹1,41,500'],
  application_link: ['Application link', 'https://admission.sru.edu.in/'],
  payment_link: ['Payment link', 'https://admission.sru.edu.in/'],
  counsellor_name: ['Counsellor’s name', 'Anitha'],
};

/** What a quick reply under a template does when the student taps it. The chat goes on from there. */
export const ACTIONS = {
  scholarship: ['Check the scholarship', 'j|marks'],
  fees: ['Show semester fees', 'j|fees'],
  programmes: ['Show programmes', 'y|Explore programs offered at SR University'],
  placements: ['Show placements', 'y|Tell me about placements at SRU'],
  apply: ['Explain how to apply', 't|How do I apply?'],
  visit: ['Plan a campus visit', 't|I want to visit the campus'],
  counsellor: ['Talk to a counsellor', 't|Talk to a counsellor'],
  stop: ['Stop messages', null], // its own words are what the chat understands
  ask: ['Send its text to SRU Buddy', null],
};
const STOP_WORDS = {en: 'Stop messages', te: 'మెసేజ్‌లు ఆపండి', hi: 'मैसेज बंद करें'};

const NAME = /\{\{\s*(\w+)\s*\}\}/g;
const variablesIn = (text) => [...new Set([...String(text || '').matchAll(NAME)].map(([, name]) => name))];
const https = (name, value) => (/^https:\/\/[^\s"<>]{3,1990}$/.test(value) ? value : (() => { throw new Refused(422, 'A website button needs a full https:// address.', {field: name}); })());

const button = (name, value) => {
  const one = pick(value, {
    type: is.oneOf('reply', 'url', 'phone'), text: is.text({most: 25}), action: is.oneOf(...Object.keys(ACTIONS)), ask: is.text({most: 190, empty: true}),
    url: https, phone: is.text({most: 20}),
  }, ['type', 'text']);
  if (one.type === 'url' && !one.url) throw new Refused(422, `“${one.text}” needs its website address.`, {field: name});
  if (one.type === 'phone' && !/^\+?\d[\d ]{7,18}$/.test(one.phone || '')) throw new Refused(422, `“${one.text}” needs a full phone number.`, {field: name});
  if (one.type === 'reply') one.action ||= 'ask';
  return one;
};
const header = (name, value) => {
  const one = pick(value, {type: is.oneOf('none', 'text', 'image', 'video', 'document'), text: is.text({most: 60, empty: true}), media_id: is.whole({low: 1, empty: true})}, ['type']);
  return one.type === 'none' ? null : one;
};
const card = (name, value) => pick(value, {media_id: is.whole({low: 1}), body: is.text({most: 160}), buttons: is.list(button, {most: 2})}, ['media_id', 'body', 'buttons']);
const samples = (name, value) => Object.fromEntries(Object.entries(value || {}).slice(0, 40).map(([key, text]) => [key, String(text).slice(0, 200)]));

const FIELDS = {
  name: (name, value) => (/^[a-z][a-z0-9_]{2,119}$/.test(value) ? value : (() => { throw new Refused(422, 'The name can have small letters, numbers and _ only, such as admissions_2027.', {field: 'name'}); })()),
  language: is.oneOf('en', 'en_US', 'en_GB', 'te', 'hi', 'ta', 'kn', 'ml', 'mr', 'bn', 'gu', 'pa', 'ur'),
  category: is.oneOf('MARKETING', 'UTILITY'),
  purpose: is.text({most: 60, empty: true}),
  content: is.object({header: (name, value) => (value === null ? null : header(name, value)), body: is.text({most: 1024}), footer: is.text({most: 60, empty: true}), buttons: is.list(button, {most: 10}), cards: is.list(card, {most: 10}), samples}),
};
const EDITABLE = ['DRAFT', 'APPROVED', 'REJECTED', 'PAUSED'];

/** What Meta would refuse, or what a student should never get. Empty when the template can be sent for review. */
export function faultsOf({category, language, content}) {
  const faults = [];
  const say = (test, text) => { if (test) faults.push(text); };
  const {header: top, body = '', footer, buttons = [], cards = []} = content;
  const all = [top?.text, body, footer, ...buttons.map((one) => one.text), ...cards.flatMap((one) => [one.body, ...one.buttons.map((b) => b.text)])].join('\n');
  say(/^\s*\{\{/.test(body) || /\}\}\s*$/.test(body), 'The message can’t begin or end with a personal detail. Add a word or a full stop.');
  say(/\}\}\s*\{\{/.test(body), 'Two personal details can’t stand right beside each other.');
  say(/\n{3,}/.test(body), 'Use at most one empty line between paragraphs.');
  say(variablesIn(body).length * 3 > body.split(/\s+/).length, 'The message is too short for so many personal details.');
  say(/\{(?!\{)|(?<!\})\}(?!\})/.test(body.replace(NAME, '')), 'A personal detail is not written correctly. Use {{student_name}}.');
  say(variablesIn(top?.text).length > 1, 'The heading can have one personal detail at most.');
  say(top?.type === 'text' && !top.text, 'The heading has no text.');
  say(top && top.type !== 'text' && !top.media_id, 'Choose the sample file for the heading.');
  say(/\{\{/.test(footer || ''), 'The small text at the end can’t have personal details.');
  say(buttons.filter((one) => one.type === 'url').length > 2, 'Use at most two website buttons.');
  say(buttons.filter((one) => one.type === 'phone').length > 1, 'Use at most one call button.');
  say(new Set(buttons.map((one) => one.text)).size !== buttons.length, 'Two buttons have the same text.');
  const urls = [...buttons, ...cards.flatMap((one) => one.buttons)].filter((one) => one.type === 'url');
  say(urls.some((one) => /\{\{/.test(one.url) && !/^[^{}]+\{\{\s*\w+\s*\}\}$/.test(one.url)), 'In a website address, a personal detail can only stand at the very end.');
  say(urls.some((one) => /^https:\/\/(?:wa\.me|bit\.ly|tinyurl|t\.co|goo\.gl)/i.test(one.url)), 'Use the full website address, not a short link.');
  say(category === 'MARKETING' && ![...buttons, ...cards.flatMap((one) => one.buttons)].some((one) => one.action === 'stop') && !/\bstop\b|ఆప|रोक|बंद/i.test(footer || ''), 'A marketing message needs a way out: add a “Stop messages” button, or “Reply STOP to end updates” as the small text.');
  say(/\b(?:cvv|card number|upi pin|otp|password|one[- ]time password)\b/i.test(all), 'Never ask for card details, a PIN, a password or an OTP.');
  say(/date of birth|\bdob\b/i.test(all), 'Do not ask for a date of birth.');
  say(/\b(?:annual|yearly|per year|a year)\b.{0,20}\bfees?\b|\bfees?\b.{0,20}\b(?:annual|yearly|per year|a year)\b/i.test(all), 'Show semester fees, not yearly fees.');
  say(cards.length === 1, 'A carousel needs at least two cards.');
  say(cards.length > 0 && (top || footer || buttons.length), 'A carousel has only a message and its cards: no heading, small text or other buttons.');
  say(cards.length > 1 && new Set(cards.map((one) => one.buttons.map((b) => b.type).join())).size > 1, 'Every card needs the same kinds of buttons in the same order.');
  say(cards.some((one) => !one.buttons.length), 'Every card needs a button.');
  say(language.startsWith('en') ? false : !/[^\x00-\x7f]/.test(body), 'The message is not written in the chosen language.');
  return faults;
}

/** The details a template needs from a student, in order. */
export const neededBy = (content) => [...new Set([
  ...variablesIn(content.header?.text), ...variablesIn(content.body), ...(content.buttons || []).flatMap((one) => variablesIn(one.url)),
  ...(content.cards || []).flatMap((one) => [...variablesIn(one.body), ...one.buttons.flatMap((b) => variablesIn(b.url))]),
])];

const sampleOf = (content, name) => content.samples?.[name] || VARIABLES[name]?.[1] || 'Example';
/** Meta numbers the details of each text: {{student_name}} becomes {{1}}. */
const numbered = (text) => {
  const names = variablesIn(text);
  return {names, text: text.replace(NAME, (_, name) => `{{${names.indexOf(name) + 1}}}`)};
};

/** The template as Meta's review wants it. `handles` are the samples of the media, by our own id. */
export function definitionOf({name, language, category, content}, handles = {}) {
  const buttonsFor = (list) => {
    // Meta wants quick replies together, before the links
    const sorted = [...list].sort((a, b) => Number(a.type !== 'reply') - Number(b.type !== 'reply'));
    return sorted.map((one) => (one.type === 'reply' ? {type: 'QUICK_REPLY', text: one.text}
      : one.type === 'phone' ? {type: 'PHONE_NUMBER', text: one.text, phone_number: one.phone.replace(/ /g, '')}
        : {type: 'URL', text: one.text, url: numbered(one.url).text, ...(variablesIn(one.url).length && {example: [fillIn(one.url, {[variablesIn(one.url)[0]]: sampleOf(content, variablesIn(one.url)[0])}).text]})}));
  };
  const bodyOf = (text) => {
    const {names, text: body} = numbered(text);
    return {type: 'BODY', text: body, ...(names.length && {example: {body_text: [names.map((one) => sampleOf(content, one))]}})};
  };
  const {header: top, body, footer, buttons = [], cards = []} = content;
  const components = [];
  if (top?.type === 'text') {
    const {names, text} = numbered(top.text);
    components.push({type: 'HEADER', format: 'TEXT', text, ...(names.length && {example: {header_text: [sampleOf(content, names[0])]}})});
  } else if (top) components.push({type: 'HEADER', format: top.type.toUpperCase(), example: {header_handle: [handles[top.media_id]]}});
  components.push(bodyOf(body));
  if (footer) components.push({type: 'FOOTER', text: footer});
  if (buttons.length) components.push({type: 'BUTTONS', buttons: buttonsFor(buttons)});
  if (cards.length) {
    components.push({type: 'CAROUSEL', cards: cards.map((one) => ({components: [
      {type: 'HEADER', format: 'IMAGE', example: {header_handle: [handles[one.media_id]]}}, bodyOf(one.body), {type: 'BUTTONS', buttons: buttonsFor(one.buttons)},
    ]}))});
  }
  return {name, language, category, components};
}

const payloadOf = (one) => (one.action === 'ask' && one.ask ? `t|${one.ask}` : ACTIONS[one.action]?.[1] || `y|${one.text}`).slice(0, 200);

/**
 * One student's message from a template: {message} ready for the outbox, or {missing} with the details this student
 * has not given. `media` maps our file ids to Meta's. A half-filled message is never sent.
 */
export function messageFrom({name, language, content}, values, media = {}) {
  const missing = new Set();
  const param = (text, one) => {
    const result = fillIn(`{{${one}}}`, values);
    result.missing.forEach((each) => missing.add(each));
    return {type: 'text', text: result.text};
  };
  const shown = (text) => fillIn(text, values).text;
  const textParams = (text) => variablesIn(text).map((one) => param(text, one));
  const fileOf = (kind, id, fileName) => ({type: kind, [kind]: {id: media[id]?.id, ...(kind === 'document' && {filename: fileName || media[id]?.name})}});
  const buttonsFor = (list) => [...list].sort((a, b) => Number(a.type !== 'reply') - Number(b.type !== 'reply')).flatMap((one, index) => {
    if (one.type === 'reply') return [{type: 'button', sub_type: 'quick_reply', index: String(index), parameters: [{type: 'payload', payload: one.action === 'stop' ? 'STOP' : payloadOf(one)}]}];
    const [name_] = one.type === 'url' ? variablesIn(one.url) : [];
    return name_ ? [{type: 'button', sub_type: 'url', index: String(index), parameters: [param(one.url, name_)]}] : [];
  });
  const {header: top, body, footer, buttons = [], cards = []} = content;
  const components = [];
  if (top?.type === 'text' && variablesIn(top.text).length) components.push({type: 'header', parameters: textParams(top.text)});
  else if (top && top.type !== 'text') components.push({type: 'header', parameters: [fileOf(top.type, top.media_id)]});
  if (variablesIn(body).length) components.push({type: 'body', parameters: textParams(body)});
  components.push(...buttonsFor(buttons));
  if (cards.length) {
    components.push({type: 'carousel', cards: cards.map((one, index) => ({card_index: index, components: [
      {type: 'header', parameters: [fileOf('image', one.media_id)]}, ...(variablesIn(one.body).length ? [{type: 'body', parameters: textParams(one.body)}] : []), ...buttonsFor(one.buttons),
    ]}))});
  }
  if (missing.size) return {missing: [...missing]};
  return {message: {
    type: 'template', template: {name, language: {code: language}, components},
    shown: {
      ...(top && {header: top.type === 'text' ? shown(top.text) : null, media: top.type === 'text' ? null : {kind: top.type, id: top.media_id}}),
      body: shown(body), footer: footer || null, buttons: buttons.map((one) => ({type: one.type, text: one.text, ...(one.url && {url: shown(one.url)}), ...(one.phone && {phone: one.phone})})),
      ...(cards.length && {cards: cards.map((one) => ({media_id: one.media_id, body: shown(one.body), buttons: one.buttons.map((b) => ({type: b.type, text: b.text}))}))}),
    },
  }};
}

/** A template made somewhere else, such as WhatsApp Manager, in our own form. */
export function contentFrom(components = []) {
  const part = (type) => components.find((one) => String(one.type).toUpperCase() === type);
  const names = (text, prefix) => String(text || '').replace(/\{\{\s*(\d+)\s*\}\}/g, `{{${prefix}_$1}}`);
  const buttons = (list = []) => list.map((one) => {
    const type = String(one.type).toUpperCase();
    if (type === 'URL') return {type: 'url', text: one.text, url: names(one.url, 'link')};
    if (type === 'PHONE_NUMBER') return {type: 'phone', text: one.text, phone: one.phone_number};
    return {type: 'reply', text: one.text, action: Object.values(STOP_WORDS).includes(one.text) ? 'stop' : 'ask'};
  });
  const top = part('HEADER');
  const body = part('BODY');
  const given = {};
  (body?.example?.body_text?.[0] || []).forEach((text, index) => { given[`detail_${index + 1}`] = text; });
  (body?.example?.body_text_named_params || []).forEach((one) => { given[one.param_name] = one.example; });
  const format = String(top?.format || '').toLowerCase();
  return {
    header: !top ? null : format === 'text' ? {type: 'text', text: names(top.text, 'heading')} : {type: format, media_id: null},
    body: names(body?.text, 'detail'), footer: part('FOOTER')?.text || null, buttons: buttons(part('BUTTONS')?.buttons),
    cards: (part('CAROUSEL')?.cards || []).map((one) => {
      const own = (type) => one.components.find((each) => String(each.type).toUpperCase() === type);
      return {media_id: null, body: names(own('BODY')?.text, 'detail'), buttons: buttons(own('BUTTONS')?.buttons)};
    }),
    samples: given,
  };
}

export function createTemplates({db, meta, media, canSend, log}) {
  const columns = 'id, name, language, category, purpose, content, status, reason, quality, meta_id, version, created_by, created_at, updated_at, submitted_at, synced_at';
  const one = async (id) => found(await db.one(`SELECT ${columns} FROM templates WHERE id = $1`, [id]), 'This template');
  const shaped = (row) => ({...row, needs: neededBy(row.content), faults: row.status === 'DRAFT' || row.status === 'REJECTED' ? faultsOf(row) : []});

  /** Uploads each file once, as the sample for Meta's reviewers. */
  async function handlesFor(content) {
    const handles = {};
    for (const id of new Set([content.header?.media_id, ...(content.cards || []).map((each) => each.media_id)].filter(Boolean))) {
      const sent = await meta.sample(await media.file(id));
      if (!sent.handle) throw new Refused(502, `WhatsApp did not take the sample file: ${sent.words || 'please try again.'}`);
      handles[id] = sent.handle;
    }
    return handles;
  }

  const templates = {
    get: async (id) => shaped(await one(id)),
    async list({search, status, language, category} = {}) {
      const rows = await db.q(`SELECT ${columns} FROM templates WHERE ($1::text IS NULL OR name ILIKE '%' || $1 || '%' OR content->>'body' ILIKE '%' || $1 || '%' OR purpose ILIKE '%' || $1 || '%')
        AND ($2::text IS NULL OR status = $2) AND ($3::text IS NULL OR language = $3) AND ($4::text IS NULL OR category = $4) ORDER BY updated_at DESC LIMIT 500`,
      [search?.replace(/[\\%_]/g, '\\$&') || null, status || null, language || null, category || null]);
      return rows.map(shaped);
    },

    async create(body, actor) {
      const given = pick(body, FIELDS, ['name', 'language', 'category', 'content']);
      const row = await db.one(`INSERT INTO templates (name, language, category, purpose, content, created_by) VALUES ($1, $2, $3, $4, $5, $6)
        ON CONFLICT (name, language) DO NOTHING RETURNING ${columns}`, [given.name, given.language, given.category, given.purpose || null, given.content, actor]);
      if (!row) throw new Refused(409, 'There is already a template with this name and language.', {field: 'name'});
      await db.q('INSERT INTO template_versions (template_id, version, category, content, actor) VALUES ($1, 1, $2, $3, $4)', [row.id, row.category, row.content, actor]);
      return shaped(row);
    },

    /** A change keeps the version before it. Meta allows no change while it is reviewing. */
    async change(id, body, actor) {
      const before = await one(id);
      if (!EDITABLE.includes(before.status)) throw new Refused(409, 'Meta is reviewing this template. It can be changed after the review.');
      const given = pick(body, FIELDS);
      if (before.meta_id && ((given.name && given.name !== before.name) || (given.language && given.language !== before.language))) {
        throw new Refused(409, 'Meta knows this template by its name and language, so they can’t change. Duplicate it instead.');
      }
      if (before.status === 'APPROVED' && given.category && given.category !== before.category) throw new Refused(409, 'The category of an approved template can’t change. Duplicate it instead.');
      const next = {...before, ...given};
      const row = await db.tx(async (t) => {
        const saved = await t.one(`UPDATE templates SET name = $2, language = $3, category = $4, purpose = $5, content = $6, version = version + 1, updated_at = now(),
          status = CASE WHEN meta_id IS NULL THEN 'DRAFT' ELSE status END WHERE id = $1 AND version = $7 RETURNING ${columns}`,
        [id, next.name, next.language, next.category, next.purpose, next.content, before.version]).catch((error) => {
          if (error.code === '23505') throw new Refused(409, 'There is already a template with this name and language.', {field: 'name'});
          throw error;
        });
        if (!saved) throw new Refused(409, 'Someone else has just changed this template. Open it again.');
        await t.q('INSERT INTO template_versions (template_id, version, category, content, actor) VALUES ($1, $2, $3, $4, $5)', [id, saved.version, saved.category, saved.content, actor]);
        return saved;
      });
      return shaped(row);
    },

    versions: (id) => db.q('SELECT version, category, content, actor, at FROM template_versions WHERE template_id = $1 ORDER BY version DESC LIMIT 100', [id]),

    async duplicate(id, actor) {
      const row = await one(id);
      const base = row.name.replace(/_copy\d*$/, '').slice(0, 100);
      for (let count = 1; count < 50; count += 1) {
        const name = `${base}_copy${count > 1 ? count : ''}`;
        const taken = await db.one('SELECT id FROM templates WHERE name = $1 AND language = $2', [name, row.language]);
        if (!taken) return templates.create({name, language: row.language, category: row.category === 'AUTHENTICATION' ? 'UTILITY' : row.category, purpose: row.purpose, content: row.content}, actor);
      }
      throw new Refused(409, 'There are too many copies already.');
    },

    async remove(id) {
      const row = await one(id);
      if (row.meta_id) throw new Refused(409, 'Meta has this template. Delete it in WhatsApp Manager first.');
      const used = await db.one(`SELECT name FROM campaigns WHERE template_id = $1 LIMIT 1`, [id]);
      if (used) throw new Refused(409, `The campaign “${used.name}” uses this template.`);
      await db.q('DELETE FROM templates WHERE id = $1', [id]);
    },

    /** Sends the template to Meta for review. Only ever called from the button a Super Admin has confirmed. */
    async submit(id) {
      const row = await one(id);
      if (!canSend) throw new Refused(409, 'WhatsApp is not connected yet. The template is safe here as a draft.');
      if (!EDITABLE.includes(row.status)) throw new Refused(409, 'Meta is already reviewing this template.');
      const faults = faultsOf(row);
      if (faults.length) throw new Refused(422, faults[0], {faults});
      const definition = definitionOf(row, await handlesFor(row.content));
      const sent = row.meta_id ? await meta.editTemplate(row.meta_id, {category: definition.category, components: definition.components}) : await meta.createTemplate(definition);
      if (!sent.ok) throw new Refused(502, `Meta did not accept it: ${sent.words}`);
      const status = String(sent.body?.status || 'PENDING').toUpperCase();
      log('template_submitted', {id});
      return shaped(await db.one(`UPDATE templates SET meta_id = coalesce(meta_id, $2), status = $3, reason = NULL, submitted_at = now(), synced_at = now() WHERE id = $1 RETURNING ${columns}`, [id, sent.body?.id ? String(sent.body.id) : null, status]));
    },

    /** Brings statuses, reasons and templates made in WhatsApp Manager over from Meta. */
    async sync(actor = 'Meta') {
      if (!canSend) throw new Refused(409, 'WhatsApp is not connected yet.');
      const all = await meta.templates();
      if (!all.ok) throw new Refused(502, `Meta did not give the templates: ${all.words}`);
      const result = {added: 0, updated: 0, total: all.list.length};
      for (const each of all.list) {
        const reason = each.rejected_reason && each.rejected_reason !== 'NONE' ? String(each.rejected_reason).slice(0, 500) : null;
        const facts = [String(each.id), String(each.status || 'PENDING').toUpperCase(), reason, each.quality_score?.score || null];
        const known = await db.count('UPDATE templates SET meta_id = $1, status = $2, reason = $3, quality = $4, synced_at = now() WHERE meta_id = $1 OR (name = $5 AND language = $6)', [...facts, each.name, each.language]);
        if (known) result.updated += 1;
        else if (/^[a-z0-9_]+$/.test(each.name)) {
          const row = await db.one(`INSERT INTO templates (meta_id, status, reason, quality, name, language, category, content, created_by, synced_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, now())
            ON CONFLICT DO NOTHING RETURNING id, category, content`, [...facts, each.name, each.language, ['MARKETING', 'UTILITY', 'AUTHENTICATION'].includes(each.category) ? each.category : 'UTILITY', contentFrom(each.components), actor]);
          if (row) {
            await db.q('INSERT INTO template_versions (template_id, version, category, content, actor) VALUES ($1, 1, $2, $3, $4)', [row.id, row.category, row.content, actor]);
            result.added += 1;
          }
        }
      }
      return result;
    },

    /** The media of a template on Meta's side, ready for sending. `own` replaces the heading's file for one campaign. */
    async files(content, own = null) {
      const files = {};
      for (const id of new Set([own || content.header?.media_id, ...(content.cards || []).map((each) => each.media_id)].filter(Boolean))) files[id] = await media.onMeta(id);
      return files;
    },
  };
  return templates;
}
