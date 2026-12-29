import {test} from 'node:test'
import assert from 'node:assert/strict'
import {question,assistantButton} from '../site/assistant.mjs'
for(const lang of ['en','fr','es','de']){
 test('assistant handoff '+lang,()=>{
  const item={brand:'Epson',model:'EB-PU2213B',id:'epson-eb-pu2213b'}
  const calc={body:item.id,lens:'epson-elplu03s',width:15.4,distance:7.7,x:-2.5,y:1.75,mode:'1920x1200',orientation:'portrait',efficiency:80}
  const text=question(lang,{calc,item})
  const url=new URL(text.split('\n').at(-1))
  assert.equal(url.origin,'https://openavlibrary.org')
  assert.equal(url.searchParams.get('lang'),lang)
  const params=new URLSearchParams(url.hash.split('?')[1])
  for(const key of ['lens','width','distance','x','y','mode','orientation','efficiency'])assert.equal(params.get(key),String(calc[key]))
  assert.ok(question(lang,{filters:['WUXGA','Christie']}).includes('WUXGA · Christie'))
  assert.ok(question(lang,{item}).includes('/equipment/'+item.id))
  assert.ok(!question(lang,{calc:{...calc,distance:NaN},item}).includes('NaN'))
  assert.match(assistantButton(lang),/aria-haspopup="dialog"/)
 })
}
