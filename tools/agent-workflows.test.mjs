import test from 'node:test'
import assert from 'node:assert/strict'
import {createMcpHandler} from '../mcp/server.mjs'
import hardware from '../site/data/hardware.json' with {type:'json'}
import optics from '../site/data/optics.json' with {type:'json'}
import systems from '../site/data/systems.json' with {type:'json'}
import {readProposal} from '../site/proposal.mjs'
import {readPanel} from '../site/photo-handoff.mjs'
const rpc=createMcpHandler({hardware,optics,systems,requireInitialization:false})
const run=(name,args)=>rpc({jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args}}).result
const read=(name,args)=>{const r=run(name,args);assert.ok(!r.isError,r.content[0].text.slice(0,100));return r.structuredContent}
const spec={width:15.4,distance:7.7}
const id='epson-eb-pu2213b'
test('geometry search → comparison → calculator links',()=>{
 const found=read('find_projection_setups',{...spec,limit:2})
 assert.equal(found.items.length,2)
 const choices=found.items.map(({projectorId,lensId})=>({projectorId,...(lensId?{lensId}:{})}))
 const r=read('compare_projection_setups',{...spec,choices})
 assert.equal(new URL(r.comparisonUrl).searchParams.getAll('pick').length,2)
 assert.equal(r.items[0].calculatorUrl,found.items[0].calculatorUrl)
 for(const invalid of [[{}],choices.concat(choices,choices),[null,null],[...choices,{projectorId:id,other:1}]]){
   assert.ok(run('compare_projection_setups',{...spec,choices:invalid}).isError)
 }
 assert.ok(run('find_projection_setups',{...spec,includeUnknown:'false'}).isError)
})
test('links prepare proposals and local photos only',()=>{
 for(const args of [{id},{manufacturer:'Example',model:'New',category:'projector'}]){
  const draft=read('prepare_equipment_proposal',{...args,sourceUrl:'https://example.org/projector',notes:'Check dimensions',lang:'fr'})
  assert.equal(draft.submitted,false)
  assert.equal(readProposal({hardware},new URL(draft.reviewUrl).hash).notes,'Check dimensions')
 }
 const panel=read('prepare_panel_photo',{id,view:'rear',widthMm:450,heightMm:135,corners:'0,0,1,0,1,1,0,1'})
 assert.equal(readPanel(new URL(panel.studioUrl).search).id,id)
 assert.ok(run('prepare_panel_photo',{id,view:'rear',url:'https://example.org/photo'}).isError)
})
test('quantities never infer prices or conflate maximum and average',()=>{
 const wall=read('calculate_led_wall',{id:'roe-visual-bp2v2',columns:4,rows:2})
 assert.deepEqual(wall.resolution,[704,352])
 assert.equal(wall.maximumW,1520)
 assert.equal(wall.averageW,760)
 assert.equal(read('prepare_equipment_list',{lines:[{id,quantity:3}]}).totalCost,null)
 assert.equal(read('prepare_equipment_list',{lines:[{id,quantity:3,unitPrice:120}],currency:'EUR'}).totalCost,360)
 assert.ok(run('prepare_equipment_list',{lines:[{id,quantity:3,unitPrice:120}]}).isError)
})
test('signal checks remain preliminary',()=>{
 const ids=read('check_signal_route',{}).devices
 const args={fromId:ids[1].id,toId:ids[2].id}
 assert.ok(read('check_signal_route',args).from.length)
 const result=read('check_signal_route',{...args,fromPort:'sdi-out-1',toPort:'sdi-in-1'})
 assert.equal(result.result,'review')
 assert.equal(result.signalVerified,false)
})
