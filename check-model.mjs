import assert from 'node:assert/strict';
import {seed,related,saveVersion,latest,addThread,attach} from './dist/model.js';
const p=seed().projects.team;
assert.equal(related(p,'poster').length,3,'poster links research, revision, and web discussions');
const historical=p.threads[1].messages[1].output.v;
saveVersion(p,'poster','新标题','陈知遥');
assert.equal(latest(p.files[1]).v,4);
assert.equal(p.threads[1].messages[1].output.v,historical,'new edit preserves historical output');
const t=addThread(p,'新方向',[{id:'poster',v:2}],'林可');
attach(t,[{id:'research',v:1},{id:'poster',v:2}]);
assert.equal(t.refs.length,2,'multi-file discussion deduplicates references');
assert.equal(related(p,'research').some(x=>x.id===t.id),true);
assert.equal(t.refs[0].v,2,'historical reference does not silently advance');
console.log('Passed: cross-file discussions, immutable history, multi-file references, explicit versions');
const {classifyIntent}=await import('./dist/model.js');
const note={id:'n',type:'note'},poster={id:'p',type:'poster'};
for(const [text,existing,kind] of [
 ['你觉得这个方向怎么样？',note,'discuss'],
 ['这个海报应该注意什么？',poster,'discuss'],
 ['先别生成海报，我们聊聊思路',poster,'discuss'],
 ['你好',null,'discuss'],
 ['修改一下这段文案',note,'revise'],
 ['再做一版更简洁的',note,'revise'],
 ['标题缩小一点',poster,'revise'],
 ['把海报标题改成“地月之间”',poster,'revise'],
 ['根据文案做一张海报',note,'create'],
 ['另外做一张海报',poster,'create'],
 ['新建一份文案',null,'create'],
 ['把这份文案整理成一份方案',note,'revise'],
]) assert.equal(classifyIntent(text,existing).kind,kind,text);
const before=p.files.length,versions=p.files[0].versions.length;
if(classifyIntent('这个方向有什么问题？',p.files[0]).kind==='revise')saveVersion(p,p.files[0].id,'unexpected','林可');
assert.equal(p.files.length,before,'discussion adds no canvas objects');assert.equal(p.files[0].versions.length,versions,'discussion creates no phantom versions');
console.log('Passed: discussion stays in chat; edits stack; distinct deliverables create objects');
