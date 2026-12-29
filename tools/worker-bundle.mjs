// SPDX-License-Identifier: Apache-2.0
// Output a portable map of ES modules for the Workers multipart upload API.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
const files=Object.fromEntries(['index.mjs','mcp/server.mjs','mcp/projection-card.mjs','mcp/planning.mjs','site/finder.mjs','site/proposal.mjs','site/photo-handoff.mjs','site/media.mjs','site/patch.mjs','site/systems.mjs','site/led-wall.mjs','mcp/catalog.mjs','site/optics.mjs','site/pixels.mjs',
  'edge/api.mjs','edge/worker.mjs','edge/review.mjs'].map(k=>[k,read(k)]))
const manifest=JSON.parse(read('site/data/manifest.json'))
const data={version:manifest.version}
for(const name of ['hardware','optics','accessories','systems','projector-inventory','pjlink']){
  const path=name+'.json'
  const raw=read('site/data/'+path)
  const expected=manifest.sha256[path]??manifest.extensions[path].sha256
  if(createHash('sha256').update(raw).digest('hex')!==expected)throw Error('Stale '+path)
  data[name==='projector-inventory'?'inventory':name]=JSON.parse(raw)
}
files['edge/bundle.mjs']='export default '+JSON.stringify(data)
process.stdout.write(JSON.stringify(files))
