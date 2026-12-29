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

  // Scan slopes in pixels at the far end. A fixed angular step can skip
  // a narrow seam by several pixels on long edges. Refine near the best fit.
  function fit(a,b,end,vertical){
    const stride=vertical?1:w,limit=vertical?w:h,length=end-a
    const radius=Math.min(8,Math.abs(length)*.2)
    let best=null,quality=0
    function test(offset,rise){
      const start=b+offset,finish=start+rise,m=rise/length
      if(Math.abs(offset)>radius||Math.abs(m)>.5||Math.min(start,finish)<1||Math.max(start,finish)>limit-1)return
      let up=0,down=0,startHits=0,endHits=0
      for(let i=0;i<32;i++){
        const t=(i+.5)/32
        const s=Math.floor(a+length*t),d=Math.round(start+rise*t)
        const k=vertical?d+s*w:s+d*w
        const step=d>=2&&d<=limit-2?stride:0
        const near=gray[k]-gray[k-stride]
        const far=gray[k+step]-gray[k-stride-step]
        if(Math.abs(far)<9)continue
        const vote=.5+.3*Math.min(1,Math.abs(near)/22)+.2*Math.min(1,Math.abs(far)/40)
        if(far>0)up+=vote
        else down+=vote
        if(i<5)startHits++
        if(i>=27)endHits++
      }
      const support=Math.max(up,down)/32
      const score=support-.04*Math.abs(offset)-.16*Math.abs(m)
      if(startHits>=2&&endHits>=2&&support>=.45&&score>quality){
        best={m,b:start-m*a,offset,rise}
        quality=score
      }
    }
    const step=Math.max(1,Math.abs(length)/120)
    for(let d=-Math.floor(radius);d<=radius;d++){
      for(let j=-60;j<=60;j++)test(d,j*step)
    }
    if(!best)return null
    const {offset,rise}=best
    for(let d=-2;d<=2;d++)for(let r=-Math.ceil(step);r<=Math.ceil(step);r++)test(offset+d,rise+r)
    return quality>=.32?best:null
  }
  const top=fit(x,y,u,false),bottom=fit(u,v,x,false)
  if(!top||!bottom)return null
  // Each end spans a different interval on an oblique panel.
  const at=(line,x)=>Math.min(h,Math.max(0,line.m*x+line.b))
  const low=at(bottom,x),high=at(top,u)
  if(low-y<6||v-high<6)return null
  const left=fit(y,x,low,true),right=fit(v,u,high,true)
  if(!left||!right)return null
  function intersect(row,col){
    const a=(col.b+col.m*row.b)/(1-col.m*row.m)
    return [a/w,(row.m*a+row.b)/h]
  }
  const points=[intersect(top,left),intersect(top,right),intersect(bottom,right),intersect(bottom,left)]
  try{homography(points)}catch{return null}
  return points
}
