const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const {execute,validateRequest}=require('../desktop/engine.cjs'),catalog=require('../engine/catalog.json');
const root=path.resolve(__dirname,'..'),directory=path.join(root,'test-results','engine-suite');
async function csv(name){return (await fs.readFile(path.join(root,'tests','fixtures','engine',name+'.csv'),'utf8')).trim().split(/\r?\n/).map(r=>r.split(',').map(Number));}
const l8=1.55125e-4,l5=9.8485e-4,l2=4.9475e-5,r8=Math.expm1(l8*1000),r5=Math.expm1(l5*1000),r2=Math.expm1(l2*1000),r76=r5/r8/137.88;
const xy=[[1,.01,3,.02,.3],[2,.01,5,.02,.3],[3,.01,7,.02,.3],[4,.01,9,.02,.3]];
const vs=[[100,1],[101,1],[99,1],[100.5,1],[100.1,1],[99.5,1],[100.2,1],[100.7,1]];
const utilities={Age7corr:[r8,r76,.85],Age8Corr:[r8,r2,.5,2],AgeEr7Corr:[1000,r8,.001,r76,.0001,.85,.01],AgeEr8Corr:[1000,r8,.001,r2,.001,.5,.01,2,.01],AgeErPb76:[r76,.0001],AgePb6U8:[r8],AgePb76:[r76],AgePb7U5:[r5],AgePb8Th2:[r2],Concordia:[r5,.01,r8,.001,.3],ConcordiaTW:[1/r8,.02,r76,.0001,.3],ConvertConc:[r5,.01,r8,.001,.3],DisEq68age:[r8,1,1],DisEq68ratio:[1000,1,1],DisEq75age:[r5,1],DisEq75ratio:[1000,1],DisEq76ratio:[1000,1,1,1],DisEqPbPbAge:[r76,1,1,1],La232:[0],La235:[0],La238:[0],Pb76:[1000],SingleStagePbMu:[16.887,15.484],SingleStagePbR:[1000,0],SingleStagePbT:[16.887,15.484],U238U235:[0],AlphaMS:[2,.02,3,.03,4,.04,.2,.1,.3],CorrThU:[10,.1,2,.02,1,.01,0,0,0,.1,.001,.7,.01,1.1,.01,0,0,0],InitU234U238:[100,1.1],Th230238ar:[100,1.2],Th230Age:[.7,1.1],Th230AgeAndInitial:[.7,.01,1.1,.01,.3],U234age:[1.1,1.2],U234U238ar:[100,1.2],Lambda:[238],HalfLife:[238],ModelAge:[.2,.5125,2,.1967,.512638],Biweight:null,ChiSquare:[1,5],GaussCorr:[10,1,20,2,.3],Gaussian:[10,1],MAD:null,StudentsT:[10],WtdAv:null,xyWtdAv:null,YorkSlope:null,YorkSloperErr95:null,YorkInter:null,YorkInterErr95:null,YorkMSWD:null,YorkProb:null,Drnd:[123.456,3],Ernd:[123.456,.12]};
async function fixture(m){
 const options={trials:100,seed:1729,constantProfile:'original-3.75'};let data;
 Object.assign(utilities,{Age4corr:[r8/(1-.02),50,1],AgeEr4Corr:[r8/(1-.02),.001,50,.1,1,.01],U234ageAndErr:[1.1,.001,1.2,.001],AgeSingleDiscordantPt:[r5*.7,.001,r8*.7,.0001,0],YorkSlopeErr95:null,Th230U238ar:[100,1.2],iMedian:null,La147:[0],La230:[0],La234:[0],La87:[0],U238235:[0]});
 if(m.utility){data=utilities[m.utility]?[utilities[m.utility]]:(m.utility.startsWith('York')||m.utility==='xyWtdAv'?xy:m.utility==='WtdAv'?vs:vs.map(r=>[r[0]]));if(m.utility==='ModelAge')options.constantProfile='isoplotr-7.2';}
 else if(m.id.startsWith('iso-')&&!['iso-u238','iso-u235'].includes(m.id)){const systems={'Rb-Sr':'RbSr','Sm-Nd':'SmNd','Re-Os':'ReOs','Lu-Hf':'LuHf','Pb-Pb':'PbPb','K-Ca':'KCa','Th-Pb':'ThPb','Ar-Ar':'ArAr'};data=await csv(systems[m.system]);if(m.id==='iso-arar')data=data.map(r=>r.slice(0,5));if(m.system==='Ar-Ar'){options.J=.007608838;options.sigmaJ=.000019}if(m.system==='K-Ca')options.caSister='44'}
 else if(['concordia-age','discordia','mc-concordia'].includes(m.id))data=await csv('UPb');
 else if(m.id==='total-pbu')data=await csv('UPb3d');
 else if(m.id.startsWith('thu-')||m.id==='line3d')data=await csv('ThU');
 else if(m.id==='plane3d')data=Array.from({length:9},(_,i)=>{const x=i%3,y=Math.floor(i/3),z=1+2*x+3*y;return [x,.01,y,.01,z,.02,.1,.2,.1]});
 else if(m.id==='plane-concordia'){const p=t=>{const b=Math.expm1(l8*t);return [1/b,Math.expm1(l5*t)/b/137.88]},a=p(1000),b=p(2000),slope=(b[1]-a[1])/(b[0]-a[0]),intercept=a[1]-slope*a[0];data=Array.from({length:9},(_,i)=>{const x=3+i*.4,y=.07+((i*7)%5)*.015,z=.1*(y-slope*x-intercept);return [x,.001,y,.0001,z,.00001,.1,.2,.1]})}
 else if(m.id==='plateauchron'){data=[1,2,3,4,5].map((x,i)=>[10,x,.01,300+10*x+[.02,-.02,.01,-.01,0][i],.2,.1])}
 else if(m.id==='growth-pb')data=[[0],[1000],[2000]];
 else if(m.id==='algebraic-curve')data=[[0,1],[1,Math.E],[2,Math.exp(2)]];
 else if(m.id==='iso-u238')data=[1,2,3,4].map(x=>[x,.001,.7+r8*x,.001,.1]);
 else if(m.id==='iso-u235')data=[1,2,3,4].map(x=>[x,.001,.7+r5*x,.001,.1]);
 else if(m.id==='arar-spectrum'){data=await csv('ArAr');options.J=.007608838;options.sigmaJ=.000019}
 else if(['plateau-classic','spectrum-reference'].includes(m.id))data=[[1,10,1],[20,100,1],[30,100.1,1],[40,99.9,1],[9,140,1]];
 else if(m.id==='mixtures')data=await csv('LudwigMixture');
 else if(['median','biweight','probability'].includes(m.id))data=vs.map(r=>[r[0]]);
 else if(['theil','siegel'].includes(m.id))data=xy.map(r=>[r[0],r[2]]);
 else if(m.id==='strata')data=[[10,2],[12,2],[15,2]];
 else if(m.id==='strata-u')data=[[.4,.001,1.1,.001,0],[.6,.001,1.1,.001,0],[.8,.001,1.1,.001,0]];
 else if(['weighted-mean','density','tuffzirc','youngest'].includes(m.id))data=vs;
 else data=xy;
 return {method:m.id,format:m.formats[0].id,data,options};
}
async function main(){await fs.mkdir(directory,{recursive:true});const results=[];
 const filter=process.argv[2];
 for(const m of catalog.filter(m=>!filter||m.id.includes(filter))){const started=Date.now();try{const req=await fixture(m);validateRequest(req);const r=await execute(req,{root,directory});assert.ok(r.ok);assert.ok(r.svg.length>100);if(m.utility?.startsWith('AgePb')||m.utility==='Age7corr'||m.utility==='Age8Corr')assert.ok(Math.abs(r.result-1000)<.1,JSON.stringify(r.result));if(m.id==='weighted-mean')assert.ok(Math.abs(r.result.mean.t-100.125)<1e-9);results.push({method:m.id,status:'passed',milliseconds:Date.now()-started,warnings:r.warnings});console.log('PASS',m.id);}catch(e){results.push({method:m.id,status:'failed',milliseconds:Date.now()-started,error:e.message});console.error('FAIL',m.id,e.message.slice(0,700));}}
 await fs.writeFile(path.join(directory,'results.json'),JSON.stringify(results,null,2));const failures=results.filter(r=>r.status==='failed');console.log(JSON.stringify({tested:results.length,passed:results.length-failures.length,failed:failures.length}));if(failures.length)process.exitCode=1;
}
module.exports={fixture};
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
