/** Numerical primitives. No browser, React, filesystem or network dependency. */
export function finite(value: number, name = 'valor'): number {
  if (!Number.isFinite(value)) throw new Error(`${name}: debe ser finito`)
  return value
}
export function positive(value: number, name = 'incertidumbre'): number {
  finite(value, name)
  if (value <= 0) throw new Error(`${name}: debe ser mayor que cero`)
  return value
}
export function sum(values: number[]): number {
  let total = 0, correction = 0
  for (const v of values) { const y = v - correction; const next = total + y; correction = (next - total) - y; total = next }
  return total
}
// Lanczos approximation, coefficients from Numerical Recipes (g=7).
export function logGamma(z: number): number {
  const c = [676.5203681218851,-1259.1392167224028,771.32342877765313,-176.61502916214059,12.507343278686905,-0.13857109526572012,9.9843695780195716e-6,1.5056327351493116e-7]
  if (z < 0.5) return Math.log(Math.PI) - Math.log(Math.sin(Math.PI*z)) - logGamma(1-z)
  z -= 1
  let x = 0.99999999999980993
  c.forEach((v,i) => { x += v/(z+i+1) })
  const t=z+7.5
  return 0.5*Math.log(2*Math.PI)+(z+0.5)*Math.log(t)-t+Math.log(x)
}
/** Upper regularized incomplete gamma; series/continued fraction, relative tol 1e-14. */
export function gammaQ(a: number, x: number): number {
  positive(a,'forma'); finite(x)
  if (x < 0) throw new Error('Argumento gamma negativo')
  if (x === 0) return 1
  const factor=Math.exp(a*Math.log(x)-x-logGamma(a))
  if (x < a+1) {
    let term=1/a,total=term
    for(let n=1;n<=10000;n++) { term*=x/(a+n);total+=term; if(Math.abs(term)<Math.abs(total)*1e-14) return Math.max(0,Math.min(1,1-total*factor)) }
  } else {
    const tiny=1e-300; let b=x+1-a,c=1/tiny,d=1/b,h=d
    for(let n=1;n<=10000;n++) { const an=-n*(n-a);b+=2;d=an*d+b;if(Math.abs(d)<tiny)d=tiny;c=b+an/c;if(Math.abs(c)<tiny)c=tiny;d=1/d;const delta=d*c;h*=delta;if(Math.abs(delta-1)<1e-14)return Math.max(0,Math.min(1,factor*h)) }
  }
  throw new Error('La probabilidad no converge')
}
export function chiSquareSurvival(chi2: number, degreesOfFreedom: number): number {
  if (!Number.isInteger(degreesOfFreedom)||degreesOfFreedom<1) throw new Error('Grados de libertad insuficientes')
  return gammaQ(degreesOfFreedom/2,finite(chi2)/2)
}
export function bisect(fn: (x:number)=>number, lo: number, hi: number, tolerance=1e-5): number {
  let flo=finite(fn(lo)),fhi=finite(fn(hi))
  if(flo===0)return lo
  if(fhi===0)return hi
  if(flo*fhi>0)throw new Error('No hay una raíz acotada en el intervalo')
  for(let i=0;i<200;i++) { const mid=(lo+hi)/2,fm=finite(fn(mid));if(fm===0||hi-lo<tolerance)return mid;if(flo*fm<=0){hi=mid;fhi=fm}else{lo=mid;flo=fm} }
  throw new Error('La raíz no converge')
}
