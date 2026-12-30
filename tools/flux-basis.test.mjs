import test from 'node:test'
import assert from 'node:assert/strict'
import {evaluate} from '../site/optics.mjs'
import {fluxUnit} from '../site/projector-filters.mjs'
import rows from '../site/data/hardware.json' with {type:'json'}
test('a center reading cannot establish mean illuminance for a fixed lens',()=>{
 for(const id of ['appotronics-al-uh535a','appotronics-al-uk535a']){
  const body=rows.find(row=>row.id===id)
  const result=evaluate(body,null,{}, {width:2.214,distance:.5535,x:0,y:0,efficiency:1})
  assert.equal(result.publishedFlux,5000)
  assert.equal(result.lumensBasis,'center')
  assert.equal(fluxUnit(result.lumensBasis,'fr'),'lm au centre')
  assert.equal(result.lux,undefined)
 }
})
