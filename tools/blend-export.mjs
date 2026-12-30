// SPDX-License-Identifier: Apache-2.0
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { catalog, raster } from '../index.mjs'
import { chartFor } from '../site/optics.mjs'

const validRange = (range) => Array.isArray(range) && range.length === 2 &&
  range.every(Number.isFinite) && range[0] > 0 && range[1] >= range[0]
const percentage = (fraction) => Number((100 * fraction).toFixed(8))
const source = (item) => item?.source ?? item?.url

function symmetricShift(range) {
  if (!Array.isArray(range) || range.length !== 4 || !range.every(Number.isFinite)) return {}
  const [left, right, bottom, top] = range
  // The receiving format has no signed limits. Preserve the travel available in both directions.
  return {
    ...(left <= 0 && right >= 0 ? { hShiftPct: percentage(Math.min(-left, right)) } : {}),
    ...(bottom <= 0 && top >= 0 ? { vShiftPct: percentage(Math.min(-bottom, top)) } : {}),
  }
}

function blendLens({ body, lens, profile }, charts) {
  const optic = lens ?? body
  const range = profile?.throwRange ?? optic.throwRange
  if (!validRange(range)) throw new Error(`Missing or invalid throw range for ${body.id} / ${optic.id}`)

  const configuration = body.lensConfiguration === 'supplied' ? 'supplied' : 'integrated'
  const mode = profile?.shiftMode ?? optic.shiftMode
  const shift = mode === 'locked' || mode === 'none' ? [0, 0, 0, 0] : profile?.shiftRange ?? optic.shiftRange
  const shiftAtLimit = profile?.shiftAtLimit ?? optic.shiftAtLimit
  const shiftEnvelope = profile?.shiftEnvelope ?? optic.shiftEnvelope
  const fixedShift = profile?.fixedShift ?? optic.fixedShift
  const diagonal = profile?.diagonalRange ?? optic.diagonalRange ?? body.diagonalRange
  const distance = profile?.throwDistance ?? optic.throwDistance
  const chart = chartFor(body, lens, charts)
  const notes = [
    `OAVL ${optic.id}${optic.checked ? `, reviewed ${optic.checked}` : ''}.`,
    source(optic),
    profile?.source && `Pair specifications: ${profile.source}`,
    Number.isFinite(profile?.lumens) && `Published pair output: ${profile.lumens} lm. Blend Calc uses projector lumens.`,
    chart?.source && `Distance chart: ${chart.source}. Blend Calc uses the nominal throw ratios.`,
    validRange(diagonal) && `Image diagonal: ${diagonal.join('–')} in.`,
    validRange(distance) && `Throw distance: ${distance.join('–')} m.`,
    shift?.length === 4 && `Signed shift L/R/B/T: ${shift.map(percentage).join(' / ')}% of full frame.`,
    shiftAtLimit && `Vertical shift at horizontal limit: ${shiftAtLimit.map(percentage).join(' to ')}% of full frame.`,
    shiftEnvelope && `Shift envelope: ${shiftEnvelope}.`,
    fixedShift && `Fixed offset H/V: ${fixedShift.map(percentage).join(' / ')}% of full frame.`,
    optic.throwModel === 'ust' && 'Check the manufacturer’s ultra-short-throw setback datum.',
    (profile?.shiftSource ?? optic.shiftSource) && `Shift source: ${profile?.shiftSource ?? optic.shiftSource}`,
  ].filter(Boolean).join('\n')
  return {
    id: lens ? `oavl-${lens.id}` : `oavl-${configuration}-${body.id}`,
    name: lens ? lens.model : `${body.model} ${configuration} lens`,
    throwRatioMin: range[0], throwRatioMax: range[1],
    ...symmetricShift(shift), notes,
  }
}

export function blendLibrary(rows, { charts = {}, rasterMode = 'output' } = {}) {
  if (!['output', 'matrix'].includes(rasterMode)) throw new Error('Raster must be output or matrix')
  const database = catalog(rows)
  const projectors = []
  const lensSeries = []
  for (const body of database.find('', 'projector')) {
    // The target has a required numeric output field and no measurement basis.
    if (['LED', 'center'].includes(body.lumensBasis) || body.id === 'barco-udx-4k22') continue
    const dimensions = rasterMode === 'matrix' ? body.matrixResolution ?? body.resolution : body.resolution
    if (!raster(body.resolution) || !raster(dimensions) || !Number.isFinite(body.lumens) || body.lumens <= 0) {
      throw new Error(`Missing or invalid raster or rated lumens for ${body.id}`)
    }
    const [nativeWidth, nativeHeight] = dimensions
    const seriesId = `oavl-series-${body.id}`
    const lensIds = body.lenses?.length ? body.lenses : [undefined]
    const optics = lensIds.map((id) => blendLens(database.pair(body.id, id), charts))
    const notes = [
      `OAVL ${body.id}${body.checked ? `, reviewed ${body.checked}` : ''}.`,
      source(body),
      `Published output raster: ${body.resolution.join(' × ')} px.`,
      body.matrixResolution && `Physical matrix: ${body.matrixResolution.join(' × ')} px.`,
      rasterMode === 'matrix' && !body.matrixResolution && 'Physical matrix unknown. Using the published output raster.',
      body.lumensBasis && `Rated flux: ${body.lumens} ${body.lumensBasis} lm.`,
    ].filter(Boolean).join('\n')
    projectors.push({
      id: `oavl-${body.id}`, brand: body.brand, model: body.model, nativeWidth, nativeHeight,
      lumens: body.lumens, lensSeriesId: seriesId, unverified: true, notes,
    })
    lensSeries.push({ id: seriesId, brand: body.brand, name: `${body.model} compatible optics`, lenses: optics })
  }
  return { projectors, lensSeries }
}

export async function readBlendLibrary(dataDir, rasterMode = 'output') {
  const read = (file) => readFile(resolve(dataDir, file))
  const manifest = JSON.parse(await read('manifest.json'))
  if (manifest.format !== 'oavl-1') throw new Error(`Unsupported OAVL format: ${manifest.format}`)
  const [rows, charts] = await Promise.all(['hardware.json', 'optics.json'].map(async (file) => {
    const bytes = await read(file)
    const checksum = createHash('sha256').update(bytes).digest('hex')
    if (checksum !== manifest.sha256?.[file]) throw new Error(`OAVL manifest checksum mismatch for ${file}`)
    return JSON.parse(bytes)
  }))
  return blendLibrary(rows, { charts, rasterMode })
}

async function main() {
  const { values } = parseArgs({ options: {
    'data-dir': { type: 'string', default: fileURLToPath(new URL('../site/data/', import.meta.url)) },
    raster: { type: 'string', default: 'output' },
    help: { type: 'boolean', short: 'h' },
  } })
  if (values.help) {
    console.log('Usage: node tools/blend-export.mjs [--data-dir DIR] [--raster output|matrix] > blend-calc-library.json')
    return
  }
  const library = await readBlendLibrary(values['data-dir'], values.raster)
  process.stdout.write(`${JSON.stringify(library, null, 2)}\n`)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error.message)
    process.exitCode = 1
  })
}
