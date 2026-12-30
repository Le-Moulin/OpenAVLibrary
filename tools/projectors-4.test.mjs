// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import { catalog } from '../index.mjs'
import { evaluate, solveZoom } from '../site/optics.mjs'

const root = new URL('../', import.meta.url)
const folder = new URL('additions/projectors-4/full/', root)
const bodies = readdirSync(folder).filter(n => n.endsWith('.json')).sort()
  .flatMap(n => JSON.parse(readFileSync(new URL(n, folder))))
const atDiagonal = (body, inches) => {
  const [w, h] = body.resolution
  return inches * .0254 * w / Math.hypot(w, h)
}

test('batch 4 preserves exact identity, profiles and optical round trips', () => {
  const read = name => JSON.parse(readFileSync(new URL('site/data/'+name,root)))
  const hardware = read('hardware.json')
  const minimal = read('projector-inventory.json')
  const charts = read('optics.json')
  const db = catalog(hardware)
  for (const r of minimal) assert.equal(db.get(r.id), undefined)
  const additions=JSON.parse(readFileSync(new URL('additions/projectors-6/links.json',root)))
  for (const body of bodies) {
    const extra=additions.filter(edge=>edge.projector===body.id).map(edge=>edge.lens)
    assert.deepEqual(db.get(body.id), extra.length?{...body,lenses:[...body.lenses,...extra]}:body)
    if (body.lenses) {
      assert.throws(() => db.pair(body.id), /Choose a lens/)
      assert.equal(evaluate(body, null, charts, { width: 3, distance: 4 }), null)
    }
    for (const id of body.lenses ?? [undefined]) {
      const { lens, profile } = db.pair(body.id, id)
      const [lo, hi] = profile?.diagonalRange ?? lens?.diagonalRange ?? body.diagonalRange ?? [150, 150]
      const width = atDiagonal(body, (lo + hi) / 2)
      for (const zoom of [0, .5, 1]) {
        const { distance } = solveZoom(body, lens, charts, { lock: 'width', width, zoom })
        const label = [body.id, id, zoom].join('/')
        assert.ok(Number.isFinite(distance) && distance > 0, label)
        const inverse = solveZoom(body, lens, charts, { lock: 'distance', distance, zoom })
        assert.ok(Math.abs(inverse.width - width) < 1e-8, label)
        assert.equal(evaluate(body, lens, charts, { width, distance }).zoom, 'fit', label)
      }
    }
  }
  assert.equal(db.get('digital-projection-m-vision-laser-21000-wu').size, undefined)
  assert.equal(db.get('digital-projection-m-vision-laser-21000-wu').weight, undefined)
  assert.equal(db.get('panasonic-pt-dz780').lensConfiguration, 'supplied')
  assert.equal(db.get('christie-cp2208-lp').lumens, 8000)
  assert.equal(db.get('epson-pro-l1715snl').resolution[0], 1400)
  assert.deepEqual(db.get('epson-powerlite-pro-g6970wu').throwRange, [3.18, 5.03])
  assert.equal(db.get('yaber-k2s').throwRatio, 1.54)
})

test('100-inch native-format distances match independent manual checkpoints', () => {
  const db = catalog(bodies)
  const points = [
    ['nec-np-m403x', 3.088, 5.258, .0021],
    ['nec-np-m403w', 2.611, 4.447, .0021],
    ['nec-np-m333xs', 1.156, 1.156, .0021],
    ['nec-np-m303ws', .973, .973, .0021],
    ['nec-np-m403h', 2.651, 4.632, .0021],
    ['epson-powerlite-1770w', 2.26, 2.71, .009],
    ['epson-powerlite-992f', 2.95, 4.78, .009],
    ['epson-home-cinema-2350', 2.94, 4.77, .009],
    ['ricoh-pj-wxl4760', 100 / 89.110, 100 / 89.110, 1e-8],
  ]
  for (const [id, wide, tele, tolerance] of points) {
    const body = db.get(id)
    for (const zoom of [0, 1]) {
      const width = atDiagonal(body, 100)
      const result = solveZoom(body, null, {}, { lock: 'width', width, zoom })
      assert.ok(Math.abs(result.distance - [wide, tele][zoom]) <= tolerance, id)
    }
  }
})
