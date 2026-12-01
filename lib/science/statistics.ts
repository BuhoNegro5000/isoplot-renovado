import { finite, positive, sum, chiSquareSurvival } from './math.ts'
export interface MeanResult { mean:number; internalSigma:number; chi2:number; mswd:number|null; probability:number|null; degreesOfFreedom:number; n:number }
/** Independent observations with absolute 1-sigma errors; analytical error only. */
export function weightedMean(values:number[], sigmas:number[]):MeanResult {
  if(!values.length||values.length!==sigmas.length)throw new Error('Valores y errores deben tener la misma longitud no vacía')
  values.forEach(v=>finite(v));sigmas.forEach(v=>positive(v))
  const scale=Math.min(...sigmas),weights=sigmas.map(s=>(scale/s)**2),w=sum(weights)
  const origin=values[0],mean=origin+sum(values.map((v,i)=>(v-origin)*weights[i]))/w
  const chi2=finite(sum(values.map((v,i)=>((v-mean)/sigmas[i])**2)),'Rango numérico de chi cuadrado'),df=values.length-1
  return {mean,internalSigma:scale/Math.sqrt(w),chi2,mswd:df?chi2/df:null,probability:df?chiSquareSurvival(chi2,df):null,degreesOfFreedom:df,n:values.length}
}
export function histogram(values:number[], bins=20):{bin:number;count:number}[] {
  if(!values.length||!Number.isInteger(bins)||bins<1||bins>10000)throw new Error('Histograma: datos o número de intervalos inválidos')
  values.forEach(v=>finite(v))
  const lo=Math.min(...values),hi=Math.max(...values)
  if(lo===hi)return [{bin:lo,count:values.length}]
  const width=(hi-lo)/bins,counts=Array<number>(bins).fill(0)
  values.forEach(v=>counts[Math.min(bins-1,Math.floor((v-lo)/width))]++)
  return counts.map((count,i)=>({bin:lo+(i+0.5)*width,count}))
}
/** Sum of Gaussian probability densities normalized to integrate to one. */
export function gaussianDensity(values:number[], sigmas:number[], count=250):{value:number;density:number}[] {
  weightedMean(values,sigmas)
  if(!Number.isInteger(count)||count<2||count>10000)throw new Error('Número de muestras inválido')
  const lo=Math.min(...values.map((v,i)=>v-5*sigmas[i])),hi=Math.max(...values.map((v,i)=>v+5*sigmas[i]))
  return Array.from({length:count},(_,i)=>{const value=lo+(hi-lo)*i/(count-1);return {value,density:sum(values.map((v,j)=>Math.exp(-0.5*((value-v)/sigmas[j])**2)/(sigmas[j]*Math.sqrt(2*Math.PI))))/values.length}})
}
