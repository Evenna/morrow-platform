import {hasCloud} from './student-sync.js?v=1';
const dbName='morrow-student-files';
function openFiles(){
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open(dbName,1);
    request.onupgradeneeded=()=>request.result.createObjectStore('files');
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  });
}
async function useFile(mode,action){
  const db=await openFiles();
  try{
    return await new Promise((resolve,reject)=>{
      const transaction=db.transaction('files',mode);
      const request=action(transaction.objectStore('files'));
      transaction.oncomplete=()=>resolve(request.result);
      transaction.onerror=transaction.onabort=()=>reject(transaction.error);
    });
  }finally{db.close();}
}
export async function storeFile(id,blob){
  if(hasCloud()){
    const response=await fetch('/api/student/files/'+encodeURIComponent(id),{method:'PUT',body:blob});
    if(!response.ok)throw Error('云端上传失败');
  }
  await useFile('readwrite',files=>files.put(blob,id));
}
export async function readFile(id){
  if(hasCloud()){
    try{
      const response=await fetch('/api/student/files/'+encodeURIComponent(id));
      if(response.ok)return response.blob();
    }catch{}
  }
  return useFile('readonly',files=>files.get(id));
}
