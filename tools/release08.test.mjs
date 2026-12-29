import test from 'node:test'
import assert from 'node:assert/strict'
import hardware from '../site/data/hardware.json' with {type:'json'}
import inventory from '../site/data/projector-inventory.json' with {type:'json'}
import optics from '../site/data/optics.json' with {type:'json'}
import pjlink from '../site/data/pjlink.json' with {type:'json'}
import {createCatalogTools} from '../mcp/catalog.mjs'
import {createMcpHandler} from '../mcp/server.mjs'
import {findSetups} from '../site/finder.mjs'
const data={hardware,inventory,optics,pjlink}
const db=createCatalogTools(data)
test('inventory expansion never creates a calculator fallback',()=>{
 const id=inventory[0].id
 assert.ok(db.search({query:id}).items.some(r=>r.id===id&&r.inventoryOnly))
 assert.equal(db.equipment({id}).equipment.inventoryOnly,true)
 assert.throws(()=>db.projection({projectorId:id,width:3,distance:5}),/Inventory/)
 assert.throws(()=>findSetups(data,{projectorId:id,width:3,distance:5}),/Unknown/)
 const rpc=createMcpHandler({...data,requireInitialization:false})
 const res=rpc({jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'prepare_equipment_proposal',arguments:{id,sourceUrl:'https://example.org/model',notes:'Verify raster'}}})
 assert.equal(res.result.structuredContent.submitted,false)
})
test('control profiles and pair output are scoped to exact products',()=>{
 const id='panasonic-pt-rq25k'
 const row=db.equipment({id})
 assert.equal(row.pjlink.capabilities.electricalSdiSelection.requiresBoard,'TY-SB01QS')
 assert.equal(row.equipment.lensProfiles['panasonic-et-d3les20'].lumens,20000)
 assert.equal(row.equipment.lensProfiles['panasonic-et-d3lew200']?.lumens,undefined)
 assert.equal(db.equipment({id:'epson-eb-pu2120w'}).pjlink.capabilities.electricalSdiSelection.status,'unsupported')
 assert.equal(db.equipment({id:'epson-eb-pu2220b'}).pjlink.capabilities.electricalSdiSelection.status,'documented')
 assert.equal(db.equipment({id:'panasonic-pt-rq35k2'}).pjlink,undefined)
})
