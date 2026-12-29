// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { test } from 'node:test'
import { prune, review } from './review.mjs'

const schema = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8')
const id = 'panasonic-pt-rq25k'
const tools = { item: value => value === id ? { id } : undefined }
const now = () => Math.floor(Date.now() / 1000)
const date = (offset = 0) => new Date(Date.now() - offset * 86400000).toISOString().slice(0, 10)
const equipment = {
  type: 'equipment', manufacturer: 'Example', model: 'X1', category: 'accessory',
  sourceUrl: 'https://manufacturer.example/guide/specs.pdf?campaign=ignored#page=2'
}
const observation = () => ({
  type: 'price', id, country: 'FR', kind: 'new', tax: 'excl', currency: 'EUR',
  amount: 12500.12, date: date(), sourceUrl: 'https://reseller.example/x1?sensitive=discarded#hidden'
})

function fixtures(t) {
  const sql = new DatabaseSync(':memory:')
  sql.exec(schema)
  sql.exec(schema)
  t.after(() => sql.close())
  function prepare(query) {
    const statement = sql.prepare(query)
    const ordered = [...query.matchAll(/\?[0-9]+/g)].length > 0
    function bind(...values) {
      const args = ordered
        ? [Object.fromEntries(values.map((value, i) => [`?${i + 1}`, value]))]
        : values
      return {
        run: () => ({ meta: { changes: statement.run(...args).changes } }),
        first: () => statement.get(...args) ?? null,
        all: () => ({ results: statement.all(...args) })
      }
    }
    return { bind }
  }
  const env = {
    DB: {
      prepare,
      batch: statements => {
        sql.exec('BEGIN')
        try {
          const result = statements.map(statement => statement.run())
          sql.exec('COMMIT')
          return result
        } catch (error) {
          sql.exec('ROLLBACK')
          throw error
        }
      }
    }
  }
  function call(path, body) {
    const init = body === undefined ? {} : {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    }
    return review(new Request(`https://service.example${path}`, init), env, tools)
  }
  return { sql, env, call }
}

test('moderation queue stores allowed facts and only returns status for the secret link', async t => {
  const { call, sql, env } = fixtures(t)
  const result = await call('/api/contributions', equipment)
  assert.equal(result.status, 202)
  const { trackingUrl } = await result.json()
  assert.match(trackingUrl, /^\/api\/contributions\/[A-Za-z0-9_-]{43}$/)
  assert.equal(result.headers.get('cache-control'), 'no-store')
  const stored = sql.prepare('SELECT * FROM review_queue').get()
  assert.equal(stored.token_hash.length, 64)
  assert(!stored.payload.includes(trackingUrl))
  assert.equal(JSON.parse(stored.payload).sourceUrl, 'https://manufacturer.example/guide/specs.pdf#page=2')
  assert.deepEqual(await (await call(trackingUrl)).json(), { status: 'pending' })
  const head = await review(new Request(`https://service.example${trackingUrl}`, { method: 'HEAD' }), env, tools)
  assert.equal(head.status, 200)
  assert.equal(await head.text(), '')
  assert.equal((await call(trackingUrl + '?extra=yes')).status, 404)
  assert.equal((await call('/api/contributions/' + 'a'.repeat(43))).status, 404)
  sql.prepare("UPDATE review_queue SET status = 'approved', decided_at = ?, payload = NULL").run(now())
  assert.deepEqual(await (await call(trackingUrl)).json(), { status: 'approved' })
  assert.equal(sql.prepare('SELECT payload FROM review_queue').get().payload, null)
})

test('price submissions enforce the form contract without entering the public index', async t => {
  const { call, sql, env } = fixtures(t)
  const base = observation()
  for (const [error, status] of [
    [{ country: 'XX' }, 400], [{ date: '2026-02-31' }, 400],
    [{ id: 'missing' }, 404], [{ tax: 'incl' }, 400], [{ kind: '__proto__' }, 400],
    [{ amount: '330' }, 400], [{ amount: 1.001 }, 400], [{ date: date(15) }, 400],
    [{ sourceUrl: 'https://reseller.example/invoice/123' }, 400], [{ sourceUrl: '' }, 400],
    [{ sourceUrl: 'https://reseller.example:443/' }, 400], [{ sourceUrl: 'https://reseller.example/bill.pdf#page=2' }, 400],
    [{ extra: 'unexpected' }, 400]
  ]) {
    assert.equal((await call('/api/contributions', { ...base, ...error })).status, status, JSON.stringify(error))
  }
  assert.equal((await call('/api/contributions', { ...equipment, notes: 'Contact me at jane@example.com' })).status, 400)
  assert.equal((await call('/api/contributions', { ...equipment, file: 'irrelevant' })).status, 400)
  const malformed = new Request('https://service.example/api/contributions', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{'
  })
  assert.equal((await review(malformed, env, tools)).status, 400)
  assert.equal((await call('/api/contributions', base)).status, 202)
  assert.equal((await call('/api/contributions', {
    ...base, kind: 'used', tax: 'incl', sourceUrl: undefined, date: date(20)
  })).status, 202)
  const stored = JSON.parse(sql.prepare("SELECT payload FROM review_queue WHERE type='price' ORDER BY number LIMIT 1").get().payload)
  assert.deepEqual(stored, { ...base, sourceUrl: 'https://reseller.example/x1' })
  assert.deepEqual(await (await call(`/api/prices?id=${id}&country=FR`)).json(), { id, country: 'FR', indices: [] })
})

test('a concurrent batch respects the hour limit, including decisions in that hour', async t => {
  const { call, sql } = fixtures(t)
  const requests = Array.from({ length: 205 }, () => call('/api/contributions', equipment))
  const responses = await Promise.all(requests)
  assert.equal(responses.filter(response => response.status === 202).length, 200)
  const declined = responses.filter(response => response.status === 429)
  assert.equal(declined.length, 5)
  assert.equal(declined[0].headers.get('Retry-After'), '3600')
  sql.prepare("UPDATE review_queue SET status = 'rejected', decided_at = ?, payload = NULL").run(now())
  assert.equal((await call('/api/contributions', equipment)).status, 429)
})

test('pending capacity releases only on decision or expiry', async t => {
  const { sql, call, env } = fixtures(t)
  sql.prepare(`
    WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i+1 FROM n WHERE i < 2000)
    INSERT INTO review_queue (token_hash, type, payload, received_at)
    SELECT printf('%064x', i), 'equipment', '{}', ? FROM n
  `).run(now() - 3 * 3600)
  assert.equal((await call('/api/contributions', equipment)).status, 429)
  sql.prepare("UPDATE review_queue SET status='rejected', payload=NULL, decided_at=? WHERE number=1").run(now())
  assert.equal((await call('/api/contributions', equipment)).status, 202)
  sql.prepare('UPDATE review_queue SET received_at=? WHERE number BETWEEN 2 AND 2000').run(now() - 91 * 86400)
  assert.equal((await call('/api/contributions', equipment)).status, 202)
  assert.deepEqual(await prune(env), { submissions: 1999, indices: 0 })
})

test('the published index applies country, age, publication time and expiry', async t => {
  const { sql, call, env } = fixtures(t)
  const insert = sql.prepare(`
    INSERT INTO published_price_indices
      (product, country, kind, tax, currency, median, samples, n_sources, oldest, as_of, q1, q3, published_at, expires_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)
  const active = [id, 'FR', 'new', 'excl', 'EUR', 10000, 3, 3, date(5), date(), null, null, now() - 60, now() + 3600]
  assert.throws(() => insert.run(...active.map((item, index) => index === 7 ? 1 : item)), /constraint/i)
  insert.run(...active)
  insert.run(id, 'FR', 'quote', 'excl', 'EUR', 12500, 10, 10, date(15), date(7), 12000, 13000, now() - 60, now() + 3600)
  insert.run(id, 'FR', 'paid', 'excl', 'EUR', 12000, 5, 5, date(181), date(170), null, null, now() - 3600, now() + 3600)
  insert.run(id, 'FR', 'used', 'incl', 'EUR', 10000, 5, 5, date(15), date(7), null, null, now() - 3600, now() - 60)
  insert.run(id, 'FR', 'used', 'excl', 'EUR', 10000, 5, 5, date(15), date(7), null, null, now() + 600, now() + 3600)
  insert.run(id, 'BE', 'new', 'excl', 'EUR', 10600, 3, 3, date(4), date(), null, null, now() - 60, now() + 3600)
  const result = await (await call(`/api/prices?id=${id}&country=FR`)).json()
  assert.deepEqual(result, { id, country: 'FR', indices: [
    { kind: 'new', tax: 'excl', currency: 'EUR', median: 10000, samples: 3, nSources: 3, oldest: date(5), asOf: date() },
    { kind: 'quote', tax: 'excl', currency: 'EUR', median: 12500, samples: 10, nSources: 10, oldest: date(15), asOf: date(7), q1: 12000, q3: 13000 }
  ] })
  assert.equal((await (await call(`/api/prices?id=${id}&country=BE`)).json()).indices[0].median, 10600)
  assert.equal((await call(`/api/prices?id=${id}&country=FR&country=BE`)).status, 400)
  assert.equal((await call('/api/prices?id=missing&country=FR')).status, 404)
  assert.deepEqual(await prune(env), { submissions: 0, indices: 1 })
})

test('existing public part numbers may resemble phone numbers, free text stays protected',async t=>{
  const {env}=fixtures(t)
  const model='Lens 118-131106'
  const catalog={item:key=>key===id?{id,brand:'Example',model}:undefined}
  async function send(changes){
    const body={...equipment,model,notes:'Correction ('+id+'). Dimensions',...changes}
    return review(new Request('https://service.example/api/contributions',{method:'POST',body:JSON.stringify(body),headers:{'Content-Type':'application/json'}}),env,catalog)
  }
  assert.equal((await send({})).status,202)
  assert.equal((await send({notes:'New item'})).status,400)
  assert.equal((await send({model:'Lens 118-131100'})).status,400)
  assert.equal((await send({notes:'Correction ('+id+'). 118-131106'})).status,400)
})
