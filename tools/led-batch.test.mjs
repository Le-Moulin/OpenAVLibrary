import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {ledWall} from '../site/led-wall.mjs'
import hardware from '../site/data/hardware.json' with {type:'json'}

test('every cabinet in the second LED batch has a matching 4 by 2 export',()=>{
  const base=new URL('../additions/led-2/', import.meta.url)
  const rows=readdirSync(base).filter(f=>f.endsWith('.json')).flatMap(f=>JSON.parse(readFileSync(new URL(f,base))))
  assert.equal(new Set(rows.map(r=>r.id)).size,32)
  for(const row of rows){
    const panel=hardware.find(r=>r.id===row.id)
    assert.deepEqual(panel,row)
    const result=ledWall(panel,4,2)
    assert.equal(result.totals.total_pixels,8*panel.resolution[0]*panel.resolution[1])
    if(panel.averagePower!=null)assert.ok(panel.averagePower<=panel.power)
    if(panel.nitsRange)assert.equal(panel.nitsRange[1],panel.nits)
  }
  const gemini=hardware.find(r=>r.id==='phocea-media-gemini-p3-9-indoor-500-500-mm')
  assert.deepEqual([gemini.powerBasis,gemini.power,gemini.averagePower],['maximum',150,50])
  assert.deepEqual(gemini.nitsRange,[700,1000])
})
