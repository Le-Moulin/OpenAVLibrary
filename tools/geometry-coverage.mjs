// SPDX-License-Identifier: Apache-2.0
// Output one row per projector or optical profile for a new research pass.
import {readFileSync} from 'node:fs'
import {mountedCases} from '../site/record.mjs'
import {hasPlanningModel} from '../site/planning.mjs'
const rows=JSON.parse(readFileSync(new URL('../site/data/hardware.json',import.meta.url)))
const csv=values=>console.log(values.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(','))
csv(['id','kind','brand','model','geometry','width_mm','height_mm','depth_mm','assemblies','oavl_model','external_formats','dimension_reference','mount_reference','cad','external_urls','product_url'])
for(const item of rows){
  if(!['lens','projector'].includes(item.kind))continue
  const fitted=mountedCases(item,rows)
  const status=item.size?(item.kind==='lens'?'detached':'projector'):
    fitted.length?'mounted_only':item.geometrySource||item.mountSource?'reference_only':'missing'
  const files=item.modelFiles||[]
  csv([item.id,item.kind,item.brand,item.model,status,
    ...[0,1,2].map(i=>item.size?Math.round(item.size[i]*1e6)/1000:''),
    fitted.length,hasPlanningModel(item),[...new Set(files.map(f=>f.format))].join(' / '),
    item.geometrySource,item.mountSource||fitted[0]?.source,item.cadUrl,files.map(f=>f.url).join(' '),item.url])
}
