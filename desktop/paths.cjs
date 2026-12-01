const path=require('node:path');
function resolveAsset(root,url){
  const parsed=new URL(url);
  if(parsed.protocol!=='isoplot:'||parsed.hostname!=='app')throw new Error('Origen inválido');
  let name=decodeURIComponent(parsed.pathname);
  if(name.includes('\\')||name.includes('\0'))throw new Error('Ruta inválida');
  if(name==='/')name='/index.html';
  else if(name.endsWith('/'))name+='index.html';
  else if(!path.posix.extname(name))name+='.html';
  const resolved=path.resolve(root,'.'+name),prefix=path.resolve(root)+path.sep;
  if(!resolved.startsWith(prefix))throw new Error('Ruta fuera de la aplicación');
  return resolved;
}
function mime(file){return ({'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.txt':'text/plain; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.ico':'image/x-icon'})[path.extname(file)]||'application/octet-stream';}
module.exports={resolveAsset,mime};
