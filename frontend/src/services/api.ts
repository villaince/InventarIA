const base = import.meta.env.VITE_API_URL || 'http://localhost:8000';
export async function request(path:string, token='', method='GET', body?:unknown):Promise<any> {
 const res=await fetch(base+path,{method,headers:{...(token?{Authorization:`Bearer ${token}`} : {}),...(body!==undefined?{'Content-Type':'application/json'}:{})},...(body!==undefined?{body:JSON.stringify(body)}:{})});
 if(!res.ok){const data=await res.json().catch(()=>({detail:'Error de conexión'}));throw new Error(typeof data.detail==='string'?data.detail:JSON.stringify(data.detail??data));}
 return res.status===204?null:res.json();
}
export async function download(path:string,token:string){const res=await fetch(base+path,{headers:{Authorization:`Bearer ${token}`}});if(!res.ok)throw new Error('No se pudo descargar el reporte');const url=URL.createObjectURL(await res.blob());const a=document.createElement('a');a.href=url;a.download='consumos.csv';a.click();URL.revokeObjectURL(url);}
export async function checkApi(){return (await fetch(base+'/health')).ok;}
