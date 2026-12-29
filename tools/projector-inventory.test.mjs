// SPDX-License-Identifier: Apache-2.0
import { test } from 'node:test'
import assert from 'node:assert/strict'
import data from '../site/data/hardware.json' with { type: 'json' }
import charts from '../site/data/optics.json' with { type: 'json' }
import { evaluate, solveZoom } from '../site/optics.mjs'
import { blendLibrary } from './blend-export.mjs'

const find = id => data.find(r => r.id === id)

test('each new integrated or supplied optical range round-trips at a supported diagonal', () => {
  const bodies = data.filter(r => r.kind === 'projector' && r.factSources && !r.lenses?.length)
  assert.ok(bodies.length)
  for (const body of bodies) {
    const [w, h] = body.resolution
    const [lo, hi] = body.diagonalRange ?? [100, 100]
    for (const zoom of [0, 1]) {
      // At a given zoom only part of the stated image range may fit the throw limits.
      const widthAt = inches => inches * .0254 * w / Math.hypot(w, h)
      const widthFor = distance => solveZoom(body, null, charts, { lock: 'distance', distance, zoom }).width
      const min = body.throwDistance ? Math.max(widthAt(lo), widthFor(body.throwDistance[0])) : widthAt(lo)
      const max = body.throwDistance ? Math.min(widthAt(hi), widthFor(body.throwDistance[1])) : widthAt(hi)
      assert.ok(min <= max, body.id)
      const width = (min + max) / 2
      const { distance } = solveZoom(body, null, charts, { lock: 'width', width, zoom })
      const inverse = solveZoom(body, null, charts, { lock: 'distance', distance, zoom })
      assert.ok(Math.abs(inverse.width - width) < 1e-8, body.id)
      assert.equal(evaluate(body, null, charts, { width, distance }).zoom, 'fit', body.id)
    }
  }
})

test('supplied zooms stay separate from bare bodies and optional optics', () => {
  const kit = find('panasonic-pt-rz990')
  const bare = find('panasonic-pt-rz990l')
  assert.deepEqual(kit.throwRange, [1.71, 2.41])
  assert.equal(kit.size[2], .581)
  assert.equal(bare.size[2], .538)
  assert.ok(bare.lenses.length)
  assert.equal(evaluate(kit, find(bare.lenses[0]), charts, { width: 3, distance: 6 }), null)
  assert.equal(blendLibrary([kit]).lensSeries[0].lenses[0].name, 'PT-RZ990 supplied lens')
})

test('fixed Captiva keeps its nominal range and unknown offset', () => {
  const body = find('christie-captiva-dwu500s')
  const result = evaluate(body, null, charts, { width: 3, distance: .75 })
  assert.deepEqual(result.distanceRange, [.75, .75])
  assert.equal(result.shift.status, 'unknown')
  assert.equal(evaluate(body, null, charts, { width: 2, distance: .5 }).zoom, 'diagonal')
})
