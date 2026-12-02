// Cross-runtime comparison: identical requests, independent native and WASM R.
const {chromium}=require('@playwright/test'),fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const {execute}=require('../desktop/engine.cjs'),{fixture}=require('./test-engine.cjs'),catalog=require('../engine/catalog.json');
const root=path.resolve(__dirname,'..'),directory=path.join(root,'test-results/cross-runtime');
function differences(a,b,path='',out=[]){
 if(path.includes('plotpar'))return out;
 if(typeof a==='number'&&typeof b==='number'){const tolerance=1e-6*Math.max(1,Math.abs(a),Math.abs(b));if(Math.abs(a-b)>tolerance)out.push({path,native:a,wasm:b,tolerance});return out}
 if(a===null||b===null||typeof a!=='object'||typeof b!=='object'){if(a!==b)out.push({path,native:a,wasm:b});return out}
 const keys=new Set([...Object.keys(a),...Object.keys(b)]);for(const key of keys)differences(a[key],b[key],path?path+'.'+key:key,out);return out
}
async function main(){await fs.mkdir(directory,{recursive:true});const browser=await chromium.launch({channel:'msedge',headless:true}),results=[];try{
 const page=await browser.newPage();await page.goto(process.env.ISOPLOT_WEB_URL||'http://127.0.0.1:4174');await page.waitForFunction(()=>Boolean(window.isoplotEngine));
 for(const m of catalog){if(process.argv[2]&&!m.id.toLowerCase().includes(process.argv[2].toLowerCase()))continue;try{const req=await fixture(m);const native=await execute(req,{root,directory}),wasm=await page.evaluate(async req=>window.isoplotEngine.run(req),req);assert.equal(wasm.backend.version,'7.2');assert.equal(native.inputHash,wasm.inputHash);assert.equal(native.implementation.sha256,wasm.implementation.sha256);const diff=differences(native.result,wasm.result);if(diff.length)throw Error(JSON.stringify(diff.slice(0,10)));results.push({method:m.id,status:'passed'});console.log('PASS',m.id)}catch(e){results.push({method:m.id,status:'failed',error:e.message});console.error('FAIL',m.id,e.message.slice(0,1000))}}
 await fs.writeFile(path.join(directory,process.argv[2]?'results-'+encodeURIComponent(process.argv[2])+'.json':'results.json'),JSON.stringify(results,null,2));const failed=results.filter(r=>r.status==='failed');console.log({tested:results.length,passed:results.length-failed.length,failed:failed.length});if(failed.length)process.exitCode=1
 }finally{await browser.close()}}
module.exports={differences};if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
