import {finite,positive} from '../science/math.ts'
export interface ImportedPoint {id:string;value_x:number;value_y:number;uncertainty_x:number;uncertainty_y:number;correlation?:number;sourceRow:number}
export interface ImportOptions {x:number;y:number;sx:number;sy:number;rho?:number;headerRow:number;lastRow?:number;sigmaLevel:1|2;errorType:'absolute'|'percent';decimal:'.'|','}
export function numericCell(value:unknown,decimal:'.'|','='.'):number {
  if(typeof value==='number')return finite(value)
  if(typeof value!=='string'||!value.trim())throw new Error('Celda vacía o no numérica')
  let s=value.trim()
  if(decimal===',')s=s.replace(',','.')
  if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(s))throw new Error(`Número ambiguo o inválido: ${value}`)
  return finite(Number(s))
}
export function normalizeRows(rows:unknown[][],options:ImportOptions):ImportedPoint[] {
  const {x,y,sx,sy,rho,headerRow,sigmaLevel,errorType,decimal}=options
  if(![1,2].includes(sigmaLevel)||!['absolute','percent'].includes(errorType)||!['.',','].includes(decimal))throw new Error('Convención de errores inválida')
  if(!Number.isInteger(headerRow)||headerRow<1||headerRow>rows.length)throw new Error('Fila de encabezados inválida')
  const lastRow=options.lastRow??rows.length
  if(!Number.isInteger(lastRow)||lastRow<=headerRow||lastRow>rows.length)throw new Error('Última fila de datos inválida')
  const columns=[x,y,sx,sy,...(rho===undefined?[]:[rho])]
  if(columns.some(c=>!Number.isInteger(c)||c<0)||new Set(columns).size!==columns.length)throw new Error('Asigna columnas distintas para valores, errores y rho')
  const result:ImportedPoint[]=[]
  for(let i=headerRow;i<lastRow;i++){
    const row=rows[i];if(!row||row.every(v=>v===null||v===undefined||v===''))continue
    try {
      const vx=numericCell(row[x],decimal),vy=numericCell(row[y],decimal)
      let ex=positive(numericCell(row[sx],decimal)),ey=positive(numericCell(row[sy],decimal))
      if(errorType==='percent'){ex=Math.abs(vx)*ex/100;ey=Math.abs(vy)*ey/100}
      ex=positive(ex/sigmaLevel);ey=positive(ey/sigmaLevel)
      const r=rho===undefined?0:numericCell(row[rho],decimal)
      if(Math.abs(r)>=1)throw new Error('rho debe estar entre -1 y 1, sin extremos singulares')
      result.push({id:crypto.randomUUID(),value_x:vx,value_y:vy,uncertainty_x:ex,uncertainty_y:ey,correlation:r,sourceRow:i+1})
    }catch(e){throw new Error(`Fila ${i+1}: ${(e as Error).message}`)}
  }
  if(!result.length)throw new Error('No hay mediciones después de los encabezados')
  return result
}
/** RFC4180-style quoting, supports semicolon and tab delimiters as explicit choices. */
export function parseDelimited(text:string,delimiter= ','):string[][] {
  if(![',',';','\t'].includes(delimiter))throw new Error('Separador no admitido')
  const rows:string[][]=[],row:string[]=[];let cell='',quoted=false,closed=false
  const input=text.replace(/^\uFEFF/,'')
  for(let i=0;i<input.length;i++){
    const ch=input[i]
    if(quoted){if(ch==='"'){if(input[i+1]==='"'){cell+='"';i++}else{quoted=false;closed=true}}else cell+=ch;continue}
    if(ch==='"'){if(cell||closed)throw new Error('Comillas inesperadas');quoted=true;continue}
    if(ch===delimiter){row.push(cell);cell='';closed=false;continue}
    if(ch==='\r'||ch==='\n'){if(ch==='\r'&&input[i+1]==='\n')i++;row.push(cell);rows.push([...row]);row.length=0;cell='';closed=false;continue}
    if(closed)throw new Error('Contenido después de cerrar comillas')
    cell+=ch
  }
  if(quoted)throw new Error('Campo entre comillas sin cerrar')
  if(cell||row.length||closed){row.push(cell);rows.push([...row])}
  return rows
}
