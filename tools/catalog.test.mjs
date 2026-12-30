import {test} from 'node:test'
import assert from 'node:assert/strict'
import {catalog} from '../index.mjs'
import data from '../site/data/hardware.json' with {type:'json'}
const db=catalog(data)
test('Epson optical pair and variant IDs',()=>{
  let p=db.pair('epson-eb-pu2213b','epson-elplu03s')
  assert.equal(p.pairLumens,11300)
  assert.deepEqual(p.shiftAtLimit,[0,0])
  assert.deepEqual(p.shiftRange,[-.1,.1,-.24,.24])
  const variants = new Set(db.find('elplu03s','lens').map(lens=>lens.id))
  assert.deepEqual(variants,new Set([
    'epson-elplu03s','epson-elplu03s-pu10','epson-elplu03s-pq','epson-elplu03s-xq',
    'epson-eb-l1755u-elplu03s','epson-eb-l1505uh-elplu03s'
  ]))
  assert.throws(()=>db.pair('epson-eb-pu2213b','epson-eb-l1505uh-elplu03s'))
  assert.throws(()=>db.pair('epson-eb-l890e','epson-elplu03s'))
})
test('links and technical scope',()=>{
  for(const body of db.find('','projector')){
    for(const id of body.lenses||[]) assert.equal(db.pair(body.id,id).lens.id,id)
  }
  assert(!data.some(row=>'price' in row))
})
import charts from '../site/data/optics.json' with {type:'json'}
import {evaluate} from '../site/optics.mjs'
import {envelopeFor, envelopeGLB} from '../site/envelope.mjs'
test('a zoom match does not imply a simultaneous H/V shift match',()=>{
  const {body,lens}=db.pair('epson-eb-pu2213b','epson-elplu03s')
  const s=evaluate(body,lens,charts,{distance:7.7,width:15.4,x:.10,y:.01})
  assert.equal(s.zoom,'fit')
  assert.equal(s.shift.status,'outside')
  assert.equal(s.shift.vertical[1],0)
  assert.equal(Math.round(s.lux),76)
  assert.equal(Math.round(s.diagonal),715)
  assert.equal(evaluate(body,db.get('panasonic-et-dle020'),charts,{distance:7.7,width:15.4}),null)
})
test('all generated GLBs are metre-scale envelopes with traceable extents',()=>{
  let count=0
  for(const item of data){
    const box=envelopeFor(item)
    if(!box)continue
    count++
    const raw=envelopeGLB(box)
    const view=new DataView(raw.buffer)
    assert.equal(view.getUint32(0,true),0x46546c67)
    assert.equal(view.getUint32(8,true),raw.byteLength)
    const json=JSON.parse(new TextDecoder().decode(raw.slice(20,20+view.getUint32(12,true))))
    assert.equal(json.nodes[0].extras.catalogId,item.id)
    assert.equal(json.nodes[0].extras.units,'m')
    const {min,max}=json.accessors[0]
    for(let i=0;i<3;i++)assert(Math.abs(max[i]-min[i]-item.size[i])<1e-5)
  }
  console.log(count,'envelopes')
  assert(count>300)
})
import {compactModel,compactGLB} from '../site/compact.mjs'
test('compact drawings preserve lens projection beyond the body and valid GLB geometry',()=>{
  let count=0
  for(const item of data){
    const mesh=compactModel(item)
    if(!mesh)continue
    count++
    const raw=compactGLB(mesh)
    const view=new DataView(raw.buffer)
    assert.equal(view.getUint32(8,true),raw.byteLength)
    const doc=JSON.parse(new TextDecoder().decode(raw.slice(20,20+view.getUint32(12,true))))
    const {min,max}=doc.accessors[0]
    assert(mesh.normals.every(Number.isFinite))
    assert.deepEqual(max.map((x,i)=>Math.round((x-min[i])*1000)),mesh.dimensions)
    assert.equal(Math.round(-min[2]*1000),Math.round(item.geometryProfile.lensLength*1000))
    assert.equal(mesh.dimensions[2],Math.round(item.size[2]*1000)+mesh.front)
  }
  assert.equal(count,9)
})
