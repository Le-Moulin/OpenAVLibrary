// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import { catalog } from '../index.mjs'
import { evaluate, solveZoom } from '../site/optics.mjs'

const root = new URL('../', import.meta.url)
const batch = folder => {
  const dir = new URL('additions/' + folder + '/', root)
  return readdirSync(dir).filter(name => name.endsWith('.json')).sort()
    .flatMap(name => JSON.parse(readFileSync(new URL(name, dir))))
}

test('third batch promotes existing IDs once and exercises each supported optical path', () => {
  const read = name => readFileSync(new URL('site/data/'+name,root))
  const manifest = JSON.parse(read('manifest.json'))
  const hardware = JSON.parse(read('hardware.json'))
  const charts = JSON.parse(read('optics.json'))
  const remaining = JSON.parse(read('projector-inventory.json'))
  const db = catalog(hardware)
  assert.equal(hardware.length, manifest.records)
  assert.equal(remaining.length, manifest.extensions['projector-inventory.json'].records)
  const bodies = batch('projectors-3/full')
  const promoted = new Set(bodies.map(r => r.id))
  assert.equal(bodies.length, promoted.size)
  assert.ok(bodies.length > 0)
  const later = new Set([4,5].flatMap(n => batch('projectors-'+n+'/full')).map(row=>row.id))
  const original = [
    ...batch('inventory'),
    ...batch('projectors-2/minimal').filter(r => !promoted.has(r.id)),
  ]
  const sixth = file => JSON.parse(readFileSync(new URL('additions/projectors-6/'+file+'.json',root)))
  const previous = [...original.filter(r=>!later.has(r.id)), ...batch('projectors-5/minimal')]
  assert.deepEqual(remaining, [...previous.filter(r=>!Object.hasOwn(sixth('requires').inventory,r.id)), ...sixth('inventory'),
    ...JSON.parse(readFileSync(new URL('additions/projectors-7/inventory.json',root)))])
  for (const row of original.filter(r=>later.has(r.id))) assert.equal(db.get(row.id).model,row.model)
  for (const row of remaining) assert.equal(db.get(row.id), undefined)
  for (const row of batch('projectors-2/full')) assert.deepEqual(db.get(row.id), row)
  for (const body of bodies) {
    assert.deepEqual(db.get(body.id), body)
    if (body.lenses) {
      assert.throws(() => db.pair(body.id), /Choose a lens/)
      assert.equal(evaluate(body, null, charts, { width: 3, distance: 4 }), null)
    }
    for (const id of body.lenses ?? [undefined]) {
      const { lens, profile } = db.pair(body.id, id)
      const optic = lens ?? body
      const [x, y] = body.resolution
      const [lo, hi] = profile?.diagonalRange ?? optic.diagonalRange ?? body.diagonalRange ?? [100, 100]
      const width = (lo + hi) / 2 * .0254 * x / Math.hypot(x, y)
      for (const zoom of [0, .5, 1]) {
        const { distance } = solveZoom(body, lens, charts, { lock: 'width', width, zoom })
        const inverse = solveZoom(body, lens, charts, { lock: 'distance', distance, zoom })
        const label = body.id + '/' + id + '/' + zoom
        assert.ok(Number.isFinite(distance) && distance > 0, label)
        assert.ok(Math.abs(inverse.width - width) < 1e-8, label)
        assert.equal(evaluate(body, lens, charts, { width, distance }).zoom, 'fit', label)
      }
    }
  }
  assert.equal(db.get('christie-matrix-4000').lumens, 5200)
  assert.equal(db.get('christie-roadster-hd10k-m').lenses.length, 8)
  assert.equal(db.get('christie-roadster-hd20k-j').lumens, 18000)
  assert.deepEqual(db.get('epson-powerlite-pro-g6970wu').lenses, ['epson-elplm05-pro-g-wuxga'])
  assert.equal(db.get('viewsonic-ls832wu').throwDistance, undefined)
  assert.equal(db.get('digital-projection-titan-laser-33000-4k-uhd').lumens, 31000)
  assert.equal(db.get('digital-projection-titan-laser-26000-4k-uhd').lumens, 25000)
})
