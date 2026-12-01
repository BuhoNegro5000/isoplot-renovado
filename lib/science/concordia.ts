import {CONSTANTS} from './ages.ts'
import {finite,positive,bisect} from './math.ts'
import {type XY,validateXY} from './regression.ts'
export function concordiaPoint(ageYears:number,representation:'wetherill'|'tera-wasserburg'='wetherill') {
  finite(ageYears);if(ageYears<0||ageYears>4.6e9)throw new Error('Edad fuera de 0–4600 Ma')
  const a=Math.expm1(CONSTANTS.U235*ageYears),b=Math.expm1(CONSTANTS.U238*ageYears)
  if(representation==='wetherill')return {x:a,y:b,ageYears}
  positive(ageYears,'Edad Tera-Wasserburg')
  return {x:1/b,y:a/b/CONSTANTS.U238_U235,ageYears}
}
/** Jacobian propagation includes the covariance of transformed ratios. */
export function convertConcordia(p:XY,from:'wetherill'|'tera-wasserburg'):XY {
  validateXY(p);positive(p.x,'X');positive(p.y,'Y')
  const R=CONSTANTS.U238_U235,cov=(p.rho??0)*p.sx*p.sy
  let x:number,y:number,J:number[][]
  if(from==='wetherill'){x=1/p.y;y=p.x/(R*p.y);J=[[0,-1/p.y**2],[1/(R*p.y),-p.x/(R*p.y**2)]]}
  else {x=R*p.y/p.x;y=1/p.x;J=[[-R*p.y/p.x**2,R/p.x],[-1/p.x**2,0]]}
  const v=(a:number[],b:number[])=>a[0]*b[0]*p.sx**2+(a[0]*b[1]+a[1]*b[0])*cov+a[1]*b[1]*p.sy**2
  const sx=Math.sqrt(v(J[0],J[0])),sy=Math.sqrt(v(J[1],J[1])),rho=v(J[0],J[1])/(sx*sy)
  return {x,y,sx,sy,rho:Math.max(-1,Math.min(1,rho))}
}
/** Nominal roots only. Intercept uncertainties and tangent roots require the later scientific module. */
export function concordiaIntercepts(slope:number,intercept:number):number[] {
  finite(slope);finite(intercept)
  const f=(t:number)=>{const p=concordiaPoint(t);return p.y-slope*p.x-intercept}
  const roots:number[]=[];const step=1e6
  for(let lo=0;lo<4.6e9;lo+=step){const hi=Math.min(4.6e9,lo+step),a=f(lo),b=f(hi);if(a===0||a*b<0){const t=bisect(f,lo,hi);if(!roots.some(v=>Math.abs(v-t)<1))roots.push(t)}}
  if(f(4.6e9)===0)roots.push(4.6e9)
  return roots
}
