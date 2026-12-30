// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { catalog } from '../index.mjs'
import { evaluate, solveZoom } from '../site/optics.mjs'

const root = new URL('../', import.meta.url)
const read = file => JSON.parse(readFileSync(new URL(file,root)))
const widthAt = (body, inches) => inches * .0254 * body.resolution[0] / Math.hypot(...body.resolution)

test('append-only projection profiles, native charts and measured lens output', () => {
  const part = key => read('additions/projectors-7/'+key+'.json')
  const delta = {projectors:part('projectors'),lenses:part('lenses'),inventory:part('inventory'),optics:part('optics')}
  const db = catalog(read('site/data/hardware.json'))
  const charts = read('site/data/optics.json')
  for(const record of [...delta.projectors,...delta.lenses])assert.deepEqual(db.get(record.id),record)
  for(const [key,rule] of Object.entries(delta.optics))assert.deepEqual(charts[key],rule)
  assert.equal(delta.projectors.length, 23)
  assert.equal(delta.lenses.length, 117)
  assert.equal(Object.keys(delta.optics).length, 31)
  for (const row of delta.inventory) assert.equal(db.get(row.id), undefined)
  let pairs = 0
  for (const body of delta.projectors) {
    if (body.lenses) {
      assert.throws(() => db.pair(body.id), /Choose a lens/)
      pairs += body.lenses.length
    }
    for (const key of body.lenses ?? [undefined]) {
      const { lens } = db.pair(body.id, key)
      const bounds = lens?.diagonalRange ?? body.diagonalRange
      for (const inches of bounds ?? [100]) {
        const width = widthAt(body, inches)
        for (const zoom of [0, .5, 1]) {
          const { distance } = solveZoom(body, lens, charts, { lock: 'width', width, zoom })
          const back = solveZoom(body, lens, charts, { lock: 'distance', distance, zoom })
          assert.ok(Math.abs(back.width - width) < 1e-8)
          const result = evaluate(body, lens, charts, { width, distance })
          assert.equal(result.zoom, 'fit', key ?? body.id)
          if (key in delta.optics) assert.deepEqual(result.chart, charts[key])
          if (lens && !body.lensProfiles?.[key]) assert.equal(result.lux, undefined)
        }
      }
      if (bounds) for (const inches of [bounds[0] - 1, bounds[1] + 1]) {
        const width = widthAt(body, inches)
        const { distance } = solveZoom(body, lens, charts, { lock: 'width', width, zoom: 0 })
        assert.notEqual(evaluate(body, lens, charts, { width, distance }).zoom, 'fit')
      }
    }
  }
  assert.equal(pairs, 124)
  // Independent 100-inch table points in centimetres (Epson pp. 20 and 22).
  for (const [model, wide, tele, flux] of [
    ['elplm15',337,549,15000], ['elplu03',101,123,11800], ['elplu03s',101,123,12800],
    ['elplu04',136,165,14200], ['elplw06',254,348,14300], ['elplw08',184,259,14700],
    ['elplm10',519,797,14900], ['elplm11',757,1160,14200], ['elpll08',1128,1589,14200],
  ]) {
    const body = db.get('epson-eb-l1755u')
    const lens = db.get(body.id + '-' + model)
    const width = widthAt(body, 100)
    for (const [zoom, cm] of [wide, tele].entries()) {
      const { distance } = solveZoom(body, lens, charts, { lock: 'width', width, zoom })
      assert.ok(Math.abs(distance * 100 - cm) <= 1, model)
      assert.equal(evaluate(body, lens, charts, { width, distance }).publishedFlux, flux)
    }
  }
  assert.equal(db.get('epson-eb-l1505uh').lensProfiles['epson-eb-l1505uh-elplu03'].lumens, 10400)
  // PT-RS20K, manual p. 45. Never apply the adjacent WUXGA table.
  const rs = db.get('panasonic-pt-rs20k')
  for (const [suffix, near, far] of [
    ['6',2.01,2.41], ['10',2.82,3.64], ['20',3.63,5.28], ['30',5.24,10.21],
    ['40',10.10,16.19], ['8',16.01,30.36], ['50',1.50,1.50],
  ]) {
    const lens = db.get(rs.id + '-et-d75le' + suffix)
    for (const [zoom, metres] of [near, far].entries()) {
      const { distance } = solveZoom(rs, lens, charts, { lock: 'width', width: widthAt(rs,100), zoom })
      assert.ok(Math.abs(metres - distance) < .01)
    }
  }
  const mz = db.get('panasonic-pt-mz770')
  const zoomLens = db.get(mz.lenses[0])
  for (const [zoom, metres] of [4.18,7.16].entries()) {
    const { distance } = solveZoom(mz, zoomLens, charts, { lock: 'width', width: widthAt(mz,120), zoom })
    assert.ok(Math.abs(metres - distance) < .01)
  }
  assert.equal(db.get('barco-hdx-w18').lumens, 16500)
  assert.equal(db.get('barco-hdx-w12').lumens, 11000)
})
