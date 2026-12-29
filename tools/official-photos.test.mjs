import {test} from 'node:test'
import assert from 'node:assert/strict'
import {officialEntries} from '../site/official-registry.mjs'
import registry from '../site/official-photos.json' with {type:'json'}
import hardware from '../site/data/hardware.json' with {type:'json'}
import partial from '../site/data/projector-inventory.json' with {type:'json'}
import accessories from '../site/data/accessories.json' with {type:'json'}
import {withdraw} from './withdraw-photo.mjs'
test('official references match product IDs and publisher origins',()=>{
 const ids=new Set([...hardware,...partial,...accessories].map(r=>r.id))
 const approved=officialEntries(registry)
 assert.deepEqual(Object.keys(approved),Object.keys(registry.records))
 for(const [id,r] of Object.entries(registry.records)){
  assert.ok(ids.has(id),id)
  assert.ok(r.urls.length>0&&r.urls.length<=2)
  assert.deepEqual(approved[id][0].urls,r.urls)
  for(const url of r.urls)assert.ok(!/missing_product|energy-guide|award|tracking|token=/i.test(url))
 }
})
const sample=()=>({excluded:{ids:[],hosts:[],urls:[]},records:Object.fromEntries(['epson-a','epson-b'].map(id=>[id,{source:'https://www.epson.fr/product',urls:['https://i8.amplience.net/example','https://i8.amplience.net/'+id]}]))})
test('withdrawal removes all sizes and prevents a shared photo returning through another profile',()=>{
 const r=sample(),prior=structuredClone(r.records)
 assert.equal(withdraw(r,'image',prior['epson-b'].urls[1]).length,2)
 r.records=prior
 assert.deepEqual(Object.keys(officialEntries(r)),[])
 const one=sample()
 withdraw(one,'record','epson-b')
 assert.deepEqual(Object.keys(officialEntries(one)),['epson-a'])
 const all=sample()
 withdraw(all,'host','www.epson.fr')
 assert.equal(Object.keys(all.records).length,0)
})
test('reject foreign hosts, credentials and malformed entries',()=>{
 const r=sample()
 r.records['epson-a'].urls=['https://i8.amplience.net.example.org/image']
 r.records['epson-b'].source='https://a@www.epson.fr/test'
 assert.deepEqual(Object.keys(officialEntries(r)),[])
})
test('a manually excluded primary cannot resolve through a backup',()=>{
 const r=sample()
 r.excluded.urls.push(r.records['epson-a'].urls[0])
 assert.deepEqual(Object.keys(officialEntries(r)),[])
})
