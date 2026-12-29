// Markdown subset used by the handbook. Author HTML is always plain text.
export const chapters=['overview','start','catalog','calculator','models','market','contribute','data','api','mcp','hosting']
export {languages} from './locale.mjs'
export const normalize=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[-_/]/g,' ')
export function parse(text){
  const lines=text.replace(/\r/g,'').trim().split('\n')
  if(!lines[0].startsWith('# ')) throw Error('A title is required')
  const page={title:lines.shift().slice(2),sections:[{id:'',title:'',blocks:[]}]}
  let section=page.sections[0]
  for(let i=0;i<lines.length;i++){
    const line=lines[i].trim()
    if(!line)continue
    const h=line.match(/^## (.+) \{#([a-z0-9-]+)\}$/)
    if(h){
      if(page.sections.some(s=>s.id===h[2]))throw Error('Duplicate section '+h[2])
      section={title:h[1],id:h[2],blocks:[]}
      page.sections.push(section)
      continue
    }
    const add=(type,value,language)=>section.blocks.push({type,value,language})
    if(line.startsWith('~~~')||line.startsWith('```')){
      const code=[],end=line.slice(0,3)
      while(++i<lines.length&&lines[i].trim()!==end)code.push(lines[i])
      if(i===lines.length)throw Error('Unclosed code')
      add('code',code.join('\n'),line.slice(3).trim());continue
    }
    if(line.startsWith('|')){
      const rows=[]
      do{rows.push(lines[i].trim().slice(1,-1).split('|').map(v=>v.trim()))}
      while(lines[i+1]?.trim().startsWith('|')&&++i)
      if(!rows[1]?.every(c=>/^:?-+:?$/.test(c))||rows.some(r=>r.length!==rows[0].length))throw Error('Invalid table in '+section.id)
      rows.splice(1,1);add('table',rows);continue
    }
    const list=/^\d+\. /.test(line)?/^\d+\. /:line.startsWith('- ')?/^- /:null
    if(list){
      const values=[]
      do{values.push(lines[i].trim().replace(list,''))}
      while(list.test(lines[i+1]?.trim()||'')&&++i)
      add(line.startsWith('- ')?'ul':'ol',values);continue
    }
    if(line.startsWith('#'))throw Error('Missing stable heading ID: '+line)
    add('p',line)
  }
  return page
}
export function tokens(value){
  const parts=[]
  const re=/`([^`]+)`|\*\*(.+?)\*\*|\[([^\]]+)\]\(([^\s)]+)\)/g
  let start=0
  for(const match of value.matchAll(re)){
    const [all,code,bold,label,link]=match
    if(start<match.index)parts.push({text:value.slice(start,match.index)})
    if(link&&!link.startsWith('http://127.0.0.1:8080/')&&!/^(https:\/\/|#|\.\/[a-zA-Z0-9])/.test(link))throw Error('Invalid link')
    parts.push({type:link?'a':code?'code':'strong',text:label||code||bold,link})
    start=match.index+all.length
  }
  if(start<value.length)parts.push({text:value.slice(start)})
  return parts
}
export function search(book,query){
  const words=normalize(query).split(/\s+/).filter(Boolean)
  const hits=[]
  for(const [key,page] of Object.entries(book)){
    for(const s of page.sections){
      const title=normalize(s.title||page.title)
      const text=normalize(s.blocks.map(b=>b.value).flat(2).join(' '))
      if(words.every(w=>title.includes(w)||text.includes(w)))hits.push({key,id:s.id,
        score:words.reduce((n,w)=>n+Number(title.includes(w)),0),title:s.title||page.title})
    }
  }
  return hits.sort((a,b)=>b.score-a.score)
}
