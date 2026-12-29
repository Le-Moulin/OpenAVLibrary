// SPDX-License-Identifier: Apache-2.0
import {createCatalogTools, equipmentKinds, accessoryTypes, ToolError} from '../mcp/catalog.mjs'
import {createMcpHandler, parseError, protocolVersions} from '../mcp/server.mjs'

const defaultSite = 'https://le-moulin.github.io/OpenAVLibrary/'
const limits = {READ:60, RPC:30, WRITE:5}
const reply=(body,status=200,headers={})=>Response.json(body,{status,headers})
const fail=(error,status=400,headers)=>reply({error},status,headers)
const bad=()=>{throw new ToolError('Invalid query parameter')}
function params(url,allowed){
  const values=Object.create(null)
  for(const [key,value] of url.searchParams){
    if(!allowed.includes(key)||key in values||!value.trim()||value.length>160)bad()
    values[key]=value.trim()
  }
  for(const k of ['limit','offset'])if(k in values){
    if(!/^\d{1,6}$/.test(values[k]))bad()
    values[k]=Number(values[k])
  }
  if(values.limit!==undefined&&(values.limit<1||values.limit>50))bad()
  if(values.kind&&!equipmentKinds.includes(values.kind))bad()
  if(values.accessoryType&&!accessoryTypes.includes(values.accessoryType))bad()
  return values
}
function rest(tools,url,version,site){
  const path=url.pathname
  if(path==='/v1'||path==='/v1/'||path==='/')return reply({
    name:'Open AV Library',version,...tools.resources.index,
    endpoints:['/v1/equipment','/v1/equipment/{id}','/v1/equipment/{id}/compatibility','/v1/projection','/mcp'],
    bulk:url.hostname==='api.openavlibrary.org'?'https://data.openavlibrary.org/v1/':site+'data/',docs:site+'api.html',limitsPerMinute:limits
  })
  if(path==='/v1/equipment'){
    const {q,...rest}=params(url,['q','kind','brand','accessoryType','limit','offset'])
    return reply(tools.search({query:q,...rest}))
  }
  const route=path.match(/^\/v1\/equipment\/([a-z0-9-]{1,160})(\/compatibility)?$/)
  if(route){
    const id=route[1]
    if(!tools.item(id))return fail('Equipment not found',404)
    const page=params(url,route[2]?['limit','offset']:[])
    return reply(route[2]?tools.compatibility({id,...page}):tools.equipment({id}))
  }
  if(path==='/v1/projection'){
    const v=params(url,['projectorId','lensId','width','distance','x','y','efficiency','orientation'])
    if(!v.projectorId||!v.width||!v.distance)return fail('Required: projectorId, width and distance')
    for(const k of ['width','distance','x','y','efficiency'])if(k in v){
      if(!/^-?(?:\d+\.?\d*|\.\d+)$/.test(v[k]))bad()
      v[k]=Number(v[k])
      if(!Number.isFinite(v[k])||Math.abs(v[k])>100000)bad()
    }
    if(v.width<=0||v.distance<=0||v.efficiency<0||v.efficiency>1)bad()
    if(v.orientation&&!['landscape','portrait'].includes(v.orientation))bad()
    return reply(tools.projection(v))
  }
  return fail('Not found',404)
}
async function bounded(request,max){
  if(!request.body||Number(request.headers.get('content-length'))>max)return null
  const reader=request.body.getReader(), buffer=new Uint8Array(max)
  let n=0
  for(;;){
    const {value,done}=await reader.read()
    if(done)return buffer.subarray(0,n)
    if(n+value.byteLength>max){await reader.cancel();return null}
    buffer.set(value,n);n+=value.byteLength
  }
}
function rpc(handle,request,bytes,bulk){
  const v=request.headers.get('mcp-protocol-version')
  if(v&&!protocolVersions.includes(v))return fail('Unsupported MCP version')
  const accept=request.headers.get('accept')||'*/*'
  if(!accept.includes('*/*')&&!accept.includes('application/json'))return fail('JSON responses required',406)
  let msg
  try{msg=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))}
  catch{return reply(parseError(),400)}
  if(Array.isArray(msg))return fail('One message per request')
  // Large resources stay available offline and from the static mirror.
  if(msg?.method==='resources/read'&&msg.params?.uri==='openav://catalog/hardware'&&Object.hasOwn(msg,'id')){
    return reply({jsonrpc:'2.0',id:msg.id,error:{code:-32002,message:'Download '+bulk+'hardware.json or use local stdio'}})
  }
  const result=handle(msg)
  if(result===undefined)return new Response(null,{status:202})
  if(msg?.method==='resources/list'&&result.result?.resources)
    result.result.resources=result.result.resources.filter(r=>r.uri!=='openav://catalog/hardware')
  return reply(result)
}

export function endpoint(data,review,site=defaultSite){
  const portal=new URL(site).origin
  const bulk=site+'data/'
  const tools=createCatalogTools(data)
  const handle=createMcpHandler({...data,catalogue:tools,requireInitialization:false})
  return async function fetch(request,env){
    const url=new URL(request.url),path=url.pathname
    const origin=request.headers.get('origin')
    const mcp=path==='/mcp', priv=path.startsWith('/api/')
    const write=path==='/api/contributions'
    const channel=write?'WRITE':mcp?'RPC':'READ'
    const verb=mcp||write?'POST':'GET'
    const guarded=mcp||priv
    const trusted=!origin||origin===url.origin||origin===portal||origin==='https://openavlibrary.org'
    if(guarded&&!trusted)return fail('Origin not allowed',403)
    const headers={
      'Access-Control-Allow-Origin':guarded?(origin||portal):'*',
      'Vary':'Origin','Access-Control-Allow-Methods':verb+', OPTIONS',
      'Access-Control-Allow-Headers':'Content-Type, MCP-Protocol-Version, Accept, MCP-Session-Id',
      'Access-Control-Expose-Headers':'Retry-After, ETag, X-OAVL-Version',
      'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
      'X-OAVL-Version':data.version,'Cache-Control':'no-store'
    }
    if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{...headers,'Access-Control-Max-Age':'3600'}})
    if(request.method!==verb&&!(verb==='GET'&&request.method==='HEAD'))
      return fail('Method not allowed',405,{...headers,Allow:verb+', OPTIONS'})
    if(request.url.length>2048)return fail('URL too long',414,headers)
    try{
      const client=request.headers.get('cf-connecting-ip')||'unknown'
      if(!(await env[channel].limit({key:client})).success||!(await env.BURST.limit({key:'oavl-all'})).success)
        return fail('Rate limit reached. Use the local catalogue for bulk reads.',429,{...headers,'Retry-After':'60'})
      const canonical=url.hostname==='api.openavlibrary.org'
      let response
      if(verb==='POST'){
        if(request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')
          return fail('Expected application/json',415,headers)
        const bytes=await bounded(request,write?4096:16384)
        if(!bytes)return fail('Body size limit exceeded',413,headers)
        if(mcp)response=rpc(handle,request,bytes,canonical?'https://data.openavlibrary.org/v1/':bulk)
        else response=await review(new Request(request.url,{method:'POST',headers:{'Content-Type':'application/json'},body:bytes}),env,tools)
      }else if(priv)response=await review(request,env,tools)
      else response=rest(tools,url,data.version,canonical?'https://openavlibrary.org/':site)
      const out=new Headers(response.headers)
      for(const [name,value] of Object.entries(headers))out.set(name,value)
      if(!guarded&&response.ok){
        out.set('Cache-Control','public, max-age=900, stale-while-revalidate=3600')
        const etag='"'+data.version+'-'+encodeURIComponent(path+url.search)+'"'
        out.set('ETag',etag)
        if(request.headers.get('if-none-match')===etag)return new Response(null,{status:304,headers:out})
      }
      return new Response(request.method==='HEAD'?null:response.body,{status:response.status,headers:out})
    }catch(error){
      if(error instanceof ToolError)return fail(error.message,400,headers)
      console.error(JSON.stringify({event:'oavl.failure',channel}))
      return fail('Service unavailable',503,headers)
    }
  }
}
