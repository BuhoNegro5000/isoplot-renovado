export interface CustomConstant {nuclide:string;value:number;sigma:number}
export interface EngineRequest {method:string;format:string;data:number[][];options:Record<string,number|string|boolean>;customConstants?:CustomConstant[];exclusions?:{row:number;reason:string}[]}
export interface EngineResult {ok:true;methodId:string;result:unknown;settings:unknown;backend:{name:string;version:string;R:string};seed:number;warnings:string[];svg:string;sha256:string;inputHash:string;input:{data:number[][];options:Record<string,unknown>;format:string};started:string;completed:string}
export interface LaboratoryTable {id:string;name:string;request:EngineRequest;source?:{filename:string;sha256:string;sheet:string;rows:unknown[][]}}
declare global {interface Window {isoplotEngine?:{run:(request:EngineRequest)=>Promise<EngineResult>;cancel:()=>Promise<boolean>}}}
