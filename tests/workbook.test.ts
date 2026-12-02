import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readWorkbook,exportWorkbook,exportAnalysisWorkbook,uncachedInRange} from '../lib/io/workbook.ts'
import {normalizeRows} from '../lib/io/tabular.ts'
import * as XLSX from 'xlsx'
test('Excel XLSX roundtrip retains IEEE doubles, rho and excluded observations',()=>{
  const input={name:'Precisión',system_type:'U-Pb',metadata:{uncertainty:'absolute-1sigma'},data_points:[{id:'p1',value_x:1.2345678901234567,value_y:.03985,uncertainty_x:.00012,uncertainty_y:.00005,correlation:.789783009513522,sourceRow:4,excluded:true,exclusionReason:'control'}]}
  const bytes=exportWorkbook(input),sheets=readWorkbook(bytes),data=sheets.find(s=>s.name==='Datos')!
  const r=normalizeRows(data.rows,{x:1,y:2,sx:3,sy:4,rho:5,headerRow:1,sigmaLevel:1,errorType:'absolute',decimal:'.'})[0]
  assert.equal(r.value_x,input.data_points[0].value_x);assert.equal(r.correlation,input.data_points[0].correlation)
  assert.equal(data.rows[1][7],true);assert.equal(data.rows[1][8],'control')
})
test('Legacy BIFF XLS reading, without Excel or macro execution',()=>{
  const w=XLSX.utils.book_new();XLSX.utils.book_append_sheet(w,XLSX.utils.aoa_to_sheet([['x','y'],[1.25,2.5]]),'Antiguo')
  const bytes=XLSX.write(w,{type:'array',bookType:'biff8'}) as ArrayBuffer
  assert.equal(readWorkbook(bytes)[0].rows[1][0],1.25)
})
test('Large provenance records are split into Excel-compatible cells',()=>{const input={name:'Large',system_type:'Rb-Sr',data_points:[],metadata:{note:'x'.repeat(70000)}};const bytes=exportWorkbook(input),sheet=readWorkbook(bytes).find(s=>s.name==='Metadatos')!;const parts=sheet.rows.filter(r=>String(r[0]).startsWith('Metadatos JSON parte '));assert.equal(parts.length,3);assert.equal(JSON.parse(parts.map(r=>r[1]).join('')).note.length,70000)})
test('Formula cells without saved result are identified',()=>{
  const w=XLSX.utils.book_new(),s=XLSX.utils.aoa_to_sheet([['X'],[1]])
  s.A2={t:'n',f:'1+1'};XLSX.utils.book_append_sheet(w,s,'Formula')
  const r=readWorkbook(XLSX.write(w,{type:'array',bookType:'xlsx'}) as ArrayBuffer)[0]
  assert.deepEqual(r.formulaCells,['A2']);assert.deepEqual(r.uncachedFormulaCells,['A2'])
})
test('Laboratory XLSX exposes numerical output, decisions and full provenance',()=>{const value=1.2345678901234567;const sheets=readWorkbook(exportAnalysisWorkbook('Lab',['X','sX'],[[value,.1]],{result:{ageMa:value},input:{exclusions:[{row:2,reason:'Control'}]},settings:{lambda:{U238:[.000155125,0]}},implementation:{version:'0.4.0'}}));assert.equal(sheets.find(s=>s.name==='Entrada')!.rows[1][0],value);assert.equal(sheets.find(s=>s.name==='Valores numéricos')!.rows[1][1],value);assert.equal(sheets.find(s=>s.name==='Decisiones')!.rows[1][1],'Control')})
test('Only selected formula cells block an import',()=>{const sheet={name:'Multi-table',rows:[],formulaCells:['A2','F200'],uncachedFormulaCells:['A2','F200']};assert.deepEqual(uncachedInRange(sheet,1,10,[0,1]),['A2']);assert.deepEqual(uncachedInRange(sheet,3,10,[0,1]),[])})
