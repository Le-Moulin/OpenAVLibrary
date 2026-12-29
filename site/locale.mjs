// Browser preferences are hints, not evidence of residency. No IP lookup or geolocation.
export const markets={AT:'EUR',BE:'EUR',CA:'CAD',DE:'EUR',ES:'EUR',FR:'EUR',IE:'EUR',IT:'EUR',LU:'EUR',NL:'EUR',PT:'EUR',US:'USD'}
const languageNames={en:'English',fr:'Français',es:'Español',de:'Deutsch'}
export const languages=Object.keys(languageNames)
const languageIndex={fr:0,en:1,es:2,de:3}
export const localString=(values,lang)=>values?.[languageIndex[lang]]??values?.[1]
export function preferences(query, saved, locales) {
  const hints=locales.map(tag=>{try{return new Intl.Locale(tag)}catch{return null}})
  const lang=[query.get('lang'),saved.language,...hints.map(v=>v?.language)].find(x=>languages.includes(x))||'en'
  // Never infer a country from a bare language or from a secondary browser preference.
  const country=[query.get('country'),saved.country,hints[0]?.region].find(x=>x&&Object.hasOwn(markets,x))||''
  return {lang,country}
}
export function localPreferences(){
  const saved={}
  try{saved.language=localStorage.getItem('openAVLanguage');saved.country=localStorage.getItem('openAVMarket')}catch{}
  return preferences(new URLSearchParams(location.search),saved,navigator.languages||[navigator.language])
}
export function withLanguage(href,lang,base){
  const url=new URL(href,base)
  url.searchParams.set('lang',lang)
  return url.href
}
export function mountLanguage(select,lang,onChange){
  if(!select.options.length){
    for(const code of languages){
      const option=new Option(languageNames[code],code)
      option.lang=code
      select.add(option)
    }
  }
  select.value=lang
  select.setAttribute('aria-label',localString(['Langue','Language','Idioma','Sprache'],lang))
  select.onchange=()=>{
    const next=select.value
    try{localStorage.setItem('openAVLanguage',next)}catch{}
    onChange(next,withLanguage(location.href,next))
  }
}
export const apiRoot=locationSafe()
function locationSafe(){
  if(typeof location==='undefined')return ''
  if(location.hostname==='openavlibrary.org')return 'https://api.openavlibrary.org'
  return location.hostname==='le-moulin.github.io'&&location.pathname.startsWith('/OpenAVLibrary/')?'https://oavl.moulin-club.workers.dev':''
}
