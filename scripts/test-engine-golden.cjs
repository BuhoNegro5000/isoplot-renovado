// Numerical invariants independent of the IsoplotR example output.
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path');
const {execute}=require('../desktop/engine.cjs'),catalog=require('../engine/catalog.json');
const root=path.resolve(__dirname,'..'),directory=path.join(root,'test-results','engine-golden');
async function run(method,data,options={},customConstants){const m=catalog.find(m=>m.id===method);return execute({method,format:m.formats[0].id,data,options,customConstants},{root,directory})}
const near=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<=tol,`${a} != ${b}`);
async function main(){await fs.mkdir(directory,{recursive:true});let checks=0;
 const values=[[100,1],[101,1],[99,1],[100.5,1]];
 const wm=await run('weighted-mean',values);near(wm.result.mean.t,100.125);checks++;
 const lambda=1.6e-10,age=1234,ratio=Math.expm1(lambda*1e6*age);
 const a=await run('utility-AgePb6U8',[[ratio]],{},[{nuclide:'U238',value:lambda,sigma:1e-13}]);near(a.result,age);assert.ok(a.input.customConstants);checks++;
 const nominal=await run('utility-AgePb6U8',[[ratio]]);assert.notEqual(a.inputHash,nominal.inputHash);assert.notEqual(a.result,nominal.result);checks++;
 for(const [method,l] of [['iso-u238',1.55125e-4],['iso-u235',9.8485e-4]]){const slope=Math.expm1(l*1000),data=[1,2,3,4].map(x=>[x,.001,.7+slope*x,.001,0]);const r=await run(method,data);near(r.result.ageMa,1000,1e-5);checks++}
 const plane=Array.from({length:9},(_,i)=>{const x=i%3,y=Math.floor(i/3);return [x,.01,y,.01,1+2*x+3*y,.02,0,0,0]});const fit=await run('plane3d',plane);assert.ok(fit.result);checks++;
 const xy=[1,2,3,4,5].map(x=>[x,.01,1+2*x,.02,.3]);
 const mc1=await run('mc-regression',xy,{trials:100,seed:123}),mc2=await run('mc-regression',xy,{trials:100,seed:123});assert.deepEqual(mc1.result,mc2.result);assert.equal(mc1.inputHash,mc2.inputHash);checks++;
 const mc3=await run('mc-regression',xy,{trials:100,seed:124});assert.notDeepEqual(mc1.result,mc3.result);assert.notEqual(mc1.inputHash,mc3.inputHash);checks++;
 await assert.rejects(()=>run('algebraic-curve',[[0,0]],{expressionX:'system(1)',expressionY:'t'}),/permitida/);checks++;
 await fs.writeFile(path.join(directory,'results.json'),JSON.stringify({status:'passed',checks,scope:'known-age inversion, custom constants, input fingerprints, seeded Monte Carlo and expression sandbox'},null,2));console.log(`${checks} independent engine checks passed`)
}
main().catch(e=>{console.error(e);process.exitCode=1});
