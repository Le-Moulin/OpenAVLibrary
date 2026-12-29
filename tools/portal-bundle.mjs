// Build the domain router from the same public tree as GitHub Pages.
import {readFileSync,readdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {extname} from 'node:path'
const root=new URL('../site/',import.meta.url)
const read=f=>readFileSync(new URL(f,root),'utf8')
const data=name=>JSON.parse(read('data/'+name+'.json'))
const rows=data('hardware').concat(data('accessories'),data('projector-inventory'))
const items=Object.fromEntries(rows.map(r=>[r.id,r.brand+' '+r.model]))
if(Object.keys(items).length!==rows.length||rows.some(r=>!/^[a-z0-9-]+$/.test(r.id)||['find','calculator','docs','prices','contribute','api','tools','rack','media','projects'].includes(r.id)))throw Error('Short code collision')
const files=readdirSync(new URL('data/',root)).filter(f=>f.endsWith('.json'))
const assets={},manifest={}
const types={mjs:'text/javascript',js:'text/javascript',css:'text/css',html:'text/html',json:'application/json',md:'text/markdown',txt:'text/plain'}
const tracked=execFileSync('git',['ls-files','-z','--','.'],{cwd:root,encoding:'utf8'}).split('\0')
for(const f of tracked){
  if(/^commons\/[A-Za-z0-9_-]+\.jpg$/.test(f)){
    const bytes=readFileSync(new URL(f,root))
    const hash=createHash('sha256').update(bytes).digest('hex').slice(0,32)
    manifest['/'+f]={hash,size:bytes.length}
    assets[hash]={body:bytes.toString('base64'),encoding:'base64',type:'image/jpeg'}
    continue
  }
  const ext=extname(f).slice(1)
  if(!types[ext]||!/^([\w-]+\/)*[\w-]+\.[a-z]+$/.test(f))continue
  const body=read(f)
  const hash=createHash('sha256').update(ext+'\0'+body).digest('hex').slice(0,32)
  manifest['/'+f]={hash,size:Buffer.byteLength(body)}
  assets[hash]={body,type:types[ext]+'; charset=utf-8'}
}
const published='export const items='+JSON.stringify(items)+',version='+JSON.stringify(data('manifest').version)+',files='+JSON.stringify(files)
process.stdout.write(JSON.stringify({manifest,assets,modules:{'portal.mjs':read('../edge/portal.mjs'),'published.mjs':published}}))
