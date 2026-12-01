'use client'

import { useState } from 'react'
import { validateXY } from '@/lib/science/regression'
import { useAppStore, type Dataset } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Plus, Trash2, Upload } from 'lucide-react'

interface DatasetTableProps {
  dataset: Dataset
  projectId: string
}

export default function DatasetTable({ dataset, projectId }: DatasetTableProps) {
  const [error, setError] = useState('')
  const [formData, setFormData] = useState({
    value_x: '',
    value_y: '',
    uncertainty_x: '',
    uncertainty_y: '',
    correlation: '',
  })

  const updateDataset = useAppStore((state) => state.updateDataset)

  const handleAddDataPoint = (e: React.FormEvent) => {
    e.preventDefault()
    if (
      formData.value_x &&
      formData.value_y &&
      formData.uncertainty_x &&
      formData.uncertainty_y
    ) {
      const newPoint = {
        id: crypto.randomUUID(),
        value_x: parseFloat(formData.value_x),
        value_y: parseFloat(formData.value_y),
        uncertainty_x: parseFloat(formData.uncertainty_x),
        uncertainty_y: parseFloat(formData.uncertainty_y),
        correlation: formData.correlation ? parseFloat(formData.correlation) : undefined,
      }

      try { validateXY({x:newPoint.value_x,y:newPoint.value_y,sx:newPoint.uncertainty_x,sy:newPoint.uncertainty_y,rho:newPoint.correlation}) } catch(e) {setError((e as Error).message);return}
      setError('')
      const updatedDataset = {
        ...dataset,
        data_points: [...dataset.data_points, newPoint],
      }

      updateDataset(projectId, dataset.id, updatedDataset)
      setFormData({
        value_x: '',
        value_y: '',
        uncertainty_x: '',
        uncertainty_y: '',
        correlation: '',
      })
    }
  }

  const handleDeletePoint = (pointId: string) => {
    const updatedDataset = {
      ...dataset,
      data_points: dataset.data_points.map(p=>{if(p.id!==pointId)return p;if(p.excluded)return {...p,excluded:false,exclusionReason:undefined};const reason=window.prompt('Motivo de exclusión (se conserva la medición original):');return reason?.trim()?{...p,excluded:true,exclusionReason:reason.trim()}:p}),
    }
    updateDataset(projectId, dataset.id, updatedDataset)
  }

  return (
    <div className="space-y-6">
      {/* Add Data Point Form */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Agregar Datos</CardTitle>
          <CardDescription>Valores y errores absolutos de 1σ. U-Pb: respeta las razones elegidas. Ar-Ar: X = gas por paso; Y = edad en la unidad elegida.</CardDescription>
        </CardHeader>
        <CardContent>
          {error&&<p role="alert" className="text-destructive">{error}</p>}
          <form onSubmit={handleAddDataPoint} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-5">
              <Input
                placeholder="Valor X"
                type="number"
                step="any"
                value={formData.value_x}
                onChange={(e) => setFormData({ ...formData, value_x: e.target.value })}
              />
              <Input
                placeholder="Valor Y"
                type="number"
                step="any"
                value={formData.value_y}
                onChange={(e) => setFormData({ ...formData, value_y: e.target.value })}
              />
              <Input
                placeholder="Error X"
                type="number"
                step="any"
                value={formData.uncertainty_x}
                onChange={(e) => setFormData({ ...formData, uncertainty_x: e.target.value })}
              />
              <Input
                placeholder="Error Y"
                type="number"
                step="any"
                value={formData.uncertainty_y}
                onChange={(e) => setFormData({ ...formData, uncertainty_y: e.target.value })}
              />
              <Input
                placeholder="Correlación (opt)"
                type="number"
                step="any"
                min="-1"
                max="1"
                value={formData.correlation}
                onChange={(e) => setFormData({ ...formData, correlation: e.target.value })}
              />
            </div>
            <Button type="submit" className="w-full gap-2">
              <Plus className="h-4 w-4" />
              Agregar Punto
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Data Points Table */}
      {dataset.data_points.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Datos Ingresados</CardTitle>
            <CardDescription>{dataset.data_points.length} puntos de datos</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-border">
                    <TableHead>Valor X</TableHead>
                    <TableHead>Valor Y</TableHead>
                    <TableHead>Error X</TableHead>
                    <TableHead>Error Y</TableHead>
                    <TableHead>Correlación</TableHead>
                    <TableHead className="text-right">Acción</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {dataset.data_points.map((point, idx) => (
                    <TableRow key={point.id} className={`border-b border-border ${point.excluded?'opacity-40':''}`} title={point.exclusionReason}>
                      <TableCell className="font-mono text-sm">
                        {point.value_x.toFixed(6)}
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        {point.value_y.toFixed(6)}
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        {point.uncertainty_x.toFixed(6)}
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        {point.uncertainty_y.toFixed(6)}
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        {point.correlation ? point.correlation.toFixed(4) : '-'}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:text-destructive hover:bg-destructive/10"
                          onClick={() => handleDeletePoint(point.id)}
                        >
                          <span className="text-xs">{point.excluded ? 'Reincluir' : 'Excluir'}</span>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-2 border-dashed">
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">No hay datos ingresados aún</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
