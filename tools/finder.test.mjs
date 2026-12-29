// SPDX-License-Identifier: Apache-2.0
import {test} from 'node:test'
import assert from 'node:assert/strict'
import hardware from '../site/data/hardware.json' with {type:'json'}
import optics from '../site/data/optics.json' with {type:'json'}
import {findSetups,compareSetups} from '../site/finder.mjs'

const catalog={hardware,optics}
const epson={projectorId:'epson-eb-pu2213b',lensId:'epson-elplu03s'}
const geometry={width:15.4,distance:7.7,x:.1}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' ≠ '+b)

test('chart and paired lumens drive reverse search, filters and calculator percentages',()=>{
  const args={...geometry,...epson,brand:'epson',efficiency:.84,minLux:64,minPixels:1920}
  const {items:[item],total,searchUrl}=findSetups(catalog,args)
  assert.equal(total,1)
  assert.equal(item.status,'fit')
  assert.equal(item.publishedFlux,11300)
  close(item.height,9.625)
  close(item.lux,11300*.84/(15.4*9.625))
  close(item.zoomPosition,.15140310988450123)
  assert.equal(new URL(searchUrl).searchParams.get('x'),'0.1')
  assert.equal(item.calculatorUrl,'https://openavlibrary.org/#calculator/epson-eb-pu2213b?lens=epson-elplu03s&width=15.4&distance=7.7&x=10&y=0&efficiency=84&orientation=landscape&lock=free')
  for(const filter of [{minLux:65},{minPixels:1921},{y:.01},{distance:7}]){
    assert.equal(findSetups(catalog,{...args,...filter,includeUnknown:true}).total,0)
  }
})
test('portrait counts horizontal pixels after rotation, preserving illuminated area',()=>{
  const args={...epson,width:9.625,distance:7.7,y:-.1,orientation:'portrait'}
  const {items:[item]}=findSetups(catalog,{...args,minPixels:1200})
  assert.deepEqual(item.resolution,[1200,1920])
  close(item.height,15.4)
  close(item.lux,76.23545285882949)
  assert.equal(findSetups(catalog,{...args,minPixels:1201}).total,0)
})
const body={kind:'projector',brand:'AV',model:'A',id:'a',lumens:5000,resolution:[1920,1080],throwRange:[1,2],shiftRange:[-.1,.1,-.4,.4]}
const lens={kind:'lens',id:'l',brand:'AV',model:'L',throwRange:[1,1.5]}
const sample={optics:{},hardware:[body,lens,{...body,id:'b',model:'B',lenses:['l']},{...body,id:'c',model:'C',shiftMode:'none',fixedShift:[0,.3]}]}
const testInput={width:4,distance:5}
test('missing combined travel or pair lumens stay unknown, never use body-only lux',()=>{
  const args={...testInput,x:.1,y:.3}
  assert.equal(findSetups(sample,args).total,0)
  const {items:[a,b],total}=findSetups(sample,{...args,includeUnknown:true})
  assert.equal(total,2)
  assert.deepEqual(a.unknowns,['shift'])
  assert.deepEqual(b.unknowns,['shift','lux'])
  assert.equal(b.referenceFlux,5000)
  assert.equal(b.lux,undefined)
  assert.equal(b.status,'unknown')
  assert.equal(findSetups(sample,{...args,includeUnknown:true,minLux:556}).total,1)
  assert.equal(findSetups(sample,{...args,includeUnknown:true,distance:9}).total,0)
})
test('page order, integrated optics, fixed shift, zero efficiency and comparison URL',()=>{
  const args={...testInput,efficiency:0,limit:1,includeUnknown:true}
  const page=findSetups(sample,args)
  const second=findSetups(sample,{...args,offset:page.nextOffset})
  assert.equal(page.total,3)
  assert.equal(page.items[0].lux,0)
  assert.deepEqual(second.items[0].fixedShift,[0,.3])
  const choices=[{projectorId:'c'},{projectorId:'b',lensId:'l'},{projectorId:'a'}]
  const comparison=compareSetups(sample,{...testInput,distance:7,choices})
  assert.deepEqual(comparison.items.map(i=>i.status),['fit','outside','fit'])
  assert.deepEqual(new URL(comparison.comparisonUrl).searchParams.getAll('pick'),['c:','b:l','a:'])
  assert.equal(comparison.items[1].zoom,'far')
  assert.equal(comparison.items[0].lensId,null)
  assert(!comparison.items[0].calculatorUrl.includes('lens='))
})
test('reject invalid inputs, unknown, missing, duplicate and unlisted pairs',()=>{
  for(const patch of [{width:0},{width:1e-250},{distance:Infinity},{x:NaN},{efficiency:1.1},{minPixels:1.1},{limit:101},{offset:-1},{projectorId:'z'},{lensId:'a'},{includeUnknown:'false'}]){
    assert.throws(()=>findSetups(sample,{...testInput,...patch}),RangeError)
  }
  const a={projectorId:'a'},b={projectorId:'b'},c={projectorId:'c'}
  for(const choices of [[a],[a,a],[a,b],[a,null],[a,{...c,lensId:'l'}],[a,{...b,lensId:'z'}],[a,b,c,a,b]]){
    assert.throws(()=>compareSetups(sample,{...testInput,choices}),RangeError)
  }
})
