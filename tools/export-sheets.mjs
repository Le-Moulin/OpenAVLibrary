// SPDX-License-Identifier: Apache-2.0
// Usage: node tools/export-sheets.mjs <en|fr|es|de> <new directory>
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {languages} from '../site/locale.mjs'
import {exportData,pdfSheet} from '../site/sheet.mjs'
const [lang,dir]=process.argv.slice(2)
if(!languages.includes(lang)||!dir)throw Error('Expected language (en, fr, es, de) and a new output directory')
const read=name=>JSON.parse(readFileSync(new URL('../site/data/'+name+'.json',import.meta.url)))
const rows=read('hardware').concat(read('accessories'))
const charts=read('optics'),archives=read('archives'),wording=read('wording'),version=read('manifest').version
mkdirSync(dir)
for(const item of rows){
  const folder=join(dir,item.kind)
  mkdirSync(folder,{recursive:true})
  const data=exportData(item,rows,charts,archives,lang,wording,undefined,version)
  writeFileSync(join(folder,item.id+'.pdf'),pdfSheet(data),{flag:'wx'})
}
console.log(lang,version,rows.length,'PDF sheets')
