import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {snapshot} from '../site/archives.mjs'
test('archived source links keep pages and point to the same document',()=>{
  const data=JSON.parse(readFileSync(new URL('../site/data/archives.json',import.meta.url)))
  for(const [url,entry] of Object.entries(data)){
    assert.equal(snapshot(url+'#page=9',data)?.href,entry.archive+'#page=9',url)
    assert.equal(snapshot(url,{[url]:{...entry,archive:entry.archive+'other'}}),undefined)
  }
})
