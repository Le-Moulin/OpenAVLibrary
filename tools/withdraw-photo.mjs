// SPDX-License-Identifier: Apache-2.0
// Local, explicit change. Commit the diff and refresh both public hosts.
import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
export function withdraw(registry,mode,value){
  if(!['record','image','host'].includes(mode)||!value)throw Error('Use record ID, image URL or host NAME')
  const rows=Object.entries(registry.records)
  const hosts=r=>[r.source,...r.urls].map(url=>new URL(url).hostname)
  const affected=new Set(rows.filter(([id,r])=>mode==='host'?hosts(r).includes(value):mode==='image'?r.urls.includes(value):id===value).map(([id])=>id))
  if(!affected.size)throw Error('No matching official photograph')
  const urls=new Set()
  // Suppress every resolution and fallback for a shared asset. A single
  // record correction leaves other confirmed uses intact.
  if(mode!=='record'){
    let previous
    do{
      previous=affected.size
      for(const [id,r] of rows)if(affected.has(id))for(const url of r.urls)urls.add(url)
      for(const [id,r] of rows)if(r.urls.some(url=>urls.has(url)))affected.add(id)
    }while(previous!==affected.size)
    registry.excluded.urls=[...new Set([...registry.excluded.urls,...urls])].sort()
  }
  if(mode==='host')registry.excluded.hosts=[...new Set([...registry.excluded.hosts,value])].sort()
  registry.excluded.ids=[...new Set([...registry.excluded.ids,...affected])].sort()
  for(const id of affected)delete registry.records[id]
  return [...affected]
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const path=new URL('../site/official-photos.json',import.meta.url)
  const registry=JSON.parse(readFileSync(path))
  const ids=withdraw(registry,...process.argv.slice(2,4))
  console.log(ids.join('\n'))
  if(process.argv[4]==='--apply')writeFileSync(path,JSON.stringify(registry,null,2)+'\n')
  else console.log('Preview only. Add --apply to update the local registry.')
}
