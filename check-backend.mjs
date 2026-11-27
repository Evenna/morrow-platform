import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {api} from './worker/index.js';

const sql=new DatabaseSync(':memory:');
sql.exec(readFileSync('drizzle/0000_workspace.sql','utf8'));
const files=new Map();
const env={
 DB:{prepare(statement){return {bind(...args){return {
   async first(){return sql.prepare(statement).get(...args);},
   async run(){return {meta:sql.prepare(statement).run(...args)};}
 };}};}},
 BUCKET:{
   async put(key,bytes){files.set(key,bytes);},
   async get(key){return files.has(key)?{body:files.get(key)}:null;}
 }
};
const make=(path,method='GET',user='alice',body,headers={})=>new Request('https://morrow.test/api/student/'+path,{
 method,body,headers:{...(user?{'oai-authenticated-user-id':user}:{}),...headers}
});
const put=(revision,state,user)=>api(make('workspace','PUT',user,JSON.stringify({revision,values:{'morrow-canvas-v2':JSON.stringify(state)}})),env);
const read=user=>api(make('workspace','GET',user),env).then(r=>r.json());
const state={projects:{team:{files:[],submissions:[{id:'submission-one',files:[{id:'draft',version:{v:1,text:'已提交原稿'}}]}]},personal:{files:[],submissions:[]}}};
assert.equal((await api(make('workspace','GET',null),env)).status,401);
assert.equal((await api(make('workspace','PUT','alice','{}',{origin:'https://other.test'}),env)).status,403);
assert.equal((await put(0,state,'alice')).status,200);
assert.equal((await read('alice')).revision,1);
assert.equal((await read('bob')).revision,0);
assert.equal((await put(0,state,'alice')).status,409);
state.projects.team.submissions[0].files[0].version.text='被修改的文字';
assert.equal((await put(1,state,'alice')).status,200);
const saved=JSON.parse((await read('alice')).values['morrow-canvas-v2']);
assert.equal(saved.projects.team.submissions[0].files[0].version.text,'已提交原稿');
assert.ok(saved.projects.team.submissions[0].receivedAt);
const competing=await Promise.all([put(2,state,'alice'),put(2,state,'alice')]);
assert.deepEqual(competing.map(r=>r.status).sort(),[200,409]);
assert.equal((await api(make('files/sample','PUT','alice','原始附件'),env)).status,201);
assert.equal(await (await api(make('files/sample','GET','alice'),env)).text(),'原始附件');
assert.equal((await api(make('files/sample','GET','bob'),env)).status,404);
const worker=(await import('./dist/server/index.js')).default;
assert.equal((await worker.fetch(new Request('https://morrow.test/'),env)).status,200);
assert.equal((await worker.fetch(new Request('https://morrow.test/assets/moon-letter-sample.m4a',{headers:{range:'bytes=0-99'}}),env)).status,206);
console.log('Passed: account isolation, concurrent revision protection, immutable submissions, attachment storage, frontend and media range');
