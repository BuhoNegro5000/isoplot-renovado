'use client'

import { useState, useRef } from 'react'
import { useAppStore, type Dataset, type DataPoint } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { Upload, AlertCircle, CheckCircle } from 'lucide-react'
import { v4 as uuidv4 } from 'uuid'

interface CSVImporterProps {
  projectId: string
  datasetName: string
  systemType: 'U-Pb' | 'Ar-Ar' | 'Rb-Sr' | 'Sm-Nd' | 'Re-Os' | 'Lu-Hf' | 'Th-U'
  onSuccess: () => void
}

interface ParsedData {
  dataPoints: DataPoint[]
  errors: string[]
  warnings: string[]
}

export default function CSVImporter({ projectId, datasetName, systemType, onSuccess }: CSVImporterProps) {
  const [file, setFile] = useState<File | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [parsedData, setParsedData] = useState<ParsedData | null>(null)
  const [showConfirm, setShowConfirm] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const updateDataset = useAppStore((state) => state.updateDataset)
  const addDataset = useAppStore((state) => state.addDataset)
  const projects = useAppStore((state) => state.projects)
  const setCurrentDataset = useAppStore((state) => state.setCurrentDataset)

  const parseCSV = (text: string): ParsedData => {
    const lines = text.split('\n').filter((line) => line.trim())
    const errors: string[] = []
    const warnings: string[] = []
    const dataPoints: DataPoint[] = []

    if (lines.length < 2) {
      errors.push('El archivo CSV debe tener al menos 2 líneas (encabezado + datos)')
      return { dataPoints, errors, warnings }
    }

    const header = lines[0].split(',').map((h) => h.trim().toLowerCase())

    // Find column indices
    const xIndex = header.findIndex(
      (h) => h.includes('x') || h.includes('207') || h.includes('parent') || h.includes('x_value')
    )
    const yIndex = header.findIndex(
      (h) => h.includes('y') || h.includes('206') || h.includes('radiogenic') || h.includes('y_value')
    )
    const exIndex = header.findIndex(
      (h) =>
        h.includes('error_x') ||
        h.includes('ex') ||
        h.includes('std_x') ||
        h.includes('sx') ||
        h.includes('uncertainty_x')
    )
    const eyIndex = header.findIndex(
      (h) =>
        h.includes('error_y') ||
        h.includes('ey') ||
        h.includes('std_y') ||
        h.includes('sy') ||
        h.includes('uncertainty_y')
    )
    const corrIndex = header.findIndex(
      (h) => h.includes('corr') || h.includes('correlation') || h.includes('rho')
    )

    if (xIndex === -1 || yIndex === -1) {
      errors.push('No se encontraron columnas X e Y. Se esperan nombres como: x, y, value_x, value_y, o números de isótopos')
      return { dataPoints, errors, warnings }
    }

    if (exIndex === -1 || eyIndex === -1) {
      warnings.push('No se encontraron columnas de incertidumbre. Se usarán valores por defecto de 0.01')
    }

    for (let i = 1; i < lines.length; i++) {
      try {
        const values = lines[i].split(',').map((v) => v.trim())

        const x = parseFloat(values[xIndex])
        const y = parseFloat(values[yIndex])
        const ex = exIndex !== -1 ? parseFloat(values[exIndex]) : 0.01
        const ey = eyIndex !== -1 ? parseFloat(values[eyIndex]) : 0.01
        const corr = corrIndex !== -1 ? parseFloat(values[corrIndex]) : undefined

        if (isNaN(x) || isNaN(y)) {
          warnings.push(`Línea ${i + 1}: Valores X o Y no válidos, se omite`)
          continue
        }

        dataPoints.push({
          id: uuidv4(),
          value_x: x,
          value_y: y,
          uncertainty_x: isNaN(ex) || ex <= 0 ? 0.01 : ex,
          uncertainty_y: isNaN(ey) || ey <= 0 ? 0.01 : ey,
          correlation: isNaN(corr) ? undefined : corr,
        })
      } catch (err) {
        warnings.push(`Línea ${i + 1}: Error al procesar datos`)
      }
    }

    if (dataPoints.length === 0) {
      errors.push('No se pudieron extraer puntos de datos válidos')
    }

    return { dataPoints, errors, warnings }
  }

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (!selectedFile) return

    setFile(selectedFile)
    setIsLoading(true)

    try {
      const text = await selectedFile.text()
      const parsed = parseCSV(text)
      setParsedData(parsed)

      if (parsed.errors.length === 0 && parsed.dataPoints.length > 0) {
        setShowConfirm(true)
      }
    } catch (err) {
      setParsedData({
        dataPoints: [],
        errors: ['Error al leer el archivo'],
        warnings: [],
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleImport = () => {
    if (!parsedData || parsedData.dataPoints.length === 0) return

    const project = projects.find((p) => p.id === projectId)
    if (!project) return

    // Create new dataset
    const newDataset: Dataset = {
      id: uuidv4(),
      name: datasetName,
      system_type: systemType,
      data_points: parsedData.dataPoints,
      created_at: new Date(),
    }

    addDataset(projectId, newDataset)
    setCurrentDataset(newDataset)

    // Reset
    setShowConfirm(false)
    setParsedData(null)
    setFile(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }

    onSuccess()
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Importar desde CSV</CardTitle>
          <CardDescription>Sube un archivo CSV con tus datos de geocronología</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="border-2 border-dashed border-border rounded-lg p-8 text-center hover:border-primary/50 transition-colors cursor-pointer" onClick={() => fileInputRef.current?.click()}>
            <Upload className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
            <p className="text-sm font-medium text-foreground mb-1">Selecciona un archivo CSV</p>
            <p className="text-xs text-muted-foreground">
              Formato esperado: X, Y, Error_X, Error_Y, [Correlación (opcional)]
            </p>
            <Input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              onChange={handleFileSelect}
              className="hidden"
              disabled={isLoading}
            />
          </div>

          {file && (
            <div className="flex items-center gap-2 p-3 bg-secondary rounded-lg">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <span className="text-sm font-medium">{file.name}</span>
            </div>
          )}

          {parsedData && (
            <div className="space-y-2">
              {parsedData.errors.length > 0 && (
                <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-3">
                  {parsedData.errors.map((err, i) => (
                    <div key={i} className="flex gap-2 text-sm text-destructive">
                      <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                      <span>{err}</span>
                    </div>
                  ))}
                </div>
              )}

              {parsedData.warnings.length > 0 && (
                <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-900/30 rounded-lg p-3">
                  {parsedData.warnings.map((warn, i) => (
                    <div key={i} className="text-sm text-yellow-800 dark:text-yellow-200">
                      {warn}
                    </div>
                  ))}
                </div>
              )}

              {parsedData.dataPoints.length > 0 && (
                <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-900/30 rounded-lg p-3">
                  <p className="text-sm font-medium text-green-800 dark:text-green-200">
                    ✓ {parsedData.dataPoints.length} puntos de datos listos para importar
                  </p>
                </div>
              )}
            </div>
          )}

          <Button
            onClick={() => fileInputRef.current?.click()}
            disabled={isLoading || (parsedData ? parsedData.dataPoints.length === 0 : false)}
            className="w-full"
            variant="outline"
          >
            <Upload className="h-4 w-4 mr-2" />
            {isLoading ? 'Procesando...' : 'Seleccionar archivo'}
          </Button>
        </CardContent>
      </Card>

      <AlertDialog open={showConfirm} onOpenChange={setShowConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar Importación</AlertDialogTitle>
            <AlertDialogDescription>
              Se importarán {parsedData?.dataPoints.length} puntos de datos al dataset "{datasetName}".
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex gap-2 justify-end">
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleImport}>Importar</AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
