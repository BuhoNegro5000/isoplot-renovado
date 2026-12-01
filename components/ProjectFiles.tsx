'use client'
import {useState} from 'react'
import {type Project,type Dataset,useAppStore,DEFAULT_METADATA} from '@/lib/store'
import {serializeProject,deserializeProject} from '@/lib/io/project'
import {exportWorkbook} from '@/lib/io/workbook'
import {download} from '@/lib/io/download'
import {Button} from '@/components/ui/button'
export default function ProjectFiles({project,dataset}:{project?:Project;dataset?:Dataset|null}) {
  const [message,setMessage]=useState(''),add=useAppStore(s=>s.addProject),update=useAppStore(s=>s.updateProject),projects=useAppStore(s=>s.projects)
  async function open(file:File){
    try {
      const envelope=await deserializeProject(await file.text()),p=envelope.project as Project
      // A new id prevents silently overwriting an existing project with the same identifier.
      const copy=projects.some(q=>q.id===p.id)?{...p,id:crypto.randomUUID(),name:p.name+' (copia)'}:p
      add(copy);setMessage('Proyecto abierto; huella verificada')
    }catch(e){setMessage((e as Error).message)}
  }
  async function save(){
    try {
      if(!project)return
      const legacy=project.datasets.filter(d=>!d.metadata?.conventionConfirmed)
      if(legacy.length)throw new Error('Confirma las convenciones de todos los datasets antes de guardar el proyecto reproducible')
      download(await serializeProject(project),`${project.name}.isoplot.json`,'application/json');setMessage('Proyecto exportado con datos, historial y resultados')
    }catch(e){setMessage((e as Error).message)}
  }
  return <div className="space-y-2"><div className="flex gap-2 flex-wrap items-center">
    <label className="border rounded px-3 py-2 text-sm cursor-pointer">Abrir proyecto<input aria-label="Abrir proyecto ISOPLOT" type="file" accept=".json" className="hidden" onChange={e=>{if(e.target.files?.[0])void open(e.target.files[0]);e.target.value=''}}/></label>
    {project&&<Button variant="outline" onClick={()=>void save()}>Guardar proyecto</Button>}
    {dataset&&<Button variant="outline" onClick={()=>{try{download(exportWorkbook(dataset,project?.runs??[]),`${dataset.name}.xlsx`,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')}catch(e){setMessage((e as Error).message)}}}>Exportar Excel</Button>}
  </div>{message&&<p role="status" className="text-sm">{message}</p>}</div>
}
