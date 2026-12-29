import {test} from 'node:test'
import assert from 'node:assert/strict'
import {sourceType,matchesTech,matchesProjector} from '../site/projector-filters.mjs'
import {photoPages} from '../site/manufacturer-photos.mjs'
import hardware from '../site/data/hardware.json' with {type:'json'}
import inventory from '../site/data/projector-inventory.json' with {type:'json'}
const rows=new Map([...hardware,...inventory].map(r=>[r.id,r]))
const example=rows.get('panasonic-pt-rq25k')
test('lamp, solid state and DLP variants are independent',()=>{
 assert.equal(sourceType({lightSource:'Laser + LED'}),'hybrid')
 assert.equal(sourceType({lightSource:'RGB'}),'other')
 assert.equal(sourceType({lightSource:'2 × UHP'}),'lamp')
 assert.equal(sourceType({lightSource:'RGB LED'}),'led')
 assert.ok(matchesTech(example,'laser','dlpAny'))
 assert.ok(!matchesTech(example,'laser','1-chip DLP'))
 assert.ok(!matchesTech({...example,displayTechnology:'DLP'},'laser','3-chip DLP'))
 assert.ok(!matchesTech({kind:'lens'},'unknown','unknown'))
})
test('resolution and aspect refer to the same output, missing weight is not zero',()=>{
 const x={...example,resolution:[1920,1080],resolutionModes:[[1920,1200]],weight:undefined}
 assert.equal(matchesProjector(x,{format:'16:10',pixels:'1920x1080'},rows),false)
 assert.equal(matchesProjector(x,{format:'16:10',pixels:'1920x1200'},rows),true)
 assert.equal(matchesProjector(x,{maxWeight:'50'},rows),false)
 assert.equal(matchesProjector(example,{minLumens:'20000',maxLumens:'20000'},rows),true)
})
test('throw filter respects each lens interval and specific overrides',()=>{
 const x={...example,lenses:['a','b'],lensProfiles:{a:{throwRange:[1,1.3]}}}
 const lenses=new Map([['a',{throwRange:[1,2]}],['b',{throwRange:[2,3]}]])
 assert.ok(matchesProjector(x,{throwAt:'1,3'},lenses))
 assert.ok(!matchesProjector(x,{throwAt:'1.6'},lenses))
 assert.ok(matchesProjector(x,{throwAt:'2'},lenses))
 assert.ok(!matchesProjector({inventoryOnly:true},{lens:'integrated'},rows))
})
test('manufacturer links are scoped to catalogued projectors',()=>{
 for(const [id,url] of Object.entries(photoPages)){
  assert.ok(rows.has(id),id)
  assert.equal(rows.get(id).kind??'projector','projector')
  assert.equal(new URL(url).protocol,'https:')
 }
})
test('the expanded catalogue exposes every known imager family in all languages',async()=>{
 const {techOptions}=await import('../site/projector-filters.mjs')
 for(const lang of ['fr','en','de','es']){
  const {matrixType,sourceType}=techOptions(lang)
  for(const p of hardware.filter(x=>x.kind==='projector')){
   assert.ok(matrixType.some(([value])=>matchesTech(p,'',value)),p.id)
   assert.ok(sourceType.some(([value])=>matchesTech(p,value,'')),p.id)
  }
 }
 const match=(displayTechnology,filter)=>matchesTech({kind:'projector',displayTechnology},'',filter)
 assert.ok(match('3DLP','3-chip DLP'))
 assert.ok(!match('6DLP','3-chip DLP'))
 assert.ok(match('D-ILA','D-ILA'))
 assert.equal(sourceType({lightSource:'Xenon'}),'lamp')
})
test('a bundled lens does not make a chassis incompatible with optional optics',()=>{
 for(const id of ['panasonic-pt-dz870','panasonic-pt-rz670','panasonic-pt-rz770']){
  const p=rows.get(id)
  assert.ok(p.lenses.length>1)
  assert.ok(matchesProjector(p,{lens:'supplied'},rows))
  assert.ok(matchesProjector(p,{lens:'changeable'},rows))
  assert.ok(!matchesProjector(p,{lens:'integrated'},rows))
 }
 assert.ok(!matchesProjector(example,{lens:'supplied'},rows))
})
