function canvasContext(canvas) {
  const { width, height } = canvas.getBoundingClientRect()
  if (!(width && height)) return null
  const ratio = Math.min(2, window.devicePixelRatio || 1)
  canvas.width = Math.round(width * ratio)
  canvas.height = Math.round(height * ratio)
  const context = canvas.getContext('2d')
  context.scale(ratio, ratio)
  return { context, width, height }
}

// Scaled plan and elevation. The optical datum is at the vertex of each triangle.
export function paintCalc(canvas, calc, status, result) {
  const box=canvasContext(canvas)
  if(!box)return
  const {context:c,width:w,height:h}=box
  const fr=document.documentElement.lang==='fr'
  const fmt=new Intl.NumberFormat(fr?'fr':'en',{maximumFractionDigits:3})
  const dim=v=>fmt.format(v)+' m'
  const ok=status==='fit'&&result?.shift.status==='fit'
  const color=ok?'#155bc8':(status==='fit'&&result?.shift.status!=='outside'?'#506985':'#ad4b16')
  c.font='11px -apple-system, system-ui'
  if(!result?.height||!(calc.distance>0)){c.fillText('—',12,20);return}
  const extent=(len,s)=>len*(.5+Math.max(.5,Math.abs(s||0)))
  const limits=result.shift.limits
  const chartWidth=limits && w>=340 ? Math.min(w*.42,210) : 0
  const planWidth=w-chartWidth
  const scale=Math.min((planWidth-109)/calc.distance,(h/2-34)/Math.max(extent(calc.width,calc.x),extent(result.height,calc.y)))
  for(let i=0;i<2;i++){
    const length=i?result.height:calc.width
    const offset=(i?calc.y:calc.x)||0
    const a=length*(offset-.5),b=length*(offset+.5)
    const x=(planWidth-scale*calc.distance-27)/2,base=i*h/2
    const y=base+h/4+(Math.max(b,0)+Math.min(a,0))*scale/2
    const right=x+scale*calc.distance, t=y-b*scale,bt=y-a*scale
    const line=(x,y,x2,y2,stroke)=>{c.strokeStyle=stroke;c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke()}
    c.fillStyle='#414e5c';c.textAlign='left'
    c.fillText(i?(fr?'Coupe':'Side'):(fr?'Plan':'Top'),10,base+14)
    c.fillStyle=color+'16'
    c.beginPath();c.moveTo(x,y);c.lineTo(right,t);c.lineTo(right,bt);c.closePath();c.fill()
    line(x,y,right,t,color);line(x,y,right,bt,color)
    c.setLineDash([4,3]);line(x,y,right,y,'#8190a3');c.setLineDash([])
    c.fillStyle='#273542';c.fillRect(x-21,y-6,16,12);c.fillRect(x-5,y-3,5,6)
    c.fillStyle=color;c.fillRect(right-1.5,t,3,bt-t)
    c.fillText(dim(length),right+9,(t+bt)/2+4)
    if(!i){line(0,h/2,planWidth,h/2,'#d7dfe7');c.textAlign='center';c.fillText(dim(calc.distance),(x+right)/2,base+h/2-5)}
  }
  if(!chartWidth)return
  const [left,right,bottom,top]=limits
  const x=Number.isFinite(calc.x)?calc.x:0,y=Number.isFinite(calc.y)?calc.y:0
  const cx=w-chartWidth/2,cy=h/2
  const sx=(chartWidth-48)/2/Math.max(.01,-left,right,Math.abs(x))
  const sy=(h-84)/2/Math.max(.01,-bottom,top,Math.abs(y))
  const line=(a,b,u,v,ink)=>{c.strokeStyle=ink;c.beginPath();c.moveTo(a,b);c.lineTo(u,v);c.stroke()}
  c.textAlign='center';c.fillStyle='#414e5c'
  c.fillText(fr?'Décentrement':'Lens shift',cx,15)
  line(planWidth,0,planWidth,h,'#d7dfe7')
  line(cx,28,cx,h-32,'#a4b0ba')
  line(planWidth+12,cy,w-12,cy,'#a4b0ba')
  const e=result.shift.ends
  if(e){
    polygon(c,[[left,e[0]],[0,bottom],[right,e[0]],[right,e[1]],[0,top],[left,e[1]]].map(([a,b])=>[cx+sx*a,cy-sy*b]),'#597baf','#286ed218')
  }else{
    line(cx+sx*left,cy,cx+sx*right,cy,'#597baf')
    line(cx,cy-sy*bottom,cx,cy-sy*top,'#597baf')
  }
  c.fillStyle='#414e5c'
  c.fillText('H',w-10,cy-7);c.fillText('V',cx+9,33)
  c.fillText('H '+fmt.format(x*100)+' %    V '+fmt.format(y*100)+' %',cx,h-12)
  c.beginPath();c.arc(cx+sx*x,cy-sy*y,4.5,0,Math.PI*2);c.fillStyle=result.shift.status==='outside'?'#ac3d16':'#145ac8';c.fill()
}
function polygon(context,points,stroke,fill){
  context.beginPath()
  points.forEach(([x,y],i)=>i?context.lineTo(x,y):context.moveTo(x,y))
  context.closePath()
  context.fillStyle=fill
  context.fill()
  context.strokeStyle=stroke
  context.stroke()
}
