// SPDX-License-Identifier: Apache-2.0
import {writeFileSync,readFileSync} from 'node:fs'
import {equipmentKinds,accessoryTypes} from '../mcp/catalog.mjs'
const version=JSON.parse(readFileSync(new URL('../package.json',import.meta.url))).version
const string={type:'string'}
const object=properties=>({type:'object',properties})
const ref=name=>({$ref:'#/components/schemas/'+name})
const param=(name,schema=string,required=false,description)=>({name,in:'query',schema,required,description})
const id={name:'id',in:'path',required:true,schema:{type:'string',pattern:'^[a-z0-9-]+$',maxLength:160}}
const page=[param('limit',{type:'integer',minimum:1,maximum:50,default:20}),param('offset',{type:'integer',minimum:0,maximum:999999,default:0})]
const positive={type:'number',exclusiveMinimum:0,maximum:100000}
const kind={type:'string',enum:equipmentKinds}
const pageOf=items=>object({items:{type:'array',items},total:{type:'integer'},offset:{type:'integer'},limit:{type:'integer'},nextOffset:{type:'integer'}})
const response=(description,schema)=>({description,content:{'application/json':{schema}}})
const get=(operationId,summary,parameters,schema)=>({get:{operationId,summary,parameters,responses:{
  200:response('Success',schema),304:{description:'Unchanged representation'},400:response('Invalid request',ref('Error')),
  404:response('Unknown record or route',ref('Error')),429:{...response('Retry later',ref('Error')),headers:{'Retry-After':{schema:{type:'integer'}}}},
  503:response('Unavailable',ref('Error'))
}}})
const api={openapi:'3.1.0',info:{title:'Open AV Library',version,description:'Public read-only catalogue. Metric distances, full-frame fractional shift, no keys. Use static snapshots for bulk reads.'},
 servers:[{url:'https://api.openavlibrary.org'},{url:'https://oavl.moulin-club.workers.dev'}],
 externalDocs:{url:'https://openavlibrary.org/docs#api'},
 paths:{
  '/v1':get('catalogInfo','Read version and coverage',[],object({name:string,version:string,counts:object({}),total:{type:'integer'},bulk:string})),
  '/v1/equipment':get('searchEquipment','Search equipment',[
    param('q',{type:'string',maxLength:160}),param('brand',string,false,'Exact manufacturer name'),
    param('kind',kind),param('accessoryType',{type:'string',enum:accessoryTypes}),...page],pageOf(ref('Equipment'))),
  '/v1/equipment/{id}':get('getEquipment','Read specification and sources',[id],object({equipment:ref('Equipment'),uri:string,libraryUrl:string,pjlink:{type:'object'}})),
  '/v1/equipment/{id}/compatibility':get('getCompatibility','List documented pairings',[id,...page],
    {...pageOf(ref('Pair')),properties:{...pageOf(ref('Pair')).properties,equipment:ref('Equipment')}}),
  '/v1/projection':get('calculateProjection','Check a projector and lens',[
   param('projectorId',string,true),param('lensId',string,false,'Required for interchangeable lenses'),
   param('width',positive,true,'Projected image width (m)'),param('distance',positive,true,'Optical throw (m)'),
   param('x',{type:'number'},false,'Horizontal shift fraction'),param('y',{type:'number'},false,'Vertical shift fraction'),
   param('efficiency',{type:'number',minimum:0,maximum:1,default:1}),param('orientation',{type:'string',enum:['landscape','portrait']})],
   object({projector:ref('Equipment'),lens:ref('Equipment'),input:object({}),optics:object({pixelModes:{type:'array',items:ref('PixelMode')},zoom:string,lux:{type:'number'},height:{type:'number'},shift:object({status:string})})}))
 },
 components:{schemas:{
  PixelMode:object({name:string,aliases:{type:'array',items:string},aspect:string,
    resolution:{type:'array',minItems:2,maxItems:2,items:{type:'integer',minimum:1}},
    pixels:{type:'integer',minimum:1},ppm:{type:'number',exclusiveMinimum:0},mm:{type:'number',exclusiveMinimum:0}}),
  Equipment:object({id:string,kind,brand:string,model:string,inventoryOnly:{type:'boolean'},nitsRange:{type:'array',minItems:2,maxItems:2,items:{type:'number',exclusiveMinimum:0}},
    identifiers:{type:'array',items:object({type:{type:'string',enum:['mpn','sku','gtin']},value:string,issuer:string,market:string,source:{type:'string',format:'uri'},checked:{type:'string',format:'date'}})},
    photoPage:{type:'string',format:'uri'},modelFiles:{type:'array',items:object({format:{type:'string',enum:['STEP','Revit','BIMobject']},
      scope:{type:'string',enum:['series','assembly','productModel']},label:string,url:{type:'string',format:'uri'}})},
    lensDiameter:{type:'number',exclusiveMinimum:0},mountSource:{type:'string',format:'uri'},cadUrl:{type:'string',format:'uri'},geometrySource:{type:'string',format:'uri'},cadScope:{type:'string',enum:['assembly']},
    url:{type:'string',format:'uri'},checked:{type:'string',format:'date'},size:{type:'array',items:{type:'number'}},weight:{type:'number'},power:{type:'number'},powerBasis:{type:'string',enum:['maximum','typical']},averagePower:{type:'number'},scanRatio:{type:'string',pattern:'^1/[1-9][0-9]*$'},lumens:{type:'number'},lenses:{type:'array',items:string},compatibleProjectors:{type:'array',items:string}}),
  Pair:object({equipment:ref('Equipment'),relationship:string,source:string}),Error:object({error:string})
 }}}
const file=new URL('../site/openapi.json',import.meta.url)
const schema=JSON.stringify(api,null,2)+'\n'
if(process.argv.includes('--check')){
 if(readFileSync(file,'utf8')!==schema)throw Error('Stale API description')
}else writeFileSync(file,schema)
