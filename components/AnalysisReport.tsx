'use client'

import { type Dataset, type Project } from '@/lib/store'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Download, Copy } from 'lucide-react'
import { useState } from 'react'

interface AnalysisReportProps {
  project: Project
  dataset: Dataset
  analysisType: 'concordia' | 'isochron' | 'arar' | 'statistics'
  data: Record<string, any>
}

export default function AnalysisReport({
  project,
  dataset,
  analysisType,
  data,
}: AnalysisReportProps) {
  const [copied, setCopied] = useState(false)

  const generateReport = (): string => {
    const timestamp = new Date().toLocaleString('es-ES')
    const report = `
======================================================
REPORTE DE ANÁLISIS - ISOPLOT MODERNIZADO
======================================================

PROYECTO: ${project.name}
DATASET: ${dataset.name}
TIPO DE ANÁLISIS: ${analysisType.toUpperCase()}
SISTEMA ISOTÓPICO: ${dataset.system_type}
FECHA Y HORA: ${timestamp}
NÚMERO DE PUNTOS: ${dataset.data_points.length}

------------------------------------------------------
RESUMEN DE DATOS
------------------------------------------------------

${dataset.data_points
  .slice(0, 10)
  .map(
    (p, i) =>
      `Punto ${i + 1}: X=${p.value_x.toFixed(6)}, Y=${p.value_y.toFixed(6)}, ±X=${p.uncertainty_x.toFixed(6)}, ±Y=${p.uncertainty_y.toFixed(6)}`
  )
  .join('\n')}

${dataset.data_points.length > 10 ? `... y ${dataset.data_points.length - 10} puntos más\n` : ''}

------------------------------------------------------
RESULTADOS DE ANÁLISIS
------------------------------------------------------

${
  Object.entries(data)
    .map(([key, value]) => {
      if (typeof value === 'object') {
        return `${key}:\n${Object.entries(value)
          .map(([k, v]) => `  ${k}: ${v}`)
          .join('\n')}`
      }
      return `${key}: ${value}`
    })
    .join('\n\n')
}

------------------------------------------------------
REFERENCIAS
------------------------------------------------------

Algoritmos implementados según:
- Manual de Isoplot 3.75 (Ludwig, K.R.)
- Técnicas de regresión de York
- Algoritmos de detección de meseta para Ar-Ar
- Estadística de ponderación de datos

======================================================
FIN DEL REPORTE
======================================================
    `
    return report.trim()
  }

  const handleCopyReport = () => {
    navigator.clipboard.writeText(generateReport())
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleDownloadReport = () => {
    const report = generateReport()
    const blob = new Blob([report], { type: 'text/plain' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${project.name}_${dataset.name}_report_${Date.now()}.txt`
    a.click()
    window.URL.revokeObjectURL(url)
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Reporte de Análisis</CardTitle>
            <CardDescription>
              Resultados completos del análisis: {analysisType}
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopyReport}
              className="gap-2"
            >
              <Copy className="h-4 w-4" />
              {copied ? 'Copiado' : 'Copiar'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownloadReport}
              className="gap-2"
            >
              <Download className="h-4 w-4" />
              Descargar
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <pre className="bg-secondary/50 p-4 rounded-lg overflow-auto max-h-96 text-xs font-mono whitespace-pre-wrap break-words">
          {generateReport()}
        </pre>
      </CardContent>
    </Card>
  )
}
