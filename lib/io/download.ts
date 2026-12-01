export function download(data:BlobPart,name:string,type='application/octet-stream') {
  const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a')
  a.href=url;a.download=name.replace(/[<>:"/\\|?*]/g,'_');a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)
}
