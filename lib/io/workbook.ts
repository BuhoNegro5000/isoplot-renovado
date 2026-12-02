import * as XLSX from 'xlsx'
import {ENGINE_VERSION,CONSTANTS} from '../science/ages.ts'
export interface SheetData {name:string;rows:unknown[][];formulaCells:string[];uncachedFormulaCells:string[]}
export function readWorkbook(bytes:ArrayBuffer):SheetData[] {
  const workbook=XLSX.read(bytes,{type:'array',cellFormula:true,cellDates:false,bookVBA:false})
  return workbook.SheetNames.map(name=>{
    const sheet=workbook.Sheets[name],formulaCells:string[]=[],uncachedFormulaCells:string[]=[]
    for(const [address,cell] of Object.entries(sheet))if(!address.startsWith('!')&&cell.f){formulaCells.push(address);if(cell.v===undefined||cell.v===null)uncachedFormulaCells.push(address)}
    return {name,rows:XLSX.utils.sheet_to_json<unknown[]>(sheet,{header:1,raw:true,defval:null,blankrows:true}),formulaCells,uncachedFormulaCells}
  })
}
export function uncachedInRange(sheet:SheetData,first:number,last:number,columns:number[]):string[]{return sheet.uncachedFormulaCells.filter(address=>{const c=XLSX.utils.decode_cell(address);return c.r>=first-1&&c.r<last&&columns.includes(c.c)})}
export function exportAnalysisWorkbook(name:string,columns:string[],data:number[][],run:unknown):ArrayBuffer {
  const wb=XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([columns,...data]),'Entrada')
  const text=JSON.stringify(run),parts=Array.from({length:Math.ceil(text.length/30000)},(_,i)=>[i+1,text.slice(i*30000,(i+1)*30000)])
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['Parte JSON','Análisis y trazabilidad'],...parts]),'Resultado')
  const record=run as {result?:unknown;input?:{exclusions?:{row:number;reason:string}[]};implementation?:unknown;settings?:unknown}
  const numeric:(string|number|boolean|null)[][]=[['Parámetro','Valor']]
  function flatten(value:unknown,key:string){if(value===null||typeof value==='string'||typeof value==='number'||typeof value==='boolean'){numeric.push([key,value]);return}if(value&&typeof value==='object')for(const [k,v]of Object.entries(value)){if(k==='plotpar')continue;flatten(v,key?key+'.'+k:k)}}
  flatten(record.result,'')
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(numeric),'Valores numéricos')
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['Fila original','Motivo de exclusión'],...(record.input?.exclusions??[]).map(e=>[e.row,e.reason])]),'Decisiones')
  const metadata:(string|number|boolean|null)[][]=[];const resultRows=numeric.slice();numeric.length=0;flatten(record.settings,'Constantes');flatten(record.implementation,'Implementación');metadata.push(...numeric);numeric.length=0;numeric.push(...resultRows)
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['Campo','Valor'],...metadata]),'Constantes y motor')
  wb.Props={Title:name,Subject:'ISOPLOT: entrada explícita y resultado trazable'}
  return XLSX.write(wb,{type:'array',bookType:'xlsx',compression:true}) as ArrayBuffer
}
export function exportWorkbook(dataset:{name:string;system_type:string;data_points:{id:string;value_x:number;value_y:number;uncertainty_x:number;uncertainty_y:number;correlation?:number;sourceRow?:number;excluded?:boolean;exclusionReason?:string}[];metadata?:unknown},runs:unknown[]=[]):ArrayBuffer {
  const wb=XLSX.utils.book_new()
  const table=[['id','X','Y','sigma_X','sigma_Y','rho','source_row','excluded','exclusion_reason'],...dataset.data_points.map(p=>[p.id,p.value_x,p.value_y,p.uncertainty_x,p.uncertainty_y,p.correlation??0,p.sourceRow??null,p.excluded??false,p.exclusionReason??''])]
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(table),'Datos')
  const metadata=JSON.stringify(dataset.metadata??{}),metadataParts=Array.from({length:Math.ceil(metadata.length/30000)},(_,i)=>['Metadatos JSON parte '+(i+1),metadata.slice(i*30000,(i+1)*30000)])
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['Campo','Valor'],['Dataset',dataset.name],['Sistema',dataset.system_type],['Motor',ENGINE_VERSION],['Errores','Absolutos 1 sigma'],...metadataParts,...Object.entries(CONSTANTS)]),'Metadatos')
  const source=(dataset.metadata as {source?:{rawRows:unknown[][]}}|undefined)?.source
  if(source?.rawRows)XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(source.rawRows),'Origen')
  const cells=runs.flatMap((r,i)=>{const text=JSON.stringify(r);return Array.from({length:Math.ceil(text.length/30000)},(_,j)=>[i+1,j+1,text.slice(j*30000,(j+1)*30000)])})
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['Analisis','Parte JSON','Contenido'],...cells]),'Resultados')
  return XLSX.write(wb,{type:'array',bookType:'xlsx',compression:true}) as ArrayBuffer
}
