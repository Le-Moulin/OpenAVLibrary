// SPDX-License-Identifier: Apache-2.0
import {homography} from './media.mjs'

// Two opposite hints on a single plane. Fit only nearby edges on a small
// oriented thumbnail. A missing edge leaves the current selection untouched.
export function guidedCorners({width:w,height:h,data},first,last){
  if(![w,h].every(n=>Number.isInteger(n)&&n>=32&&n<=480)||data.length!==4*w*h)return null
  if(![first,last].every(p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&n>=0&&n<=1)))return null
  const x=first[0]*w,y=first[1]*h,u=last[0]*w,v=last[1]*h
  if(u-x<24||v-y<8)return null
  const gray=new Uint8Array(w*h)
  for(let i=0,k=0;i<gray.length;i++,k+=4)
    gray[i]=(data[k]+2*data[k+1]+data[k+2])*data[k+3]/1020

  // Each line is dependent = m * independent + b. Sample on both
  // sides and require consistent polarity, including near the ends.
  function fit(a,b,end,vertical){
    const stride=vertical?1:w,limit=vertical?w:h
    let best=null,quality=0
    for(let j=-20;j<=20;j++){
      const m=j*.02
      for(let offset=-8;offset<=8;offset++){
        const start=b+offset,finish=start+m*(end-a)
        if(Math.min(start,finish)<2||Math.max(start,finish)>=limit-2)continue
        let up=0,down=0,ends=0
        for(let i=0;i<24;i++){
          const t=(i+.5)/24
          const s=Math.floor(a+(end-a)*t),d=Math.floor(start+(finish-start)*t)
          const k=vertical?d+s*w:s+d*w
          const delta=gray[k+2*stride]-gray[k-2*stride]
          if(delta>=14)up++
          if(delta<=-14)down++
          if((i<3||i>=21)&&Math.abs(delta)>=14)ends++
        }
        const support=Math.max(up,down)/24
        const score=support-.024*Math.abs(offset)-.24*Math.abs(m)
        if(ends>=3&&support>=.5&&score>quality){
          best={m,b:start-m*a}
          quality=score
        }
      }
    }
    return best
  }
  const top=fit(x,y,u,false),bottom=fit(u,v,x,false)
  const left=fit(y,x,v,true),right=fit(v,u,y,true)
  if(!top||!bottom||!left||!right)return null
  function intersect(row,col){
    const a=(col.b+col.m*row.b)/(1-col.m*row.m)
    return [a/w,(row.m*a+row.b)/h]
  }
  const points=[intersect(top,left),intersect(top,right),intersect(bottom,right),intersect(bottom,left)]
  try{homography(points)}catch{return null}
  return points
}
