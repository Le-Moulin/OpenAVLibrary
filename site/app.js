import {photoToggle} from './public-photos.mjs'
import {matchesProjector,fluxUnit,technicalLine,technologyControls} from './projector-filters.mjs'
import {photoTools,hasPreview,savedPhotos,showPhotos,localPhoto} from './product-photos.mjs'
import {controlReference} from './control-reference.mjs'
import {assistantButton,ask} from './assistant.mjs'
import {openEquipment} from './equipment-picker.mjs'
import {navigation,highlight} from './navigation.mjs'
import {detailFields,dimensions,mountedCases} from './record.mjs'
import {hasPlanningModel} from './planning.mjs'
import {ledWall} from './led-wall.mjs'
import {snapshot} from './archives.mjs'
let photoKeys=new Set()
let controlData,archiveIndex={},catalogVersion=''
import {raster,outputs,outputTerms,projectedPixels} from './pixels.mjs'
import {localString,localPreferences,apiRoot,languages,mountLanguage,withLanguage} from './locale.mjs'
import { envelopeFor, mountEnvelope } from './envelope.mjs'
import { equipmentTerm,t } from './i18n.js'
import { evaluate, chartFor, solveZoom, pivotProjection } from './optics.mjs'
import { paintCalc, paintShift } from './illustration.js'
import {notesLimit, readProposal} from './proposal.mjs'

const $ = (selector) => document.querySelector(selector)
const familyList = ['projector', 'lens', 'led', 'truss', 'base', 'accessory']
const pages = ['catalog', 'detail', 'calculator', 'contribute']
const state = { family: 'projector', brand: '', query: '', order: 'suggested', limit: 24 }
const defaultCalc = { mode:'', by: 'body', body: '', lens: '', width: 6, distance: 12, x: 0, y: 0, efficiency: 100, lock: 'free', orientation: 'landscape' }
const calc = { ...defaultCalc }
const collators = Object.fromEntries(languages.map(code=>[code,new Intl.Collator(code,{numeric:true})]))
const formatters = Object.fromEntries(languages.map(code=>[code,new Intl.NumberFormat(code,{maximumFractionDigits:3})]))
let {lang}=localPreferences()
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
const pixelLink=()=>'<a class="quiet-link" href="./docs.html?lang='+lang+'#calculator/pixels">'+l('pixelHelp')+' ↗</a>'
const nameOf = (item) => item.brand + ' ' + item.model
const labelFor = (id) => id === 'all' || familyList.includes(id) ? l(id) : id
const marketHref = row => {
  const params=new URLSearchParams({lang})
  const country=localPreferences().country
  if(country)params.set('country',country)
  if(row)params.set('id',row.id)
  return './market.html?'+params
}
const term = (value) => equipmentTerm(value,lang)
const nominalFlux = (flux, basis) => finite(flux) ? unit(flux, 'lm') + (basis ? ' ' + term(basis) : '') : null

function parseRoute() {
  const path=location.hostname==='openavlibrary.org'?location.pathname:''
  const fallback=path.startsWith('/equipment/')?'detail/'+path.slice(11):path.slice(1)
  const [page, slug] = (location.hash.slice(1)||fallback).split('?')[0].split('/')
  let id
  try { id = decodeURIComponent(slug ?? '') } catch { id = '' }
  return { page: pages.includes(page) ? page : 'catalog', id }
}

function updateShell() {
  // A deep equipment page uses the root as its asset base. Hash links resolve
  // against that base too, so carry the selected locale across navigation.
  const base=document.querySelector('base')
  if(base&&location.hostname==='openavlibrary.org'){
    const home=new URL('/',location.origin)
    home.searchParams.set('lang',lang)
    const country=new URLSearchParams(location.search).get('country')
    if(country&&/^[A-Z]{2}$/.test(country))home.searchParams.set('country',country)
    base.href=home.href
  }
  document.documentElement.lang = lang
  document.querySelector('meta[name=description]').content = l('siteDescription')
  navigation(lang)
  mountLanguage($('#language'),lang,(next,url)=>{
    lang=next
    history.replaceState(null,'',url)
    updateShell()
    render()
  })
  photoToggle($('#photo-toggle'),lang,renderResults)
  $('#market-link').href = marketHref()
  const bar=$('.library-tools')
  bar.querySelector('[data-assistant]')?.remove()
  bar.insertAdjacentHTML('beforeend',assistantButton(lang))
  for(const a of document.querySelectorAll('a[data-localized-link]'))a.href=withLanguage(a.href,lang)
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
    const [responses, textData, savedSources, manifest, inventory, controls, localKeys] = await Promise.all([
      Promise.all(['hardware', 'optics', 'accessories'].map((file) => fetch('./data/' + file + '.json'))),
      fetch('./data/wording.json').then((r) => r.ok ? r.json() : {}).catch(() => ({})),
      fetch('./data/archives.json').then(r=>r.ok?r.json():{}).catch(()=>({})),
      fetch('./data/manifest.json').then(r=>r.ok?r.json():{}).catch(()=>({})),
      fetch('./data/projector-inventory.json').then(r=>r.ok?r.json():[]).catch(()=>[]),
      fetch('./data/pjlink.json').then(r=>r.ok?r.json():null).catch(()=>null),savedPhotos()
    ])
    if (responses.some((response) => !response.ok)) throw new Error('HTTP')
    const [hardware, optics, accessories] = await Promise.all(responses.map((response) => response.json()))
    if (!Array.isArray(hardware) || !optics || typeof optics !== 'object') throw new Error('Format')
    rows = hardware.concat(accessories).filter((x) => x?.id && x?.brand && x?.model && familyList.includes(x.kind))
    const complete=new Set(rows.map(item=>item.id))
    if(Array.isArray(inventory))for(const r of inventory){
      if(r.id&&r.model&&r.brand&&safeURL(r.url)&&!complete.has(r.id)){
        rows.push({...r,kind:'projector',inventoryOnly:true})
        complete.add(r.id)
      }
    }
    controlData=controls
    photoKeys=localKeys
    charts = optics
    archiveIndex = savedSources||{}
    catalogVersion = manifest?.version||''
    for(const node of document.querySelectorAll('[data-version]'))node.textContent=catalogVersion?' · '+catalogVersion:''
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
const filterForm=$('#projector-form')
const criteria=()=>Object.fromEntries(new FormData(filterForm))
function projectorFilters(){
  if(loadStatus!=='ready'||filterForm.dataset.lang===lang)return
  const previous=criteria()
  const modes=[...new Set(rows.filter(r=>r.kind==='projector').flatMap(r=>outputs(r).map(pair=>pair.join('x'))))].sort((a,b)=>parseInt(b)-parseInt(a))
  const aspects=[...new Set(modes.map(v=>raster(v.split('x').map(Number)).aspect))]
  const pick=(key,label,options)=>'<label>'+l(label)+'<select name="'+key+'">'+selectedOption('',l('all'),'')+
    options.map(([value,name])=>selectedOption(value,name,previous[key])).join('')+'</select></label>'
  const num=(key,label)=>'<label>'+l(label)+'<input type="number" step="any" min="0" name="'+key+'" inputmode="decimal" placeholder="—"></label>'
  filterForm.innerHTML=technologyControls(lang)+
    pick('pixels','resolutionShort',modes.map(v=>{const r=raster(v.split('x').map(Number));return [v,(r.name?r.name+' · ':'')+v.replace('x',' × ')]}))+
    pick('format','pixelAspect',aspects.map(v=>[v,v]))+
    num('minLumens','lightMin')+num('maxLumens','lightMax')+
    pick('lens','pickLens',[['changeable',l('interchangeable')],['supplied',l('supplied')],['integrated',l('fixed')]])+
    num('throwAt','targetRatio')+num('maxWeight','weightLimit')+
    pick('life','saleStatus',[['discontinued',l('discontinued')],['unknown',l('marketUnknown')]])+
    '<label class="only-photos"><input type="checkbox" name="calcOnly" id="has-optics">'+l('calculable')+'</label>'+
    '<label class="only-photos"><input type="checkbox" name="photos">'+l('withPhotos')+'</label>'+
    '<button type="reset" class="quiet-link">'+l('clearFilters')+'</button>'
  if(!filterForm.dataset.lang&&new URLSearchParams(location.search).get('photos')==='1'){
    filterForm.elements.photos.checked=true
    $('#projector-filters').open=true
  }
  for(const [k,v] of Object.entries(previous)){
    const el=filterForm.elements[k]
    if(el.type==='checkbox')el.checked=true
    else el.value=v
  }
  filterForm.dataset.lang=lang
}
filterForm.oninput=()=>{state.limit=24;renderResults()}
filterForm.onsubmit=e=>e.preventDefault()
filterForm.onreset=()=>queueMicrotask(()=>{
  for(const el of filterForm.querySelectorAll('select'))el.value=''
  state.limit=24;renderResults()
})
function renderFilters() {
  projectorFilters()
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
    accessory:['typeShort','fitting','sizeShort','mass'],
    all:['typeShort','specifics','mass']
  }[family]||['sizeShort','mass']
  function cell(row,k) {
    if(k==='resolutionShort'&&!row.resolution)return '—'
    if(k==='resolutionShort')return outputs(row).map(r=>'<span class="raster">'+r.join(' × ')+(row.kind==='projector'&&raster(r).name?'<small>'+clean(raster(r).name)+'</small>':'')+'</span>').join('')
    const metrics={
      typeShort:row.accessoryType?l(row.accessoryType):labelFor(row.kind),specifics:cardSummary(row)[0],fluxShort:unit(row.lumens,fluxUnit(row.lumensBasis,lang)),
      resolutionShort:vec(row.resolution),mass:unit(row.weight,'kg'),
      ratios:row.lenses?.length?n(row.lenses.length)+' '+(lang==='de'?l('lens'):l('lens').toLocaleLowerCase(lang)):range(row.throwRange),
      fitting:row.compatibleProjectors?.length||lensBodies.get(row.id)?.length,shiftH:range(row.shiftRange?.slice(0,2),'%',100),
      shiftV:range(row.shiftRange?.slice(2),'%',100),pitch:unit(row.pitch,'mm'),
      cabinets:vec(row.panelSize,'',1000),nits:row.nitsRange?range(row.nitsRange,'cd/m²'):unit(row.nits,'cd/m²'),
      length:unit(row.size?.[0],'m'),axis:vec(row.size?.slice(1),'',1000),
      tubeDiameter:unit(row.tubeDiameter*1000,'mm'),sizeShort:vec(row.size,'',1000)
    }
    return clean(metrics[k]??'—')
  }
  return '<table class="inventory"><thead><tr><th>'+l('brandTitle')+'</th><th>'+l('model')+'</th>'+
    cols.map((k,i)=>'<th class="v'+i+'">'+l(k)+'</th>').join('')+'<th class="ref">'+l('reference')+'</th></tr></thead><tbody>'+
    items.map(row=>{
      const source=safeURL(row.url)||safeURL(row.source)
      const short=source?new URL(source).hostname.replace(/^www[.]/,''):''
      const tech=technicalLine(row,lang)
      return '<tr><td><div class="brand-view">'+localPhoto(row,photoKeys.has(row.id),lang)+'<span>'+clean(row.brand)+'</span></div></td><td>'+internal('detail',row.id,row.model,'model')+(tech?'<small class="tech">'+clean(tech)+'</small>':'')+(row.inventoryOnly?'<small class="identity-tag">'+l('basicRecord')+'</small>':'')+(row.resolution?'<small class="mobile-raster'+(family==='all'?' show-raster':'')+'">'+clean(outputs(row).map(r=>[r.join('×'),row.kind==='projector'&&raster(r).name].filter(Boolean).join(' ')).join(' / '))+'</small>':'')+'</td>'+
        cols.map((k,i)=>'<td class="v'+i+'">'+cell(row,k)+'</td>').join('')+
        '<td class="ref">'+(source?'<a rel="noopener noreferrer" target="_blank" title="'+clean(short+' · '+row.checked)+'" href="'+clean(source)+'" aria-label="'+clean(l('reference')+' '+nameOf(row))+'">'+clean(row.checked)+' <span>↗</span></a>':'—')+'</td></tr>'
    }).join('')+'</tbody></table>'
}

function cardSummary(item) {
  switch (item.kind) {
    case 'projector': return [nominalFlux(item.lumens, item.lumensBasis), vec(item.resolution)].filter(Boolean)
    case 'lens': return [range(item.throwRange), item.weight ? unit(item.weight, 'kg') : null].filter(Boolean)
    case 'led': return [unit(item.pitch, 'mm'), item.nitsRange?range(item.nitsRange,'cd/m²'):unit(item.nits, 'cd/m²')].filter(Boolean)
    default: return [vec(item.size, 'mm', 1000), unit(item.weight, 'kg')].filter(Boolean)
  }
}

function renderResults() {
  const panel=$('#projector-filters')
  panel.hidden=!['all','projector'].includes(state.family)
  const options=panel.hidden?{}:criteria()
  const active=Object.values(options).filter(Boolean).length
  $('#filter-count').textContent=active?' ('+active+')':''
  const q = norm(state.query.trim()).replace(/(\d)\s*[x×]\s*(?=\d)/g,'$1x').split(/\s+/).filter(Boolean)
  $('#inventory-title').textContent=state.family==='all'?l('total'):labelFor(state.family)
  const filtered = rows.filter((item) => {
    if(active&&(item.kind!=='projector'||!matchesProjector(item,options,byId)))return false
    if(options.photos&&!hasPreview(item,photoKeys))return false
    if(options.calcOnly&&item.inventoryOnly)return false
    if($('#has-model').checked && !hasPlanningModel(item))return false
    if($('#has-external-model').checked && !item.modelFiles?.length)return false
    if($('#has-cad').checked && !item.cadUrl && !item.modelFiles?.length)return false
    if($('#has-size').checked && !item.size)return false
    if (state.family !== 'all' && item.kind !== state.family) return false
    if (state.brand && item.brand !== state.brand) return false
    if (!q.length) return true
    const hay = norm([technicalLine(item,lang),item.brand, item.model, item.id, labelFor(item.kind), item.displayTechnology, term(item.displayTechnology), item.lightSource,
      term(item.lightSource), item.environment, term(item.environment), item.accessoryType, item.accessoryType && l(item.accessoryType),
      item.compatibleProjectors?.join(' '),...(item.identifiers||[]).map(c=>c.value), outputTerms(item), ...(item.tags ?? [])].join(' '))
    const standards = ['wuxga','wqxga','wxga','uxga','fhd','uhd','1080p','2160p','4k','wquxga']
    const words=outputTerms(item).toLowerCase().split(' ')
    if(q.some(term=>(standards.includes(term)||/^\d+x\d+$/.test(term))&&!words.includes(term)))return false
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
  showPhotos($("#results"))
}

function archiveLink(url) {
  const entry=snapshot(url,archiveIndex)
  if(!entry)return ''
  const label=({fr:'Archive du',es:'Copia del',de:'Archiv vom'})[lang]||'Archived'
  return external(entry.href,label+' '+entry.date,'quiet-link')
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
    clean(labels.join(' · ')) + ' <span aria-hidden="true">↗</span></span><small>' + clean(new URL(url).hostname) + '</small></a>'+archiveLink(url)+'</li>'
  ).join('') + '</ul>' : '<p class="unknown">' + l('unlisted') + '</p>'
}

function linkedLenses(body) {
  return (body?.lenses ?? []).map((id) => byId.get(id)).filter((lens) => lens?.kind === 'lens')
}

function formatFixed(value) {
  return Array.isArray(value) ? vec(value, '%', 100) : finite(value) ? unit(value * 100, '%') : value
}

let releaseEnvelope

let detailEvents
function renderDetail() {
  detailEvents?.abort()
  detailEvents=new AbortController()
  releaseEnvelope?.()
  releaseEnvelope = undefined
  const item = byId.get(route.id)
  const target = $('#detail-page')
  const back = internal('catalog', '', '← ' + l('back'), 'quiet-link back-link')
  if (!item) {
    target.innerHTML = '<div class="inner-page">' + back + empty(loadStatus === 'ready' ? 'absent' : loadStatus, loadStatus === 'loadError') + '</div>'
    return
  }
  const photos=item.kind==='projector'||hasPreview(item,photoKeys)?'<section class="panel product-photos"></section>':''
  if(item.inventoryOnly){
    target.innerHTML='<div class="inner-page basic-page">'+back+'<div class="page-heading"><div class="eyebrow">'+clean(item.brand)+' · '+l('basicRecord')+'</div><h1>'+clean(item.model)+'</h1></div>'+
      '<section class="panel"><h2>'+l('specs')+'</h2>'+specs([
        ...(item.resolution?[['resolutionShort',dimensions(item.resolution)]]:[]),
        ...(item.lifecycle==='discontinued'?[['saleStatus',l('discontinued')]]:[]),
        ['checked',clean(item.checked)]
      ])+'<p class="notes calc-note">'+l('noOpticsYet')+'</p>'+
      sourceList([['product',item.url],['saleStatus',item.lifecycleSource]])+
      internal('contribute',item.id,l('completeRecord'),'button outline')+'</section>'+photos+'</div>'
    photoTools(target.querySelector('.product-photos'),item,lang,photoKeys)
    return
  }
  const envelope = envelopeFor(item)
  const {main,other}=detailFields(item,lang,wording)
  if(item.lifecycle==='discontinued')main.unshift(['saleStatus',l('discontinued')])
  const attachments=item.kind==='accessory'?item.compatibleProjectors.map(id=>byId.get(id)).filter(Boolean):rows.filter(a=>a.compatibleProjectors?.includes(item.id))
  const frameInfo=(attachments.length||item.kind==='accessory')?'<div class="panel"><h2>'+l(item.kind==='accessory'?'bodyList':'accessory')+'</h2>'+
    attachments.map(a=>'<div class="link-row">'+internal('detail',a.id,nameOf(a))+'<span>'+clean(a.accessoryType?l(a.accessoryType):'')+'</span></div>').join('')+
    (attachments.length?'':'<p class="notes">'+l('noCompatible')+'</p>')+'<p class="notes calc-note">'+l('checkMount')+'</p></div>':''
  const compatible = item.kind === 'lens' ? lensBodies.get(item.id) ?? [] : linkedLenses(item)
  const cases=mountedCases(item,compatible)
  const installs=cases.length?'<div class="panel"><h2>'+l('mountedDims')+'</h2>'+
    '<p class="notes">'+l(item.size?'mountedHint':'noDetached')+'</p>'+
    cases.map(m=>'<div class="mount-line"><div>'+internal('detail',m.id,m.name)+' '+external(m.source,l('mountedPlan'),'quiet-link')+'</div>'+
      '<span>'+l('protrusion')+' '+n(m.extensionMm)+' · '+l('installedDepth')+' '+n(m.totalMm)+'</span></div>').join('')+'</div>':''
  const files=item.modelFiles?.length?'<div class="panel"><h2>'+l('source3D')+'</h2><ul class="source-list">'+
    item.modelFiles.map(f=>'<li>'+external(f.url,f.format+' · '+f.label)+'<small>'+l(f.scope)+'</small></li>').join('')+
    '</ul><p class="notes calc-note">'+l('sourceInfo')+'</p></div>':''
  const chart = item.kind === 'projector' ? chartFor(item, undefined, charts) : charts[item.id]
  const pairSearch=localString(item.kind==='projector'
    ?['Filtrer les optiques','Filter lenses','Filtrar objetivos','Objektive filtern']
    :['Filtrer les projecteurs','Filter projectors','Filtrar proyectores','Projektoren filtern'],lang)
  const compatibility = item.kind === 'projector' || item.kind === 'lens' ?
    '<div class="panel compatibility"><h2>' + l(item.kind === 'lens' ? 'bodyList' : 'lensList') + (compatible.length?' · <span role="status" id="pair-count">'+compatible.length+'</span>':'') + '</h2>' +
    (compatible.length>8?'<input type="search" id="pair-search" aria-label="'+pairSearch+'" placeholder="'+pairSearch+'">':'') +
    (compatible.length ? compatible.map((part) => {
      const pair = item.kind === 'lens' ? part.lensProfiles?.[item.id] : item.lensProfiles?.[part.id]
      const lens = item.kind === 'lens' ? item : part
      const body=item.kind==='projector'?item:part
      const action=localString(['Calculer','Calculate','Calcular','Berechnen'],lang)
      const config=href('calculator',body.id)+'?lens='+encodeURIComponent(lens.id)
      return '<div class="link-row pair-row">' + internal('detail', part.id, nameOf(part)) +
        '<span>' + clean([range(lens.throwRange), unit(pair?.lumens, 'lm')].filter(Boolean).join(' · ')) + '</span><a class="pair-action" href="'+config+'" aria-label="'+clean(action+' · '+body.model+' + '+lens.model)+'">'+action+' <span aria-hidden="true">→</span></a></div>'
    }).join('') : '<p class="notes">' + l(item.kind === 'projector' && !item.lenses?.length ? (item.lensConfiguration==='supplied'?'supplied':'fixed') : 'noCompatible') + '</p>') + '</div>' : ''
  const englishNotes = item.notesEn ?? wording.en?.[item.notes]
  const nativeNotes = lang === 'fr' ? item.notes : lang === 'en' ? englishNotes : wording[lang]?.[item.notes]
  const notes = nativeNotes ?? englishNotes ?? item.notes
  const notesLang = nativeNotes ? lang : englishNotes ? 'en' : 'fr'
  const notesTitle = notesLang === lang ? 'notes' : notesLang === 'en' ? 'notesEnglish' : 'originalNotes'
  target.innerHTML = '<div class="inner-page"><div class="record-top">'+back+internal('contribute',item.id,l('correction'),'quiet-link')+'</div>'+
    '<div class="page-heading product-head"><div class="product-name"><div class="eyebrow">'+
    clean(item.brand)+' · '+(item.accessoryType?l(item.accessoryType):labelFor(item.kind))+'</div><h1>'+clean(item.model)+'</h1>'+(technicalLine(item,lang)?'<div class="detail-tech">'+clean(technicalLine(item,lang))+'</div>':'')+'</div>'+
    '<div class="product-actions">'+
    (['projector','lens'].includes(item.kind)?internal('calculator',item.id,l('openCalc'),'button'):'')+
    '<details class="file-menu"><summary class="button '+(['projector','lens'].includes(item.kind)?'outline':'')+'">'+
    '<svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M10 2v10m-4-4 4 4 4-4M3 12v5h14v-5"/></svg>'+l('downloadFile')+'</summary>'+
    '<div class="file-list">'+[['pdf',l('pdfSheet')],['svg',l('planSVG')],['csv','CSV'],['json','JSON']].map(([format,label])=>
      '<button type="button" data-export="'+format+'">'+label+'<span aria-hidden="true">↓</span></button>').join('')+
    (item.kind==='led'?'<a download="'+clean(item.id)+'-wall.json" href="data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify(ledWall(item),null,2))+'">LED Wall Configurator ↓</a>':'')+
    '</div></details><a class="button outline share-product" id="short-link" title="'+l('copyShort')+'" aria-label="'+l('copyShort')+'" href="https://oavl.org/'+encodeURIComponent(item.id)+'?lang='+lang+'">'+
    '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9 15l6-6M7 10l-3 3a5 5 0 0 0 7 7l3-3M17 14l3-3a5 5 0 0 0-7-7l-3 3"/></svg></a>'+
    '<span class="copy-feedback" role="status"></span></div></div>'+
    '<div class="columns"><div>'+
    (item.identifiers?.length?'<div class="panel"><h2>'+l('identity')+'</h2>'+item.identifiers.map(c=>'<div class="link-row"><span>'+clean(c.type.toUpperCase()+' · '+c.issuer+' · '+c.market)+'</span>'+external(c.source,c.value)+'</div>').join('')+'</div>':'')+
    (main.length ? '<div class="panel"><h2>' + l('specs') + '</h2>' + specs(main) + (item.inputModes?'<p class="notes">'+l('inputHint')+'</p>':'')+(item.resolution?pixelLink():'') + '</div>' : '') +
    '<div class="panel"><h2>' + l('physical') + '</h2>' + specs(other) + '</div>' +
    (notes ? '<div class="panel"><h2>' + l(notesTitle) + '</h2><p class="notes" lang="' + notesLang + '">' + clean(notes) + '</p></div>' : '') +
    compatibility+frameInfo+installs+'</div><div>'+
    photos+(envelope ? '<div data-envelope></div>' : '')+
    controlReference(controlData,item.id,lang,clean)+
    '<div class="panel product-tools"><a href="'+marketHref(item)+'">'+l('relatedPrice')+' →</a>'+
    (/^panasonic-pt-r(q25|q18|z24|z17)k$/.test(item.id)?'<a href="./rack.html?lang='+lang+'&amp;id='+encodeURIComponent(item.id)+'">'+l('systems')+' →</a>':'')+
    '<a href="./media.html?lang='+lang+'&amp;id='+encodeURIComponent(item.id)+'">'+l('studio')+' →</a>'+assistantButton(lang)+'</div>'+
    '<div class="panel"><h2>' + l('sources') + '</h2>' +
    sourceList([['product', item.url],['saleStatus',item.lifecycleSource],['makerPhotos',item.photoPage], ['signalSource',item.inputSource], ['specSource', item.source], ['geomSource', item.geometrySource],
      ['shiftSource', item.shiftSource], ['chartSource', chart?.source], [item.cadScope==='assembly'?'mountedPlan':'cadSource',item.modelFiles?.some(f=>f.url===item.cadUrl)?null:item.cadUrl],['mountedPlan',item.mountSource],['matchingSource',item.compatibilitySource]]) +
    '<p class="notes calc-note">' + l('checked') + ' ' + clean(item.checked ?? l('unlisted')) + '</p></div>' + files +
    '</div></div></div>'
  if(photos)photoTools(target.querySelector('.product-photos'),item,lang,photoKeys)
  const search=target.querySelector('#pair-search')
  if(search){
    const normalize=s=>s.toLowerCase().replace(/[-_ .]/g,'')
    const pairs=[...target.querySelectorAll('.pair-row')].map(row=>[row,normalize(row.firstElementChild.textContent)])
    search.oninput=()=>{
      const q=normalize(search.value)
      let count=0
      for(const [row,key] of pairs){
        row.hidden=!key.includes(q)
        if(!row.hidden)count++
      }
      target.querySelector('#pair-count').textContent=count
    }
  }
  const picture=target.querySelector('.product-photos')
  if(picture){
    const columns=target.querySelector('.columns')
    const home=picture.parentElement
    const compact=matchMedia('(max-width:760px)')
    const place=()=>{if(compact.matches)columns.before(picture);else home.prepend(picture)}
    place()
    compact.addEventListener('change',place,{signal:detailEvents.signal})
  }
  const menu=target.querySelector('.file-menu')
  const formats=menu.querySelectorAll('[data-export]')
  const close=()=>{menu.open=false;menu.querySelector('summary').focus()}
  menu.onkeydown=e=>{if(e.key==='Escape')close()}
  menu.addEventListener('focusout',e=>{if(e.relatedTarget&&!menu.contains(e.relatedTarget))menu.open=false})
  menu.querySelector('.file-list').onclick=()=>close()
  const download=async format=>{
    const picker=target.querySelector('.volume-lens select')
    const selected=picker&&!picker.disabled?byId.get(picker.value):undefined
    const language=lang
    formats.forEach(b=>b.disabled=true)
    try{
      const {downloadSheet,exportData}=await import('./sheet.mjs')
      downloadSheet(format,exportData(item,rows,charts,archiveIndex,language,wording,selected,catalogVersion))
    }catch(error){
      console.error(error)
      const alert=document.createElement('span')
      alert.setAttribute('role','alert')
      alert.textContent=localString(['Échec du téléchargement. Réessayez.','Download failed. Try again.','Error de descarga. Vuelve a intentarlo.','Download fehlgeschlagen. Erneut versuchen.'],language)
      menu.after(alert)
      setTimeout(()=>alert.remove(),5000)
    }finally{
      formats.forEach(b=>b.disabled=false)
    }
  }
  formats.forEach(b=>b.onclick=()=>download(b.dataset.export))
  if (envelope) releaseEnvelope = mountEnvelope(target.querySelector('[data-envelope]'), envelope, lang, item, byId)
}

const sorted = (items) => [...items].sort((a,b) => collators[lang].compare(nameOf(a), nameOf(b)))
function initializeCalculator() {
  const item = byId.get(route.id)
  if(item?.inventoryOnly)return
  const saved = new URLSearchParams(location.hash.split('?')[1] || '')
  if (item || saved.size) Object.assign(calc, defaultCalc)
  if (item?.kind === 'lens') {
    calc.by = 'lens'
    calc.lens = item.id
    if (lensBodies.get(item.id)?.some(({id}) => id === saved.get('body'))) calc.body = saved.get('body')
  } else if (item?.kind === 'projector') {
    calc.by = 'body'
    calc.body = item.id
    if (item.lenses?.includes(saved.get('lens'))) calc.lens = saved.get('lens')
  }
  for (const key of ['distance', 'width', 'x', 'y', 'efficiency']) {
    const raw = saved.get(key)
    const value = Number(raw)
    if (raw?.trim() && finite(value) && Math.abs(value) < 100000) calc[key] = value
  }
  if (['width', 'distance'].includes(saved.get('lock'))) calc.lock = saved.get('lock')
  calc.mode=saved.get('mode')||''
  if (saved.get('orientation') === 'portrait') calc.orientation = 'portrait'
  normalizeCalculator()
}

let equipmentLists
function normalizeCalculator() {
  // Rendering the calculator (even a lock toggle) should not sort the full catalog again.
  if(equipmentLists?.rows!==rows||equipmentLists.lang!==lang){
    equipmentLists={rows,lang,bodies:sorted(rows.filter(item=>item.kind==='projector'&&!item.inventoryOnly)),
      lenses:sorted(rows.filter(item=>item.kind==='lens'))}
  }
  const {bodies,lenses}=equipmentLists
  if (calc.by === 'body') {
    if (!bodies.some((item) => item.id === calc.body)) calc.body = bodies.find((body) => body.id === 'epson-eb-pu2220b')?.id ?? bodies[0]?.id ?? ''
    const available = sorted(linkedLenses(byId.get(calc.body)))
    if (!available.some((item) => item.id === calc.lens)) {
      calc.lens = available.find((item) => item.id === 'epson-elplm15')?.id ?? available[0]?.id ?? ''
    }
    return { bodies, lenses: available }
  }
  if (!lenses.some((item) => item.id === calc.lens)) calc.lens = lenses.find((lens) => lens.id === 'epson-elplm15')?.id ?? lenses[0]?.id ?? ''
  const available = sorted(lensBodies.get(calc.lens) ?? [])
  if (!available.some((item) => item.id === calc.body)) calc.body = available.find((body) => body.id === 'epson-eb-pu2220b')?.id ?? available[0]?.id ?? ''
  return { bodies: available, lenses }
}

const calcIcons = {
  record: '<path stroke-linejoin="round" d="M4 2h8l4 4v12H4zM12 2v5h4M7 10h6m-6 4h6"/>',
  link: '<path d="M9 10.5l4-4a2.5 2.5 0 0 1 3.5 3.5l-3.1 3.1M11 9.5l-4 4a2.5 2.5 0 0 1-3.5-3.5l3.1-3.1"/>',
  landscape: '<rect x="3" y="5" width="14" height="10" rx="1"/>',
  portrait: '<rect x="5" y="3" width="10" height="14" rx="1"/>'
}
const calcIcon = (key) => '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">' + calcIcons[key] + '</svg>'

function calcChoice(name, entries, value, label) {
  return '<div class="calc-segments" role="group" aria-label="' + l(label) + '">' + entries.map(([key, text, icon]) =>
    '<button type="button" data-calc-action="' + name + '" data-value="' + key + '" aria-pressed="' + (key === value) + '">' +
    (icon ? calcIcon(icon) : '') + l(text) + '</button>').join('') + '</div>'
}

function calcField(key, label, units, min, max, step) {
  return '<div class="calc-field"><label for="calc-' + key + '">' + l(label) + '</label>' +
    '<span class="calc-entry"><input id="calc-' + key + '" type="number" step="any" name="' + key + '"' +
    (['width', 'distance'].includes(key) ? ' min=".01"' : key === 'efficiency' || key === 'lensZoom' ? ' min="0" max="100"' : '') +
    ' aria-label="' + l(label) + ' (' + units + ')" aria-describedby="calc-info-' + key + '"><span aria-hidden="true">' + units + '</span></span>' +
    '<input class="calc-range" type="range" min="' + min + '" max="' + max + '" step="' + step + '" data-range="' + key +
    '" aria-label="' + l(label) + ' (' + units + ')" aria-describedby="calc-info-' + key + '">' +
    '<small id="calc-info-' + key + '" class="calc-field-note"></small></div>'
}

function renderCalculator() {
  const page = $('#calculator-page')
  const choices = normalizeCalculator()
  const selects = (key, label, items, fallback) => {
    const current = byId.get(calc[key])
    const caption = current ? clean(l('viewRecord') + ' · ' + nameOf(current) + ' (' + l('newTab') + ')') : ''
    const record = current ? '<a class="calc-record" target="_blank" rel="noopener noreferrer" href="' +
      clean(withLanguage(href('detail', current.id), lang, location.href)) + '" title="' + caption + '" aria-label="' + caption + '">' +
      calcIcon('record') + l('viewRecord') + '<span aria-hidden="true">↗</span></a>' : ''
    return '<div class="calc-device"><label class="calc-select">' + l(label) +
      '<button class="calc-find" name="' + key + '" type="button" aria-haspopup="dialog" value="' + clean(calc[key]) + '"' +
      (!items.length ? ' disabled' : '') + '><span>' + clean(current ? nameOf(current) : fallback) +
      '</span><svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="8" cy="8" r="5.5"/><path d="m12 12 5 5"/></svg></button></label>' + record + '</div>'
  }
  const modes=outputs(byId.get(calc.body))
  if(!modes.some(r=>r.join('x')===calc.mode))calc.mode=modes[0]?.join('x')||''
  const picker=modes.length>1?'<label class="calc-select">'+l('pixelMode')+'<select name="mode">'+modes.map(r=>selectedOption(r.join('x'),dimensions(r),calc.mode)).join('')+'</select></label>':''
  const chooseBody = selects('body', 'pickBody', choices.bodies, l('noPair'))
  const chooseLens = selects('lens', 'pickLens', choices.lenses, byId.get(calc.body)?.lenses?.length ? l('unlisted') : l(byId.get(calc.body)?.lensConfiguration==='supplied'?'supplied':'fixed'))
  page.innerHTML = '<div class="inner-page calc-workspace"><div class="calc-title"><h1>' + l('calcTitle') +
    '</h1>'+assistantButton(lang)+'<a id="calc-share" class="button outline" hidden>' + calcIcon('link') + '<span>' + l('copyCalc') +
    '</span></a><span id="calc-share-status" class="sr" role="status"></span></div>' +
    (loadStatus !== 'ready' ? empty(loadStatus, loadStatus === 'loadError') :
      '<div class="calc-layout"><form id="calc-form" class="calc-card">' +
      '<section class="calc-section"><div class="calc-section-head"><h2>' + l('calcEquipment') + '</h2>' +
      calcChoice('by', [['body','startBody'],['lens','startLens']], calc.by, 'calcEquipment') + '</div><div class="calc-pair">' +
      (calc.by === 'lens' ? chooseLens + chooseBody : chooseBody + chooseLens) + picker + '</div><a id="alternatives" class="quiet-link" hidden>'+l('alternatives')+' →</a></section>' +
      '<section class="calc-section"><div class="calc-section-head"><h2>' + l('calcGeometry') + '</h2></div>' +
      calcChoice('orientation', [['landscape','calcLandscape','landscape'],['portrait','calcPortrait','portrait']], calc.orientation, 'calcOrientation') +
      '<p id="calc-pivot-note" class="calc-hint" hidden>' + l('calcPivotHelp') + '</p>' +
      '<div class="calc-lock"><span>' + l('calcConstraint') + '</span>' +
      calcChoice('lock', [['free','calcFree'],['width','calcWidthShort'],['distance','calcThrowShort']], calc.lock, 'calcConstraint') + '</div>' +
      calcField('width', 'calcWidthShort', 'm', '.01', '30', '.01') + calcField('distance', 'calcThrowShort', 'm', '.01', '50', '.01') +
      calcField('lensZoom', 'opticalZoom', '%', '0', '100', '.1') + '</section>' +
      '<section class="calc-section"><h2>' + l('calcShift') + '</h2>' +
      calcField('x', 'calcShiftShortH', '%', '-60', '60', '.1') + calcField('y', 'calcShiftShortV', '%', '-60', '60', '.1') +
      '<p class="calc-hint">' + l('shiftHelp') + '</p></section>' +
      '<section class="calc-section">' + calcField('efficiency', 'calcFlux', '%', '0', '100', '1') + '</section></form>' +
      '<div class="calc-preview"><section class="calc-card calc-result"><div class="calc-section-head"><h2>' + l('calcProjection') +
      '</h2><span class="calc-status" id="calc-status" role="status"></span></div>' +
      '<div id="calc-results"></div><canvas aria-hidden="true" class="calc-drawing" id="calc-diagram"></canvas></section>' +
      '<section class="calc-card calc-shift-card"><div class="calc-section-head"><h2>' + l('calcShiftEnvelope') +
      '</h2><span class="calc-status" id="calc-shift-status"></span></div><canvas aria-hidden="true" id="calc-shift-diagram"></canvas>' +
      '<div id="calc-shift-caption" class="calc-hint"></div></section>' +
      '<details class="calc-card calc-method"><summary>' + l('calcReferences') + '</summary><div id="calc-details"></div></details></div></div>') + '</div>'
  for (const button of page.querySelectorAll('.calc-find')) {
    const key=button.name
    button.onclick=()=>openEquipment({
      key, items:key==='body'?choices.bodies:choices.lenses,
      partner:key===calc.by?null:byId.get(calc[calc.by]),
      calc,lang,l,n,clean,lensBodies,
      choose(id,body,mode){
        const previous=calc.body
        calc[key]=id
        if(body)calc.body=body
        if(mode||calc.body!==previous||(key==='lens'&&calc.by==='lens'&&!byId.get(previous)?.lenses?.includes(id)))calc.mode=mode||''
        renderCalculator()
        $('#calc-form [name="'+key+'"]').focus({preventScroll:true})
      }
    })
  }
  renderCalculatorOutput()
}

function installationNote(ref){
  if(!ref)return ''
  const tr=(...labels)=>localString(labels,lang)
  const title=tr('Pose sur table · p. 4','Tabletop setup · p. 4','Montaje en mesa · pág. 4','Tischaufstellung · S. 4')
  const note=tr('Le rapport nominal diffère du plan.','The nominal ratio differs from the drawing.','La relación nominal difiere del plano.','Der Nennwert weicht vom Plan ab.')
  const dimensions=ref.lensMm ? [
    [tr('Objectif–écran','Lens to screen','Objetivo a pantalla','Objektiv–Leinwand'),ref.lensMm],
    [tr('Bas de l’image au-dessus du support','Image bottom above support','Base de imagen sobre la mesa','Bildunterkante über Tisch'),ref.bottomMm],
    [tr('Façade–écran','Front to screen','Frontal a pantalla','Front–Leinwand'),ref.frontMm]
  ].map(([label,mm])=>'<li>'+label+' · '+mm.join(' ± ')+' mm</li>').join(''):''
  const widthLabel=tr('Largeur publiée','Published width','Ancho publicado','Dokumentierte Breite')
  const controls=calc.orientation==='landscape'
    ? '<div class="placement-widths"><span>'+widthLabel+'</span>'+ref.sizes.map(({diagonalIn,widthMm})=>
        '<button type="button" class="chip" data-panel-width="'+widthMm+'" aria-pressed="'+(ref.diagonalIn===diagonalIn)+'"'+
        (calc.lock==='width'?' disabled':'')+'>'+diagonalIn+'″ · '+n(widthMm)+' mm</button>').join('')+'</div>'
    : '<p>'+tr('Table disponible en paysage.','Table available in landscape.','Tabla disponible en horizontal.','Tabelle nur im Querformat.')+'</p>'
  return '<div class="calc-hint focus-limit">'+external(ref.source,title)+' · '+note+controls+
    (dimensions?'<ul aria-live="polite">'+dimensions+'</ul>':'')+'</div>'
}

function rangeValue(array, units, factor = 1) {
  return array && array[0] > array[1] + 1e-6 ? l('nonePossible') : range(array, units, factor)
}

const setCalcText = (element, value) => { if (element.textContent !== value) element.textContent = value }

function updateCalcField(key, value, config) {
  const number = $('#calc-' + key)
  const slider = $('[data-range="' + key + '"]')
  const { active, locked, min, max, note, band } = config
  number.readOnly = !!locked
  number.disabled = !active
  slider.disabled = !active || !!locked || !(max > min)
  const display = finite(value) ? String(Number(value.toFixed(key === 'lensZoom' ? 1 : 3))) : ''
  if (key === 'lensZoom') number.dataset.applied = display
  if (number !== document.activeElement) number.value = display
  slider.min = min
  slider.max = max
  if (finite(value)) slider.value = Math.max(min, Math.min(max, value))
  const percent = (number) => max > min ? Math.max(0, Math.min(100, (number - min) / (max - min) * 100)) + '%' : '0%'
  slider.style.setProperty('--calc-low', percent(band?.[0] ?? min))
  slider.style.setProperty('--calc-high', percent(band?.[1] ?? max))
  setCalcText($('#calc-info-' + key), note || '')
}

// Keep calculated stops at full precision even when the displayed metres round
// to the wrong side of an endpoint. Only offer a stop the engine accepts.
function renderStops(key,allowed,body,lens,options){
  if(calc.lock===key||!allowed||allowed.some(v=>!finite(v)||v<.01))return
  const stops=Math.abs(allowed[1]-allowed[0])<1e-10?[allowed[0]]:allowed
  const precise=new Intl.NumberFormat(lang,{maximumFractionDigits:7})
  const near=stops.length===2&&n(stops[0])===n(stops[1])
  if(!stops.every(v=>evaluate(body,lens,charts,{...options,[key]:v})?.zoom==='fit'))return
  const info=$('#calc-info-'+key)
  const field=l(key==='width'?'calcWidthShort':'calcThrowShort')
  const use=localString(['Appliquer','Apply','Aplicar','Übernehmen'],lang)
  info.replaceChildren(l('calcAllowed')+' ')
  for(const [index,v] of stops.entries()){
    if(index)info.append(' – ')
    const link=document.createElement('button')
    link.type='button'
    link.className='calc-stop'
    link.dataset.stop=index
    link.textContent=(near?precise.format(v):n(v))+' m'
    link.title=use+' · '+field+' · '+precise.format(v)+' m'
    link.setAttribute('aria-label',link.title)
    link.onclick=()=>{
      applyCalcInput(key,v)
      info.querySelector('[data-stop="'+index+'"]')?.focus({preventScroll:true})
    }
    info.append(link)
  }
}

function renderCalculatorOutput() {
  const out = $('#calc-results')
  if (!out || route.page !== 'calculator') return
  const body = byId.get(calc.body)
  const lens = byId.get(calc.lens)
  const options = { ...calc, x: calc.x / 100, y: calc.y / 100, efficiency: calc.efficiency >= 0 && calc.efficiency <= 100 ? calc.efficiency / 100 : NaN }
  const result = evaluate(body, lens, charts, options)
  const share = $('#calc-share')
  share.hidden = !result
  const alternatives=$('#alternatives')
  alternatives.hidden=!result
  if(result){
    const params=new URLSearchParams({lang,width:options.width,distance:options.distance,x:options.x,y:options.y,
      efficiency:options.efficiency,orientation:options.orientation,pick:body.id+':'+(lens?.id||'')})
    alternatives.href='./find.html?'+params
  }
  setCalcText(share.querySelector('span'), l('copyCalc'))
  if (result) {
    const params = new URLSearchParams()
    if (calc.by === 'lens') params.set('body', body.id)
    else if (lens) params.set('lens', lens.id)
    for (const key of ['width','distance','x','y','efficiency']) if (finite(calc[key])) params.set(key, calc[key])
    params.set('orientation', calc.orientation)
    params.set('lock', calc.lock)
    if(calc.mode&&calc.mode!==body.resolution?.join('x'))params.set('mode',calc.mode)
    share.href = withLanguage(href('calculator',(calc.by === 'lens' ? lens : body).id)+'?'+params,lang,location.href)
  }

  $('#calc-pivot-note').hidden = calc.orientation !== 'portrait'
  for (const [key, base, allowed] of [['width',30,result?.widthRange], ['distance',50,result?.distanceRange]]) {
    const locked = calc.lock === key
    const max = Math.max(base, allowed?.[1] || 0, finite(calc[key]) ? calc[key] : 0)
    updateCalcField(key, calc[key], { active: true, locked, min: .01, max, band: allowed,
      note: locked ? l('calcLocked') : allowed ? l('calcAllowed') + ' ' + rangeValue(allowed, 'm') : '' })
    renderStops(key,allowed,body,lens,options)
  }
  const zoomActive = !!(result?.chart || result?.ratio) && !result.fixedZoom && calc.lock !== 'free'
  const zoomInRange = result?.zoomPosition >= -1e-6 && result?.zoomPosition <= 1 + 1e-6
  updateCalcField('lensZoom', zoomInRange ? Math.max(0, Math.min(100, result.zoomPosition * 100)) : undefined,
    {active: zoomActive, min: 0, max: 100, note: result?.fixedZoom ? l('calcFixedZoom') :
      !result?.chart && !result?.ratio ? l('unknownMethod') : zoomActive ? l('calcZoomStops') : l('calcZoomLock')})
  for (const [key, pair, conditional] of [['x',0,result?.shift.horizontal], ['y',2,result?.shift.vertical]]) {
    const full = result?.shift.limits?.slice(pair, pair + 2).map((value) => 100 * value)
    const band = conditional?.map((value) => 100 * value)
    const bounds = full ?? [-60, 60]
    const value = calc[key]
    updateCalcField(key, value, {active: !!result, locked: result?.shift.locked,
      min: Math.min(bounds[0], finite(value) ? value : 0), max: Math.max(bounds[1], finite(value) ? value : 0), band,
      note: band ? l('calcAllowed') + ' ' + rangeValue(band, '%') : result?.shift.limits ? l('nonePossible') : ''})
  }
  updateCalcField('efficiency', calc.efficiency, {active: true, min: 0, max: 100})

  const status = result?.zoom ?? 'unknown'
  const shift = result?.shift.status ?? 'unknown'
  const setStatus = (element, type, message) => {
    element.dataset.status = type
    setCalcText(element, message)
  }
  setStatus($('#calc-status'), status, l(status))
  setStatus($('#calc-shift-status'), shift, l(shift === 'outside' ? 'badShift' : shift === 'unknown' ? 'unknownShift' : 'fit'))
  const caution = ['epson-eb-pu2213b','epson-eb-pu2113w'].includes(body?.id) && lens?.id === 'epson-elplu03s' && result?.diagonal > 500
    ? '<p class="calc-hint focus-limit">' + external('https://files.support.epson.com/pdf/specs/specifications_ebpu2220series_en_r103.pdf#page=41', l('focusLimit')) + '</p>' : ''
  const reading = (name, value) => '<div><dt>' + l(name) + '</dt><dd>' + clean(value ?? '—') + '</dd></div>'
  const px=projectedPixels(body,calc.mode,calc.width,calc.orientation==='portrait')
  const working=px?[px.name,px.resolution.join('×')].filter(Boolean).join(' · '):null
  out.innerHTML = !result ? '<p class="calc-hint">' + l('noPair') + '</p>' : '<dl class="calc-readings">' +
    reading('calcImage', result.height ? vec([calc.width, result.height], 'm') : null) +
    reading('calcDiagonal', unit(Math.round(result.diagonal), l('inches'))) +
    reading('calcLux', unit(Math.round(result.lux), 'lx')) + '</dl>' +
    (px?'<dl class="calc-readings">'+reading('resolutionShort',working)+reading('density',unit(px.ppm,'px/m'))+reading('projectedPitch',unit(px.mm,'mm'))+'</dl>':'')+
    (px&&calc.mode!==body.resolution.join('x')?'<p class="calc-hint">'+l('modeHint')+'</p>':'')+pixelLink()+caution+installationNote(result.placement)
  $('#calc-shift-caption').hidden=!result?.shift.limits
  $('#calc-shift-diagram').hidden=!result?.shift.limits
  $('#calc-shift-caption').textContent = result?.shift.polygon && !result.shift.locked
    ? l('calcEnvelopeHelp') : result?.shift.locked ? l('calcFixedShift') : result?.shift.limits ? l('checkShift') : l('calcNoEnvelope')
  $('#calc-details').innerHTML = !result ? '' : specs([
    ['resolution', working], ['pixelCount',unit(px?.pixels,'px')], ['matrixResolution',dimensions(body.matrixResolution)],
    ['nominalDistance', rangeValue(result.distanceRange, 'm')],
    ['nominalWidth', rangeValue(result.widthRange, 'm')],
    ['throwDistance', range(result.distanceLimits, 'm')],
    ['diagonalRange', range(result.diagonalLimits, l('inches'))],
    ['throwRange', range(result.ratio, '')],
    ['calcActualRatio', unit(result.effectiveRatio)],
    ...(result.fixedShift === undefined ? [] : [['fixedShift', formatFixed(result.fixedShift)]]),
    [lens ? 'fluxPair' : 'flux', nominalFlux(result.publishedFlux, result.lumensBasis)],
    ...(body.fluxReference?.lensId===lens?.id && lens && body.fluxReference ?
      [['pairSource',lens.model+' · '+body.fluxReference.mode+' · '+range(body.fluxReference.voltage,'V')]]:[]),
    ...(finite(result.referenceFlux) ? [['fluxBody', nominalFlux(result.referenceFlux, body.lumensBasis)]] : [])
  ]) + '<p class="calc-hint">' + l(result.chart ? 'chartMethod' : result.ratio ? 'ratioMethod' : 'unknownMethod') +
    (result.fixedZoom || !result.chart && !result.ratio ? '' : ' ' + l('calcZoomModel')) + ' ' + l('luxHelp') +
    (result.shift.interpolated ? ' ' + l('coupledShift') : '') + '</p>' + sourceList([
    ['chartSource', result.chart?.source], [lens ? 'pairSource' : 'specSource', result.specification], ['shiftSource', result.shiftSource]
  ])
  paintCalc($('#calc-diagram'), options, status, result)
  if(result?.shift.limits)paintShift($('#calc-shift-diagram'), options, result)
}

function applyCalcInput(key, value) {
  if (key === 'lensZoom') {
    const solution = solveZoom(byId.get(calc.body), byId.get(calc.lens), charts, { ...calc, zoom: value / 100 })
    if (!solution) return
    Object.assign(calc, solution)
  } else calc[key] = value
  renderCalculatorOutput()
}

const localSubmission = !!apiRoot || (location.protocol !== 'file:' && !location.hostname.endsWith('.github.io'))

function renderContribution() {
  let linked
  if (/[?&]draft(?:=|&|$)/.test(location.hash)) {
    if (loadStatus !== 'ready') {
      $('#contribute-page').innerHTML = empty(loadStatus, loadStatus === 'loadError')
      return
    }
    try {
      linked = readProposal({hardware: rows}, location.hash)
    } catch {
      const error = localString([
        'Ce brouillon est invalide ou la référence a changé. Vérifiez le lien.',
        'This draft is invalid or the equipment has changed. Check the link.',
        'Este borrador no es válido o la referencia ha cambiado. Comprueba el enlace.',
        'Der Entwurf ist ungültig oder das Gerät hat sich geändert. Bitte prüfe den Link.'
      ], lang)
      $('#contribute-page').innerHTML = '<div class="inner-page"><p role="alert" class="proposal-notice">' +
        clean(error) + '</p>' + internal('contribute', '', l('contributionTitle')) + '</div>'
      return
    }
  }
  const notice = linked ? '<p class="proposal-notice">' + clean(localString([
    'Brouillon à vérifier. L’ouverture du lien n’envoie rien. Relisez les données et vérifiez la source.',
    'Draft for review. Opening this link submits nothing. Check the details and source.',
    'Borrador para revisar. Abrir el enlace no envía nada. Comprueba los datos y la fuente.',
    'Entwurf zur Prüfung. Beim Öffnen des Links wird nichts gesendet. Prüfe die Angaben und die Quelle.'
  ], lang)) + '</p>' : ''
  const item = byId.get(route.id)
  const defaults = { brand: item?.brand ?? '', model: item?.model ?? '', category: item?.kind ?? '', source: item?.url ?? '', notes: '' }
  const initial = linked ? {brand: linked.manufacturer, model: linked.model, category: linked.category,
    source: linked.sourceUrl, notes: linked.notes} : defaults
  const prior = draft?.hash === location.hash && draft.id === route.id ? draft : initial
  const label = (name, title, type = 'text', max = 100) => (name==='source'?'<label class="full">':'<label>') + l(title) +
    '<input required name="' + name + '" type="' + type + '" value="' + clean(prior[name]) + '" maxlength="' + max + '"></label>'
  $('#contribute-page').innerHTML = '<div class="inner-page">' +
    (item ? internal('detail', item.id, '← ' + nameOf(item), 'quiet-link back-link') : internal('catalog', '', '← ' + l('back'), 'quiet-link back-link')) +
    '<div class="page-heading"><h1>'+l(item?'correctionTitle':'contributionTitle')+'</h1></div>'+
    notice + '<div class="panel"><form id="contribution-form"><div class="form-grid">' +
    (item?'<details class="full identity-edit"' + (linked ? ' open' : '') + '><summary>'+clean(nameOf(item))+'</summary><div class="form-grid">':'')+
    label('brand','brand','text',80)+label('model','model')+
    '<label class="full">'+l('kind')+'<select name="category" required>'+selectedOption('','—',prior.category)+familyList.map(f=>selectedOption(f,l(f),prior.category)).join('')+'</select></label>'+
    (item?'</div></details>':'')+
    '<label class="full">' + l(item?'pointOut':'contributionNotes') + '<textarea name="notes" rows="5" maxlength="' + notesLimit(item?.id) + '"' + (item ? ' required' : '') +
    ' placeholder="' + clean(l('contributionPlaceholder')) + '">' + clean(prior.notes) + '</textarea></label>'+label('source','contributionSource','url',1024)+'</div>'+
    '<p class="notes calc-note">'+l('contributionTerms')+'</p><div class="actions send-actions">'+
    (localSubmission?'<button type="submit" class="button" name="action" value="submit">'+l('submit')+'</button>':'')+
    '<button type="submit" class="'+(localSubmission?'text-link':'button')+'" name="action" value="export">'+l('export')+'</button></div>'+
    '<p class="submit-result" id="submission-status" role="status"></p></form></div>'+
    '<a class="quiet-link github-option" href="https://github.com/Le-Moulin/OpenAVLibrary/issues/new?template=equipment.yml" target="_blank" rel="noopener noreferrer">'+l('report')+' ↗</a></div>'

}

$('#contribute-page').addEventListener('invalid',event=>{
  const details=event.target.closest('details')
  if(details)details.open=true
},true)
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
  if(item&&!values.notes.trim()){
    form.elements.notes.setCustomValidity(l('pointOut'))
    form.elements.notes.reportValidity()
    return
  }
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
    const reply = await fetch(apiRoot+'/api/contributions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(submission) })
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
      follow.href = apiRoot+result.trackingUrl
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
  $('dialog.equipment-picker[open]')?.close()
  if(route.page!=='detail')detailEvents?.abort()
  highlight(route.page==='calculator'?'toolbox':route.page==='detail'?'catalog':route.page)
  for (const page of pages) $('#' + page + '-page').hidden = page !== route.page
  if(route.page==='calculator'&&byId.get(route.id)?.inventoryOnly){
    $('#calculator-page').innerHTML='<div class="inner-page">'+internal('detail',route.id,'← '+nameOf(byId.get(route.id)),'quiet-link')+'<p>'+l('noOpticsYet')+'</p></div>'
    return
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
$('#query').addEventListener('input', (event) => {
  if(!state.query && event.target.value && !state.brand&&($('#projector-filters').hidden||!Object.values(criteria()).some(Boolean))){state.prior=state.family;state.family='all';renderFilters()}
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
for(const key of ['has-size','has-cad','has-model','has-external-model'])$('#'+key).onchange=renderResults
document.addEventListener('click',e=>{
  const menu=$('.file-menu[open]')
  if(menu&&!menu.contains(e.target))menu.open=false
})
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
$('#main').addEventListener('click', async (event) => {
  if(event.target.closest('[data-assistant]')){
    const context=route.page==='calculator'?{calc,item:byId.get(calc.body),lensName:byId.get(calc.lens)?.model}
      :route.page==='detail'?{item:byId.get(route.id)}
      :{filters:[state.family==='all'?'':labelFor(state.family),state.brand,state.query,
        ...($('#projector-filters').hidden?[]:[...filterForm.elements].filter(e=>e.name&&(e.type==='checkbox'?e.checked:e.value)).map(e=>e.parentElement.firstChild.textContent.trim()+' '+(e.type==='checkbox'?e.parentElement.textContent.trim():e.selectedOptions?.[0]?.textContent||e.value))),
        ...[...document.querySelectorAll('.rail input:checked')].map(e=>e.parentElement.textContent.trim())]}
    ask(lang,context)
    return
  }
  const shortLink=event.target.closest('#short-link')
  if(shortLink&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey){
    event.preventDefault()
    try{
      await navigator.clipboard.writeText(shortLink.href)
      shortLink.nextElementSibling.textContent=l('copied')
      setTimeout(()=>{shortLink.nextElementSibling.textContent=''},2000)
    }catch{window.prompt(l('copyShort'),shortLink.href)}
    return
  }
  if (event.target.closest('[data-retry]')) load()
  const share = event.target.closest('#calc-share')
  if (share && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
    event.preventDefault()
    try {
      await navigator.clipboard.writeText(share.href)
      setCalcText(share.querySelector('span'), l('copied'))
      setCalcText($('#calc-share-status'), l('copied'))
    } catch { location.hash = share.hash }
    return
  }
  const widthChoice=event.target.closest('button[data-panel-width]')
  if(widthChoice && calc.lock!=='width' && calc.orientation==='landscape'){
    const mm=Number(widthChoice.dataset.panelWidth)
    applyCalcInput('width',mm/1000)
    $('#calc-results button[data-panel-width="'+mm+'"]')?.focus({preventScroll:true})
    return
  }
  const action = event.target.closest('[data-calc-action]')
  if (!action) return
  const { calcAction, value } = action.dataset
  if (calc[calcAction] === value) return
  if (calcAction === 'orientation') {
    Object.assign(calc, pivotProjection(calc, byId.get(calc.body)?.resolution, value))
  } else calc[calcAction] = value
  renderCalculator()
  $('[data-calc-action="' + calcAction + '"][data-value="' + value + '"]').focus({ preventScroll: true })
})
$('#main').addEventListener('input', (event) => {
  const field = event.target
  if (field.closest('#calc-form') && (field.type === 'number' || field.type === 'range') && !field.readOnly && !field.disabled) {
    applyCalcInput(field.dataset.range ?? field.name, field.valueAsNumber)
  }
  const form = field.closest('#contribution-form')
  if (form) {
    field.setCustomValidity?.('')
    draft = { id: route.id, hash: location.hash, ...Object.fromEntries(new FormData(form)) }
  }
})
$('#main').addEventListener('change', (event) => {
  const field = event.target
  if (field.closest('#contribution-form')) draft = { id: route.id, hash: location.hash, ...Object.fromEntries(new FormData(field.form)) }
  if (!field.closest('#calc-form') || field.tagName !== 'SELECT') return
  calc[field.name] = field.value
  renderCalculator()
  $('#calc-form [name="' + field.name + '"]').focus({ preventScroll: true })
})
$('#main').addEventListener('focusout', (event) => {
  if (event.target.id !== 'calc-lensZoom') return
  // A full render here would detach the clicked stop before its click event.
  event.target.value = event.target.dataset.applied ?? ''
})
$('#main').addEventListener('submit', (event) => {
  if (event.target.id === 'contribution-form') submitContribution(event)
  if (event.target.id === 'calc-form') event.preventDefault()
})
updateShell()
changeRoute()
load()
