import {finite,positive,sum} from './math.ts'
import {weightedMean} from './statistics.ts'
export interface Step {gas:number;age:number;sigma:number}
/** Descriptive full-spectrum mean; automatic plateau parity is deliberately not claimed. */
export function ageSpectrum(steps:Step[]) {
  if(!steps.length)throw new Error('No hay pasos de calentamiento')
  steps.forEach(s=>{positive(s.gas,'39Ar por paso');finite(s.age,'edad');positive(s.sigma,'sigma edad')})
  const total=sum(steps.map(s=>s.gas));let cumulative=0
  return steps.map((s,index)=>{const left=cumulative/total;cumulative+=s.gas;const right=cumulative/total;return {...s,index,left,right,mid:(left+right)/2}})
}
/** Explicit user selection, not an automatic plateau certification. Errors exclude common J. */
export function selectedStepMean(steps:Step[],first:number,last:number) {
  const spectrum=ageSpectrum(steps)
  if(!Number.isInteger(first)||!Number.isInteger(last)||first<0||last>=steps.length||last-first<2)throw new Error('Selecciona al menos tres pasos contiguos')
  const subset=steps.slice(first,last+1),mean=weightedMean(subset.map(s=>s.age),subset.map(s=>s.sigma))
  return {...mean,gasFraction:spectrum[last].right-spectrum[first].left,first,last,selection:'manual' as const}
}
