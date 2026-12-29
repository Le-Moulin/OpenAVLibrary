// Feed a clean, generated mirror directory to the Workers Static Assets upload API.
import {readFileSync,readdirSync} from 'node:fs'
import {join,extname} from 'node:path'
import {createHash} from 'node:crypto'
const dir=process.argv[2]
const manifest={},assets={}
for(const path of readdirSync(dir,{recursive:true})){
  if(!/^(v1\/[\w-]+\.json|releases\/(index\.json|\d+\.\d+\.\d+\/(data\.zip|SHA256SUMS\.txt)))$/.test(path))continue
  const body=readFileSync(join(dir,path))
  const ext=extname(path)
  const hash=createHash('sha256').update(ext+'\0').update(body).digest('hex').slice(0,32)
  assets[hash]={base64:body.toString('base64'),type:{'.zip':'application/zip','.json':'application/json','.txt':'text/plain'}[ext]}
  manifest['/'+path]={hash,size:body.length}
}
const pins=JSON.parse(readFileSync(new URL('../upstream/releases.json',import.meta.url)))
for(const [version,expected] of Object.entries(pins)){
  const bytes=readFileSync(join(dir,'releases',version,'data.zip'))
  if(createHash('sha256').update(bytes).digest('hex')!==expected)throw Error(version)
}
const modules={'mirror.mjs':"export default {fetch(req){const p=new URL(req.url).pathname; return ['/', '/v1', '/v1/'].includes(p)?Response.redirect(new URL('/v1/manifest.json',req.url),302):new Response(null,{status:404})}}"}
process.stdout.write(JSON.stringify({manifest,assets,modules}))
