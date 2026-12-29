import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {exportData,pdfSheet,sheetPages,svgPlan,recordCSV,recordJSON} from '../site/sheet.mjs'
import {measure} from '../site/vector.mjs'
import {languages} from '../site/locale.mjs'
import {fittedLenses} from '../site/planning.mjs'
const read=name=>JSON.parse(readFileSync(new URL('../site/data/'+name+'.json',import.meta.url)))
const rows=read('hardware').concat(read('accessories'))
const db=new Map(rows.map(r=>[r.id,r]))
const charts=read('optics'),archives=read('archives'),wording=read('wording'),version=read('manifest').version
const make=(item,lang,lens)=>exportData(item,rows,charts,archives,lang,wording,lens,version)
test('every equipment sheet fits A4, with all four languages and all fitted options',()=>{
  for(const item of rows){
    for(const [lang,lens] of [...languages.map(l=>[l]),...fittedLenses(item).map(id=>['en',db.get(id)])]){
      const data=make(item,lang,lens)
      const pages=sheetPages(data)
      for(const page of pages){
        for(const op of page){
          assert.ok(op.x>=0&&op.y>=0&&op.x<595&&op.y<842,item.id)
          if(op.type==='text'){
            assert.ok(op.size>=7&&op.x+measure(op.value,op.size,op.bold)<=565,item.id+' '+op.value)
            assert.doesNotMatch(op.value,/\b(NaN|undefined|Infinity)\b/)
          }
          if(op.type==='line')assert.ok(op.x2>=0&&op.x2<=595&&op.y2>=0&&op.y2<=842,item.id)
        }
      }
      assert.ok(pages.flat().some(o=>o.href===item.url),item.id)
    }
  }
})
test('selected installation, linked sources and cross-reference offsets',()=>{
  const item=db.get('epson-eb-pu2213b')
  const d=make(item,'fr',db.get('epson-elplu03s'))
  const raw=Buffer.from(pdfSheet(d)).toString('latin1')
  assert.match(raw,/^%PDF-1.4/)
  assert.match(raw,/552 mm/)
  assert.match(raw,/11 300 lm/)
  assert.match(raw,/web.archive.org/)
  const offset=Number(raw.match(/startxref\n(\d+)/)[1])
  assert.equal(raw.slice(offset,offset+4),'xref')
  raw.slice(offset).split('\n').slice(3,3+Number(raw.slice(offset).split('\n')[1].split(' ')[1])-1)
    .forEach((row,i)=>assert.ok(raw.slice(Number(row.slice(0,10))).startsWith(i+1+' 0 obj')))
  assert.equal(JSON.parse(recordJSON(d)).fittedLens.id,'epson-elplu03s')
  assert.match(svgPlan(d),/ELPLU03S/)
  assert.equal(make(item,'en',db.get('epson-elplm15-pq')).lens,undefined)
})
test('missing dimensions, partial drawings and safe spreadsheet cells',()=>{
  const lens=make(db.get('norxe-n4'),'fr')
  assert.match(svgPlan(lens),/Cotes physiques absentes/)
  const partial=make(rows.find(r=>r.panelSize&&!r.size),'en')
  assert.match(svgPlan(partial),/Depth unknown/)
  partial.item={...partial.item,model:'=1+1',notes:'one "quote"'}
  assert.ok(recordCSV(partial).includes('"\'=1+1"'))
  assert.ok(recordCSV(partial).includes('"one ""quote"""'))
  assert.equal(JSON.parse(recordJSON(partial)).equipment.model,'=1+1')
})

test('mounted-only diagrams and exports name the host chassis and keep the original drawing link',()=>{
  const d=make(db.get('benq-ls1st4'),'fr')
  const view=svgPlan(d)
  assert.match(view,/LU9800/)
  assert.match(view,/872,5 mm/)
  assert.match(view,/285,2 mm/)
  assert.match(view,/démonté inconnue/)
  assert.equal(JSON.parse(recordJSON(d)).mountedCases[0].totalMm,872.5)
  assert.match(recordCSV(d),/mountedCases.0.extensionMm/)
  assert.match(Buffer.from(pdfSheet(d)).toString('latin1'),/LU9800_IG_EN_230414192456.pdf#page=20/)
})

test('undimensioned diagrams never imply a four-metre installation or select an optional lens',()=>{
 for(const item of rows.filter(r=>!r.size&&!r.panelSize)){
  const drawing=sheetPages(make(item,'en'))[0].filter(op=>op.type==='text'&&op.y>=128&&op.y<=328).map(op=>op.value)
  assert.ok(!drawing.includes('4 m'),item.id)
  if(item.lenses?.length)assert.ok(drawing.some(x=>x.startsWith('Select a compatible lens')),item.id)
  if(item.id==='emotn-n1')assert.ok(drawing.includes('1.25:1'))
 }
})
