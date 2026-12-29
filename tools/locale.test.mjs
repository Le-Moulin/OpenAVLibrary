import {test} from 'node:test'
import assert from 'node:assert/strict'
import {languages,preferences,withLanguage} from '../site/locale.mjs'
import {equipmentTerm,labels,t} from '../site/i18n.js'
test('language and market are independent and overridable',()=>{
 for (const [locale,lang,country] of [
   ['fr','fr',''],['fr-CA','fr','CA'],['en-FR','en','FR'],['fr-CH','fr',''],
   ['de-DE','de','DE'],['de-AT','de','AT'],['de-CH','de',''],['es-ES','es','ES'],
   ['es-MX','es',''],['es','es',''],['bad/locale','en','']
 ]) {
   assert.deepEqual(preferences(new URLSearchParams(),{},[locale,'en-US']),{lang,country})
 }
 assert.deepEqual(preferences(new URLSearchParams('lang=fr'),{language:'en',country:'CA'},['de-DE']),{lang:'fr',country:'CA'})
 assert.deepEqual(preferences(new URLSearchParams('lang=es&country=US'),{language:'fr',country:'CA'},['de-DE']),{lang:'es',country:'US'})
 assert.deepEqual(preferences(new URLSearchParams('lang=it&country=XX'),{language:'de'},['es-ES']),{lang:'de',country:'ES'})
 assert.deepEqual(preferences(new URLSearchParams(),{},['it-IT','es-ES']),{lang:'es',country:'IT'})
})
test('locale switches preserve route, calculator settings and market selection',()=>{
 const base='https://example.test/OpenAVLibrary/'
 const start=withLanguage('./index.html?country=CA#calculator/my-model?lens=some-lens&width=15.4','es',base)
 const next=withLanguage(start,'de')
 const url=new URL(next)
 assert.equal(url.pathname,'/OpenAVLibrary/index.html')
 assert.equal(url.search,'?country=CA&lang=de')
 assert.equal(url.hash,'#calculator/my-model?lens=some-lens&width=15.4')
 const handbook=withLanguage('./docs.html#models/envelopes','es',next)
 assert.equal(handbook,base+'docs.html?lang=es#models/envelopes')
})
test('every equipment interface label has four translations',()=>{
 assert.deepEqual(languages,['en','fr','es','de'])
 for(const [key,translations] of Object.entries(labels)){
   assert.equal(translations.length,languages.length,key)
   for(const lang of languages)assert.ok(t(key,lang).trim(),key+'/'+lang)
 }
 assert.equal(t('calcTitle','de'),'Projektionsrechner')
 assert.equal(t('calcTitle','es'),'Calculadora de proyección')
 assert.equal(t('calcTitle','fr'),'Calculateur de projection')
 assert.equal(t('calcTitle','en'),'Projection calculator')
 assert.equal(equipmentTerm('outdoor','de'),'Außenbereich')
 assert.equal(equipmentTerm('Laser phosphor','es'),'Láser de fósforo')
 assert.equal(equipmentTerm('ISO 21118','es'),'ISO 21118')
})
