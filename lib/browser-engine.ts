'use client'
import type {WebR} from 'webr'
import type {EngineRequest,EngineResult} from './engine-types'
import {validateRequest} from '../engine/request-validation.cjs'
import {digest} from './io/project'

let runtime:Promise<WebR>|undefined,active=false
let rejectActive:((reason:Error)=>void)|undefined
const implementations=new WeakMap<WebR,unknown>()
function status(message:string){window.dispatchEvent(new CustomEvent('isoplot-engine-status',{detail:message}))}
async function unpack(r:WebR,name:string){
  const response=await fetch(`/engine/${name}-package.json`);if(!response.ok)throw Error(`No se pudo cargar ${name}`)
  const pkg=await response.json() as {files:{path:string;data:string}[]}
  const root='/home/web_user/library/'+(name==='mass'?'MASS':'IsoplotR')
  const dirs=new Set(['/home/web_user/library',root])
  for(const file of pkg.files){let directory=root;for(const part of file.path.split('/').slice(0,-1)){directory+='/'+part;dirs.add(directory)}}
  for(const dir of dirs)try{await r.FS.mkdir(dir)}catch{}
  for(const file of pkg.files)await r.FS.writeFile(root+'/'+file.path,Uint8Array.from(atob(file.data),c=>c.charCodeAt(0)))
}
async function initialise(){
  status('Preparando motor científico local…')
  const moduleUrl='/webr/webr.js'
  const module=await import(/* webpackIgnore: true */ moduleUrl) as {WebR:typeof WebR}
  const manifest=await(await fetch('/engine/build-manifest.json',{cache:'no-cache'})).json()
  const r=new module.WebR({baseUrl:new URL('/webr/',location.href).href,channelType:3})
  await r.init();await unpack(r,'mass');await unpack(r,'isoplotr')
  await r.evalRVoid('.libPaths(c("/home/web_user/library",.libPaths())); suppressWarnings(library(IsoplotR)); stopifnot(as.character(packageVersion("IsoplotR"))=="7.2")')
  await r.FS.mkdir('/isoplot')
  for(const filename of ['worker.R','legacy.R','utilities.R','advanced.R','variants.R','original-constants.json']){const response=await fetch('/engine/'+filename);if(!response.ok)throw Error(`Falta recurso científico: ${filename}`);const bytes=new Uint8Array(await response.arrayBuffer());if(await digest(bytes.buffer)!==manifest.files[filename])throw Error('La huella del motor no coincide: recarga la aplicación');await r.FS.writeFile('/isoplot/'+filename,bytes)}
  implementations.set(r,manifest);status('Motor listo · cálculos en este dispositivo');return r
}
export async function runBrowserAnalysis(request:EngineRequest):Promise<EngineResult>{
  if(active)throw Error('Ya hay un cálculo en curso');const checked=validateRequest(request);active=true
  const cancelled=new Promise<never>((_,reject)=>{rejectActive=reject})
  const operation=(async()=>{
    if(!runtime){const pending=initialise().catch(e=>{if(runtime===pending)runtime=undefined;throw e});runtime=pending}
    const r=await runtime,job='/isoplot/job-'+crypto.randomUUID();await r.FS.mkdir(job)
    const write=async(name:string,text:string)=>r.FS.writeFile(job+'/'+name,new TextEncoder().encode(text))
    await write('data.csv',checked.analysisData.map((row:number[])=>row.join(',')).join('\n')+'\n')
    await write('options.tsv',Object.entries(checked.options).map(([k,v])=>`${k}\t${v}`).join('\n')+'\n')
    if(checked.customConstants.length)await write('constants.tsv',checked.customConstants.map((c:{nuclide:string;value:number;sigma:number})=>`${c.nuclide}\t${c.value}\t${c.sigma}`).join('\n')+'\n')
    const input={data:checked.data,options:checked.options,format:request.format,customConstants:checked.customConstants,exclusions:checked.exclusions}
    const inputHash=await digest(JSON.stringify({method:request.method,format:request.format,data:checked.data,options:checked.options,customConstants:checked.customConstants,exclusions:checked.exclusions})),started=new Date().toISOString()
    status('Calculando en este dispositivo…')
    await r.evalRVoid(`local({.isoplot_args<-c(${JSON.stringify(job)},"/isoplot/worker.R");source("/isoplot/worker.R",local=environment())})`)
    const result=JSON.parse(new TextDecoder().decode(await r.FS.readFile(job+'/result.json')))
    if(!result.ok)throw Error(result.error)
    let svg='';try{svg=new TextDecoder().decode(await r.FS.readFile(job+'/plot.svg'))}catch{}
    const implementation=implementations.get(r)
    const payload={...result,implementation,methodId:request.method,input,inputHash,started,completed:new Date().toISOString(),svg}
    status('Motor listo · cálculos en este dispositivo');return {...payload,sha256:await digest(JSON.stringify(payload))}
  })()
  try{return await Promise.race([operation,cancelled])}finally{active=false;rejectActive=undefined}
}
export async function cancelBrowserAnalysis(){if(active){const pending=runtime;runtime=undefined;rejectActive?.(Error('Cálculo cancelado'));void pending?.then(r=>r.close()).catch(()=>{});status('Cálculo cancelado · motor reiniciable');return true}return false}
