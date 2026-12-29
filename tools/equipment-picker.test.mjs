import test from 'node:test'
import assert from 'node:assert/strict'
import {indexEquipment,searchEquipment,matchingBody} from '../site/equipment-picker.mjs'

const lens={kind:'lens',brand:'Example',model:'Zoom',id:'zoom',throwRange:[1,3]}
const body={kind:'projector',brand:'Exämple',model:'V-100',id:'vp',lumens:8000,
  identifiers:[{value:'PT-950'}],resolution:[1920,1200],resolutionModes:[[3840,2160]],
  lenses:['zoom'],lensProfiles:{zoom:{throwRange:[1,1.5]}}}
const other={...body,id:'vp-2',lensProfiles:{zoom:{throwRange:[2,3]}}}
const lensBodies=new Map([['zoom',[body,other]]])

test('search combines normalized identifiers, supported output modes, brand and inclusive flux filters',()=>{
  const index=indexEquipment([body],{})
  assert.equal(searchEquipment(index,{query:'PT950 example v100 UHD',brand:body.brand,
    minimum:'8000',maximum:'8000',resolution:'3840x2160'}).length,1)
  for(const filter of [{resolution:'1920x1080'},{minimum:'8001'},{maximum:'7999'},{brand:'Other'}])
    assert.equal(searchEquipment(index,filter).length,0)
})

test('ratio filtering preserves compatible pairs, boundaries and gaps in either direction',()=>{
  const index=indexEquipment([lens],{lensBodies})
  assert.equal(searchEquipment(index,{ratio:'1,5'}).length,1)
  assert.equal(searchEquipment(index,{ratio:'1.6'}).length,0)
  assert.equal(matchingBody(index[0],'2',body.id),other.id)
  assert.equal(matchingBody(index[0],'1,4',other.id),body.id)
  assert.equal(searchEquipment(indexEquipment([lens],{partner:body}),{ratio:'2'}).length,0)
  assert.deepEqual(indexEquipment([body],{partner:lens})[0].ranges,[[1,1.5]])
})

test('15,000 searchable models include unsourced, current and discontinued by default',()=>{
  const items=Array.from({length:15000},(_,i)=>({...body,model:'Alpha-'+i,id:'a-'+i,
    lifecycle:{status:i%2?'discontinued':'current',source:i?'https://example.org':undefined}}))
  const index=indexEquipment(items,{})
  assert.equal(searchEquipment(index,{}).length,15000)
  assert.equal(searchEquipment(index,{lifecycle:'unknown'}).length,1)
  assert.equal(searchEquipment(index,{lifecycle:'current'}).length,7499)
  assert.equal(searchEquipment(index,{query:'example alpha14999',lifecycle:'discontinued'})[0].item.id,'a-14999')
})
