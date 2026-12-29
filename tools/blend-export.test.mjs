// SPDX-License-Identifier: Apache-2.0
import assert from 'node:assert/strict'
import { copyFile, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { blendLibrary, readBlendLibrary } from './blend-export.mjs'
import rows from '../site/data/hardware.json' with { type: 'json' }
import charts from '../site/data/optics.json' with { type: 'json' }

const dataDir = fileURLToPath(new URL('../site/data/', import.meta.url))

test('Blend Calc series preserve the OAVL compatibility graph and integrated lenses', async () => {
  const library = await readBlendLibrary(dataDir)
  const excluded = new Set(rows.filter(r => ['center','LED'].includes(r.lumensBasis)).map(r => r.id))
  excluded.add('barco-udx-4k22')
  assert.ok(excluded.has('asus-zenbeam-e2') && excluded.has('barco-hdx-w20-flex'))
  const bodies = rows.filter((entry) => entry.kind === 'projector' && !excluded.has(entry.id))
  assert.ok(bodies.some(entry => entry.lightSource === 'LED' && entry.lumensBasis === 'ANSI'))
  assert.equal(library.projectors.length, bodies.length)
  const seriesById = new Map(library.lensSeries.map((series) => [series.id, series]))
  assert.equal(seriesById.size, bodies.length)
  for (const [index, body] of bodies.entries()) {
    const projector = library.projectors[index]
    assert.equal(projector.id, `oavl-${body.id}`)
    assert.deepEqual([projector.nativeWidth, projector.nativeHeight], body.resolution)
    assert.equal(projector.lumens, body.lumens)
    assert.equal(projector.unverified, true)
    const series = seriesById.get(projector.lensSeriesId)
    const configuration = body.lensConfiguration ?? 'integrated'
    const lensIds = body.lenses?.length ? body.lenses.map((id) => `oavl-${id}`) : [`oavl-${configuration}-${body.id}`]
    assert.deepEqual(series.lenses.map((lens) => lens.id), lensIds)
    for (const lens of series.lenses) {
      assert(lens.throwRatioMin > 0)
      assert(lens.throwRatioMax >= lens.throwRatioMin)
    }
  }
})

test('pair notes preserve the Epson chart, coupled shift and lens-specific flux', () => {
  const { projectors, lensSeries } = blendLibrary(rows, { charts })
  const body = projectors.find((projector) => projector.id === 'oavl-epson-eb-pu2213b')
  const series = lensSeries.find((candidate) => candidate.id === body.lensSeriesId)
  const lens = series.lenses.find((candidate) => candidate.id === 'oavl-epson-elplu03s')
  assert.equal(body.lumens, 13000)
  assert.deepEqual([lens.throwRatioMin, lens.throwRatioMax], [0.48, 0.57])
  assert.deepEqual([lens.hShiftPct, lens.vShiftPct], [10, 24])
  assert.match(lens.notes, /Published pair output: 11300 lm/)
  assert.match(lens.notes, /Vertical shift at horizontal limit: 0 to 0%/)
  assert(lens.notes.includes(charts['epson-elplu03s'].source))
})

test('pixel-shifted output and physical matrix are explicit choices', () => {
  const model = 'oavl-panasonic-pt-rq25k'
  const output = blendLibrary(rows).projectors.find((body) => body.id === model)
  const matrix = blendLibrary(rows, { rasterMode: 'matrix' }).projectors.find((body) => body.id === model)
  assert.deepEqual([output.nativeWidth, output.nativeHeight], [3840, 2400])
  assert.deepEqual([matrix.nativeWidth, matrix.nativeHeight], [1920, 1200])
  assert.match(output.notes, /Physical matrix: 1920 × 1200 px/)
})

test('optics keep pair precedence and a conservative symmetric shift range', () => {
  const projector = {
    id: 'body', kind: 'projector', brand: 'Brand', model: 'Body', url: 'https://example.com/body',
    resolution: [1920, 1200], lumens: 3000, lenses: ['zoom', 'prime', 'unknown'],
    lensProfiles: { zoom: { throwRange: [0.5, 0.75], shiftRange: [-0.1, 0.25, -0.5, 0.8] } },
  }
  const lens = { kind: 'lens', brand: 'Brand', url: 'https://example.com/optic', throwRange: [0.6, 0.8] }
  const { lensSeries } = blendLibrary([
    projector,
    { ...lens, id: 'zoom', model: 'Zoom', shiftRange: [-0.15, 0.25, -0.7, 0.8] },
    { ...lens, id: 'prime', model: 'Prime', throwRange: [0.67, 0.67], shiftMode: 'locked', fixedShift: [0, 0.5] },
    { ...lens, id: 'unknown', model: 'Unknown shift' },
  ])
  const [zoom, prime, unknown] = lensSeries[0].lenses
  assert.deepEqual([zoom.throwRatioMin, zoom.throwRatioMax, zoom.hShiftPct, zoom.vShiftPct], [0.5, 0.75, 10, 50])
  assert.deepEqual([prime.throwRatioMin, prime.throwRatioMax, prime.hShiftPct, prime.vShiftPct], [0.67, 0.67, 0, 0])
  assert.match(prime.notes, /Fixed offset H\/V: 0 \/ 50%/)
  assert.equal('hShiftPct' in unknown || 'vShiftPct' in unknown, false)
})

test('the exporter rejects data that does not match the OAVL manifest', async (context) => {
  const dir = await mkdtemp(join(tmpdir(), 'oavl-blend-test-'))
  context.after(() => rm(dir, { recursive: true, force: true }))
  await Promise.all(['manifest.json', 'optics.json'].map((name) => copyFile(join(dataDir, name), join(dir, name))))
  await writeFile(join(dir, 'hardware.json'), '[]\n')
  await assert.rejects(readBlendLibrary(dir), /checksum mismatch for hardware\.json/)
})
