export const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(16).slice(2);
const ref=(id,v)=>({id,v});
export const caseResearch = '情境：月面驻留者结束轮班后，\n在私人舱位里有几分钟独处。\n\n问题：熟悉的生活声音，能否\n让这段时间更有陪伴感？\n\n课堂验证：比较语音家书与环境声，\n记录体验者的选择和理由。';
export const caseConcept = '睡前按一下，听一封来自家里的声音信。\n\n家人录一段 30 秒的日常声音。\n驻留者摸到按键即可播放。\n\n原型：织物外壳、单键播放、暖色状态灯。';
export function seed(){return {activeProject:'team',projects:{team:{name:'月球上的一封家书',team:true,files:[{id:'research',name:'研究笔记',type:'note',by:'陈知遥',x:80,y:190,versions:[{v:1,text:'关于“月球通信”的想法\n\n1. 距离与亲密：长期分离时，如何表达日常的思念与关心？\n\n2. 书信的媒介：作为跨越时空的情感载体，传递共同生活的痕迹。\n\n3. 视觉线索：月球地貌、通信设备、手写文字与地球的遥望。',by:'陈知遥'},{v:2,by:'林可',text:'研究方向：异地陪伴\n\n访谈线索：\n• 驻留者会在什么时刻想家？\n• 日常声音能唤起哪些记忆？\n\n下一步：比较语音、书信和环境声。'},{v:3,by:'陈知遥',text:caseResearch}]},{id:'poster',name:'月球家书海报',type:'poster',by:'林可',x:380,y:105,versions:[{v:1,text:'月球上的\n一封家书',by:'林可'},{v:2,text:'月球上的\n一封家书',by:'林可'},{v:3,text:'月球上的\n一封家书',by:'王适'}]},{id:'web',name:'交互网页原型',type:'web',by:'王适',x:700,y:295,versions:[{v:1,text:'写一封，从月球寄回家的信',by:'王适'}]}],threads:[{id:'visual',title:'视觉方向探索',by:'林可',refs:[ref('research',1),ref('poster',2)],messages:[{id:'m1',by:'林可',text:'基于研究笔记，探索一张带有书信感的海报。希望安静一点，留有空间。',refs:[ref('research',1)],time:'昨天 14:20'},{id:'m2',by:'Agent',text:'用月球照片和书信排版建立方向：保留暖白文字，减少装饰。海报先做两个版本，方便比较。',refs:[ref('research',1)],output:ref('poster',2),base:ref('poster',1),time:'昨天 14:22'}]},{id:'layout',title:'标题与排版调整',by:'王适',refs:[ref('poster',3)],messages:[{id:'m3',by:'王适',text:'第二版的氛围很好。标题再小一点，让月球照片更突出。',refs:[ref('poster',2)],time:'今天 10:12'},{id:'m4',by:'Agent',text:'沿用第二版视觉方向，降低标题占比，保留原有色调。修改已另存为 v3。',refs:[ref('poster',2)],output:ref('poster',3),base:ref('poster',2),time:'今天 10:13'}]},{id:'web-thread',title:'制作交互网页',by:'陈知遥',refs:[ref('research',1),ref('poster',3),ref('web',1)],messages:[{id:'m5',by:'陈知遥',text:'把家书的概念做成一个网页，视觉沿用海报第三版。',refs:[ref('research',1),ref('poster',3)],time:'今天 11:00'},{id:'m6',by:'Agent',text:'先完成首页与“开始阅读”入口，将研究、海报和网页保留在同一项目中。',refs:[ref('poster',3)],output:ref('web',1),time:'今天 11:02'}]}],uploads:[],events:[],submissions:[]},personal:{name:'把传统带进日常',team:false,files:[{id:'culture',name:'文创项目笔记',type:'note',by:'我',x:360,y:180,versions:[{v:1,text:'让传统纹样成为日常用品\n\n先研究纹样的来源和文化语境，再探索它在当代生活中的新用途。',by:'我'}]}],threads:[],uploads:[],events:[],submissions:[]}}}}
export const latest=f=>f.versions[f.versions.length-1];
export function related(p,id){return p.threads.filter(t=>t.refs.some(r=>r.id===id)||t.messages.some(m=>m.refs?.some(r=>r.id===id)||m.output?.id===id));}
export function addThread(p,title,refs,by){const t={id:uid(),title,by,refs:refs.map(r=>({...r})),messages:[]};p.threads.push(t);return t;}
export function saveVersion(p,id,text,by){const f=p.files.find(f=>f.id===id);const v={v:latest(f).v+1,text,by};f.versions.push(v);f.by=by;return v;}
export function attach(t,refs){for(const r of refs){if(!t.refs.some(x=>x.id===r.id&&x.v===r.v))t.refs.push({...r});}}

// Discussion is the default. A canvas mutation requires an explicit making/editing request.
export function classifyIntent(text,existing){
  if(/先别|先不|不要(?:生成|制作|修改|改动|新建)|不用(?:生成|制作)|只(?:讨论|聊|分析)|聊聊|讨论一下/.test(text))return{kind:'discuss'};
  const requested=/网页|网站|代码/.test(text)?'web':/视频|分镜|动画/.test(text)?'film':/海报|图像|图片|视觉稿/.test(text)?'poster':/文案|文档|笔记|策划|方案/.test(text)?'note':null;
  const making=/生成|制作|新建|写(?:一|个|份|段)|写成|写出|整理成|设计(?:一|个|张)|做(?:一|个|张|份|段|成|版)|出(?:一|个|张|份)|画(?:一|个|张)/.test(text);
  const editing=/修改|改(?:一|成|为|下|得|写|善|进)|调整|优化|润色|精简|缩小|放大|换(?:成|个|一)|删|增加|补充|重写|重新|一版|标题.*(?:小|大)/.test(text);
  const separate=/新建|独立|单独|旁边|另外(?:做|生成|制作|建)|另做|再做一张|新的一(?:张|份|个)/.test(text);
  if(existing&&(making||editing)){
    if(separate||(making&&requested&&requested!==existing.type))return{kind:'create',type:requested||existing.type};
    return{kind:'revise',id:existing.id};
  }
  if(!existing&&making)return{kind:'create',type:requested||'note'};
  return{kind:'discuss'};
}

// The last entry is the working draft. Only an explicit checkpoint adds a layer.
export function updateDraft(file, patch, by) {
  const draft = latest(file);
  const name = patch.name?.trim() || file.name;
  const text = patch.text ?? draft.text;
  if (name === file.name && text === draft.text) return draft;
  Object.assign(draft, {name, text, by, updatedAt:new Date().toISOString()});
  Object.assign(file, {name, by});
  return draft;
}

export function keepDraft(project, file, reason, by) {
  const draft = latest(file);
  const previous = file.versions.at(-2);
  if(previous && previous.text === draft.text && (previous.name || file.name) === file.name && previous.size === draft.size) return false;
  Object.assign(draft,{name:file.name,checkpoint:reason.trim()||'手动保留',keptAt:new Date().toISOString(),keptBy:by});
  const next = saveVersion(project,file.id,draft.text,by);
  if(draft.size!==undefined)next.size=draft.size;
  next.name=file.name;
  return true;
}
