import {test} from 'node:test'
import assert from 'node:assert/strict'
import {preferences} from '../site/locale.mjs'
test('language and market are independent and overridable',()=>{
 for (const [locale,lang,country] of [['fr','fr',''],['fr-CA','fr','CA'],['en-FR','en','FR'],['fr-CH','fr',''],['de-DE','en','DE'],['bad/locale','en','']]) {
   assert.deepEqual(preferences(new URLSearchParams(),{},[locale,'en-US']),{lang,country})
 }
 assert.deepEqual(preferences(new URLSearchParams('lang=fr'),{language:'en',country:'CA'},['de-DE']),{lang:'fr',country:'CA'})
})
