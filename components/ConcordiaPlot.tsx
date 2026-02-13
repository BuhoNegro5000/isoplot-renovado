'use client'

import { useMemo, useState } from 'react'
import { type Dataset } from '@/lib/store'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from 'recharts'
import { Button } from '@/components/ui/button'
import { Download } from 'lucide-react'

interface ConcordiaPlotProps {
  dataset: Dataset
}

interface ConcordiaPoint {
  x: number
  y: number
  x2: number
  y2: number
}

// York Regression Algorithm
function yorkRegression(
  x: number[],
  y: number[],
  wx: number[],
  wy: number[]
): { slope: number; intercept: number; mswd: number; r2: number } {
  const n = x.length
  let beta = 1

  for (let iter = 0; iter < 100; iter++) {
    let sumW = 0,
      sumWX = 0,
      sumWY = 0,
      sumWXY = 0,
      sumWX2 = 0

    for (let i = 0; i < n; i++) {
      const w = 1 / (wy[i] * wy[i] + beta * beta * wx[i] * wx[i])
      sumW += w
      sumWX += w * x[i]
      sumWY += w * y[i]
      sumWXY += w * x[i] * y[i]
      sumWX2 += w * x[i] * x[i]
    }

    const xMean = sumWX / sumW
    const yMean = sumWY / sumW

    const numerator = sumWXY - sumWX * sumWY / sumW
    const denominator = sumWX2 - sumWX * sumWX / sumW

    const slope = numerator / denominator
    beta = slope

    const intercept = yMean - slope * xMean

    // Calculate MSWD and R²
    let sumResiduals = 0,
      sumYSquare = 0
    for (let i = 0; i < n; i++) {
      const predicted = slope * x[i] + intercept
      const residual = y[i] - predicted
      sumResiduals += residual * residual
      sumYSquare += (y[i] - yMean) * (y[i] - yMean)
    }

    const mswd = sumResiduals / (n - 2)
    const r2 = 1 - sumResiduals / sumYSquare

    return { slope, intercept, mswd, r2 }
  }

  return { slope: 1, intercept: 0, mswd: 0, r2: 0 }
}

// Generate Concordia Curve (Wetherill)
function generateConcoriaCurve(): ConcordiaPoint[] {
  const curve: ConcordiaPoint[] = []
  const ages = [10, 50, 100, 200, 300, 500, 1000, 1500, 2000, 2500, 3000, 3500, 4000, 4500, 4550]

  const lambda238 = 1.55125e-10 // yr^-1
  const lambda235 = 9.8485e-10
  const lambda232 = 4.9475e-11
  const U238_U235 = 137.88

  ages.forEach((age) => {
    const ageYears = age * 1e6
    const exp238 = Math.exp(lambda238 * ageYears) - 1
    const exp235 = Math.exp(lambda235 * ageYears) - 1

    const x = exp238
    const y = exp235 / U238_U235

    const exp238_2 = Math.exp(lambda238 * ageYears * 2) - 1
    const exp235_2 = Math.exp(lambda235 * ageYears * 2) - 1

    const x2 = exp238_2
    const y2 = exp235_2 / U238_U235

    curve.push({ x, y, x2, y2 })
  })

  return curve
}

export default function ConcordiaPlot({ dataset }: ConcordiaPlotProps) {
  const [plotType, setPlotType] = useState<'wetherill' | 'tera-wasserburg'>('wetherill')

  const { concordiaCurve, regressionLine, regressionStats } = useMemo(() => {
    const curve = generateConcoriaCurve()

    if (dataset.data_points.length < 2) {
      return { concordiaCurve: curve, regressionLine: [], regressionStats: null }
    }

    // Prepare data for regression
    const xs = dataset.data_points.map((p) => p.value_x)
    const ys = dataset.data_points.map((p) => p.value_y)
    const wxs = dataset.data_points.map((p) => 1 / p.uncertainty_x)
    const wys = dataset.data_points.map((p) => 1 / p.uncertainty_y)

    // Perform York regression
    const regression = yorkRegression(xs, ys, wxs, wys)

    // Create regression line
    const minX = Math.min(...xs) - 0.5
    const maxX = Math.max(...xs) + 0.5
    const regressionLine = [
      { x: minX, y: regression.intercept + regression.slope * minX },
      { x: maxX, y: regression.intercept + regression.slope * maxX },
    ]

    return { concordiaCurve: curve, regressionLine, regressionStats: regression }
  }, [dataset])

  const chartData = useMemo(() => {
    return dataset.data_points.map((p) => ({
      x: p.value_x,
      y: p.value_y,
      errorX: p.uncertainty_x,
      errorY: p.uncertainty_y,
    }))
  }, [dataset])

  const handleExport = () => {
    const csv = [
      ['X', 'Y', 'Error X', 'Error Y'].join(','),
      ...dataset.data_points.map((p) =>
        [p.value_x, p.value_y, p.uncertainty_x, p.uncertainty_y].join(',')
      ),
    ].join('\n')

    const blob = new Blob([csv], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${dataset.name}_concordia.csv`
    a.click()
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Análisis Concordia U-Pb</CardTitle>
              <CardDescription>Diagrama de concordia Wetherill/Tera-Wasserburg</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={handleExport} className="gap-2">
              <Download className="h-4 w-4" />
              Exportar
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs value={plotType} onValueChange={(v: any) => setPlotType(v)}>
            <TabsList className="grid w-full max-w-xs grid-cols-2">
              <TabsTrigger value="wetherill">Wetherill</TabsTrigger>
              <TabsTrigger value="tera-wasserburg">Tera-Wasserburg</TabsTrigger>
            </TabsList>

            <TabsContent value="wetherill" className="space-y-4">
              <div className="h-96 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis
                      dataKey="x"
                      type="number"
                      label={{ value: '²⁰⁷Pb/²³⁵U', position: 'insideBottomRight', offset: -10 }}
                      stroke="hsl(var(--foreground))"
                    />
                    <YAxis
                      dataKey="y"
                      label={{ value: '²⁰⁶Pb/²³⁸U', angle: -90, position: 'insideLeft' }}
                      stroke="hsl(var(--foreground))"
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                      }}
                      cursor={{ fill: 'rgba(0,0,0,0.1)' }}
                    />
                    <Legend />
                    {/* Concordia Curve */}
                    <Scatter
                      name="Curva Concordia"
                      data={concordiaCurve}
                      dataKey="y"
                      xAxisDataKey="x"
                      fill="hsl(var(--accent))"
                      fillOpacity={0.3}
                      line={{ stroke: 'hsl(var(--accent))' }}
                      isAnimationActive={false}
                    />
                    {/* Data Points */}
                    <Scatter
                      name="Datos"
                      data={chartData}
                      fill="hsl(var(--primary))"
                      fillOpacity={0.8}
                    />
                    {/* Regression Line */}
                    {regressionLine.length > 0 && (
                      <Scatter
                        name="Regresión"
                        data={regressionLine}
                        line={{ stroke: 'hsl(var(--chart-2))' }}
                        fill="transparent"
                        isAnimationActive={false}
                      />
                    )}
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            </TabsContent>

            <TabsContent value="tera-wasserburg" className="space-y-4">
              <div className="h-96 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis
                      dataKey="x2"
                      type="number"
                      label={{ value: '²³⁸U/²⁰⁶Pb', position: 'insideBottomRight', offset: -10 }}
                      stroke="hsl(var(--foreground))"
                    />
                    <YAxis
                      dataKey="y2"
                      label={{ value: '²⁰⁷Pb/²⁰⁶Pb', angle: -90, position: 'insideLeft' }}
                      stroke="hsl(var(--foreground))"
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                      }}
                      cursor={{ fill: 'rgba(0,0,0,0.1)' }}
                    />
                    <Legend />
                    {/* Concordia Curve (Tera-Wasserburg) */}
                    <Scatter
                      name="Curva Concordia"
                      data={concordiaCurve}
                      dataKey="y2"
                      xAxisDataKey="x2"
                      fill="hsl(var(--accent))"
                      fillOpacity={0.3}
                      line={{ stroke: 'hsl(var(--accent))' }}
                      isAnimationActive={false}
                    />
                    {/* Data Points */}
                    <Scatter
                      name="Datos"
                      data={chartData}
                      fill="hsl(var(--primary))"
                      fillOpacity={0.8}
                    />
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Statistics Card */}
      {regressionStats && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Estadísticas de Regresión</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2 md:grid-cols-4">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Pendiente</p>
              <p className="text-lg font-semibold font-mono">{regressionStats.slope.toFixed(6)}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Intercepción</p>
              <p className="text-lg font-semibold font-mono">{regressionStats.intercept.toFixed(6)}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">MSWD</p>
              <p className="text-lg font-semibold font-mono">{regressionStats.mswd.toFixed(4)}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">R²</p>
              <p className="text-lg font-semibold font-mono">{regressionStats.r2.toFixed(6)}</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
