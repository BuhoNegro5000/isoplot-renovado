import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parseDelimited,normalizeRows,numericCell} from '../lib/io/tabular.ts'
import {serializeProject,deserializeProject,canonical,digest} from '../lib/io/project.ts'
const options={x:0,y:1,sx:2,sy:3,rho:4,headerRow:1,sigmaLevel:2 as const,errorType:'percent' as const,decimal:'.' as const}
test('CSV quoting, multiline cells, BOM, escaped quotes and CRLF',()=>assert.deepEqual(parseDelimited('\ufeffX,Y\r\n"a,b","c""d"\r\n"line\nb",2'),[['X','Y'],['a,b','c"d'],['line\nb','2']]))
test('CSV rejects malformed quotes',()=>{assert.throws(()=>parseDelimited('"a'));assert.throws(()=>parseDelimited('a"b'));assert.throws(()=>parseDelimited('"a"b'))})
test('Strict regional numbers',()=>{assert.equal(numericCell('1,25',','),1.25);assert.equal(numericCell('1e-3'),.001);assert.throws(()=>numericCell('3x'));assert.throws(()=>numericCell(''));assert.throws(()=>numericCell('Infinity'));assert.throws(()=>numericCell(true))})
test('Percent 2sigma conversion retains row and rho',()=>{const r=normalizeRows([['x','y','sx','sy','rho'],[100,200,2,4,.5]],options)[0];assert.equal(r.uncertainty_x,1);assert.equal(r.uncertainty_y,4);assert.equal(r.correlation,.5);assert.equal(r.sourceRow,2)})
test('Missing sigma is rejected rather than silently invented',()=>{assert.throws(()=>normalizeRows([['x','y','sx','sy','rho'],[100,200,'',4,.5]],options),/Fila 2/);assert.throws(()=>normalizeRows([['x','y','sx','sy','rho'],[100,200,2,4,1]],options));assert.throws(()=>normalizeRows([['x','y'],[1,2]],{...options,sx:0}))})
test('An explicit row range imports one table from a multi-table worksheet',()=>{const r=normalizeRows([['x','y','sx','sy','rho'],[100,200,2,4,.5],['Unrelated documentation']],{...options,lastRow:2});assert.equal(r.length,1)})
test('Canonical SHA256 is independent of key order and forbids nonfinite',async()=>{assert.equal(await digest(canonical({b:2,a:1})),await digest(canonical({a:1,b:2})));assert.throws(()=>canonical({value:NaN}))})
test('Project roundtrip detects tampering',async()=>{const p={id:'p',name:'Test',created_at:'2026-11-30T00:00:00Z',updated_at:'2026-11-30T00:00:00Z',datasets:[]};const s=await serializeProject(p),r=await deserializeProject(s);assert.deepEqual(r.project,p);await assert.rejects(()=>deserializeProject(s.replace('Test','Alterado')),/huella/)})
test('Project rejects unsupported version',async()=>{await assert.rejects(()=>deserializeProject('{"format":"isoplot-project","schemaVersion":2}'))})
test('Project rejects an intact but incompatible laboratory request',async()=>{const p={id:'p',name:'Test',created_at:'2026-11-30T00:00:00Z',updated_at:'2026-11-30T00:00:00Z',datasets:[],laboratoryTables:[{id:'t',name:'Old',request:{method:'unknown',format:'unknown',data:[[1]],options:{}}}]};await assert.rejects(()=>serializeProject(p).then(deserializeProject),/laboratorio/)})
