'use client'
import {useState} from 'react'
import {DEFAULT_METADATA,type Dataset,type DatasetMetadata,useAppStore} from '@/lib/store'
import {Card,CardContent,CardHeader,CardTitle} from '@/components/ui/card'
import {Button} from '@/components/ui/button'
export default function DatasetConventions({dataset,projectId}:{dataset:Dataset;projectId:string}) {
  const update=useAppStore(s=>s.updateDataset),[representation,setRepresentation]=useState(dataset.metadata?.representation??'wetherill'),[ageUnit,setAgeUnit]=useState(dataset.metadata?.ageUnit??'ma')
  return <Card><CardHeader><CardTitle className="text-lg">Convenciones científicas</CardTitle></CardHeader><CardContent className="space-y-3">
    <p className="text-sm">Los errores almacenados son absolutos de 1σ. {dataset.metadata?.conventionConfirmed?'Convenciones confirmadas.':'Dataset anterior: confirma o reimporta los datos con sus convenciones antes de calcular.'}</p>
    <div className="flex gap-4 flex-wrap">
      {dataset.system_type==='U-Pb'&&<label>Razones de entrada <select aria-label="Razones de entrada" className="border rounded p-2" value={representation} onChange={e=>setRepresentation(e.target.value as DatasetMetadata['representation'])}><option value="wetherill">X=207Pb/235U; Y=206Pb/238U</option><option value="tera-wasserburg">X=238U/206Pb; Y=207Pb/206Pb</option></select></label>}
      {dataset.system_type==='Ar-Ar'&&<label>Unidad de Y (edad) <select className="border rounded p-2" value={ageUnit} onChange={e=>setAgeUnit(e.target.value as DatasetMetadata['ageUnit'])}><option value="ma">Ma</option><option value="ka">ka</option><option value="years">Años</option></select></label>}
      <Button variant="outline" onClick={()=>update(projectId,dataset.id,{metadata:{...DEFAULT_METADATA,...dataset.metadata,representation,ageUnit,conventionConfirmed:true}})}>Confirmar convenciones</Button>
    </div><p className="text-xs text-muted-foreground">Cambiar estas etiquetas no transforma los valores. Para convertir errores porcentuales o de 2σ, utiliza el importador.</p>
  </CardContent></Card>
}
