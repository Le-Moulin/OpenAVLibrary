import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {catalogServer} from '../server/catalog-http.mjs'

test('portable HTTP service supports REST and MCP without a database or write route',async t=>{
  const server=catalogServer('https://catalog.example/av/')
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>server.close())
  const url='http://127.0.0.1:'+server.address().port
  assert.equal((await (await fetch(url+'/v1')).json()).bulk,'https://catalog.example/av/data/')
  const post={method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/list'})}
  assert.equal((await fetch(url+'/api/contributions',post)).status,404)
  assert.equal((await fetch(url+'/mcp',{...post,headers:{...post.headers,origin:'https://elsewhere.example'}})).status,403)
  const rpc=await (await fetch(url+'/mcp',post)).json()
  assert.ok(rpc.result.tools.some(t=>t.name==='calculate_projection'))
  assert.equal((await fetch(url+'/mcp',{...post,body:' '.repeat(17000)})).status,413)
})
