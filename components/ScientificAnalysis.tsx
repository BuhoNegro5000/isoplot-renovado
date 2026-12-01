'use client'
import {useMemo,useState} from 'react'
import {type Dataset,useAppStore} from '@/lib/store'
import {weightedMean,histogram} from '@/lib/science/statistics'
import {yorkRegression,type XY} from '@/lib/science/regression'
import {isochronAge,ISOCHRONS,ENGINE_VERSION,CONSTANTS} from '@/lib/science/ages'
import {concordiaPoint,convertConcordia,concordiaIntercepts} from '@/lib/science/concordia'
import {ageSpectrum,selectedStepMean} from '@/lib/science/argon'
import {canonical,digest} from '@/lib/io/project'
import {download} from '@/lib/io/download'
import {Button} from '@/components/ui/button'
import {Card,CardHeader,CardTitle,CardContent} from '@/components/ui/card'
import ScientificPlot from './ScientificPlot'
type Mode='statistics'|'concordia'|'isochron'|'arar'
export default function ScientificAnalysis({dataset,mode,projectId}:{dataset:Dataset;mode:Mode;projectId:string}) {
  const [view,setView]=useState<'wetherill'|'tera-wasserburg'>('wetherill'),[first,setFirst]=useState(1),[last,setLast]=useState(dataset.data_points.length),[message,setMessage]=useState('')
  const projects=useAppStore(s=>s.projects),updateProject=useAppStore(s=>s.updateProject)
  const calculation=useMemo(()=>{
    try {
      if(!dataset.metadata?.conventionConfirmed)throw new Error('Confirma las convenciones del dataset en la pestaña Datos antes de calcular')
      const active=dataset.data_points.filter(p=>!p.excluded)
      if(!active.length)throw new Error('No hay mediciones incluidas')
      const data:XY[]=active.map(p=>({x:p.value_x,y:p.value_y,sx:p.uncertainty_x,sy:p.uncertainty_y,rho:p.correlation??0}))
      if(mode==='statistics')return {result:{x:weightedMean(data.map(p=>p.x),data.map(p=>p.sx)),y:weightedMean(data.map(p=>p.y),data.map(p=>p.sy)),histogramX:histogram(data.map(p=>p.x))},points:data,curve:[],line:[],xLabel:'X',yLabel:'Y',note:'Media por inversa de varianza. Incertidumbres internas de 1σ; sin corrección por dispersión externa.'}
      if(mode==='arar'){
        if(active.length!==dataset.data_points.length)throw new Error('El espectro conserva todos los pasos. Reintegra los pasos excluidos y selecciona un intervalo contiguo')
        const steps=active.map(p=>({gas:p.value_x,age:p.value_y,sigma:p.uncertainty_y})),spectrum=ageSpectrum(steps),selected=selectedStepMean(steps,first-1,last-1)
        return {result:{...selected,ageUnit:dataset.metadata.ageUnit},points:spectrum.map(p=>({x:p.mid*100,y:p.age,sx:(p.right-p.left)*50,sy:p.sigma,rho:0})),curve:[],line:[],xLabel:'39Ar acumulado (%)',yLabel:`Edad (${dataset.metadata.ageUnit})`,note:'Selección manual de pasos contiguos; no certifica meseta automática. Errores sin contribución común de J. Los valores Y se interpretan como edades, no como razones Ar.'}
      }
      const points=mode==='concordia'&&dataset.metadata.representation!==view?data.map(p=>convertConcordia(p,dataset.metadata!.representation)):data
      const fit=yorkRegression(points)
      const xs=points.map(p=>p.x),lo=Math.min(...xs),hi=Math.max(...xs),line=[{x:lo,y:fit.intercept+fit.slope*lo},{x:hi,y:fit.intercept+fit.slope*hi}]
      if(mode==='isochron'){
        if(!(dataset.system_type in ISOCHRONS))throw new Error('Este sistema aún no tiene una conversión de isócrona implementada')
        const age=isochronAge(fit.slope,fit.slopeSigma,dataset.system_type as keyof typeof ISOCHRONS)
        return {result:{...fit,...age,ageMa:age.ageYears/1e6,sigmaMa:age.sigmaYears/1e6},points,curve:[],line,xLabel:'Razón del isótopo padre',yLabel:'Razón del isótopo radiogénico',note:'York modelo de errores analíticos, con rho. Edad y error interno de 1σ; constantes históricas identificadas. Los modelos de dispersión externa siguen pendientes.'}
      }
      const conventional=dataset.metadata.representation==='wetherill'?data:data.map(p=>convertConcordia(p,'tera-wasserburg'))
      const conventionalFit=yorkRegression(conventional),roots=concordiaIntercepts(conventionalFit.slope,conventionalFit.intercept)
      const curve=Array.from({length:1500},(_,i)=>concordiaPoint((i+1)*4.6e9/1500,view))
      return {result:{...fit,representation:view,interceptsMa:roots.map(t=>t/1e6),interceptUncertainties:'Pendientes; no usar como edades finales'},points,curve,line,xLabel:view==='wetherill'?'207Pb/235U':'238U/206Pb',yLabel:view==='wetherill'?'206Pb/238U':'207Pb/206Pb',note:'Concordia e interceptos nominales en 0–4600 Ma. Sin errores de intercepto, raíces tangentes, edades negativas ni incertidumbre de constantes. No equivale al estimador Edad Concordia.'}
    }catch(e){return {error:(e as Error).message}}
  },[dataset,mode,view,first,last])
  async function saveRun(){
    if('error' in calculation)return
    try {
      const payload={id:crypto.randomUUID(),projectId,at:new Date().toISOString(),engineVersion:ENGINE_VERSION,constants:CONSTANTS,method:mode,validation:'Pruebas automatizadas; cotejo científico integral con original pendiente',datasetSnapshot:dataset,options:{view,first,last},result:calculation.result,limitations:calculation.note}
      const record={...payload,sha256:await digest(canonical(payload))},project=projects.find(p=>p.id===projectId)
      if(project)updateProject(project.id,{runs:[...(project.runs??[]),record]})
      download(JSON.stringify(record,null,2),`${dataset.name}-${mode}.json`,'application/json');setMessage('Resultado guardado en el proyecto y exportado con huella SHA-256')
    }catch(e){setMessage((e as Error).message)}
  }
  return <div className="space-y-5"><Card><CardHeader><CardTitle>{({statistics:'Estadística',concordia:'Concordia U-Pb',isochron:'Isócrona',arar:'Espectro Ar-Ar'})[mode]}</CardTitle></CardHeader><CardContent className="space-y-4">
    <p className="text-sm text-amber-800 bg-amber-50 p-3 rounded">Versión de desarrollo científico. Los métodos disponibles tienen pruebas automáticas; el cotejo completo con Isoplot original sigue pendiente.</p>
    {mode==='concordia'&&<label>Representación <select className="border rounded p-2" value={view} onChange={e=>setView(e.target.value as typeof view)}><option value="wetherill">Wetherill</option><option value="tera-wasserburg">Tera-Wasserburg</option></select></label>}
    {mode==='arar'&&<div className="flex gap-4"><label>Primer paso<input className="border rounded p-2 w-20" type="number" min={1} value={first} onChange={e=>setFirst(Number(e.target.value))}/></label><label>Último paso<input className="border rounded p-2 w-20" type="number" value={last} min={3} onChange={e=>setLast(Number(e.target.value))}/></label></div>}
    {'error' in calculation?<p role="alert" className="text-destructive">{calculation.error}</p>:<>
      <ScientificPlot points={calculation.points} curve={calculation.curve} line={calculation.line} xLabel={calculation.xLabel} yLabel={calculation.yLabel} title={`${dataset.name} · ${dataset.system_type}`} symbols={mode==='arar'?'steps':'ellipses'}/>
      <p className="text-sm text-muted-foreground">{calculation.note}</p>
      <ResultSummary result={calculation.result}/>
      <details><summary className="font-semibold cursor-pointer">Detalle numérico y trazabilidad</summary><pre data-testid="scientific-result" className="bg-secondary/40 p-4 rounded mt-3 overflow-auto max-h-96 text-sm">{JSON.stringify(calculation.result,null,2)}</pre></details>
      <Button onClick={()=>void saveRun()}>Guardar y exportar resultado trazable</Button>
    </>}{message&&<p role="status">{message}</p>}
  </CardContent></Card></div>
}

function ResultSummary({result}:{result:unknown}) {
  const r=result as Record<string,unknown>,format=(v:unknown)=>v===null?'Sin grados de libertad':typeof v==='number'?Number(v.toPrecision(7)).toString():String(v)
  const labels:Record<string,string>={mean:'Media ponderada',internalSigma:'Incertidumbre interna (1σ)',mswd:'MSWD',probability:'Probabilidad de ajuste',slope:'Pendiente',intercept:'Ordenada inicial',slopeSigma:'Error de pendiente (1σ)',ageMa:'Edad (Ma)',sigmaMa:'Error de edad (Ma, 1σ)',gasFraction:'Fracción de 39Ar',degreesOfFreedom:'Grados de libertad'}
  const groups=('x' in r&&'y' in r)?[['X',r.x],['Y',r.y]]:[['Resultados',r]]
  return <div className="space-y-4">{groups.map(([title,data])=><section key={String(title)}><h3 className="font-semibold mb-3">{String(title)}</h3><dl className="grid sm:grid-cols-3 gap-3">{Object.entries(data as Record<string,unknown>).filter(([key])=>key in labels).map(([key,value])=><div className="rounded-lg border p-3" key={key}><dt className="text-xs text-muted-foreground">{labels[key]}</dt><dd className="font-mono text-lg mt-1">{format(value)}</dd></div>)}</dl></section>)}</div>
}
