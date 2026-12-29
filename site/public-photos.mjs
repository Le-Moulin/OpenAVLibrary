// SPDX-License-Identifier: Apache-2.0
// Public photo evidence is independent from the CC0 equipment snapshot.
// Each rendition must be reviewed for display and tied to an exact model.
const cc='https://creativecommons.org/licenses/by-sa/4.0/'
function commons(path,author) {
 const file=path.split('/').at(-1)
 const thumb='/wikipedia/commons/thumb/'+path+'/330px-'+file
 return {
   source:'https://commons.wikimedia.org/wiki/File:'+file,
   publisher:'Wikimedia Commons',author,license:'CC BY-SA 4.0',terms:cc,
   urls:['https://thumb.wikimedia.org'+thumb,'https://upload.wikimedia.org'+thumb]
 }
}
export const publicPhotos={
 'epson-eb-u04':[commons('2/27/Epson_EB-U04-5357.jpg','Raimond Spekking'),commons('1/18/Epson_EB-U04-5358.jpg','Raimond Spekking')],
 'epson-ex3280':[commons('a/ab/Epson_EX3280_Projector.jpg','TaurusEmerald')]
}
export function photoMarkup(item,lang,all=false) {
 const photos=publicPhotos[item?.id]
 if(!Array.isArray(photos))return ''
 const label={fr:'Source',en:'Source',es:'Fuente',de:'Quelle'}[lang]||'Source'
 return photos.slice(0,all?photos.length:1).map((photo,i)=>
   '<span class="public-photo" data-photo-id="'+item.id+'" data-view="'+i+'">'+
   '<img alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" crossorigin="anonymous">'+
   '<span class="credit">'+'© '+photo.author+' / <a href="'+photo.terms+'" target="_blank" rel="noopener noreferrer">'+photo.license+'</a> · '+
   '<a href="'+photo.source+'" target="_blank" rel="noopener noreferrer">'+(all?'via '+photo.publisher:label)+'</a></span></span>'
 ).join('')
}
export function loadPublicPhotos(parent){
 for(const box of parent.querySelectorAll('.public-photo:not([data-bound])')){
  box.dataset.bound='1'
  const img=box.querySelector('img')
  const photo=publicPhotos[box.dataset.photoId][Number(box.dataset.view)]
  let i=0
  img.alt=box.dataset.photoId.replaceAll('-',' ')+' · © '+photo.author+' / '+photo.license+' ('+photo.publisher+')'
  img.title='© '+photo.author+' / '+photo.license+' ('+photo.publisher+')'
  img.onerror=()=>{
    if(++i<photo.urls.length)img.src=photo.urls[i]
    else{img.onerror=null;box.hidden=true}
  }
  img.src=photo.urls[i]
 }
}
