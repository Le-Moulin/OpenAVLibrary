import test from 'node:test'
import assert from 'node:assert/strict'
import rows from '../site/data/hardware.json' with {type:'json'}
import charts from '../site/data/optics.json' with {type:'json'}
import {exportData,pdfSheet,recordJSON,recordCSV} from '../site/sheet.mjs'
import {evaluate} from '../site/optics.mjs'
const get=id=>rows.find(x=>x.id===id)
test('reference flux stays scoped to the documented Panasonic setup',()=>{
 const body=get('panasonic-pt-rq25k'),lens=get('panasonic-et-d3les20')
 const input={width:6,distance:11}
 const data=exportData(body,rows,charts,{},'fr',{},lens)
 assert.match(data.notes,/mode Normal sous 200–240 V/)
 assert.match(recordCSV(data),/fluxReference.mode","Normal/)
 assert.equal(JSON.parse(recordJSON(data)).equipment.fluxReference.lensId,lens.id)
 assert.equal(evaluate(body,lens,charts,input).publishedFlux,20000)
 const alt=evaluate(body,get('panasonic-et-d3lew200'),charts,input)
 assert.equal(alt.publishedFlux,undefined)
 assert.equal(alt.lux,undefined)
 assert.ok(pdfSheet(data).length>1000)
})
test('Gemini lists an interval and keeps the upper bound as legacy metadata',()=>{
 const item=get('phocea-media-gemini-p3-9-indoor-500-500-mm')
 const data=exportData(item,rows,charts,{},'fr')
 assert.deepEqual(item.resolution,[128,128])
 assert.deepEqual(JSON.parse(recordJSON(data)).equipment.nitsRange,[700,1000])
 assert.match(recordCSV(data),/nitsRange.0","700/)
 assert.match(data.main.find(([key])=>key==='nits')[1].replace(/\s/g,''),/^700–1000cd/)
 assert.ok(pdfSheet(data).length>1000)
})
