const catalog=require('./catalog.json');
function validateRequest(request){
  if(!request||typeof request!=='object')throw Error('Solicitud inválida');
  const method=catalog.find(m=>m.id===request.method);if(!method)throw Error('Método no admitido');
  const format=method.formats.find(f=>f.id===request.format);if(!format)throw Error('Formato no admitido');
  const data=request.data;if(!Array.isArray(data)||data.length<method.minRows||data.length>(method.maxRows??20000))throw Error(`Se requieren ${method.minRows}–20000 filas`);
  for(let i=0;i<data.length;i++){
    const row=data[i];if(!Array.isArray(row)||row.length!==format.columns.length||row.some(v=>typeof v!=='number'||!Number.isFinite(v)))throw Error(`Fila ${i+1}: número de columnas o valores inválidos`);
    for(const index of format.errors??[])if(format.allowZeroErrors?row[index]<0:row[index]<=0)throw Error(`Fila ${i+1}: incertidumbres positivas obligatorias`);
    for(const index of format.correlations??[])if(Math.abs(row[index])>=1)throw Error(`Fila ${i+1}: covarianza singular o correlación inválida`);
    if((format.correlations??[]).length===3){const [a,b,c]=format.correlations.map(j=>row[j]);if(1+2*a*b*c-a*a-b*b-c*c<=1e-12)throw Error(`Fila ${i+1}: la matriz de correlación 3D no es definida positiva`);}
  }
  const options={integrationVersion:require('./version.json').version,method:method.worker,system:format.system??method.system,format:format.format??1,swapXY:format.swapXY??false};
  for(const definition of method.options??[]){const value=request.options?.[definition.id]??definition.default;
    if(definition.type==='boolean'){if(typeof value!=='boolean')throw Error('Opción booleana inválida');}
    else if(definition.type==='expression'){if(typeof value!=='string'||value.length>300||!/^[0-9A-Za-z_+*/^()., -]+$/.test(value))throw Error('Expresión matemática inválida');}
    else if(definition.choices){if(!definition.choices.includes(value))throw Error('Opción fuera de catálogo');}
    else if(typeof value!=='number'||!Number.isFinite(value)||value<definition.min||value>definition.max||(definition.integer&&!Number.isInteger(value)))throw Error(`Opción ${definition.id} inválida`);
    options[definition.id]=value;
  }
  if(method.utility){options.utility=method.utility;options.errorColumns=(format.errors??[]).map(i=>i+1).join(',');}
  const customConstants=request.customConstants??[];
  if(!Array.isArray(customConstants)||customConstants.length>11)throw Error('Constantes personalizadas inválidas');
  const names=new Set();for(const c of customConstants){if(!c||!['U238','U235','U234','Th230','Th232','Pa231','K40','Rb87','Sm147','Re187','Lu176'].includes(c.nuclide)||names.has(c.nuclide)||typeof c.value!=='number'||!Number.isFinite(c.value)||c.value<=0||c.value>1||typeof c.sigma!=='number'||!Number.isFinite(c.sigma)||c.sigma<0||c.sigma>=c.value)throw Error('Constante o incertidumbre inválida (unidades: año^-1, 1σ)');names.add(c.nuclide);}
  const exclusions=request.exclusions??[];
  if(!Array.isArray(exclusions)||exclusions.length>data.length)throw Error('Exclusiones inválidas');
  const excluded=new Set();for(const entry of exclusions){if(!entry||!Number.isInteger(entry.row)||entry.row<1||entry.row>data.length||excluded.has(entry.row)||typeof entry.reason!=='string'||!entry.reason.trim()||entry.reason.length>1000)throw Error('Cada exclusión requiere una fila única y un motivo');excluded.add(entry.row)}
  const analysisData=data.filter((_,i)=>!excluded.has(i+1));if(analysisData.length<method.minRows)throw Error('Las exclusiones dejan datos insuficientes para este método');
  return {method,format,data,analysisData,options,customConstants,exclusions:[...exclusions].sort((a,b)=>a.row-b.row)};
}
module.exports={validateRequest};
