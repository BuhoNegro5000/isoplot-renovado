'use client'

import { useMemo } from 'react'
import { type Dataset } from '@/lib/store'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line, ComposedChart } from 'recharts'

interface StatisticalAnalysisProps {
  dataset: Dataset
}

// Weighted Mean Algorithm
function calculateWeightedMean(values: number[], weights: number[]): { mean: number; stdErr: number; mswd: number } {
  const totalWeight = weights.reduce((a, b) => a + b, 0)
  const weightedSum = values.reduce((sum, val, i) => sum + val * weights[i], 0)
  const mean = weightedSum / totalWeight

  // Calculate standard error
  const variance = weights.reduce((sum, w, i) => sum + w * (values[i] - mean) ** 2, 0) / totalWeight
  const stdErr = Math.sqrt(variance / totalWeight)

  // Calculate MSWD (Mean Squared Weighted Deviates)
  const mswd = weights.reduce((sum, w, i) => sum + w * (values[i] - mean) ** 2, 0) / (values.length - 1)

  return { mean, stdErr, mswd }
}

// Probability Density Function
function calculateProbabilityDensity(values: number[], binCount: number = 20): Array<{ bin: number; count: number }> {
  const min = Math.min(...values)
  const max = Math.max(...values)
  const binWidth = (max - min) / binCount
  const bins: number[] = Array(binCount).fill(0)

  values.forEach((val) => {
    const binIndex = Math.floor((val - min) / binWidth)
    if (binIndex >= 0 && binIndex < binCount) {
      bins[binIndex]++
    }
  })

  return bins.map((count, i) => ({
    bin: min + (i + 0.5) * binWidth,
    count,
  }))
}

// Cumulative Probability
function calculateCumulativeProbability(values: number[]): Array<{ value: number; cumulative: number }> {
  const sorted = [...values].sort((a, b) => a - b)
  const total = sorted.length

  return sorted.map((value, i) => ({
    value,
    cumulative: ((i + 1) / total) * 100,
  }))
}

export default function StatisticalAnalysis({ dataset }: StatisticalAnalysisProps) {
  if (dataset.data_points.length === 0) {
    return (
      <Card className="border-2 border-dashed">
        <CardContent className="py-12 text-center">
          <p className="text-muted-foreground">No hay datos para análisis estadístico</p>
        </CardContent>
      </Card>
    )
  }

  const { xStats, yStats, xDensity, yDensity, xCumulative, yCumulative } = useMemo(() => {
    const xValues = dataset.data_points.map((p) => p.value_x)
    const yValues = dataset.data_points.map((p) => p.value_y)
    const xWeights = dataset.data_points.map((p) => 1 / p.uncertainty_x)
    const yWeights = dataset.data_points.map((p) => 1 / p.uncertainty_y)

    return {
      xStats: calculateWeightedMean(xValues, xWeights),
      yStats: calculateWeightedMean(yValues, yWeights),
      xDensity: calculateProbabilityDensity(xValues),
      yDensity: calculateProbabilityDensity(yValues),
      xCumulative: calculateCumulativeProbability(xValues),
      yCumulative: calculateCumulativeProbability(yValues),
    }
  }, [dataset])

  return (
    <div className="space-y-6">
      {/* Summary Statistics */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Estadísticas X (207Pb/235U)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Media Ponderada</p>
              <p className="text-2xl font-bold font-mono">{xStats.mean.toFixed(6)}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Error Estándar</p>
              <p className="text-lg font-mono text-primary">{xStats.stdErr.toFixed(6)}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">MSWD</p>
              <p className="text-lg font-mono">{xStats.mswd.toFixed(4)}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Estadísticas Y (206Pb/238U)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Media Ponderada</p>
              <p className="text-2xl font-bold font-mono">{yStats.mean.toFixed(6)}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Error Estándar</p>
              <p className="text-lg font-mono text-primary">{yStats.stdErr.toFixed(6)}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">MSWD</p>
              <p className="text-lg font-mono">{yStats.mswd.toFixed(4)}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Probability Density Functions */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Densidad de Probabilidad X</CardTitle>
            <CardDescription>Distribución de valores X</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={xDensity}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="bin" stroke="hsl(var(--foreground))" />
                  <YAxis stroke="hsl(var(--foreground))" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                    }}
                  />
                  <Bar dataKey="count" fill="hsl(var(--chart-1))" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Densidad de Probabilidad Y</CardTitle>
            <CardDescription>Distribución de valores Y</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={yDensity}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="bin" stroke="hsl(var(--foreground))" />
                  <YAxis stroke="hsl(var(--foreground))" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                    }}
                  />
                  <Bar dataKey="count" fill="hsl(var(--chart-2))" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Cumulative Probability */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Probabilidad Acumulada X</CardTitle>
            <CardDescription>Función de distribución acumulada</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={xCumulative}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="value" stroke="hsl(var(--foreground))" />
                  <YAxis label={{ value: 'Probabilidad (%)', angle: -90, position: 'insideLeft' }} stroke="hsl(var(--foreground))" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                    }}
                    formatter={(value) => `${(value as number).toFixed(2)}%`}
                  />
                  <Line type="monotone" dataKey="cumulative" stroke="hsl(var(--chart-1))" dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Probabilidad Acumulada Y</CardTitle>
            <CardDescription>Función de distribución acumulada</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={yCumulative}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="value" stroke="hsl(var(--foreground))" />
                  <YAxis label={{ value: 'Probabilidad (%)', angle: -90, position: 'insideLeft' }} stroke="hsl(var(--foreground))" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                    }}
                    formatter={(value) => `${(value as number).toFixed(2)}%`}
                  />
                  <Line type="monotone" dataKey="cumulative" stroke="hsl(var(--chart-2))" dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
