import type {StateStorage} from 'zustand/middleware'
import {browserRead,browserWrite} from './browser-storage'
declare global {interface Window {isoplotStorage?:{get:()=>Promise<{data:string|null;warning?:string}>;set:(data:string)=>Promise<void>}}}
function report(message:string){window.dispatchEvent(new CustomEvent('isoplot-storage-status',{detail:message}))}
export const projectStorage:StateStorage={
  async getItem(name){
    if(typeof window==='undefined')return null
    if(window.isoplotStorage){const r=await window.isoplotStorage.get();if(r.warning)setTimeout(()=>report(r.warning!),0);return r.data}
    const stored=await browserRead(name);if(stored!==null)return stored
    const legacy=window.localStorage.getItem(name);if(legacy!==null)await browserWrite(name,legacy)
    return legacy
  },
  async setItem(name,value){
    try{if(window.isoplotStorage)await window.isoplotStorage.set(value);else await browserWrite(name,value)}catch(e){report(`No se pudo guardar: ${(e as Error).message}. Exporta una copia del proyecto.`);throw e}
  },
  async removeItem(name){if(window.isoplotStorage)await window.isoplotStorage.set(JSON.stringify({state:{projects:[]},version:0}));else{await browserWrite(name,null);window.localStorage.removeItem(name)}},
}
