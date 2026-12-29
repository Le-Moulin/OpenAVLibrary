// SPDX-License-Identifier: Apache-2.0
import {navigation} from './navigation.mjs'
import {localPreferences,localString,mountLanguage} from './locale.mjs'
import {demoImage,demoCorners} from './media-demo.mjs'
import {guidedCorners} from './media-guide.mjs'
import {words} from './media-text.mjs'
import {dimensions,fullFrame,homography,pngName,previewState,rectify,sidecar} from './media.mjs'

import {readPanel,panelPoints} from './photo-handoff.mjs'

let panel={},invalidLink=false
try{panel=readPanel(location.search)}catch{invalidLink=true}
const notice=document.createElement('p')
notice.setAttribute('role','status')
document.getElementById('purpose').after(notice)
function explainLink(){
  notice.hidden=!invalidLink&&!panel.view
  if(notice.hidden)return
  const lines=invalidLink?[
    'Lien invalide. Aucun réglage appliqué. Vous pouvez continuer manuellement.',
    'Invalid link. No settings applied. You can continue manually.',
    'Enlace no válido. No se aplicaron ajustes. Puedes continuar manualmente.',
    'Ungültiger Link. Keine Einstellungen übernommen. Manuelle Bearbeitung möglich.'
  ]:[
    'Proposition du lien pour chaque import local, hors démo. Vérifiez la référence, la vue et le cadrage. Aucune photo transmise.',
    'Link suggestions for each local import, excluding the demo. Check the ID, view and crop. No photo sent.',
    'Sugerencia del enlace para cada importación local, excepto la demo. Verifica la referencia, la vista y el encuadre. No se envía ninguna foto.',
    'Vorschlag aus dem Link für jeden lokalen Import außer der Demo. ID, Ansicht und Ausschnitt prüfen. Kein Foto übertragen.'
  ]
  const parts=[localString(lines,lang)]
  if(panel.widthMm)parts.push(panel.widthMm+' × '+panel.heightMm+' mm.')
  else if(panel.corners)parts.push(localString(['Saisissez les dimensions pour afficher le résultat.','Enter dimensions for a preview.','Introduce las dimensiones para la vista previa.','Für die Vorschau Maße eingeben.'],lang))
  if(panel.corners)parts.push(localString(['Quatre coins proposés.','Four suggested corners.','Cuatro esquinas sugeridas.','Vier vorgeschlagene Ecken.'],lang))
  notice.textContent=parts.join(' ')
}

const $=id=>document.getElementById(id)
const downloads=document.querySelectorAll('.settings button[type=submit]')
let {lang}=localPreferences()
const t=key=>localString(words[key],lang)
let source=null,corners=fullFrame(),zones=[],request=0,generation=0
const handles=[]
function translate(){
  document.documentElement.lang=lang
  const back=$('returnToProduct')
  explainLink()
  const id=panel.id
  if(id&&/^[a-z0-9-]+$/.test(id)&&new URLSearchParams(location.search).get('from')!=='rack'){
    back.hidden=false
    back.href='./?lang='+lang+'#detail/'+id
    back.textContent='← '+t('back')
  }
  document.title=t('title')+' · Open AV Library'
  for(const node of document.querySelectorAll('[data-i]'))node.textContent=t(node.dataset.i)
  navigation(lang)
  showHint(hintState)
  handles.forEach((b,i)=>b.setAttribute('aria-label',t('corner')+' '+(i+1)))
  listZones()
  schedule()
}
$('productId').value=panel.id||''
if(panel.view)$('view').value=panel.view
mountLanguage($('language'),lang,(next,url)=>{
  lang=next
  history.replaceState(null,'',url)
  translate()
})
function coords(event,element){
  const box=element.getBoundingClientRect()
  return [clamp((event.clientX-box.left)/box.width),clamp((event.clientY-box.top)/box.height)]
}
const clamp=v=>Math.max(0,Math.min(1,v))
function schedule(){
  if(!source)return
  cancelAnimationFrame(request)
  request=requestAnimationFrame(render)
}
function position(node,[x,y]){
  node.style.left=x*100+'%'
  node.style.top=y*100+'%'
}
function moveCorner(i,p){
  if(proposal){
    proposal[i]=p
    drawProposal()
  }else{
    if(hintState==='noHint')showHint('')
    corners[i]=p
    updateCorners()
  }
  magnify(i)
}
function updateCorners(){
  corners.forEach((p,i)=>position(handles[i],p))
  $('mask').setAttribute('d','M0 0H1V1H0Z M'+corners.join(' L')+'Z')
  $('outline').setAttribute('points',corners.join(' '))
  schedule()
}
// The inset samples original pixels even when the displayed photo is reduced.
function magnify(i){
  const [x,y]=(proposal||corners)[i],loupe=$('loupe')
  const ctx=loupe.getContext('2d')
  loupe.hidden=false
  loupe.style.left=x>.5?'0':'auto'
  loupe.style.right=x>.5?'auto':'0'
  const step=Math.max(2,Math.min(8,Math.round(4*$('frame').clientWidth/source.width)))
  const size=Math.ceil(160/step)
  const ox=x*source.width-size/2,oy=y*source.height-size/2
  const patch=document.createElement('canvas')
  patch.width=patch.height=size
  patch.getContext('2d').putImageData(source,-Math.round(ox),-Math.round(oy),Math.round(ox),Math.round(oy),size,size)
  ctx.imageSmoothingEnabled=false
  ctx.fillStyle='#192027'
  ctx.fillRect(0,0,160,160)
  ctx.drawImage(patch,0,0,160,160)
  ctx.fillStyle='#74e6d3'
  ctx.fillRect(79,0,2,160)
  ctx.fillRect(0,79,160,2)
}
for(let i=0;i<4;i++){
  const handle=document.createElement('button')
  handle.className='corner'
  handle.textContent=i+1
  $('frame').append(handle)
  handles.push(handle)
  let dragTarget
  handle.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    dragTarget=proposal||corners
    handle.setPointerCapture(e.pointerId)
    magnify(i)
  }
  handle.onlostpointercapture=handle.onblur=()=>{$('loupe').hidden=true}
  handle.onpointermove=e=>{
    if(!handle.hasPointerCapture(e.pointerId)||dragTarget!==(proposal||corners))return
    moveCorner(i,coords(e,$('frame')))
  }
  handle.onkeydown=e=>{
    const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
    if(!Array.isArray(delta))return
    e.preventDefault()
    const [x,y]=(proposal||corners)[i],step=e.shiftKey?10:1
    moveCorner(i,[clamp(x+step*delta[0]/source.width),clamp(y+step*delta[1]/source.height)])
  }
}
// The yellow draft has its own points. Only Apply changes the export.
let hintState='',hints=[],proposal=null,compareApplied=false,picking=false
const preview=()=>previewState(corners,proposal,compareApplied,picking)
function compare(applied){
  compareApplied=applied
  $('frame').classList.toggle('comparing',applied)
  const status=applied?t('compareHint'):hintState?t(hintState):''
  if($('hintStatus').textContent!==status)$('hintStatus').textContent=status
  if(applied)$('loupe').hidden=true
  $('proposedView').setAttribute('aria-pressed',String(!applied))
  $('appliedView').setAttribute('aria-pressed',String(applied))
  $('acceptHint').disabled=hintState==='invalidHint'||applied
  schedule()
}
$('proposedView').onclick=()=>compare(false)
$('appliedView').onclick=()=>compare(true)
const markers=[1,2,3].map(n=>{
  const mark=document.createElement('span')
  mark.className='hintPoint'
  mark.textContent=n
  mark.hidden=true
  $('frame').append(mark)
  return mark
})
function showHint(key){
  hintState=key
  picking=['firstHint','lastHint','placeTwo','placeFour'].includes(key)
  $('frame').classList.toggle('picking',picking)
  $('frame').classList.toggle('proposing',!!proposal)
  markers.forEach((mark,i)=>{
    mark.hidden=!picking||!hints[i]
    if(!mark.hidden)position(mark,hints[i])
  })
  $('assist').hidden=picking||!!proposal
  $('fromHandles').hidden=key!=='firstHint'
  $('acceptHint').hidden=!proposal
  $('guide').hidden=!!key
  $('compare').hidden=!proposal
  const {pending}=preview()
  $('pending').hidden=!pending
  $('markers').hidden=pending
  if(pending&&start){start=null;temp?.remove()}
  if(pending)downloads.forEach(b=>b.disabled=true)
  $('cancelHint').hidden=!picking&&!proposal
  compare(!!proposal&&compareApplied)
}
function cancelHint(message=''){
  hints=[]
  proposal=null
  $('loupe').hidden=true
  $('suggestion').removeAttribute('points')
  corners.forEach((p,i)=>position(handles[i],p))
  showHint(message)
}
function drawProposal(){
  compareApplied=false
  proposal.forEach((p,i)=>position(handles[i],p))
  $('suggestion').setAttribute('points',proposal.join(' '))
  try{homography(proposal)}catch{return showHint('invalidHint')}
  showHint('checkHint')
}
function propose(a,b,fromHandles=false){
  if(b[0]<=a[0]||b[1]<=a[1])return cancelHint('noHint')
  const photo=$('photo'),mini=document.createElement('canvas')
  const scale=Math.min(1,480/Math.max(photo.width,photo.height))
  mini.width=Math.max(1,Math.round(photo.width*scale))
  mini.height=Math.max(1,Math.round(photo.height*scale))
  try{
    const ctx=mini.getContext('2d')
    ctx.drawImage(photo,0,0,mini.width,mini.height)
    proposal=guidedCorners(ctx.getImageData(0,0,mini.width,mini.height),a,b)
  }catch{proposal=null}
  if(proposal)return drawProposal()
  if(fromHandles)return cancelHint('noHint')
  // Keep the two taps, without inferring the remaining corners.
  hints[2]=b
  showHint('placeTwo')
}
$('assist').onclick=()=>showHint('firstHint')
$('fromHandles').onclick=()=>{
  propose(corners[0],corners[2],true)
  if(proposal)handles[0].focus({preventScroll:true})
}
$('photo').onclick=e=>{
  const p=coords(e,$('photo'))
  if(hintState==='firstHint'){
    hints[0]=p
    showHint('lastHint')
  }else if(hintState==='lastHint'){
    propose(hints[0],p)
  }else if(hintState==='placeTwo'){
    hints[1]=p
    showHint('placeFour')
  }else if(hintState==='placeFour'){
    proposal=[...hints,p]
    drawProposal()
  }
}
$('cancelHint').onclick=()=>cancelHint()
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&hintState)cancelHint()})
$('acceptHint').onclick=()=>{
  if(!proposal||hintState!=='checkHint')return
  corners=proposal
  cancelHint(zones.length?'checkAreas':'')
  updateCorners()
}
$('reset').onclick=()=>{cancelHint();corners=fullFrame();updateCorners()}
$('choose').onclick=$('empty').onclick=()=>$('file').click()
$('file').onchange=e=>{
  load(e.target.files[0])
  e.target.value=''
}
window.addEventListener('dragover',e=>e.preventDefault())
window.addEventListener('drop',e=>e.preventDefault())
$('drop').ondragover=()=>$('drop').classList.add('over')
$('drop').ondragleave=()=>$('drop').classList.remove('over')
$('drop').ondrop=e=>{
  $('drop').classList.remove('over')
  load(e.dataTransfer.files[0])
}
let synthetic=false,identity=null,photoRatio=false
const sample=demoImage()
$('before').getContext('2d').drawImage(sample,0,0,600,239)
const samplePixels=sample.getContext('2d').getImageData(0,0,sample.width,sample.height)
$('after').getContext('2d').putImageData(new ImageData(rectify(samplePixels,demoCorners(),600,111),600,111),0,0)
$('demo').onclick=()=>load(sample,true)
async function load(file,demo=false){
  if(!file)return
  cancelHint()
  const serial=++generation
  let bitmap
  try{
    if(!demo&&!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error()
    bitmap=await createImageBitmap(file,{imageOrientation:'from-image'})
    if(serial!==generation)return
    const {width:w,height:h}=bitmap
    if(w*h>24000000||Math.max(w,h)>16384)throw Error()
    const canvas=document.createElement('canvas')
    canvas.width=w;canvas.height=h
    const ctx=canvas.getContext('2d')
    ctx.drawImage(bitmap,0,0)
    const pixels=ctx.getImageData(0,0,w,h)
    canvas.width=0
    const photo=$('photo'),scale=Math.min(1,1800/Math.max(w,h))
    photo.width=Math.max(1,Math.round(w*scale))
    photo.height=Math.max(1,Math.round(h*scale))
    photo.getContext('2d').drawImage(bitmap,0,0,photo.width,photo.height)
    const replacing=!!source
    cancelHint()
    source=pixels
    document.querySelector('.studio').classList.add('editing')
    $('size').textContent=w+' × '+h+' px'
    // A crop has no known physical aspect unless both measures were supplied.
    photoRatio=!demo&&!panel.widthMm&&!panel.corners
    $('width').value=demo?482.6:panel.widthMm??(panel.corners?'':w)
    $('height').value=demo?88.9:panel.heightMm??(panel.corners?'':h)
    if(demo!==synthetic){
      const ids=['productId','revision','view']
      if(demo)identity=ids.map(id=>$(id).value)
      const values=demo?['synthetic-demo-2u','','front']:identity
      ids.forEach((id,index)=>{
        $(id).value=values[index]
        $(id).disabled=demo
      })
    }
    synthetic=demo
    $('demo').hidden=true
    $('example').hidden=!demo
    if(replacing){
      for(const id of ['sourceUrl','author','license','notes'])$(id).value=''
      $('status').value='unknown'
    }
    $('fileError').textContent=''
    $('message').textContent=''
    $('reset').disabled=false
    $('empty').hidden=true
    $('frame').hidden=false
    corners=demo?demoCorners():panel.corners?panelPoints(panel.corners):fullFrame()
    $('markers').open=false
    zones=[]
    listZones()
    updateCorners()
  }catch{
    if(serial===generation)$('fileError').textContent=t('failed')
  }finally{bitmap?.close()}
}
const ratio=()=>[$('width').valueAsNumber,$('height').valueAsNumber]
const longSide=()=>Number($('resolution').value)
for(const button of document.querySelectorAll('.rack button')){
  button.onclick=()=>{
    photoRatio=false
    $('width').value=482.6
    $('height').value=(44.45*parseInt(button.textContent,10)).toFixed(2)
    schedule()
  }
}
for(const id of ['width','height','resolution'])$(id).oninput=()=>{
  if(id!=='resolution')photoRatio=false
  schedule()
}
function draw(canvas,width,height,points){
  const data=rectify(source,points,width,height)
  canvas.width=width;canvas.height=height
  canvas.getContext('2d').putImageData(new ImageData(data,width,height),0,0)
}
function render(){
  const {points,draft,pending}=preview()
  $('output').classList.toggle('marking',!pending&&$('markers').open)
  $('output').classList.toggle('withZones',!draft&&$('markers').open)
  const title=t(proposal?(draft?'proposed':'appliedResult'):'result')
  $('resultTitle').textContent=proposal?t('wait'):title
  $('preview').setAttribute('aria-label',title)
  $('ratioNote').textContent=t(photoRatio?'photoRatio':'ratio')
  const aspect=source.width/source.height
  $('frame').style.width=Math.min($('drop').clientWidth-48,Math.min(560,innerHeight*.55)*aspect)+'px'
  try{
    if(!$('width').validity.valid||!$('height').validity.valid)throw RangeError()
    const [w,h]=dimensions(...ratio(),longSide())
    const width=Math.max(1,Math.min($('output').parentElement.clientWidth-28,320*w/h))
    $('output').style.width=width+'px'
    const scale=Math.min(1,width*1.6/w)
    draw($('preview'),Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale)),points)
    $('pixels').textContent=w+' × '+h+' px'
    $('placeholder').hidden=true
    $('output').hidden=false
    $('error').textContent=''
    downloads.forEach(b=>b.disabled=pending)
  }catch{
    $('error').textContent=t('invalid')
    $('pixels').textContent=''
    $('output').hidden=true
    $('placeholder').hidden=false
    downloads.forEach(b=>b.disabled=true)
  }
}
window.addEventListener('resize',schedule)
function area({x,y,width,height},label){
  const box=document.createElement('span')
  box.className='area'
  box.textContent=label
  Object.assign(box.style,{left:x*100+'%',top:y*100+'%',width:width*100+'%',height:height*100+'%'})
  $('output').append(box)
  return box
}
function listZones(){
  $('zoneCount').textContent=zones.length?'('+zones.length+')':''
  $('zoneList').replaceChildren()
  $('output').querySelectorAll('.area').forEach(el=>el.remove())
  zones.forEach((zone,i)=>{
    area(zone,i+1)
    const row=document.createElement('div')
    row.textContent=i+1
    for(const [field,key] of [['label','zone'],['portId','port']]){
      const input=document.createElement('input')
      input.placeholder=t(key)
      input.setAttribute('aria-label',t(key)+' '+(i+1))
      input.value=zone[field]||''
      input.oninput=()=>{zone[field]=input.value.trim()||undefined}
      row.append(input)
    }
    const remove=document.createElement('button')
    remove.className='chip'
    remove.textContent='×'
    remove.setAttribute('aria-label',t('remove')+' '+(i+1))
    remove.onclick=()=>{zones.splice(i,1);listZones()}
    row.append(remove)
    $('zoneList').append(row)
  })
}
let start,temp
const output=$('output')
$('markers').ontoggle=schedule
const canMark=()=>$('markers').open&&!preview().pending
output.onpointerdown=e=>{
  if(!canMark()||!e.isPrimary||e.button!==0)return
  output.setPointerCapture(e.pointerId)
  start=coords(e,output)
}
function rectangle(e){
  const [a,b]=start,[c,d]=coords(e,output)
  return {x:Math.min(a,c),y:Math.min(b,d),width:Math.abs(c-a),height:Math.abs(d-b)}
}
output.onpointermove=e=>{
  if(!canMark()||!start||!output.hasPointerCapture(e.pointerId))return
  temp?.remove()
  temp=area(rectangle(e),zones.length+1)
}
output.onpointerup=e=>{
  if(!canMark()||!start||!output.hasPointerCapture(e.pointerId))return
  const zone=rectangle(e)
  if(zone.width*output.clientWidth>=3&&zone.height*output.clientHeight>=3)zones.push(zone)
  listZones()
}
output.onlostpointercapture=()=>{start=null;temp?.remove()}
function download(blob,name){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob)
  a.download=name
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
// Separate forms keep optional metadata validation out of the PNG path.
$('format').onsubmit=async e=>{
  e.preventDefault()
  if(!source||preview().pending)return
  $('message').textContent=''
  try{
    const [width,height]=dimensions(...ratio(),longSide())
    const file=pngName($('productId').value.trim(),$('revision').value.trim(),$('view').value)
    const canvas=document.createElement('canvas')
    draw(canvas,width,height,corners)
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
    if(!blob)throw Error()
    download(blob,file)
  }catch{$('message').textContent=t('saveError')}
}
$('metadata').onsubmit=e=>{
  e.preventDefault()
  if(!source||preview().pending||!$('format').reportValidity())return
  $('message').textContent=''
  try{
    const fields=Object.fromEntries([...$('metadata').querySelectorAll('input,select')].map(el=>[el.id,el.value.trim()]))
    if(!fields.productId){
      $('message').textContent=t('needProduct')
      $('productId').focus()
      return
    }
    const record=sidecar({...fields,source,corners,ratio:ratio(),longSide:longSide(),zones})
    if(synthetic)record.synthetic=true
    download(new Blob([JSON.stringify(record,null,2)],{type:'application/json'}),record.output.file.replace(/\.png$/,'.json'))
  }catch{$('message').textContent=t('saveError')}
}
translate()
document.querySelector('.layout').hidden=false
