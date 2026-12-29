import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {dimensions,fullFrame,homography,pngName,previewState,rectify,sidecar} from '../site/media.mjs'
import {words} from '../site/media-text.mjs'
import {languages,localString} from '../site/locale.mjs'

test('inverse perspective maps corners and centre of a trapezoid',()=>{
  const points=[[.25,0],[.75,0],[1,1],[0,1]]
  const [a,b,c,d,e,f,g,h]=homography(points)
  for(const [i,[u,v]] of [...fullFrame(),[.5,.5]].entries()){
    const [x,y]=points[i]||[.5,1/3],s=1+u*g+v*h
    assert.ok(Math.abs((a*u+b*v+c)/s-x)<1e-10)
    assert.ok(Math.abs((d*u+e*v+f)/s-y)<1e-10)
  }
})
test('identity preserves pixels, crop uses edges, interpolation uses pixel centres',()=>{
  const data=Uint8ClampedArray.from({length:32},(_,i)=>i*4)
  const source={width:4,height:2,data}
  assert.deepEqual(rectify(source,fullFrame(),4,2),data)
  assert.deepEqual(rectify(source,[[0,0],[.5,0],[.5,.5],[0,.5]],2,1),data.slice(0,8))
  assert.deepEqual([...rectify(source,fullFrame(),1,1)],[56,60,64,68])
})
test('invalid, crossed and degenerate quadrilaterals fail closed',()=>{
  for(const points of [[],fullFrame().reverse(),[[0,0],[1,1],[0,1],[1,0]],[[0,0],[1,0],[1,0],[0,1]],[[0,0],[2,0],[1,1],[0,1]]]){
    assert.throws(()=>homography(points),RangeError)
  }
})
test('rack dimensions use the known panel aspect independently of source pixels',()=>{
  assert.deepEqual(dimensions(482.6,88.9,2048),[2048,377])
  assert.deepEqual(dimensions(3,4,1024),[768,1024])
  assert.throws(()=>dimensions(0,100,1024))
  assert.throws(()=>dimensions(1,1,8192))
})
test('local sidecar retains attribution, revision and zones without source pixels or approval',()=>{
  const args={productId:'model/a',revision:'Mk II',view:'rear',status:'permission',author:'A',sourceUrl:'https://example.org/a',
    license:'private',notes:'internal',ratio:[2,1],longSide:1024,source:{width:640,height:480,data:'private',name:'private'},
    corners:fullFrame(),zones:[{x:0,y:.25,width:.1,height:.1,label:'Input',portId:'audio-in-1'}]}
  const record=sidecar(args)
  assert.equal(record.productId,args.productId)
  assert.equal(record.author,args.author)
  assert.equal(record.sourceUrl,args.sourceUrl)
  assert.equal(record.revision,args.revision)
  assert.equal(record.publicationApproved,false)
  assert.deepEqual(record.rights,{status:'permission',license:'private',notes:'internal'})
  assert.deepEqual(record.source,{width:640,height:480})
  assert.deepEqual(record.output,{file:'model_a-Mk_II-rear.png',width:1024,height:512})
  assert.deepEqual(record.zones,args.zones)
  for(const patch of [{productId:' '},{view:'left'},{status:'approved'},{sourceUrl:'javascript:void(0)'},{zones:[{x:1,y:0,width:.1,height:.1}]}]){
    assert.throws(()=>sidecar({...args,...patch}))
  }
})
test('workshop is localized and disables network connections and form submission',()=>{
  const html=readFileSync(new URL('../site/media.html',import.meta.url),'utf8')
  assert.match(html,/connect-src 'none'; form-action 'none'/)
  for(const [,key] of html.matchAll(/data-i="([^"]+)"/g))assert.ok(words[key],key)
  for(const values of Object.values(words)){
    assert.equal(values.length,languages.length)
    for(const lang of languages)assert.ok(localString(values,lang))
  }
})
test('synthetic panel projects back to its nominal face',async()=>{
  const {demoCorners}=await import('../site/media-demo.mjs')
  const [a,b,c,d,e,f,g,h]=homography(demoCorners())
  for(const u of [.1,.4,.7,.9]){
    const t=u*1.26/(1+.26*u)
    const v=.5
    assert.ok(Math.abs((a*u+b*v+c)/(1+g*u+h*v)*1536-(76+1230*t))<1e-8)
    assert.ok(Math.abs((d*u+e*v+f)/(1+g*u+h*v)*612-(267-135*t+261*v/(1+.26*u)))<1e-8)
  }
})
test('a pending guide never exports, even while comparing the applied crop',()=>{
  const applied=fullFrame(),draft=[[.1,.2],[.8,.1],[.9,.8],[.2,.9]]
  assert.deepEqual(previewState(applied,null,false,true),{points:applied,pending:true,draft:false})
  assert.deepEqual(previewState(applied,draft,false,false),{points:draft,pending:true,draft:true})
  assert.deepEqual(previewState(applied,draft,true,false),{points:applied,pending:true,draft:false})
  assert.deepEqual(previewState(applied,null,false,false),{points:applied,pending:false,draft:false})
  assert.deepEqual(previewState(draft,null,false,false),{points:draft,pending:false,draft:false})
})
test('PNG filename is independent of credit fields and matches the JSON sidecar',()=>{
  assert.equal(pngName('','','front'),'panel-front.png')
  const args={productId:'box/a',revision:'rev B',view:'rear',source:{width:10,height:8},
    corners:fullFrame(),ratio:[5,4],longSide:1024,status:'own'}
  assert.equal(pngName(args.productId,args.revision,args.view),sidecar(args).output.file)
})
