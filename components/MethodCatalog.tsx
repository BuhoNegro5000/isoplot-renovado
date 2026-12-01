'use client'
import {useState} from 'react'
import methods from '@/docs/method-catalog.json'
export default function MethodCatalog(){
  const [query,setQuery]=useState('')
  return <div className="space-y-4"><h2 className="text-xl font-semibold">Cobertura del original</h2><p className="text-sm text-muted-foreground">El alcance final incluye todos los métodos. Este inventario documental conserva también lo pendiente; ninguna entrada implica validación científica completa. El inventario VBA añade 664 procedimientos, incluidos auxiliares e interfaz.</p><input aria-label="Buscar método" className="border rounded p-2 w-full" placeholder="Buscar método…" value={query} onChange={e=>setQuery(e.target.value)}/><div className="overflow-auto"><table className="w-full text-sm"><thead><tr><th className="p-2 text-left">Método</th><th className="p-2 text-left">Estado de esta versión</th><th className="p-2 text-left">Manual</th></tr></thead><tbody>{methods.filter(m=>m.name.toLowerCase().includes(query.toLowerCase())).map((m,i)=><tr key={i} className="border-t"><td className="p-2">{m.name}</td><td className="p-2">{m.status}</td><td className="p-2">{m.pages}</td></tr>)}</tbody></table></div></div>
}
