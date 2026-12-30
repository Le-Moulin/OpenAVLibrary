// SPDX-License-Identifier: Apache-2.0
import {matchesTech,fluxUnit,technicalLine,technologyControls} from './projector-filters.mjs'
import {outputs,raster} from './pixels.mjs'
import {localString} from './locale.mjs'

const labels={
  body:['Choisir un projecteur','Choose a projector','Elegir proyector','Projektor auswählen'],
  lens:['Choisir une optique','Choose a lens','Elegir óptica','Objektiv auswählen'],
  with:['Compatible avec','Compatible with','Compatible con','Kompatibel mit'],
  search:['Marque, modèle, référence…','Brand, model, part number…','Marca, modelo, referencia…','Marke, Modell, Artikelnummer…'],
  ratio:['Rapport de projection','Throw ratio','Relación de tiro','Projektionsverhältnis'],
  minimum:['Lumens min.','Min. lumens','Lúmenes mín.','Min. Lumen'],
  maximum:['Lumens max.','Max. lumens','Lúmenes máx.','Max. Lumen'],
  lifecycle:['Gamme','Availability','Estado','Modellstatus'],
  current:['Actuel','Current','Actual','Aktuell'],
  discontinued:['Historique','Discontinued','Descatalogado','Eingestellt'],
  reset:['Réinitialiser','Reset','Restablecer','Zurücksetzen'],
  close:['Fermer','Close','Cerrar','Schließen'],
  next:['Page suivante','Next page','Página siguiente','Nächste Seite'],
  prev:['Page précédente','Previous page','Página anterior','Vorherige Seite'],
  selected:['Sélection','Selected','Selección','Ausgewählt'],
  more:['Selon le projecteur','Varies by projector','Según el proyector','Je nach Projektor']
}
const normalize=value=>String(value).toLowerCase().normalize('NFD').replace(/[^\p{L}\p{N}]/gu,'')
const cache=new WeakMap()
function describe(item){
  if(cache.has(item))return cache.get(item)
  const modes=outputs(item)
  const value=typeof item.lifecycle==='string'?item.lifecycle:item.lifecycle?.status
  const proof=typeof item.lifecycle==='string'?(item.lifecycleSource||item.url):item.lifecycle?.source
  const status=proof && ['current','discontinued'].includes(value)?value:'unknown'
  const terms=[item.brand,item.model,item.id,...(item.identifiers||[]).map(x=>x.value),
    ...(item.variants||[]),item.lumens,item.displayTechnology,item.lightSource,
    ...modes.flatMap(mode=>[mode.join('x'),...raster(mode).aliases])]
  const entry={item,status,modes:modes.map(pair=>pair.join('x')),text:terms.filter(Boolean).map(normalize).join(' ')}
  cache.set(item,entry)
  return entry
}
function pairRatio(body,lens){
  return [body?.lensProfiles?.[lens.id]?.throwRange,lens.throwRange].find(r=>
    Array.isArray(r)&&r.length===2&&r.every(Number.isFinite)&&r[0]>0&&r[1]>=r[0])
}
// Keep distinct intervals. A union expressed as [lowest, highest] could
// advertise a throw that does not work on any of the documented bodies.
export function indexEquipment(items,{partner,lensBodies}){
  return items.map(item=>{
    const base=describe(item)
    if(item.kind==='projector')return partner ? {...base,ranges:[pairRatio(item,partner)].filter(Boolean)} : base
    const bodies=partner?[partner]:lensBodies.get(item.id)||[]
    const pairs=bodies.map(body=>({body,range:pairRatio(body,item)}))
    const ranges=new Map()
    for(const {range} of pairs)if(range)ranges.set(range.join(':'),range)
    if(!pairs.length&&pairRatio(null,item))ranges.set('',item.throwRange)
    return {...base,ranges:[...ranges.values()],pairs}
  })
}
const decimal=value=>Number(String(value).replace(',','.'))
const includes=(range,ratio)=>range&&range[0]<=ratio&&ratio<=range[1]
export function searchEquipment(index,{query='',brand,minimum,maximum,resolution,ratio,lifecycle,sourceType,matrixType}){
  const words=query.trim().split(/\s+/).map(normalize).filter(Boolean)
  return index.filter(({item,text,status,modes,ranges})=>
    matchesTech(item,sourceType,matrixType)&&(!brand||item.brand===brand)&&(!lifecycle||status===lifecycle)&&
    (!minimum||item.lumens>=Number(minimum))&&(!maximum||item.lumens<=Number(maximum))&&
    (!resolution||modes.includes(resolution))&&(!ratio||ranges?.some(r=>includes(r,decimal(ratio))))&&
    words.every(word=>text.includes(word)))
}
export function matchingBody(entry,ratio,bodyId){
  if(!ratio)return
  const pairs=entry.pairs.filter(p=>includes(p.range,decimal(ratio)))
  return (pairs.find(p=>p.body.id===bodyId)||pairs[0])?.body.id
}

const pageSize=10
export function openEquipment({key,items,partner,lensBodies,calc,lang,l,n,clean,choose}){
  const t=id=>labels[id]?localString(labels[id],lang):l(id)
  const index=indexEquipment(items,{partner,lensBodies})
  const brands=[...new Set(items.map(item=>item.brand))]
  const modes=[...new Set(index.flatMap(entry=>entry.modes))].sort((a,b)=>parseInt(a)-parseInt(b))
  const modeName=value=>{
    const name=raster(value.split('x').map(Number)).name
    return (name?name+' · ':'')+value.replace('x','×')
  }
  const select=(name,label,values,format=v=>v)=>'<label>'+t(label)+'<select name="'+name+'"><option value="">'+t('all')+'</option>'+
    values.map(v=>'<option value="'+clean(v)+'">'+clean(format(v))+'</option>').join('')+'</select></label>'
  const number=name=>'<label>'+t(name)+'<input name="'+name+'" '+
    (name==='ratio'?'type="text" inputmode="decimal"':'type="number" min="0" inputmode="numeric"')+' placeholder="—"></label>'
  const dialog=document.createElement('dialog')
  dialog.className='equipment-picker'
  dialog.setAttribute('aria-labelledby','equipment-title')
  dialog.innerHTML=`
    <div class="equipment-head">
      <div><h2 id="equipment-title">${t(key)}</h2>
      ${partner?'<p>'+t('with')+' <b>'+clean(partner.brand+' '+partner.model)+'</b></p>':''}</div>
      <button type="button" aria-label="${t('close')}" data-close>×</button>
    </div>
    <form class="equipment-tools" autocomplete="off">
      <input type="search" role="combobox" aria-expanded="true" aria-controls="equipment-results" name="query"
        aria-label="${t('search')}" placeholder="${t('search')}" autofocus>
      <div class="equipment-filters">
        ${select('brand','brand',brands)}
        ${key==='body'?select('resolution','resolutionShort',modes,modeName)+number('minimum')+number('maximum')+technologyControls(lang):number('ratio')}
        ${index.some(r=>r.status!=='unknown')?select('lifecycle','lifecycle',['current','discontinued','unknown'].filter(v=>index.some(r=>r.status===v)),t):''}
      </div>
    </form>
    <div class="equipment-bar"><span role="status"></span><button type="button" data-reset>${t('reset')}</button>
      <button type="button" aria-label="${t('prev')}" data-page="-1">‹</button>
      <button type="button" aria-label="${t('next')}" data-page="1">›</button>
    </div>
    <div id="equipment-results" role="listbox" aria-labelledby="equipment-title"></div>`
  const $=selector=>dialog.querySelector(selector)
  const form=$('form'),query=form.elements.query,list=$('#equipment-results')
  const ratioText=range=>[...new Set(range)].map(n).join(' – ')+' : 1'
  let rows,offset,active,filters
  function render(){
    const end=Math.min(offset+pageSize,rows.length)
    $('[role=status]').textContent=rows.length?n(offset+1)+'–'+n(end)+' / '+n(rows.length):'0'
    $('[data-page="-1"]').disabled=!offset
    $('[data-page="1"]').disabled=end===rows.length
    list.innerHTML=rows.slice(offset,end).map(({item,ranges,modes,status,pairs},i)=>{
      const selected=item.id===calc[key]
      const ratio=filters.ratio?ranges.find(r=>includes(r,decimal(filters.ratio))):ranges?.[0]
      const details=[]
      if(technicalLine(item,lang))details.push(technicalLine(item,lang))
      if(modes.length)details.push(modes.map(modeName).join(' / '))
      if(ratio)details.push(ranges.length>1&&!filters.ratio?t('more'):ratioText(ratio))
      if(status!=='unknown')details.push(t(status))
      const stat=key==='body'?(item.lumens?n(item.lumens)+' '+fluxUnit(item.lumensBasis,lang):'—'):
        partner?'':pairs.length+' × '+t('pickBody')
      return `<div id="equipment-${offset+i}" role="option" aria-selected="${selected}" aria-posinset="${offset+i+1}" aria-setsize="${rows.length}" data-row="${offset+i}">
        <div><strong>${clean(item.brand)} ${clean(item.model)}</strong><small>${clean(details.join(' · ')||t('unlisted'))}</small></div>
        <span>${stat}</span>${selected?'<b aria-label="'+t('selected')+'">✓</b>':''}</div>`
    }).join('')||'<p>'+t('noResults')+'</p>'
    list.scrollTop=0
    highlight()
  }
  function highlight(){
    $('.is-active')?.classList.remove('is-active')
    const row=$('#equipment-'+active)
    if(!row)return query.removeAttribute('aria-activedescendant')
    row.classList.add('is-active')
    query.setAttribute('aria-activedescendant',row.id)
    row.scrollIntoView({block:'nearest'})
  }
  function refresh(initial=false){
    filters=Object.fromEntries(new FormData(form))
    rows=searchEquipment(index,filters)
    active=initial?Math.max(0,rows.findIndex(entry=>entry.item.id===calc[key])):0
    offset=Math.floor(active/pageSize)*pageSize
    render()
  }
  function move(to){
    active=Math.max(0,Math.min(rows.length-1,to))
    const page=Math.floor(active/pageSize)*pageSize
    if(page===offset)return highlight()
    offset=page
    render()
  }
  function pick(i){
    const entry=rows[i]
    if(!entry)return
    dialog.close()
    choose(entry.item.id,matchingBody(entry,filters.ratio,calc.body),filters.resolution)
  }
  form.oninput=()=>refresh()
  form.onsubmit=e=>{e.preventDefault();pick(active)}
  query.onkeydown=e=>{
    if(e.isComposing)return
    const delta={ArrowDown:1,ArrowUp:-1,PageDown:pageSize,PageUp:-pageSize}[e.key]
    if(!delta&&e.key!=='Enter')return
    e.preventDefault()
    if(delta)move(active+delta)
    else pick(active)
  }
  dialog.onclick=e=>{
    if(e.target===dialog){
      const bounds=dialog.getBoundingClientRect()
      if(e.clientX<bounds.left||e.clientX>bounds.right||e.clientY<bounds.top||e.clientY>bounds.bottom)dialog.close()
      return
    }
    const target=e.target.closest('[data-row],[data-page],[data-reset],[data-close]')
    if(!target)return
    const data=target.dataset
    if('close' in data)dialog.close()
    if('reset' in data){form.reset();refresh();query.focus()}
    if('page' in data)move(offset+Number(data.page)*pageSize)
    if('row' in data)pick(Number(data.row))
  }
  dialog.onclose=()=>dialog.remove()
  document.body.append(dialog)
  dialog.showModal()
  refresh(true)
}
