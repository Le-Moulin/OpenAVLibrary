// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { test } from 'node:test'
import { catalog } from '../index.mjs'
import { evaluate, solveZoom } from '../site/optics.mjs'

const root = new URL('../', import.meta.url)
test('published projector batches are disjoint, checksummed and usable at the documented range', () => {
  const read = name => readFileSync(new URL('site/data/'+name,root))
  const batch = tier => {
    const dir = new URL('additions/projectors-2/'+tier+'/',root)
    return readdirSync(dir).filter(p=>p.endsWith('.json')).flatMap(p=>JSON.parse(readFileSync(new URL(p,dir))))
  }
  const manifest = JSON.parse(read('manifest.json'))
  for (const [name, info] of Object.entries({ ...manifest.sha256, ...manifest.extensions })) {
    assert.equal(createHash('sha256').update(read(name)).digest('hex'), info.sha256 ?? info)
  }
  const hardware = JSON.parse(read('hardware.json'))
  const inventory = JSON.parse(read('projector-inventory.json'))
  const charts = JSON.parse(read('optics.json'))
  const db = catalog(hardware)
  assert.equal(manifest.records, hardware.length)
  assert.equal(manifest.extensions['projector-inventory.json'].records, inventory.length)
  for(const item of batch('minimal')){
    if(db.get(item.id))assert.equal(db.get(item.id).model,item.model)
    else assert.deepEqual(inventory.find(i=>i.id===item.id),item)
  }
  for (const item of inventory) assert.equal(db.get(item.id), undefined)
  assert.equal(db.get('christie-4k1000a-ks').model,'4K1000A-KS')
  assert.ok(db.get('christie-4k1000-ks'))
  assert.equal(db.get('viewsonic-ls832wu').throwDistance, undefined)
  assert.equal(db.get('benq-lh860st').power, undefined)
  assert.deepEqual(db.get('viewsonic-ls960wu').size, [.486, .186, .433])
  for (const body of batch('full')) {
    assert.deepEqual(db.get(body.id),body)
    const width = 2.4
    assert.deepEqual(db.pair(body.id).throwRange, body.throwRange)
    for (const zoom of [0, 1]) {
      const { distance } = solveZoom(body, null, charts, { lock: 'width', width, zoom })
      assert.ok(Math.abs(distance - width * body.throwRange[zoom]) < 1e-8)
      assert.equal(evaluate(body, null, charts, { width, distance }).zoom, 'fit')
      const inverse = solveZoom(body, null, charts, { lock: 'distance', distance, zoom })
      assert.ok(Math.abs(inverse.width - width) < 1e-8)
    }
  }
})
