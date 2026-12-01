'use client'
import type {Dataset} from '@/lib/store'
import ScientificAnalysis from './ScientificAnalysis'
export default function StatisticalAnalysis({dataset,projectId}:{dataset:Dataset;projectId:string}) {return <ScientificAnalysis dataset={dataset} projectId={projectId} mode='statistics'/>}
