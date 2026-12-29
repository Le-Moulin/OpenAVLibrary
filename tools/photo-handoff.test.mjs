// SPDX-License-Identifier: Apache-2.0
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {preparePanel,readPanel,panelPoints} from '../site/photo-handoff.mjs'

const db={hardware:[{id:'body-1',widthMm:320,heightMm:110}],accessories:[{id:'frame-1'}]}
const base={id:'body-1',view:'rear'}
const corners='0.1,0.2,0.9,0.21,0.88,0.75,0.11,0.72'

test('public exact ID only, no catalogue dimensions or rights inferred',()=>{
  const result=preparePanel(db,base)
  assert.deepEqual(result,{...base,studioUrl:'https://openavlibrary.org/media.html?id=body-1&view=rear',publicationApproved:false})
  for(const id of ['body','BODY-1','body-1 ','synthetic-demo-2u','file:///photo.jpg',false])assert.throws(()=>preparePanel(db,{...base,id}))
  for(const field of [{view:'side'},{view:null},{url:'https://example.org/'},{file:'photo.jpg'},{publicationApproved:true}])assert.throws(()=>preparePanel(db,{...base,...field}))
})
test('accessory, pair and optional corners round trip and edits never mutate the original proposal',()=>{
  for(const view of ['front','rear','other'])for(const pair of [{},{widthMm:482.6,heightMm:88.9}])for(const crop of [{},{corners}]){
    const args=Object.freeze({id:'frame-1',view,...pair,...crop})
    const link=new URL(preparePanel(db,args).studioUrl)
    assert.deepEqual(readPanel(link.search+'&lang=fr'),args)
  }
  const edited=panelPoints(corners)
  edited[0][0]=.5
  assert.deepEqual(panelPoints(corners)[0],[.1,.2])
})
test('geometry and number checks run on both sides',()=>{
  for(const value of ['0,0,1,1,1,0,0,1','0,0,1,0,1,0,0,1','0,0,0,1,1,1,1,0','0,0,1,0,1,1,0,1.1','0,0,1,0,1,1,0,','0,0,1,0,1,1,0,1,0','', '0x0,0,1,0,1,1,0,1']){
    assert.throws(()=>preparePanel(db,{...base,corners:value}))
    assert.throws(()=>readPanel(new URLSearchParams({...base,corners:value})))
  }
  for(const pair of [{widthMm:4},{heightMm:5},{widthMm:0,heightMm:2},{widthMm:1e6,heightMm:.001},{widthMm:1e7,heightMm:3000},{widthMm:NaN,heightMm:5}]){
    assert.throws(()=>preparePanel(db,{...base,...pair}))
    assert.throws(()=>readPanel(new URLSearchParams({...base,...pair})))
  }
  assert.throws(()=>preparePanel(db,{...base,widthMm:'2',heightMm:3}))
})
test('legacy studio links and invalid queries',()=>{
  assert.deepEqual(readPanel('?lang=en'),{})
  assert.deepEqual(readPanel('?from=rack&id=body-1'),{id:'body-1'})
  for(const query of ['view=front','id=','id=body-1&view=front&view=other','id=a&id=b','id=x&corners='+corners,'id=x&view=front&author=me','id=x&view=other&widthMm=1e2&heightMm=2','id=%3Cimg%3E'])assert.throws(()=>readPanel(query))
})
