import {photoToggle} from './public-photos.mjs'
// SPDX-License-Identifier: Apache-2.0
import './navigation.mjs'
import {technologyControls,fluxUnit,technicalLine,matchesTech} from './projector-filters.mjs'
import {openEquipment} from './equipment-picker.mjs'
import {localPhoto,savedPhotos,showPhotos} from './product-photos.mjs'
import {t as shared,equipmentTerm} from './i18n.js'
import {localPreferences, localString, mountLanguage, withLanguage} from './locale.mjs'
import {findSetups, compareSetups} from './finder.mjs'

const $ = id => document.getElementById(id)
const {lang,country} = localPreferences()
const t = (...values) => localString(values,lang)
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const num = new Intl.NumberFormat(lang,{maximumFractionDigits:2})
const fmt = (v,unit='') => Number.isFinite(v) ? num.format(v)+' '+unit : '—'
const pct = v => fmt(100*v,'%')
const range = (pair,unit) => pair ? [...new Set(pair.map(n=>num.format(unit==='%' ? n*100 : n)))].join(' … ')+' '+unit : '—'
const input = new URLSearchParams(location.search)
const form = $('criteria')
const fields = form.elements
const filterKeys=['brand','sourceType','matrixType','projectorId','lensId','minLux','minPixels']
const activeFilters=()=>filterKeys.filter(k=>fields[k].value).length
const labels = {
  compare:t('Comparatif','Comparison','Comparativa','Vergleich'),
  filters:t('Filtres','Filters','Filtros','Filter'),
  manual:t('Ajout manuel','Add manually','Añadir manualmente','Manuell hinzufügen'),
  clearFilters:t('Effacer les filtres','Clear filters','Borrar filtros','Filter löschen'),
  projected:t('Image projetée','Projected image','Imagen proyectada','Projiziertes Bild'),
  setup:t('Choisir un projecteur','Choose a projector','Elegir proyector','Projektor wählen'),
  width:t('Largeur','Width','Ancho','Breite'), distance:t('Recul','Throw','Distancia','Abstand'),
  efficiency:t('Flux utile','Light output','Flujo útil','Lichtanteil'), orientation:t('Orientation','Orientation','Orientación','Ausrichtung'),
  brand:t('Marque','Brand','Marca','Marke'), projectorId:t('Projecteur','Projector','Proyector','Projektor'),
  lensId:t('Optique','Lens','Óptica','Objektiv'), builtin:t('Optique intégrée','Built-in lens','Óptica integrada','Fest verbaut'),
  supplied:t('Optique fournie','Supplied lens','Óptica incluida','Mitgeliefertes Objektiv'),
  resolution:t('Définition','Resolution','Resolución','Auflösung'), lux:t('Éclairement','Illuminance','Iluminancia','Beleuchtungsstärke'),
  minLux:t('Éclairement min. (lx)','Min. light (lx)','Luz mín. (lx)','Min. Licht (lx)'), minPixels:t('Largeur min. (px)','Min. width (px)','Ancho mín. (px)','Min. Breite (px)'),
  zoom:'Zoom', shift:t('Décentrement','Lens shift','Desplazamiento','Lens-Shift'),
  x:'Shift X',y:'Shift Y', any:t('Tous','All','Todos','Alle'),
  remove:t('Retirer','Remove','Quitar','Entfernen'), add:t('Comparer','Compare','Comparar','Vergleichen'),
  reset:t('Réinitialiser','Reset','Restablecer','Zurücksetzen'), open:t('Calculateur','Calculator','Calculadora','Rechner'),
  fit:t('Compatible','Fits','Compatible','Passend'), unknown:t('À vérifier','Check','Verificar','Prüfen'),
  outside:t('Hors plage','Out of range','Fuera de rango','Außerhalb'),
  near:t('Recul insuffisant','Too close','Demasiado cerca','Zu nah'), far:t('Trop loin','Too far','Demasiado lejos','Zu weit'),
  diagonal:t('Diagonale','Diagonal','Diagonal','Diagonale'), share:t('Copier le lien','Copy link','Copiar enlace','Link kopieren')
}
document.documentElement.lang=lang
mountLanguage($('language'),lang,(_,url)=>location.assign(url))
$('title').textContent=shared('finder',lang)
document.title=$('title').textContent+' · Open AV Library'
$('share').textContent=labels.share
$('share').onclick=async()=>{
  try {
    await navigator.clipboard.writeText(location.href)
    $('share').textContent=t('Lien copié','Link copied','Enlace copiado','Link kopiert')
    setTimeout(()=>$('share').textContent=labels.share,1700)
  } catch {prompt(labels.share,location.href)}
}
const key = item => item.projectorId+':'+(item.lensId||'')
const name = record => record.brand+' '+record.model
const sort = (a,b) => name(a).localeCompare(name(b),lang,{numeric:true})
const unitFields = {width:'m',distance:'m',efficiency:'%',x:'%',y:'%'}
function number(id,value,min='',max='') {
  const unit=unitFields[id]
  return '<label>'+labels[id]+(unit?' ('+unit+')':'')+'<input type="number" inputmode="decimal" step="'+(id==='minPixels'?'1':'any')+'" name="'+id+'" min="'+min+'" max="'+max+'" value="'+value+'" '+(unit?'required':'')+'></label>'
}
function select(id) {
  if(id!=='brand')return '<div class="span filter">'+labels[id]+'<div><input type="hidden" name="'+id+'"><button class="choose" type="button" data-choose="'+id+'"></button><button type="button" data-clear="'+id+'" aria-label="'+labels.remove+' · '+labels[id]+'">×</button></div></div>'
  return '<label class="span">'+labels[id]+'<select name="'+id+'"></select></label>'
}
function fill(el,rows,empty) {
  el.replaceChildren()
  if(empty)el.add(new Option(empty,''))
  for(const row of rows)el.add(new Option(name(row),row.id))
}
function renderForm(projectors,lenses) {
  form.innerHTML='<div class="line"><h2 id="target">'+t('Image cible','Target image','Imagen objetivo','Zielbild')+'</h2><button type="reset" class="quiet-link">'+labels.reset+'</button></div>'+
    '<div class="fields">'+number('width',6,0)+number('distance',12,0)+number('efficiency',100,0,100)+
    '<label>'+labels.orientation+'<select name="orientation"><option value="landscape">'+t('Paysage','Landscape','Horizontal','Querformat')+'</option><option value="portrait">'+t('Portrait','Portrait','Vertical','Hochformat')+'</option></select></label>'+
    number('x',0)+number('y',0)+'</div>'+
    '<details id="filters"><summary>'+labels.filters+'</summary><div class="fields filters">'+
    select('brand')+technologyControls(lang)+select('projectorId')+select('lensId')+number('minLux','',0)+number('minPixels','',0)+'</div>'+
    '<button type="button" class="quiet-link" id="clear-filters">'+labels.clearFilters+'</button></details>'+
    '<label class="check"><input type="checkbox" name="includeUnknown">'+t('Inclure les données partielles','Include incomplete data','Incluir datos parciales','Unvollständige Daten einbeziehen')+'</label>'+
    '<details class="help"><summary>'+t('Recul, shift et lux','Throw, shift and lux','Distancia, desplazamiento y lux','Abstand, Shift und Lux')+'</summary><p>'+
    t('Mesurez le recul sur l’axe optique. Le shift est un pourcentage du cadre entier, en plus du décalage fixe. Les lux moyens exigent un flux publié pour l’ensemble projecteur et optique.',
      'Measure throw along the optical axis. Shift is a percentage of the full image in addition to the fixed offset. Average lux requires a published output for the projector and lens together.',
      'Mide la distancia sobre el eje óptico. El desplazamiento se suma al desfase fijo y se expresa en % de imagen completa. Los lux medios requieren el flujo publicado del conjunto.',
      'Abstand entlang der optischen Achse messen. Shift in % des gesamten Bildes zusätzlich zum festen Versatz. Mittlere Luxwerte erfordern Lichtstromangaben zur Kombination.')+'</p></details>'
  fields.brand.add(new Option(labels.any,''))
  for(const brand of [...new Set(projectors.map(p=>p.brand))].sort())fields.brand.add(new Option(brand,brand))
  for(const id of [...Object.keys(unitFields),'orientation','brand','sourceType','matrixType','projectorId','lensId','minLux','minPixels']) {
    if(!input.has(id))continue
    let value=input.get(id)
    if(id==='brand'){
      value=[...fields.brand.options].find(o=>o.value.toLowerCase()===value.trim().toLowerCase())?.value??value
      if(value&&![...fields.brand.options].some(o=>o.value===value))fields.brand.add(new Option(value,value))
    }
    if(unitFields[id]==='%' && value.trim())value=Number((Number(value)*100).toPrecision(15))
    if((id==='projectorId'&&!projectors.some(i=>i.id===value))||(id==='lensId'&&!lenses.some(i=>i.id===value))){
      warnLink()
      continue
    }
    fields[id].value=value
    if(fields[id].selectedIndex===-1){
      fields[id].selectedIndex=0
      warnLink()
    }
  }
  fields.includeUnknown.checked=['1','true'].includes(input.get('includeUnknown'))
  $('filters').open=innerWidth>1000
}
function warnLink(){
  $('warning').textContent=t('Certaines références du lien sont inconnues ou incompatibles et ont été écartées.',
    'Unknown or incompatible entries in this link were skipped.','Se han descartado referencias desconocidas o incompatibles del enlace.',
    'Unbekannte oder inkompatible Einträge im Link wurden übersprungen.')
}
function read() {
  const o = {orientation:fields.orientation.value,includeUnknown:fields.includeUnknown.checked}
  for(const id in unitFields)o[id]=fields[id].valueAsNumber/(unitFields[id]==='%'?100:1)
  for(const id of ['minLux','minPixels','brand','projectorId','lensId']){
    const el=fields[id]
    if(el.value)o[id]=el.type==='number'?el.valueAsNumber:el.value
  }
  return o
}
function calculator(item,text){
  const href=withLanguage('./'+new URL(item.calculatorUrl).hash,lang,location.href)
  const title=labels.open+' · '+item.projectorName+' · '+opticName(item)
  return '<a class="quiet-link" aria-label="'+esc(title)+'" href="'+esc(href)+'">'+text+' <span aria-hidden="true">↗</span></a>'
}
function status(item){
  if(item.status==='fit')return '<span class="ok">'+labels.fit+'</span>'
  const issues=[...item.unknowns]
  if(!['fit','unknown'].includes(item.zoom))issues.unshift(item.zoom)
  if(item.shift==='outside')issues.unshift('shift')
  return '<span class="'+item.status+'">'+labels[item.status]+' · '+issues.map(k=>labels[k]).join(', ')+'</span>'
}
function throwText(item){
  const datum=item.placement?.lensMm
  return datum ? datum.join(' ± ')+' mm' : range(item.distanceRange,'m')
}
function zoom(item){
  if(item.fixedZoom)return t('Fixe','Fixed','Fijo','Fest')
  if(item.zoom!=='fit'||!Number.isFinite(item.zoomPosition))return labels[item.zoom]||'—'
  return '<span class="track" role="img" aria-label="Zoom '+pct(item.zoomPosition)+'" title="Zoom '+pct(item.zoomPosition)+'"><i style="left:'+Math.max(0,Math.min(100,item.zoomPosition*100))+'%"></i></span>'
}
function opticName(item){
  return item.lensName||(item.lensConfiguration==='supplied'?labels.supplied:labels.builtin)
}
function identity(item){
  return localPhoto(item.body,item.photo,lang)+esc(item.projectorName)+(item.body.id==='yaber-k2s'?'<small>'+esc(technicalLine(item.body,lang))+'</small>':'')+'<small>'+esc(opticName(item))+'</small>'
}
function comparison(items){
  const shiftLimits=(i,axis)=>range(i[axis],'%')+(i.interpolated?' *':'')
  const rows=[
    [t('Diagnostic','Result','Resultado','Ergebnis'),status],
    [labels.lux,i=>fmt(i.lux,'lx')],
    [t('Flux publié','Rated output','Flujo publicado','Lichtstrom'),i=>fmt(i.publishedFlux,fluxUnit(i.lumensBasis,lang))],
    [labels.distance,throwText],
    ['Zoom',i=>i.zoom==='fit'&&!i.fixedZoom?pct(i.zoomPosition):zoom(i)],
    [labels.projected,i=>i.resolution?.join(' × ')||'—'],
    [t('Hauteur','Height','Altura','Höhe'),i=>fmt(i.height,'m')],
    ['Shift X',i=>shiftLimits(i,'shiftHorizontal')],['Shift Y',i=>shiftLimits(i,'shiftVertical')],
    [t('Décalage fixe X / Y','Fixed offset X / Y','Desfase fijo X / Y','Fester Versatz X / Y'),i=>i.fixedShift?.map(pct).join(' / ')||'—'],
    [shared('lightSource',lang),i=>esc(equipmentTerm(i.lightSource,lang)||'—')],
    [shared('imager',lang),i=>esc(equipmentTerm(i.displayTechnology,lang)||'—')],
    [shared('matrixResolution',lang),i=>esc(i.matrixResolution?.join(' × ')||'—')],
    [t('Puissance','Power','Potencia','Leistung'),i=>fmt(i.power,'W')],
    ['',i=>calculator(i,labels.open)]
  ]
  return '<div class="scroll" tabindex="0" role="region" aria-labelledby="comparison-title"><table class="pairs-'+items.length+'" aria-labelledby="comparison-title"><thead><tr><th scope="col">'+labels.projectorId+'</th>'+
    items.map((i,n)=>'<th scope="col">'+identity(i)+'<button class="quiet-link" aria-label="'+esc(labels.remove+' · '+i.projectorName+' · '+opticName(i))+'" data-remove="'+n+'">'+labels.remove+'</button></th>').join('')+
    '</tr></thead><tbody>'+rows.map(([label,render])=>'<tr><th scope="row">'+label+'</th>'+items.map(i=>'<td>'+render(i)+'</td>').join('')+'</tr>').join('')+
    '</tbody></table></div><p>'+t('Shift selon l’autre axe. — valeur inconnue.',
      'Shift limits at the requested position on the other axis. — unavailable.',
      'Límites de desplazamiento según la posición solicitada en el otro eje. — sin datos.',
      'Shift-Grenzen bei der gewählten Position auf der anderen Achse. — keine Angabe.')+
    (items.some(i=>i.interpolated)?' * '+t('Limites interpolées.','Interpolated limits.','Límites interpolados.','Interpolierte Grenzen.'):'')+'</p>'
}
function start(db){
  const projectors=db.hardware.filter(o=>o.kind==='projector').sort(sort)
  const lenses=db.hardware.filter(o=>o.kind==='lens').sort(sort)
  const byId=new Map(db.hardware.map(i=>[i.id,i]))
  function specs(item){
    const p=byId.get(item.projectorId)
    return {...item,body:p,photo:db.photos.has(p.id),lightSource:p.lightSource,displayTechnology:p.displayTechnology,matrixResolution:p.matrixResolution}
  }
  renderForm(projectors,lenses)
  const choices=[]
  for(const encoded of input.getAll('pick')){
    const [projectorId,lensId,extra]=encoded.split(':')
    const body=byId.get(projectorId)
    if(choices.length===4||extra!==undefined||body?.kind!=='projector'||
      (lensId?!body.lenses?.includes(lensId)||byId.get(lensId)?.kind!=='lens':body.lenses?.length)||
      choices.some(i=>key(i)===projectorId+':'+(lensId||''))) {
      warnLink()
      continue
    }
    choices.push({projectorId,lensId:lensId||null})
  }
  let offset=Number(input.get('offset'))||0
  let limit=Number(input.get('limit'))||20
  if(!Number.isSafeInteger(limit)||limit<1||limit>100)limit=20
  if(!Number.isSafeInteger(offset)||offset<0)offset=0
  const lensBodies=new Map(lenses.map(l=>[l.id,projectors.filter(p=>p.lenses?.includes(l.id))]))
  function pick(key,items,calc,choose,partner){
    openEquipment({key,items,lensBodies,partner,calc,lang,l:k=>shared(k,lang),n:num.format,clean:esc,choose})
  }
  form.onclick=e=>{
    if(e.target.id==='clear-filters'){
      for(const field of filterKeys)fields[field].value=''
      $('filters').querySelector('summary').focus()
      form.oninput()
      return
    }
    const {choose,clear}=e.target.dataset
    if(clear){fields[clear].value='';form.oninput();form.querySelector('[data-choose="'+clear+'"]').focus()}
    if(!choose)return
    const calc={body:fields.projectorId.value,lens:fields.lensId.value}
    const selected=byId.get(calc.body)
    const done=id=>{fields[choose].value=id;form.oninput()}
    if(choose==='projectorId'){
      const items=projectors.filter(p=>matchesTech(p,fields.sourceType.value,fields.matrixType.value)&&(!fields.brand.value||p.brand===fields.brand.value)&&(!calc.lens||p.lenses?.includes(calc.lens)))
      pick('body',items,calc,done,byId.get(calc.lens))
    }else{
      const available=selected?lenses.filter(l=>selected.lenses?.includes(l.id)):
        lenses.filter(l=>lensBodies.get(l.id).some(matchesFilters))
      pick('lens',available,calc,done,selected)
    }
  }
  function matchesFilters(p){
    return (!fields.brand.value||p.brand===fields.brand.value)&&matchesTech(p,fields.sourceType.value,fields.matrixType.value)
  }
  let results
  const manual=document.createElement('details')
  manual.className='manual'
  manual.innerHTML='<summary>'+labels.manual+'</summary>'
  manual.open=innerWidth>1000
  const picker=document.createElement('div')
  picker.className='choice'
  manual.append(picker)
  picker.innerHTML='<button type="button" class="choose" aria-haspopup="dialog" id="body">'+labels.setup+'</button><select id="lens" aria-label="'+labels.lensId+'"></select><button class="button" id="add">'+t('Ajouter','Add','Añadir','Hinzufügen')+'</button>'
  const body=picker.querySelector('#body'), lens=picker.querySelector('select')
  const add=picker.querySelector('#add')
  body.onclick=()=>pick('body',projectors,{body:body.value},id=>{
    body.value=id
    body.textContent=name(byId.get(id))
    body.onchange()
  })
  function refreshAdd() {
    add.disabled=!body.value||choices.length>=4||choices.some(i=>key(i)===body.value+':'+lens.value)
  }
  body.onchange=()=>{
    const ids=byId.get(body.value)?.lenses||[]
    fill(lens,ids.map(id=>byId.get(id)).filter(Boolean).sort(sort),ids.length?null:body.value?(byId.get(body.value)?.lensConfiguration==='supplied'?labels.supplied:labels.builtin):labels.lensId)
    lens.disabled=!ids.length
    refreshAdd()
  }
  body.onchange()
  lens.onchange=refreshAdd
  function revealComparison(){
    const table=$('compare').querySelector('.scroll')
    table.focus({preventScroll:true})
    table.scrollLeft=choices.length===2?0:table.scrollWidth
    $('compare').scrollIntoView({block:'start'})
  }
  add.onclick=()=>{
    toggle({projectorId:body.value,lensId:lens.value||null})
    if(choices.length>=2)revealComparison()
    else body.focus()
  }
  function toggle(item){
    const idx=choices.findIndex(i=>key(i)===key(item))
    if(idx!==-1)choices.splice(idx,1)
    else if(choices.length<4)choices.push({projectorId:item.projectorId,lensId:item.lensId})
    render()
  }
  let updatePan
  window.addEventListener('resize',()=>updatePan?.())
  function showCompare(o){
    updatePan=null
    const compare=$('compare')
    const title=labels.compare
    compare.innerHTML='<div class="line"><h2 id="comparison-title" aria-live="polite" tabindex="-1">'+title+' · '+choices.length+'/4</h2>'+
      (choices.length?'<button class="quiet-link" id="clear">'+t('Tout retirer','Clear all','Quitar todo','Alle entfernen')+'</button>':'')+'</div>'
    if(choices.length>=2)compare.insertAdjacentHTML('beforeend',comparison(compareSetups(db,{...o,choices}).items.map(specs)))
    else{
      if(choices.length){
        const {projectorId,lensId}=choices[0]
        compare.insertAdjacentHTML('beforeend','<strong>'+esc(name(byId.get(projectorId)))+' · '+esc(lensId?name(byId.get(lensId)):(byId.get(projectorId)?.lensConfiguration==='supplied'?labels.supplied:labels.builtin))+'</strong>')
      }
      compare.insertAdjacentHTML('beforeend','<p>'+t('Utilisez + pour comparer 2 à 4 configurations.',
        'Use + to compare 2–4 setups.','Pulsa + para comparar de 2 a 4 equipos.',
        'Mit + zwei bis vier Kombinationen vergleichen.')+'</p>')
    }
    if(choices.length<4)compare.append(manual)
    if(choices.length>2){
      const scroller=compare.querySelector('.scroll')
      const controls=document.createElement('div')
      controls.className='pan'
      controls.innerHTML='<button class="button outline" aria-label="'+t('Colonnes précédentes','Previous columns','Columnas anteriores','Vorherige Spalten')+'">←</button><button class="button outline" aria-label="'+t('Colonnes suivantes','Next columns','Columnas siguientes','Nächste Spalten')+'">→</button>'
      const [prev,next]=controls.children
      const update=()=>{
        controls.hidden=scroller.scrollWidth<=scroller.clientWidth+1
        prev.disabled=scroller.scrollLeft<1
        next.disabled=scroller.scrollLeft>=scroller.scrollWidth-scroller.clientWidth-1
      }
      const step=()=>scroller.querySelector('td').offsetWidth
      prev.onclick=()=>scroller.scrollBy(-step(),0)
      next.onclick=()=>scroller.scrollBy(step(),0)
      scroller.onscroll=updatePan=update
      compare.querySelector('.line').append(controls)
      update()
    }
    refreshAdd()
  }
  $('compare').onclick=e=>{
    if(e.target.id==='clear'||e.target.dataset.remove!=null){
      if(e.target.id==='clear'){choices.length=0;render()}
      else toggle(choices[Number(e.target.dataset.remove)])
      $('comparison-title').focus({preventScroll:true})
    }
  }
  function row(item,index){
    const selected=choices.some(i=>key(i)===key(item))
    const action=selected?labels.remove:labels.add
    return '<div class="data"><div>'+localPhoto(byId.get(item.projectorId),db.photos.has(item.projectorId),lang)+calculator(item,esc(item.projectorName))+'<small>'+esc(technicalLine(byId.get(item.projectorId),lang))+'</small><small>'+esc(opticName(item))+'</small></div>'+
      '<div>'+throwText(item)+zoom(item)+'</div><div>'+(item.resolution?.join(' × ')||'—')+
      '<small>'+labels.shift+' · '+(item.shift==='fit'?'✓':labels.unknown)+'</small></div><div><strong>'+fmt(item.lux,'lx')+
      '</strong><small>'+fmt(item.publishedFlux,fluxUnit(item.lumensBasis,lang))+'</small></div><button class="chip" data-item="'+index+'" aria-pressed="'+selected+'" title="'+action+
      '" aria-label="'+action+' · '+esc(item.projectorName)+' '+esc(opticName(item))+'" '+(!selected&&choices.length===4?'disabled':'')+'>'+(selected?'✓':'+')+'</button>'+
      (item.status==='unknown'?'<div class="reason">'+status(item)+'</div>':'')+
      (item.fixedShift?'<div class="reason">'+t('Décalage fixe','Fixed offset','Desfase fijo','Fester Versatz')+' · '+item.fixedShift.map(pct).join(' / ')+'</div>':'')+'</div>'
  }
  function showResults({total,items,nextOffset}){
    $('count').textContent=total+' '+(total===1?t('configuration','setup','configuración','Kombination'):t('configurations','setups','configuraciones','Kombinationen'))
    const prev=t('Précédent','Previous','Anterior','Zurück'), next=t('Suivant','Next','Siguiente','Weiter')
    $('pages').innerHTML=total>limit?'<button class="button outline" aria-label="'+prev+'" data-page="-1" '+(!offset?'disabled':'')+'>←</button>'+
      (offset+1)+'–'+(offset+items.length)+' / '+total+'<button class="button outline" aria-label="'+next+'" data-page="1" '+(!nextOffset?'disabled':'')+'>→</button>':''
    $('rows').innerHTML=total?'<div class="legend"><span>'+labels.projectorId+' / '+labels.lensId+'</span><span>'+labels.distance+' · Zoom</span><span>'+
      labels.resolution+'</span><span>lx ↓</span><span>+/−</span></div>'+items.map(row).join('')+
      (nextOffset?'<button class="button outline" data-page="1">'+next+' →</button>':''):
      '<p class="empty">'+t('Aucun résultat. Vérifiez le recul et les filtres ou incluez les données partielles.',
        'No results. Check throw distance and filters or include incomplete data.',
        'Sin resultados. Revisa la distancia y los filtros o incluye datos parciales.',
        'Keine Ergebnisse. Abstand und Filter prüfen oder unvollständige Daten einbeziehen.')+'</p>'
  }
  $('results').onclick=e=>{
    const {item,page}=e.target.dataset
    if(item!=null){
      const top=e.target.getBoundingClientRect().top
      const before=choices.length
      toggle(results.items[Number(item)])
      if(choices.length>=2&&choices.length>before)return revealComparison()
      const current=$('rows').querySelector('[data-item="'+item+'"]')
      current.focus({preventScroll:true})
      scrollBy(0,current.getBoundingClientRect().top-top)
    }
    if(page){
      offset=Math.max(0,offset+Number(page)*limit)
      render()
      $('results').focus({preventScroll:true})
      $('results').scrollIntoView()
    }
  }
  function render(){
    for(const id of ['projectorId','lensId']){
      const button=form.querySelector('[data-choose="'+id+'"]')
      const row=byId.get(fields[id].value)
      button.setAttribute('aria-haspopup','dialog')
      button.textContent=row?name(row):labels.any
      button.setAttribute('aria-label',labels[id]+' · '+button.textContent)
      button.nextElementSibling.hidden=!row
      button.disabled=id==='lensId'&&!!fields.projectorId.value&&!byId.get(fields.projectorId.value).lenses?.length
    }
    const n=activeFilters()
    $('filters').querySelector('summary').textContent=labels.filters+(n?' · '+n:'')
    $('clear-filters').hidden=!n
    const options=read()
    for(const id of ['width','distance','x','y','efficiency','minLux','minPixels']){
      const el=fields[id]
      const invalid=!el.validity.valid||(['width','distance'].includes(id)&&(options[id]<=0||options[id]>=100000))||
        (['x','y'].includes(id)&&Math.abs(options[id])>=1000)
      el.setAttribute('aria-invalid',String(invalid))
      if(invalid)el.setAttribute('aria-describedby','warning')
      else el.removeAttribute('aria-describedby')
    }
    try{
      if(!form.checkValidity())throw new RangeError()
      const source=fields.sourceType.value,matrix=fields.matrixType.value
      const filtered=source||matrix?{...db,hardware:db.hardware.filter(r=>r.kind!=='projector'||matchesTech(r,source,matrix))}:db
      const conflict=options.projectorId&&!matchesTech(byId.get(options.projectorId),source,matrix)
      results=findSetups(conflict?db:filtered,{...options,limit,offset})
      if(conflict)results={...results,total:0,items:[],nextOffset:undefined}
      else if(offset&&offset>=results.total){offset=0;results=findSetups(filtered,{...options,limit,offset})}
    }catch(error){
      if(!(error instanceof RangeError))throw error
      $('output').hidden=true
      $('share').disabled=true
      const invalid=form.querySelector('[aria-invalid=true]')
      const hint={
        width:'0 < m < 100 000',distance:'0 < m < 100 000',efficiency:'0 – 100 %',
        x:'−100 000 < % < 100 000',y:'−100 000 < % < 100 000',minLux:'≥ 0 lx',
        minPixels:t('Entier positif ou nul','Whole number ≥ 0','Entero ≥ 0','Ganze Zahl ≥ 0')
      }
      $('warning').textContent=invalid ? labels[invalid.name]+' · '+hint[invalid.name] : labels.outside
      if(invalid?.closest('details'))invalid.closest('details').open=true
      return
    }
    $('output').hidden=false
    $('share').disabled=false
    showCompare(options)
    showPhotos($('compare'))
    showResults(results)
    showPhotos($('rows'))
    const params=new URL(results.searchUrl).searchParams
    for(const k of ['sourceType','matrixType'])if(fields[k].value)params.set(k,fields[k].value)
    for(const choice of choices)params.append('pick',key(choice))
    params.set('lang',lang)
    if(country&&input.has('country'))params.set('country',country)
    history.replaceState(null,'','?'+params)
  }
  photoToggle($('photo-toggle'),lang,render)
  form.oninput=e=>{
    if([fields.brand,fields.sourceType,fields.matrixType].includes(e?.target)){
      if(fields.projectorId.value&&!matchesFilters(byId.get(fields.projectorId.value)))fields.projectorId.value=''
      if(fields.lensId.value&&!lensBodies.get(fields.lensId.value).some(matchesFilters))fields.lensId.value=''
    }
    offset=0
    $('warning').textContent=''
    render()
  }
  form.onreset=()=>setTimeout(()=>{
    fields.projectorId.value=fields.lensId.value=''
    form.oninput()
  })
  form.onsubmit=e=>e.preventDefault()
  render()
}
async function load(file){
  const response=await fetch('./data/'+file+'.json')
  if(!response.ok)throw Error(response.statusText)
  return response.json()
}
Promise.all([load('hardware'),load('optics'),savedPhotos()]).then(([hardware,optics,photos])=>start({hardware,optics,photos})).catch(error=>{
  console.error(error)
  $('warning').textContent=t('Chargement impossible. Rechargez la page.','Loading failed. Reload the page.',
    'No se pudo cargar. Recarga la página.','Laden fehlgeschlagen. Seite neu laden.')
})
