// SPDX-License-Identifier: Apache-2.0
// Portable, read-only adapter for the same Fetch handler used in edge deployments.
import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {endpoint} from '../edge/api.mjs'

function snapshot(){
  const read=name=>readFileSync(new URL('../site/data/'+name,import.meta.url))
  const manifest=JSON.parse(read('manifest.json'))
  const data={version:manifest.version}
  for(const name of ['hardware','accessories','optics','systems','projector-inventory','pjlink']){
    const file=name+'.json',raw=read(file)
    const digest=manifest.sha256[file]??manifest.extensions[file].sha256
    if(createHash('sha256').update(raw).digest('hex')!==digest)throw Error('Stale '+file)
    data[name==='projector-inventory'?'inventory':name]=JSON.parse(raw)
  }
  return data
}

function limit(max){
  let minute=-1,count=0
  return {limit(){
    const t=Math.floor(Date.now()/60000)
    if(t!==minute){minute=t;count=0}
    return {success:++count<=max}
  }}
}

export function catalogServer(site='http://127.0.0.1:8080/'){
  const base=new URL(site)
  if(!['https:','http:'].includes(base.protocol)||base.username||base.password||base.search||base.hash||!base.pathname.endsWith('/'))throw Error('Invalid site URL')
  const serve=endpoint(snapshot(),undefined,base.href)
  // Process-wide limits also apply behind a reverse proxy. Ignore forwarded IP headers.
  const env={READ:limit(60),RPC:limit(30),BURST:limit(90)}
  return createServer({requestTimeout:15000,headersTimeout:10000},async(req,res)=>{
    const stop=code=>{res.writeHead(code,{Connection:'close'});res.end()}
    try{
      if(!/^\/(?:v1(?:\/[^?]*)?|mcp)(?:\?|$)/.test(req.url))return stop(404)
      if(!/^(?:127\.0\.0\.1|localhost)(?::\d+)?$/.test(req.headers.host||''))return stop(403)
      const url=new URL(base.origin+req.url)
      if(url.pathname!='/mcp'&&url.pathname!='/v1'&&!url.pathname.startsWith('/v1/'))return stop(404)
      const opts={method:req.method,headers:req.headers}
      if(req.method==='POST'){opts.body=req;opts.duplex='half'}
      const response=await serve(new Request(url,opts),env)
      res.writeHead(response.status,Object.fromEntries(response.headers))
      res.end(Buffer.from(await response.arrayBuffer()))
    }catch{if(!res.headersSent)stop(400);else res.destroy()}
  })
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const port=Number(process.env.PORT||8090)
  catalogServer(process.env.OAVL_SITE).listen(port,'127.0.0.1',()=>console.log('Catalog on http://127.0.0.1:'+port+'/v1'))
}
