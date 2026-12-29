// SPDX-License-Identifier: Apache-2.0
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
    'Search catalogue text, model identifiers and specifications. Query words can appear in any order. Use nextOffset with the same filters to read the next page.', {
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
  hardware, optics, accessories = [], catalogue = createCatalogTools({ hardware, optics, accessories }),
  requireInitialization = true, version = '0.7.0'
}) {
  const implementations = new Map([
    ['search_catalog', catalogue.search],
    ['get_equipment', catalogue.equipment],
    ['get_compatibility', catalogue.compatibility],
    ['calculate_projection', catalogue.projection]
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
      if (!(error instanceof ToolError)) throw error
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
