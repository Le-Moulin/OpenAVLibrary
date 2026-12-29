// SPDX-License-Identifier: Apache-2.0
// Portable between the MCP process, the worker and the static catalogue.
// No I/O. Validate both when creating a link and when reading an untrusted hash.
const categories = ['projector', 'lens', 'led', 'truss', 'base', 'accessory']
const fields = ['id', 'manufacturer', 'model', 'category', 'sourceUrl', 'notes', 'lang']
const controls = /[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069\ud800-\udfff]/u
const contact = /[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?<!\w)\+?\d(?:[ ().-]?\d){8,}(?!\w)/i
const credentials = /(?:\b(?:token|secret|password|passwd|api[_-]?key|signature|access[_-]?token|authorization)\s*[:=/]|\bbearer\s+\S+|\b(?:sk-|ghp_|github_pat_)[a-z0-9_-]{12,})/i
const domain = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/
const privateHost = /(?:^|\.)(?:local|localhost|internal|onion|lan|home|invalid|drive\.google\.com|docs\.google\.com|dropbox\.com|onedrive\.live\.com|1drv\.ms|sharepoint\.com)$/
const privatePath = /(?:^|[/_.-])(?:invoices?|factures?|documents?|receipts?|factura|account|private|checkout|drive|login|secrets?|tokens?|password|session)(?:$|[/_.-])/i
const attachment = /\.(?:pdf|docx?|xlsx?|odt|ods|zip|jpe?g|png|heic|gif|webp)(?:\/|$)/i

function check(condition, message = 'Use a public HTTPS product page or specification PDF without credentials or personal data.') {
  if (!condition) throw new TypeError(message)
}

function text(value, field, limit, knownModel = false) {
  check(typeof value === 'string' && value.trim() && value.length <= limit, 'Provide ' + field + ' (1–' + limit + ' characters).')
  check(!controls.test(value) && (knownModel || !contact.test(value)) && !credentials.test(value) && !/https?:\/\/|<[/!a-z]/i.test(value),
    'Use plain technical text without links, contact details or secrets.')
  return value.trim()
}

// Same public source format as the review service. Never carry query parameters
// into the draft. The only supported deep link is a page in a PDF.
function source(value) {
  check(typeof value === 'string' && value.length <= 1024 && !controls.test(value) && !value.includes('\\'))
  const authority = value.trim().match(/^https:\/\/([^/?#]+)/i)?.[1]
  check(authority && !/[:@%]/.test(authority))
  let url, path, extra
  try {
    url = new URL(value)
    path = decodeURIComponent(url.pathname)
    extra = decodeURIComponent(url.search + url.hash)
  } catch { check(false) }
  const host = url.hostname.replace(/\.$/, '')
  check(domain.test(host) && !privateHost.test(host))
  const pdf = /\.pdf$/i.test(path)
  check(!controls.test(path) && !/[\\@?#%<>]/.test(path) && !contact.test(path) && !credentials.test(path) &&
    !privatePath.test(path) && !attachment.test(pdf ? path.slice(0, -4) : path))
  check(!credentials.test(extra) && !contact.test(extra))
  const page = pdf && /^#page=[1-9]\d{0,4}$/.test(url.hash) ? url.hash : ''
  const result = 'https://' + host + (url.pathname.replace(/\/+$/, '') || '/') + page
  check(result.length <= 1024)
  return result
}

export const notesLimit = id => 240 - (id ? ('Correction (' + id + '). ').length : 0)

function normalize({hardware, accessories = []}, args) {
  check(args && typeof args === 'object' && !Array.isArray(args) &&
    Object.keys(args).every(key => fields.includes(key)), 'Invalid proposal fields.')
  const {id, lang = 'en'} = args
  check(['en', 'fr', 'es', 'de'].includes(lang), 'Unsupported language.')
  let item
  if (id !== undefined) {
    check(typeof id === 'string' && /^[a-z0-9][a-z0-9_-]{0,127}$/.test(id), 'Invalid equipment ID.')
    item = hardware.find(row => row.id === id) || accessories.find(row => row.id === id)
    check(item, 'Unknown equipment ID.')
  }
  const {manufacturer = item?.brand, model = item?.model, category = item?.kind} = args
  check(categories.includes(category), 'Provide a valid equipment category.')
  // Some public catalogue model numbers match the telephone heuristic.
  // Never apply that exception to notes, new references or edited models.
  const proposal = {
    id, manufacturer: text(manufacturer, 'manufacturer', 80),
    model: text(model, 'model', 100, !!item && model === item.model),
    category, sourceUrl: source(args.sourceUrl), notes: text(args.notes, 'notes', notesLimit(id))
  }
  return {item, proposal}
}

const route = id => '#contribute' + (id ? '/' + id : '') + '?draft='

export function prepareProposal(catalog, args) {
  const {item, proposal} = normalize(catalog, args)
  if (item) {
    if (proposal.manufacturer === item.brand) delete proposal.manufacturer
    if (proposal.model === item.model) delete proposal.model
    if (proposal.category === item.kind) delete proposal.category
  }
  const fragment = encodeURIComponent(JSON.stringify(proposal)).replace(/['()!*]/g, c => '%' + c.charCodeAt(0).toString(16))
  return {
    reviewUrl: 'https://openavlibrary.org/?lang=' + (args.lang ?? 'en') + route(proposal.id) + fragment,
    kind: proposal.id ? 'correction' : 'addition',
    submitted: false
  }
}

export function readProposal(catalog, hash) {
  check(typeof hash === 'string' && hash.length <= 10000, 'Invalid proposal link.')
  const parts = hash.split('?draft=')
  check(parts.length === 2, 'Invalid proposal link.')
  const {proposal} = normalize(catalog, JSON.parse(decodeURIComponent(parts[1])))
  check(parts[0] + '?draft=' === route(proposal.id), 'Proposal target mismatch.')
  return proposal
}
