// SPDX-License-Identifier: Apache-2.0
import {dimensions,homography} from './media.mjs'

const keys=['id','view','widthMm','heightMm','corners']
const validId=id=>typeof id==='string'&&id.length<=200&&id!=='synthetic-demo-2u'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)
function decimal(token){
  if(typeof token!=='string'||token.length>64||! /^(?:[0-9]+(?:\.[0-9]+)?|\.[0-9]+)$/.test(token))throw TypeError('Expected unsigned decimal')
  return Number(token)
}
export function panelPoints(corners){
  if(typeof corners!=='string'||corners.length>519)throw TypeError('Expected corners string')
  const values=corners.split(',').map(decimal)
  if(values.length!==8)throw RangeError('Expected four x,y pairs')
  const points=[0,2,4,6].map(i=>values.slice(i,i+2))
  homography(points)
  return points
}
function validate(args){
  if(!args||typeof args!=='object'||Array.isArray(args)||Object.keys(args).some(k=>!keys.includes(k)))throw TypeError('Unexpected panel parameters')
  const {id,view,widthMm,heightMm,corners}=args
  if(!validId(id))throw TypeError('Expected public product ID')
  if(!['front','rear','other'].includes(view))throw TypeError('Expected front, rear or other')
  const panel={id,view}
  if(widthMm!==undefined||heightMm!==undefined){
    if(![widthMm,heightMm].every(v=>Number.isFinite(v)&&v>=.001&&v<=1000000))throw RangeError('Provide both panel dimensions in mm (0.001 to 1000000)')
    dimensions(widthMm,heightMm,2048)
    Object.assign(panel,{widthMm,heightMm})
  }
  if(corners!==undefined){
    panelPoints(corners)
    panel.corners=corners
  }
  return panel
}

export function preparePanel({hardware,accessories=[]},args){
  const panel=validate(args)
  if(![hardware,accessories].some(rows=>rows.some(row=>row.id===panel.id)))throw RangeError('Unknown product ID')
  const studioUrl='https://openavlibrary.org/media.html?'+new URLSearchParams(panel)
  return {studioUrl,...panel,publicationApproved:false}
}

// The static studio cannot verify catalogue membership. Reject a malformed
// proposal as a whole, including duplicate fields, before touching the form.
export function readPanel(search){
  const query=new URLSearchParams(search)
  const args={}
  for(const [key,value] of query){
    if(key==='lang'||key==='from'||key==='country')continue
    if(!keys.includes(key)||Object.hasOwn(args,key))throw TypeError('Unexpected studio parameter')
    args[key]=key.endsWith('Mm')?decimal(value):value
  }
  if(!Object.keys(args).length)return {}
  if(Object.keys(args).length===1&&validId(args.id))return args
  return validate(args)
}
