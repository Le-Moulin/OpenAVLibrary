// SPDX-License-Identifier: Apache-2.0
import {items,version,files} from './published.mjs'
const main='https://openavlibrary.org'
const shortcuts=new Set(['find','calculator','docs','prices','contribute','api','tools','rack','media','projects'])
const aliases=new Map([['/','/index.html'],['/find','/find.html'],['/calculator','/index.html'],['/contribute','/index.html'],['/prices','/market.html'],['/api','/api.html'],['/docs','/docs.html'],['/tools','/tools.html'],['/projects','/tools.html'],['/rack','/rack.html'],['/media','/media.html']])
const has=id=>Object.hasOwn(items,id)
function target(id){
  if(shortcuts.has(id))return '/'+id
  return !id?'/':has(id)?'/equipment/'+id:null
}
function error(status=404){
  return new Response(null,{status,headers:{'Cache-Control':'no-store',...(status===405?{Allow:'GET, HEAD'}:{})}})
}
export function portal(request,env){
  const u=new URL(request.url),p=u.pathname,h=u.hostname
  if(!['GET','HEAD'].includes(request.method))return error(405)
  if(h==='oavl.org'||h==='www.oavl.org'){
    const path=target(p.slice(1))
    if(!path)return error()
    const out=new URL(main+path)
    for(const [key,re] of [['lang',/^(en|fr|es|de)$/],['country',/^(AT|BE|CA|DE|ES|FR|IE|IT|LU|NL|PT|US)$/]]){
      const v=u.searchParams.get(key)
      if(v&&re.test(v))out.searchParams.set(key,v)
    }
    return new Response(null,{status:302,headers:{Location:out.href,'Referrer-Policy':'no-referrer','Cache-Control':'no-store'}})
  }
  if(h==='www.openavlibrary.org')return Response.redirect(main+p+u.search,301)
  if(h==='data.openavlibrary.org'){
    if(p==='/'||p==='/v1'||p==='/v1/')return Response.redirect(u.origin+'/v1/manifest.json',302)
    const release=p.match(/^\/releases\/(\d+\.\d+\.\d+)\/(data\.zip|SHA256SUMS\.txt)$/)
    if(release){
      const name=release[2]==='data.zip'?'OpenAVLibrary-'+release[1]+'-data.zip':release[2]
      return Response.redirect('https://github.com/Le-Moulin/OpenAVLibrary/releases/download/v'+release[1]+'/'+name,302)
    }
    if(!p.startsWith('/v1/')||!files.includes(p.slice(4)))return error()
    return asset(request,env,'/data/'+p.slice(4))
  }
  if(h!=='openavlibrary.org')return error()
  if(p==='/robots.txt')return new Response('User-agent: *\nAllow: /\nSitemap: '+main+'/sitemap.xml\n')
  if(p==='/sitemap.xml'){
    const pages=[...aliases.keys(),...Object.keys(items).map(target)]
    return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+pages.map(x=>'<url><loc>'+main+x+'</loc></url>').join('')+'</urlset>',{headers:{'Content-Type':'application/xml','Cache-Control':'public,max-age=900'}})
  }
  if(p.startsWith('/equipment/')){
    const id=p.slice(11)
    return has(id)?asset(request,env,'/index.html',p,id):error()
  }
  const route=aliases.get(p)
  if(!route&&!/^\/commons\/[A-Za-z0-9_-]+\.jpg$/.test(p)&&!/^\/[a-zA-Z0-9._/-]+\.(js|mjs|css|html|json|txt|md)$/.test(p))return error()
  const canonical=route?p:[...aliases].find(([,v])=>v===p)?.[0]
  return asset(request,env,route||p,canonical)
}
async function asset(request,env,path,canonical,id){
  const url=new URL(request.url)
  url.pathname=path;url.search=''
  const res=await env.ASSETS.fetch(new Request(url,{method:request.method}))
  if(!res.ok)return error(res.status===404?404:502)
  const headers=new Headers(res.headers)
  headers.set('X-Content-Type-Options','nosniff')
  headers.set('Referrer-Policy','no-referrer')
  headers.set('X-OAVL-Version',version)
  if(path.endsWith('.json'))headers.set('Access-Control-Allow-Origin','*')
  if(path.endsWith('.mjs'))headers.set('Content-Type','text/javascript; charset=utf-8')
  if(canonical){
    headers.set('Link','<'+main+canonical+'>; rel="canonical"')
    if(request.method==='GET'){
      let html=(await res.text()).replace('<head>','<head>'+(id?'<base href="/">':'')+'<link rel="canonical" href="'+main+canonical+'">')
      if(id)html=html.replace('<title>Open AV Library</title>',()=>'<title>'+items[id].replaceAll('&','&amp;').replaceAll('<','&lt;')+' · Open AV Library</title>')
      for(const key of ['content-length','content-encoding','etag','last-modified'])headers.delete(key)
      return new Response(html,{headers})
    }
  }
  return new Response(res.body,{headers})
}
export default {fetch:portal}
