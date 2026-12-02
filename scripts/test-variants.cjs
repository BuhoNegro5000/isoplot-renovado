const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs/promises');
const {execute}=require('../desktop/engine.cjs'),catalog=require('../engine/catalog.json'),{fixture}=require('./test-engine.cjs');
const root=path.resolve(__dirname,'..'),directory=path.join(root,'test-results/variants');
const near=(a,b,tol=1e-7)=>assert.ok(Math.abs(a-b)<tol,`${JSON.stringify(a)} != ${b}`);
async function run(method,data,options={}){const m=catalog.find(m=>m.id===method),req=await fixture(m);return execute({...req,data:data??req.data,options:{...req.options,...options}},{root,directory})}
async function main(){await fs.mkdir(directory,{recursive:true});const checks=[];const check=async(name,fn)=>{await fn();checks.push({name,status:'passed'});console.log('PASS',name)};
 await check('204Pb corrected known age',async()=>{near((await run('utility-Age4corr')).result,1000,.001)});
 await check('sigma and percent conventions',async()=>{const a=await run('utility-AgeEr4Corr'),b=await run('utility-AgeEr4Corr',null,{inputSigma:2,outputSigma:2});near(a.result,b.result);const c=await run('utility-AgeEr4Corr',null,{outputSigma:2});near(c.result,2*a.result)});
 await check('234U decay age and analytic error',async()=>{const a=await run('utility-U234ageAndErr'),age=Math.log(2)/.00282206;near(a.result.ageKa,age,.001);near(a.result.errorKa,Math.sqrt((.001/.1)**2+(.001/.2)**2)/.00282206,.001)});
 await check('Pb-Pb growth ending at t2',async()=>{const t=2000,end=500,r=(Math.exp(.00098485*t)-Math.exp(.00098485*end))/(Math.exp(.000155125*t)-Math.exp(.000155125*end))/137.88;near((await run('utility-AgePb76',[[r]],{growthEndAge:end})).result,t,.001)});
 await check('propagated lambda error increases Pb-Pb uncertainty',async()=>{const a=await run('utility-AgeErPb76'),b=await run('utility-AgeErPb76',null,{external:true});assert.ok(b.result>a.result)});
 await check('anchored single discordant point',async()=>{near((await run('utility-AgeSingleDiscordantPt')).result.ageMa,1000,.001)});
 await check('DePaolo depleted mantle fixed-point equation',async()=>{const v=[.12,.5122,2,.1967,.512638],r=(await run('utility-ModelAge',[v],{depleted:true,constantProfile:'original-3.75'})).result,T=r.ageMa,e=.25*(T/1000)**2-3*T/1000+8.5,f=1+e/1e4;near(T,Math.log1p((v[1]-f*v[4])/(v[0]-f*v[3]))/6.54e-6,.011)});
 await check('manual contiguous plateau preserves selected rows',async()=>{const r=await run('plateau-classic',null,{forcedFirst:2,forcedLast:4});assert.deepEqual(r.result.indices,[2,3,4]);assert.equal(r.result.manual,true)});
 await check('Theil rank intervals and Siegel vertical pairs',async()=>{for(const m of ['theil','siegel']){const r=await run(m,[[1,3],[1,3],[2,5],[3,7],[4,9]],{verticalPairs:'legacy'});near(r.result.coefficients.slope,2,1e-5)}});
 await check('stratigraphy uses independent posterior draws',async()=>{const r=await run('strata',null,{sampler:'rejection',trials:1000});assert.equal(r.result.diagnostics.independent,true);assert.ok(r.result.median.every((v,i,a)=>i===0||v>=a[i-1]))});
 await check('Monte Carlo includes decay-constant uncertainty',async()=>{const a=await run('mc-concordia',null,{external:true,trials:100});assert.equal(a.result.constantErrorsIncluded,true)});
 await check('classical additive external variance has the analytic MLE',async()=>{const r=await run('weighted-mean',[[100,1],[110,1],[120,1],[130,1]],{externalScatter:true,weightedMethod:'classic'});near(r.result.mean.t,115);near(r.result.externalSigma,Math.sqrt(124),1e-6)});
 await check('Gibbs publishes only after convergence diagnostics',async()=>{const r=await run('strata',null,{sampler:'gibbs',trials:2000});assert.equal(r.result.diagnostics.passed,true);assert.ok(r.result.diagnostics.rhat.every(v=>v<=1.05))});
 await check('Th-U propagates lambda covariance into age and initial ratio',async()=>{const a=await run('utility-Th230AgeAndInitial'),b=await run('utility-Th230AgeAndInitial',null,{external:true});assert.ok(b.result.values[0][1]>a.result.values[0][1])});
 await check('custom lead growth source and diagram overlay',async()=>{near((await run('utility-SingleStagePbR',[[4000,0]],{pbInitial206204:12,pbStartAge:4000})).result,12);const r=await run('iso-pb-pb',null,{pbGrowth:true});assert.equal(r.leadGrowthParameters.mu,9.74);assert.ok(r.svg.length>100)});
 await fs.writeFile(path.join(directory,'results.json'),JSON.stringify(checks,null,2));console.log(checks.length+' variant checks passed')
}
main().catch(e=>{console.error(e);process.exitCode=1});
