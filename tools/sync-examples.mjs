// SPDX-License-Identifier: Apache-2.0
// Keep each translated Markdown file readable offline. Only replace existing fences.
import {readFileSync, writeFileSync} from 'node:fs'
import {chapters,languages,parse} from '../site/guide.mjs'

const file=(lang,key)=>new URL('../site/guide/'+lang+'/'+key+'.md',import.meta.url)
const changes=[]
for(const key of chapters){
  const source=parse(readFileSync(file('en',key),'utf8'))
  for(const lang of languages.filter(l=>l!=='en')){
    const target=file(lang,key)
    const original=readFileSync(target,'utf8')
    const translated=parse(original)
    const ids=page=>page.sections.map(s=>s.id).join('/')
    if(ids(translated)!==ids(source))throw Error('Align headings in '+lang+'/'+key)
    const lines=original.split('\n')
    let cursor=0
    for(const section of source.sections){
      const examples=s=>s?.blocks.filter(b=>b.type==='code')??[]
      const expected=examples(section)
      const actual=examples(translated.sections.find(s=>s.id===section.id))
      if(expected.length!==actual.length)throw Error('Align code blocks in '+lang+'/'+key+'#'+section.id)
      for(const block of expected){
        while(cursor<lines.length&&!/^(?:```|~~~)/.test(lines[cursor]))cursor++
        if(cursor===lines.length)throw Error('Missing opening fence in '+target)
        const fence=lines[cursor].slice(0,3)
        const end=lines.indexOf(fence,cursor+1)
        if(end===-1)throw Error('Missing closing fence in '+target)
        const replacement=[fence+block.language,...block.value.split('\n'),fence]
        lines.splice(cursor,end-cursor+1,...replacement)
        cursor+=replacement.length
      }
    }
    const result=lines.join('\n')
    if(result!==original)changes.push([target,result])
  }
}
for(const [target,result] of changes)writeFileSync(target,result)
console.log('Updated example blocks in '+changes.length+' translated files')
