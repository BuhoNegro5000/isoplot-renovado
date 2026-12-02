const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto');
const {fixture}=require('./test-engine.cjs');
const root=path.resolve(__dirname,'..');
async function copy(source,destination){await fs.mkdir(path.dirname(destination),{recursive:true});await fs.cp(source,destination,{recursive:true,force:true})}
async function main(){
 const inputs=['worker.R','legacy.R','utilities.R','advanced.R','variants.R','original-constants.json','catalog.json','request-validation.cjs','version.json'];const hashes={};for(const file of inputs)hashes[file]=crypto.createHash('sha256').update(await fs.readFile(path.join(root,'engine',file))).digest('hex');const sourceHash=crypto.createHash('sha256').update(JSON.stringify(hashes)).digest('hex');await fs.writeFile(path.join(root,'engine/build-manifest.json'),JSON.stringify({version:'0.4.0',sha256:sourceHash,files:hashes},null,2));
 const out=path.join(root,'public');await fs.mkdir(path.join(out,'engine'),{recursive:true});
 for(const name of ['R.js','R.wasm','webr.js','webr-worker.js','libRblas.so','libRlapack.so','vfs'])await copy(path.join(root,'node_modules','webr','dist',name),path.join(out,'webr',name));
 for(const name of ['worker.R','legacy.R','utilities.R','advanced.R','variants.R','original-constants.json','build-manifest.json'])await copy(path.join(root,'engine',name),path.join(out,'engine',name));
 const catalog=require('../engine/catalog.json'),examples={};for(const m of catalog)examples[m.id]=await fixture(m);await fs.writeFile(path.join(out,'engine/examples.json'),JSON.stringify(examples));
 const packageRoot=path.join(root,'runtime/R/library/IsoplotR'),files=[];
 async function walk(directory){for(const item of await fs.readdir(directory,{withFileTypes:true})){const file=path.join(directory,item.name);if(item.isDirectory())await walk(file);else files.push({path:path.relative(packageRoot,file).replaceAll('\\','/'),data:(await fs.readFile(file)).toString('base64')})}}
 await walk(packageRoot);await fs.writeFile(path.join(out,'engine/isoplotr-package.json'),JSON.stringify({version:'7.2',files}));
 const massFile=path.join(out,'engine/mass-package.json');await copy(path.join(root,'engine/vendor/MASS-7.3-66-wasm.json'),massFile);
 const massHash=crypto.createHash('sha256').update(await fs.readFile(massFile)).digest('hex');if(massHash!=='834f3b8d852fd9e63cdca098cceeac2149fd8d2237528b23f28c44f4fc6c11b1')throw Error('La huella del paquete MASS WebAssembly no coincide');
 await copy(path.join(root,'engine/vendor/WebR-LICENSE.md'),path.join(out,'webr/LICENSE.md'));console.log('Web runtime prepared; MASS manifest SHA256 '+massHash)
}
main().catch(e=>{console.error(e);process.exitCode=1});
