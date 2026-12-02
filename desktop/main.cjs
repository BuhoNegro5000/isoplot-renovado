const {app,BrowserWindow,protocol,session,ipcMain}=require('electron');
const fs=require('node:fs/promises');
const path=require('node:path');
const {resolveAsset,mime}=require('./paths.cjs');
const {createStorage}=require('./storage.cjs');
const engine=require('./engine.cjs');
protocol.registerSchemesAsPrivileged([{scheme:'isoplot',privileges:{standard:true,secure:true,supportFetchAPI:true,corsEnabled:true}}]);
const testing=process.env.ISOPLOT_TEST==='1';
if(testing)app.setPath('userData',process.env.ISOPLOT_TEST_USER_DATA||path.join(app.getPath('temp'),'isoplot-test-'+process.pid));
let window;
let durableStorage,quitting=false;
const hasLock=app.requestSingleInstanceLock();
if(!hasLock)app.quit();
app.on('second-instance',()=>{if(window){window.show();window.focus();}});
app.on('before-quit',event=>{if(durableStorage&&!quitting){event.preventDefault();quitting=true;durableStorage.flush().catch(()=>{}).finally(()=>app.quit());}});
app.whenReady().then(async()=>{
  if(!hasLock)return;
  const root=path.join(__dirname,'..','out');
  const storage=createStorage(app.getPath('userData'));
  durableStorage=storage;
  const checkSender=event=>{const url=new URL(event.senderFrame.url);if(url.protocol!=='isoplot:'||url.hostname!=='app')throw Error('Origen de almacenamiento inválido');};
  ipcMain.handle('isoplot:storage:get',event=>{checkSender(event);return storage.get();});
  ipcMain.handle('isoplot:storage:set',(event,data)=>{checkSender(event);return storage.set(data);});
  const jobs=path.join(app.getPath('userData'),'analyses');await fs.mkdir(jobs,{recursive:true});
  ipcMain.handle('isoplot:engine:run',(event,request)=>{checkSender(event);return engine.execute(request,{root:path.join(__dirname,'..'),resources:app.isPackaged?process.resourcesPath:undefined,directory:jobs,key:String(event.sender.id)});});
  ipcMain.handle('isoplot:engine:cancel',event=>{checkSender(event);return engine.cancel(String(event.sender.id));});
  protocol.handle('isoplot',async request=>{
    try{
      const file=resolveAsset(root,request.url);
      const bytes=await fs.readFile(file);
      return new Response(bytes,{headers:{'Content-Type':mime(file),'Content-Security-Policy':"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"}});
    }catch{return new Response('Recurso no disponible',{status:404});}
  });
  session.defaultSession.setPermissionRequestHandler((_webContents,_permission,callback)=>callback(false));
  session.defaultSession.webRequest.onBeforeRequest((details,callback)=>{
    const url=new URL(details.url);callback({cancel:!((url.protocol==='isoplot:'&&url.hostname==='app')||['blob:','data:','devtools:'].includes(url.protocol))});
  });
  session.defaultSession.on('will-download',(_event,item)=>{
    if(testing&&process.env.ISOPLOT_TEST_DOWNLOADS)item.setSavePath(path.join(process.env.ISOPLOT_TEST_DOWNLOADS,path.basename(item.getFilename())));
    else item.setSaveDialogOptions({title:'Guardar archivo ISOPLOT',defaultPath:item.getFilename()});
  });
  window=new BrowserWindow({width:1360,height:920,minWidth:900,minHeight:650,show:!testing,title:'ISOPLOT',backgroundColor:'#f6f8fa',webPreferences:{preload:path.join(__dirname,'preload.cjs'),nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true,devTools:testing}});
  window.setMenuBarVisibility(false);
  window.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  window.webContents.on('will-navigate',(event,url)=>{const target=new URL(url);if(target.protocol!=='isoplot:'||target.hostname!=='app')event.preventDefault();});
  window.on('close',()=>engine.cancel(String(window.webContents.id)));
  await window.loadURL('isoplot://app/');
});
app.on('window-all-closed',()=>app.quit());
