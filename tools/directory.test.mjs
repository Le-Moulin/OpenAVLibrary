import test from 'node:test'
import assert from 'node:assert/strict'
import {directoryGroups,projects} from '../site/directory.mjs'

test('show direct integrations before file exchange, open source first in each group',()=>{
 const entries=[
  {mode:'exchange',open:true,name:'A'},
  {mode:'direct',open:false,name:'B'},
  {mode:'direct',open:true,name:'C'},
  {mode:'direct',open:true,name:'D'}
 ]
 assert.deepEqual(directoryGroups(entries).map(g=>g.items.map(p=>p.name)),[['C','D','B'],['A']])
 assert.deepEqual(directoryGroups([entries[0]]).map(g=>g.mode),['exchange'])
 assert.deepEqual(directoryGroups([]),[])
})
test('published entries include an explicit licence, guide and translations',()=>{
 for(const item of projects){
  assert.ok(['exchange','direct'].includes(item.mode))
  assert.equal(typeof item.open,'boolean')
  assert.ok(item.license&&item.guide.startsWith('https://'))
  assert.equal(item.description.length,4)
 }
})
