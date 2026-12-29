import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync, readdirSync, existsSync} from 'node:fs'
import {chapters, languages, parse, search, tokens} from '../site/guide.mjs'
import {evaluate} from '../site/optics.mjs'

const root=new URL('../site/',import.meta.url)
const read=file=>readFileSync(new URL(file,root),'utf8')
const data=name=>JSON.parse(read('data/'+name+'.json'))
const ids=new Map([...data('hardware'),...data('accessories')].map(r=>[r.id,r]))
const books=Object.fromEntries(languages.map(lang=>[lang,Object.fromEntries(
  chapters.map(key=>[key,parse(read('guide/'+lang+'/'+key+'.md'))])
)]))

for(const [lang,book] of Object.entries(books)){
  test(lang+' chapter coverage, anchors, routes and examples',()=>{
    assert.deepEqual(readdirSync(new URL('guide/'+lang+'/',root)).filter(f=>f.endsWith('.md')).sort(),chapters.map(k=>k+'.md').sort())
    for(const [key,page] of Object.entries(book)){
      assert.deepEqual(page.sections.map(s=>s.id),books.en[key].sections.map(s=>s.id),key)
      for(const section of page.sections){
        assert.ok(section.blocks.length,key+'/'+section.id)
        for(const block of section.blocks){
          if(block.type==='code'){assert.ok(block.value.trim());continue}
          for(const row of [block.value].flat(3)){
            for(const {link} of tokens(row)){
              if(!link)continue
              if(link.startsWith('#')){
                const [k,id='']=link.slice(1).split('/')
                assert.ok(book[k]?.sections.some(s=>s.id===id),key+' '+link)
              }else if(link.startsWith('./')){
                const target=new URL(link,root)
                assert.ok(target.href.startsWith(root.href)&&existsSync(target),link)
                const id=target.hash.match(/^#(?:detail|calculator)\/([^?]+)/)?.[1]
                if(id)assert.ok(ids.has(id),id)
                const lens=new URLSearchParams(target.hash.split('?')[1]).get('lens')
                if(lens)assert.ok(ids.has(lens),lens)
              }else new URL(link)
            }
          }
        }
      }
    }
  })
}
test('search and Markdown safeguards',()=>{
  assert.ok(search(books.fr,'decentrement').some(s=>s.key==='calculator'))
  assert.ok(search(books.en,'lens shift').length)
  assert.ok(search(books.es,'proyeccion').some(s=>s.key==='calculator'))
  assert.ok(search(books.de,'objektiv').some(s=>s.key==='calculator'))
  assert.throws(()=>tokens('[a](javascript:alert)'))
  assert.throws(()=>parse('# Title\n## One {#id}\n## Two {#id}'))
  assert.throws(()=>parse('# Title\n~~~sh\ncommand'))
})
test('first lesson matches the shipping optics engine',()=>{
  const charts=data('optics')
  const model=(distance,efficiency=1)=>evaluate(ids.get('epson-eb-pu2213b'),ids.get('epson-elplu03s'),charts,{distance,width:8,efficiency})
  assert.equal(model(4.2).zoom,'fit')
  assert.equal(model(4.2).lux,282.5)
  assert.equal(model(4.2,0.8).lux,226)
  assert.ok(model(3.5).widthRange[1]<8)
  assert.ok(model(5).widthRange[0]>8)
})

test('all translations reproduce the English code examples by section',()=>{
  const snippets=page=>page.sections.map(s=>s.blocks.filter(b=>b.type==='code'))
  for(const [lang,book] of Object.entries(books)){
    for(const key of chapters)assert.deepEqual(snippets(book[key]),snippets(books.en[key]),
      lang+'/'+key+' — align the code fences and run node tools/sync-examples.mjs')
  }
})

test('localized route and tool tables agree with OpenAPI and tools/list',async()=>{
  const {createMcpHandler}=await import('../mcp/server.mjs')
  const call=createMcpHandler({hardware:data('hardware'),optics:data('optics'),accessories:data('accessories'),requireInitialization:false})
  const tools=call({jsonrpc:'2.0',id:1,method:'tools/list'}).result.tools
  const contract=JSON.parse(read('openapi.json'))
  const names=(chapter,id)=>{
    const section=chapter.sections.find(s=>s.id===id)
    const rows=section.blocks.find(b=>b.type==='table').value
    return rows.slice(1).map(row=>row[0].replaceAll('`','')).sort()
  }
  for(const [lang,book] of Object.entries(books)){
    assert.deepEqual(names(book.api,'routes'),Object.keys(contract.paths).sort(),lang+' HTTP routes')
    assert.deepEqual(names(book.mcp,'tools'),tools.map(t=>t.name).sort(),lang+' MCP tools')
  }
})

test('repository and API shortcuts resolve to handbook sections in every language',()=>{
  const docs=['README.md','CONTRIBUTING.md','server/README.md','edge/review.md',
    ...readdirSync(new URL('../docs/',root)).filter(f=>f.endsWith('.md')).map(f=>'docs/'+f)]
  function check(href,source){
    const u=new URL(href,'https://le-moulin.github.io/OpenAVLibrary/')
    if(!((u.origin==='https://le-moulin.github.io'&&u.pathname==='/OpenAVLibrary/docs.html')||(u.origin==='https://openavlibrary.org'&&u.pathname==='/docs')))return
    const [key,id='']=u.hash.slice(1).split('/')
    for(const [lang,book] of Object.entries(books)){
      assert.ok(book[key||chapters[0]]?.sections.some(s=>s.id===id),source+' '+lang+' '+href)
    }
  }
  for(const path of docs){
    const file=new URL('../'+path,root)
    for(const [,link] of readFileSync(file,'utf8').matchAll(/\]\(([^\s)]+)\)/g)){
      if(link.startsWith('http'))check(link,path)
      else assert.ok(existsSync(new URL(link,file)),path+' '+link)
    }
  }
  for(const [,href] of read('api.html').matchAll(/href="([^"]+)"/g))check(href,'api.html')
  check(JSON.parse(read('openapi.json')).externalDocs.url,'openapi.json')
})

test('the overview routes every language to all ten guides, including the original lesson',()=>{
  assert.equal(chapters[0],'overview')
  for(const [lang,book] of Object.entries(books)){
    const links=book.overview.sections.flatMap(s=>s.blocks.flatMap(b=>[b.value].flat(3).flatMap(tokens)))
      .filter(token=>token.link?.startsWith('#')).map(token=>token.link)
    assert.ok(links.includes('#start/try'),lang)
    for(const key of chapters.slice(1))assert.ok(links.some(link=>link.split('/')[0]==='#'+key),lang+' '+key)
  }
})
