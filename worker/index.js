const maxWorkspace = 1_500_000;
const maxFile = 24 * 1024 * 1024;
const dataKeys = [
  'morrow-canvas-v2',
  'morrow-canvas-brainstorm-v1',
  'morrow-student-class-v1',
  'morrow-fu-workshop-v1'
];
const json = (value, status=200) => Response.json(value,{status,headers:{'Cache-Control':'no-store'}});
const fail = (message,status) => json({error:message},status);

async function readBody(request,limit){
  if(Number(request.headers.get('content-length'))>limit)throw new RangeError('Payload too large');
  const reader=request.body?.getReader();
  if(!reader)return new Uint8Array();
  const parts=[];
  let bytes=0;
  try{
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      bytes+=value.byteLength;
      if(bytes>limit){await reader.cancel();throw new RangeError('Payload too large');}
      parts.push(value);
    }
  }finally{reader.releaseLock();}
  const data=new Uint8Array(bytes);
  let offset=0;
  for(const part of parts){data.set(part,offset);offset+=part.byteLength;}
  return data;
}

function validateWorkspace(values){
  if(!values||typeof values!=='object'||Array.isArray(values)||Object.keys(values).some(key=>!dataKeys.includes(key)))return false;
  for(const [key,value] of Object.entries(values)){
    if(value===null)continue;
    if(typeof value!=='string')return false;
    if(key==='morrow-student-class-v1'){
      if(value!=='joined')return false;
    }else{
      const decoded=JSON.parse(value);
      if(!decoded||typeof decoded!=='object'||Array.isArray(decoded))return false;
      if(key==='morrow-canvas-v2'&&(!decoded.projects?.team||!decoded.projects?.personal||
        Object.values(decoded.projects).some(p=>!Array.isArray(p?.files)||!Array.isArray(p?.submissions))))return false;
    }
  }
  return true;
}

function preserveSubmissions(values,previous,now){
  const key='morrow-canvas-v2';
  if(!values[key]){
    if(previous?.[key])values[key]=previous[key];
    return;
  }
  const next=JSON.parse(values[key]);
  const before=previous?.[key]?JSON.parse(previous[key]):null;
  for(const [id,project] of Object.entries(next.projects)){
    const stored=before?.projects[id]?.submissions||[];
    const previousIds=new Set(stored.map(record=>record.id));
    const nextRecords=project.submissions.filter(record=>record&&Array.isArray(record.files));
    project.submissions=[...stored];
    nextRecords.forEach((record,index)=>{
      const id=record.id??'legacy-'+index;
      if(previousIds.has(id))return;
      previousIds.add(id);
      project.submissions.push({...record,id,receivedAt:now});
    });
  }
  for(const [id,project] of Object.entries(before?.projects||{})){
    if(project.submissions.length&&!Object.hasOwn(next.projects,id))next.projects[id]=project;
  }
  values[key]=JSON.stringify(next);
}

async function workspace(request,env,owner){
  if(!env.DB)return fail('Workspace storage unavailable',503);
  if(!['GET','PUT'].includes(request.method))return fail('Method not allowed',405);
  const row=await env.DB.prepare('SELECT revision, payload, updated_at FROM student_workspaces WHERE owner_id=?').bind(owner).first();
  if(request.method==='GET'){
    const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(owner));
    const account=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
    return json({account,revision:row?.revision??0,values:row?JSON.parse(row.payload):null,updatedAt:row?.updated_at??null});
  }
  let body;
  try{body=JSON.parse(new TextDecoder().decode(await readBody(request,maxWorkspace)));}
  catch(error){return fail(error instanceof RangeError?'Workspace exceeds storage limit':'Invalid JSON',error instanceof RangeError?413:400);}
  try{
    if(!Number.isSafeInteger(body?.revision)||body.revision<0||!validateWorkspace(body.values))return fail('Invalid workspace data',400);
  }catch{return fail('Invalid workspace data',400);}
  if(body.revision!==(row?.revision??0))return fail('Workspace changed in another session',409);
  const now=new Date().toISOString(), revision=body.revision+1;
  preserveSubmissions(body.values,row?JSON.parse(row.payload):null,now);
  const payload=JSON.stringify(body.values);
  if(new TextEncoder().encode(payload).byteLength>maxWorkspace)return fail('Workspace exceeds storage limit',413);
  const operation=row
    ?env.DB.prepare('UPDATE student_workspaces SET payload=?, revision=?, updated_at=? WHERE owner_id=? AND revision=?').bind(payload,revision,now,owner,body.revision)
    :env.DB.prepare('INSERT INTO student_workspaces (owner_id,revision,payload,updated_at) VALUES (?,?,?,?) ON CONFLICT(owner_id) DO NOTHING').bind(owner,revision,payload,now);
  const result=await operation.run();
  if(!result.meta.changes)return fail('Workspace changed in another session',409);
  return json({revision,updatedAt:now});
}

async function attachment(request,env,owner,id){
  if(!env.BUCKET)return fail('File storage unavailable',503);
  const key=encodeURIComponent(owner)+'/'+id;
  if(request.method==='PUT'){
    const bytes=await readBody(request,maxFile);
    await env.BUCKET.put(key,bytes,{httpMetadata:{contentType:'application/octet-stream'}});
    return json({id},201);
  }
  if(request.method==='GET'){
    const entry=await env.BUCKET.get(key);
    if(!entry)return fail('File not found',404);
    return new Response(entry.body,{headers:{
      'Content-Type':'application/octet-stream','Content-Disposition':'attachment',
      'X-Content-Type-Options':'nosniff','Cache-Control':'private, no-store'
    }});
  }
  return fail('Method not allowed',405);
}

export async function api(request,env){
  const url=new URL(request.url);
  if(!url.pathname.startsWith('/api/student/'))return null;
  const owner=request.headers.get('oai-authenticated-user-id');
  if(!owner)return fail('Sign-in required',401);
  const origin=request.headers.get('origin');
  if(request.method!=='GET'&&((origin&&origin!==url.origin)||request.headers.get('sec-fetch-site')==='cross-site'))return fail('Invalid request origin',403);
  try{
    if(url.pathname==='/api/student/workspace')return await workspace(request,env,owner);
    const match=url.pathname.match(/^\/api\/student\/files\/([\w-]{1,100})$/);
    if(match)return await attachment(request,env,owner,match[1]);
    return fail('Not found',404);
  }catch(error){
    if(error instanceof RangeError)return fail('File exceeds upload limit',413);
    console.error('Student storage request failed',error);
    return fail('Storage unavailable',503);
  }
}
