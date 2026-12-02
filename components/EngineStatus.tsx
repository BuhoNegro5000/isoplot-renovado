'use client'
import {useEffect,useState} from 'react'
import {Cpu,ShieldCheck} from 'lucide-react'
export default function EngineStatus(){const [message,setMessage]=useState('Cálculos locales · datos privados');useEffect(()=>{const fn=(e:Event)=>setMessage((e as CustomEvent<string>).detail);window.addEventListener('isoplot-engine-status',fn);return()=>window.removeEventListener('isoplot-engine-status',fn)},[]);return <span className="engine-status"><ShieldCheck size={16}/><span>{message}</span></span>}
