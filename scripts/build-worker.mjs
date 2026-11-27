import {mkdir,readdir,readFile,writeFile} from 'node:fs/promises';
import {extname,join} from 'node:path';

const contentTypes={
 '.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8',
 '.json':'application/json; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.m4a':'audio/mp4',
 '.woff2':'font/woff2'
};
async function collect(directory,prefix=''){
 const assets={};
 for(const entry of await readdir(directory,{withFileTypes:true})){
   if(entry.name.startsWith('.')||(!prefix&&entry.name==='server'))continue;
   const path=join(directory,entry.name), name=prefix+'/'+entry.name;
   if(entry.isDirectory())Object.assign(assets,await collect(path,name));
   else if(contentTypes[extname(path)])assets[name]=[contentTypes[extname(path)],(await readFile(path)).toString('base64')];
 }
 return assets;
}
const assets=await collect('dist');
const server=await readFile('worker/index.js','utf8');
await mkdir('dist/server',{recursive:true});
await writeFile('dist/server/index.js',server+'\nconst assets='+JSON.stringify(assets)+';\n'+String.raw`
export default {
 async fetch(request,env){
   const reply=await api(request,env);
   if(reply)return reply;
   const url=new URL(request.url);
   if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405});
   const asset=assets[url.pathname==='/'?'/index.html':url.pathname];
   if(!Array.isArray(asset))return new Response('Not found',{status:404});
   const [type,encoded]=asset;
   const body=Uint8Array.from(atob(encoded),ch=>ch.charCodeAt(0));
   const headers=new Headers({'Content-Type':type,'X-Content-Type-Options':'nosniff','Accept-Ranges':'bytes','Cache-Control':url.searchParams.has('v')?'public, max-age=3600':'no-cache'});
   const match=request.headers.get('range')?.match(/^bytes=(\d+)-(\d*)$/);
   if(match){
     const start=Number(match[1]),end=Math.min(body.length-1,match[2]?Number(match[2]):body.length-1);
     if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+body.length}});
     headers.set('Content-Range','bytes '+start+'-'+end+'/'+body.length);
     headers.set('Content-Length',end-start+1);
     return new Response(request.method==='HEAD'?null:body.subarray(start,end+1),{status:206,headers});
   }
   headers.set('Content-Length',body.length);
   return new Response(request.method==='HEAD'?null:body,{headers});
 }
};
`);
