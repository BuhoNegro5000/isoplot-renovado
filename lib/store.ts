import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface DataPoint {
  id: string
  value_x: number
  value_y: number
  uncertainty_x: number
  uncertainty_y: number
  correlation?: number
}

export interface Dataset {
  id: string
  name: string
  system_type: 'U-Pb' | 'Ar-Ar' | 'Rb-Sr' | 'Sm-Nd' | 'Re-Os' | 'Lu-Hf' | 'Th-U'
  data_points: DataPoint[]
  created_at: Date
}

export interface Project {
  id: string
  name: string
  description?: string
  datasets: Dataset[]
  created_at: Date
  updated_at: Date
}

interface AppStore {
  projects: Project[]
  currentProject: Project | null
  currentDataset: Dataset | null
  
  addProject: (project: Project) => void
  updateProject: (id: string, project: Partial<Project>) => void
  deleteProject: (id: string) => void
  setCurrentProject: (project: Project | null) => void
  
  addDataset: (projectId: string, dataset: Dataset) => void
  updateDataset: (projectId: string, datasetId: string, dataset: Partial<Dataset>) => void
  deleteDataset: (projectId: string, datasetId: string) => void
  setCurrentDataset: (dataset: Dataset | null) => void
}

export const useAppStore = create<AppStore>()(
  persist(
    (set) => ({
      projects: [],
      currentProject: null,
      currentDataset: null,

      addProject: (project) =>
        set((state) => ({
          projects: [...state.projects, project],
        })),

      updateProject: (id, updates) =>
        set((state) => ({
          projects: state.projects.map((p) =>
            p.id === id ? { ...p, ...updates, updated_at: new Date() } : p
          ),
        })),

      deleteProject: (id) =>
        set((state) => ({
          projects: state.projects.filter((p) => p.id !== id),
          currentProject: state.currentProject?.id === id ? null : state.currentProject,
        })),

      setCurrentProject: (project) =>
        set({
          currentProject: project,
        }),

      addDataset: (projectId, dataset) =>
        set((state) => ({
          projects: state.projects.map((p) =>
            p.id === projectId
              ? { ...p, datasets: [...p.datasets, dataset], updated_at: new Date() }
              : p
          ),
        })),

      updateDataset: (projectId, datasetId, updates) =>
        set((state) => ({
          projects: state.projects.map((p) =>
            p.id === projectId
              ? {
                  ...p,
                  datasets: p.datasets.map((d) =>
                    d.id === datasetId ? { ...d, ...updates } : d
                  ),
                  updated_at: new Date(),
                }
              : p
          ),
        })),

      deleteDataset: (projectId, datasetId) =>
        set((state) => ({
          projects: state.projects.map((p) =>
            p.id === projectId
              ? {
                  ...p,
                  datasets: p.datasets.filter((d) => d.id !== datasetId),
                  updated_at: new Date(),
                }
              : p
          ),
          currentDataset:
            state.currentDataset?.id === datasetId ? null : state.currentDataset,
        })),

      setCurrentDataset: (dataset) =>
        set({
          currentDataset: dataset,
        }),
    }),
    {
      name: 'isoplot-store',
    }
  )
)
