'use client'

import { useMemo } from 'react'
import { type Dataset } from '@/lib/store'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { LineChart, Line, ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ComposedChart } from 'recharts'

interface ArArAnalysisProps {
  dataset: Dataset
}

// Plateau detection algorithm
function detectPlateau(data: { x: number; y: number; error: number }[], minPercentage: number = 50): { isoPlateau: boolean; plateauAge: number; steps: number[] } {
  const sortedData = [...data].sort((a, b) => a.x - b.x)
  const total = sortedData.length
  const minSteps = Math.ceil((minPercentage / 100) * total)

  let bestPlateau = {
    isoPlateau: false,
    plateauAge: 0,
    steps: [] as number[],
  }

  let maxSteps = 0

  // Sliding window approach
  for (let start = 0; start <= total - minSteps; start++) {
    for (let end = start + minSteps - 1; end < total; end++) {
      const window = sortedData.slice(start, end + 1)

      // Check if window forms a plateau (similar ages with overlapping errors)
      let isPlateau = true
      const mean = window.reduce((sum, d) => sum + d.y, 0) / window.length

      for (let i = 0; i < window.length; i++) {
        const diff = Math.abs(window[i].y - mean)
        const tolerance = 2 * Math.sqrt(window[i].error)
        if (diff > tolerance) {
          isPlateau = false
          break
        }
      }

      if (isPlateau && window.length > maxSteps) {
        maxSteps = window.length
        bestPlateau = {
          isoPlateau: true,
          plateauAge: mean,
          steps: window.map((_, i) => start + i),
        }
      }
    }
  }

  return bestPlateau
}

// K/Ar to Age conversion (simplified for Ar-Ar)
function calculateAge(ratio: number, lambda: number = 5.81e-11): number {
  if (ratio <= 0) return 0
  const age = (1 / lambda) * Math.log(1 + ratio)
  return age
}

export default function ArArAnalysis({ dataset }: ArArAnalysisProps) {
  if (dataset.data_points.length === 0) {
    return (
      <Card className="border-2 border-dashed">
        <CardContent className="py-12 text-center">
          <p className="text-muted-foreground">No hay datos Ar-Ar para análizar</p>
        </CardContent>
      </Card>
    )
  }

  const { plateauResult, ageSpectrum, cumulativeAr39 } = useMemo(() => {
    const plateauData = dataset.data_points.map((p) => ({
      x: p.value_x,
      y: calculateAge(p.value_y),
      error: p.uncertainty_y,
    }))

    const plateau = detectPlateau(plateauData)

    // Age spectrum (steps vs age)
    const spectrum = dataset.data_points.map((p, i) => ({
      step: i + 1,
      age: calculateAge(p.value_y),
      error: p.uncertainty_y,
      inPlateau: plateau.steps.includes(i),
    }))

    // Cumulative Ar-39 release
    let cumulative = 0
    const cumAr39 = dataset.data_points.map((p, i) => {
      cumulative += p.value_x * 100 // Simplified normalization
      return {
        step: i + 1,
        cumAr39: Math.min(100, cumulative / (dataset.data_points.length * 100) * 100),
        age: calculateAge(p.value_y),
      }
    })

    return {
      plateauResult: plateau,
      ageSpectrum: spectrum,
      cumulativeAr39: cumAr39,
    }
  }, [dataset])

  const plateauAge = plateauResult.isoPlateau ? (plateauResult.plateauAge / 1e6).toFixed(2) : 'N/A'
  const totalReleased = (plateauResult.steps.length / dataset.data_points.length * 100).toFixed(1)

  return (
    <div className="space-y-6">
      {/* Plateau Summary */}
      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Edad de Meseta</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold font-mono text-primary">{plateauAge}</p>
            <p className="text-sm text-muted-foreground mt-2">Ma</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Estado de Meseta</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-lg font-semibold">
              {plateauResult.isoPlateau ? (
                <span className="text-green-600">Detectada</span>
              ) : (
                <span className="text-yellow-600">No Detectada</span>
              )}
            </p>
            <p className="text-sm text-muted-foreground mt-2">{plateauResult.steps.length} pasos</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Ar-39 Liberado</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold font-mono">{totalReleased}%</p>
            <p className="text-sm text-muted-foreground mt-2">en meseta</p>
          </CardContent>
        </Card>
      </div>

      {/* Age Spectrum */}
      <Card>
        <CardHeader>
          <CardTitle>Espectro de Edad (Pasos de Calentamiento)</CardTitle>
          <CardDescription>Edad aparente vs. paso de calentamiento</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={ageSpectrum}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis
                  dataKey="step"
                  stroke="hsl(var(--foreground))"
                  label={{ value: 'Paso de Calentamiento', position: 'insideBottomRight', offset: -10 }}
                />
                <YAxis
                  yAxisId="left"
                  stroke="hsl(var(--foreground))"
                  label={{ value: 'Edad (Ma)', angle: -90, position: 'insideLeft' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                  }}
                  formatter={(value) => (typeof value === 'number' ? `${(value / 1e6).toFixed(2)} Ma` : value)}
                />
                <Legend />

                {/* Age Line */}
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="age"
                  stroke="hsl(var(--primary))"
                  isAnimationActive={false}
                  name="Edad Aparente"
                />

                {/* Plateau indication */}
                <Scatter
                  yAxisId="left"
                  name="En Meseta"
                  data={ageSpectrum.filter((d) => d.inPlateau)}
                  fill="hsl(var(--chart-2)))"
                  fillOpacity={0.6}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Cumulative Ar-39 Release */}
      <Card>
        <CardHeader>
          <CardTitle>Liberación Acumulativa de Ar-39</CardTitle>
          <CardDescription>Ar-39 acumulado vs. edad aparente</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 60 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis
                  dataKey="cumAr39"
                  type="number"
                  stroke="hsl(var(--foreground))"
                  label={{ value: 'Ar-39 Acumulado (%)', position: 'insideBottomRight', offset: -10 }}
                />
                <YAxis
                  dataKey="age"
                  stroke="hsl(var(--foreground))"
                  label={{ value: 'Edad (Ma)', angle: -90, position: 'insideLeft' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                  }}
                  formatter={(value) => (typeof value === 'number' && value > 100 ? `${(value / 1e6).toFixed(2)} Ma` : `${value.toFixed(1)}%`)}
                />
                <Legend />

                <Scatter
                  name="Pasos Ar-Ar"
                  data={cumulativeAr39}
                  fill="hsl(var(--chart-1))"
                  fillOpacity={0.7}
                />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Detailed Steps Table */}
      {dataset.data_points.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Detalles de Pasos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-border">
                  <tr>
                    <th className="text-left py-2 px-2 font-semibold">Paso</th>
                    <th className="text-left py-2 px-2 font-semibold">Ar-39</th>
                    <th className="text-left py-2 px-2 font-semibold">Edad (Ma)</th>
                    <th className="text-left py-2 px-2 font-semibold">En Meseta</th>
                  </tr>
                </thead>
                <tbody>
                  {ageSpectrum.map((step, idx) => (
                    <tr key={idx} className="border-b border-border hover:bg-secondary/50">
                      <td className="py-2 px-2">{step.step}</td>
                      <td className="py-2 px-2 font-mono">{step.age.toFixed(6)}</td>
                      <td className="py-2 px-2 font-mono">{(step.age / 1e6).toFixed(2)}</td>
                      <td className="py-2 px-2">
                        {step.inPlateau ? (
                          <span className="text-green-600 font-semibold">Sí</span>
                        ) : (
                          <span className="text-muted-foreground">No</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
