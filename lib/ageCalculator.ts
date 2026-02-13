/**
 * Age calculation algorithms for various isotopic systems
 * Based on Isoplot documentation
 */

// Decay constants (in yr^-1)
export const DECAY_CONSTANTS = {
  U238: 1.55125e-10,
  U235: 9.8485e-10,
  U232: 4.9475e-11,
  K40: 5.581e-11,
  Rb87: 1.42e-11,
  Sm147: 6.54e-12,
  Re187: 1.666e-11,
  Lu176: 1.865e-11,
  Ca40_K40: 4.962e-10,
}

// Reference ratios
export const REFERENCE_RATIOS = {
  U238_U235: 137.88,
  Pb206_Pb204_initial: 9.307,
  Pb207_Pb204_initial: 10.294,
  Pb208_Pb204_initial: 29.476,
}

// U-Pb Age calculation (Concordia)
export function calculateUPbAge(
  ratio206_238: number,
  ratio207_235: number,
  ratio207_206: number
): { age206_238: number; age207_235: number; age207_206: number; concordia: boolean } {
  const lambda238 = DECAY_CONSTANTS.U238
  const lambda235 = DECAY_CONSTANTS.U235

  // Age from 206Pb/238U
  const age206_238 = (1 / lambda238) * Math.log(1 + ratio206_238)

  // Age from 207Pb/235U
  const age207_235 = (1 / lambda235) * Math.log(1 + ratio207_235)

  // Age from 207Pb/206Pb
  const ratio207_206_modern = REFERENCE_RATIOS.Pb207_Pb204_initial / REFERENCE_RATIOS.Pb206_Pb204_initial
  const age207_206 = (1 / lambda238) * Math.log((ratio207_206 - ratio207_206_modern) / (1 - ratio207_206_modern))

  // Concordia check: ages should be similar
  const concordia = Math.abs(age206_238 - age207_235) / Math.max(age206_238, age207_235) < 0.05

  return { age206_238, age207_235, age207_206, concordia }
}

// Ar-Ar Age calculation
export function calculateArArAge(ratio40Ar_39Ar: number): number {
  const lambda40K = DECAY_CONSTANTS.K40
  // Simplified: 40Ar/39Ar ratio to age
  // Typical formula: age = (1/lambda) * ln(40Ar/39Ar * J + 1)
  // Where J is the irradiation parameter
  return (1 / lambda40K) * Math.log(ratio40Ar_39Ar + 1)
}

// Rb-Sr Isochron Age
export function calculateRbSrAge(ratio87Sr_86Sr: number, ratio87Rb_86Sr: number): number {
  const lambda87Rb = DECAY_CONSTANTS.Rb87
  if (ratio87Sr_86Sr <= 1 || ratio87Rb_86Sr <= 0) return 0

  const slope = ratio87Sr_86Sr - ratio87Rb_86Sr
  return (1 / lambda87Rb) * Math.log(slope) * (slope > 0 ? 1 : 0)
}

// Sm-Nd Isochron Age
export function calculateSmNdAge(ratio143Nd_144Nd: number, ratio147Sm_144Nd: number): number {
  const lambda147Sm = DECAY_CONSTANTS.Sm147
  const initialRatio = 0.511855 // Modern CHUR value

  const slope = ratio143Nd_144Nd - initialRatio
  if (slope <= 0) return 0

  return (1 / lambda147Sm) * Math.log(1 + (slope / ratio147Sm_144Nd))
}

// Re-Os Isochron Age
export function calculateReOsAge(ratio187Os_188Os: number, ratio187Re_188Os: number): number {
  const lambda187Re = DECAY_CONSTANTS.Re187
  const initialRatio = 0.127 // Primitive mantle value

  const slope = ratio187Os_188Os - initialRatio
  if (slope <= 0 || ratio187Re_188Os <= 0) return 0

  return (1 / lambda187Re) * Math.log(1 + (slope / ratio187Re_188Os))
}

// Lu-Hf Isochron Age
export function calculateLuHfAge(ratio176Hf_177Hf: number, ratio176Lu_177Hf: number): number {
  const lambda176Lu = DECAY_CONSTANTS.Lu176
  const initialRatio = 0.282785 // Chondritic value

  const slope = ratio176Hf_177Hf - initialRatio
  if (slope <= 0 || ratio176Lu_177Hf <= 0) return 0

  return (1 / lambda176Lu) * Math.log(1 + (slope / ratio176Lu_177Hf))
}

// Calculate concordia intercept ages (simplified)
export function calculateConcordiaIntercept(
  xs: number[],
  ys: number[],
  wxs: number[],
  wys: number[]
): { upperIntercept: number; lowerIntercept: number } {
  // This is a simplified version - full implementation requires iterative solving
  // of the concordia curve intersection with the regression line

  if (xs.length < 2) {
    return { upperIntercept: 0, lowerIntercept: 0 }
  }

  // Get rough estimates from the data
  const minAge = Math.min(...xs)
  const maxAge = Math.max(...xs)

  return {
    upperIntercept: maxAge * 1e6,
    lowerIntercept: minAge * 1e6,
  }
}

// Convert age to different units
export function convertAge(ageInYears: number, unit: 'years' | 'ka' | 'ma' | 'ga'): number {
  const conversions = {
    years: 1,
    ka: 1e3,
    ma: 1e6,
    ga: 1e9,
  }
  return ageInYears / conversions[unit]
}

// Format age with uncertainty
export function formatAge(age: number, uncertainty?: number, unit: 'ma' | 'ka' = 'ma'): string {
  const convertedAge = convertAge(age, unit)
  const convertedUncertainty = uncertainty ? convertAge(uncertainty, unit) : undefined

  if (convertedUncertainty) {
    return `${convertedAge.toFixed(2)} ± ${convertedUncertainty.toFixed(2)} ${unit}`
  }
  return `${convertedAge.toFixed(2)} ${unit}`
}
