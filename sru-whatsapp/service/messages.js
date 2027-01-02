import {found, is, pick, Refused} from './check.js';
import {fillIn, valuesOf} from './outbox.js';
import {ACTIONS, messageFrom} from './templates.js';
import {detailsFor, variables} from './campaigns.js';

const https = (name, value) => (/^https:\/\/[^\s"<>]{3,1990}$/.test(value) ? value : (() => { throw new Refused(422, 'Use a full https:// address.', {field: name}); })());
const reply = (name, value) => pick(value, {text: is.text({most: 20}), action: is.oneOf(...Object.keys(ACTIONS)), ask: is.text({most: 190, empty: true})}, ['text']);
const row = (name, value) => pick(value, {text: is.text({most: 24}), detail: is.text({most: 72, empty: true}), action: is.oneOf(...Object.keys(ACTIONS)), ask: is.text({most: 190, empty: true})}, ['text']);

/** The same message in other languages: {te: {text, labels}}, with the buttons' words in the same order. */
const translations = (name, value) => Object.fromEntries(Object.entries(value || {}).filter(([language]) => /^[a-z]{2}$/.test(language)).slice(0, 10)
  .map(([language, one]) => [language, pick(one, {text: is.text({most: 1024, empty: true}), labels: is.list(is.text({most: 24}), {most: 10})})]));
const inLanguage = (value, language) => {
  const own = value.translations?.[language];
  if (!own?.text) return value;
  const named = (list) => list?.map((one, index) => ({...one, text: own.labels?.[index] || one.text}));
  return {...value, text: own.text, buttons: named(value.buttons), rows: named(value.rows), ...(value.link && {link: named([value.link])[0]})};
};

const FIELDS = {
  kind: is.oneOf('text', 'media', 'buttons', 'list', 'link', 'location', 'template'),
  text: is.text({most: 1024, empty: true}), media_id: is.whole({low: 1, empty: true}), buttons: is.list(reply, {most: 3}), rows: is.list(row, {most: 10}), open: is.text({most: 20}),
  link: is.object({text: is.text({most: 20}), url: https}), location: is.object({name: is.text({most: 100}), address: is.text({most: 200}), latitude: is.any, longitude: is.any}),
  template_id: is.whole({low: 1}), variables, translations,
};
export const messageField = is.object(FIELDS);

const idFor = (one) => (one.action && one.action !== 'ask' ? (ACTIONS[one.action][1] || `y|${one.text}`) : one.ask ? `t|${one.ask}` : `y|${one.text}`).slice(0, 200);

/**
 * Messages that staff write in the inbox, or plan in an automation or follow-up. They are kept as staff entered them
 * and become WhatsApp's form only when they are sent, with that student's own details.
 */
export function createWriter({db, prefs, media, templates, money, outbox}) {
  return {
    /** Checks a message when it is saved, so that it can't fail later for a reason staff could have fixed. */
    async check(value) {
      const message = messageField('message', value);
      const need = (test, what) => { if (!test) throw new Refused(422, what, {field: 'message'}); };
      const kind = message.kind || 'text';
      need(kind === 'template' || kind === 'media' || kind === 'location' || message.text, 'Write the message first.');
      need(kind !== 'template' || message.template_id, 'Choose a template.');
      need(kind !== 'media' || message.media_id, 'Choose a file.');
      need(kind !== 'buttons' || message.buttons?.length, 'Add at least one button.');
      need(kind !== 'list' || message.rows?.length, 'Add at least one option.');
      need(kind !== 'link' || message.link?.url, 'Add the button’s website address.');
      if (kind === 'location') need(Math.abs(Number(message.location?.latitude)) <= 90 && Math.abs(Number(message.location?.longitude)) <= 180, 'Add the place’s latitude and longitude.');
      if (message.template_id) await templates.get(message.template_id);
      if (message.media_id) found(await db.one('SELECT id FROM media WHERE id = $1 AND deleted_at IS NULL', [message.media_id]), 'This file');
      if (/\b(?:cvv|card number|upi pin|otp|password)\b/i.test(message.text || '')) throw new Refused(422, 'Never ask for card details, a PIN, a password or an OTP.', {field: 'message'});
      return {...message, kind};
    },

    /** The message for one student: {message, category, media} or {missing} when a detail isn't known. */
    async make(given, contact) {
      const settings = await prefs.get();
      const value = inLanguage(given, contact.language);
      if (value.kind === 'template') {
        const chosen = await templates.get(value.template_id);
        // The same template in the student's own language, once Meta has approved it
        const own = contact.language && contact.language !== chosen.language.slice(0, 2)
          && await db.one(`SELECT id FROM templates WHERE name = $1 AND left(language, 2) = $2 AND status = 'APPROVED'`, [chosen.name, contact.language]);
        const template = own ? await templates.get(own.id) : chosen;
        if (template.status !== 'APPROVED') return {refused: 'Meta has not approved this template.'};
        const made = messageFrom(template, detailsFor(template.content, value.variables, contact, settings), await templates.files(template.content));
        return made.missing ? made : {...made, category: template.category.toLowerCase(), media: template.content.header?.media_id || null, rate: await money.rate(template.category)};
      }
      const {text, missing} = fillIn(value.text, valuesOf(contact, settings));
      const address = value.link ? fillIn(value.link.url, valuesOf(contact, settings)) : {missing: []};
      const absent = [...new Set([...missing, ...address.missing])];
      if (absent.length) return {missing: absent};
      const message = await (async () => {
        switch (value.kind) {
          case 'media': {
            const file = await media.onMeta(value.media_id);
            return {type: file.kind, [file.kind]: {id: file.id, ...(text && {caption: text}), ...(file.kind === 'document' && {filename: file.name})}};
          }
          case 'buttons': return {type: 'interactive', plain: text, interactive: {type: 'button', body: {text}, action: {buttons: value.buttons.map((one) => ({type: 'reply', reply: {id: idFor(one), title: one.text}}))}}};
          case 'list': return {type: 'interactive', plain: text, interactive: {type: 'list', body: {text}, action: {button: value.open || 'See options',
            sections: [{rows: value.rows.map((one) => ({id: idFor(one), title: one.text, ...(one.detail && {description: one.detail})}))}]}}};
          case 'link': return {type: 'interactive', plain: `${text}\n\n${address.text}`, interactive: {type: 'cta_url', body: {text}, action: {name: 'cta_url', parameters: {display_text: value.link.text, url: address.text}}}};
          case 'location': return {type: 'location', location: {...value.location, latitude: Number(value.location.latitude), longitude: Number(value.location.longitude)}};
          default: return {type: 'text', text: {body: text, preview_url: /https?:\/\//.test(text)}};
        }
      })();
      return {message, category: 'service', media: value.media_id || null, rate: 0};
    },

    /** Writes it down and sends it. `ref` makes sure that it goes out once. Gives the outbox's answer. */
    async send(value, contact, {author, actor = null, ref = null, automation = null}) {
      const before = ref && await db.one('SELECT id, status FROM messages WHERE ref = $1', [ref]);
      if (before) return before.status === 'queued' ? {...await outbox.deliver(before.id), id: before.id} : {outcome: 'done', id: before.id};
      const made = await this.make(value, contact);
      if (made.refused) return {outcome: 'refused', reason: made.refused};
      if (made.missing) return {outcome: 'refused', reason: `Not known for this student: ${made.missing.join(', ').replace(/_/g, ' ')}`};
      const written = await outbox.write(db, contact.id, {message: made.message, author, actor, ref, automation, category: made.category, media: made.media});
      if (!written) return {outcome: 'done'};
      const result = await outbox.deliver(written.id);
      if (result.outcome === 'sent' && made.rate) await db.q('UPDATE messages SET cost = coalesce(cost, $2) WHERE id = $1', [written.id, made.rate]);
      return {...result, id: written.id};
    },
  };
}
