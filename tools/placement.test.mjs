import test from 'node:test'
import assert from 'node:assert/strict'
import {evaluate,solveZoom} from '../site/optics.mjs'
import {findSetups,compareSetups} from '../site/finder.mjs'
import hardware from '../site/data/hardware.json' with {type:'json'}
const ids=['appotronics-al-uh535a','appotronics-al-uk535a']
const db={hardware,optics:{}}
test('tabletop reference never turns a tolerance or a conflicting ratio into a valid zoom',()=>{
 for(const id of ids){
  const body=hardware.find(r=>r.id===id)
  const input={width:2.214,distance:.5535,zoom:0}
  const out=evaluate(body,null,{},input)
  assert.deepEqual(out.placement.lensMm,[496,15])
  assert.deepEqual(out.placement.bottomMm,[360,20])
  assert.deepEqual(out.placement.frontMm,[157,15])
  assert.equal(out.zoom,'unknown')
  assert.equal(out.distanceRange,undefined)
  assert.equal(out.widthRange,undefined)
  assert.equal(solveZoom(body,null,{},{...input,lock:'distance'}),null)
  assert.equal(solveZoom(body,null,{},{...input,lock:'width'}),null)
  assert.equal(evaluate(body,null,{},{...input,width:2.415}).placement.lensMm,undefined)
  assert.equal(evaluate(body,null,{},{...input,orientation:'portrait'}).placement.lensMm,undefined)
  assert.equal(findSetups(db,{...input,projectorId:id}).total,0)
 }
 const compared=compareSetups(db,{width:2.214,distance:.496,choices:ids.map(projectorId=>({projectorId}))})
 for(const r of compared.items){
  assert.equal(r.status,'unknown')
  assert.equal(r.placement.diagonalIn,100)
 }
})
