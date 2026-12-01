'use client'
import {useState} from 'react'
import {useAppStore,DEFAULT_METADATA,type Dataset,type DatasetMetadata} from '@/lib/store'
import {normalizeRows,parseDelimited,type ImportOptions} from '@/lib/io/tabular'
import {readWorkbook,type SheetData} from '@/lib/io/workbook'
import {digest} from '@/lib/io/project'
import {Button} from '@/components/ui/button'
import {Card,CardHeader,CardTitle,CardContent} from '@/components/ui/card'
export default function CSVImporter({projectId,datasetName,systemType,onSuccess}:{projectId:string;datasetName:string;systemType:Dataset['system_type'];onSuccess:()=>void}) {
  const [sheets,setSheets]=useState<SheetData[]>([]),[sheetIndex,setSheetIndex]=useState(0),[error,setError]=useState(''),[busy,setBusy]=useState(false)
  const [source,setSource]=useState({filename:'',sha256:''}),[csv,setCsv]=useState(''),[delimiter,setDelimiter]=useState(',')
  const [opts,setOpts]=useState<ImportOptions>({x:0,y:1,sx:2,sy:3,rho:undefined,headerRow:1,sigmaLevel:1,errorType:'absolute',decimal:'.'})
  const [representation,setRepresentation]=useState<DatasetMetadata['representation']>('wetherill'),[ageUnit,setAgeUnit]=useState<DatasetMetadata['ageUnit']>('ma')
  const addDataset=useAppStore(s=>s.addDataset),select=useAppStore(s=>s.setCurrentDataset)
  const sheet=sheets[sheetIndex]
  async function load(file:File) {
    setError('');setBusy(true);setSheets([]);setCsv('')
    try {
      if(file.size>25*1024*1024)throw new Error('El archivo supera 25 MB; divide los datos antes de importar')
      const bytes=await file.arrayBuffer();setSource({filename:file.name,sha256:await digest(bytes)})
      if(/\.xlsx?$/i.test(file.name))setSheets(readWorkbook(bytes))
      else {const text=await file.text();setCsv(text);setSheets([{name:'CSV',rows:parseDelimited(text,delimiter),formulaCells:[],uncachedFormulaCells:[]}])}
      setSheetIndex(0)
    }catch(e){setError((e as Error).message)}finally{setBusy(false)}
  }
  function importData(){
    try {
      if(!sheet)throw new Error('Selecciona una hoja')
      if(sheet.uncachedFormulaCells.length)throw new Error('Hay fórmulas sin resultado guardado: '+sheet.uncachedFormulaCells.slice(0,8).join(', '))
      const points=normalizeRows(sheet.rows,opts)
      const dataset:Dataset={id:crypto.randomUUID(),name:datasetName,system_type:systemType,data_points:points,created_at:new Date(),metadata:{...DEFAULT_METADATA,representation,ageUnit,source:{...source,sheet:sheet.name,headerRow:opts.headerRow,rawRows:sheet.rows,importOptions:opts}}}
      addDataset(projectId,dataset);select(dataset);onSuccess()
    }catch(e){setError((e as Error).message)}
  }
  const inputClass='border rounded p-2 bg-background w-full text-sm'
  const header=sheet?.rows[opts.headerRow-1]??[]
  return <Card><CardHeader><CardTitle>Importar Excel o CSV</CardTitle></CardHeader><CardContent className="space-y-4">
    <p className="text-sm text-muted-foreground">Los datos se normalizan a errores absolutos de 1σ. Se conserva el origen y la huella del archivo. Las macros no se ejecutan.</p>
    <input aria-label="Archivo de datos" type="file" accept=".xls,.xlsx,.csv,.tsv" disabled={busy} onChange={e=>{if(e.target.files?.[0])void load(e.target.files[0])}} />
    {busy&&<p>Procesando archivo…</p>}
    {sheet&&<>
      <div className="grid sm:grid-cols-3 gap-3">
        <label>Hoja<select className={inputClass} value={sheetIndex} onChange={e=>{setSheetIndex(Number(e.target.value));setError('')}}>{sheets.map((s,i)=><option key={i} value={i}>{s.name}</option>)}</select></label>
        <label>Fila de encabezados<input className={inputClass} type="number" min={1} value={opts.headerRow} onChange={e=>setOpts({...opts,headerRow:Number(e.target.value)})}/></label>
        <label>Última fila de datos<input aria-label="Última fila de datos" className={inputClass} type="number" min={opts.headerRow+1} value={opts.lastRow??sheet.rows.length} onChange={e=>setOpts({...opts,lastRow:Number(e.target.value)})}/></label>
        {csv&&<label>Separador<select className={inputClass} value={delimiter} onChange={e=>{setDelimiter(e.target.value);try{setSheets([{...sheet,rows:parseDelimited(csv,e.target.value)}]);setError('')}catch(err){setError((err as Error).message)}}}><option value=",">Coma</option><option value=";">Punto y coma</option><option value={'\t'}>Tabulador</option></select></label>}
      </div>
      <div className="grid sm:grid-cols-5 gap-3">{(['x','y','sx','sy','rho'] as const).map(key=><label key={key}>{({x:'X',y:systemType==='Ar-Ar'?'Edad (Y)':'Y',sx:'Error X',sy:'Error Y',rho:'Correlación'})[key]}<select aria-label={`Columna ${key}`} className={inputClass} value={opts[key]??-1} onChange={e=>setOpts({...opts,[key]:Number(e.target.value)<0?undefined:Number(e.target.value)})}>{key==='rho'&&<option value={-1}>Sin columna (rho = 0)</option>}{Array.from({length:Math.max(header.length,...sheet.rows.slice(0,30).map(r=>r.length))},(_,i)=><option key={i} value={i}>{i+1}: {String(header[i]??'Sin título')}</option>)}</select></label>)}</div>
      <div className="grid sm:grid-cols-3 gap-3">
        <label>Errores de entrada<select aria-label="Tipo de errores" className={inputClass} value={opts.errorType} onChange={e=>setOpts({...opts,errorType:e.target.value as 'absolute'|'percent'})}><option value="absolute">Absolutos</option><option value="percent">Porcentuales</option></select></label>
        <label>Nivel sigma<select aria-label="Nivel sigma" className={inputClass} value={opts.sigmaLevel} onChange={e=>setOpts({...opts,sigmaLevel:Number(e.target.value) as 1|2})}><option value={1}>1 sigma</option><option value={2}>2 sigma</option></select></label>
        <label>Decimal<select className={inputClass} value={opts.decimal} onChange={e=>setOpts({...opts,decimal:e.target.value as '.'|','})}><option value=".">Punto</option><option value=",">Coma</option></select></label>
        {systemType==='U-Pb'&&<label>Razones U-Pb<select className={inputClass} value={representation} onChange={e=>setRepresentation(e.target.value as typeof representation)}><option value="wetherill">X=207Pb/235U; Y=206Pb/238U</option><option value="tera-wasserburg">X=238U/206Pb; Y=207Pb/206Pb</option></select></label>}
        {systemType==='Ar-Ar'&&<label>Unidad de edades (Y)<select className={inputClass} value={ageUnit} onChange={e=>setAgeUnit(e.target.value as typeof ageUnit)}><option value="years">Años</option><option value="ka">ka</option><option value="ma">Ma</option></select></label>}
      </div>
      {sheet.formulaCells.length>0&&<p className="text-amber-800 text-sm">Se usarán resultados guardados de {sheet.formulaCells.length} fórmulas; podrían estar desactualizados. La aplicación no recalcula fórmulas Excel.</p>}
      <div className="overflow-auto max-h-52"><table className="w-full text-xs border-collapse"><caption>Vista previa de celdas originales</caption><tbody>{sheet.rows.slice(Math.max(0,opts.headerRow-1),opts.headerRow+5).map((row,i)=><tr key={i}>{row.map((v,j)=><td className="border p-2" key={j}>{String(v??'')}</td>)}</tr>)}</tbody></table></div>
      <Button onClick={importData}>Validar e importar datos</Button>
    </>}
    {error&&<p role="alert" className="text-destructive">{error}</p>}
  </CardContent></Card>
}
