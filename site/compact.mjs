// SPDX-License-Identifier: Apache-2.0
// Independent planning meshes. Epson EB-L890E series specifications, pp. 7 and 9.
// Datum: X centred, Y at the midpoint of the full height, Z=0 at the body front.
// Primary dimensions are in mm here. Styling, radii, controls and vents are schematic.
const ids = /^epson-eb-l(890e|895e|690e|890u|895u|790u|690u|690se|695se)$/
const unit=v=>{const n=Math.hypot(...v);return v.map(x=>x/n)}
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
const minus=(p,q)=>p.map((x,i)=>x-q[i])
export const hasCompactModel=item=>ids.test(item?.id)
export function compactModel(item){
  if(!hasCompactModel(item))return null
  const short=item.id.endsWith('se')
  const h=short?151:138, front=short?64:36, optic=78
  const points=[], normals=[], colors=[]
  function triangle(a,b,c,rgb){
    const norm=unit(cross(minus(b,a),minus(c,a)))
    for(const [x,y,z] of [a,b,c]){
      points.push(x/1000,(y-h/2)/1000,z/1000)
      normals.push(...norm)
      colors.push(...rgb)
    }
  }
  // Extrude a counter-clockwise profile. The three bases are right handed.
  function prism(profile,start,end,axis,rgb){
    function place([a,b],t){return axis===2?[a,b,t]:axis===1?[b,t,a]:[t,a,b]}
    const lo=profile.map(p=>place(p,start)),hi=profile.map(p=>place(p,end))
    for(let i=0;i<profile.length;i++){
      const j=(i+1)%profile.length
      triangle(lo[i],lo[j],hi[j],rgb);triangle(lo[i],hi[j],hi[i],rgb)
      if(i>0&&j){triangle(lo[0],lo[j],lo[i],rgb);triangle(hi[0],hi[i],hi[j],rgb)}
    }
  }
  function block(x,y,z,w,ht,d,color){
    prism([[x,y],[x+w,y],[x+w,y+ht],[x,y+ht]],z,z+d,2,color)
  }
  function disk(x,y,r,start,end,axis,color,n=48){
    prism(Array.from({length:n},(_,i)=>[x+r*Math.cos(i*2*Math.PI/n),y+r*Math.sin(i*2*Math.PI/n)]),start,end,axis,color)
  }
  const dark=[.036,.046,.062],rim=[.16,.19,.22],light=[.83,.85,.86]
  const shell=item.id.includes('895')||item.id.includes('695')?[.095,.108,.13]:light
  function caseBand(inset,a,b,color){
    const r=18,profile=[]
    for(let corner=0;corner<4;corner++){
      const z=corner===0||corner===3?304-inset-r:r+inset
      const x=corner<2?220-inset-r:-220+inset+r
      for(let j=0;j<=6;j++){
        const theta=Math.PI/2*(corner+j/6)
        profile.push([z+r*Math.cos(theta),x+r*Math.sin(theta)])
      }
    }
    prism(profile,a,b,1,color)
  }
  caseBand(7,14,24,rim)
  caseBand(1,24,125,shell)
  caseBand(2,125,127,rim)
  caseBand(0,127,134,shell)
  caseBand(10,134,137,shell)
  // Recessed front and side air paths and individual vanes.
  block(-200,32,.5,119,88,1,dark)
  for(let i=0;i<13;i++)block(-200,33+i*7,0,119,2,1.3,shell)
  for(const sign of [-1,1]){
    block(sign===1?218:-219.6,32,38,1.6,84,220,dark)
    for(let i=0;i<29;i++)block(sign===1?219:-220,32,38+i*7.7,1,84,2,shell)
    disk(268,sign*197,11,0,14,1,dark,24)
    disk(268,sign*197,15,2,7,1,rim,24)
    disk(49,sign*44,18,136,138,1,rim,24)
  }
  disk(36,-60,14,0,14,1,dark,24)
  // The lens front accounts for the complete 340 / 368 mm installed depth.
  const radius=short?73:50
  disk(0,optic,radius,-front*.53,4,2,dark)
  disk(0,optic,radius*.98,-front*.72,-front*.53,2,rim)
  disk(0,optic,radius*.93,-front*.91,-front*.72,2,dark)
  disk(0,optic,radius*.81,-front*.94,-front*.91,2,[.13,.24,.31])
  disk(0,optic,radius*.72,-front*.97,-front*.94,2,[.025,.092,.13])
  disk(0,optic,radius*.60,-front,-front*.97,2,[.012,.025,.048])
  block(-185,30,302.8,272,75,1.2,dark)
  for(let i=0;i<7;i++)block(-174+35*i,43,303.5,23,11,.5,rim)
  return {points,normals,colors,dimensions:[440,h,304+front],front,source:item.geometrySource,id:item.id}
}

export function compactGLB(mesh){
  const count=mesh.points.length/3,bytes=mesh.points.length*4
  const min=[Infinity,Infinity,Infinity],max=min.map(()=>-Infinity)
  mesh.points.forEach((v,i)=>{min[i%3]=Math.min(min[i%3],Math.fround(v));max[i%3]=Math.max(max[i%3],Math.fround(v))})
  const doc={asset:{version:'2.0',generator:'Open AV Library'},scene:0,scenes:[{nodes:[0]}],
    nodes:[{mesh:0,name:mesh.id,extras:{source:mesh.source,units:'m',bodyFrontZ:0,catalogId:mesh.id,kind:mesh.kind,lensId:mesh.lensId,lensSource:mesh.lensSource,detail:'Approximate planning geometry, not a mounting drawing'}}],
    meshes:[{primitives:[{attributes:{POSITION:0,NORMAL:1,COLOR_0:2},material:0}]}],
    materials:[{pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.72}}],
    buffers:[{byteLength:3*bytes}],
    bufferViews:[0,1,2].map(i=>({buffer:0,byteOffset:i*bytes,byteLength:bytes,target:34962})),
    accessors:[0,1,2].map(i=>({bufferView:i,componentType:5126,count,type:'VEC3',...(i?{}:{min,max})}))}
  if(mesh.lensCenter){
    doc.nodes[0].children=[1,2]
    doc.nodes[0].extras.checked=mesh.checked
    doc.nodes.push({name:'Lens centre at housing front',translation:[...mesh.lensCenter,0]},
      {name:'Lens front at nominal position',translation:[...mesh.lensCenter,-mesh.front/1000]})
  }
  const text=new TextEncoder().encode(JSON.stringify(doc)),len=Math.ceil(text.length/4)*4
  const raw=new Uint8Array(28+len+3*bytes),view=new DataView(raw.buffer)
  for(const [i,x] of [0x46546c67,2,raw.length,len,0x4e4f534a].entries())view.setUint32(4*i,x,true)
  raw.fill(32,20,20+len);raw.set(text,20)
  view.setUint32(20+len,3*bytes,true);view.setUint32(24+len,0x004e4942,true)
  for(const [i,values] of [mesh.points,mesh.normals,mesh.colors].entries()){
    values.forEach((x,j)=>view.setFloat32(28+len+i*bytes+j*4,x,true))
  }
  return raw
}

// Orthographic software rasterizer with a depth buffer, also on non-WebGL displays.
export function drawCompact(ctx,mesh,rotate,w,h,dpr){
  const {points,normals,colors,front}=mesh
  const image=ctx.createImageData(ctx.canvas.width,ctx.canvas.height)
  const {width:W,height:H,data}=image,zbuf=new Float32Array(W*H).fill(-Infinity)
  const [dx,dy,dz]=mesh.dimensions.map(value=>value/1000)
  const center=dz/2-front/1000
  const axes=[[dx,0,0],[0,dy,0],[0,0,dz]].map(rotate)
  const span=i=>axes.reduce((sum,v)=>sum+Math.abs(v[i]),0)
  const scale=Math.min((w-32)/span(0),(h-32)/span(1))*dpr
  function map(i){
    const [x,y,z]=rotate([points[i],points[i+1]-(mesh.offsetY||0),points[i+2]-center])
    return [W/2+x*scale,H/2-y*scale,z]
  }
  for(let i=0;i<points.length;i+=9){
    const [u,v,t]=rotate(normals.slice(i,i+3))
    if(t<=0)continue
    const [x,y,z]=map(i),[a,b,c]=map(i+3),[d,e,f]=map(i+6)
    const den=(b-e)*(x-d)+(d-a)*(y-e)
    if(Math.abs(den)<1e-8)continue
    const light=.25+.75*Math.max(0,-.35*u+.62*v+.65*t)
    const rgb=colors.slice(i,i+3).map(k=>255*Math.sqrt(k*light))
    const x0=Math.max(0,Math.floor(Math.min(x,a,d))),x1=Math.min(W-1,Math.ceil(Math.max(x,a,d)))
    const y0=Math.max(0,Math.floor(Math.min(y,b,e))),y1=Math.min(H-1,Math.ceil(Math.max(y,b,e)))
    for(let py=y0;py<=y1;py++)for(let px=x0;px<=x1;px++){
      const m=((b-e)*(px-d)+(d-a)*(py-e))/den,n=((e-y)*(px-d)+(x-d)*(py-e))/den
      const k=1-m-n
      if(m< -1e-6||n< -1e-6||k< -1e-6)continue
      const depth=m*z+n*c+k*f,j=py*W+px
      if(depth<zbuf[j])continue
      zbuf[j]=depth
      data[4*j]=rgb[0];data[4*j+1]=rgb[1];data[4*j+2]=rgb[2];data[4*j+3]=255
    }
  }
  ctx.putImageData(image,0,0)
}
