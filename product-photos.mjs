// Local photographs stay in the user's browser. Public images use separately reviewed hosts.
import {photoMarkup,loadPublicPhotos,publicPhotos,registerOfficial,externalPhotosEnabled} from './public-photos.mjs'
import {photoPages} from './manufacturer-photos.mjs'
import {localString} from './locale.mjs'
import {t} from './i18n.js'

export const hasPreview=(item,keys)=>keys.has(item.id)||Object.hasOwn(publicPhotos,item.id)
export const gallery=item=>item?.photoPage||photoPages[item?.id]||null
let database
function db(){
  if(!database)database=new Promise((resolve,reject)=>{
    const req=indexedDB.open('oavl-private-photos',1)
    req.onupgradeneeded=()=>req.result.createObjectStore('pictures')
    req.onblocked=()=>reject(new Error("Local storage unavailable"))
    req.onerror=()=>reject(req.error)
    req.onsuccess=()=>resolve(req.result)
  })
  return database
}
async function command(method,...args){
 const base=await db()
 return new Promise((resolve,reject)=>{
  const tx=base.transaction('pictures',method==='getAllKeys'||method==='get'?'readonly':'readwrite')
  const req=tx.objectStore('pictures')[method](...args)
  tx.oncomplete=()=>resolve(req.result)
  tx.onabort=()=>reject(tx.error)
 })
}
export async function savedPhotos(){
 await registerOfficial()
 try{return new Set(await command('getAllKeys'))}catch{return new Set()}
}
export async function showPhotos(parent=document){
 loadPublicPhotos(parent)
 for(const photo of parent.querySelectorAll('img[data-local-photo]')){
  if(photo.dataset.bound)continue
  photo.dataset.bound='1'
  try{
    const blob=await command('get',photo.dataset.localPhoto)
    if(!blob||!photo.isConnected)continue
    const src=URL.createObjectURL(blob)
    photo.onload=photo.onerror=()=>URL.revokeObjectURL(src)
    photo.src=src
  }catch{photo.hidden=true}
 }
}
export function localPhoto(item,hasPhoto,lang='en'){
 if(!hasPhoto)return photoMarkup(item,lang)
 return hasPhoto&&/^[a-z0-9-]+$/.test(item.id)?'<img data-local-photo="'+item.id+'" class="local-product" alt="">':''
}
export function photoTools(container,item,lang,keys){
 const tr=(...v)=>localString(v,lang)
 const picker=document.createElement('input')
 picker.type='file';picker.accept='image/jpeg,image/png,image/webp';picker.hidden=true
 const message=document.createElement('p');message.setAttribute('role','status')
 const change=document.createElement('button'),remove=document.createElement('button')
 const info=document.createElement('small')
 info.textContent=tr('Photo privée, enregistrée dans ce navigateur uniquement.','Private photo, stored only in this browser.','Foto privada, guardada solo en este navegador.','Privates Foto, nur in diesem Browser gespeichert.')
 change.className=remove.className='quiet-link'
 remove.textContent=tr('Retirer','Remove','Quitar','Entfernen')
 const box=document.createElement('div')
 box.className='photo-preview'
 const refresh=()=>{
   const has=keys.has(item.id)
   box.replaceChildren()
   remove.hidden=!has
   box.hidden=!has&&(!externalPhotosEnabled()||!Object.hasOwn(publicPhotos,item.id))
   if(!has&&!box.hidden){
     box.innerHTML=photoMarkup(item,lang,true)
     loadPublicPhotos(box)
   }
   if(has){
     const img=document.createElement('img')
     img.alt=item.brand+' '+item.model
     img.dataset.localPhoto=item.id
     box.append(img);showPhotos(box)
   }
   change.textContent=has?tr('Remplacer','Replace','Cambiar','Ersetzen'):tr('Ajouter ma photo','Add my photo','Añadir mi foto','Eigenes Foto hinzufügen')
 }
 const actions=document.createElement('div')
 actions.className='photo-buttons'
 if(gallery(item)&&!publicPhotos[item.id]?.[0].official){
  const a=document.createElement('a')
  a.href=gallery(item);a.target='_blank';a.rel='noopener noreferrer'
  a.textContent=t('projectorPhotos',lang)+' ↗';a.className='quiet-link'
  actions.append(a)
 }
 actions.append(change,remove)
 container.append(box,actions,info,picker,message)
 const fail=()=>{message.textContent=tr('Photo non enregistrée. Vérifiez le format et le stockage disponible.','Could not save. Check the image format and free space.','No se pudo guardar. Comprueba el formato y el espacio disponible.','Speichern fehlgeschlagen. Format und Speicherplatz prüfen.')}
 change.onclick=()=>picker.click()
 picker.onchange=async()=>{
  const file=picker.files[0];picker.value=''
  if(!file)return
  let bitmap
  change.disabled=remove.disabled=true
  try{
   if(file.size>20000000||!['image/jpeg','image/webp','image/png'].includes(file.type))throw Error()
   bitmap=await createImageBitmap(file,{imageOrientation:'from-image'})
   if(bitmap.width*bitmap.height>24000000)throw Error()
   const scale=Math.min(1,1024/Math.max(bitmap.width,bitmap.height))
   const canvas=document.createElement('canvas')
   canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale))
   const ctx=canvas.getContext('2d')
   ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height)
   ctx.drawImage(bitmap,0,0,canvas.width,canvas.height)
   const image=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.9))
   if(!image)throw Error()
   await command('put',image,item.id)
   keys.add(item.id);message.textContent='';refresh()
  }catch{fail()}finally{bitmap?.close();change.disabled=remove.disabled=false}
 }
 remove.onclick=async()=>{
   try{await command('delete',item.id);keys.delete(item.id);message.textContent='';refresh()}catch{fail()}
 }
 refresh()
}
