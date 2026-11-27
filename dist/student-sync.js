const endpoint='/api/student/workspace';
const keys=['morrow-canvas-v2','morrow-canvas-brainstorm-v1','morrow-student-class-v1','morrow-fu-workshop-v1'];
const ownerKey='morrow-sync-account';
const pendingKey='morrow-sync-pending';
let revision=0, online=false, running=false, dirty=false, conflicted=false, timer;
const badge=document.querySelector('#student-sync-status');

function status(message){
  if(badge){badge.textContent=message;badge.hidden=false;}
}
function snapshot(){return Object.fromEntries(keys.map(key=>[key,localStorage.getItem(key)]));}
function apply(values){
  for(const key of keys){
    if(values?.[key]!=null)localStorage.setItem(key,values[key]);
    else localStorage.removeItem(key);
  }
}
function pendingRevision(){
  const value=localStorage.getItem(pendingKey);
  return value===null?null:Number(value);
}

export async function bootWorkspace(){
  if(location.hostname.endsWith(".github.io")){status("演示模式 · 保存在当前浏览器");return;}
  try{
    const response=await fetch(endpoint,{cache:'no-store',signal:AbortSignal.timeout(6000)});
    if(!response.ok||!response.headers.get('content-type')?.includes('application/json'))return;
    const data=await response.json();
    const previousOwner=localStorage.getItem(ownerKey);
    if(previousOwner&&previousOwner!==data.account){
      localStorage.setItem('morrow-workspace-cache:'+previousOwner,JSON.stringify(snapshot()));
      const previousCache=localStorage.getItem('morrow-workspace-cache:'+data.account);
      apply(previousCache?JSON.parse(previousCache):null);
      localStorage.removeItem(pendingKey);
    }
    localStorage.setItem(ownerKey,data.account);
    revision=data.revision;
    online=true;
    const pending=pendingRevision();
    if(pending!==null&&pending!==revision){
      conflicted=true;
      status('本机有未同步修改 · 云端已有新版');
      if(badge){badge.title='先导出本机修改，再点击切换至云端版本';badge.onclick=useCloudVersion;}
    }else if(pending===null&&data.values)apply(data.values);
    if(!conflicted){
      status('已连接云端');
      if(pending!==null||!data.values)queueWorkspaceSync();
    }
  }catch{status('当前使用本机缓存');}
}
async function useCloudVersion(){
  if(!conflicted)return;
  if(!window.confirm('切换到云端版本？本机未同步修改会保留为本机备份。'))return;
  localStorage.setItem('morrow-unsynced-backup',JSON.stringify(snapshot()));
  localStorage.removeItem(pendingKey);
  location.reload();
}
export const hasCloud=()=>online;

export function queueWorkspaceSync(){
  if(!online||conflicted)return;
  dirty=true;
  localStorage.setItem(pendingKey,String(revision));
  status('正在保存');
  clearTimeout(timer);
  timer=setTimeout(flush,320);
}
async function flush(){
  if(running||!dirty||conflicted)return;
  running=true;
  dirty=false;
  try{
    const response=await fetch(endpoint,{method:'PUT',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({revision,values:snapshot()}),signal:AbortSignal.timeout(12000)});
    if(response.status===409){
      conflicted=true;
      status('本机有未同步修改 · 云端已有新版');
      if(badge){badge.title='点击切换至云端版本';badge.onclick=useCloudVersion;}
      return;
    }
    if(!response.ok)throw Error(String(response.status));
    const result=await response.json();
    revision=result.revision;
    if(dirty)localStorage.setItem(pendingKey,String(revision));
    else{localStorage.removeItem(pendingKey);status('已保存到云端');}
  }catch(error){
    dirty=true;
    status(error.message==='413'?'云端空间已满 · 已保留本机修改':'暂未同步 · 已保留本机修改');
    return;
  }finally{running=false;}
  if(dirty)flush();
}
window.addEventListener('online',flush);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flush();});
