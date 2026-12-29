// SPDX-License-Identifier: Apache-2.0
import {ledWall} from '../site/led-wall.mjs'
import {connections,checkRoute} from '../site/patch.mjs'

const scale=(v,q)=>Number.isFinite(v)?Number((v*q).toFixed(6)):null
export function wallSummary(db,{id,columns,rows}){
  const item=db.item(id)
  const {totals}=ledWall(item,columns,rows)
  const n=totals.total_panels
  return {id,columns,rows,cabinets:n,widthM:scale(item.panelSize[0],columns),heightM:scale(item.panelSize[1],rows),
    resolution:[item.resolution[0]*columns,item.resolution[1]*rows],pixels:totals.total_pixels,
    cabinetMassKg:scale(item.weight,n),averageW:scale(item.averagePower,n),
    maximumW:item.powerBasis==='maximum'?scale(item.power,n):null,source:item.url,
    excludes:'Cabling, processors, spares, mounting hardware, safety factors.',libraryUrl:db.equipment({id}).libraryUrl}
}
export function billOfMaterials(db,{lines,currency}){
  if((currency!==undefined&&!/^[A-Z]{3}$/.test(currency))||(!currency&&lines.some(l=>l.unitPrice!==undefined)))throw RangeError('Provide a three-letter uppercase currency with prices.')
  const seen=new Set()
  const items=lines.map(({id,quantity,unitPrice})=>{
    if(seen.has(id))throw RangeError('Combine duplicate IDs.')
    seen.add(id)
    const {equipment:r,libraryUrl}=db.equipment({id})
    return {id,model:r.brand+' '+r.model,quantity,massKg:scale(r.weight,quantity),subtotal:scale(unitPrice,quantity),libraryUrl}
  })
  const total=k=>items.every(row=>row[k]!==null)?scale(items.reduce((sum,row)=>sum+row[k],0),1):null
  return {items,currency,priceBasis:'User input only. Check tax basis and bundled components.',totalCost:total('subtotal'),totalMassKg:total('massKg')}
}
export function signalCheck(systems,{fromId,toId,fromPort,toPort}){
  if(!fromId&&!toId&&!fromPort&&!toPort)return {devices:systems.map(({id,model,brand})=>({id,brand,model}))}
  const ends=[fromId,toId].map((id,i)=>({key:'D'+(i+1),device:systems.find(d=>d.id===id)}))
  if(ends.some(e=>!e.device))throw RangeError('Choose two device IDs from check_signal_route.')
  const ports=connections(ends)
  const compact=({id,label,direction,role,connector,protocol})=>({id,label,direction,role,connector,protocol})
  if(!fromPort&&!toPort)return {from:ports.filter(p=>p.instance==='D1').map(compact),to:ports.filter(p=>p.instance==='D2').map(compact)}
  const a=ports.find(p=>p.ref==='D1/'+fromPort),b=ports.find(p=>p.ref==='D2/'+toPort)
  if(!a||!b)throw RangeError('Choose two valid socket IDs.')
  return {from:compact(a),to:compact(b),result:checkRoute(a,b,[]),signalVerified:false,
    note:'Review indicates a candidate only. Verify signal format, bandwidth, direction and mode before use.',sources:ends.map(e=>e.device.sources)}
}
