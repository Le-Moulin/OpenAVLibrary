import { test } from 'node:test'
import assert from 'node:assert/strict'
import data from '../site/data/hardware.json' with { type: 'json' }
import charts from '../site/data/optics.json' with { type: 'json' }
import { evaluate, solveZoom, pivotProjection } from '../site/optics.mjs'

const body = data.find(({id}) => id === 'epson-eb-pu2213b')
const lens = data.find(({id}) => id === 'epson-elplu03s')
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} ≠ ${b}`)

test('manufacturer chart round-trips both locked dimensions through the wide and tele equations', () => {
  for (const [orientation, width] of [['landscape', 12], ['portrait', 7.5]]) {
    for (const zoom of [0, .37, 1]) {
      const config = { orientation, width, zoom, lock: 'width' }
      const { distance } = solveZoom(body, lens, charts, config)
      const result = evaluate(body, lens, charts, { ...config, distance })
      assert.equal(result.zoom, 'fit')
      close(result.zoomPosition, zoom)
      close(solveZoom(body, lens, charts, { ...config, width: 3, lock: 'distance', distance }).width, width)
      if (zoom === 0 || zoom === 1) close(distance, result.distanceRange[zoom])
    }
  }
})

test('quarter-turn preserves optical geometry and rotates coupled shift in display coordinates', () => {
  const config = { orientation: 'landscape', width: 15.4, distance: 7.7, x: .1, y: .01 }
  const landscape = evaluate(body, lens, charts, config)
  const pivot = pivotProjection(config, body.resolution, 'portrait')
  const portrait = evaluate(body, lens, charts, { ...config, ...pivot })
  close(portrait.height, config.width)
  close(pivot.width, landscape.height)
  close(portrait.lux, landscape.lux)
  close(portrait.diagonal, landscape.diagonal)
  close(portrait.zoomPosition, landscape.zoomPosition)
  assert.deepEqual(portrait.resolution, [1200, 1920])
  assert.deepEqual(portrait.shift.limits, [-.24, .24, -.1, .1])
  assert.equal(portrait.shift.status, 'outside')
  assert.deepEqual(portrait.shift.horizontal, [0,0])
  const restored = pivotProjection(pivot, body.resolution, 'landscape')
  close(restored.width, config.width)
  assert.equal(restored.x, config.x)
  assert.equal(restored.y, config.y)
})

test('ratio fallback, mechanical limits and uncertain combined travel stay distinguishable', () => {
  const optic = { resolution: [1920,1080], throwRange: [1.4, 2.8], throwDistance: [5, 12], shiftRange: [-.2,.3,-.4,.5] }
  close(solveZoom(optic, undefined, {}, { width: 4, lock: 'width', zoom: .5 }).distance, 8.4)
  const out = evaluate(optic, undefined, {}, { width: 6, distance: 13, x: .1, y: .1 })
  assert.equal(out.zoom, 'distance')
  close(out.distanceRange[0], 8.4)
  close(out.distanceRange[1], 12)
  assert.equal(out.shift.status, 'unknown')
  assert.equal(out.shift.polygon, undefined)
  assert.equal(evaluate({ ...optic, throwRange: [2, 2] }, undefined, {}, { width: 5, distance: 10 }).fixedZoom, true)
})
