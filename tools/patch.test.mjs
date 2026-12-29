import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {connections,checkRoute,layout,checkLayout} from '../site/patch.mjs'
const catalog=JSON.parse(readFileSync(new URL('../site/data/systems.json',import.meta.url)))
const devices=[catalog[1],catalog[2],catalog[0]].map((device,i)=>({device,key:'D'+(i+1)}))
const links=[['D1/sdi-out-1','D2/sdi-in-1'],['D2/sdi-out-1','D3/sdi-in']]
test('Patch uses physical socket keys and enforces occupancy',()=>{
 const snapshot=layout(devices,links)
 assert.deepEqual(checkLayout(snapshot,catalog),{devices,links})
 for(const extra of [links[0],['D1/sdi-out-1','D2/sdi-in-2'],['D2/sdi-in-2','D1/sdi-out-2'],['D1/missing','D2/sdi-in-2']])
   assert.throws(()=>checkLayout({...snapshot,links:[...links,extra]},catalog))
 assert.throws(()=>checkLayout({...snapshot,devices:[...snapshot.devices,snapshot.devices[0]]},catalog))
})
test('RJ45 LED outputs are not control ports',()=>{
 const find=key=>connections(devices).find(p=>p.ref===key)
 assert.equal(checkRoute(find('D3/led-1'),find('D1/control'),[]),'role')
})
