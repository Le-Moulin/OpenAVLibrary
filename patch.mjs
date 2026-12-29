// Logical patching only. No automatic claim of signal or electrical compatibility.
import {expandPorts} from './systems.mjs'
export function connections(devices){
  return devices.flatMap(({key,device})=>expandPorts(device).map(p=>({...p,instance:key,ref:key+'/'+p.id})))
}
export function checkRoute(from,to,links){
  if(!from||!to||from.instance===to.instance||from.direction==='in'||to.direction==='out')return 'direction'
  if(links.some(link=>link.includes(from.ref)||link.includes(to.ref)))return 'occupied'
  if(from.role!==to.role)return 'role'
  if(from.connector!==to.connector)return 'connector'
  if(!['video','sync','transport','control','audio'].includes(from.role))return 'excluded'
  return 'review'
}
export function checkLayout(data,catalog){
  if(data?.schema!=='oavl.patch.v1'||!Array.isArray(data.devices)||!Array.isArray(data.links)||
     data.devices.length>32||data.links.length>512)throw Error('layout')
  const seen=new Set()
  const devices=data.devices.map(({key,id})=>{
    const device=catalog.find(r=>r.id===id)
    if(!/^D[1-9][0-9]{0,5}$/.test(key)||typeof key!=='string'||seen.has(key)||!device)throw Error('device')
    seen.add(key)
    return {key,device}
  })
  const ports=new Map(connections(devices).map(p=>[p.ref,p]))
  const links=[]
  for(const pair of data.links){
    if(!Array.isArray(pair)||pair.length!==2||checkRoute(ports.get(pair[0]),ports.get(pair[1]),links)!=='review')throw Error('route')
    links.push(pair)
  }
  return {devices,links}
}
export function layout(devices,links){
  return {schema:'oavl.patch.v1',devices:devices.map(({key,device})=>({key,id:device.id})),links}
}
