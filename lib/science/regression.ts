import {finite,positive,sum,chiSquareSurvival} from './math.ts'
export interface XY { x:number;y:number;sx:number;sy:number;rho?:number }
export interface Fit { slope:number;intercept:number;slopeSigma:number;interceptSigma:number;covariance:number;chi2:number;mswd:number|null;probability:number|null;degreesOfFreedom:number;iterations:number;converged:true }
export function validateXY(p:XY):void {
  finite(p.x,'X');finite(p.y,'Y');positive(p.sx,'sigma X');positive(p.sy,'sigma Y')
  const r=p.rho??0;finite(r,'rho');if(Math.abs(r)>=1)throw new Error('La regresión requiere -1 < rho < 1 (covarianza no singular)')
}
/** York et al. 2004 equations 1-16. Absolute 1-sigma errors; no excess-scatter model. */
export function yorkRegression(points:XY[], tolerance=1e-12,maxIterations=1000):Fit {
  if(points.length<2)throw new Error('Se necesitan al menos dos puntos')
  points.forEach(validateXY)
  // Normalize axes for conditioning and scale invariance.
  const ox=points[0].x,oy=points[0].y
  const scaleX=Math.max(...points.map(p=>Math.abs(p.x-ox))),scaleY=Math.max(...points.map(p=>Math.abs(p.y-oy)),...points.map(p=>p.sy))
  if(!scaleX)throw new Error('No se puede ajustar una recta con todos los X idénticos')
  const p=points.map(q=>({x:(q.x-ox)/scaleX,y:(q.y-oy)/scaleY,sx:q.sx/scaleX,sy:q.sy/scaleY,rho:q.rho??0}))
  const mx=sum(p.map(q=>q.x))/p.length,my=sum(p.map(q=>q.y))/p.length
  let b=sum(p.map(q=>(q.x-mx)*(q.y-my)))/sum(p.map(q=>(q.x-mx)**2)),iterations=0,converged=false
  function params(slope:number) {
    const weights=p.map(q=>1/(q.sy*q.sy+slope*slope*q.sx*q.sx-2*slope*q.rho*q.sx*q.sy))
    const sw=sum(weights),xm=sum(p.map((q,i)=>weights[i]*q.x))/sw,ym=sum(p.map((q,i)=>weights[i]*q.y))/sw
    const beta=p.map((q,i)=>weights[i]*((q.x-xm)*q.sy*q.sy+slope*(q.y-ym)*q.sx*q.sx-(slope*(q.x-xm)+(q.y-ym))*q.rho*q.sx*q.sy))
    return {weights,sw,xm,ym,beta}
  }
  for(iterations=1;iterations<=maxIterations;iterations++) {
    const {weights,xm,ym,beta}=params(b)
    const numerator=sum(p.map((q,i)=>weights[i]*beta[i]*(q.y-ym))),denominator=sum(p.map((q,i)=>weights[i]*beta[i]*(q.x-xm)))
    if(!Number.isFinite(denominator)||Math.abs(denominator)<1e-300)throw new Error('Regresión singular o vertical')
    const next=finite(numerator/denominator,'pendiente')
    if(Math.abs(next-b)<=tolerance*Math.max(1,Math.abs(next))){b=next;converged=true;break}
    b=next
  }
  if(!converged)throw new Error('York no converge; no se publican resultados parciales')
  const {weights,sw,xm,ym,beta}=params(b),a=ym-b*xm
  const adjusted=p.map((_,i)=>xm+beta[i]),adjustedMean=sum(adjusted.map((v,i)=>weights[i]*v))/sw
  const varianceB=1/sum(adjusted.map((v,i)=>weights[i]*(v-adjustedMean)**2)),varianceA=1/sw+adjustedMean**2*varianceB
  const normalizedCov=-adjustedMean*varianceB
  const slope=b*scaleY/scaleX,intercept=oy+scaleY*a-slope*ox
  const varSlope=varianceB*(scaleY/scaleX)**2
  const covAtOrigin=normalizedCov*scaleY*scaleY/scaleX
  const covariance=covAtOrigin-ox*varSlope
  const varIntercept=scaleY*scaleY*varianceA+ox*ox*varSlope-2*ox*covAtOrigin
  const chi2=sum(p.map((q,i)=>weights[i]*(q.y-a-b*q.x)**2)),df=p.length-2
  const slopeSigma=Math.sqrt(varSlope),interceptSigma=Math.sqrt(Math.max(0,varIntercept))
  for(const v of [slope,intercept,slopeSigma,interceptSigma,covariance,chi2])finite(v,'Resultado de York: rango numérico excedido')
  return {slope,intercept,slopeSigma,interceptSigma,covariance,chi2,mswd:df?chi2/df:null,probability:df?chiSquareSurvival(chi2,df):null,degreesOfFreedom:df,iterations,converged:true}
}
