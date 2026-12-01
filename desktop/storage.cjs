const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto');
const hash=data=>crypto.createHash('sha256').update(data).digest('hex');
function createStorage(directory){
  const filename=path.join(directory,'projects.json'),backup=filename+'.backup';let queue=Promise.resolve();
  async function read(file){const envelope=JSON.parse(await fs.readFile(file,'utf8'));if(typeof envelope.data!=='string'||hash(envelope.data)!==envelope.sha256)throw Error('La huella del almacenamiento no coincide');JSON.parse(envelope.data);return envelope.data;}
  return {
    async flush(){await queue;},
    async get(){await queue;try{return {data:await read(filename)}}catch(error){if(error.code==='ENOENT')return {data:null};try{return {data:await read(backup),warning:'Se recuperó la copia anterior porque el almacenamiento principal estaba dañado'}}catch{return {data:null,warning:'No se pudo abrir el almacenamiento local. Conserva los archivos de recuperación antes de crear cambios.'}}}},
    set(data){
      if(typeof data!=='string'||Buffer.byteLength(data)>50*1024*1024)throw Error('El almacenamiento excede 50 MB; exporta los proyectos grandes');
      JSON.parse(data);
      const task=queue.catch(()=>{}).then(async()=>{await fs.mkdir(directory,{recursive:true});const tmp=filename+'.tmp';await fs.writeFile(tmp,JSON.stringify({sha256:hash(data),data}),'utf8');try{await read(filename);await fs.copyFile(filename,backup)}catch(error){if(error.code!=='ENOENT'){/* Keep last valid backup. */}}await fs.rename(tmp,filename);});
      queue=task;return task;
    },
  };
}
module.exports={createStorage};
