import { strict as assert } from 'node:assert'
import test from 'node:test'
import contact from '../api/contact.js'

const headers = { origin: 'https://portfolio.example', host: 'portfolio.example', 'content-type': 'application/json' }
const draft = { name: 'Visitor', email: 'visitor@example.com', topic: 'A question about a project', project: 'CampusOS', message: 'Question about the schedule.' }

async function post(fields = {}, overrides = {}) {
  const res = {
    setHeader() {},
    status(code) { this.code = code; return this },
    json(body) { return [this.code, body] },
  }
  return contact({ method: 'POST', headers, body: {...draft, ...fields}, ...overrides }, res)
}

test('unavailable configuration, validation and delivery, all offline', async t => {
  const previous = process.env.WEB3FORMS_ACCESS_KEY
  t.after(() => {
    if (previous === undefined) delete process.env.WEB3FORMS_ACCESS_KEY
    else process.env.WEB3FORMS_ACCESS_KEY = previous
  })
  const delivery = t.mock.method(globalThis, 'fetch', async () => Response.json({success:true}))
  delete process.env.WEB3FORMS_ACCESS_KEY
  assert.deepEqual(await post(), [503, {success:false}])
  process.env.WEB3FORMS_ACCESS_KEY = 'local-test-only'
  assert.equal((await post({}, {method:'GET'}))[0],405)
  assert.equal((await post({}, {headers:{...headers,origin:'https://other.example'}}))[0],403)
  assert.equal((await post({}, {headers:{...headers,'content-type':'text/plain'}}))[0],415)
  for (const invalid of [{botcheck:true},{project:'unknown'},{name:'a\nb'},{email:'bad'},{topic:'bad'},{message:' '}]) {
    assert.equal((await post(invalid))[0],400)
  }
  assert.equal(delivery.mock.callCount(),0)
  assert.deepEqual(await post({recipient:'ignored',subject:'overridden'}),[200,{success:true}])
  const sent = JSON.parse(delivery.mock.calls[0].arguments[1].body)
  assert.ok(!('recipient' in sent))
  assert.ok(sent.subject.endsWith('CampusOS'))
  assert.equal(sent.access_key, 'local-test-only')
  delivery.mock.mockImplementation(async () => Response.json({success:false}))
  assert.deepEqual(await post(),[502,{success:false}])
  delivery.mock.mockImplementation(async () => {throw Error('Offline')})
  assert.deepEqual(await post(),[502,{success:false}])
})
