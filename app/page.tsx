'use client'

import { useState, useEffect } from 'react'
import ProjectFiles from '@/components/ProjectFiles'
import { useAppStore, type Project } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Plus, BarChart3, Trash2, Edit2 } from 'lucide-react'
import Link from 'next/link'
import {useRouter} from 'next/navigation'
import EngineStatus from '@/components/EngineStatus'
import OfflineSetup from '@/components/OfflineSetup'

export default function DashboardPage() {
  const router=useRouter()
  const [exampleBusy,setExampleBusy]=useState(false)
  const [isClient, setIsClient] = useState(false)
  const [projectName, setProjectName] = useState('')
  const projects = useAppStore((state) => state.projects)
  const addProject = useAppStore((state) => state.addProject)
  const deleteProject = useAppStore((state) => state.deleteProject)
  const setCurrentProject = useAppStore((state) => state.setCurrentProject)

  useEffect(() => {
    setIsClient(true)
  }, [])

  const handleCreateProject = (e: React.FormEvent) => {
    e.preventDefault()
    if (projectName.trim()) {
      const newProject: Project = {
        id: crypto.randomUUID(),
        name: projectName,
        description: '',
        datasets: [],
        created_at: new Date(),
        updated_at: new Date(),
      }
      addProject(newProject)
      setProjectName('')
    }
  }

  async function openExample(){setExampleBusy(true);try{const examples=await(await fetch('/engine/examples.json')).json();const now=new Date(),id=crypto.randomUUID();const demo:Project={id,name:'Proyecto de referencia',description:'Ejemplos sintéticos y de referencia para revisar los flujos científicos.',datasets:[],created_at:now,updated_at:now,laboratoryTables:['weighted-mean','concordia-age','iso-rb-sr','plateau-classic'].map(method=>({id:crypto.randomUUID(),name:({'weighted-mean':'Media ponderada · ejemplo','concordia-age':'U-Pb · ejemplo','iso-rb-sr':'Rb-Sr · ejemplo','plateau-classic':'Meseta Ar-Ar · ejemplo'} as Record<string,string>)[method],request:examples[method]}))};addProject(demo);router.push('/project?id='+id+'&view=laboratory')}finally{setExampleBusy(false)}}

  const handleSelectProject = (project: Project) => {
    setCurrentProject(project)
  }

  if (!isClient) {
    return null
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-background to-secondary/20">
      {/* Header */}
      <div className="border-b border-border bg-card shadow-sm dashboard-header">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center">
                <BarChart3 className="h-6 w-6 text-primary-foreground" />
              </div>
              <div>
                <span className="eyebrow">GEOCRONOLOGÍA / ESPACIO CIENTÍFICO</span><h1 className="text-3xl font-bold text-foreground">Isoplot Modernizado</h1>
                <p className="text-sm text-muted-foreground">Análisis de isótopos radiogénicos</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="dashboard-content">
        <section className="dashboard-intro"><div><span className="eyebrow">TU LABORATORIO, EN CUALQUIER PANTALLA</span><h2>Análisis isotópico.<br/>Datos bajo control.</h2><p>Prepara tus tablas, explora los ajustes y conserva cada resultado con sus datos, convenciones y constantes. Todo en un mismo proyecto.</p><div className="mt-5"><EngineStatus/></div></div><div className="dashboard-guide"><h3>Explora un proyecto de referencia</h3><p>Revisa medias ponderadas, concordia, isócronas y mesetas con ejemplos listos para calcular.</p><Button disabled={exampleBusy} onClick={()=>void openExample()}>{exampleBusy?'Preparando…':'Abrir proyecto de ejemplo'}</Button></div></section>
        <ProjectFiles /><OfflineSetup/>
        <p className="text-sm text-muted-foreground my-4">Edición de desarrollo · Recursos y cálculos locales · Guardar proyecto crea una copia portable verificable.</p>
        {/* Create Project Section */}
        <Card className="mb-8 border border-border">
          <CardHeader>
            <CardTitle>Crear Nuevo Proyecto</CardTitle>
            <CardDescription>Inicia un nuevo análisis de geocronología</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateProject} className="flex flex-col sm:flex-row gap-2">
              <Input
                placeholder="Nombre del proyecto..."
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                className="flex-1"
              />
              <Button type="submit" className="gap-2">
                <Plus className="h-4 w-4" />
                Crear Proyecto
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Projects Grid */}
        {projects.length > 0 ? (
          <div>
            <h2 className="text-2xl font-bold mb-6 text-foreground">Mis Proyectos</h2>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {projects.map((project) => (
                <Card
                  key={project.id}
                  className="border border-border hover:border-primary/50 hover:shadow-lg transition-all cursor-pointer group"
                  onClick={() => handleSelectProject(project)}
                >
                  <CardHeader>
                    <CardTitle className="group-hover:text-primary transition-colors">
                      {project.name}
                    </CardTitle>
                    <CardDescription className="text-xs text-muted-foreground">
                      {project.datasets.length} dataset
                      {project.datasets.length !== 1 ? 's' : ''}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="text-sm text-muted-foreground">
                      <p>Creado: {new Date(project.created_at).toLocaleDateString('es-ES')}</p>
                      <p>Último cambio: {new Date(project.updated_at).toLocaleDateString('es-ES')}</p>
                    </div>
                    <div className="flex gap-2 pt-2">
                      <Link href={`/project?id=${project.id}`} prefetch={false} className="flex-1">
                        <Button variant="outline" size="sm" className="w-full gap-2">
                          <Edit2 className="h-3 w-3" />
                          Abrir
                        </Button>
                      </Link>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive hover:bg-destructive/10"
                        onClick={(e) => {
                          e.stopPropagation()
                          deleteProject(project.id)
                        }}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        ) : (
          <Card className="border-2 border-dashed border-border bg-card/50">
            <CardContent className="py-12 text-center">
              <BarChart3 className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold text-foreground mb-2">No hay proyectos</h3>
              <p className="text-muted-foreground">
                Crea tu primer proyecto para comenzar con el análisis de datos
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </main>
  )
}
