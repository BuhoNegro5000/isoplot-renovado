'use client'

import { useMemo } from 'react'
import { type Dataset } from '@/lib/store'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'

interface IschronAnalysisProps {
  dataset: Dataset
}

// Isochron Regression
function calculateIsochron(
  xs: number[],
  ys: number[],
  wxs: number[],
  wys: number[]
): { slope: number; intercept: number; mswd: number; age: number; ageError: number } {
  const n = xs.length
  if (n < 2) return { slope: 0, intercept: 0, mswd: 0, age: 0, ageError: 0 }

  // York regression
  let beta = 1
  for (let iter = 0; iter < 100; iter++) {
    let sumW = 0,
      sumWX = 0,
      sumWY = 0,
      sumWXY = 0,
      sumWX2 = 0

    for (let i = 0; i < n; i++) {
      const w = 1 / (wys[i] * wys[i] + beta * beta * wxs[i] * wxs[i])
      sumW += w
      sumWX += w * xs[i]
      sumWY += w * ys[i]
      sumWXY += w * xs[i] * ys[i]
      sumWX2 += w * xs[i] * xs[i]
    }

    const xMean = sumWX / sumW
    const yMean = sumWY / sumW

    const numerator = sumWXY - sumWX * sumWY / sumW
    const denominator = sumWX2 - sumWX * sumWX / sumW

    const slope = numerator / denominator
    beta = slope

    const intercept = yMean - slope * xMean

    // Calculate MSWD
    let sumResiduals = 0
    for (let i = 0; i < n; i++) {
      const predicted = slope * xs[i] + intercept
      const residual = ys[i] - predicted
      sumResiduals += residual * residual
    }

    const mswd = sumResiduals / (n - 2)

    // Calculate age from slope (depends on system type)
    // For Rb-Sr: t = (1/lambda) * ln(slope + 1)
    const lambda = 1.42e-11 // Rb-Sr decay constant
    const age = (1 / lambda) * Math.log(slope + 1)
    const ageError = Math.sqrt(mswd) * (age / slope) // Simplified error propagation

    return { slope, intercept, mswd, age, ageError }
  }

  return { slope: 0, intercept: 0, mswd: 0, age: 0, ageError: 0 }
}

export default function IschronAnalysis({ dataset }: IschronAnalysisProps) {
  if (dataset.data_points.length < 2) {
    return (
      <Card className="border-2 border-dashed">
        <CardContent className="py-12 text-center">
          <p className="text-muted-foreground">Se necesitan al menos 2 puntos de datos para análisis de isocronas</p>
        </CardContent>
      </Card>
    )
  }

  const { isochron, chartData } = useMemo(() => {
    const xs = dataset.data_points.map((p) => p.value_x)
    const ys = dataset.data_points.map((p) => p.value_y)
    const wxs = dataset.data_points.map((p) => 1 / p.uncertainty_x)
    const wys = dataset.data_points.map((p) => 1 / p.uncertainty_y)

    const regression = calculateIsochron(xs, ys, wxs, wys)

    // Generate isochron line
    const minX = Math.min(...xs) - 0.5
    const maxX = Math.max(...xs) + 0.5

    const isochronLine = [
      { x: minX, y: regression.intercept + regression.slope * minX, type: 'line' },
      { x: maxX, y: regression.intercept + regression.slope * maxX, type: 'line' },
    ]

    const points = dataset.data_points.map((p) => ({
      x: p.value_x,
      y: p.value_y,
      type: 'data',
    }))

    return {
      isochron: regression,
      chartData: [...points, ...isochronLine],
    }
  }, [dataset])

  const ageInMa = isochron.age / 1e6

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Análisis de Isocronas</CardTitle>
          <CardDescription>{dataset.system_type} - {dataset.data_points.length} puntos de datos</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-96">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 60 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis
                  dataKey="x"
                  type="number"
                  stroke="hsl(var(--foreground))"
                  label={{ value: 'Razón Parental', position: 'insideBottomRight', offset: -10 }}
                />
                <YAxis
                  dataKey="y"
                  stroke="hsl(var(--foreground))"
                  label={{ value: 'Razón Radiogénica', angle: -90, position: 'insideLeft' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                  }}
                  cursor={{ fill: 'rgba(0,0,0,0.1)' }}
                />
                <Legend />

                {/* Isochron Line */}
                <Scatter
                  name="Isocronas"
                  data={chartData.filter((d) => d.type === 'line')}
                  fill="hsl(var(--chart-2))"
                  line={{ stroke: 'hsl(var(--chart-2))' }}
                  isAnimationActive={false}
                />

                {/* Data Points */}
                <Scatter
                  name="Datos"
                  data={chartData.filter((d) => d.type === 'data')}
                  fill="hsl(var(--primary))"
                  fillOpacity={0.8}
                />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Age Calculation */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Edad Calculada</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Edad en Ma</p>
              <p className="text-3xl font-bold font-mono">{ageInMa.toFixed(1)}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Error (±)</p>
              <p className="text-lg font-mono text-primary">{(isochron.ageError / 1e6).toFixed(1)} Ma</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Parámetros de Regresión</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Pendiente</p>
              <p className="text-lg font-mono">{isochron.slope.toFixed(6)}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Intercepción</p>
              <p className="text-lg font-mono">{isochron.intercept.toFixed(6)}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">MSWD</p>
              <p className="text-lg font-mono">{isochron.mswd.toFixed(4)}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
