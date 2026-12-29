// SPDX-License-Identifier: Apache-2.0
import { findSetups, compareSetups } from '../site/finder.mjs'
import { prepareProposal } from '../site/proposal.mjs'
import { preparePanel } from '../site/photo-handoff.mjs'
import { wallSummary, billOfMaterials, signalCheck } from './planning.mjs'
import { card, cardHtml } from './projection-card.mjs'
import {
  accessoryTypes, createCatalogTools, equipmentKinds, idPattern, isObject, resourceBase, ToolError
} from './catalog.mjs'

export const protocolVersions = Object.freeze(['2025-11-25', '2025-06-18'])
const mimeType = 'application/json'
const equipmentPrefix = resourceBase + 'equipment/'
const stableId = new RegExp(idPattern)
const id = { type: 'string', pattern: idPattern, maxLength: 160 }
const number = { type: 'number' }
const positive = { type: 'number', exclusiveMinimum: 0 }
const pagination = {
  limit: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
  offset: { type: 'integer', minimum: 0, maximum: Number.MAX_SAFE_INTEGER, default: 0 }
}

function tool(name, title, description, properties, required = []) {
  return {
    name, title, description,
    inputSchema: { type: 'object', properties, required, additionalProperties: false },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }
  }
}

const tools = [
  tool('search_catalog', 'Search the equipment catalogue',
    'Search catalogue text, model identifiers and specifications. Records marked inventoryOnly cannot be used for projection. Query words can appear in any order. Use nextOffset with the same filters to read the next page.', {
      query: { type: 'string', maxLength: 500, default: '' },
      kind: { type: 'string', enum: equipmentKinds },
      brand: { type: 'string', minLength: 1, maxLength: 120 },
      accessoryType: { type: 'string', enum: accessoryTypes },
      ...pagination
    }),
  tool('get_equipment', 'Read an equipment specification',
    'Return the dated catalogue entry and its source references. Use the exact ID returned by search_catalog.', { id }, ['id']),
  tool('get_compatibility', 'Find documented compatible equipment',
    'Find listed lenses and accessories for a projector, or listed projectors for a lens or accessory. An empty result means there is no documented match in this catalogue.',
    { id, ...pagination }, ['id']),
  tool('calculate_projection', 'Evaluate projector geometry',
    'Evaluate the published zoom and simultaneous shift constraints and estimate average illuminance when a documented flux applies. Share calculatorUrl when present to reopen the calculation. Use libraryUrl for equipment pages.', {
      projectorId: id,
      mode: { type: 'string', maxLength: 24, description: 'Documented device raster, e.g. 3840x2160 before portrait rotation. Changes pixel density only.' },
      lensId: { ...id, description: 'Required for a projector with interchangeable lenses.' },
      distance: { ...positive, description: 'Optical distance along the nominal axis in metres.' },
      width: { ...positive, description: 'Projected image width in metres.' },
      x: { ...number, default: 0, description: 'Horizontal shift in fractions of the full displayed width, positive right.' },
      y: { ...number, default: 0, description: 'Vertical shift in fractions of the full displayed height, positive up.' },
      efficiency: { ...number, minimum: 0, maximum: 1, default: 1, description: 'Fraction of published flux reaching the image.' },
      orientation: { type: 'string', enum: ['landscape', 'portrait'], default: 'landscape' }
    }, ['projectorId', 'distance', 'width'])
]

const {width,distance,x,y,orientation,efficiency} = tools[3].inputSchema.properties
const setup = {width,distance,x,y,orientation,efficiency}
const textField = maxLength=>({type:'string',minLength:1,maxLength})
const count = maximum=>({type:'integer',minimum:1,maximum})
const list = (properties,required,minItems,maxItems)=>({
  type:'array',minItems,maxItems,items:{type:'object',properties,required,additionalProperties:false}
})
tools.push(
  tool('find_projection_setups','Find projection setups',
    'Search documented projector and lens combinations for a displayed width and throw in metres. Shift uses full-frame fractions. Return searchUrl and selected calculatorUrl links. Uncertain results are opt-in. Prefer 5 results.',
    {...setup, brand:textField(120),projectorId:id,lensId:id,minLux:{type:'number',minimum:0},minPixels:{type:'integer',minimum:0,description:'Minimum horizontal pixels after rotation.'},includeUnknown:{type:'boolean',default:false},limit:{...count(20),default:5},offset:pagination.offset},['width','distance']),
  tool('compare_projection_setups','Compare projection setups',
    'Compare two to four distinct setups on the same screen. Keep outside and unknown results visible. Share comparisonUrl for interactive adjustments.',
    {...setup,choices:list({projectorId:id,lensId:id},['projectorId'],2,4)},['width','distance','choices']),
  tool('prepare_equipment_proposal','Prepare an equipment draft',
    'Draft only. For a correction supply an existing id. For a new model supply manufacturer, model and category. Provide a public manufacturer source and short factual notes. Never include personal or confidential material. Return reviewUrl to the user. Nothing has been submitted.',
    {id,manufacturer:textField(80),model:textField(100),category:{type:'string',enum:equipmentKinds},sourceUrl:textField(1024),notes:textField(240),lang:{type:'string',enum:['en','fr','de','es']}},['sourceUrl','notes']),
  tool('prepare_panel_photo','Prepare a local front or rear panel crop',
    'Build a studioUrl only. The user selects a local photo in OAVL. Supply verified face width and height in mm together or omit both. Optional corners are normalized x,y from top left clockwise, eight comma-separated decimals without spaces. No image, upload, download or permission grant.',
    {id,view:{type:'string',enum:['front','rear','other']},widthMm:positive,heightMm:positive,corners:textField(519)},['id','view']),
  tool('calculate_led_wall','Calculate a flat LED wall',
    'Use a cabinet ID to calculate array dimensions, resolution, mass and documented electrical power. Does not size rigging or circuits.',
    {id,columns:count(50),rows:count(20)},['id','columns','rows']),
  tool('prepare_equipment_list','Build a bill of materials',
    'List quantities and documented unit mass. Optional prices in a single currency are user inputs, never catalogue prices. Missing costs and mass stay unknown. Do not send sensitive purchase terms.',
    {lines:list({id,quantity:count(10000),unitPrice:{type:'number',minimum:0,maximum:100000000}},['id','quantity'],1,40),currency:textField(3)},['lines']),
  tool('check_signal_route','Check socket roles',
    'With no arguments list devices in the systems extension. Supply fromId and toId for socket lists, then fromPort and toPort for a preliminary connection check. Never claim signal compatibility from sockets alone.',
    {fromId:id,toId:id,fromPort:id,toPort:id})
)

tools.find(def => def.name === 'calculate_projection')._meta = {
  ui: { resourceUri: card.uri }, 'openai/outputTemplate': card.uri
}

const resourceTitles = {
  index: ['Catalogue index', 'Counts by equipment family and the collection URIs.'],
  hardware: ['Hardware catalogue', 'Published projectors, lenses, LED panels, trusses and bases.'],
  optics: ['Optical charts', 'Manufacturer distance rules and documented projector applicability.'],
  accessories: ['Accessory catalogue', 'Frames and enclosures with documented projector compatibility.']
}
const resources = Object.entries(resourceTitles).map(([name, [title, description]]) => ({
  uri: resourceBase + name, name, title, description, mimeType
}))
resources.push(card)
const resourceTemplates = [{
  uriTemplate: equipmentPrefix + '{id}', name: 'equipment', title: 'Equipment specification', mimeType
}]

function invalidValue(value, rules) {
  if (rules.type === 'boolean') return typeof value !== 'boolean'
  if (rules.type === 'array') {
    if (!Array.isArray(value) || value.length < rules.minItems || value.length > rules.maxItems) return true
    for (const row of value) {
      if (!isObject(row)) return true
      validateArguments(row, rules.items)
    }
    return false
  }
  if (rules.type === 'string') {
    return typeof value !== 'string' ||
      (rules.minLength !== undefined && value.length < rules.minLength) ||
      (rules.maxLength !== undefined && value.length > rules.maxLength) ||
      (rules.enum !== undefined && !rules.enum.includes(value)) ||
      (rules.pattern !== undefined && !stableId.test(value))
  }
  return !Number.isFinite(value) || (rules.type === 'integer' && !Number.isInteger(value)) ||
    (rules.minimum !== undefined && value < rules.minimum) ||
    (rules.exclusiveMinimum !== undefined && value <= rules.exclusiveMinimum) ||
    (rules.maximum !== undefined && value > rules.maximum)
}

function validateArguments(args, { required, properties }) {
  for (const field of required) {
    if (!Object.hasOwn(args, field)) throw new ToolError('Missing argument: ' + field)
  }
  for (const [field, value] of Object.entries(args)) {
    if (!Object.hasOwn(properties, field)) throw new ToolError('Unknown argument: ' + field)
    if (invalidValue(value, properties[field])) throw new ToolError('Invalid argument: ' + field)
  }
}

class RpcError extends Error {
  constructor(code, message) {
    super(message)
    this.code = code
  }
}

const rpcError = (id, code, message) => ({
  jsonrpc: '2.0', ...(id !== undefined && { id }), error: { code, message }
})
const hasRequestId = value => typeof value === 'string' || Number.isSafeInteger(value)
export const parseError = () => rpcError(undefined, -32700, 'Parse error')

function asToolResult(data) {
  return { content: [{ type: 'text', text: JSON.stringify(data) }], structuredContent: data }
}

/** Accepts one decoded MCP request. Returns a JSON-RPC response, or undefined for a notification. */
export function createMcpHandler({
  hardware, optics, systems = [], inventory = [], pjlink, accessories = [], catalogue = createCatalogTools({ hardware, optics, accessories, inventory, pjlink }),
  requireInitialization = true, version = '0.8.1-dev'
}) {
  const source = catalogue.resources
  const draftSource = {...source,hardware:source.hardware.concat(source.inventory || [])}
  const implementations = new Map([
    ['search_catalog', catalogue.search],
    ['get_equipment', catalogue.equipment],
    ['get_compatibility', catalogue.compatibility],
    ['calculate_projection', catalogue.projection],
    ['find_projection_setups', args=>findSetups(source,{limit:5,...args})],
    ['compare_projection_setups', args=>compareSetups(source,args)],
    ['prepare_equipment_proposal', args=>prepareProposal(draftSource,args)],
    ['prepare_panel_photo', args=>preparePanel(draftSource,args)],
    ['calculate_led_wall', args=>wallSummary(catalogue,args)],
    ['prepare_equipment_list', args=>billOfMaterials(catalogue,args)],
    ['check_signal_route', args=>signalCheck(systems,args)]
  ])
  let initialized = false
  let ready = !requireInitialization

  function initialize(params) {
    const { protocolVersion, capabilities, clientInfo } = params
    if (typeof protocolVersion !== 'string' || !isObject(capabilities) || !isObject(clientInfo) ||
        typeof clientInfo.name !== 'string' || typeof clientInfo.version !== 'string') {
      throw new RpcError(-32602, 'Invalid initialization parameters')
    }
    if (requireInitialization) {
      if (initialized) throw new RpcError(-32600, 'Already initialized')
      initialized = true
    }
    return {
      protocolVersion: protocolVersions.includes(protocolVersion) ? protocolVersion : protocolVersions[0],
      capabilities: { tools: {}, resources: {} },
      serverInfo: { name: 'open-av-library', version }
    }
  }

  function callTool(params) {
    if (typeof params.name !== 'string' || (params.arguments !== undefined && !isObject(params.arguments))) {
      throw new RpcError(-32602, 'Expected a tool name and an arguments object')
    }
    const definition = tools.find(tool => tool.name === params.name)
    if (!definition) throw new RpcError(-32602, 'Unknown tool: ' + params.name)
    const args = params.arguments ?? {}
    try {
      validateArguments(args, definition.inputSchema)
      return asToolResult(implementations.get(params.name)(args))
    } catch (error) {
      if (!(error instanceof ToolError || error instanceof RangeError || error instanceof TypeError)) throw error
      return { isError: true, content: [{ type: 'text', text: error.message }] }
    }
  }

  function readResource({ uri }) {
    if (typeof uri !== 'string') throw new RpcError(-32602, 'Expected a resource URI')
    if (uri === card.uri) {
      return { contents: [{ uri, mimeType: card.mimeType, text: cardHtml,
        _meta: { ui: { prefersBorder: true, csp: { connectDomains: [], resourceDomains: [] } } }
      }] }
    }
    const name = uri.slice(resourceBase.length)
    let data
    if (uri.startsWith(resourceBase) && Object.hasOwn(catalogue.resources, name)) {
      data = catalogue.resources[name]
    } else if (uri.startsWith(equipmentPrefix)) {
      const equipmentId = uri.slice(equipmentPrefix.length)
      if (stableId.test(equipmentId)) data = catalogue.item(equipmentId)
    }
    if (data === undefined) throw new RpcError(-32002, 'Resource not found')
    return { contents: [{ uri, mimeType, text: JSON.stringify(data) }] }
  }

  const handlers = new Map([
    ['tools/list', () => ({ tools })],
    ['tools/call', callTool],
    ['resources/list', () => ({ resources })],
    ['resources/templates/list', () => ({ resourceTemplates })],
    ['resources/read', readResource]
  ])
  const listMethods = new Set(['tools/list', 'resources/list', 'resources/templates/list'])

  return message => {
    const id = hasRequestId(message?.id) ? message.id : undefined
    if (!isObject(message) || message.jsonrpc !== '2.0') return rpcError(id, -32600, 'Invalid request')
    if (!Object.hasOwn(message, 'method') && (Object.hasOwn(message, 'result') || Object.hasOwn(message, 'error'))) {
      // The server does not initiate requests.
      return undefined
    }
    if (typeof message.method !== 'string' || !message.method ||
        (Object.hasOwn(message, 'id') && id === undefined)) {
      return rpcError(id, -32600, 'Invalid request')
    }
    if (id === undefined) {
      if (message.method === 'notifications/initialized' && initialized &&
          (message.params === undefined || isObject(message.params))) ready = true
      return undefined
    }
    try {
      if (message.params !== undefined && !isObject(message.params)) {
        throw new RpcError(-32602, 'Expected an object for params')
      }
      const params = message.params ?? {}
      let result
      if (message.method === 'ping') {
        result = {}
      } else if (message.method === 'initialize') {
        result = initialize(params)
      } else {
        const execute = handlers.get(message.method)
        if (!execute) throw new RpcError(-32601, 'Method not found')
        if (!ready) throw new RpcError(-32002, 'MCP connection is not initialized')
        if (listMethods.has(message.method) && params.cursor !== undefined) {
          throw new RpcError(-32602, 'Invalid pagination cursor')
        }
        result = execute(params)
      }
      return { jsonrpc: '2.0', id, result }
    } catch (error) {
      if (error instanceof RpcError) return rpcError(id, error.code, error.message)
      return rpcError(id, -32603, 'Internal error')
    }
  }
}
