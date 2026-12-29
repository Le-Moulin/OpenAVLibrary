// SPDX-License-Identifier: Apache-2.0
// Normalized image edges, clockwise from the top left. The inverse warp
// maps output pixels to the source, so even strongly stretched areas fill.
export const fullFrame=()=>[[0,0],[1,0],[1,1],[0,1]]
export function homography(points){
  if(!Array.isArray(points)||points.length!==4||!points.every(p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&n>=0&&n<=1)))throw RangeError('coordinates')
  for(let i=0;i<4;i++){
    const [x,y]=points[i], [a,b]=points[(i+1)%4], [u,v]=points[(i+2)%4]
    if((a-x)*(v-y)-(b-y)*(u-x)<1e-7)throw RangeError('corners')
  }
  const [[x,y],[a,b],[c,d],[e,f]]=points
  const dx=x-a+c-e,dy=y-b+d-f
  const det=(a-c)*(f-d)-(e-c)*(b-d)
  const g=(dx*(f-d)-dy*(e-c))/det,h=(dy*(a-c)-dx*(b-d))/det
  return [a-x+g*a,e-x+h*e,x,b-y+g*b,f-y+h*f,y,g,h,1]
}
export function dimensions(width,height,longSide){
  if(![width,height,longSide].every(v=>Number.isFinite(v)&&v>0)||!Number.isInteger(longSide)||longSide>4096)throw RangeError('size')
  const scale=longSide/Math.max(width,height)
  const result=[Math.round(width*scale),Math.round(height*scale)]
  if(!result.every(n=>Number.isFinite(n)&&n>0))throw RangeError('ratio')
  return result
}
export function rectify(source,points,w,h){
  const [a,b,c,d,e,f,g,k]=homography(points)
  const {width:sw,height:sh,data}=source
  if(![sw,sh,w,h].every(n=>Number.isInteger(n)&&n>0)||Math.max(w,h)>4096||data.length!==sw*sh*4)throw RangeError('pixels')
  const out=new Uint8ClampedArray(w*h*4)
  for(let y=0;y<h;y++){
    const v=(y+.5)/h
    for(let x=0;x<w;x++){
      const u=(x+.5)/w, t=1/(g*u+k*v+1)
      const sx=Math.max(0,Math.min(sw-1,(a*u+b*v+c)*t*sw-.5))
      const sy=Math.max(0,Math.min(sh-1,(d*u+e*v+f)*t*sh-.5))
      const i=Math.floor(sx),j=Math.floor(sy),fx=sx-i,fy=sy-j
      const p=4*(i+j*sw),q=i<sw-1?p+4:p,r=j<sh-1?sw*4:0
      const offset=4*(x+y*w)
      for(let z=0;z<4;z++){
        out[offset+z]=(1-fy)*((1-fx)*data[p+z]+fx*data[q+z])+fy*((1-fx)*data[p+r+z]+fx*data[q+r+z])
      }
    }
  }
  return out
}
// Preview changes are provisional until the user applies the yellow outline.
export function previewState(corners,proposal,compareApplied,picking){
  const draft=!!proposal&&!compareApplied
  return {draft,points:draft?proposal:corners,pending:!!proposal||picking}
}
export function pngName(productId,revision,view){
  const stem=[productId||'panel',revision,view].filter(Boolean).join('-').replace(/[^a-zA-Z0-9._-]+/g,'_').replace(/^\.+/,'')
  return stem+'.png'
}
export function sidecar({productId,revision,view,author,sourceUrl,status,license,notes,source,corners,ratio,longSide,zones=[]}){
  if(!productId?.trim()||!['front','rear','other'].includes(view)||!['unknown','own','licensed','permission'].includes(status))throw RangeError('record')
  if(sourceUrl&&!/^https?:\/\//i.test(sourceUrl))throw RangeError('url')
  if(!zones.every(({x,y,width,height})=>[x,y,width,height].every(Number.isFinite)&&x>=0&&y>=0&&width>0&&height>0&&x+width<=1+1e-12&&y+height<=1+1e-12))throw RangeError('zones')
  const [width,height]=dimensions(...ratio,longSide)
  return {schema:'oavl.media.v1',productId:productId.trim(),revision,view,author,sourceUrl,rights:{status,license,notes},publicationApproved:false,
    source:{width:source.width,height:source.height},corners,outputToSource:homography(corners),ratio,output:{file:pngName(productId,revision,view),width,height},zones}
}
