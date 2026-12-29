// SPDX-License-Identifier: Apache-2.0
// Small vector vocabulary shared by the standalone PDF and SVG drawing.
const formats=['Helvetica','Helvetica-Bold']
// Standard PDF font advances in thousandths of an em, Windows-1252 order from 32.
const widths=[[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,761,556,761,222,556,333,1000,556,556,333,1000,667,333,1000,761,611,761,761,222,222,333,333,350,556,1000,333,1000,500,333,944,761,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500],[278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,761,556,761,278,556,500,1000,556,556,333,1000,667,333,1000,761,611,761,761,278,278,500,500,350,556,1000,333,1000,556,333,944,761,500,667,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,333,400,584,333,333,333,611,556,278,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,584,611,611,611,611,611,556,611,556]]
const special='€  ‚ƒ„…†‡ˆ‰Š‹Œ Ž  ‘ ’ “ ” • – — ˜ ™ š › œ  ž Ÿ'.replaceAll(' ','')
const cp=new Map(Array.from(special,(v,i)=>[v,[128,130,131,132,133,134,135,136,137,138,139,140,142,145,146,147,148,149,150,151,152,153,154,155,156,158,159][i]]))
export function plain(s){
  return String(s).replace(/[\s\u00a0\u202f]+/g,' ').replaceAll('″','"').replaceAll('≤','<=').replaceAll('≥','>=')
    .replaceAll('−','-').replaceAll('→','->').replaceAll('↗','+').trim()
}
const bytes=s=>Array.from(plain(s),ch=>cp.get(ch)??(ch.charCodeAt(0)<=255?ch.charCodeAt(0):63))
export function measure(s,size,bold=false){
  return bytes(s).reduce((a,c)=>a+(widths[Number(bold)][c-32]||600),0)*size/1000
}
export function wrap(s,max,size,bold=false){
  const lines=[]
  let line=''
  for(let word of plain(s).split(' ')){
    if(line&&measure(line+' '+word,size,bold)>max){lines.push(line);line=''}
    while(measure(word,size,bold)>max){
      let end=1
      while(end<word.length&&measure(word.slice(0,end+1),size,bold)<=max)end++
      lines.push(word.slice(0,end));word=word.slice(end)
    }
    line+=(line?' ':'')+word
  }
  if(line)lines.push(line)
  return lines
}
const round=n=>+n.toFixed(3)
const rgb=c=>c.match(/../g).map(h=>round(parseInt(h,16)/255)).join(' ')
const literal=s=>'('+bytes(s).map(c=>c===40||c===41||c===92?'\\'+String.fromCharCode(c):String.fromCharCode(c)).join('')+')'
function stream(ops,height){
  return ops.map(o=>{
    const col=rgb(o.c),x=round(o.x),y=round(height-o.y)
    if(o.type==='text')return `BT /F${o.bold?2:1} ${o.size} Tf ${col} rg ${x} ${y} Td ${literal(o.value)} Tj ET`
    if(o.type==='rect')return `${col} rg ${x} ${round(y-o.h)} ${round(o.w)} ${round(o.h)} re f`
    return `${col} RG ${o.weight} w ${x} ${y} m ${round(o.x2)} ${round(height-o.y2)} l S`
  }).join('\n')+'\n'
}
// One code unit per byte throughout, including stream lengths and xref offsets.
export function encodePDF(pages,title,lang){
  const objects=['','',...formats.map(font=>`<< /Type /Font /Subtype /Type1 /BaseFont /${font} /Encoding /WinAnsiEncoding >>`)]
  const add=body=>objects.push(body)
  const ids=pages.map(ops=>{
    const content=stream(ops,842)
    const id=add('<< /Length '+content.length+' >>\nstream\n'+content+'endstream')
    const links=ops.filter(o=>o.href&&/^https:\/\//.test(o.href)).map(o=>{
      const rect=[o.x,842-o.y-3,o.x+measure(o.value,o.size,o.bold),842-o.y+o.size].map(round)
      return add(`<< /Type /Annot /Subtype /Link /Rect [${rect.join(' ')}] /Border [0 0 0] /A << /S /URI /URI ${literal(new URL(o.href).href)} >> >>`)+' 0 R'
    })
    return add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${id} 0 R /Annots [${links.join(' ')}] >>`)+' 0 R'
  })
  objects[0]=`<< /Type /Catalog /Pages 2 0 R /Lang ${literal(lang)} >>`
  objects[1]=`<< /Type /Pages /Count ${ids.length} /Kids [${ids.join(' ')}] >>`
  const info=add(`<< /Title ${literal(title)} /Author (Open AV Library) >>`)
  let out='%PDF-1.4\n%\xE2\xE3\xCF\xD3\n',xref='0000000000 65535 f \n'
  objects.forEach((body,i)=>{
    xref+=String(out.length).padStart(10,'0')+' 00000 n \n'
    out+=(i+1)+' 0 obj\n'+body+'\nendobj\n'
  })
  const at=out.length
  out+=`xref\n0 ${objects.length+1}\n${xref}trailer\n<< /Size ${objects.length+1} /Root 1 0 R /Info ${info} 0 R >>\nstartxref\n${at}\n%%EOF\n`
  return Uint8Array.from(out,ch=>ch.charCodeAt(0))
}

const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
export function svg(ops,title,height=842){
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 595 '+height+'" font-family="Helvetica,Arial,sans-serif"><title>'+escape(title)+'</title>'+
    ops.map(o=>{
      const xy='x="'+round(o.x)+'" y="'+round(o.y)+'" fill="#'+o.c+'"'
      if(o.type==='rect')return `<rect ${xy} width="${round(o.w)}" height="${round(o.h)}"/>`
      if(o.type==='text')return `<text ${xy} font-size="${o.size}" font-weight="${o.bold?700:400}">${escape(plain(o.value))}</text>`
      return `<line x1="${round(o.x)}" y1="${round(o.y)}" x2="${round(o.x2)}" y2="${round(o.y2)}" stroke="#${o.c}" stroke-width="${o.weight}"/>`
    }).join('\n')+'</svg>'
}
