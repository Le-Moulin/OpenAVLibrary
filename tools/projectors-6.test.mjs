// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { catalog } from '../index.mjs'
import { evaluate, solveZoom } from '../site/optics.mjs'

const root = new URL('../', import.meta.url)
const read = file => JSON.parse(readFileSync(new URL(file,root)))
test('sixth batch preserves profiles and explicit evidence for every attached lens', () => {
  const part = key => read('additions/projectors-6/'+key+'.json')
  const delta = {projectors:part('projectors'),lenses:part('lenses'),links:part('links'),pending:part('pending'),requires:part('requires')}
  const db = catalog(read('site/data/hardware.json'))
  const charts = read('site/data/optics.json')
  for(const record of [...delta.projectors,...delta.lenses])assert.deepEqual(db.get(record.id),record)
  for(const {projector,lens} of delta.links)assert.equal(db.get(projector).lenses.filter(id=>id===lens).length,1)
  for (const item of delta.pending) assert.equal(db.get(item.projector), undefined)
  for (const id of Object.keys(delta.requires.inventory)) {
    assert.equal(db.get(id).lifecycle, 'discontinued')
  }
  const touched = new Set([...delta.projectors.map(r => r.id), ...delta.links.map(e => e.projector)])
  for (const id of touched) {
    const body = db.get(id)
    if (body.lenses) {
      assert.throws(() => db.pair(id), /Choose a lens/)
      assert.equal(evaluate(body, null, charts, { width: 3, distance: 4 }), null)
    }
    for (const lensId of body.lenses ?? [undefined]) {
      const { lens } = db.pair(id, lensId)
      const [x, y] = body.resolution
      const [lo, hi] = lens?.diagonalRange ?? body.diagonalRange ?? [150, 150]
      const width = (lo + hi) / 2 * .0254 * x / Math.hypot(x, y)
      for (const zoom of [0, .5, 1]) {
        const { distance } = solveZoom(body, lens, charts, { width, zoom, lock: 'width' })
        const back = solveZoom(body, lens, charts, { distance, zoom, lock: 'distance' })
        assert.ok(Math.abs(back.width - width) < 1e-8)
        const result = evaluate(body, lens, charts, { width, distance })
        assert.equal(result.zoom, 'fit', id + '/' + lensId)
        if (lens) {
          assert.equal(result.lux, undefined)
          assert.equal(result.referenceFlux, body.lumens)
        }
      }
    }
  }
  assert.equal(db.get('barco-hdx-4k20-flex').lumens, 17500)
  assert.equal(db.get('barco-hdx-w20-flex').lumensBasis, 'center')
  assert.equal(db.get('barco-rlm-w12').lumens, 10500)
  assert.deepEqual(db.get('panasonic-pt-rz770').size, [.498, .2, .581])
  assert.equal(db.get('panasonic-pt-rz770').lumens, 7000)
  assert.equal(db.get('panasonic-pt-rz570').lumens, 5200)
  assert.deepEqual(db.get('epson-eb-535w').throwRange, [.48, .48])
  assert.ok(db.get('panasonic-pt-dz21k').lenses.includes('panasonic-et-d75le50-dz21k-wuxga'))
  assert.equal(db.get('panasonic-pt-dz21k').lenses.length, 7)
  assert.equal(db.get('panasonic-pt-dz780').lensConfiguration,'supplied')
})
