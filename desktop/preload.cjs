const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('isoplotStorage',{
  get:()=>ipcRenderer.invoke('isoplot:storage:get'),
  set:data=>ipcRenderer.invoke('isoplot:storage:set',data),
});
contextBridge.exposeInMainWorld('isoplotEngine',{
  run:request=>ipcRenderer.invoke('isoplot:engine:run',request),
  cancel:()=>ipcRenderer.invoke('isoplot:engine:cancel'),
});
