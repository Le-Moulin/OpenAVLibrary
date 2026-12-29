import {test} from 'node:test'
import assert from 'node:assert/strict'
import {endpoint} from '../edge/api.mjs'
import hardware from '../site/data/hardware.json' with {type:'json'}
import optics from '../site/data/optics.json' with {type:'json'}
import accessories from '../site/data/accessories.json' with {type:'json'}
const serve=endpoint({hardware,optics,accessories,version:'0.2.0'},async()=>Response.json({status:'pending'},{status:202}))
const allow={limit:async()=>({success:true})}
const env={READ:allow,RPC:allow,WRITE:allow,BURST:allow}
const request=(path,init={},bindings=env)=>serve(new Request('https://oavl.test'+path,init),bindings)
function post(data,extra={}){return {method:'POST',headers:{'content-type':'application/json',...extra},body:JSON.stringify(data)}}
test('browser API, conditional caching, pagination and documented compatibility',async()=>{
 const r=await request('/v1/equipment?kind=accessory&limit=2')
 assert.equal(r.status,200)
 assert.equal(r.headers.get('access-control-allow-origin'),'*')
 const data=await r.json()
 assert.equal(data.total,accessories.length)
 assert.equal(data.nextOffset,2)
 const etag=r.headers.get('etag')
 assert.equal((await request('/v1/equipment?kind=accessory&limit=2',{headers:{'if-none-match':etag}})).status,304)
 const related=await (await request('/v1/equipment/epson-elpmb59/compatibility')).json()
 assert(related.total>0)
 for(const q of ['limit=0','limit=999','kind=xyz','offset=-1','q=a&q=b','id=x'])assert.equal((await request('/v1/equipment?'+q)).status,400)
 assert.equal((await request('/v1/equipment/unknown')).status,404)
})
test('real projector data and impossible combinations',async()=>{
 const query='/v1/projection?projectorId=epson-eb-pu2213b&lensId=epson-elplu03s&width=15.4&distance=7.7'
 assert.equal(Math.round((await (await request(query)).json()).optics.lux),76)
 for(const suffix of ['&efficiency=4','&orientation=side','&x=a'])assert.equal((await request(query+suffix)).status,400)
 assert.equal((await request(query.replace('elplu03s','missing'))).status,400)
})
test('HTTP JSON-RPC is read only and stateless',async()=>{
 const frame={jsonrpc:'2.0',id:10,method:'tools/list'}
 const reply=await request('/mcp',post(frame))
 assert.equal(reply.status,200)
 assert((await reply.json()).result.tools.every(t=>t.annotations.readOnlyHint))
 assert.equal((await request('/mcp',post({jsonrpc:'2.0',method:'notifications/initialized'}))).status,202)
 assert.equal((await request('/mcp')).status,405)
 assert.equal((await request('/mcp',post(frame,{Origin:'https://other.invalid'}))).status,403)
 assert.equal((await request('/mcp',post(frame,{'mcp-protocol-version':'000'}))).status,400)
 assert.equal((await request('/mcp',post('x'.repeat(17000)))).status,413)
 assert.equal((await request('/api/contributions',post({},{Origin:'https://other.invalid'}))).status,403)
 assert.equal((await request('/api/contributions',post({},{Origin:'https://le-moulin.github.io'}))).status,202)
})
test('quotas fail closed',async()=>{
 for(const [path,key] of [['/v1','READ'],['/v1','BURST'],['/mcp','RPC'],['/api/contributions','WRITE']]){
 const r=await request(path,path==='/v1'?{}:post({}),{...env,[key]:{limit:async()=>({success:false})}})
 assert.equal(r.status,429);assert.equal(r.headers.get('retry-after'),'60')
 }
})
test('canonical API and legacy origin can coexist',async()=>{
 const call=(path,init)=>serve(new Request('https://api.openavlibrary.org'+path,init),env)
 assert.equal((await (await call('/v1')).json()).bulk,'https://data.openavlibrary.org/v1/')
 for(const origin of ['https://openavlibrary.org','https://le-moulin.github.io']){
   const response=await call('/api/contributions',post({},{Origin:origin}))
   assert.equal(response.status,202)
   assert.equal(response.headers.get('access-control-allow-origin'),origin)
 }
 assert.equal((await call('/api/contributions',post({},{Origin:'https://oavl.org'}))).status,403)
})
