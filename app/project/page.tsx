'use client'

import { useState, useEffect } from 'react'
import { useAppStore, DEFAULT_METADATA, type Dataset, type DataPoint } from '@/lib/store'
import ProjectFiles from '@/components/ProjectFiles'
import DatasetConventions from '@/components/DatasetConventions'
import MethodCatalog from '@/components/MethodCatalog'
import Laboratory from '@/components/Laboratory'
import DatasetLaboratory from '@/components/DatasetLaboratory'
import EngineStatus from '@/components/EngineStatus'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Plus, ArrowLeft, Upload, Trash2 } from 'lucide-react'
import Link from 'next/link'
import DatasetTable from '@/components/DatasetTable'
import ConcordiaPlot from '@/components/ConcordiaPlot'
import StatisticalAnalysis from '@/components/StatisticalAnalysis'
import IschronAnalysis from '@/components/IschronAnalysis'
import ArArAnalysis from '@/components/ArArAnalysis'
import CSVImporter from '@/components/CSVImporter'

const SYSTEM_TYPES = ['U-Pb', 'Ar-Ar', 'Rb-Sr', 'Sm-Nd', 'Re-Os', 'Lu-Hf', 'Th-U'] as const

export default function ProjectPage() {
  const [projectId, setProjectId] = useState('')
  useEffect(() => {const search=new URLSearchParams(window.location.search);setProjectId(search.get('id')??'');if(search.get('view')==='laboratory')setActiveTab('laboratory')}, [])
  
  const [isClient, setIsClient] = useState(false)
  const [datasetName, setDatasetName] = useState('')
  const [selectedSystem, setSelectedSystem] = useState<typeof SYSTEM_TYPES[number]>('U-Pb')
  const [activeTab, setActiveTab] = useState('datasets')
  const [requestedMethod,setRequestedMethod]=useState<string>()
  const [wide,setWide]=useState(false)
  useEffect(()=>{const media=window.matchMedia('(min-width:1051px)');const update=()=>setWide(media.matches);update();media.addEventListener('change',update);return()=>media.removeEventListener('change',update)},[])
  const [showImporter, setShowImporter] = useState(false)

  const projects = useAppStore((state) => state.projects)
  const currentProject = useAppStore((state) => state.currentProject)
  const selectedDataset = useAppStore((state) => state.currentDataset)
  const currentDataset = projects.find(p=>p.id===projectId)?.datasets.find(d=>d.id===selectedDataset?.id)??null
  const addDataset = useAppStore((state) => state.addDataset)
  const deleteDataset = useAppStore((state) => state.deleteDataset)
  const setCurrentDataset = useAppStore((state) => state.setCurrentDataset)

  useEffect(() => {
    setIsClient(true)
  }, [])

  useEffect(() => {
    if (isClient && projects.length > 0) {
      const project = projects.find((p) => p.id === projectId)
      if (project) {
        // Project will be set by the store
      }
    }
  }, [isClient, projectId, projects])

  const project = projects.find((p) => p.id === projectId)

  if (!isClient || !project) {
    return null
  }

  const handleCreateDataset = (e: React.FormEvent) => {
    e.preventDefault()
    if (datasetName.trim()) {
      const newDataset: Dataset = {
        id: crypto.randomUUID(),
        name: datasetName,
        system_type: selectedSystem,
        data_points: [],
        created_at: new Date(),
        metadata: {...DEFAULT_METADATA},
      }
      addDataset(projectId, newDataset)
      setDatasetName('')
      setCurrentDataset(newDataset)
      setActiveTab('data')
    }
  }

  const handleImportSuccess = () => {
    setShowImporter(false)
    setDatasetName('')
    setActiveTab('data')
  }

  return (
    <main className="min-h-screen bg-background isoplot-project">
      {/* Header */}
      <div className="border-b border-border bg-card shadow-sm sticky top-0 z-40">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" size="icon">
                <span className="font-black text-primary text-lg">I</span>
              </Button>
            </Link>
            <div className="flex-1 min-w-0"><span className="eyebrow">ISOPLOT / PROYECTO</span>
              <h1 className="text-xl sm:text-2xl font-bold text-foreground break-words">{project.name}</h1>
              <p className="text-sm text-muted-foreground">
                {project.datasets.length} dataset{project.datasets.length !== 1 ? 's' : ''}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <ProjectFiles project={project} dataset={currentDataset}/>
        <Tabs orientation={wide?'vertical':'horizontal'} value={activeTab} onValueChange={setActiveTab} className="workbench-tabs">
          <TabsList className="workbench-navigation">
            <TabsTrigger value="datasets">Datasets</TabsTrigger>
            <TabsTrigger value="data">Datos</TabsTrigger>
            <TabsTrigger value="concordia">Concordia</TabsTrigger>
            <TabsTrigger value="isochron">Isocronas</TabsTrigger>
            <TabsTrigger value="arar">Ar-Ar</TabsTrigger>
            <TabsTrigger value="statistics">Estadísticas</TabsTrigger>
            <TabsTrigger value="catalog">Métodos</TabsTrigger>
            <TabsTrigger value="laboratory">Laboratorio</TabsTrigger>
          </TabsList>

          {/* Datasets Tab */}
          <TabsContent value="datasets" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Crear Nuevo Dataset</CardTitle>
                <CardDescription>Selecciona el tipo de sistema de isótopos y nombra tu dataset</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreateDataset} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-3">
                    <Input
                      placeholder="Nombre del dataset..."
                      value={datasetName}
                      onChange={(e) => setDatasetName(e.target.value)}
                      className="sm:col-span-2"
                    />
                    <Select value={selectedSystem} onValueChange={(value: any) => setSelectedSystem(value)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {SYSTEM_TYPES.map((type) => (
                          <SelectItem key={type} value={type}>
                            {type}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <Button type="submit" className="w-full gap-2">
                    <Plus className="h-4 w-4" />
                    Crear Dataset
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowImporter(!showImporter)}
                    className="w-full gap-2"
                  >
                    <Upload className="h-4 w-4" />
                    {showImporter ? 'Cancelar' : 'Importar Excel / CSV'}
                  </Button>
                </form>
              </CardContent>
            </Card>

            {showImporter && datasetName && (
              <CSVImporter
                projectId={projectId}
                datasetName={datasetName}
                systemType={selectedSystem}
                onSuccess={handleImportSuccess}
              />
            )}

            {project.datasets.length > 0 && (
              <div className="grid gap-4">
                {project.datasets.map((dataset) => (
                  <Card
                    key={dataset.id}
                    className="border border-border hover:border-primary/50 cursor-pointer transition-all group"
                    onClick={() => {
                      setCurrentDataset(dataset)
                      setActiveTab('data')
                    }}
                  >
                    <CardContent className="pt-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors">
                            {dataset.name}
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            {dataset.system_type} • {dataset.data_points.length} puntos
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:text-destructive hover:bg-destructive/10"
                          onClick={(e) => {
                            e.stopPropagation()
                            deleteDataset(projectId, dataset.id)
                            if (currentDataset?.id === dataset.id) {
                              setCurrentDataset(null)
                            }
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Data Tab */}
          <TabsContent value="data">
            {currentDataset ? (
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>{currentDataset.name}</CardTitle>
                    <CardDescription>{currentDataset.system_type} - {currentDataset.data_points.length} datos</CardDescription>
                  </CardHeader>
                </Card>
                <DatasetConventions dataset={currentDataset} projectId={projectId}/>
                <DatasetTable dataset={currentDataset} projectId={projectId} />
              </div>
            ) : (
              <Card className="border-2 border-dashed">
                <CardContent className="py-12 text-center">
                  <p className="text-muted-foreground">Selecciona o crea un dataset para comenzar</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Concordia Tab */}
          <TabsContent value="concordia">
            {currentDataset && currentDataset.system_type === 'U-Pb' && currentDataset.data_points.length > 0 ? (
              <DatasetLaboratory dataset={currentDataset} project={project} purpose="concordia"/>
            ) : (
              <Card className="border-2 border-dashed">
                <CardContent className="py-12 text-center">
                  <p className="text-muted-foreground">
                    {!currentDataset
                      ? 'Selecciona un dataset U-Pb para ver análisis de concordia'
                      : 'Necesitas datos para generar análisis'}
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Isochron Tab */}
          <TabsContent value="isochron">
            {currentDataset && ['Rb-Sr', 'Sm-Nd', 'Re-Os', 'Lu-Hf'].includes(currentDataset.system_type) && currentDataset.data_points.length > 1 ? (
              <DatasetLaboratory dataset={currentDataset} project={project} purpose="isochron"/>
            ) : (
              <Card className="border-2 border-dashed">
                <CardContent className="py-12 text-center">
                  <p className="text-muted-foreground">
                    {!currentDataset
                      ? 'Selecciona un dataset para ver isocronas'
                      : currentDataset.data_points.length < 2
                        ? 'Se necesitan al menos 2 puntos de datos'
                        : 'Sistema no compatible con análisis de isocronas'}
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Ar-Ar Tab */}
          <TabsContent value="arar">
            {currentDataset && currentDataset.system_type === 'Ar-Ar' && currentDataset.data_points.length > 0 ? (
              <DatasetLaboratory dataset={currentDataset} project={project} purpose="arar"/>
            ) : (
              <Card className="border-2 border-dashed">
                <CardContent className="py-12 text-center">
                  <p className="text-muted-foreground">
                    {!currentDataset
                      ? 'Selecciona un dataset Ar-Ar para ver análisis'
                      : currentDataset.system_type !== 'Ar-Ar'
                        ? 'Este análisis requiere un dataset Ar-Ar'
                        : 'Necesitas datos para generar análisis'}
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Statistics Tab */}
          <TabsContent value="statistics">
            {currentDataset && currentDataset.data_points.length > 0 ? (
              <DatasetLaboratory dataset={currentDataset} project={project} purpose="statistics"/>
            ) : (
              <Card className="border-2 border-dashed">
                <CardContent className="py-12 text-center">
                  <p className="text-muted-foreground">
                    {!currentDataset
                      ? 'Selecciona un dataset para ver estadísticas'
                      : 'Necesitas datos para generar análisis'}
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
          <TabsContent value="catalog"><MethodCatalog onSelect={id=>{setRequestedMethod(id);setActiveTab('laboratory')}}/></TabsContent>
          <TabsContent value="laboratory"><Laboratory project={project} initialMethod={requestedMethod}/></TabsContent>
        </Tabs>
      </div>
    </main>
  )
}
