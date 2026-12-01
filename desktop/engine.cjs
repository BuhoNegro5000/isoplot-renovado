const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto'),{spawn}=require('node:child_process');
const catalog=require('../engine/catalog.json');
const active=new Map();
function validateRequest(request){
  if(!request||typeof request!=='object')throw Error('Solicitud inválida');
  const method=catalog.find(m=>m.id===request.method);if(!method)throw Error('Método no admitido');
  const format=method.formats.find(f=>f.id===request.format);if(!format)throw Error('Formato no admitido');
  const data=request.data;if(!Array.isArray(data)||data.length<method.minRows||data.length>20000)throw Error(`Se requieren ${method.minRows}–20000 filas`);
  for(let i=0;i<data.length;i++){
    const row=data[i];if(!Array.isArray(row)||row.length!==format.columns.length||row.some(v=>typeof v!=='number'||!Number.isFinite(v)))throw Error(`Fila ${i+1}: número de columnas o valores inválidos`);
    for(const index of format.errors??[])if(row[index]<=0)throw Error(`Fila ${i+1}: incertidumbres positivas obligatorias`);
    for(const index of format.correlations??[])if(Math.abs(row[index])>=1)throw Error(`Fila ${i+1}: covarianza singular o correlación inválida`);
    if((format.correlations??[]).length===3){const [a,b,c]=format.correlations.map(j=>row[j]);if(1+2*a*b*c-a*a-b*b-c*c<=1e-12)throw Error(`Fila ${i+1}: la matriz de correlación 3D no es definida positiva`);}
  }
  const options={method:method.worker,system:format.system??method.system,format:format.format??1};
  for(const definition of method.options??[]){const value=request.options?.[definition.id]??definition.default;
    if(definition.type==='boolean'){if(typeof value!=='boolean')throw Error('Opción booleana inválida');}
    else if(definition.type==='expression'){if(typeof value!=='string'||value.length>300||!/^[0-9A-Za-z_+*/^()., -]+$/.test(value))throw Error('Expresión matemática inválida');}
    else if(definition.choices){if(!definition.choices.includes(value))throw Error('Opción fuera de catálogo');}
    else if(typeof value!=='number'||!Number.isFinite(value)||value<definition.min||value>definition.max||(definition.integer&&!Number.isInteger(value)))throw Error(`Opción ${definition.id} inválida`);
    options[definition.id]=value;
  }
  if(method.utility)options.utility=method.utility;
  const customConstants=request.customConstants??[];
  if(!Array.isArray(customConstants)||customConstants.length>11)throw Error('Constantes personalizadas inválidas');
  const names=new Set();for(const c of customConstants){if(!c||!['U238','U235','U234','Th230','Th232','Pa231','K40','Rb87','Sm147','Re187','Lu176'].includes(c.nuclide)||names.has(c.nuclide)||typeof c.value!=='number'||!Number.isFinite(c.value)||c.value<=0||c.value>1||typeof c.sigma!=='number'||!Number.isFinite(c.sigma)||c.sigma<0||c.sigma>=c.value)throw Error('Constante o incertidumbre inválida (unidades: año^-1, 1σ)');names.add(c.nuclide);}
  return {method,format,data,options,customConstants};
}
function paths(root,resources){return {executable:path.join(resources||path.join(root,'runtime'),'R','bin','x64','Rscript.exe'),script:path.join(resources||root,'engine','worker.R')};}
async function execute(request,{root,resources,directory,key='test',timeout=180000}){
  const checked=validateRequest(request);if(active.has(key))throw Error('Ya hay un cálculo en curso');
  const runtime=paths(root,resources),job=await fs.mkdtemp(path.join(directory,'analysis-'));
  await fs.writeFile(path.join(job,'data.csv'),checked.data.map(r=>r.join(',')).join('\n')+'\n');
  await fs.writeFile(path.join(job,'options.tsv'),Object.entries(checked.options).map(([k,v])=>`${k}\t${v}`).join('\n')+'\n');
  if(checked.customConstants.length)await fs.writeFile(path.join(job,'constants.tsv'),checked.customConstants.map(c=>`${c.nuclide}\t${c.value}\t${c.sigma}`).join('\n')+'\n');
  const inputHash=crypto.createHash('sha256').update(JSON.stringify({method:request.method,format:request.format,data:checked.data,options:checked.options,customConstants:checked.customConstants})).digest('hex');
  const started=new Date().toISOString();
  return await new Promise((resolve,reject)=>{
    const child=spawn(runtime.executable,['--vanilla',runtime.script,job,runtime.script],{windowsHide:true,shell:false,cwd:job,env:{...process.env,R_USER:job,R_LIBS_USER:path.join(job,'library'),LANGUAGE:'en',LC_ALL:'C'}});active.set(key,child);let stderr='';let settled=false;
    const timer=setTimeout(()=>{child.kill();if(!settled){settled=true;reject(Error('El cálculo excedió 180 segundos; reduce los ensayos o revisa los datos'));}},timeout);
    child.stderr.on('data',bytes=>{if(stderr.length<32000)stderr+=bytes.toString()});
    child.on('error',error=>{if(!settled){settled=true;clearTimeout(timer);active.delete(key);reject(Error('No se puede iniciar el motor local: '+error.message));}});
    child.on('close',async code=>{clearTimeout(timer);active.delete(key);if(settled)return;settled=true;
      try{if(code!==0)throw Error(stderr||'Cálculo cancelado');const result=JSON.parse(await fs.readFile(path.join(job,'result.json'),'utf8'));if(!result.ok)throw Error(result.error);let svg='';try{svg=await fs.readFile(path.join(job,'plot.svg'),'utf8')}catch{};const payload={...result,methodId:request.method,input:{data:checked.data,options:checked.options,format:request.format,customConstants:checked.customConstants},inputHash,started,completed:new Date().toISOString(),svg};const sha256=crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex');resolve({...payload,sha256});}
      catch(error){reject(error);}
    });
  });
}
function cancel(key){const child=active.get(key);if(child)child.kill();return Boolean(child);}
module.exports={validateRequest,execute,cancel,paths};
