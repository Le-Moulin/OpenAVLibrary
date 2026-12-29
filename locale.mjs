// Browser preferences are hints, not evidence of residency. No IP lookup or geolocation.
export const markets={AT:'EUR',BE:'EUR',CA:'CAD',DE:'EUR',ES:'EUR',FR:'EUR',IE:'EUR',IT:'EUR',LU:'EUR',NL:'EUR',PT:'EUR',US:'USD'}
export function preferences(query, saved, locales) {
  const hints=locales.map(tag=>{try{return new Intl.Locale(tag)}catch{return null}})
  const lang=[query.get('lang'),saved.language,...hints.map(v=>v?.language)].find(x=>['en','fr'].includes(x))||'en'
  // Never infer France from bare "fr" or use a fallback language as a country.
  const country=[query.get('country'),saved.country,hints[0]?.region].find(x=>x&&Object.hasOwn(markets,x))||''
  return {lang,country}
}
export function localPreferences(){
  const saved={}
  try{saved.language=localStorage.getItem('openAVLanguage');saved.country=localStorage.getItem('openAVMarket')}catch{}
  return preferences(new URLSearchParams(location.search),saved,navigator.languages||[navigator.language])
}
export const apiRoot=locationSafe()
function locationSafe(){
  if(typeof location==='undefined')return ''
  return location.hostname==='le-moulin.github.io'&&location.pathname.startsWith('/OpenAVLibrary/')?'https://oavl.moulin-club.workers.dev':''
}
