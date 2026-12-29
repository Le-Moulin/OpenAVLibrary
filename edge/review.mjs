// SPDX-License-Identifier: Apache-2.0

const day = 86400
const retention = 90 * day
const queueLimit = 2000
const hourlyLimit = 200
const contributionPath = '/api/contributions'
const categories = ['projector', 'lens', 'led', 'truss', 'base', 'accessory']
const priceAges = Object.freeze({ new: 14, quote: 90, paid: 180, used: 365 })
const countries = new Set(`
  AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO
  BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ
  DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP
  GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG
  KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML
  MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE
  PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL
  SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM
  US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW
`.trim().split(/\s+/))
const productId = /^[a-z0-9][a-z0-9_-]{0,127}$/
const tokenShape = /^[A-Za-z0-9_-]{43}$/
const controls = /[\u0000-\u001f\u007f]/u
const contact = /[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?<!\w)\+?\d(?:[ ().-]?\d){8,}(?!\w)/i
const hostname = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/
const privatePath = /(?:^|[/_.-])(?:invoices?|factures?|receipts?|factura|account|private|checkout|drive|login)(?:$|[/_.-])/i
const filePath = /\.(?:pdf|docx?|xlsx?|odt|ods|zip|jpe?g|png|heic|gif|webp)(?:\/|$)/i
const fileHosts = new Set(['drive.google.com', 'docs.google.com', 'dropbox.com', 'www.dropbox.com', 'onedrive.live.com', '1drv.ms'])

class ReviewError extends Error {
  constructor(message, status = 400) {
    super(message)
    this.status = status
  }
}

function reply(body, status = 200, extra = {}) {
  return Response.json(body, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
      ...extra
    }
  })
}

function checkFields(body, fields) {
  if (Object.keys(body).some(key => !fields.includes(key))) {
    throw new ReviewError('Unknown fields. Submit equipment facts without attachments or contact details.')
  }
}

function shortText(body, key, max, optional = false) {
  const value = Object.hasOwn(body, key) ? body[key] : optional ? '' : undefined
  if (typeof value !== 'string' || value.length > max || (!optional && !value.trim())) {
    throw new ReviewError(`Invalid ${key}.`)
  }
  if (controls.test(value) || contact.test(value) || /https?:\/\//i.test(value)) {
    throw new ReviewError('Use technical text and put the public reference in the source field.')
  }
  return value.trim()
}

function sourceUrl(value, required, equipment = false) {
  if ((value == null || typeof value === 'string' && !value.trim()) && !required) return null
  if (typeof value !== 'string' || value.length > 1024 || controls.test(value) || value.includes('\\')) {
    throw new ReviewError('Use a public HTTPS source URL.')
  }
  const text = value.trim()
  const authority = text.match(/^https:\/\/([^/?#]+)/i)?.[1]
  if (!authority || /[:@]/.test(authority)) throw new ReviewError('Use a public HTTPS source URL.')
  let url, path
  try {
    url = new URL(text)
    path = decodeURIComponent(url.pathname)
  } catch {
    throw new ReviewError('Use a public HTTPS source URL.')
  }
  const host = url.hostname.replace(/\.$/, '')
  if (!hostname.test(host) || /\.(?:local|localhost|internal|onion)$/.test(host)
      || fileHosts.has(host) || host.endsWith('.sharepoint.com')) {
    throw new ReviewError('Use a public manufacturer or seller page.')
  }
  const pdf = equipment && /\.pdf$/i.test(path)
  if (controls.test(path) || /[\\@?#%]/.test(path) || contact.test(path) || (!equipment && /\s/.test(path))
      || privatePath.test(path) || filePath.test(pdf ? path.slice(0, -4) : path)) {
    throw new ReviewError('Use a public source without private documents or personal information.')
  }
  const page = pdf && /^#page=[1-9][0-9]{0,4}$/.test(url.hash) ? url.hash : ''
  return `https://${host}${url.pathname.replace(/\/+$/, '') || '/'}${page}`
}

function checkProduct(id, tools) {
  if (typeof id !== 'string' || !productId.test(id)) throw new ReviewError('Invalid equipment ID.')
  if (!tools.item(id)) throw new ReviewError('Equipment not found.', 404)
}

function utcDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN
  const time = Date.parse(`${value}T00:00:00Z`)
  if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== value) return NaN
  return time / 1000
}

function validate(body, now, tools) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ReviewError('Send a JSON object.')
  }
  if (body.type === 'equipment') {
    checkFields(body, ['type', 'manufacturer', 'model', 'category', 'sourceUrl', 'notes'])
    if (!categories.includes(body.category)) throw new ReviewError('Invalid equipment category.')
    const correction=typeof body.notes==='string' && /^Correction [(]([a-z0-9-]{1,127})[)]\. /.exec(body.notes)
    const original=correction && tools.item(correction[1])
    // Exact public identifiers can look like telephone numbers. No free text is exempt.
    const known=original && original.model && body.model===original.model && original.brand===body.manufacturer
    return {
      type: body.type,
      manufacturer: shortText(body, 'manufacturer', 80),
      model: known ? original.model : shortText(body, 'model', 100),
      category: body.category,
      sourceUrl: sourceUrl(body.sourceUrl, true, true),
      notes: shortText(body, 'notes', 240, true)
    }
  }
  if (body.type !== 'price') throw new ReviewError('Invalid submission type.')
  checkFields(body, ['type', 'id', 'country', 'kind', 'currency', 'amount', 'tax', 'date', 'sourceUrl'])
  const { type, id, country, kind, currency, amount, tax, date } = body
  checkProduct(id, tools)
  if (!countries.has(country)) throw new ReviewError('Invalid country.')
  if (typeof kind !== 'string' || !Object.hasOwn(priceAges, kind)) throw new ReviewError('Invalid observation type.')
  if (tax !== 'excl' && (tax !== 'incl' || kind !== 'used')) throw new ReviewError('Use prices excluding tax for new equipment.')
  if (typeof currency !== 'string' || !/^[A-Z]{3}$/.test(currency)) throw new ReviewError('Invalid currency code.')
  if (!Number.isFinite(amount) || amount < 0.01 || amount > 100000000
      || amount !== Math.round(amount * 100) / 100) {
    throw new ReviewError('Use a positive unit price with at most two decimal places.')
  }
  const observed = utcDate(date)
  const today = Math.floor(now / day) * day
  if (!Number.isFinite(observed) || observed > today || observed < today - priceAges[kind] * day) {
    throw new ReviewError('Observation date is invalid or outside the eligible period.')
  }
  return {
    type, id, country, kind, currency, amount, tax, date,
    sourceUrl: sourceUrl(body.sourceUrl, kind === 'new')
  }
}

function trackingToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32))
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

async function tokenHash(token) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))
  return Array.from(new Uint8Array(bytes), x => x.toString(16).padStart(2, '0')).join('')
}

async function submit(request, db, tools, now) {
  let payload
  try {
    payload = await request.json()
  } catch {
    throw new ReviewError('Invalid JSON.')
  }
  const normalized = validate(payload, now, tools)
  const token = trackingToken()
  const hash = await tokenHash(token)
  const result = await db.prepare(`
    INSERT INTO review_queue (token_hash, type, payload, received_at)
    SELECT ?1, ?2, ?3, ?4
     WHERE (SELECT count(*) FROM review_queue WHERE received_at > ?4 - 3600) < ?5
       AND (SELECT count(*) FROM review_queue WHERE status = 'pending' AND received_at > ?4 - ?6) < ?7
  `).bind(hash, normalized.type, JSON.stringify(normalized), now, hourlyLimit, retention, queueLimit).run()
  if (result.meta.changes === 0) {
    return reply({ error: 'The submissions queue has reached its limit. Try again later.' }, 429, { 'Retry-After': '3600' })
  }
  return reply({ status: 'pending', trackingUrl: `${contributionPath}/${token}` }, 202)
}

async function track(token, db, now) {
  if (!tokenShape.test(token)) throw new ReviewError('Tracking link not found.', 404)
  const hash = await tokenHash(token)
  const record = await db.prepare(`
    SELECT status FROM review_queue WHERE token_hash = ? AND coalesce(decided_at, received_at) > ?
  `).bind(hash, now - retention).first()
  if (!record) throw new ReviewError('Tracking link not found.', 404)
  return reply({ status: record.status })
}

async function prices(query, db, tools, now) {
  const id = query.get('id')
  const country = query.get('country')
  if (query.size !== 2 || !id || !countries.has(country)) {
    throw new ReviewError('Provide an equipment ID and a country code.')
  }
  checkProduct(id, tools)
  const today = new Date(now * 1000).toISOString().slice(0, 10)
  const { results } = await db.prepare(`
    SELECT kind, tax, currency, median, samples, n_sources AS nSources, oldest, as_of AS asOf, q1, q3
      FROM published_price_indices
     WHERE product = ?1 AND country = ?2 AND published_at <= ?3 AND expires_at > ?3
       AND as_of <= ?4 AND oldest >= date(?4, CASE kind
         WHEN 'new' THEN '-14 days' WHEN 'quote' THEN '-90 days'
         WHEN 'paid' THEN '-180 days' WHEN 'used' THEN '-365 days'
       END)
     ORDER BY kind, currency, tax
  `).bind(id, country, now, today).all()
  const indices = results.map(({ q1, q3, ...row }) => q1 === null ? row : { ...row, q1, q3 })
  return reply({ id, country, indices })
}

export async function review(request, env, tools) {
  const { pathname, search, searchParams } = new URL(request.url)
  const now = Math.floor(Date.now() / 1000)
  try {
    if (request.method === 'POST' && pathname === contributionPath && !search) {
      return await submit(request, env.DB, tools, now)
    }
    if (request.method === 'GET' || request.method === 'HEAD') {
      let response
      if (pathname === '/api/prices') response = await prices(searchParams, env.DB, tools, now)
      if (pathname.startsWith(contributionPath + '/') && !search) {
        response = await track(pathname.slice(contributionPath.length + 1), env.DB, now)
      }
      if (response) return request.method === 'HEAD'
        ? new Response(null, { status: response.status, headers: response.headers })
        : response
    }
    return reply({ error: 'Not found.' }, 404)
  } catch (error) {
    if (error instanceof ReviewError) {
      const response = reply({ error: error.message }, error.status)
      return request.method === 'HEAD' ? new Response(null, { status: response.status, headers: response.headers }) : response
    }
    throw error
  }
}

export async function prune(env) {
  const now = Math.floor(Date.now() / 1000)
  const [queue, indices] = await env.DB.batch([
    env.DB.prepare('DELETE FROM review_queue WHERE coalesce(decided_at, received_at) <= ?').bind(now - retention),
    env.DB.prepare('DELETE FROM published_price_indices WHERE expires_at <= ?').bind(now)
  ])
  return { submissions: queue.meta.changes, indices: indices.meta.changes }
}
