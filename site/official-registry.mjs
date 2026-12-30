// SPDX-License-Identifier: Apache-2.0
// These records are external references. The photographs are not CC0 data.
const publishers={
 'artixium.com':['Artixium','artixium.com'],
 'www.digitalprojection.com':['Digital Projection','www.digitalprojection.com','digital-projection'],
 'www.fujifilm.com':['Fujifilm','asset.fujifilm.com'],
 'www.phocealight.fr':['Phocéa Media','www.phocealight.fr','phocea-media'],
 'theatrixx.com':['Theatrixx','theatrixx.com'],
 'docs.connect.panasonic.com':['Panasonic','docs.connect.panasonic.com'],
 'www.christiedigital.com':['Christie','www.christiedigital.com'],
 'www.epson.fr':['Epson','i8.amplience.net'],
 'www.viewsonic.com':['ViewSonic','www.viewsonic.com'],
 'au.optoma.com':['Optoma','region-resource.optoma.com'],
 'www.benq.com':['BenQ','image.benq.com']
}
function safe(value){
 if(typeof value!=='string'||value.length>1500||/["'<>\s\\]/.test(value))return
 try{
  const u=new URL(value)
  if(u.protocol==='https:'&&!u.port&&!u.username&&!u.password&&!u.hash)return u
 }catch{}
}
export function officialEntries(registry){
 const result=Object.create(null)
 const {records,excluded}=registry
 if(!excluded||!['ids','hosts','urls'].every(k=>Array.isArray(excluded[k])))return result
 const blocked=value=>!safe(value)||excluded.hosts.includes(safe(value).hostname)||excluded.urls.includes(value)
 for(const [id,r] of Object.entries(records)){
  if(!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)||excluded.ids.includes(id)||blocked(r?.source))continue
  const publisher=publishers[safe(r.source).hostname]
  if(!Array.isArray(publisher)||!id.startsWith((publisher[2]||publisher[0].toLowerCase())+'-')||!Array.isArray(r.urls))continue
  if(r.urls.some(url=>blocked(url)||safe(url).hostname!==publisher[1]))continue
  const urls=[...new Set(r.urls)].slice(0,2)
  if(urls.length)result[id]=[{official:true,source:r.source,publisher:publisher[0],series:r.series===true,urls}]
 }
 return result
}
