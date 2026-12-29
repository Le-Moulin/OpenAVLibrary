import {test} from 'node:test'
import assert from 'node:assert/strict'
import {publicPhotos,photoMarkup,loadPublicPhotos} from '../site/public-photos.mjs'
import {localPhoto} from '../site/product-photos.mjs'
import hardware from '../site/data/hardware.json' with {type:'json'}
test('only exact projector IDs get credited previews, and local takes priority',()=>{
 for(const [id,records] of Object.entries(publicPhotos)){
   assert.equal(hardware.find(item=>item.id===id)?.kind,'projector')
   for(const r of records){
     const markup=photoMarkup({id},'fr',true)
     for(const text of [r.author,r.source,r.terms,'anonymous','no-referrer'])assert.ok(markup.includes(text))
     assert.equal(new Set(r.urls.map(url=>new URL(url).hostname)).size,2)
     assert.ok(r.urls.every(s=>s.startsWith('https://')))
   }
   assert.equal(photoMarkup({id:id+'-variant'},'fr'), '')
   assert.doesNotMatch(localPhoto({id},true,'fr'),/wikimedia/)
 }
})
test('local failure tries both Wikimedia hosts, then hides only the preview',()=>{
 const id='epson-eb-u04',img={},box={dataset:{photoId:id,view:'0'},querySelector:()=>img}
 const parent={querySelectorAll:()=>[box]}
 loadPublicPhotos(parent)
 const urls=publicPhotos[id][0].urls
 assert.equal(img.src,publicPhotos[id][0].local)
 img.onerror()
 assert.equal(img.src,urls[0])
 img.onerror()
 assert.equal(img.src,urls[1])
 img.onerror()
 assert.equal(box.hidden,true)
 assert.equal(img.onerror,null)
})
