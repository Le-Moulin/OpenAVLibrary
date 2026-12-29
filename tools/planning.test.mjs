import test from 'node:test'
import assert from 'node:assert/strict'
import data from '../site/data/hardware.json' with {type:'json'}
import charts from '../site/data/optics.json' with {type:'json'}
import {planningModel,planningGLB,hasPlanningModel,fittedLenses} from '../site/planning.mjs'
import {evaluate} from '../site/optics.mjs'
const db=new Map(data.map(row=>[row.id,row]))
const close=(a,b)=>assert.ok(Math.abs(a-b)<0.00001,`${a} vs ${b}`)
test('planning meshes and all fitted lens options preserve measured bounds in metres',()=>{
  const counts={}
  for(const item of data){
    const choices=fittedLenses(item)
    for(const id of choices.length?choices:[undefined]){
      const model=planningModel(item,id)
      assert.equal(!!model,hasPlanningModel(item),item.id)
      if(!model)continue
      counts[model.kind]=(counts[model.kind]||0)+1
      const {points,normals,colors}=model
      assert.equal(points.length%9,0)
      assert.equal(points.length,colors.length)
      assert.equal(points.length,normals.length)
      assert.ok(normals.every(Number.isFinite),item.id)
      const binary=planningGLB(model)
      const view=new DataView(binary.buffer)
      assert.equal(view.getUint32(8,true),binary.length)
      const doc=JSON.parse(new TextDecoder().decode(binary.slice(20,20+view.getUint32(12,true))))
      const {min,max}=doc.accessors[0]
      for(let i=0;i<3;i++)close(max[i]-min[i],model.dimensions[i]/1000)
      close(min[2],-model.front/1000)
      close(max[2],item.size[2])
      assert.equal(doc.nodes[0].extras.lensId,id)
      if(id){
        const profile=item.lensProfiles[id]
        close(min[2],-profile.lensLength)
        assert.equal(doc.nodes[0].extras.lensSource,profile.source)
        assert.ok(item.lenses.includes(id))
      }
    }
  }
  console.log(counts)
})
test('projection, compatibility exclusions and measured installed depth',()=>{
  const pu=db.get('epson-eb-pu2213b')
  assert.equal(planningModel(pu,'epson-elplu03s').dimensions[2],552)
  assert.equal(planningModel(pu,'epson-elplx02s'),null)
  const rz=db.get('panasonic-pt-rz990l')
  assert.equal(planningModel(rz,'panasonic-et-dle170').dimensions[2],581)
  assert.equal(planningModel(rz,'panasonic-et-dle020'),null)
  const spec=db.get('panasonic-pt-mz20kl')
  const calc=lens=>evaluate(spec,db.get('panasonic-et-'+lens),charts,{distance:10,width:6})
  for(const id of ['ems600','emt700','emt800'])assert.equal(calc(id),null)
  assert.equal(calc('ems650').publishedFlux,20000)
  assert.equal(calc('emw500').publishedFlux,undefined)
  for(const id of ['990','890','790','690']){
    const b=db.get('panasonic-pt-rz'+id+'l')
    assert.equal(b.lenses.length,11)
    const result=evaluate(b,db.get('panasonic-et-dle170'),charts,{width:2.54*16/Math.hypot(16,10),distance:4})
    close(result.distanceRange[0],3.7154)
    close(result.distanceRange[1],5.2175)
  }
})
