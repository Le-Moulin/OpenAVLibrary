// SPDX-License-Identifier: Apache-2.0
import {outputTerms,outputs,projectedPixels} from '../site/pixels.mjs'
import { catalog } from '../index.mjs'
import { evaluate } from '../site/optics.mjs'

export const equipmentKinds = ['projector', 'lens', 'led', 'truss', 'base', 'accessory']
export const accessoryTypes = ['frame', 'enclosure']
export const idPattern = '^[a-z0-9]+(?:-[a-z0-9]+)*$'
const stableId = new RegExp(idPattern)
export const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value)

const isText = value => typeof value === 'string' && value.trim().length > 0
const isId = value => typeof value === 'string' && stableId.test(value)
const isReference = value => {
  if (!isText(value)) return false
  try {
    const url = new URL(value)
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password
  } catch {
    return false
  }
}
const isDate = value => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(value)
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === value
}
const isIdList = value => Array.isArray(value) && value.every(isId) && new Set(value).size === value.length

function validateIdentity(row, kinds) {
  if (!isObject(row) || !isId(row.id) || !kinds.includes(row.kind) ||
      !isText(row.brand) || !isText(row.model) || !isReference(row.url) || !isDate(row.checked)) {
    throw new TypeError('Invalid dated equipment identity: ' + (row?.id ?? '(missing ID)'))
  }
}

export function validateCatalog({ hardware, optics, accessories = [] }) {
  if (!Array.isArray(hardware) || !isObject(optics) || !Array.isArray(accessories)) {
    throw new TypeError('Expected hardware/accessories arrays and an optical chart map')
  }
  for (const row of hardware) validateIdentity(row, equipmentKinds.slice(0, -1))
  for (const row of accessories) {
    validateIdentity(row, ['accessory'])
    if (!accessoryTypes.includes(row.accessoryType) || !isIdList(row.compatibleProjectors) ||
        (row.compatibilitySource !== undefined && !isReference(row.compatibilitySource))) {
      throw new TypeError('Invalid accessory type or compatibility: ' + row.id)
    }
  }
  const db = catalog(hardware.concat(accessories))
  for (const row of hardware) {
    if (row.lenses !== undefined && (row.kind !== 'projector' || !isIdList(row.lenses) ||
        row.lenses.some(id => db.get(id)?.kind !== 'lens'))) {
      throw new TypeError('Invalid projector-to-lens references: ' + row.id)
    }
  }
  for (const row of accessories) {
    if (row.compatibleProjectors.some(id => db.get(id)?.kind !== 'projector')) {
      throw new TypeError('Invalid accessory-to-projector references: ' + row.id)
    }
  }
  const isRule = pair => Array.isArray(pair) && pair.length === 2 &&
    pair.every(Number.isFinite) && pair[0] > 0
  for (const [id, chart] of Object.entries(optics)) {
    const item = db.get(id)
    if (!['lens', 'projector'].includes(item?.kind) || !isObject(chart) ||
        !isRule(chart.wide) || !isRule(chart.tele) || chart.wide[0] > chart.tele[0] ||
        !isReference(chart.source) ||
        (chart.bodies !== undefined && (!isIdList(chart.bodies) || item.kind !== 'lens' ||
          chart.bodies.some(body => !db.get(body)?.lenses?.includes(id))))) {
      throw new TypeError('Invalid optical chart: ' + id)
    }
  }
  return db
}

const normalize = value => value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
  .replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

function collectText(value, result = []) {
  if (typeof value === 'string' || typeof value === 'number') result.push(String(value))
  if (value !== null && typeof value === 'object') {
    for (const part of Object.values(value)) collectText(part, result)
  }
  return result
}

export const resourceBase = 'openav://catalog/'
export const equipmentUri = id => resourceBase + 'equipment/' + id

const publicSite = 'https://openavlibrary.org'
const libraryUrl = id => publicSite + '/equipment/' + id

// Mirror initializeCalculator in site/app.js. Never offer a link that silently
// drops a dimension or offset and reopens with the calculator defaults.
function calculatorLink(projectorId, lensId, { width, distance, x, y, efficiency, orientation, mode }) {
  const values = { width, distance, x: x * 100, y: y * 100, efficiency: efficiency * 100 }
  if (Object.values(values).some(value => Math.abs(value) >= 100000)) {
    return { calculatorLinkWarning: 'The web calculator requires dimensions in metres and absolute percentages below 100000.' }
  }
  const params = new URLSearchParams({ ...(lensId && { lens: lensId }), ...values, orientation, lock: 'free', ...(mode && { mode }) })
  return { calculatorUrl: publicSite + '/#calculator/' + projectorId + '?' + params }
}

function summary(row) {
  const { id, kind, brand, model, url, checked, accessoryType } = row
  return { id, kind, brand, model, url, checked, ...(row.lensConfiguration && {lensConfiguration:row.lensConfiguration}), ...(row.inventoryOnly && {inventoryOnly:true}), ...(accessoryType && { accessoryType }), uri: equipmentUri(id), libraryUrl: libraryUrl(id) }
}

function paginate(items, { limit = 20, offset = 0 }) {
  const page = { items: items.slice(offset, offset + limit), total: items.length, offset, limit }
  if (offset + limit < items.length) page.nextOffset = offset + limit
  return page
}

export class ToolError extends Error {}

export function createCatalogTools({ hardware, optics, accessories = [], inventory = [], pjlink }) {
  const db = validateCatalog({ hardware, optics, accessories })
  const basics=inventory.map(r=>({...r,kind:'projector',inventoryOnly:true}))
  const lookup = new Map()
  for (const r of basics) {
    validateIdentity(r,['projector'])
    if(db.get(r.id)||lookup.has(r.id))throw new TypeError('Duplicate inventory ID')
    lookup.set(r.id,r)
  }
  const item=id=>db.get(id)??lookup.get(id)
  const rows = hardware.concat(accessories,basics)
  const searchIndex = rows.map(row => ({ row, text: normalize(collectText(row).join(' ')+' '+outputTerms(row)), brand: normalize(row.brand) }))
  const links = new Map(rows.map(row => [row.id, []]))
  function connect(a, b, relationship, source) {
    links.get(a.id).push({ equipment: summary(b), relationship, source })
    links.get(b.id).push({ equipment: summary(a), relationship, source })
  }
  for (const projector of hardware) {
    for (const id of projector.lenses ?? []) {
      const lens = db.get(id)
      connect(projector, lens, 'lens', projector.lensProfiles?.[id]?.source ?? projector.source ?? projector.url)
    }
  }
  for (const accessory of accessories) {
    for (const id of accessory.compatibleProjectors) {
      connect(db.get(id), accessory, 'accessory', accessory.compatibilitySource ?? accessory.url)
    }
  }
  function get(id) {
    const row = item(id)
    if (!row) throw new ToolError('Unknown equipment ID: ' + id)
    return row
  }
  return {
    resources: {
      index: {
        total: rows.length,
        counts: Object.fromEntries(equipmentKinds.map(kind => [kind, rows.filter(row => row.kind === kind).length])),
        collections: ['hardware', 'optics', 'accessories'].map(name => resourceBase + name)
      },
      hardware, optics, accessories, inventory:basics
    },
    item,
    search({ query = '', kind, brand, accessoryType, ...page }) {
      const text = normalize(query)
      const terms = text ? text.split(' ') : []
      const manufacturer = brand === undefined ? undefined : normalize(brand)
      const matching = searchIndex.filter(entry => (!kind || entry.row.kind === kind) &&
        (manufacturer === undefined || entry.brand === manufacturer) &&
        (!accessoryType || entry.row.accessoryType === accessoryType) &&
        terms.every(term => entry.text.includes(term)))
      return paginate(matching.map(entry => summary(entry.row)), page)
    },
    equipment({ id }) {
      const equipment=get(id)
      const profile=pjlink?.profiles?.[pjlink?.models?.[id]]
      const control=profile && {...profile,source:pjlink.sources[profile.source],checked:pjlink.checked}
      return { equipment, uri:equipmentUri(id), libraryUrl:libraryUrl(id), ...(control && {pjlink:control}) }
    },
    compatibility({ id, ...page }) {
      return { equipment: summary(get(id)), ...paginate(links.get(id), page) }
    },
    projection({ projectorId, lensId, distance, width, x = 0, y = 0, efficiency = 1, orientation = 'landscape', mode }) {
      if(lookup.has(projectorId))throw new ToolError('Inventory record only. Optical data unavailable.')
      let pair
      try {
        pair = db.pair(projectorId, lensId)
      } catch (error) {
        throw new ToolError(error.message)
      }
      const modes = outputs(pair.body)
      if (mode !== undefined && !modes.some(size => size.join('x') === mode)) {
        throw new ToolError('Output mode is not documented for this projector.')
      }
      const input = { distance, width, x, y, efficiency, orientation, ...(mode && { mode }) }
      const result = evaluate(pair.body, pair.lens, optics, input)
      if (!result) throw new ToolError('This projector and lens combination is not listed.')
      result.pixelModes = modes.map(r => projectedPixels(pair.body, r.join('x'), width, orientation === 'portrait'))
      result.selectedPixels = projectedPixels(pair.body, mode, width, orientation === 'portrait')
      const encoded = JSON.stringify(result, (key, value) => {
        if (typeof value === 'number' && !Number.isFinite(value)) {
          throw new ToolError('The supplied dimensions exceed the calculation range.')
        }
        return value
      })
      return { projector: summary(pair.body), lens: pair.lens ? summary(pair.lens) : null, input, optics: JSON.parse(encoded), ...calculatorLink(projectorId, lensId, input) }
    }
  }
}
