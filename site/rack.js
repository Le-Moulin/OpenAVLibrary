// SPDX-License-Identifier: Apache-2.0
import {localPreferences,localString,mountLanguage,withLanguage} from './locale.mjs'
import {t as shared} from './i18n.js'
import {connections,checkRoute,layout,checkLayout} from './patch.mjs'
const $=id=>document.getElementById(id)
const node=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text})
const button=(text,onclick,disabled=false)=>Object.assign(node('button',text),{onclick,disabled,className:'button outline'})
let {lang}=localPreferences()
const t=(...values)=>localString(values,lang)
const catalog=await (await fetch('./data/systems.json')).json()
const id=new URLSearchParams(location.search).get('id')
const extra=catalog.find(d=>d.id===id)
let devices=[catalog[1],catalog[2],catalog[0]].map((device,i)=>({key:'D'+(i+1),device}))
let links=[['D1/sdi-out-1','D2/sdi-in-1'],['D2/sdi-out-1','D3/sdi-in']]
if(extra&&!devices.some(d=>d.device===extra))devices.push({key:'D4',device:extra})
let active=devices.find(d=>d.device===extra)?.key||'D1',face='',ports=[],port
const name=d=>d.brand+' '+d.model
const label=p=>p.instance+' · '+p.label+' · '+p.protocol
for(const d of catalog)$('device').add(new Option(name(d)+(d.partNumber?' · '+d.partNumber:''),d.id))
if(extra)$('device').value=id
function translate(){
  document.documentElement.lang=lang
  for(const a of document.querySelectorAll('header a'))a.href=withLanguage(a.href,lang,location.href)
  const labels={catalog:shared('catalog',lang),rackLink:shared('systems',lang),photo:shared('studio',lang),
    open:t('Ouvrir','Open','Abrir','Öffnen'),title:shared('systems',lang),add:t('Ajouter','Add','Añadir','Hinzufügen'),
    lead:t('Exemple modifiable · Ordre logique, prises sans position mesurée. Enregistrez en JSON avant de quitter.',
      'Editable example · Logical order, sockets without measured positions. Save JSON before leaving.',
      'Ejemplo editable · Orden lógico, tomas sin posición medida. Guarda el JSON antes de salir.',
      'Bearbeitbares Beispiel · Logische Reihenfolge ohne gemessene Buchsenpositionen. Vor dem Verlassen JSON speichern.'),
    equipment:t('Matériel','Equipment','Equipos','Geräte'),evidence:t('Sources et dimensions','Sources and dimensions','Fuentes y dimensiones','Quellen und Maße'),
    patch:t('Liaisons','Connections','Conexiones','Verbindungen'),wire:t('Relier','Connect','Conectar','Verbinden'),
    rectify:shared('studio',lang)+' ↗'}
  for(const [key,value] of Object.entries(labels))$(key).textContent=value
  document.title=labels.title+' · Open AV Library'
  for(const [key,value] of Object.entries({device:labels.equipment,from:t('Départ','From','Origen','Von'),to:t('Arrivée','To','Destino','Nach')}))$(key).setAttribute('aria-label',value)
  render()
}
function select(key){active=key;face='';port=null;render()}
function render(){
  const del=t('Retirer','Remove','Quitar','Entfernen')
  const i=devices.findIndex(d=>d.key===active)
  $('add').disabled=devices.length>=32
  $('rack').replaceChildren()
  let units=0,unknown=0
  for(const {key,device:d} of devices){
    const row=button('',()=>select(key))
    row.append(node('b',key),node('span',name(d)),node('b',d.rackU?d.rackU+' U':d.kind==='projector'?'—':'? U'))
    row.setAttribute('aria-pressed',active===key)
    $('rack').append(row)
    if(d.rackU)units+=d.rackU
    else if(d.kind!=='projector')unknown++
  }
  $('units').textContent=units+' U'+(unknown?' + '+unknown+' × ? U':'')
  function move(j){[devices[i],devices[j]]=[devices[j],devices[i]];render()}
  $('actions').replaceChildren(button('↑',()=>move(i-1),i<=0),button('↓',()=>move(i+1),i<0||i===devices.length-1),
    button(del,()=>{devices.splice(i,1);links=links.filter(pair=>!pair.some(ref=>ref.startsWith(active+'/')));select(devices[0]?.key)},i<0))
  ports=connections(devices)
  for(const key of ['from','to']){
    const field=$(key),value=field.value
    field.replaceChildren(new Option(field.getAttribute('aria-label'),''))
    for(const p of ports)if(p.direction!==(key==='from'?'in':'out'))field.add(new Option(label(p),p.ref))
    field.value=value
  }
  $('links').replaceChildren()
  links.forEach(([a,b],k)=>{
    const row=node('div')
    row.className='route'
    const title=ref=>node('span',label(ports.find(p=>p.ref===ref)))
    row.append(title(a),node('b','→'),title(b),button('×',()=>{links.splice(k,1);render()}))
    row.lastChild.setAttribute('aria-label',del+' '+a+' → '+b)
    $('links').append(row)
  })
  check()
  const d=devices[i]?.device
  for(const key of ['selected','dims','sources','faces','sockets','selectedPort'])$(key).replaceChildren()
  $('rectify').hidden=!d
  if(!d)return
  $('selected').textContent=active+' · '+name(d)
  $('dims').textContent=[d.partNumber,d.size?.map(n=>Math.round(n*100000)/100).join(' × ')+' mm'].filter(Boolean).join(' · ')
  $('sources').append(node('p',d.sizeNote))
  for(const s of d.sources)$('sources').append(Object.assign(node('a',s.title+' · '+s.section),{href:s.url,target:'_blank',rel:'noopener'}))
  $('rectify').href='./media.html?lang='+lang+'&id='+encodeURIComponent(d.id)
  const faces={rear:t('Arrière','Rear','Trasera','Rückseite'),front:t('Avant','Front','Frontal','Vorderseite'),side:t('Côté','Side','Lateral','Seite')}
  for(const [k,v] of Object.entries(faces))if(d.ports.some(p=>p.face===k)){
    face||=k
    const b=button(v,()=>{face=k;port=null;render()})
    b.setAttribute('aria-pressed',face===k)
    $('faces').append(b)
  }
  for(const p of ports.filter(p=>p.instance===active&&p.face===face)){
    const b=button(p.label,()=>{
      port=p
      if(p.direction!=='io')$(p.direction==='out'?'from':'to').value=p.ref
      showPort()
      check()
    })
    b.className=p.direction
    b.dataset.ref=p.ref
    b.title=p.connector+' · '+p.protocol
    $('sockets').append(b)
  }
  showPort()
}
function showPort(){
  for(const b of $('sockets').children)b.setAttribute('aria-pressed',b.dataset.ref===port?.ref)
  $('selectedPort').textContent=port?[port.id,port.direction,port.connector,port.protocol,port.note].filter(Boolean).join(' · '):t('Choisissez une prise.','Select a socket.','Elige una toma.','Buchse wählen.')
}
function check(){
  const a=ports.find(p=>p.ref===$('from').value),b=ports.find(p=>p.ref===$('to').value)
  const state=a&&b?checkRoute(a,b,links):'none'
  const msg={none:t('Vérifier format et débit pour chaque liaison.','Check format and rate for every connection.','Verifica formato y tasa de cada conexión.','Format und Datenrate jeder Verbindung prüfen.'),
    review:t('Liaison proposée · Vérifier format et débit.','Proposed link · Check format and rate.','Conexión propuesta · Verifica formato y tasa.','Vorschlag · Format und Datenrate prüfen.'),
    occupied:t('Prise déjà utilisée','Socket in use','Toma ocupada','Buchse belegt'),
    role:t('Fonctions différentes','Different functions','Funciones distintas','Verschiedene Funktionen'),
    connector:t('Connecteurs différents','Different connectors','Conectores distintos','Verschiedene Steckverbinder')}
  $('wire').disabled=state!=='review'
  $('message').dataset.invalid=!['review','none'].includes(state)
  $('message').textContent=msg[state]||t('Liaison exclue','Unsupported link','Conexión excluida','Nicht unterstützt')
  return state
}
$('from').onchange=$('to').onchange=check
$('wire').onclick=()=>{
  if(check()!=='review')return
  links.push([$('from').value,$('to').value])
  $('from').value=$('to').value=''
  render()
}
$('add').onclick=()=>{
  let n=1
  while(devices.some(d=>d.key==='D'+n))n++
  devices.push({key:'D'+n,device:catalog.find(d=>d.id===$('device').value)})
  select('D'+n)
}
function download(ext,body){
  const a=node('a')
  a.href=URL.createObjectURL(new Blob([body],{type:ext==='csv'?'text/csv':'application/json'}))
  a.download='oavl-patch.'+ext
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),10000)
}
$('save').onclick=()=>download('json',JSON.stringify(layout(devices,links),null,2))
$('csv').onclick=()=>download('csv',['from,from_model,to,to_model,signal_check',...links.map(pair=>pair.map(ref=>ref+','+devices.find(d=>ref.startsWith(d.key+'/')).device.id).join(',')+',pending')].join('\r\n'))
$('open').onclick=()=>$('load').click()
$('load').onchange=async()=>{
  const f=$('load').files[0]
  if(!f)return
  try{
    if(f.size>100000)throw Error()
    const result=checkLayout(JSON.parse(await f.text()),catalog)
    devices=result.devices;links=result.links
    $('notice').textContent=''
    select(devices[0]?.key)
  }catch{$('notice').textContent=t('Fichier invalide','Invalid file','Archivo no válido','Ungültige Datei')}
  $('load').value=''
}
mountLanguage($('language'),lang,(next,url)=>{lang=next;history.replaceState(null,'',url);translate()})
translate()
