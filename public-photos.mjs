// SPDX-License-Identifier: Apache-2.0
import {officialEntries} from './official-registry.mjs'
import {localString} from './locale.mjs'
// Public photo evidence is independent from the CC0 equipment snapshot.
// Each rendition must be reviewed for display and tied to an exact model.
const cc='https://creativecommons.org/licenses/by-sa/4.0/'
function commons(path,author,view) {
 const file=path.split('/').at(-1)
 const thumb='/wikipedia/commons/thumb/'+path+'/330px-'+file
 return {
   source:'https://commons.wikimedia.org/wiki/File:'+file,
   local:'./commons/'+file,view,publisher:'Wikimedia Commons',author,license:'CC BY-SA 4.0',terms:cc,
   urls:['https://thumb.wikimedia.org'+thumb,'https://upload.wikimedia.org'+thumb]
 }
}
export const publicPhotos={
 'epson-eb-u04':[commons('2/27/Epson_EB-U04-5357.jpg','Raimond Spekking',['Avant', 'Front', 'Frontal', 'Vorne']),commons('1/18/Epson_EB-U04-5358.jpg','Raimond Spekking',['Trois quarts', 'Perspective', 'Perspectiva', 'Perspektive']),commons('e/ed/Epson_EB-U04-5362.jpg','Raimond Spekking',['Arrière', 'Rear', 'Trasera', 'Hinten']),commons('f/ff/Epson_EB-U04-5363.jpg','Raimond Spekking',['Dessus', 'Top', 'Superior', 'Oben'])],
 'epson-ex3280':[commons('a/ab/Epson_EX3280_Projector.jpg','TaurusEmerald')]
}
const preference='oavl-external-photos'
export function externalPhotosEnabled(){
 try{return localStorage.getItem(preference)!=='off'}catch{return true}
}
export function photoToggle(el,lang,refresh){
 const label=localString(['Photos externes','External photos','Fotos externas','Externe Fotos'],lang)
 el.textContent=label
 el.setAttribute('aria-pressed',String(externalPhotosEnabled()))
 el.onclick=()=>{
  try{
   localStorage.setItem(preference,externalPhotosEnabled()?'off':'on')
   el.setAttribute('aria-pressed',String(externalPhotosEnabled()))
   refresh()
  }catch{el.disabled=true}
 }
}
let registry
export async function registerOfficial(){
 if(!registry)registry=(async()=>{
   try{
    const response=await fetch('./official-photos.json',{cache:'no-cache',signal:globalThis.AbortSignal?.timeout?.(4500)})
    if(!response.ok)return
    const entries=officialEntries(await response.json())
    for(const [id,photos] of Object.entries(entries))if(!Object.hasOwn(publicPhotos,id))publicPhotos[id]=photos
   }catch{/* External media failures must not block catalogue access. */}
 })()
 return registry
}
function manufacturerPhoto(item,photo,lang,all){
 const series=localString(['Série','Series','Serie','Serie'],lang)
 const credit=(photo.series?series+' · ':'')+photo.publisher
 const request=localString(['Signaler la photo','Report photo','Informar sobre la foto','Foto melden'],lang)
 const href='https://github.com/Le-Moulin/OpenAVLibrary/issues/new?template=photo.yml&amp;title='+encodeURIComponent('[Photo] '+item.id)
 const cors=['Epson','BenQ'].includes(photo.publisher)?' crossorigin="anonymous"':''
 return '<span class="public-photo official"'+(photo.series?' data-series="'+series+'"':'')+' data-photo-id="'+item.id+'" data-view="0">'+
  '<img loading="lazy" decoding="async" referrerpolicy="no-referrer"'+cors+' alt="">'+
  '<span class="credit"><a href="'+photo.source.replaceAll('&','&amp;')+'" target="_blank" rel="noopener noreferrer">'+credit+'</a>'+
  (all?' · <a href="'+href+'" target="_blank" rel="noopener noreferrer">'+request+'</a>':'')+'</span></span>'
}
export function photoMarkup(item,lang,all=false) {
 const photos=publicPhotos[item?.id]
 if(!Array.isArray(photos)||(!photos[0]?.local&&!externalPhotosEnabled()))return ''
 if(photos[0]?.official)return manufacturerPhoto(item,photos[0],lang,all)
 const first=photos[0]
 if(all&&photos.length>1&&photos.every(p=>p.view&&p.author===first.author&&p.terms===first.terms&&p.publisher===first.publisher)){
   const views=photos.map((photo,i)=>
     '<a class="public-photo view-photo" href="'+photo.source+'" target="_blank" rel="noopener noreferrer" data-photo-id="'+item.id+'" data-view="'+i+'">'+
     '<img alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" crossorigin="anonymous">'+
     '<span>'+localString(photo.view,lang)+' ↗</span></a>').join('')
   return views+'<span class="credit shared-credit">© '+first.author+' / <a href="'+first.terms+'" target="_blank" rel="noopener noreferrer">'+first.license+'</a> (via '+first.publisher+')</span>'
 }
 return photos.slice(0,all?photos.length:1).map((photo,i)=>
   '<span class="public-photo" data-photo-id="'+item.id+'" data-view="'+i+'">'+
   '<img alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" crossorigin="anonymous">'+
   '<span class="credit">'+'© '+photo.author+' / <a href="'+photo.terms+'" target="_blank" rel="noopener noreferrer">'+photo.license+'</a> · '+
   '<a href="'+photo.source+'" target="_blank" rel="noopener noreferrer">'+'(via '+photo.publisher+')</a></span></span>'
 ).join('')
}
export function loadPublicPhotos(parent){
 for(const box of parent.querySelectorAll('.public-photo:not([data-bound])')){
  box.dataset.bound='1'
  const img=box.querySelector('img')
  const photo=publicPhotos[box.dataset.photoId][Number(box.dataset.view)]
  const urls=photo.local?[photo.local,...(externalPhotosEnabled()?photo.urls:[])]:photo.urls
  let i=0
  img.alt=box.dataset.photoId.replaceAll('-',' ')+' · '+(photo.official?photo.publisher:'© '+photo.author+' / '+photo.license+' ('+photo.publisher+')')
  img.title=photo.official?photo.publisher:'© '+photo.author+' / '+photo.license+' ('+photo.publisher+')'
  img.onerror=()=>{
    if(++i<urls.length)img.src=urls[i]
    else{img.onerror=null;box.hidden=true;if(photo.official&&box.querySelector('.credit')){img.hidden=true;box.hidden=false;box.classList.add('failed')}}
  }
  img.src=urls[i]
 }
}
