import {CONSTANTS,ENGINE_VERSION} from '../science/ages.ts'
import {positive,finite} from '../science/math.ts'
import catalog from '../../engine/catalog.json' with {type:'json'}
export function canonical(value:unknown):string {
  if(value===null)return 'null'
  if(typeof value==='number'){finite(value);return JSON.stringify(value)}
  if(typeof value==='string'||typeof value==='boolean')return JSON.stringify(value)
  if(value instanceof Date)return JSON.stringify(value.toISOString())
  if(Array.isArray(value))return '['+value.map(v=>canonical(v)).join(',')+']'
  if(typeof value==='object'){const o=value as Record<string,unknown>;return '{'+Object.keys(o).filter(k=>o[k]!==undefined).sort().map(k=>JSON.stringify(k)+':'+canonical(o[k])).join(',')+'}'}
  throw new Error('El proyecto contiene valores no serializables')
}
export async function digest(data:string|ArrayBuffer):Promise<string> {
  const bytes=typeof data==='string'?new TextEncoder().encode(data):data
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(b=>b.toString(16).padStart(2,'0')).join('')
}
export interface ProjectEnvelope {format:'isoplot-project';schemaVersion:1;engineVersion:string;constants:typeof CONSTANTS;project:unknown;sha256:string}
export async function serializeProject(project:unknown):Promise<string> {
  const payload={format:'isoplot-project' as const,schemaVersion:1 as const,engineVersion:ENGINE_VERSION,constants:CONSTANTS,project}
  return JSON.stringify({...payload,sha256:await digest(canonical(payload))},null,2)
}
export async function deserializeProject(text:string):Promise<ProjectEnvelope> {
  const raw=JSON.parse(text) as ProjectEnvelope
  if(raw.format!=='isoplot-project'||raw.schemaVersion!==1)throw new Error('Formato o versión de proyecto no compatible')
  const {sha256,...payload}=raw
  if(await digest(canonical(payload))!==sha256)throw new Error('La huella del proyecto no coincide: archivo alterado o incompleto')
  if(raw.engineVersion!==ENGINE_VERSION||canonical(raw.constants)!==canonical(CONSTANTS))throw new Error('Versión de motor o constantes diferente: se requiere una migración explícita')
  const p=raw.project as {id?:unknown;name?:unknown;datasets?:unknown;created_at?:unknown;updated_at?:unknown;laboratoryTables?:unknown}
  if(!p||typeof p.id!=='string'||!p.id||typeof p.name!=='string'||!p.name.trim()||!Array.isArray(p.datasets))throw new Error('Proyecto inválido')
  if(!Number.isFinite(Date.parse(String(p.created_at)))||!Number.isFinite(Date.parse(String(p.updated_at))))throw new Error('Fechas de proyecto inválidas')
  if(p.laboratoryTables!==undefined){
    if(!Array.isArray(p.laboratoryTables))throw new Error('Tablas de laboratorio inválidas')
    const tableIds=new Set<string>()
    for(const table of p.laboratoryTables){
      const method=catalog.find(m=>m.id===table?.request?.method),format=method?.formats.find(f=>f.id===table?.request?.format)
      if(!table||typeof table.id!=='string'||!table.id||tableIds.has(table.id)||typeof table.name!=='string'||!method||!format||!table.request.options||typeof table.request.options!=='object'||!Array.isArray(table.request.data)||table.request.data.length<method.minRows||table.request.data.length>20000)throw new Error('Tabla de laboratorio incompatible o incompleta')
      tableIds.add(table.id)
      for(const row of table.request.data){if(!Array.isArray(row)||row.length!==format.columns.length||row.some(v=>typeof v!=='number'||!Number.isFinite(v)))throw new Error('Matriz de laboratorio inválida')}
      if(table.request.customConstants!==undefined&&(!Array.isArray(table.request.customConstants)||table.request.customConstants.some((c:{nuclide?:unknown;value?:unknown;sigma?:unknown})=>!c||typeof c.nuclide!=='string'||typeof c.value!=='number'||!Number.isFinite(c.value)||c.value<=0||typeof c.sigma!=='number'||!Number.isFinite(c.sigma)||c.sigma<0)))throw new Error('Constantes de laboratorio inválidas')
    }
  }
  const ids=new Set<string>()
  for(const d of p.datasets as {id:string;name:string;system_type:string;data_points:{id:string;value_x:number;value_y:number;uncertainty_x:number;uncertainty_y:number;correlation?:number;excluded?:boolean;exclusionReason?:string}[]}[]){
    if(typeof d.id!=='string'||ids.has(d.id)||typeof d.name!=='string'||!Array.isArray(d.data_points)||!['U-Pb','Ar-Ar','Rb-Sr','Sm-Nd','Re-Os','Lu-Hf','Th-U'].includes(d.system_type))throw new Error('Dataset inválido o duplicado')
    ids.add(d.id)
    const metadata=(d as unknown as {metadata?:{schemaVersion:number;uncertainty:string;representation:string;ageUnit:string;conventionConfirmed:boolean}}).metadata
    if(!metadata||metadata.schemaVersion!==1||metadata.uncertainty!=='absolute-1sigma'||!['wetherill','tera-wasserburg'].includes(metadata.representation)||!['years','ka','ma'].includes(metadata.ageUnit)||metadata.conventionConfirmed!==true)throw new Error('Dataset sin convenciones científicas válidas; requiere migración')
    const pointIds=new Set<string>()
    for(const q of d.data_points){if(typeof q.id!=='string'||pointIds.has(q.id))throw new Error('Identificador de medición inválido');pointIds.add(q.id);finite(q.value_x);finite(q.value_y);positive(q.uncertainty_x);positive(q.uncertainty_y);finite(q.correlation??0,'rho');if(Math.abs(q.correlation??0)>=1)throw new Error('Covarianza singular');if(q.excluded&&!q.exclusionReason?.trim())throw new Error('Exclusión sin motivo')}
  }
  return raw
}
