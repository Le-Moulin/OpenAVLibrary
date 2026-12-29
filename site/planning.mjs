// SPDX-License-Identifier: Apache-2.0
// Independent planning meshes. Build in mm and emit metres in the envelope frame.
import {compactModel,compactGLB,hasCompactModel} from './compact.mjs'
export {compactGLB as planningGLB}

const add=(a,b)=>a.map((v,i)=>v+b[i])
const sub=(a,b)=>a.map((v,i)=>v-b[i])
const mul=(a,k)=>a.map(v=>v*k)
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
const unit=v=>mul(v,1/Math.hypot(...v))
const black=[.023,.031,.042],edge=[.07,.09,.115],steel=[.48,.55,.63],trim=[.18,.21,.23]
function builder(){
  const points=[],normals=[],colors=[]
  function face(a,b,c,rgb){
    const n=unit(cross(sub(b,a),sub(c,a)))
    for(const v of [a,b,c]){
      points.push(...mul(v,.001));normals.push(...n);colors.push(...rgb)
    }
  }
  function extrude(lo,hi,color,caps=true){
    for(let i=0;i<lo.length;i++){
      const j=(i+1)%lo.length
      face(lo[i],lo[j],hi[j],color);face(lo[i],hi[j],hi[i],color)
      if(caps&&i>0&&j){face(lo[0],lo[j],lo[i],color);face(hi[0],hi[i],hi[j],color)}
    }
  }
  function rod(a,b,r,color,sides=12){
    const axis=unit(sub(b,a))
    const u=unit(cross(Math.abs(axis[1])<.9?[0,1,0]:[1,0,0],axis)),v=cross(axis,u)
    const ring=center=>Array.from({length:sides},(_,i)=>{
      const t=2*Math.PI*i/sides
      return add(center,add(mul(u,r*Math.cos(t)),mul(v,r*Math.sin(t))))
    })
    extrude(ring(a),ring(b),color)
  }
  function box(x,y,z,w,h,d,color,r=0){
    const profile=[]
    if(r>0){
      for(const [i,s,t] of [[0,1,1],[1,-1,1],[2,-1,-1],[3,1,-1]]){
        for(let j=0;j<=4;j++){
          const a=(i+j/4)*Math.PI/2
          profile.push([x+s*(w/2-r)+r*Math.cos(a),y+t*(h/2-r)+r*Math.sin(a),z])
        }
      }
    }else for(const [s,t] of [[1,1],[-1,1],[-1,-1],[1,-1]])profile.push([x+s*w/2,y+t*h/2,z])
    extrude(profile,profile.map(([u,v])=>[u,v,z+d]),color)
  }
  return {points,normals,colors,rod,box}
}

function truss({rod},item,[w,h,d]){
  const r=item.tubeDiameter*500
  const y=h/2-r,z=d-r
  const layout={
    square:[[-y,r],[y,r],[y,z],[-y,z]],
    triangle:[[-y,r],[y,d/2],[-y,z]],
    ladder:[[-y,d/2],[y,d/2]],
    tube:[[0,d/2]]
  }[item.section]
  if(!Array.isArray(layout)||!(r>0&&r<=Math.min(h,d)/2+.0001))return false
  for(const [u,v] of layout)rod([-w/2,u,v],[w/2,u,v],r,steel,24)
  const count=layout.length===2?1:layout.length
  if(layout.length===1)return true
  const brace=item.braceDiameter?item.braceDiameter*500:r/3
  const length=w-2*brace, bays=Math.min(36,Math.max(1,Math.round(length/Math.max(h,d))))
  for(let i=0;i<count;i++){
    const a=layout[i],b=layout[(i+1)%layout.length]
    for(const x of [-length/2,length/2])rod([x,...a],[x,...b],brace,steel)
    for(let j=0;j<bays;j++){
      const x=-length/2+length*j/bays
      const flip=(i+j)%2
      rod([x,...(flip?a:b)],[x+length/bays,...(flip?b:a)],brace,steel,8)
    }
  }
  return true
}

function cabinet({box},[w,h,d]){
  // Front surface remains at Z=0. Rear structure is illustrative.
  box(0,0,0,w,h,d*.27,black)
  const t=Math.min(18,w*.06,h*.06)
  for(const sign of [-1,1]){
    box(sign*(w-t)/2,0,d*.27,t,h,d*.51,edge)
    box(0,sign*(h-t)/2,d*.27,w-2*t,t,d*.51,edge)
    box(sign*w*.26,0,d*.27,t*.7,h-2*t,d*.40,trim)
    for(const side of [-1,1]){
      box(sign*(w/2-t),side*(h/2-t),d*.78,2*t,2*t,d*.22,trim,3)
    }
  }
  box(0,0,d*.27,w*.22,h*.87,d*.73,edge,6)
  for(const s of [-1,1])for(let i=0;i<10;i++)box(0,s*(h*.15+i*h*.024),d*.98,w*.16,h*.011,d*.02,black)
  box(0,0,d*.99,w*.15,h*.12,d*.01,black)
}

function projector({box,rod},item,[w,h,d],profile){
  const feet=item.geometryProfile.footHeight*1000
  const [x,y]=mul(item.geometryProfile.lensCenter,1000)
  const white=/w$/i.test(item.id)
  const rz=item.brand==='Panasonic'
  const shell=white?[.77,.8,.82]:[.052,.063,.078]
  const height=h-feet
  box(0,feet/2,1,w-4,height-4,d-1,black,16)
  box(0,feet/2,2,w,height,d-5,shell,18)
  box(0,feet/2,0,w-2,height-10,4,edge,15)
  for(const sign of [-1,1]){
    for(const z of (rz?[40.5,495.5]:[.14*d,.85*d])){
      rod([sign*(rz?221:w*.39),-h/2,z],[sign*(rz?221:w*.39),-h/2+feet+2,z],18,black,20)
      rod([sign*(rz?221:w*.39),-h/2,z],[sign*(rz?221:w*.39),-h/2+6,z],21,edge,20)
    }
    const cx=sign*w*.313
    box(cx,feet/2,.2,w*.294,height*.74,5,black)
    for(let k=0;k<15;k++)box(cx,feet/2+(k-7)*height*.047,0,w*.282,height*.016,2,trim)
    for(let k=0;k<28;k++)box(sign*(w/2-1),feet/2,d*(.15+k*.025),2,height*.65,d*.013,black)
  }
  box(0,feet/2,d-2,w*.75,height*.60,2,edge,6)
  for(let k=0;k<9;k++)box((k-4)*w*.074,feet/2,d-1,w*.052,height*.16,1,black)
  const r=profile.lensDiameter*500,f=profile.lensLength*1000
  const disk=(z0,z1,radius,rgb)=>rod([x,y,z0],[x,y,z1],radius,rgb,48)
  disk(-f*.72,1,r,black)
  disk(-f*.82,-f*.72,r*.98,trim)
  disk(-f*.94,-f*.82,r,edge)
  disk(-f*.99,-f*.94,r*.96,black)
  disk(-f*.995,-f*.99,r*.76,[.06,.16,.23])
  disk(-f,-f*.995,r*.57,[.018,.052,.095])
}

export function fittedLenses(item){
  if(item?.kind!=='projector'||!(item.brand==='Epson'||item.brand==='Christie'||/^panasonic-pt-rz[6-9]90l$/.test(item.id))||
     !['installation','touring'].includes(item.geometryProfile?.body)||
     !item.geometryProfile.lensCenter?.every(Number.isFinite)||item.geometryProfile.lensCenter.length!==2||
     !(item.geometryProfile.footHeight>0))return []
  return (item.lenses||[]).filter(id=>{
    const p=item.lensProfiles?.[id]
    return p?.lensLength>0&&p.lensDiameter>0&&!/^(?:epson-elpl(?:x|u06h)|panasonic-et-dle0(?:20|35)|christie-(?:ils1-0-37-1|ils4-hb-144-136101|gs-140-153100))/.test(id)
  })
}

// A detached barrel is independent of its documented projection from a given chassis.
function barrel({rod},[width,,depth]){
  const r=width/2
  const disk=(from,to,radius,color)=>rod([0,0,depth*from],[0,0,depth*to],r*radius,color,48)
  disk(0,.044,.74,[.022,.06,.12])
  disk(.005,.04,.89,[.08,.16,.22])
  disk(.01,.12,1,black)
  disk(.12,.14,.98,trim)
  disk(.14,.37,1,edge)
  disk(.37,.65,.92,black)
  disk(.65,.69,.95,trim)
  disk(.69,.87,.89,edge)
  disk(.87,.92,.93,steel)
  disk(.92,1,.71,black)
}

export function hasPlanningModel(item){
  if(!item?.checked||!(item.geometrySource||item.source||item.url)||item.size?.length!==3||
     !item.size.every(n=>Number.isFinite(n)&&n>0))return false
  if(item.kind==='truss')return ['tube','ladder','triangle','square'].includes(item.section)&&
    item.tubeDiameter>0&&item.tubeDiameter<=Math.min(item.size[1],item.size[2])
  if(item.kind==='lens')return item.lensDiameter===item.size[0]&&item.size[0]===item.size[1]
  return item.kind==='led'||hasCompactModel(item)||fittedLenses(item).length>0
}

export function planningModel(item,lensId){
  if(!hasPlanningModel(item))return null
  if(lensId&&item.kind!=='projector')return null
  const source=item.geometrySource||item.source||item.url
  const small=compactModel(item)
  if(small)return lensId?null:{...small,kind:'compact'}
  const dimensions=mul(item.size,1000)
  const b=builder()
  let front=0,lensSource,offsetY=0
  if(item.kind==='truss'){
    if(!truss(b,item,dimensions))return null
  }else if(item.kind==='led')cabinet(b,dimensions)
  else if(item.kind==='lens')barrel(b,dimensions)
  else if(item.kind==='projector'){
    const fits=fittedLenses(item)
    lensId??=fits[0]
    if(!fits.includes(lensId))return null
    const profile=item.lensProfiles[lensId]
    projector(b,item,dimensions,profile)
    front=profile.lensLength*1000
    dimensions[2]+=front
    const lensY=item.geometryProfile.lensCenter[1]*1000,radius=profile.lensDiameter*500
    const top=Math.max(dimensions[1]/2,lensY+radius),bottom=Math.min(-dimensions[1]/2,lensY-radius)
    dimensions[1]=top-bottom
    offsetY=(top+bottom)/2000
    lensSource=profile.source
  }else return null
  const {points,normals,colors}=b
  return {points,normals,colors,dimensions,front,offsetY,source,id:item.id,kind:item.kind,lensId,lensSource,
    lensCenter:lensId?item.geometryProfile.lensCenter:undefined,checked:item.checked}
}
