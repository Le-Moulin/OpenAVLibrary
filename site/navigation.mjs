// SPDX-License-Identifier: Apache-2.0
import {t} from './i18n.js'
import {localPreferences,markets} from './locale.mjs'

const header=document.querySelector('header.top')
const home=header.dataset.section==='catalog'
header.innerHTML=`<div class="wrap top-inner">
  <a class="wordmark" aria-label="Open AV Library"><span class="mark" aria-hidden="true"></span><span>Open AV <strong>Library</strong></span></a>
  <nav id="navigation">
    <a data-nav="catalog"></a>
    <a data-nav="toolbox"></a>
    <a data-nav="developers"></a>
    <a data-nav="docs"></a>
  </nav>
  <div class="top-actions">
    <select class="lang" id="language"></select>
    <a class="button small outline contribute-nav" data-nav="contribute"><span aria-hidden="true">+</span> <span></span></a>
  </div>
</div>`

export function highlight(section){
  for(const a of header.querySelectorAll('[data-nav]')){
    if(a.dataset.nav===section)a.setAttribute('aria-current','page')
    else a.removeAttribute('aria-current')
  }
}

export function navigation(lang){
  const country=new URLSearchParams(location.search).get('country')
  function url(path){
    const target=new URL(path,document.baseURI)
    target.searchParams.set('lang',lang)
    if(country&&Object.hasOwn(markets,country))target.searchParams.set('country',country)
    return target.href
  }
  const links={
    catalog:home?'#catalog':url('./#catalog'),
    toolbox:url('./tools.html'),
    developers:url('./docs.html#data/integrate'),
    docs:url('./docs.html#overview'),
    contribute:home?'#contribute':url('./#contribute')
  }
  header.querySelector('.wordmark').href=links.catalog
  header.querySelector('nav').setAttribute('aria-label',t('navigation',lang))
  for(const a of header.querySelectorAll('[data-nav]')){
    const key=a.dataset.nav
    a.href=links[key]
    const label=a.querySelector('span:last-child')||a
    label.textContent=t(key,lang)
  }
}
navigation(localPreferences().lang)
highlight(header.dataset.section)
