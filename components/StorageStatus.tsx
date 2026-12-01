'use client'
import {useState,useEffect} from 'react'
export default function StorageStatus(){const [message,setMessage]=useState('');useEffect(()=>{const listener=(e:Event)=>setMessage((e as CustomEvent<string>).detail);window.addEventListener('isoplot-storage-status',listener);return()=>window.removeEventListener('isoplot-storage-status',listener)},[]);return message?<p role="alert" className="p-4 bg-amber-50 text-amber-900">{message}</p>:null}
