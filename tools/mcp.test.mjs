// SPDX-License-Identifier: Apache-2.0
import { runInNewContext } from 'node:vm'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import hardware from '../site/data/hardware.json' with { type: 'json' }
import optics from '../site/data/optics.json' with { type: 'json' }
import { createCatalogTools, validateCatalog } from '../mcp/catalog.mjs'
import { createMcpHandler } from '../mcp/server.mjs'

const accessory = {
  id: 'example-frame', kind: 'accessory', accessoryType: 'frame', brand: 'Example',
  model: 'Frame 2200', notes: 'Support à dégagement rapide', url: 'https://example.com/product',
  checked: '2026-12-16', compatibleProjectors: ['epson-eb-pu2213b'],
  compatibilitySource: 'https://example.com/compatibility'
}
const data = { hardware, optics, accessories: [accessory] }
const request = (id, method, params) => ({ jsonrpc: '2.0', id, method, ...(params !== undefined && { params }) })
const initialized = { jsonrpc: '2.0', method: 'notifications/initialized' }
const initialize = protocolVersion => request(1, 'initialize', {
  protocolVersion, capabilities: {}, clientInfo: { name: 'node-test', version: '1.0' }
})
const stateless = () => createMcpHandler({ ...data, requireInitialization: false })

function call(handle, name, args) {
  return handle(request(10, 'tools/call', { name, arguments: args })).result
}

test('negotiates MCP and follows the initialization lifecycle', () => {
  const handle = createMcpHandler(data)
  assert.deepEqual(handle(request('p', 'ping')), { jsonrpc: '2.0', id: 'p', result: {} })
  assert.equal(handle(request(2, 'tools/list')).error.code, -32002)
  assert.equal(handle(initialize('2025-06-18')).result.protocolVersion, '2025-06-18')
  assert.equal(handle(request(3, 'tools/list')).error.code, -32002)
  assert.equal(handle(initialized), undefined)
  const { tools } = handle(request(4, 'tools/list')).result
  assert.deepEqual(tools.map(tool => tool.name), ['search_catalog', 'get_equipment', 'get_compatibility', 'calculate_projection', 'find_projection_setups', 'compare_projection_setups', 'prepare_equipment_proposal', 'prepare_panel_photo', 'calculate_led_wall', 'prepare_equipment_list', 'check_signal_route'])
  assert(tools.every(tool => tool.annotations.readOnlyHint && !tool.annotations.openWorldHint))
  assert.equal(handle(initialize('2025-11-25')).error.code, -32600)
  assert.equal(createMcpHandler(data)(initialize('1900-01-01')).result.protocolVersion, '2025-11-25')
  assert.equal(createMcpHandler(data)(request(8, 'initialize', {})).error.code, -32602)
  assert.equal(handle(request(9, 'tools/list', { cursor: 'unknown' })).error.code, -32602)
})

test('reuses a catalogue across stateless transports without sharing handshake state', () => {
  const catalogue = createCatalogTools(data)
  const handle = createMcpHandler({ catalogue, requireInitialization: false })
  const before = handle(request(8, 'tools/list'))
  assert.equal(handle(initialize('2025-11-25')).result.protocolVersion, '2025-11-25')
  assert.equal(handle(initialized), undefined)
  assert.equal(handle(initialize('2025-06-18')).result.protocolVersion, '2025-06-18')
  assert.deepEqual(handle(request(8, 'tools/list')), before)
  const stdio = createMcpHandler({ catalogue })
  assert.equal(stdio(request(9, 'tools/list')).error.code, -32002)
})

test('filters full text and returns stable nonoverlapping pages', () => {
  const handle = stateless()
  const first = call(handle, 'search_catalog', { query: 'laser', kind: 'projector', brand: 'epson', limit: 3 })
  const a = first.structuredContent
  const b = call(handle, 'search_catalog', { query: 'Laser', kind: 'projector', brand: 'EPSON', limit: 3, offset: a.nextOffset }).structuredContent
  assert(a.total > 6)
  assert.equal(a.total, b.total)
  assert.equal(a.nextOffset, 3)
  assert.deepEqual(JSON.parse(first.content[0].text), a)
  assert(a.items.every(row => row.brand === 'Epson' && row.kind === 'projector'))
  assert(b.items.every(row => !a.items.some(item => item.id === row.id)))
  const frame = call(handle, 'search_catalog', { query: 'degagement support', accessoryType: 'frame' }).structuredContent
  assert.equal(frame.items[0].id, accessory.id)
  assert.equal(frame.total, 1)
  assert.equal(call(handle, 'search_catalog', { query: 'degagement', accessoryType: 'enclosure' }).structuredContent.total, 0)
  assert(!('nextOffset' in frame))
})

test('resolves both directions of lens and accessory links with sources', () => {
  const handle = stateless()
  const f = id => call(handle, 'get_compatibility', { id, limit: 100 }).structuredContent.items
  const pair = { projector: 'epson-eb-pu2213b', lens: 'epson-elplu03s' }
  assert(f(pair.projector).some(row => row.equipment.id === pair.lens && row.relationship === 'lens'))
  assert(f(pair.lens).some(row => row.equipment.id === pair.projector && row.relationship === 'lens'))
  assert.equal(f(pair.projector).find(row => row.equipment.id === accessory.id).source, accessory.compatibilitySource)
  assert.equal(f(accessory.id)[0].equipment.id, pair.projector)
  assert.equal(f('epson-eb-l890e').length, 0)
  const frame = call(handle, 'get_equipment', { id: accessory.id }).structuredContent
  assert.deepEqual(frame.equipment, accessory)
  assert.equal(frame.uri, 'openav://catalog/equipment/' + accessory.id)
})

test('uses the exact manufacturer lens profile, coupled shifts and portrait frame', () => {
  const handle = stateless()
  const args = { projectorId: 'epson-eb-pu2213b', lensId: 'epson-elplu03s', distance: 7.7, width: 15.4, x: .1, y: .01 }
  const { optics: landscape } = call(handle, 'calculate_projection', args).structuredContent
  assert.equal(landscape.zoom, 'fit')
  assert.equal(landscape.shift.status, 'outside')
  assert.equal(landscape.publishedFlux, 11300)
  assert.equal(landscape.height, 9.625)
  assert.equal(Math.round(landscape.lux), 76)
  const { optics: portrait } = call(handle, 'calculate_projection', {
    ...args, width: landscape.height, x: args.y, y: -args.x, orientation: 'portrait', efficiency: .8
  }).structuredContent
  assert.equal(portrait.height, args.width)
  assert.equal(portrait.zoom, 'fit')
  assert.equal(portrait.shift.status, landscape.shift.status)
  assert.deepEqual(portrait.resolution, landscape.resolution.slice().reverse())
  assert(Math.abs(portrait.lux - landscape.lux * .8) < 1e-10)
  const fixed = call(handle, 'calculate_projection', { projectorId: 'epson-eb-l890e', distance: 4, width: 2 }).structuredContent
  assert.equal(fixed.lens, null)
  assert.equal(fixed.optics.zoom, 'fit')
})

test('validates envelopes and tool input and keeps execution errors distinct', () => {
  const handle = stateless()
  for (const payload of [null, [], 0, {}, { jsonrpc: '2.0', id: null, method: 'ping' }]) {
    assert.equal(handle(payload).error.code, -32600)
  }
  assert.equal(handle(request(1, 'unknown')).error.code, -32601)
  assert.equal(handle(request(1, 'tools/call', { name: 'unknown' })).error.code, -32602)
  assert.equal(handle(request(1, 'tools/call', { name: 'search_catalog', arguments: null })).error.code, -32602)
  assert.equal(handle({ jsonrpc: '2.0', method: 'notifications/other' }), undefined)
  for (const args of [{ limit: 0 }, { limit: 101 }, { offset: .5 }, { query: [] }, { kind: 'invalid' }, { typo: true }]) {
    assert(call(handle, 'search_catalog', args).isError)
  }
  for (const args of [
    { projectorId: 'epson-eb-pu2213b', distance: 7, width: 10 },
    { projectorId: 'epson-eb-pu2213b', lensId: 'panasonic-et-dle020', distance: 7, width: 10 },
    { projectorId: 'epson-eb-l890e', distance: 0, width: 10 },
    { projectorId: 'epson-eb-l890e', distance: 7, width: '10' },
    { projectorId: 'epson-eb-l890e', distance: 7, width: 10, efficiency: 1.1 },
    { projectorId: 'epson-eb-l890e', distance: 7, width: 10, orientation: 'sideways' }
  ]) assert(call(handle, 'calculate_projection', args).isError)
  assert(call(handle, 'get_equipment', { id: 'missing-equipment' }).isError)
})

test('publishes documented catalogue resources and validates the data supplied by a transport', () => {
  const handle = stateless()
  const list = handle(request(2, 'resources/list')).result.resources
  assert.equal(list.length, 5)
  const read = uri => handle(request(3, 'resources/read', { uri }))
  assert.equal(JSON.parse(read('openav://catalog/index').result.contents[0].text).total, hardware.length + 1)
  assert.deepEqual(JSON.parse(read('openav://catalog/accessories').result.contents[0].text), [accessory])
  assert.deepEqual(JSON.parse(read('openav://catalog/equipment/example-frame').result.contents[0].text), accessory)
  assert.equal(handle(request(3, 'resources/templates/list')).result.resourceTemplates[0].uriTemplate, 'openav://catalog/equipment/{id}')
  for (const uri of ['file:///etc/hosts', 'openav://catalog/equipment/../index', 'openav://catalog/equipment/no-such-item']) {
    assert.equal(read(uri).error.code, -32002)
  }
  const missingAccessories = createMcpHandler({ hardware, optics, requireInitialization: false })
  assert.deepEqual(JSON.parse(missingAccessories(request(3, 'resources/read', { uri: 'openav://catalog/accessories' })).result.contents[0].text), [])
  assert.throws(() => validateCatalog({ ...data, accessories: [accessory, accessory] }), /Duplicate equipment ID/)
  assert.throws(() => validateCatalog({ ...data, accessories: [{ ...accessory, checked: '2026-02-31' }] }), /Invalid dated equipment identity/)
  assert.throws(() => validateCatalog({ ...data, accessories: [{ ...accessory, compatibleProjectors: ['epson-elplu03s'] }] }), /Invalid accessory-to-projector/)
})

test('runs the stdio process from another working directory and writes only MCP frames', () => {
  const script = fileURLToPath(new URL('../mcp/stdio.mjs', import.meta.url))
  const messages = [
    initialize('2025-11-25'), initialized,
    request('tools', 'tools/list'), request('read', 'resources/read', { uri: 'openav://catalog/equipment/epson-eb-pu2213b' })
  ]
  const output = spawnSync(process.execPath, [script], {
    cwd: '/', encoding: 'utf8', timeout: 5000,
    input: messages.map(message => JSON.stringify(message)).join('\r\n') + '\r\n{junk\r\n'
  })
  assert.ifError(output.error)
  assert.equal(output.status, 0, output.stderr)
  assert.equal(output.stderr, '')
  const lines = output.stdout.trim().split('\n').map(line => JSON.parse(line))
  assert.deepEqual(lines.map(line => line.id), [1, 'tools', 'read', undefined])
  assert.equal(lines[0].result.serverInfo.name, 'open-av-library')
  assert.equal(lines[1].result.tools.length, 11)
  assert.equal(JSON.parse(lines[2].result.contents[0].text).id, 'epson-eb-pu2213b')
  assert.equal(lines[3].error.code, -32700)
})

test('links preserve device mode, displayed shift and efficiency within calculator reload limits', () => {
  const handle = stateless()
  const args = { projectorId: 'barco-udx-4k32', lensId: 'barco-tldplus-1-5-2-1', mode: '2560x1600',
    distance: 7.7, width: 2.5, orientation: 'portrait', x: -.025, y: .075, efficiency: .84 }
  const calculate = overrides => call(handle, 'calculate_projection', { ...args, ...overrides })
  const response = calculate({})
  const out = response.structuredContent
  assert.deepEqual(JSON.parse(response.content[0].text), out)
  assert.equal(out.calculatorUrl, 'https://openavlibrary.org/#calculator/barco-udx-4k32?lens=barco-tldplus-1-5-2-1&width=2.5&distance=7.7&x=-2.5&y=7.5&efficiency=84&orientation=portrait&lock=free&mode=2560x1600')
  assert.deepEqual(out.optics.selectedPixels.resolution, [1600, 2560])
  assert.equal(out.optics.selectedPixels.ppm, 640)
  assert.equal(out.projector.libraryUrl, 'https://openavlibrary.org/equipment/' + args.projectorId)
  assert.equal(call(handle, 'get_equipment', { id: args.lensId }).structuredContent.libraryUrl, out.lens.libraryUrl)
  assert(calculate({ mode: '1600x2560' }).isError)
  for (const limit of [{ width: 100000 }, { distance: 100000 }, { x: -1000 }, { y: 1000 }]) {
    const result = calculate(limit).structuredContent
    assert(!result.calculatorUrl && result.calculatorLinkWarning)
  }
  const fixed = call(handle, 'calculate_projection', { projectorId: 'epson-eb-l890e', width: 2, distance: 4, efficiency: 0 })
  assert.equal(fixed.structuredContent.calculatorUrl, 'https://openavlibrary.org/#calculator/epson-eb-l890e?width=2&distance=4&x=0&y=0&efficiency=0&orientation=landscape&lock=free')
})

test('projection card negotiates with the parent, renders text and opens only catalogue links on demand', () => {
  const handle = stateless()
  const tool = handle(request(1, 'tools/list')).result.tools.find(t => t.name === 'calculate_projection')
  const uri = tool._meta.ui.resourceUri
  assert.equal(uri, tool._meta['openai/outputTemplate'])
  assert(handle(request(2, 'resources/list')).result.resources.some(r => r.uri === uri))
  const [resource] = handle(request(3, 'resources/read', { uri })).result.contents
  assert.equal(resource.mimeType, 'text/html;profile=mcp-app')
  assert.equal(handle(request(4, 'resources/read', { uri: uri + '?extra' })).error.code, -32002)
  const nodes = {}, messages = []
  const parent = { postMessage: m => messages.push(m) }
  const document = { getElementById: id => nodes[id] ??= { dataset: {} } }
  const window = { addEventListener: (type, cb) => { window[type] = cb } }
  const notify = (data, source = parent) => window.message({ source, origin: 'null', data: { jsonrpc: '2.0', ...data } })
  runInNewContext(resource.text.split('<script>')[1].split('</script>')[0], { parent, document, window, URL })
  const init = messages[0]
  assert.equal(init.method, 'ui/initialize')
  notify({ id: init.id, result: { protocolVersion: init.params.protocolVersion } })
  assert.equal(messages[1].method, 'ui/notifications/initialized')
  const params = call(handle, 'calculate_projection', { projectorId: 'epson-eb-l890e', width: 2, distance: 4 })
  const event = { method: 'ui/notifications/tool-result', params }
  notify(event, {})
  assert.equal(nodes.model, undefined)
  params.structuredContent.projector.model = '<img src=x>'
  notify(event)
  assert.match(nodes.model.textContent, /<img src=x>/)
  assert.equal(nodes.distance.textContent, '4 m')
  nodes.units.onclick()
  assert.match(nodes.distance.textContent, / ft$/)
  assert.equal(messages.length, 2)
  nodes.open.onclick()
  assert.equal(messages[2].method, 'ui/open-link')
  assert.equal(messages[2].params.url, params.structuredContent.calculatorUrl)
  params.structuredContent.calculatorUrl = 'https://openavlibrary.org@invalid.example/#calculator/x?width=2'
  notify(event)
  assert(nodes.open.hidden && !nodes.open.onclick)
  notify({ method: event.method, params: { isError: true } })
  assert(nodes.card.hidden)
})
