import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
const root=new URL('../',import.meta.url)
const {manifest,assets,modules}=JSON.parse(execFileSync(process.execPath,['tools/portal-bundle.mjs'],{cwd:root,maxBuffer:5000000}))
const uri=source=>'data:text/javascript;base64,'+Buffer.from(source).toString('base64')
const {portal}=await import(uri(modules['portal.mjs'].replace('./published.mjs',uri(modules['published.mjs']))))
const env={ASSETS:{fetch:async r=>{
  const file=assets[manifest[new URL(r.url).pathname]?.hash]
  return file?new Response(file.encoding==='base64'?Buffer.from(file.body,'base64'):file.body,{headers:{'Content-Type':file.type}}):new Response(null,{status:404})
}}}
const request=(href,method='GET')=>portal(new Request('https://'+href,{method}),env)
test('every equipment shortcut has a public canonical page',async()=>{
 for(const key of ['hardware','accessories','projector-inventory']){
  for(const item of JSON.parse(readFileSync(new URL('site/data/'+key+'.json',root)))){
   const link='openavlibrary.org/equipment/'+item.id
   const short=await request('oavl.org/'+item.id)
   assert.equal(short.headers.get('Location'),'https://'+link)
   const record=await request(link)
   assert.equal(record.status,200)
   assert.match(await record.text(),/<base href="\/">/)
  }
 }
})
test('closed redirects and known assets only',async()=>{
 for(const path of ['unknown','//example.org','https://example.org','api/contributions/secret','%2Fexample.org','constructor']){
   assert.equal((await request('oavl.org/'+path)).status,404)
 }
 assert.equal((await request('oavl.org/docs','POST')).status,405)
 assert.equal((await request('www.oavl.org/docs?lang=fr&country=CA&redirect=https://example.com')).headers.get('Location'),'https://openavlibrary.org/docs?lang=fr&country=CA')
 for(const route of ['','find','calculator','tools','projects','prices','api','contribute','media','docs','rack','sitemap.xml','robots.txt'])assert.equal((await request('openavlibrary.org/'+route)).status,200)
 assert.equal((await request('data.openavlibrary.org/v1/hardware.json')).headers.get('Access-Control-Allow-Origin'),'*')
 assert.equal((await request('data.openavlibrary.org/v1/app.js')).status,404)
 assert.equal((await request('openavlibrary.org/equipment/unknown')).status,404)
})
test('licensed thumbnails keep their recorded bytes and image type on the portal',async()=>{
 const {publicPhotos}=await import('../site/public-photos.mjs')
 const {createHash}=await import('node:crypto')
 const credits=await (await request('openavlibrary.org/commons/credits.txt')).text()
 for(const photo of Object.values(publicPhotos).flat()){
  const response=await request('openavlibrary.org'+photo.local.slice(1))
  assert.equal(response.headers.get('Content-Type'),'image/jpeg')
  const hash=createHash('sha256').update(new Uint8Array(await response.arrayBuffer())).digest('hex')
  assert.ok(credits.includes(photo.source+'\nSHA-256 '+hash))
  assert.ok(credits.includes(photo.author))
 }
})
