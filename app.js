import { envelopeFor, mountEnvelope } from './envelope.mjs'
import { t } from './i18n.js'
import { evaluate, chartFor } from './optics.mjs'
import { paintCalc } from './illustration.js'

const $ = (selector) => document.querySelector(selector)
const familyList = ['projector', 'lens', 'led', 'truss', 'base', 'accessory']
const pages = ['catalog', 'detail', 'calculator', 'contribute']
const state = { family: 'projector', brand: '', query: '', order: 'suggested', limit: 24 }
const calc = { by: 'body', body: '', lens: '', width: 6, distance: 12, x: 0, y: 0, efficiency: 100 }
const collators = { fr: new Intl.Collator('fr', { numeric: true }), en: new Intl.Collator('en', { numeric: true }) }
const formatters = { fr: new Intl.NumberFormat('fr', { maximumFractionDigits: 3 }), en: new Intl.NumberFormat('en', { maximumFractionDigits: 3 }) }
let lang = new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'fr'
if (!new URLSearchParams(location.search).has('lang')) {
  try { lang = localStorage.getItem('openAVLanguage') === 'en' ? 'en' : 'fr' } catch {}
}
let rows = [], charts = {}, wording = {}, byId = new Map(), lensBodies = new Map(), stats = new Map()
let brands = [], loadStatus = 'loading', draft
let route = { page: 'catalog' }
const l = (key) => t(key, lang)
const n = (value) => formatters[lang].format(value)
const finite = Number.isFinite
const clean = (x) => String(x ?? '').replace(/[&<>"']/g, (symbol) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[symbol])
const norm = (x) => String(x ?? '').toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '')
const unit = (value, units = '') => finite(value) ? n(value) + (units ? ' ' + units : '') : null
const vec = (array, units, factor = 1) => Array.isArray(array) && array.every(finite)
  ? array.map((v) => n(v * factor)).join(' × ') + (units ? ' ' + units : '') : null
const range = (array, units, factor = 1) => Array.isArray(array) && array.length === 2 && array.every(finite)
  ? (array[0] === array[1] ? n(array[0] * factor) : array.map((v) => n(v * factor)).join(' – ')) + (units ? ' ' + units : '') : null
const safeURL = (url) => {
  if (typeof url !== 'string') return ''
  try {
    const value = new URL(url)
    return value.protocol === 'https:' && !value.username && !value.password ? value.href : ''
  } catch { return '' }
}
const external = (url, label, klass = 'text-link') => safeURL(url)
  ? '<a href="' + clean(safeURL(url)) + '" target="_blank" rel="noopener noreferrer" class="' + klass + '">' + clean(label) + ' <span aria-hidden="true">↗</span></a>' : ''
const href = (kind, id) => '#' + kind + (id ? '/' + encodeURIComponent(id) : '')
const internal = (kind, id, label, klass = 'text-link') =>
  '<a href="' + href(kind, id) + '" class="' + klass + '">' + clean(label) + '</a>'
const metric = (name, value) => '<div><dt>' + l(name) + '</dt><dd>' +
  (value === undefined || value === null || value === '' ? '<span class="unknown">' + l('unlisted') + '</span>' : clean(value)) + '</dd></div>'
const specs = (entries) => '<dl class="specs">' + entries.map(([name, value]) => metric(name, value)).join('') + '</dl>'
const nameOf = (item) => item.brand + ' ' + item.model
const labelFor = (id) => id === 'all' || familyList.includes(id) ? l(id) : id
const marketHref = (row) => './market.html?lang=' + lang + (row ? '&id=' + encodeURIComponent(row.id) : '')
const section = (value) => typeof value === 'string' ? value : vec(value, 'mm', 1000)
const localized = (value) => lang === 'en' ? wording.en?.[value] ?? value : wording.fr?.[value] ?? value
const voltage = (value) => Array.isArray(value) ? range(value, 'V') : finite(value) ? unit(value, 'V') : value
const nominalFlux = (flux, basis) => finite(flux) ? unit(flux, 'lm') + (basis ? ' ' + basis : '') : null

function parseRoute() {
  const [page, slug] = location.hash.slice(1).split('?')[0].split('/')
  let id
  try { id = decodeURIComponent(slug ?? '') } catch { id = '' }
  return { page: pages.includes(page) ? page : 'catalog', id }
}

function updateShell() {
  document.documentElement.lang = lang
  $('#language').textContent = lang === 'fr' ? 'EN' : 'FR'
  $('#language').setAttribute('aria-label', lang === 'fr' ? 'Read in English' : 'Lire en français')
  $('#navigation').setAttribute('aria-label', lang === 'fr' ? 'Navigation principale' : 'Main navigation')
  $('#market-link').href = marketHref()
  for (const element of document.querySelectorAll('[data-text]')) element.textContent = l(element.dataset.text)
  for (const element of document.querySelectorAll('[data-placeholder]')) element.placeholder = l(element.dataset.placeholder)
  for (const element of document.querySelectorAll('[data-label]')) element.setAttribute('aria-label', l(element.dataset.label))
}

function empty(label, retry = false) {
  return '<div class="empty">' + l(label) + (retry ? ' <button class="button small outline" data-retry type="button">' + l('retry') + '</button>' : '') + '</div>'
}

async function load() {
  loadStatus = 'loading'
  render()
  try {
    const [responses, textData] = await Promise.all([
      Promise.all(['hardware', 'optics'].map((file) => fetch('./data/' + file + '.json'))),
      fetch('./data/wording.json').then((r) => r.ok ? r.json() : {}).catch(() => ({}))
    ])
    if (responses.some((response) => !response.ok)) throw new Error('HTTP')
    const [hardware, optics] = await Promise.all(responses.map((response) => response.json()))
    if (!Array.isArray(hardware) || !optics || typeof optics !== 'object') throw new Error('Format')
    rows = hardware.filter((x) => x?.id && x?.brand && x?.model && familyList.includes(x.kind))
    charts = optics
    wording = textData
    byId = new Map(rows.map((item) => [item.id, item]))
    brands = [...new Set(rows.map((item) => item.brand))].sort(collators.en.compare)
    stats = new Map(familyList.map((kind) => [kind, rows.filter((item) => item.kind === kind).length]))
    lensBodies = new Map()
    for (const body of rows.filter((item) => item.kind === 'projector')) {
      for (const id of body.lenses ?? []) {
        if (!lensBodies.has(id)) lensBodies.set(id, [])
        lensBodies.get(id).push(body)
      }
    }
    loadStatus = 'ready'
    if (route.page === 'calculator') initializeCalculator()
  } catch (error) {
    loadStatus = 'loadError'
    console.error('Open AV Library:', error)
  }
  render()
}

function selectedOption(id, label, selected) {
  return '<option value="' + clean(id) + '"' + (id === selected ? ' selected' : '') + '>' + clean(label) + '</option>'
}

const pictograms={
  all:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  projector:'M4 5h16q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V7q0-2 2-2ZM5 20h3m8 0h3M5 10h4m-4 3h4M19 11.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0',
  lens:'M3 8h4V6h9V4h4v16h-4v-2H7v-2H3z M7 8v8m4-10v12m5-12v12',
  led:'M2 4h20v16H2zM2 12h20M9 4v16m6-16v16',
  truss:'M2 7h20v10H2zM2 17 7 7l5 10 5-10 5 10',
  base:'M2 13l10-5 10 5-10 5z M2 13v3l10 5 10-5v-3M10 10V4h4v6',
  accessory:'M3 12h18 M12 3v18'
}
function renderFilters() {
  const available=state.family==='all'?brands:brands.filter(b=>rows.some(r=>r.brand===b&&r.kind===state.family))
  if(!available.includes(state.brand)) state.brand=''
  $('#brand').innerHTML = [selectedOption('', l('allBrands'), state.brand), ...available.map((brand) => selectedOption(brand, brand, state.brand))].join('')
  const order=['suggested','brandOrder','modelOrder']
  if(state.family==='projector')order.push('fluxOrder')
  if(!order.includes(state.order))state.order='suggested'
  $('#order').innerHTML = order.map(id=>selectedOption(id,l(id),state.order)).join('')
  const families=['all', ...familyList.filter(family=>stats.get(family))]
  const total=id=>n(id==='all'?rows.length:stats.get(id))
  $('#families').innerHTML=families.map(id=>'<button type="button" data-family="'+id+'" aria-pressed="'+(state.family===id)+'"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+pictograms[id]+'"/></svg>'+labelFor(id)+'<span>'+total(id)+'</span></button>').join('')
  $('#mobile-family').innerHTML=families.map(id=>selectedOption(id,labelFor(id)+' ('+total(id)+')',state.family)).join('')
}
function equipmentTable(items){
  const family=state.family
  const cols={
    projector:['fluxShort','resolutionShort','ratios','mass'],
    lens:['ratios','fitting','shiftH','shiftV'],
    led:['pitch','resolutionShort','cabinets','nits'],
    truss:['length','axis','tubeDiameter','mass'],
    base:['sizeShort','mass'],
    all:['typeShort','specifics','mass']
  }[family]||['sizeShort','mass']
  function cell(row,k) {
    const metrics={
      typeShort:labelFor(row.kind),specifics:cardSummary(row)[0],fluxShort:unit(row.lumens,'lm'),
      resolutionShort:vec(row.resolution),mass:unit(row.weight,'kg'),
      ratios:row.lenses?.length?row.lenses.length+' '+l('lens').toLowerCase():range(row.throwRange),
      fitting:lensBodies.get(row.id)?.length,shiftH:range(row.shiftRange?.slice(0,2),'%',100),
      shiftV:range(row.shiftRange?.slice(2),'%',100),pitch:unit(row.pitch,'mm'),
      cabinets:vec(row.panelSize,'',1000),nits:unit(row.nits,'cd/m²'),
      length:unit(row.size?.[0],'m'),axis:vec(row.size?.slice(1),'',1000),
      tubeDiameter:unit(row.tubeDiameter*1000,'mm'),sizeShort:vec(row.size,'',1000)
    }
    return metrics[k]??'—'
  }
  return '<table class="inventory"><thead><tr><th>'+l('brandTitle')+'</th><th>'+l('model')+'</th>'+
    cols.map((k,i)=>'<th class="v'+i+'">'+l(k)+'</th>').join('')+'<th class="ref">'+l('reference')+'</th></tr></thead><tbody>'+
    items.map(row=>{
      const source=safeURL(row.url)||safeURL(row.source)
      const short=source?new URL(source).hostname.replace(/^www[.]/,''):''
      return '<tr><td>'+clean(row.brand)+'</td><td>'+internal('detail',row.id,row.model,'model')+'</td>'+
        cols.map((k,i)=>'<td class="v'+i+'">'+clean(cell(row,k))+'</td>').join('')+
        '<td class="ref">'+(source?'<a rel="noopener noreferrer" target="_blank" title="'+clean(short+' · '+row.checked)+'" href="'+clean(source)+'" aria-label="'+clean(l('reference')+' '+nameOf(row))+'">'+clean(row.checked)+' <span>↗</span></a>':'—')+'</td></tr>'
    }).join('')+'</tbody></table>'
}

function cardSummary(item) {
  switch (item.kind) {
    case 'projector': return [nominalFlux(item.lumens, item.lumensBasis), vec(item.resolution)].filter(Boolean)
    case 'lens': return [range(item.throwRange), item.weight ? unit(item.weight, 'kg') : null].filter(Boolean)
    case 'led': return [unit(item.pitch, 'mm'), unit(item.nits, 'cd/m²')].filter(Boolean)
    default: return [vec(item.size, 'mm', 1000), unit(item.weight, 'kg')].filter(Boolean)
  }
}

function renderResults() {
  const q = norm(state.query.trim()).split(/\s+/).filter(Boolean)
  $('#inventory-title').textContent=state.family==='all'?l('total'):labelFor(state.family)
  const filtered = rows.filter((item) => {
    if($('#has-cad').checked && !item.cadUrl)return false
    if($('#has-size').checked && !item.size)return false
    if (state.family !== 'all' && item.kind !== state.family) return false
    if (state.brand && item.brand !== state.brand) return false
    if (!q.length) return true
    const hay = norm([item.brand, item.model, item.id, labelFor(item.kind), item.displayTechnology, item.lightSource,
      item.environment, item.resolution?.map(String).join('x'), ...(item.tags ?? [])].join(' '))
    const compact = hay.replace(/[-_]/g, '')
    return q.every((term) => hay.includes(term) || compact.includes(term.replace(/[-_]/g, '')))
  })
  const compare = collators[lang].compare
  if (state.order === 'brandOrder') filtered.sort((a,b) => compare(nameOf(a), nameOf(b)))
  if (state.order === 'modelOrder') filtered.sort((a,b) => compare(a.model, b.model))
  if (state.order === 'fluxOrder') filtered.sort((a,b) => (b.lumens ?? -1) - (a.lumens ?? -1))
  $('#results-count').textContent = loadStatus === 'ready' ? n(filtered.length) + ' ' + l('matching') : l(loadStatus)
  $('#more').hidden = state.limit >= filtered.length || loadStatus !== 'ready'
  $('#results').innerHTML = loadStatus === 'loadError' ? empty('loadError', true) : loadStatus !== 'ready' ? '' :
    !filtered.length ? empty('noResults') :
      equipmentTable(filtered.slice(0,state.limit))
}

function sourceList(pairs) {
  const visited = new Map()
  for (const [label, raw] of pairs) {
    const url = safeURL(raw)
    if (!url) continue
    if (!visited.has(url)) visited.set(url, [])
    visited.get(url).push(l(label))
  }
  return visited.size ? '<ul class="source-list">' + [...visited].map(([url, labels]) =>
    '<li><a class="text-link" href="' + clean(url) + '" target="_blank" rel="noopener noreferrer"><span>' +
    clean(labels.join(' · ')) + ' <span aria-hidden="true">↗</span></span><small>' + clean(new URL(url).hostname) + '</small></a></li>'
  ).join('') + '</ul>' : '<p class="unknown">' + l('unlisted') + '</p>'
}

function linkedLenses(body) {
  return (body?.lenses ?? []).map((id) => byId.get(id)).filter((lens) => lens?.kind === 'lens')
}

function formatFixed(value) {
  return Array.isArray(value) ? vec(value, '%', 100) : finite(value) ? unit(value * 100, '%') : value
}

const dimensionBases = {
  'overall with feet, lens excluded': ['Hors tout avec pieds, sans optique', 'Overall with feet, lens excluded'],
  'overall with feet': ['Hors tout avec pieds', 'Overall with feet'],
  'body only': ['Châssis seul', 'Body only'],
}

let releaseEnvelope

function renderDetail() {
  releaseEnvelope?.()
  releaseEnvelope = undefined
  const item = byId.get(route.id)
  const target = $('#detail-page')
  const back = internal('catalog', '', '← ' + l('back'), 'quiet-link back-link')
  if (!item) {
    target.innerHTML = '<div class="inner-page">' + back + empty(loadStatus === 'ready' ? 'absent' : loadStatus, loadStatus === 'loadError') + '</div>'
    return
  }
  const envelope = envelopeFor(item)
  const main = item.kind === 'projector' ? [
    ['flux', nominalFlux(item.lumens, item.lumensBasis)], ['resolution', vec(item.resolution)], ['matrixResolution', vec(item.matrixResolution)],
    ['lightSource', item.lightSource], ['displayTechnology', item.displayTechnology], ['inputVoltage', voltage(item.inputVoltage)],
    ...(!item.lenses?.length ? [['throwRange', range(item.throwRange)], ['throwDistance', range(item.throwDistance, 'm')],
      ['diagonalRange', range(item.diagonalRange, l('inches'))]] : [])
  ] : item.kind === 'lens' ? [
    ['throwRange', range(item.throwRange)], ['throwDistance', range(item.throwDistance, 'm')],
    ['diagonalRange', range(item.diagonalRange, l('inches'))], ['opticalZoom', unit(item.opticalZoom, '×')],
  ] : item.kind === 'led' ? [
    ['resolution', vec(item.resolution)], ['pitch', unit(item.pitch, 'mm')], ['nits', unit(item.nits, 'cd/m²')],
    ['refreshRate', unit(item.refreshRate, 'Hz')], ['viewingAngle', vec(item.viewingAngle, '°')],
    ['environment', item.environment], ['inputVoltage', voltage(item.inputVoltage)]
  ] : item.kind === 'truss' ? [['section', section(item.section)], ['tubeDiameter', unit(item.tubeDiameter * 1000, 'mm')]] : []
  const isOptic = item.kind === 'lens' || (item.kind === 'projector' && !item.lenses?.length)
  if (isOptic) main.push(['shiftH', range(item.shiftRange?.slice(0, 2), '%', 100)], ['shiftV', range(item.shiftRange?.slice(2, 4), '%', 100)])
  if (isOptic && item.fixedShift !== undefined) main.push(['fixedShift', formatFixed(item.fixedShift)])
  if (item.kind === 'projector' || item.kind === 'led') main.push(['power', unit(item.power, 'W')])
  const other = [
    ['size', vec(item.size, 'mm', 1000)], ...(item.kind === 'led' ? [['panelSize', vec(item.panelSize, 'mm', 1000)]] : []),
    ['weight', unit(item.weight, 'kg')],
    ...(item.dimensionBasis ? [['dimensionBasis', dimensionBases[item.dimensionBasis]?.[lang === 'en' ? 1 : 0] ?? localized(item.dimensionBasis)]] : [])
  ]
  const compatible = item.kind === 'lens' ? lensBodies.get(item.id) ?? [] : linkedLenses(item)
  const chart = item.kind === 'projector' ? chartFor(item, undefined, charts) : charts[item.id]
  const compatibility = item.kind === 'projector' || item.kind === 'lens' ?
    '<div class="panel"><h2>' + l(item.kind === 'lens' ? 'bodyList' : 'lensList') + '</h2>' +
    (compatible.length ? compatible.map((part) => {
      const pair = item.kind === 'lens' ? part.lensProfiles?.[item.id] : item.lensProfiles?.[part.id]
      const lens = item.kind === 'lens' ? item : part
      return '<div class="link-row">' + internal('detail', part.id, nameOf(part)) +
        '<span>' + clean([range(lens.throwRange), unit(pair?.lumens, 'lm')].filter(Boolean).join(' · ')) + '</span></div>'
    }).join('') : '<p class="notes">' + l(item.kind === 'projector' && !item.lenses?.length ? 'fixed' : 'noCompatible') + '</p>') + '</div>' : ''
  const notes = lang === 'en' ? item.notesEn ?? localized(item.notes) : item.notes
  const notesTitle = lang === 'en' && notes === item.notes ? 'originalNotes' : 'notes'
  target.innerHTML = '<div class="inner-page">' + back +
    '<div class="page-heading"><div class="detail-header">' + '<div><div class="eyebrow">' +
    clean(item.brand) + ' · ' + labelFor(item.kind) + '</div><h1>' + clean(item.model) + '</h1></div></div>' +
    '<div class="actions">' + (item.kind === 'projector' || item.kind === 'lens' ? internal('calculator', item.id, l('useCalculator') + ' ↗', 'button') : '') +
    '<a href="' + marketHref(item) + '" class="button outline">' + l('seePrices') + '</a>' +
    internal('contribute', item.id, l('correction'), 'button outline') + '</div></div><div class="columns"><div>' +
    (main.length ? '<div class="panel"><h2>' + l('specs') + '</h2>' + specs(main) + '</div>' : '') +
    '<div class="panel"><h2>' + l('physical') + '</h2>' + specs(other) + '</div>' +
    (notes ? '<div class="panel"><h2>' + l(notesTitle) + '</h2><p class="notes">' + clean(notes) + '</p></div>' : '') +
    '</div><div><div class="panel"><h2>' + l('sources') + '</h2>' +
    sourceList([['product', item.url], ['specSource', item.source], ['geomSource', item.geometrySource],
      ['shiftSource', item.shiftSource], ['chartSource', chart?.source], ['cadSource', item.cadUrl]]) +
    '<p class="notes calc-note">' + l('checked') + ' ' + clean(item.checked ?? l('unlisted')) + '</p></div>' + (envelope ? '<div data-envelope></div>' : '') + compatibility +
    '</div></div></div>'
  if (envelope) releaseEnvelope = mountEnvelope(target.querySelector('[data-envelope]'), envelope, lang)
}

const sorted = (items) => [...items].sort((a,b) => collators[lang].compare(nameOf(a), nameOf(b)))
function initializeCalculator() {
  const item = byId.get(route.id)
  if (item?.kind === 'lens') {
    calc.by = 'lens'
    calc.lens = item.id
  } else if (item?.kind === 'projector') {
    calc.by = 'body'
    calc.body = item.id
  }
  const saved = new URLSearchParams(location.hash.split('?')[1]||'')
  if(item?.kind==='projector'&&item.lenses?.includes(saved.get('lens')))calc.lens=saved.get('lens')
  for(const key of ['distance','width','x','y','efficiency']) {
    const v=Number(saved.get(key))
    if(saved.has(key)&&finite(v)&&Math.abs(v)<100000)calc[key]=v
  }
  normalizeCalculator()
}

function normalizeCalculator() {
  const bodies = rows.filter((item) => item.kind === 'projector')
  const lenses = rows.filter((item) => item.kind === 'lens')
  if (calc.by === 'body') {
    if (!bodies.some((item) => item.id === calc.body)) calc.body = bodies.find((body) => body.id === 'epson-eb-pu2220b')?.id ?? sorted(bodies)[0]?.id ?? ''
    const available = sorted(linkedLenses(byId.get(calc.body)))
    if (!available.some((item) => item.id === calc.lens)) {
      calc.lens = available.find((item) => item.id === 'epson-elplm15')?.id ?? available[0]?.id ?? ''
    }
    return { bodies: sorted(bodies), lenses: available }
  }
  if (!lenses.some((item) => item.id === calc.lens)) calc.lens = lenses.find((lens) => lens.id === 'epson-elplm15')?.id ?? sorted(lenses)[0]?.id ?? ''
  const available = sorted(lensBodies.get(calc.lens) ?? [])
  if (!available.some((item) => item.id === calc.body)) calc.body = available.find((body) => body.id === 'epson-eb-pu2220b')?.id ?? available[0]?.id ?? ''
  return { bodies: available, lenses: sorted(lenses) }
}

function numberField(key, label, step, options = '', hint = '') {
  return '<label>' + l(label) + '<input type="number" step="' + step + '" name="' + key + '" value="' +
    (finite(calc[key]) ? calc[key] : '') + '" ' + options + '>' + (hint ? '<small>' + l(hint) + '</small>' : '') + '</label>'
}

function renderCalculator() {
  const page = $('#calculator-page')
  const back = internal('catalog', '', '← ' + l('back'), 'quiet-link back-link')
  const choices = normalizeCalculator()
  const selects = (key, label, items, fallback) => '<label>' + l(label) + '<select name="' + key + '"' + (!items.length ? ' disabled' : '') + '>' +
    (items.length ? items.map((item) => selectedOption(item.id, nameOf(item), calc[key])).join('') : selectedOption('', fallback, '')) + '</select></label>'
  const chooseBody = selects('body', 'pickBody', choices.bodies, l('noPair'))
  const chooseLens = selects('lens', 'pickLens', choices.lenses, byId.get(calc.body)?.lenses?.length ? l('unlisted') : l('fixed'))
  page.innerHTML = '<div class="inner-page">' + back + '<div class="page-heading"><h1>' + l('calcTitle') + '</h1><p>' + l('calcBody') +
    '</p></div>' + (loadStatus !== 'ready' ? empty(loadStatus, loadStatus === 'loadError') :
    '<div class="columns"><div class="panel"><h2>' + l('setup') + '</h2><form id="calc-form" class="form-grid">' +
    '<div class="full chips mode"><button class="chip" type="button" data-mode="body" aria-pressed="' + (calc.by === 'body') + '">' + l('startBody') +
    '</button><button class="chip" type="button" data-mode="lens" aria-pressed="' + (calc.by === 'lens') + '">' + l('startLens') + '</button></div>' +
    (calc.by === 'lens' ? chooseLens + chooseBody : chooseBody + chooseLens) +
    numberField('width', 'calcWidth', '.01', 'min=".01"') + numberField('distance', 'calcDistance', '.01', 'min=".01"') +
    numberField('x', 'calcShiftH', 'any') + numberField('y', 'calcShiftV', 'any') +
    '<p class="full notes">' + l('shiftHelp') + '</p>' + numberField('efficiency', 'calcEfficiency', '1', 'min="0" max="100"') +
    '</form><div id="calculator-links" class="actions"></div></div><div class="panel"><h2>' + l('results') + '</h2>' +
    '<canvas aria-hidden="true" class="calc-visual" id="calc-diagram"></canvas><div id="calc-results" aria-live="polite"></div></div></div>') + '</div>'
  renderCalculatorOutput()
}

function rangeValue(array, units, factor = 1) {
  return array && array[0] > array[1] + 1e-6 ? l('nonePossible') : range(array, units, factor)
}

function renderCalculatorOutput() {
  const out = $('#calc-results')
  const diagram = $('#calc-diagram')
  if (!out || route.page !== 'calculator') return
  const body = byId.get(calc.body)
  const lens = byId.get(calc.lens)
  const options = { ...calc, x: calc.x / 100, y: calc.y / 100, efficiency: calc.efficiency >= 0 && calc.efficiency <= 100 ? calc.efficiency / 100 : NaN }
  const result = evaluate(body, lens, charts, options)
  $('#calculator-links').innerHTML = [body,lens].filter(Boolean).map((part) => internal('detail', part.id, nameOf(part) + ' ↗', 'button small outline')).join('')
  if(body&&result){
    const params=new URLSearchParams()
    if(lens)params.set('lens',lens.id)
    for(const k of ['width','distance','x','y','efficiency'])if(finite(calc[k]))params.set(k,calc[k])
    const link=document.createElement('a')
    link.className='button small outline'
    link.href=href('calculator',body.id)+'?'+params
    link.textContent=l('copyCalc')
    link.onclick=async e=>{
      e.preventDefault()
      try{await navigator.clipboard.writeText(link.href);link.textContent=l('copied')}
      catch{location.hash=link.hash}
    }
    $('#calculator-links').append(link)
  }
  if (!result) {
    out.innerHTML = '<p class="notes">' + l('noPair') + '</p>'
    paintCalc(diagram, options, 'unknown')
    return
  }
  const shift = finite(calc.x) && finite(calc.y) ? result.shift.status : 'unknown'
  const status = result.zoom === 'fit' && shift !== 'fit' ? (shift === 'outside' ? 'badShift' : 'unknownShift') : result.zoom
  const zoomClass = status === 'fit' ? '' : ['unknown','dimensions','unknownShift'].includes(status) ? ' uncertain' : ' fail'
  const caution = ['epson-eb-pu2213b','epson-eb-pu2113w'].includes(body.id) && lens?.id==='epson-elplu03s' && result.diagonal>500
    ? '<p class="notes focus-limit">'+external('https://files.support.epson.com/pdf/specs/specifications_ebpu2220series_en_r103.pdf#page=41',l('focusLimit'))+'</p>' : ''
  const measurements = [
    ['nominalDistance', rangeValue(result.distanceRange, 'm')],
    ['nominalWidth', rangeValue(result.widthRange, 'm')],
    ['image', result.height ? vec([calc.width, result.height], 'm') : null],
    ['imageDiag', unit(result.diagonal, l('inches'))],
    ['shiftMatched', l(shift)],
    ['shiftH', range(result.shift.limits?.slice(0, 2), '%', 100)],
    ['shiftV', range(result.shift.vertical ?? result.shift.limits?.slice(2), '%', 100)],
    ...(result.fixedShift === undefined ? [] : [['fixedShift', formatFixed(result.fixedShift)]]),
    [lens ? 'fluxPair' : 'flux', nominalFlux(result.publishedFlux, body.lumensBasis)],
    ...(lens && finite(result.referenceFlux) ? [['fluxBody', nominalFlux(result.referenceFlux, body.lumensBasis)]] : []),
    ['illuminance', unit(result.lux, 'lx')]
  ]
  out.innerHTML = '<span class="result-badge' + zoomClass + '">' + l(status) + '</span>' + caution + specs(measurements) +
    '<details class="calc-note"><summary>'+l('method')+'</summary><p class="notes calc-note">' + l(result.chart ? 'chartMethod' : result.ratio ? 'ratioMethod' : 'unknownMethod') +
    (result.shift.interpolated ? ' ' + l('coupledShift') : shift === 'unknown' && result.shift.limits ? ' ' + l('checkShift') : '') +
    ' ' + l('luxHelp') + '</p></details><div class="actions">' + sourceList([
      ['chartSource', result.chart?.source], [lens ? 'pairSource' : 'specSource', result.specification], ['shiftSource', result.shiftSource]
    ]) + '</div>'
  paintCalc(diagram, options, result.zoom, result)
}

const localSubmission = location.protocol !== 'file:' && !location.hostname.endsWith('.github.io')

function renderContribution() {
  const item = byId.get(route.id)
  const defaults = { brand: item?.brand ?? '', model: item?.model ?? '', category: item?.kind ?? '', source: item?.url ?? '', notes: '' }
  const prior = draft?.id === route.id ? draft : defaults
  const label = (name, title, type = 'text', max = 100, hint = '') => '<label>' + l(title) +
    '<input required name="' + name + '" type="' + type + '" value="' + clean(prior[name]) + '" maxlength="' + max + '"></label>'
  $('#contribute-page').innerHTML = '<div class="inner-page">' +
    (item ? internal('detail', item.id, '← ' + nameOf(item), 'quiet-link back-link') : internal('catalog', '', '← ' + l('back'), 'quiet-link back-link')) +
    '<div class="page-heading"><h1>' + l(item ? 'correctionTitle' : 'contributionTitle') + '</h1><p>' + l('contributionBody') + '</p></div>' +
    '<div class="panel"><form id="contribution-form"><div class="form-grid">' + label('brand', 'brand', 'text', 80) + label('model', 'model') +
    '<label>' + l('kind') + '<select name="category" required>' + selectedOption('', '—', prior.category) +
    familyList.map((family) => selectedOption(family, l(family), prior.category)).join('') +
    '</select></label>' + label('source', 'contributionSource', 'url', 1024, localSubmission ? 'sourceHint' : '') +
    '<label class="full">' + l('contributionNotes') + '<textarea name="notes" rows="5" maxlength="' + (240 - (item ? item.id.length + 'Correction (). '.length : 0)) + '"' + (item ? ' required' : '') +
    ' placeholder="' + clean(l('contributionPlaceholder')) + '">' + clean(prior.notes) + '</textarea></label></div>' +
    '<p class="notes calc-note">' + l('contributionTerms') + '</p><div class="actions"><button type="submit" class="button" name="action" value="export">' + l('export') + '</button>' +
    (localSubmission ? '<button type="submit" class="button outline" name="action" value="submit">' + l('submit') + '</button>' : '') +
    '<a class="button outline" href="https://github.com/Le-Moulin/OpenAVLibrary/issues/new?template=equipment.yml" target="_blank" rel="noopener noreferrer">' + l('report') +
    ' ↗</a></div><p class="submit-result" id="submission-status" role="status"></p></form></div></div>'
}

async function submitContribution(event) {
  event.preventDefault()
  const form = event.target
  const values = Object.fromEntries(new FormData(form))
  const status = $('#submission-status')
  const source = form.elements.source
  if (!safeURL(values.source)) {
    source.setCustomValidity(l('contributionSource'))
    source.reportValidity()
    return
  }
  for (const key of ['brand', 'model']) {
    if (!values[key].trim()) {
      form.elements[key].setCustomValidity(l(key))
      form.elements[key].reportValidity()
      return
    }
  }
  const item = byId.get(route.id)
  const data = {
    type: 'equipment', manufacturer: values.brand.trim(), model: values.model.trim(),
    category: values.category, sourceUrl: safeURL(values.source)
  }
  if (item) data.notes = 'Correction (' + item.id + '). ' + values.notes.trim()
  else if (values.notes.trim()) data.notes = values.notes.trim()
  if (event.submitter?.value !== 'submit') {
    const blob = new Blob([JSON.stringify(data, null, 2) + '\n'], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    const name = norm(data.manufacturer + '-' + data.model).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    link.download = (name || 'oavl') + (item ? '-correction' : '') + '.json'
    document.body.append(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 300)
    return
  }
  if (!localSubmission) return
  const button = event.submitter
  button.disabled = true
  status.textContent = l('sending')
  try {
    const submission = data.notes ? { ...data, notes: data.notes.replace(/\s+/g, ' ') } : data
    const reply = await fetch('/api/contributions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(submission) })
    if (reply.status === 404 || reply.status === 405 || reply.status === 501) {
      status.textContent = l('noBackend')
      return
    }
    const result = await reply.json()
    if (reply.status !== 202 || result.status !== 'pending') {
      status.textContent = (typeof result.error === 'string' && result.error) || l('submitFail')
      return
    }
    status.textContent = l('submitted')
    if (typeof result.trackingUrl === 'string' && /^\/api\/contributions\/[A-Za-z0-9_-]+$/.test(result.trackingUrl)) {
      const follow = document.createElement('a')
      follow.href = result.trackingUrl
      follow.className = 'text-link'
      follow.textContent = l('track')
      status.append(' ', follow)
    }
  } catch {
    status.textContent = l('noBackend')
  } finally {
    button.disabled = false
  }
}

function render() {
  for (const page of pages) $('#' + page + '-page').hidden = page !== route.page
  for (const link of document.querySelectorAll('[data-nav]')) {
    if (link.dataset.nav === (route.page === 'detail' ? 'catalog' : route.page)) link.setAttribute('aria-current', 'page')
    else link.removeAttribute('aria-current')
  }
  if (route.page === 'detail') {
    renderDetail()
    const item = byId.get(route.id)
    document.title = item ? nameOf(item) + ' · Open AV Library' : 'Open AV Library'
  } else if (route.page === 'calculator') {
    renderCalculator()
    document.title = l('calcTitle') + ' · Open AV Library'
  } else if (route.page === 'contribute') {
    renderContribution()
    document.title = l('contribute') + ' · Open AV Library'
  } else {
    document.title = 'Open AV Library'
    renderFilters()
    renderResults()
  }
}

function changeRoute(focus = false) {
  route = parseRoute()
  if (route.page === 'calculator' && loadStatus === 'ready') initializeCalculator()
  render()
  if (focus) {
    window.scrollTo(0, 0)
    $('#main').focus({ preventScroll: true })
  }
}

window.addEventListener('hashchange', () => changeRoute(true))
$('.skip').addEventListener('click', (event) => {
  event.preventDefault()
  $('#main').focus()
})
window.addEventListener('resize', () => {
  if (route.page === 'calculator') renderCalculatorOutput()
})
$('#language').addEventListener('click', () => {
  lang = lang === 'fr' ? 'en' : 'fr'
  try { localStorage.setItem('openAVLanguage', lang) } catch {}
  const url = new URL(location.href)
  url.searchParams.set('lang', lang)
  history.replaceState(null, '', url.href)
  updateShell()
  render()
})
$('#query').addEventListener('input', (event) => {
  if(!state.query && event.target.value && !state.brand){state.prior=state.family;state.family='all';renderFilters()}
  if(!event.target.value&&state.prior){state.family=state.prior;state.prior=null;renderFilters()}
  state.query = event.target.value
  state.limit = 24
  renderResults()
})
$('#brand').addEventListener('change', (event) => {
  state.brand = event.target.value
  state.limit = 24
  renderResults()
})
$('#order').addEventListener('change', (event) => {
  state.order = event.target.value
  state.limit = 24
  renderResults()
})
function chooseFamily(id){
  state.family=id
  state.prior=null
  state.limit=24
  renderFilters()
  renderResults()
}
$('#families').addEventListener('click',e=>{
  const button=e.target.closest('[data-family]')
  if(button) {chooseFamily(button.dataset.family);$('#families [aria-pressed=true]').focus({preventScroll:true})}
})
$('#mobile-family').onchange=e=>chooseFamily(e.target.value)
for(const key of ['has-size','has-cad'])$('#'+key).onchange=renderResults
document.addEventListener('keydown',e=>{
  if(route.page==='catalog'&&e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target.matches('input,textarea,select')){
    e.preventDefault();$('#query').focus()
  }
})
$('#results').onclick=e=>{
  const row=e.target.closest('tbody tr')
  if(row&&!e.target.closest('a')&&!window.getSelection().toString()) row.querySelector('.model').click()
}
$('#more').addEventListener('click', () => {
  state.limit += 24
  renderResults()
})
$('#main').addEventListener('click', (event) => {
  const mode = event.target.closest('[data-mode]')
  if (event.target.closest('[data-retry]')) load()
  if (!mode) return
  calc.by = mode.dataset.mode
  renderCalculator()
  document.querySelector('[data-mode="' + calc.by + '"]').focus()
})
$('#main').addEventListener('input', (event) => {
  const field = event.target
  if (field.closest('#calc-form') && field.type === 'number') {
    calc[field.name] = field.valueAsNumber
    renderCalculatorOutput()
  }
  const form = field.closest('#contribution-form')
  if (form) {
    field.setCustomValidity?.('')
    draft = { id: route.id, ...Object.fromEntries(new FormData(form)) }
  }
})
$('#main').addEventListener('change', (event) => {
  const field = event.target
  if (field.closest('#contribution-form')) draft = { id: route.id, ...Object.fromEntries(new FormData(field.form)) }
  if (!field.closest('#calc-form') || field.tagName !== 'SELECT') return
  calc[field.name] = field.value
  renderCalculator()
  $('#calc-form [name="' + field.name + '"]').focus()
})
$('#main').addEventListener('submit', (event) => {
  if (event.target.id === 'contribution-form') submitContribution(event)
  if (event.target.id === 'calc-form') event.preventDefault()
})
updateShell()
changeRoute()
load()
