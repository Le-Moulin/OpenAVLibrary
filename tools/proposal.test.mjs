import {test} from 'node:test'
import assert from 'node:assert/strict'
import {prepareProposal, readProposal, notesLimit} from '../site/proposal.mjs'

const hardware = [{id:'test-x1', brand:'Exemple', model:'X1', kind:'projector'}]
const accessories = [{id:'test-case', brand:'Équipement', model:'M-2', kind:'accessory'}]
const db = {hardware, accessories}
const sourceUrl = 'https://maker.example/docs/X1.pdf#page=5'
const notes = 'Flux mesuré à 700 lm (mode « éco »).'
const addition = {manufacturer:'Av & Co.', model:'N+2 "Pro"', category:'lens', sourceUrl, notes}
const correction = {id:hardware[0].id, sourceUrl, notes}
const decode = args => readProposal(db, new URL(prepareProposal(db, args).reviewUrl).hash)

test('proposal is an editable local fragment in each UI language, with no tracking query', () => {
  for (const lang of ['en','fr','es','de']) {
    const args = {...addition,lang,sourceUrl:sourceUrl.replace('#','?utm_source=partner#')}
    const result = prepareProposal(db, args)
    assert.equal(result.kind,'addition')
    assert.equal(result.submitted,false)
    const url = new URL(result.reviewUrl)
    assert.equal(url.origin + url.pathname,'https://openavlibrary.org/')
    assert.equal(url.search,'?lang=' + lang)
    assert.match(url.hash,/^#contribute\?draft=/)
    assert.doesNotMatch(url.hash,/utm_source|[()]/)
    assert.deepEqual(readProposal(db, url.hash), {id:undefined,...addition})
  }
})

test('corrections resolve catalogue identity, allow visible edits and reserve the review prefix once', () => {
  for (const item of [...hardware,...accessories]) {
    const id = item.id
    const limit = 240 - ('Correction (' + id + '). ').length
    assert.equal(notesLimit(id),limit)
    const args = {id,sourceUrl,notes:'x'.repeat(limit)}
    const {reviewUrl,kind} = prepareProposal(db,args)
    assert.equal(kind,'correction')
    assert.ok(reviewUrl.startsWith('https://openavlibrary.org/?lang=en#contribute/' + id + '?draft='))
    assert.deepEqual(decode(args), {...args,manufacturer:item.brand,model:item.model,category:item.kind})
    assert.equal(decode({...args,model:'Version 2'}).model,'Version 2')
    assert.throws(()=>decode({...args,notes:args.notes+'!'}))
  }
  assert.equal(decode({...addition,notes:'x'.repeat(240)}).notes.length,240)
})

test('rejects unknown IDs, unsafe metadata, invalid categories and excess length', () => {
  for (const change of [{id:'missing'},{id:''},{id:'test-x1/..'},{lang:'it'},{category:'unknown'},
    {manufacturer:''},{manufacturer:'a'.repeat(81)},{model:'a'.repeat(101)},{model:null},
    {notes:' '},{notes:42},{notes:'a'.repeat(241)},{notes:'</textarea><script>alert(1)</script>'},
    {notes:'a@example.org'},{notes:'+33 612345678'},{notes:'https://maker.example'},{notes:'API_KEY=abcd'},
    {notes:'ab\ncd'},{notes:'ab\u202ecd'},{redirect:'https://example.org'}]) {
    assert.throws(()=>prepareProposal(db,{...addition,...change}), TypeError)
  }
})

test('only public HTTPS product pages and PDFs, without credentials or private paths', () => {
  for (const value of ['javascript:alert(1)','http://maker.example','https://user@maker.example',
    'https://maker.example:443/', 'https://localhost','https://127.1/','https://[::1]/',
    'https://host.local/', 'https://unit.internal/','https://drive.google.com/folder',
    'https://company.sharepoint.com/a','https://maker.example/invoice/123','https://maker.example/%70rivate/',
    'https://maker.example/%255c','https://maker.example/x%40example.org','https://maker.example/pic.jpg',
    'https://maker.example/f?token=something','https://maker.example/%zz','https://maker.example/%0d',
    'https://maker.example/' + 'a'.repeat(1024)]) {
    assert.throws(()=>prepareProposal(db,{...correction,sourceUrl:value}), TypeError)
  }
  assert.equal(decode({...addition,sourceUrl:'https://maker.example/model/?a=1#page=2'}).sourceUrl,'https://maker.example/model')
})

test('untrusted fragments undergo fresh validation and cannot retarget another ID', () => {
  const valid = new URL(prepareProposal(db, correction).reviewUrl).hash
  const hash = data => '#contribute?draft=' + encodeURIComponent(JSON.stringify({...addition,...data}))
  for (const bad of [valid.replace('test-x1','test-case'),valid.replace('/test-x1',''),valid + '&redirect=1',
    '#contribute?draft=%ZZ', '#contribute?draft=null', '#contribute?draft='+'a'.repeat(12000),
    hash({sourceUrl:'javascript:alert(1)'}),hash({notes:'<img onerror=alert()>'}),hash({action:'submit'}),
    hash({['__proto__']:{submitted:true}})]) assert.throws(()=>readProposal(db,bad))
  assert.throws(()=>readProposal({hardware:[]},valid))
})

test('official catalogue part numbers resolve from ID only, never exempt notes or changed models', () => {
  const part = {id:'christie-ils1',brand:'Christie',model:'ILS1 · 118-131106',kind:'lens'}
  const catalog = {hardware:[part]}
  const args = {id:part.id,sourceUrl,notes}
  const link = prepareProposal(catalog,{...args,model:part.model})
  const hash = new URL(link.reviewUrl).hash
  assert.deepEqual(JSON.parse(decodeURIComponent(hash.split('?draft=')[1])),args)
  assert.equal(readProposal(catalog, hash).model,part.model)
  assert.throws(()=>prepareProposal(catalog,{...args,notes:part.model}))
  assert.throws(()=>prepareProposal(catalog,{...args,model:'ILS1 · 118-131107'}))
  assert.throws(()=>prepareProposal(catalog,{...addition,model:part.model}))
})
