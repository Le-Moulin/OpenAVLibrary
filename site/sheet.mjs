// SPDX-License-Identifier: Apache-2.0
import {t} from './i18n.js'
import {localString} from './locale.mjs'
import {detailFields,mountedCases} from './record.mjs'
import {snapshot} from './archives.mjs'
import {fittedLenses} from './planning.mjs'
import {plain,measure,wrap,encodePDF,svg} from './vector.mjs'

const ink='14263A',blue='1759B7',muted='465D73',rule='CEDAE6',paper='F2F6FB',white='FFFFFF'
const text={
  sheet:['Fiche technique','Equipment sheet','Ficha técnica','Datenblatt'],
  views:['Encombrement · mm','Overall dimensions · mm','Dimensiones · mm','Abmessungen · mm'],
  front:['Face','Front','Frente','Vorderansicht'],
  side:['Profil','Side','Perfil','Seitenansicht'],
  top:['Dessus','Top','Planta','Draufsicht'],
  missing:['Profondeur non renseignée','Depth unknown','Profundidad desconocida','Tiefe unbekannt'],
  diagram:['Principe de projection','Projection diagram','Esquema de proyección','Projektionsschema'],
  ratio:['Rapport nominal','Nominal throw ratio','Relación de tiro nominal','Nenn-Projektionsverhältnis'],
  selectLens:['Choisir une optique compatible pour calculer le recul.','Select a compatible lens to calculate throw.','Elige un objetivo compatible para calcular la distancia.','Für die Abstandsberechnung ein passendes Objektiv wählen.'],
  noSize:['Cotes physiques absentes. Schéma de principe sans échelle.','No physical dimensions. Diagram not to scale.','Sin cotas físicas. Esquema sin escala.','Keine Gerätemaße. Schema nicht maßstabsgetreu.'],
  caution:['Schéma indicatif. Vérifier les cotes, dégagements et fixations sur le plan constructeur.','Planning diagram. Verify dimensions, clearances and mounts against the manufacturer drawing.','Esquema orientativo. Verifica medidas, espacios y anclajes en el plano del fabricante.','Planungsskizze. Maße, Freiräume und Befestigung anhand der Herstellerzeichnung prüfen.'],
  pair:['Objectif représenté','Lens shown','Objetivo mostrado','Dargestelltes Objektiv'],
  installed:['Profondeur équipée','Installed depth','Profundidad total','Gesamttiefe'],
  extension:['Saillie','Protrusion','Saliente','Überstand'],
  anchors:['Repères · X / Y / Z en mm','Markers · X / Y / Z in mm','Referencias · X / Y / Z en mm','Referenzpunkte · X / Y / Z in mm'],
  origin:['X et Y depuis le centre de la face avant, Z vers l’arrière.','X and Y from the front face centre, Z towards the rear.','X e Y desde el centro frontal, Z hacia atrás.','X und Y ab Mitte der Vorderseite, Z nach hinten.'],
  online:['Fiche en ligne','Online record','Ficha en línea','Online-Datenblatt'],
  others:['Matériel compatible','Compatible equipment','Equipos compatibles','Kompatible Geräte'],
  archive:['Archive','Archive','Archivo','Archiv'],
  fullFrame:['Décentrement en % de l’image entière. Vérifier la course combinée des axes.','Shift is a percentage of the full frame. Check the combined axis limits.','Desplazamiento en % de la imagen completa. Comprueba los límites combinados.','Lens Shift in % des Vollbilds. Kombinierte Achsgrenzen prüfen.'],
  bodySize:['Boîtier (L × H × P)','Housing (W × H × D)','Cuerpo (An × Al × P)','Gehäuse (B × H × T)'],
  scale:['Vues à échelles indépendantes','Views at independent scales','Vistas a escalas independientes','Ansichten in verschiedenen Maßstäben'],
  lensMass:['Masse de l’objectif','Lens mass','Peso del objetivo','Objektivgewicht'],
  lensWidth:['Diamètre de l’objectif','Lens diameter','Diámetro del objetivo','Objektivdurchmesser'],
  diagonal:['Diamètre des diagonales','Brace diameter','Diámetro de diagonales','Strebendurchmesser'],
  ratioLimit:['Rapport nominal','Nominal throw ratio','Relación nominal','Nennprojektionsverhältnis']
}
const make=(lang,key)=>localString(text[key],lang)??t(key,lang)
const name=item=>item.brand+' '+item.model
function pen(ops){
  const line=(x,y,x2,y2,c=rule,weight=.6)=>ops.push({type:'line',x,y,x2,y2,c,weight})
  const rect=(x,y,w,h,c)=>ops.push({type:'rect',x,y,w,h,c})
  const label=(x,y,value,size=10,c=ink,bold=false,max=520,align='left',href)=>{
    value=plain(value)
    size=Math.min(size,Math.floor(max*100/Math.max(.01,measure(value,1,bold)))/100)
    const width=measure(value,size,bold)
    x-=align==='right'?width:align==='center'?width/2:0
    ops.push({type:'text',x,y,value,size,c,bold,href})
  }
  return {line,rect,label}
}
function diagram(ops,item,fit,lang,cases){
  const {line,rect,label}=pen(ops),tr=k=>make(lang,k)
  const num=new Intl.NumberFormat(lang,{maximumFractionDigits:3,useGrouping:false}).format
  const size=item.size||item.panelSize
  rect(34,128,527,199,paper)
  if(!size&&cases.length){
    label(48,148,tr('mountedDims').toUpperCase(),9,blue,true,225)
    label(545,148,tr('installedDepth'),9,blue,true,223,'right')
    const shown=cases.slice(0,3)
    const scale=420/Math.max(...shown.map(m=>m.totalMm))
    shown.forEach((m,index)=>{
      const y=159+(index+.5)*141/shown.length
      const end=48+m.totalMm*scale,body=48+m.bodyMm*scale
      label(48,y-5,m.name,10,ink,true,275)
      label(545,y-5,num(m.totalMm)+' mm',11,ink,true,117,'right')
      rect(48,y,body-48,11,'B4C8DC')
      rect(body,y,m.extensionMm*scale,11,blue)
      label(545,y+22,tr('protrusion')+' +'+num(m.extensionMm)+' mm',9,blue,true,198,'right')
    })
    label(48,318,tr('noDetached'),9,muted,false,495)
    return
  }
  label(48,148,tr(size?'views':'diagram').toUpperCase(),9,blue,true,235)
  if(!size){
    if(item.lenses?.length){
      label(298,224,tr('selectLens'),12,ink,true,480,'center')
      label(298,248,item.lenses.length+' '+tr('lensList'),10,blue,true,480,'center')
      return
    }
    const [a,b]=item.throwRange
    const pos=r=>485-335*r/b
    label(545,148,tr('ratio'),10,muted,false,251,'right')
    line(485,174,485,280,ink,2)
    label(496,230,'1',11,ink,true)
    for(const r of new Set([b,a])){
      const x=pos(r)
      for(const y of [174,280])line(x,227,485,y,r===a?blue:muted,1)
      rect(x-20,219,16,16,ink);rect(x-5,223,5,8,blue)
    }
    line(60,227,480,227,muted,.4)
    label(298,299,(a===b?num(a):num(a)+' – '+num(b))+':1',13,blue,true,390,'center')
    label(48,318,tr('noSize'),9,muted,false,495)
    return
  }
  const [w,h,d]=size.map(m=>m*1000)
  const f=(fit?.lensLength||item.geometryProfile?.lensLength||0)*1000
  const center=item.geometryProfile?.lensCenter?.map(x=>x*1000)
  const diam=(fit?.lensDiameter||item.geometryProfile?.lensDiameter||item.geometryProfile?.estimatedLensDiameter||0)*1000
  const ext=d&&f>0?f:0
  const top=center&&diam?Math.max(h/2,center[1]+diam/2):h/2
  const bottom=center&&diam?Math.min(-h/2,center[1]-diam/2):-h/2
  const truss=item.kind==='truss'
  const box=(x,y,b,a,fill='E2EAF3')=>{
    rect(x,y,b,a,fill)
    line(x,y,x+b,y,ink,.9);line(x,y+a,x+b,y+a,ink,.9)
    line(x,y,x,y+a,ink,.9);line(x+b,y,x+b,y+a,ink,.9)
  }
  const circle=(cx,cy,r)=>{
    for(let i=0;i<36;i++){
      const a=i*Math.PI/18,b=(i+1)*Math.PI/18
      line(cx+r*Math.cos(a),cy+r*Math.sin(a),cx+r*Math.cos(b),cy+r*Math.sin(b),blue,.9)
    }
  }
  const view=(mid,cap,width,height,title,kind)=>{
    const scale=Math.min(cap/width,94/height)
    const a=width*scale,b=height*scale,x=mid-a/2,y=229-b/2
    label(mid,166,title,9,muted,true,cap,'center')
    const protrusion=ext*scale
    const bodyY=y+scale*(top-h/2)
    const axisY=y+scale*(top-(center?.[1]||0))
    if(kind==='side'&&ext){
      box(x+protrusion,bodyY,a-protrusion,h*scale)
      if(center&&diam)box(x,axisY-diam/2*scale,protrusion,diam*scale,'C3D9F5')
      else line(x,y,x,y+b,blue,.65)
    }else if(kind==='top'&&ext){
      box(x,y,a,b-protrusion)
      if(center&&diam)box(mid+(center[0]-diam/2)*scale,y+b-protrusion,diam*scale,protrusion,'C3D9F5')
      else line(x,y+b,x+a,y+b,blue,.65)
    }else if(kind==='front')box(x,bodyY,a,h*scale)
    else box(x,y,a,b)
    if(kind==='front'&&item.lensDiameter)circle(mid,229,item.lensDiameter*500*scale)
    if(kind==='front'&&center){
      const cx=mid+center[0]*scale,cy=axisY
      if(diam)circle(cx,cy,diam*scale/2)
      line(cx-6,cy,cx+6,cy,blue);line(cx,cy-6,cx,cy+6,blue)
    }
    if(kind==='front'&&item.kind==='led'&&item.resolution){
      const grid=item.resolution.join(' × ')+' px'
      if(measure(grid,8,true)<a-6&&b>12)label(mid,232,grid,8,blue,true,a-5,'center')
    }
    if(kind==='side'&&truss&&item.tubeDiameter){
      const r=item.tubeDiameter*scale*500
      const corners={square:[[r,r],[r,b-r],[a-r,r],[a-r,b-r]],triangle:[[r,b-r],[a-r,b-r],[a/2,r]],ladder:[[r,r],[r,b-r]],tube:[[r,r]]}
      for(const [u,v] of corners[item.section]||[])circle(x+u,y+v,r)
    }
    if(truss&&(kind==='front'&&item.section!=='tube'||kind==='top'&&item.section==='square')){
      const step=a/Math.max(1,Math.min(18,Math.round(width/height)))
      for(let j=0;j<Math.round(a/step);j++)line(x+j*step,y+(j%2?b:0),x+(j+1)*step,y+(j%2?0:b),muted,.65)
    }
    if(kind==='top'&&item.anchorPoints)for(const p of item.anchorPoints){
      circle(mid+p.position[0]*1000*scale,y+b-p.position[2]*1000*scale,2)
    }
    const dy=285
    for(const xx of [x,x+a]){
      line(xx,y+b+2,xx,dy+3,muted,.45)
      line(xx-2,dy+2,xx+2,dy-2,blue,.8)
    }
    line(x,dy,x+a,dy,blue)
    label(mid,298,num(width),9,blue,true,cap,'center')
    const dx=x-9
    for(const yy of [y,y+b]){
      line(dx-3,yy,x-2,yy,muted,.45)
      line(dx-2,yy+2,dx+2,yy-2,blue,.8)
    }
    line(dx,y,dx,y+b,blue)
    label(dx-3,229+3,num(height),8.5,blue,true,32,'right')
  }
  if(d){
    label(545,148,tr('scale'),9,muted,false,240,'right')
    view(147,131,w,top-bottom,tr('front'),'front')
    view(319,131,d+ext,top-bottom,tr('side'),'side')
    view(491,117,w,d+ext,tr('top'),'top')
  }else{
    view(295,302,w,h,tr('front'),'front')
    label(545,148,tr('missing'),9,muted,false,225,'right')
  }
  label(48,318,tr('caution'),9,muted,false,498)
}

export function sheetPages({item,lang='en',version='',main,other,notes,notesTitle='notes',sources=[],related=[],lens,base='https://openavlibrary.org/'}){
  const tr=k=>make(lang,k)
  if(!main||!other)({main,other}=detailFields(item,lang))
  const fit=lens&&item.lensProfiles?.[lens.id]
  const number=new Intl.NumberFormat(lang,{maximumFractionDigits:3}).format
  const pages=[]
  let page,y,draw
  const recordURL=id=>base==='https://openavlibrary.org/'?base+'equipment/'+id+'?lang='+lang:base+'?lang='+lang+'#detail/'+id
  function begin(){
    page=[];pages.push(page);draw=pen(page)
    draw.rect(34,27,17,17,blue)
    draw.rect(36,29,13,13,white)
    draw.rect(40,27,5,17,white)
    draw.rect(34,33,17,5,white)
    draw.rect(39,32,7,7,ink)
    draw.rect(40.5,33.5,4,4,white)
    draw.label(59,40,'Open AV Library',12,ink,true)
    draw.label(561,40,tr('sheet').toUpperCase(),9,blue,true,270,'right')
    draw.line(34,55,561,55,ink,1)
    draw.label(34,76,item.brand.toUpperCase()+'   /   '+tr(item.accessoryType||item.kind).toUpperCase(),9,muted,true,345)
    draw.label(561,76,tr('checked')+' '+item.checked,9,muted,false,178,'right')
    draw.label(34,108,item.model,25,ink,true,527)
    y=128
  }
  const room=h=>{if(y+h>779)begin()}
  function heading(title,need=25){
    room(need+28)
    draw.label(34,y+13,title,12,blue,true,524)
    draw.line(34,y+20,561,y+20,rule,.8)
    y+=23
  }
  function paragraph(content){
    const lines=wrap(content,524,10)
    room(lines.length*14+7)
    for(const line of lines){draw.label(34,y+11,line,10,ink);y+=14}
    y+=7
  }
  const rowHeight=(key,value)=>5+11*Math.max(wrap(key,192,9.5).length,wrap(value,305,9.5,true).length)
  function row(key,value,href,even=false){
    const left=wrap(key,192,9.5),right=wrap(value,305,9.5,true)
    const height=5+11*Math.max(left.length,right.length)
    room(height)
    if(even)draw.rect(34,y,527,height,'F5F8FC')
    left.forEach((v,i)=>draw.label(40,y+12+i*11,v,9.5,muted))
    right.forEach((v,i)=>draw.label(244,y+12+i*11,v,9.5,href?blue:ink,true,305,'left',href))
    y+=height
  }
  begin()
  const cases=mountedCases(item,related)
  diagram(page,item,fit,lang,cases)
  y=335
  const fields=[...other,...main].filter(([,v])=>v!=null&&v!=='')
  if(item.kind==='projector'&&fit&&lens.diagonalRange)fields.push(['diagonalRange',lens.diagonalRange.map(number).join(' – ')+' '+tr('inches')])
  if(item.kind==='projector'&&fit&&lens.throwDistance)fields.push(['throwDistance',lens.throwDistance.map(number).join(' – ')+' m'])
  for(const code of item.identifiers||[])fields.push([code.type.toUpperCase()+' · '+code.issuer+' · '+code.market,code.value])
  if(item.braceDiameter)fields.push(['diagonal',number(item.braceDiameter*1000)+' mm'])
  if((fit||item.geometryProfile?.lensLength)&&fields.some(([k])=>k==='size')){
    fields[fields.findIndex(([k])=>k==='size')]=['bodySize',other.find(([k])=>k==='size')[1]]
  }
  if(fit)fields.unshift(['pair',lens.model],['installed',number((item.size[2]+fit.lensLength)*1000)+' mm'],
      ['extension',number(fit.lensLength*1000)+' mm'],
      ...(fit.lensDiameter?[['lensWidth',number(fit.lensDiameter*1000)+' mm']]:[]),
      ...(fit.weight?[['lensMass',number(fit.weight)+' kg']]:[]),
      ...(lens.throwRange?[['ratioLimit',[...new Set(lens.throwRange)].map(number).join(' – ')+':1']]:[]),
      ...(fit.lumens?[['fluxPair',number(fit.lumens)+' lm']]:[]))
  if(!fit&&item.geometryProfile?.lensLength&&item.size)fields.unshift(['installed',number((item.size[2]+item.geometryProfile.lensLength)*1000)+' mm'])
  const shift=lens?lens.shiftRange:item.shiftRange
  if(shift&&!fields.some(([k])=>k==='shiftH')){
    for(const [key,start] of [['shiftH',0],['shiftV',2]])fields.push([key,shift.slice(start,start+2).map(v=>number(v*100)).join(' – ')+' %'])
  }
  for(const [i,[k,value]] of fields.entries()){
    if(!i||y+rowHeight(tr(k),value)>779)heading(tr('specs'),53)
    row(tr(k),value,k==='pair'?recordURL(lens.id):null,i%2===0)
  }
  y+=8
  if(shift&&!shift.every(v=>v===0))paragraph(tr('fullFrame'))
  if((lens||item).shiftMode==='none')paragraph(tr('calcFixedShift'))
  if(notes){
    heading(tr(notesTitle),wrap(notes,524,10).length*14+8)
    paragraph(notes)
  }
  const points=[...(item.anchorPoints||[])]
  if(item.geometryProfile?.lensCenter)points.unshift({name:tr('pickLens'),position:[...item.geometryProfile.lensCenter,0]})
  if(points.length){
    heading(tr('anchors'),Math.min(250,points.length*22+25))
    points.forEach((p,i)=>row(p.name,p.position.map(v=>number(v*1000)).join(' / '),null,i%2===0))
    paragraph(tr('origin'))
  }
  if(cases.length){
    heading(tr('mountedDims'),Math.min(3,cases.length)*20)
    for(const [i,m] of cases.entries()){
      const dimension=number(m.bodyMm)+' + '+number(m.extensionMm)+' = '+number(m.totalMm)+' mm'
      if(y+rowHeight(m.name,dimension)>779)heading(tr('mountedDims'))
      row(m.name,dimension,m.source,i%2===0)
    }
  }
  const links=new Set()
  const refs=sources.filter(([key,url])=>key!=='archive'&&url&&/^https:\/\//.test(url)&&!links.has(url)&&links.add(url))
  if(refs.length){
    heading(tr('sources'),refs.length*17)
    for(const [i,[k,url]] of refs.entries()){
      const u=new URL(url)
      const backup=sources.find(([key,copy])=>key==='archive'&&copy.endsWith(url))
      const sourceName=u.hostname+(u.hash.startsWith('#page=')?' · p. '+u.hash.slice(6):'')

      const sourceLines=wrap(tr(k),190,9.5)
      const height=17+(sourceLines.length-1)*11
      if(y+height>779)heading(tr('sources'))
      if(i%2===0)draw.rect(34,y,527,height,'F5F8FC')
      sourceLines.forEach((part,index)=>draw.label(40,y+12+11*index,part,9.5,muted,false,190))
      draw.label(244,y+12,sourceName,9.5,blue,true,backup?222:305,'left',url)
      if(backup)draw.label(554,y+12,tr('archive'),9,blue,false,76,'right',backup[1])
      y+=height
    }
  }
  if(related.length){
    y+=9
    const block=()=>heading(tr('others')+'   /   '+related.length,Math.min(3,related.length)*20)
    block()
    related.forEach((r,i)=>{
      const lens=item.kind==='lens'?item:r
      const pair=item.kind==='lens'?r.lensProfiles?.[item.id]:item.lensProfiles?.[r.id]
      const ratio=lens.kind==='lens'&&lens.throwRange
      const values=[ratio&&[...new Set(ratio)].map(number).join(' – ')+':1',pair?.lumens&&number(pair.lumens)+' lm',
        pair?.lensLength&&tr('extension')+' '+number(pair.lensLength*1000)+' mm'].filter(Boolean)
      const key=values.join('   /   ')||tr(r.accessoryType||r.kind)
      if(y+rowHeight(key,name(r))>779)block()
      row(key,name(r),recordURL(r.id),i%2===0)
    })
  }
  pages.forEach((ops,index)=>{
    const p=pen(ops)
    p.line(34,791,561,791,ink,.8)
    p.label(34,808,item.id,9,muted,false,302)
    p.label(438,808,tr('online'),9,blue,true,125,'right',recordURL(item.id))
    p.label(561,808,(index+1)+' / '+pages.length,9,ink,true,65,'right')
    p.label(34,824,'OAVL '+version+'   /   Le Moulin Computer Club',8,muted)
  })
  return pages
}

export function pdfSheet(data){
  return encodePDF(sheetPages(data),name(data.item)+' - OAVL',data.lang||'en')
}
export function svgPlan(data){
  const page=sheetPages(data)[0].filter(op=>op.y<=328)
  if(data.lens)pen(page).label(546,110,data.lens.model,10,blue,true,190,'right')
  return svg(page,name(data.item),337)
}

export function exportData(item,rows,charts={},archives={},lang='en',wording={},selected,version=''){
  const fields=detailFields(item,lang,wording)
  const lens=selected&&fittedLenses(item).includes(selected.id)?selected:undefined
  const related=rows.filter(r=>item.lenses?.includes(r.id)||r.lenses?.includes(item.id)||
    item.compatibleProjectors?.includes(r.id)||r.compatibleProjectors?.includes(item.id))
  const profile=item.lensProfiles?.[lens?.id]
  const candidate=charts[lens?.id||item.id]
  const chart=lens&&candidate?.bodies&&!candidate.bodies.includes(item.id)?undefined:candidate
  const references=[['product',item.url],['mediaSource',item.photoPage],...(item.identifiers||[]).map(c=>[c.type.toUpperCase()+' · '+c.issuer,c.source]),['geomSource',item.geometrySource],['specSource',item.source],
    ...(item.modelFiles||[]).map(f=>[f.format+' · '+t(f.scope,lang)+' · '+f.label,f.url]),
    [item.cadScope==='assembly'?'mountedPlan':'cadSource',item.cadUrl],['mountedPlan',item.mountSource],['matchingSource',item.compatibilitySource],['signalSource',item.inputSource],
    ['shiftSource',item.shiftSource],['pairSource',profile?.source],['shiftSource',profile?.shiftSource],
    ['pickLens',lens?.url],['chartSource',chart?.source]]
  const sources=[]
  for(const [k,url] of references){
    if(!url||!url.startsWith('https://'))continue
    sources.push([k,url])
    const copy=snapshot(url,archives)
    if(copy)sources.push(['archive',copy.href])
  }
  const en=item.notesEn??wording.en?.[item.notes]
  const native=lang==='fr'?item.notes:lang==='en'?en:wording[lang]?.[item.notes]
  return {item,lang,...fields,notes:native??en??item.notes,notesTitle:native?'notes':en?'notesEnglish':'originalNotes',
    related,sources,lens,chart,version}
}

export function recordJSON({item,lens,chart,related,sources,version}){
  return JSON.stringify({version,equipment:item,mountedCases:mountedCases(item,related),fittedLens:lens,chart,relatedIds:related.map(r=>r.id),
    sources:Object.fromEntries([...new Set(sources.map(([,url])=>url))].map(url=>[url,sources.filter(s=>s[1]===url).map(s=>s[0])]))},null,2)+'\n'
}

export function recordCSV(data){
  const quote=s=>{
    const v=String(s??'')
    return '"'+(typeof s==='string'&&/^\s*[=+@-]/.test(v)?"'":'')+v.replaceAll('"','""')+'"'
  }
  const rows=[['id','field','value']]
  function visit(key,value){
    if(value===undefined||value===null)return
    if(typeof value==='object'){
      for(const [k,v] of Object.entries(value))visit(key?key+'.'+k:k,v)
    }else rows.push([data.item.id,key,value])
  }
  visit('version',data.version)
  visit('equipment',data.item)
  visit('mountedCases',mountedCases(data.item,data.related))
  visit('fittedLens',data.lens)
  visit('chart',data.chart)
  visit('relatedIds',data.related.map(r=>r.id))
  return '\uFEFF'+rows.map(row=>row.map(quote).join(',')).join('\r\n')+'\r\n'
}

export function downloadSheet(format,data){
  const [write,type]={pdf:[pdfSheet,'application/pdf'],svg:[svgPlan,'image/svg+xml'],csv:[recordCSV,'text/csv'],json:[recordJSON,'application/json']}[format]
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([write(data)],{type}))
  a.download=['OAVL',data.item.id,data.lens?.id,data.lang].filter(Boolean).join('-')+'.'+format
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
