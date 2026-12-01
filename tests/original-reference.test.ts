import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {yorkRegression} from '../lib/science/regression.ts'
import {convertConcordia} from '../lib/science/concordia.ts'
const fixture=JSON.parse(fs.readFileSync(new URL('./fixtures/original-concordia.json',import.meta.url),'utf8'))
test('Original workbook observations agree with independent SciPy objective minimization',()=>{
  const points=fixture.rows.map((r:number[])=>({x:r[0],y:r[2],sx:r[0]*r[1]/200,sy:r[2]*r[3]/200,rho:r[4]})),fit=yorkRegression(points)
  for(const key of ['slope','intercept','chi2','mswd','probability'] as const)assert.ok(Math.abs(fit[key]!-fixture.reference[key])<1e-7,`${key}: ${fit[key]} != ${fixture.reference[key]}`)
})
test('Original first concordia observation transforms to paired Tera-Wasserburg values',()=>{
  const r=fixture.rows[0],t=convertConcordia({x:r[0],y:r[2],sx:r[0]*r[1]/200,sy:r[2]*r[3]/200,rho:r[4]},'wetherill')
  assert.ok(Math.abs(t.x-25.094102885821833)<1e-10);assert.ok(Math.abs(t.y-.05131)<1e-10)
  // Workbook displays this uncertainty rounded to 0.156 percent (2 sigma).
  assert.equal(Number((t.sy/t.y*200).toFixed(3)),.156)
})
