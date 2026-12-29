// SPDX-License-Identifier: Apache-2.0
import { evaluate } from './optics.mjs'

const origin = 'https://openavlibrary.org/'
const fullName = item => [item.brand, item.model].filter(Boolean).join(' ')
function check(ok, message) {
  if (!ok) throw new RangeError(message)
}
function geometry({width, distance, x = 0, y = 0, efficiency = 1, orientation = 'landscape'}) {
  for (const [key, value] of Object.entries({width, distance})) {
    check(Number.isFinite(value) && value > 0 && value < 100000, key + ' must be positive and below 100000 m.')
  }
  for (const [key, value] of Object.entries({x, y})) {
    check(Number.isFinite(value) && Math.abs(value * 100) < 100000, key + ' must be a fraction with absolute value below 1000.')
  }
  check(Number.isFinite(efficiency) && efficiency >= 0 && efficiency <= 1, 'efficiency must be between 0 and 1.')
  check(['landscape', 'portrait'].includes(orientation), 'Invalid orientation.')
  return {width, distance, x, y, efficiency, orientation}
}
function calculator(projectorId, lensId, {width, distance, x, y, efficiency, orientation}) {
  const params = new URLSearchParams({...(lensId && {lens:lensId}), width, distance, x:x*100, y:y*100, efficiency:efficiency*100, orientation, lock:'free'})
  return origin + '#calculator/' + projectorId + '?' + params
}
function setup(body, lens, optics, input) {
  const r = evaluate(body, lens, optics, input)
  check(r, 'Unlisted projector and lens combination.')
  const {zoom, distanceRange, zoomPosition, fixedZoom, fixedShift, resolution, height, publishedFlux, referenceFlux, lux, power} = r
  check([r.height, r.area, r.lux, r.zoomPosition, r.effectiveRatio, ...(r.distanceRange || [])]
    .every(value => value == null || Number.isFinite(value)) && r.area !== 0,
    'The supplied dimensions exceed the calculation range.')
  const shift = r.shift.status
  const unknowns = []
  if (zoom === 'unknown') unknowns.push('zoom')
  if (shift === 'unknown') unknowns.push('shift')
  if (!Number.isFinite(lux)) unknowns.push('lux')
  if (!resolution) unknowns.push('resolution')
  const outside = !['fit','unknown'].includes(zoom) || shift === 'outside'
  return {
    projectorId:body.id, projectorName:fullName(body), lensId:lens?.id ?? null, lensName:lens ? fullName(lens) : null,lensConfiguration:body.lensConfiguration,
    status:outside ? 'outside' : unknowns.length ? 'unknown' : 'fit', unknowns,
    ...(r.placement ? {placement:r.placement} : {}),
    zoom, shift, distanceRange, zoomPosition, fixedZoom, fixedShift,
    shiftHorizontal:r.shift.horizontal, shiftVertical:r.shift.vertical, interpolated:r.shift.interpolated,
    resolution, height, publishedFlux, referenceFlux, lux, power, lumensBasis:r.lumensBasis
  }
}
function linked(items, input) {
  return items.map(item => ({...item, calculatorUrl:calculator(item.projectorId, item.lensId, input)}))
}
const index = rows => new Map(rows.map(row => [row.id, row]))
const findUrl = params => origin + 'find.html?' + params

/** Only listed pairs or integrated optics. Incomplete results are opt-in and never displace known fits. */
export function findSetups({hardware, optics}, options = {}) {
  const input = geometry(options)
  const {brand, projectorId, lensId, minLux = 0, minPixels = 0, includeUnknown = false, offset = 0, limit = 20} = options
  check(Number.isFinite(minLux) && minLux >= 0, 'Invalid minLux.')
  check(Number.isSafeInteger(minPixels) && minPixels >= 0, 'Invalid minPixels.')
  check(Number.isSafeInteger(offset) && offset >= 0, 'Invalid offset.')
  check(Number.isSafeInteger(limit) && limit >= 1 && limit <= 100, 'Invalid limit.')
  check(typeof includeUnknown === 'boolean', 'Invalid includeUnknown.')
  const byId = index(hardware)
  for (const [value, kind] of [[projectorId,'projector'],[lensId,'lens']]) {
    if (value !== undefined) check(byId.get(value)?.kind === kind, 'Unknown ' + kind + '.')
  }
  if (brand !== undefined) check(typeof brand === 'string' && brand.trim(), 'Invalid brand.')
  const matches = []
  for (const body of hardware) {
    if (body.kind !== 'projector' || (projectorId && body.id !== projectorId) ||
        (brand && body.brand.toLowerCase() !== brand.trim().toLowerCase())) continue
    for (const id of body.lenses?.length ? body.lenses : [null]) {
      if (lensId && lensId !== id) continue
      const lens = id ? byId.get(id) : undefined
      if (id && lens?.kind !== 'lens') continue
      const item = setup(body, lens, optics, input)
      if (item.status === 'outside' || (!includeUnknown && item.status === 'unknown')) continue
      // An unknown value can be flagged, but cannot negate a known exclusion.
      if ((item.lux != null && item.lux < minLux) || (item.resolution && item.resolution[0] < minPixels)) continue
      matches.push(item)
    }
  }
  matches.sort((a,b) => a.unknowns.length - b.unknowns.length || (b.lux ?? -1) - (a.lux ?? -1) ||
    a.projectorId.localeCompare(b.projectorId) || (a.lensId || '').localeCompare(b.lensId || ''))
  const params = new URLSearchParams(input)
  for (const [key,value] of Object.entries({brand, projectorId, lensId, minLux, minPixels, includeUnknown, offset, limit})) {
    if (value) params.set(key, value)
  }
  const total = matches.length
  return {total, limit, offset, ...(offset+limit < total && {nextOffset:offset+limit}),
    items:linked(matches.slice(offset,offset+limit), input), searchUrl:findUrl(params)}
}

/** Keep choice order and report failed tests, even when geometry changes after selection. */
export function compareSetups({hardware, optics}, options = {}) {
  const input = geometry(options)
  const {choices} = options
  check(Array.isArray(choices) && choices.length >= 2 && choices.length <= 4, 'Choose two to four setups.')
  const byId = index(hardware)
  const params = new URLSearchParams(input)
  const seen = new Set()
  const items = choices.map(choice => {
    const body = byId.get(choice?.projectorId)
    check(body?.kind === 'projector', 'Unknown projector.')
    const lens = choice.lensId == null ? undefined : byId.get(choice.lensId)
    check(choice.lensId == null || lens?.kind === 'lens', 'Unknown lens.')
    const key = body.id + ':' + (lens?.id || '')
    check(!seen.has(key), 'Duplicate setup.')
    seen.add(key)
    params.append('pick', key)
    return setup(body, lens, optics, input)
  })
  return {total:items.length, items:linked(items, input), comparisonUrl:findUrl(params)}
}
