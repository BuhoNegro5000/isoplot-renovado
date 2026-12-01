import {positive,finite,bisect} from './math.ts'
/** Historical Isoplot-compatible nominal values, NOT an assertion of modern recommended values. */
export const CONSTANTS = Object.freeze({id:'isoplot-legacy-nominal-v1',U238:1.55125e-10,U235:9.8485e-10,Th232:4.9475e-11,Rb87:1.42e-11,Sm147:6.54e-12,Re187:1.666e-11,Lu176:1.865e-11,K40:5.543e-10,U238_U235:137.88})
export const ENGINE_VERSION='0.2.0-foundation'
export const ISOCHRONS={ 'Rb-Sr':CONSTANTS.Rb87,'Sm-Nd':CONSTANTS.Sm147,'Re-Os':CONSTANTS.Re187,'Lu-Hf':CONSTANTS.Lu176 } as const
export function ratioAge(ratio:number,lambda:number):number {
  finite(ratio);positive(lambda,'lambda');if(ratio<0)throw new Error('Razón radiogénica negativa')
  return Math.log1p(ratio)/lambda
}
export function isochronAge(slope:number,slopeSigma:number,system:keyof typeof ISOCHRONS) {
  finite(slope);finite(slopeSigma);if(slope<=-1||slopeSigma<0)throw new Error('Pendiente o error fuera de dominio')
  const lambda=ISOCHRONS[system];if(!lambda)throw new Error('Sistema sin conversión de pendiente implementada')
  return {ageYears:Math.log1p(slope)/lambda,sigmaYears:slopeSigma/(lambda*(1+slope)),constantsId:CONSTANTS.id}
}
export function pb76Ratio(ageYears:number):number {
  finite(ageYears);if(ageYears<0||ageYears>4.6e9)throw new Error('Edad fuera de 0–4600 Ma')
  if(ageYears===0)return CONSTANTS.U235/CONSTANTS.U238/CONSTANTS.U238_U235
  return Math.expm1(CONSTANTS.U235*ageYears)/Math.expm1(CONSTANTS.U238*ageYears)/CONSTANTS.U238_U235
}
export function pb76Age(ratio:number):number {positive(ratio,'207Pb/206Pb');return bisect(t=>pb76Ratio(t)-ratio,0,4.6e9)}
export function arArAge(radiogenic40Ar39Ar:number,J:number,lambda=CONSTANTS.K40):number {
  finite(radiogenic40Ar39Ar);positive(J,'J');positive(lambda,'lambda total K40');if(radiogenic40Ar39Ar<0)throw new Error('Razón Ar negativa')
  return Math.log1p(J*radiogenic40Ar39Ar)/lambda
}
