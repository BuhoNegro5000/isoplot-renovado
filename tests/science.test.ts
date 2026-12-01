import {test} from 'node:test'
import assert from 'node:assert/strict'
import {weightedMean,histogram,gaussianDensity} from '../lib/science/statistics.ts'
import {chiSquareSurvival} from '../lib/science/math.ts'
import {yorkRegression} from '../lib/science/regression.ts'
import {CONSTANTS,ratioAge,pb76Age,pb76Ratio,isochronAge,arArAge} from '../lib/science/ages.ts'
import {concordiaPoint,convertConcordia,concordiaIntercepts} from '../lib/science/concordia.ts'
import {ageSpectrum,selectedStepMean} from '../lib/science/argon.ts'
const near=(a:number,b:number,relative=1e-9)=>assert.ok(Math.abs(a-b)<=relative*Math.max(1,Math.abs(b)),`${a} != ${b}`)
test('Inverse-variance mean and analytical uncertainty',()=>{const r=weightedMean([10,20],[1,2]);near(r.mean,12);near(r.internalSigma,Math.sqrt(.8));near(r.mswd!,20)})
test('Identical values retain measurement uncertainty',()=>near(weightedMean([10,10],[1,1]).internalSigma,1/Math.sqrt(2)))
test('Mean is invariant to translation and scales error',()=>{const a=weightedMean([1,3,6],[.1,.2,.4]),b=weightedMean([1001,1003,1006],[.1,.2,.4]);near(b.mean-a.mean,1000);near(a.internalSigma,b.internalSigma)})
test('Invalid measurements and zero uncertainties are rejected',()=>{assert.throws(()=>weightedMean([1],[0]));assert.throws(()=>weightedMean([NaN],[1]));assert.throws(()=>weightedMean([1,2],[1]))})
test('Single measurement has no MSWD or fit probability',()=>{const r=weightedMean([5],[2]);assert.equal(r.mswd,null);assert.equal(r.probability,null);near(r.internalSigma,2)})
test('Chi-square survival analytical identities',()=>{near(chiSquareSurvival(4,2),Math.exp(-2));near(chiSquareSurvival(0,5),1);near(chiSquareSurvival(3.841458820694124,1),.05,1e-12);near(chiSquareSurvival(30.14352720564616,20),.0675,1e-3)})
test('Histogram includes rightmost value and constant arrays',()=>{assert.equal(histogram([0,1,2],2).reduce((s,b)=>s+b.count,0),3);assert.deepEqual(histogram([2,2,2]),[{bin:2,count:3}])})
test('Gaussian mixture integrates to unity',()=>{const p=gaussianDensity([1,4],[.2,.5],10000);const area=p.slice(1).reduce((s,q,i)=>s+(q.value-p[i].value)*(q.density+p[i].density)/2,0);near(area,1,1e-6)})
test('York exact synthetic line, correlated errors',()=>{const points=[0,1,2,3,4].map(x=>({x,y:2*x+3,sx:.2,sy:.3,rho:.4}));const r=yorkRegression(points);near(r.slope,2);near(r.intercept,3);near(r.mswd!,0);assert.ok(r.slopeSigma>0)})
test('York textbook Pearson dataset',()=>{const x=[0,.9,1.8,2.6,3.3,4.4,5.2,6.1,6.5,7.4],y=[5.9,5.4,4.4,4.6,3.5,3.7,2.8,2.8,2.4,1.5],wx=[1000,1000,500,800,200,80,60,20,1.8,1],wy=[1,1.8,4,8,20,20,70,70,100,500];const r=yorkRegression(x.map((v,i)=>({x:v,y:y[i],sx:1/Math.sqrt(wx[i]),sy:1/Math.sqrt(wy[i])})));near(r.slope,-.4805334074,1e-8);near(r.intercept,5.479910224,1e-8);assert.ok(r.iterations>1)})
test('York is invariant to changing axis units',()=>{const p=[0,1,2,3,4].map((x,i)=>({x,y:2*x+3+[.1,-.1,.2,-.15,.02][i],sx:.2,sy:.3,rho:.4})),a=yorkRegression(p),b=yorkRegression(p.map(q=>({...q,x:q.x*1000+100,y:q.y*.01-2,sx:q.sx*1000,sy:q.sy*.01})));near(b.slope,a.slope*.01/1000);near(b.intercept,(a.intercept-a.slope*.1)*.01-2);near(b.mswd!,a.mswd!);near(b.slopeSigma,a.slopeSigma*.01/1000)})
test('Two-point York reports unavailable fit statistics',()=>{const r=yorkRegression([{x:1,y:2,sx:.1,sy:.1},{x:2,y:3,sx:.1,sy:.1}]);assert.equal(r.mswd,null);assert.equal(r.probability,null)})
test('York rejects singular covariance, vertical and unconverged fits',()=>{assert.throws(()=>yorkRegression([{x:1,y:1,sx:1,sy:1,rho:1},{x:2,y:2,sx:1,sy:1}]));assert.throws(()=>yorkRegression([{x:1,y:1,sx:1,sy:1},{x:1,y:2,sx:1,sy:1}]));assert.throws(()=>yorkRegression([{x:1,y:1,sx:1,sy:1},{x:2,y:3,sx:1,sy:1}],1e-12,0))})
test('Pb-Pb age inversion across geological interval',()=>{for(const t of [0,1e6,1e8,1e9,4.5e9])near(pb76Age(pb76Ratio(t)),t,1e-8);assert.throws(()=>pb76Age(.001))})
test('Parent-daughter age inverse',()=>near(ratioAge(Math.expm1(CONSTANTS.U238*1e9),CONSTANTS.U238),1e9))
test('Isochron uses each system decay constant',()=>{for(const [s,l] of Object.entries({'Rb-Sr':CONSTANTS.Rb87,'Sm-Nd':CONSTANTS.Sm147,'Re-Os':CONSTANTS.Re187,'Lu-Hf':CONSTANTS.Lu176})){const r=isochronAge(Math.expm1(l*1e9),.001,s as 'Rb-Sr');near(r.ageYears,1e9)}})
test('Ar age requires J and total K decay rate',()=>near(arArAge(Math.expm1(CONSTANTS.K40*1e8)/.001,.001),1e8))
test('Concordia ratios have correct axes',()=>{const w=concordiaPoint(1e9),t=concordiaPoint(1e9,'tera-wasserburg');near(w.x,1.6774102427622641);near(w.y,.16780392747297113);near(t.x,1/w.y);near(t.y,pb76Ratio(1e9))})
test('Concordia conversion roundtrip preserves covariance',()=>{const p={x:1.5,y:.16,sx:.02,sy:.003,rho:.7};const r=convertConcordia(convertConcordia(p,'wetherill'),'tera-wasserburg');for(const k of ['x','y','sx','sy','rho'] as const)near(r[k]!,p[k])})
test('Concordia roots are actual intersections',()=>{const a=concordiaPoint(1e8),b=concordiaPoint(2e9),m=(b.y-a.y)/(b.x-a.x),c=a.y-m*a.x;const roots=concordiaIntercepts(m,c);assert.equal(roots.length,2);near(roots[0],1e8);near(roots[1],2e9)})
test('Ar spectrum uses released gas, preserves input order',()=>{const s=[{gas:1,age:10,sigma:1},{gas:1,age:10,sigma:1},{gas:8,age:10,sigma:1},{gas:90,age:50,sigma:1}];near(selectedStepMean(s,0,2).gasFraction,.1);assert.equal(ageSpectrum(s).at(-1)!.right,1);assert.throws(()=>selectedStepMean(s,0,1))})
