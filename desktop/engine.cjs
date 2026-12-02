const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto'),{spawn}=require('node:child_process');
const {validateRequest}=require('../engine/request-validation.cjs');
const active=new Map();

function paths(root,resources){return {executable:path.join(resources||path.join(root,'runtime'),'R','bin','x64','Rscript.exe'),script:path.join(resources||root,'engine','worker.R')};}
async function execute(request,{root,resources,directory,key='test',timeout=180000}){
  const checked=validateRequest(request);if(active.has(key))throw Error('Ya hay un cálculo en curso');
  const runtime=paths(root,resources),job=await fs.mkdtemp(path.join(directory,'analysis-'));
  await fs.writeFile(path.join(job,'data.csv'),checked.analysisData.map(r=>r.join(',')).join('\n')+'\n');
  await fs.writeFile(path.join(job,'options.tsv'),Object.entries(checked.options).map(([k,v])=>`${k}\t${v}`).join('\n')+'\n');
  if(checked.customConstants.length)await fs.writeFile(path.join(job,'constants.tsv'),checked.customConstants.map(c=>`${c.nuclide}\t${c.value}\t${c.sigma}`).join('\n')+'\n');
  const inputHash=crypto.createHash('sha256').update(JSON.stringify({method:request.method,format:request.format,data:checked.data,options:checked.options,customConstants:checked.customConstants,exclusions:checked.exclusions})).digest('hex');
  const started=new Date().toISOString();
  return await new Promise((resolve,reject)=>{
    const child=spawn(runtime.executable,['--vanilla',runtime.script,job,runtime.script],{windowsHide:true,shell:false,cwd:job,env:{...process.env,R_USER:job,R_LIBS_USER:path.join(job,'library'),LANGUAGE:'en',LC_ALL:'C'}});active.set(key,child);let stderr='';let settled=false;
    const timer=setTimeout(()=>{child.kill();if(!settled){settled=true;reject(Error('El cálculo excedió 180 segundos; reduce los ensayos o revisa los datos'));}},timeout);
    child.stderr.on('data',bytes=>{if(stderr.length<32000)stderr+=bytes.toString()});
    child.on('error',error=>{if(!settled){settled=true;clearTimeout(timer);active.delete(key);reject(Error('No se puede iniciar el motor local: '+error.message));}});
    child.on('close',async code=>{clearTimeout(timer);active.delete(key);if(settled)return;settled=true;
      try{if(code!==0)throw Error(stderr||'Cálculo cancelado');const result=JSON.parse(await fs.readFile(path.join(job,'result.json'),'utf8'));if(!result.ok)throw Error(result.error);let svg='';try{svg=await fs.readFile(path.join(job,'plot.svg'),'utf8')}catch{};const payload={...result,methodId:request.method,input:{data:checked.data,options:checked.options,format:request.format,customConstants:checked.customConstants,exclusions:checked.exclusions},implementation:require('../engine/build-manifest.json'),inputHash,started,completed:new Date().toISOString(),svg};const sha256=crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex');resolve({...payload,sha256});}
      catch(error){reject(error);}
    });
  });
}
function cancel(key){const child=active.get(key);if(child)child.kill();return Boolean(child);}
module.exports={validateRequest,execute,cancel,paths};
