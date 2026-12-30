// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import { catalog } from '../index.mjs'
import { evaluate, solveZoom } from '../site/optics.mjs'

const root = new URL('../', import.meta.url)
function records(tier) {
  const dir = new URL('additions/projectors-5/' + tier + '/', root)
  return readdirSync(dir).filter(n => n.endsWith('.json')).sort()
    .flatMap(n => JSON.parse(readFileSync(new URL(n, dir))))
}
const read = name => JSON.parse(readFileSync(new URL('site/data/'+name,root)))
const bodies = records('full')
const lenses = records('lenses')
const db = catalog([...bodies, ...lenses])

test('batch 5 preserves exact identity, profiles and optical round trips', () => {
  const hardware = read('hardware.json')
  const minimal = read('projector-inventory.json')
  const charts = read('optics.json')
  const combined = catalog(hardware)
  for (const row of [...lenses, ...bodies]) assert.deepEqual(combined.get(row.id), row)
  for (const row of minimal) assert.equal(combined.get(row.id), undefined)
  for (const body of bodies) {
    if (body.lenses) {
      assert.throws(() => combined.pair(body.id), /Choose a lens/)
      assert.equal(evaluate(body, null, charts, { width: 3, distance: 4 }), null)
    }
    for (const id of body.lenses ?? [undefined]) {
      const { lens, profile } = combined.pair(body.id, id)
      const [lo, hi] = profile?.diagonalRange ?? lens?.diagonalRange ?? body.diagonalRange ?? [100, 100]
      const [x, y] = body.resolution
      for (const zoom of [0, .5, 1]) {
        const label = [body.id, id, zoom].join('/')
        // An installation distance limit can narrow the valid diagonal at one zoom endpoint.
        const usable = [.5, .25, .75, .1, .9, 0, 1].some(part => {
          const width = (lo + part * (hi - lo)) * .0254 * x / Math.hypot(x, y)
          const { distance } = solveZoom(body, lens, charts, { lock: 'width', width, zoom })
          assert.ok(Number.isFinite(distance) && distance > 0, label)
          const back = solveZoom(body, lens, charts, { lock: 'distance', distance, zoom })
          assert.ok(Math.abs(back.width - width) < 1e-8, label)
          return evaluate(body, lens, charts, { width, distance }).zoom === 'fit'
        })
        assert.ok(usable, label)
      }
    }
  }
})

test('retain distinct options, configurations and measurement bases', () => {
  assert.equal(db.get('viewsonic-m1').lumensBasis, 'LED')
  assert.equal(db.get('viewsonic-ls510wh-2').opticalZoom, undefined)
  assert.deepEqual(db.get('viewsonic-ls510wh-2').throwRange, [1.3, 1.56])
  assert.deepEqual(db.get('viewsonic-pro10100').lenses.map(id => db.get(id).throwRange),
    [[.99, 1.26], [1.26, 1.58], [1.58, 3]])
  assert.equal(db.get('benq-lh750').power, undefined)
  assert.equal(db.get('benq-tk705sti').throwRatio, .8)
  assert.deepEqual(db.get('benq-tk705i').throwRange, [1, 1.3])
  assert.deepEqual(db.get('barco-udx-u45lc').resolution, [1600, 1200])
  for (const model of ['lw401', 'lw551i']) {
    assert.ok(db.get('christie-' + model).lenses.every(id => !id.includes('121-112105')))
  }
})

test('native distance tables preserve reference checkpoints', () => {
  for (const [id, near, far] of [
    ['infocus-in134', 3.95, 4.40], ['infocus-in2136', 2.54, 3.32],
    ['infocus-inl3148hd', 3.10, 4.96], ['infocus-inl3149wu', 3.02, 4.82],
  ]) {
    const body = db.get(id)
    const [x, y] = body.resolution
    const width = 2.54 * x / Math.hypot(x, y)
    for (const zoom of [0, 1]) {
      const result = solveZoom(body, null, {}, { lock: 'width', width, zoom })
      assert.ok(Math.abs(result.distance - [near, far][zoom]) <= .01, id)
    }
  }
})

test('LED lumen ratings retain geometry without creating an illuminance estimate', () => {
  const ratings = bodies.filter(body => body.lumensBasis === 'LED')
  assert.ok(ratings.length)
  for (const body of ratings) {
    const width = 2
    const distance = width * body.throwRatio
    const result = evaluate(body, null, {}, { width, distance })
    assert.equal(result.publishedFlux, body.lumens)
    assert.equal(result.lux, undefined)
    assert.ok(result.area > 0)
    assert.ok(result.distanceRange[0] > 0)
  }
  const lamp = db.get('benq-th575')
  const result = evaluate(lamp, null, {}, { width: 2, distance: 3 })
  assert.equal(result.lux, lamp.lumens / result.area)
})

test('Casio uses only diagonals with both zoom endpoints', () => {
  for (const [id, near, far] of [
    ['casio-xj-a252', 2.41, 4.75], ['casio-xj-m141', 3.40, 4.93],
    ['casio-xj-m251', 2.88, 4.18], ['casio-xj-v1', 3.07, 3.41], ['casio-xj-v2', 3.07, 3.41],
  ]) {
    const body = db.get(id)
    assert.equal(body.lumensBasis, 'JIS X 6911:2003')
    const [x, y] = body.resolution
    const width = 2.54 * x / Math.hypot(x, y)
    for (const zoom of [0, 1]) {
      const result = solveZoom(body, null, {}, { width, zoom, lock: 'width' })
      assert.ok(Math.abs(result.distance - [near, far][zoom]) < .01, id)
    }
  }
  assert.deepEqual(db.get('casio-xj-a252').diagonalRange, [40, 200])
})

test('Optoma native diagonals intersect physical throw limits in both orientations', () => {
  for (const [id, min, max] of [
    ['hl31lv', 54.0, 148.2], ['zx350e', 22.8, 253.7], ['zh400', 27.9, 300],
    ['zw350e', 27.0, 300], ['hz40hdr', 22.3, 300], ['w405lve', 32.2, 299.5]
  ]) {
    const body = db.get('optoma-' + id)
    const [x,y] = body.resolution
    const scale = .0254 * x / Math.hypot(x,y)
    const [wide,tele] = body.throwRange
    const [near,far] = body.throwDistance
    const [lo,hi] = body.diagonalRange
    const first = Math.max(lo, near / tele / scale)
    const last = Math.min(hi, far / wide / scale)
    assert.equal(+first.toFixed(1), min, id)
    assert.equal(+last.toFixed(1), max, id)
    for (const orientation of ['landscape','portrait']) {
      const result = (inches,distance) => evaluate(body,null,{},{
        orientation, distance, width: inches * scale * (orientation === 'portrait' ? y / x : 1)
      })
      for (const inches of [first, (first + last) / 2, last]) {
        const [a,b] = result(inches, near).distanceRange
        assert.ok(a <= b && a >= near - 1e-8 && b <= far + 1e-8, id)
        assert.equal(result(inches, (a + b) / 2).zoom, 'fit', id)
      }
      for (const inches of [lo,hi,165].filter(n => n >= lo && n <= hi && (n < first || n > last))) {
        const invalid = result(inches, (near + far) / 2)
        assert.equal(invalid.zoom, 'distance', id)
        assert.equal(invalid.noThrow, true, id)
        assert.equal(invalid.distanceRange, undefined, id)
      }
    }
  }
})

test('both comparison and discovery keep the LED unit, never estimate lux from it',async()=>{
  const {compareSetups,findSetups}=await import('../site/finder.mjs')
  const hardware=read('hardware.json'),optics=read('optics.json')
  const args={width:2,distance:2.6},projectorId='asus-zenbeam-e2'
  const comparison=compareSetups({hardware,optics},{...args,choices:[{projectorId},{projectorId:'yaber-k2s'}]})
  const matches=findSetups({hardware,optics},{...args,projectorId,includeUnknown:true})
  for(const entry of [comparison.items[0],matches.items[0]]){
    assert.equal(entry.lumensBasis,'LED')
    assert.equal(entry.lux,undefined)
  }
  assert.equal(comparison.items[1].lumensBasis,'ISO')
})
