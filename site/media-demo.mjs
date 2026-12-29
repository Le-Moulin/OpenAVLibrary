// SPDX-License-Identifier: Apache-2.0
// An invented two-unit front panel. No product drawing or external image.
const width=1536,height=612
const left=76,right=1306,topLeft=267,topRight=132,faceHeight=261,perspective=.26
export const demoCorners=()=>[
  [left/width,topLeft/height],[right/width,topRight/height],
  [right/width,(topRight+faceHeight/(1+perspective))/height],[left/width,(topLeft+faceHeight)/height]
]
function canvas(w,h){
  const element=document.createElement('canvas')
  element.width=w;element.height=h
  return element.getContext('2d')
}
function gradient(ctx,y,h,...colors){
  const g=ctx.createLinearGradient(0,y,0,y+h)
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
  return g
}
function panel(){
  const c=canvas(1629,300)
  function rect(x,y,w,h,style){
    c.fillStyle=style;c.fillRect(x,y,w,h)
  }
  function disk(x,y,r,style){
    c.fillStyle=style;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
  }
  function text(value,x,y,size,color='#e6edf2'){
    c.fillStyle=color;c.font='600 '+size+'px sans-serif';c.fillText(value,x,y)
  }
  const metal=(y,h)=>gradient(c,y,h,'#eff7ff','#626d77','#303a45','#b5c2cf')
  rect(0,0,1629,300,gradient(c,0,300,'#8894a0','#3d4955','#29323b','#202730','#10161c'))
  rect(0,5,1629,284,gradient(c,0,300,'#45505b','#303944','#1e2732'))
  for(let y=8;y<290;y+=3)rect(0,y,1629,1,'#ffffff08')
  for(const x of [30,1599]){
    rect(x+Math.sign(800-x)*30,0,2,300,'#18212c')
    for(const y of [42,150,258]){
      disk(x,y,15,metal(y-15,30));disk(x,y,12,'#121820')
    }
  }
  text('DEMO',94,83,43)
  text('02    /    AUDIO',96,112,17,'#85e8d6')
  for(let i=0;i<11;i++)rect(96+14*i,160,6,82,'#10151c')
  for(let i=0;i<4;i++){
    const x=363+i*183
    text('IN   0'+(i+1),x-30,55,18)
    rect(x-69,79,138,140,'#141a20')
    rect(x-66,82,132,133,gradient(c,80,140,'#606d78','#2b353f'))
    for(const d of [-53,53]){
      disk(x+d,149+d,8,metal(141+d,16));rect(x+d-5,148+d,10,2,'#19212b')
    }
    disk(x,149,58,metal(91,116));disk(x,149,51,'#10151b');disk(x,149,43,'#242c34')
    for(const [a,b] of [[-21,-9],[21,-9],[0,20]]){
      disk(x+a,149+b,10,'#a09880');disk(x+a,149+b,8,'#06080b')
    }
    rect(x-12,96,24,10,'#0e1114')
    disk(x,250,6,'#89e9c7')
  }
  rect(1073,75,184,147,'#0b1115')
  for(let n=0;n<4;n++)for(let j=0;j<12;j++){
    rect(1094+n*38,196-j*10,26,6,j>7+n%3?'#1e2d38':j>7?'#efb753':'#62dcca')
  }
  const x=1400,y=150
  disk(x,y,92,'#161c22');disk(x,y,78,metal(72,156));disk(x,y,71,'#293540')
  for(let j=0;j<=24;j++){
    const a=2.35+j*Math.PI/16
    disk(x+104*Math.cos(a),y+104*Math.sin(a),j%4?2:4,'#c7d4da')
  }
  rect(x-3,y-68,6,35,'#93f1db')
  text('LEVEL',1371,263,18)
  return c.canvas
}
export function demoImage(){
  const c=canvas(width,height)
  const poly=(points,color)=>{
    c.beginPath()
    for(const [x,y] of points)c.lineTo(x,y)
    c.closePath();c.fillStyle=color;c.fill()
  }
  c.fillStyle=gradient(c,0,height,'#dae1e7','#f2f5f7','#b8c2c9')
  c.fillRect(0,0,width,height)
  c.shadowBlur=42;c.shadowColor='#18212abf';c.shadowOffsetY=25
  poly([[78,420],[1450,208],[1450,244],[78,528]],'#333d48')
  c.shadowBlur=0;c.shadowColor='transparent'
  poly([[left,topLeft],[353,122],[1450,38],[right,topRight+1]],gradient(c,38,235,'#536371','#aab5bf','#626e79'))
  poly([[right-1,topRight],[1450,38],[1450,244],[right-1,336]],'#1b242c')
  for(let i=0;i<13;i++){
    const y=135+i*10
    poly([[1320,y],[1438,y-76],[1438,y-71],[1320,y+5]],'#0c1218')
  }
  const face=panel()
  // Vertical slices of a pinhole projection. Invert x = u(1+p)/(1+pu).
  for(let x=left;x<right;x++){
    const t=(x+.5-left)/(right-left),u=t/(1+perspective*(1-t))
    const y=topLeft+(topRight-topLeft)*t
    c.drawImage(face,Math.max(0,Math.min(face.width-1,face.width*u-.5)),0,1,face.height,x,y,1,faceHeight/(1+perspective*u))
  }
  return c.canvas
}
