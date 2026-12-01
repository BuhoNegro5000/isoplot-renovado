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
