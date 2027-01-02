import assert from 'node:assert/strict';
import test from 'node:test';
import {isStop} from '../lib/input.js';
import {PROFILE, STARTERS} from '../lib/profile.js';
import {setup} from '../lib/setup.js';
import {TEMPLATES, definitions, metaName, templateMessage} from '../lib/templates.js';

test('every template keeps to Meta\'s rules', () => {
  assert.equal(Object.keys(TEMPLATES).length, 10);
  for (const {name, language, category, components} of definitions()) {
    const where = `${name}/${language}`;
    const [body, footer, last] = components;
    assert.match(name, /^[a-z0-9_]{1,512}$/, where);
    assert.ok(['UTILITY', 'MARKETING'].includes(category), where);
    assert.ok(body.text.length <= 1024 && footer.text.length <= 60, where);
    assert.ok(!/^\s*\{\{/.test(body.text) && !/\}\}\s*$/.test(body.text), `${where} starts or ends with a variable`);
    const count = new Set(body.text.match(/\{\{\d+\}\}/g)).size;
    assert.deepEqual([body.example.body_text[0].length, body.example.body_text[0].every(Boolean)], [count, true], where);
    const buttons = last?.type === 'BUTTONS' ? last.buttons : [];
    assert.ok(buttons.length <= 10 && buttons.every((one) => one.text.length <= 25), where);
    assert.ok(buttons.every((one) => one.type !== 'URL' || one.url.startsWith('https://')), where);
    if (category === 'MARKETING') assert.ok(buttons.some((one) => isStop(one.text)), `${where} has no working way to stop`);
  }
});

test('a template is filled in order, falls back to English, and is never sent half empty', () => {
  const values = {name: 'Asha', topic: 'hostel\nrooms', last4: '1234'};
  assert.deepEqual(templateMessage('sru_counsellor_callback', 'en', values).template, {
    name: 'sru_counsellor_callback', language: {code: 'en'},
    components: [{type: 'body', parameters: ['Asha', 'hostel rooms', '1234'].map((text) => ({type: 'text', text}))}],
  });
  assert.equal(templateMessage('sru_feedback', 'ta', {name: 'Asha'}).template.language.code, 'en');
  assert.equal(templateMessage('sru_counsellor_callback', 'en', {name: 'Asha'}), null);
  assert.equal(templateMessage('unknown', 'en', {}), null);
  assert.equal(metaName('sru_welcome'), 'sru_welcome');
});

function meta({profile = {}, prompts, templates = [], refuse} = {}) {
  const writes = [];
  const graph = async (path, body) => {
    if (body) writes.push([path, body]);
    if (refuse && path.includes(refuse)) return {ok: false, status: 400, code: 100, body: null};
    const answer = path.includes('whatsapp_business_profile') ? {data: [profile]}
      : path.includes('health_status') ? {health_status: {entities: [{entity_type: 'WABA', id: '55'}]}}
        : path.includes('message_templates') ? (body ? {status: 'PENDING'} : {data: templates})
          : {verified_name: 'Demo', name_status: 'APPROVED', conversational_automation: {prompts}};
    return {ok: true, status: 200, body: answer};
  };
  const lines = [];
  return {writes, lines, run: (more) => setup({graph, phoneId: '1', say: (line) => lines.push(line), warn: (line) => lines.push(line), ...more})};
}

test('the profile and starters are written only when they differ, and templates only when asked', async () => {
  const fresh = meta({profile: {description: 'Old words', vertical: 'OTHER'}});
  assert.equal(await fresh.run(), 0);
  assert.deepEqual(fresh.writes.map(([path]) => path), ['1/whatsapp_business_profile', '1/conversational_automation']);
  assert.ok(fresh.lines.some((line) => line.includes('Old words'))); // can be put back
  assert.ok(fresh.lines.at(-1).includes('not submitted'));

  const same = meta({profile: {...PROFILE, websites: ['https://srubuddy.in']}, prompts: STARTERS});
  await same.run();
  assert.equal(same.writes.length, 0);

  const first = definitions()[0];
  const submitted = meta({profile: PROFILE, prompts: STARTERS, templates: [{name: first.name, language: first.language, status: 'APPROVED'}]});
  await submitted.run({submit: true});
  assert.equal(submitted.writes.length, definitions().length - 1);

  const refused = meta({refuse: 'whatsapp_business_profile'});
  assert.equal(await refused.run(), 1);
  assert.ok(STARTERS.length <= 4 && STARTERS.every((text) => text.length <= 80));
  assert.ok(PROFILE.description.length <= 512);
});
