import {localPreferences} from './locale.mjs'
import {chapters,parse,search,tokens} from './guide.mjs'
import {evaluate} from './optics.mjs'

const $=id=>document.getElementById(id)
const repo='https://github.com/Le-Moulin/OpenAVLibrary'
const lang=localPreferences().lang
const t=(en,fr)=>lang==='fr'?fr:en
const titles={
  start:t('Quick start','Premiers pas'), catalog:'Catalogue',
  calculator:t('Projection calculator','Calculateur de projection'),
  models:t('3D models & mounting','Modèles 3D et accroches'),
  market:t('Price indices','Indices de prix'), contribute:t('Contributions','Contributions'),
  data:t('Data & units','Données et unités'), api:'API HTTP', mcp:t('MCP connections','Connexions MCP'),
  hosting:t('Self-hosting','Auto-hébergement')
}
const sections={start:t('Using OAVL','Utiliser OAVL'),market:t('Community','Communauté'),data:t('Integration','Intégration')}
const groups={}
const node=(tag,value,cls)=>{
  const e=document.createElement(tag)
  if(value!==undefined)e.textContent=value
  if(cls)e.className=cls
  return e
}
function link(text,href){
  const a=node('a',text)
  if(href.startsWith('./')&&href.includes('.html')){
    const u=new URL(href,location.href)
    u.searchParams.set('lang',lang)
    a.href=u.href
  }else a.href=href
  return a
}
function action(text,click){
  const b=node('button',text)
  b.type='button'
  b.onclick=click
  return b
}
function copyButton(value,label){
  return action(label,async e=>{
    const b=e.currentTarget
    try{
      await navigator.clipboard.writeText(value())
      b.textContent=t('Copied','Copié')
      setTimeout(()=>b.textContent=label,1700)
    }catch{window.prompt(t('Copy this text','Copiez ce texte'),value())}
  })
}
function inline(e,text){
  for(const token of tokens(text)){
    if(token.link)e.append(link(token.text,token.link))
    else if(token.type)e.append(node(token.type,token.text))
    else e.append(token.text)
  }
  return e
}
function block({type,value,language}){
  if(type==='p')return inline(node('p'),value)
  if(type==='code'){
    const outer=node('div',undefined,'snippet'),head=node('header'),pre=node('pre')
    head.append(node('span',language||'Text'),copyButton(()=>value,t('Copy','Copier')))
    pre.tabIndex=0
    pre.append(node('code',value))
    outer.append(head,pre)
    return outer
  }
  if(type==='table'){
    const wrap=node('div',undefined,'tabular'),table=node('table')
    wrap.tabIndex=0
    wrap.setAttribute('role','region')
    wrap.setAttribute('aria-label',value[0].join(' · '))
    const head=table.createTHead(),body=table.createTBody()
    value.forEach((row,i)=>{
      const tr=(i?body:head).insertRow()
      for(const cell of row){
        const td=inline(node(i?'td':'th'),cell)
        if(!i)td.scope='col'
        tr.append(td)
      }
    })
    wrap.append(table)
    return wrap
  }
  const ul=node(type)
  for(const text of value)ul.append(inline(node('li'),text))
  return ul
}
function shell(){
  document.documentElement.lang=lang
  $('language').textContent=t('FR','EN')
  $('language').setAttribute('aria-label',t('Lire en français','Read in English'))
  $('language').onclick=()=>{
    const u=new URL(location.href), next=t('fr','en')
    u.searchParams.set('lang',next)
    try{localStorage.setItem('openAVLanguage',next)}catch{}
    location.assign(u.href)
  }
  $('skip').textContent=t('Skip to content','Aller au contenu')
  $('skip').onclick=e=>{e.preventDefault();$('article').focus()}
  $('market').textContent=t('Prices','Prix')
  $('calc').textContent=t('Calculator','Calculateur')
  $('contribute').textContent=t('+ Contribute','+ Contribuer')
  $('navigation').setAttribute('aria-label',t('Main navigation','Navigation principale'))
  for(const a of document.querySelectorAll('.top a[href^="./"]')){
    const u=new URL(a.href);u.searchParams.set('lang',lang);a.href=u.href
  }
  $('filter').placeholder=t('Search the guide','Rechercher')
  $('filter').setAttribute('aria-label',t('Search documentation','Rechercher dans la documentation'))
  $('menu').textContent=t('Chapters','Chapitres')
  $('menu').onclick=()=>{clearSearch();toggle($('menu').getAttribute('aria-expanded')!=='true')}
  $('chapters').setAttribute('aria-label',t('Chapters','Chapitres'))
  let group
  for(const key of chapters){
    if(sections[key]){
      group=sections[key]
      $('chapters').append(node('h2',group))
    }
    groups[key]=group
    $('chapters').append(link(titles[key],'#'+key))
  }
  const extra=node('div',undefined,'repo')
  extra.append(link('GitHub ↗',repo),link('OpenAPI 3.1 ↗','./openapi.json'),link(t('Offline downloads ↗','Téléchargements ↗'),repo+'/releases'))
  $('chapters').append(extra)
}
function toggle(open){$('menu').setAttribute('aria-expanded',String(open))}
let book={},current,observer
function clearSearch(){
  $('filter').value=''
  $('hits').hidden=true
  $('hits').replaceChildren()
  $('chapters').hidden=false
  $('feedback').textContent=''
}
function results(){
  const q=$('filter').value.trim()
  if(!q)return clearSearch()
  toggle(false)
  const hits=$('hits')
  hits.replaceChildren()
  hits.hidden=false
  $('chapters').hidden=true
  const matches=search(book,q)
  $('feedback').textContent=matches.length+t(' results',' résultats')
  if(!matches.length)hits.append(node('p',t('No results. Try a model or a shorter term.','Aucun résultat. Essayez un modèle ou un terme plus court.')))
  for(const {key,id,title} of matches){
    const a=link(title,'#'+key+(id?'/'+id:''))
    a.prepend(node('small',titles[key]))
    hits.append(a)
  }
}
function selectSection(){
  const y=window.scrollY
  const headings=[...$('article').querySelectorAll('h2')]
  let focus=headings.filter(e=>e.getBoundingClientRect().top<=100).at(-1)||headings[0]
  if(y>0 && window.innerHeight+y>=document.documentElement.scrollHeight-4)focus=headings.at(-1)
  for(const a of $('toc').querySelectorAll('a')){
    if(a.hash==='#'+focus?.id)a.setAttribute('aria-current','location')
    else a.removeAttribute('aria-current')
  }
}
function render(focus=false){
  const [slug,section]=location.hash.slice(1).split('/')
  const key=chapters.includes(slug)?slug:'start'
  const page=book[key]
  clearSearch();toggle(false)
  if(!page)return
  const main=$('article'),toc=$('toc')
  if(current!==key){
    observer?.disconnect()
    main.replaceChildren();toc.replaceChildren(node('h2',t('On this page','Sur cette page')))
    const trail=node('div',undefined,'trail')
    trail.append(node('span','Documentation / '+groups[key]),copyButton(()=>location.href,t('Copy link','Copier le lien')))
    main.append(trail,node('h1',page.title))
    document.title=page.title+' · Open AV Library'
    for(const s of page.sections){
      if(s.id){
        const heading=node('h2')
        heading.id=key+'/'+s.id
        heading.tabIndex=-1
        heading.append(link(s.title,'#'+heading.id))
        main.append(heading)
        toc.append(link(s.title,'#'+heading.id))
        if(heading.id==='start/try')example(main)
      }
      for(const b of s.blocks)main.append(block(b))
    }
    const nav=node('div',undefined,'bottom-links'),i=chapters.indexOf(key)
    if(i>0)nav.append(link('← '+titles[chapters[i-1]],'#'+chapters[i-1]))
    if(i<chapters.length-1)nav.append(link(titles[chapters[i+1]]+' →','#'+chapters[i+1]))
    const source=node('div',undefined,'source')
    const path='/main/site/guide/'+lang+'/'+key+'.md'
    source.append(link(t('View source on GitHub','Source sur GitHub')+' ↗',repo+'/blob'+path),' · ', link(t('Suggest an edit','Proposer une modification')+' ↗',repo+'/edit'+path))
    main.append(nav,source)
    for(const a of $('chapters').querySelectorAll('a')){
      if(a.hash==='#'+key)a.setAttribute('aria-current','page')
      else a.removeAttribute('aria-current')
    }
    current=key
    observer=new ResizeObserver(selectSection)
    observer.observe(main)
  }
  const h=$(key+'/'+section)
  if(focus)(h||main).focus({preventScroll:true})
  if(h)h.scrollIntoView()
  else if(focus)window.scrollTo(0,0)
  selectSection()
}
function example(main){
  const outer=node('div',undefined,'example')
  main.append(outer)
  outer.innerHTML=`<label for="distance"><strong>Epson EB-PU2213B · ELPLU03S</strong><output for="distance" id="reading"></output></label>
    <svg viewBox="0 0 540 135" aria-hidden="true">

      <path id="ray" stroke="#1658bd" fill="#d9e8fb"/>
      <g id="device" fill="#243340"><rect x="-45" y="-13" width="38" height="26" rx="3"/><rect x="-7" y="-6" width="7" height="12" rx="1"/><path d="M-39-5h10m-10 5h10m-10 5h10" stroke="white"/></g>
      <path stroke="#203441" stroke-width="4" d="M148 24v88"/>
      <g fill="#33485c" font-size="16"><text x="158" y="73">8 m</text><text x="368" y="98" text-anchor="middle" id="interval"/></g>
      <g fill="#425b76" font-size="15" text-anchor="middle"><text x="368" y="39">${t('Throw range','Plage de recul')}</text></g>
      <path d="M225 64H510" stroke="#d7dee6" stroke-width="4"/><path id="allowed" stroke="#13754d" stroke-width="5"/><circle id="pin" r="5" cy="64" fill="#182739"/>
    </svg>
    <input type="range" id="distance" min="3" max="5.5" step=".05" value="4.2" disabled>
    <div class="estimate"><b role="status" id="verdict"></b><a id="open-example"></a></div>`
  const distance=outer.querySelector('input')
  distance.setAttribute('aria-label',t('Throw distance in metres','Recul en mètres'))
  const a=outer.querySelector('a')
  a.textContent=t('Open in calculator →','Ouvrir dans le calculateur →')
  const launch=()=>{a.href='./index.html?lang='+lang+'#calculator/epson-eb-pu2213b?lens=epson-elplu03s&width=8&distance='+distance.value+'&x=0&y=0&efficiency=100'}
  launch()
  const at=v=>225+(v-3)*114
  const m=v=>new Intl.NumberFormat(lang,{minimumFractionDigits:2,maximumFractionDigits:3}).format(v)+' m'
  Promise.all(['hardware','optics'].map(async name=>(await fetch('./data/'+name+'.json')).json())).then(([items,charts])=>{
    if(!outer.isConnected)return
    const db=new Map(items.map(item=>[item.id,item]))
    const check=()=>{
      const d=distance.valueAsNumber
      const result=evaluate(db.get('epson-eb-pu2213b'),db.get('epson-elplu03s'),charts,{width:8,distance:d})
      const [min,max]=result.distanceRange
      const x=148-11*d
      const dy=5.5*Math.min(result.widthRange[1],Math.max(8,result.widthRange[0]))
      $('device').setAttribute('transform','translate('+x+' 68)')
      $('ray').setAttribute('d','M'+x+' 68L148 '+(68-dy)+'V'+(68+dy)+'Z')
      $('allowed').setAttribute('d','M'+at(min)+' 64H'+at(max))
      $('pin').setAttribute('cx',at(d))
      $('reading').textContent=t('Throw ','Recul ')+m(d)
      $('interval').textContent=m(min)+' – '+m(max)
      const valid=result.zoom==='fit'
      $('verdict').dataset.invalid=String(!valid)
      $('verdict').textContent=valid?t('Within range','Dans la plage'):d<min?t('Too close','Recul trop court'):t('Too far','Recul trop long')
      distance.setAttribute('aria-valuetext',m(d)+', '+$('verdict').textContent)
      launch()
    }
    distance.disabled=false;distance.oninput=check;check()
  }).catch(()=>outer.remove())
}
shell()
$('filter').oninput=results
document.addEventListener('keydown',e=>{
  if((e.key==='/'&&!e.target.matches('input,textarea')&&!e.ctrlKey&&!e.metaKey)||(e.key.toLowerCase()==='k'&&(e.ctrlKey||e.metaKey))){
    e.preventDefault();window.scrollTo(0,0);$('filter').focus();$('filter').select()
  }
  if(e.key==='Escape'){clearSearch();toggle(false);$('filter').focus()}
  if(e.target===$('filter')&&e.key==='Enter')$('hits').querySelector('a')?.click()
  if(['ArrowDown','ArrowUp'].includes(e.key)&&(e.target===$('filter')||$('hits').contains(e.target))){
    const list=[$('filter'),...$('hits').querySelectorAll('a')]
    e.preventDefault();list[(list.indexOf(e.target)+(e.key==='ArrowDown'?1:-1)+list.length)%list.length].focus()
  }
})
document.addEventListener('click',e=>{
  const a=e.target.closest('a[href^="#"]')
  if(a&&a.hash===location.hash){e.preventDefault();render(true)}
})
window.addEventListener('hashchange',()=>render(true))
window.addEventListener('scroll',selectSection,{passive:true})
try{
  book=Object.fromEntries(await Promise.all(chapters.map(async key=>{
    const r=await fetch('./guide/'+lang+'/'+key+'.md')
    if(!r.ok)throw Error(key)
    return [key,parse(await r.text())]
  })))
  render()
}catch(e){
  console.error(e)
  $('article').replaceChildren(link(t('Read the source on GitHub','Lire la source sur GitHub'),repo+'/tree/main/site/guide/'+lang))
}
