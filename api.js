import {localPreferences} from './locale.mjs'
const {lang}=localPreferences()
document.documentElement.lang=lang
if(lang==='fr')for(const e of document.querySelectorAll('[data-fr]'))e.textContent=e.dataset.fr
for(const a of document.querySelectorAll('a[href^="./docs.html"]')){
  const url=new URL(a.href)
  url.searchParams.set('lang',lang)
  a.href=url.href
}
