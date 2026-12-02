import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
const {validateRequest}=require('../desktop/engine.cjs')
const base=()=>({method:'regression',format:require('../engine/catalog.json').find((m:{id:string})=>m.id==='regression').formats[0].id,data:[[1,.1,3,.2,0],[2,.1,5,.2,0],[3,.1,7,.2,0]],options:{}})
test('Engine rejects malformed observations and covariance before launching R',()=>{
 for(const data of [[[1,.1,3,.2,0]],[[1,.1,3,.2,1],[2,.1,5,.2,0],[3,.1,7,.2,0]],[[1,0,3,.2,0],[2,.1,5,.2,0],[3,.1,7,.2,0]],[[1,.1,NaN,.2,0],[2,.1,5,.2,0],[3,.1,7,.2,0]]])assert.throws(()=>validateRequest({...base(),data}))
 assert.doesNotThrow(()=>validateRequest(base()))
})
test('Engine restricts method, options and custom constants',()=>{
 assert.throws(()=>validateRequest({...base(),method:'system'}))
 assert.throws(()=>validateRequest({...base(),options:{constantProfile:'other'}}))
 assert.throws(()=>validateRequest({...base(),customConstants:[{nuclide:'U238',value:1.5e-10,sigma:2e-10}]}))
 assert.doesNotThrow(()=>validateRequest({...base(),customConstants:[{nuclide:'U238',value:1.5e-10,sigma:1e-13}]}))
 const c={nuclide:'U238',value:1.5e-10,sigma:1e-13};assert.throws(()=>validateRequest({...base(),customConstants:[c,c]}))
})
test('Exclusions retain original rows and require a reason',()=>{const req={...base(),data:[...base().data,[4,.1,9,.2,0]],exclusions:[{row:2,reason:'Control analítico'}]};const checked=validateRequest(req);assert.equal(checked.data.length,4);assert.equal(checked.analysisData.length,3);assert.deepEqual(checked.analysisData[1],[3,.1,7,.2,0]);assert.throws(()=>validateRequest({...req,exclusions:[{row:2,reason:''}]}));assert.throws(()=>validateRequest({...req,exclusions:[{row:1,reason:'a'},{row:2,reason:'b'}]}))})
