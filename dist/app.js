import {bootWorkspace,queueWorkspaceSync} from './student-sync.js?v=1';
import {storeFile,readFile} from './student-files.js?v=2';
import {installStudentPages} from './student-pages.js?v=student-2';
import{uid,seed,caseResearch,caseConcept,latest,related,addThread,saveVersion,updateDraft,keepDraft,attach,classifyIntent}from'./model.js?v=canvas-5';
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
await bootWorkspace();
let state;try{state=JSON.parse(localStorage.getItem('morrow-canvas-v2'))||seed()}catch{state=seed()}for(const projectData of Object.values(state.projects)){for(const f of projectData.files){for(const v of f.versions)v.name??=f.name;if(f.name==='项目想法整理'&&f.versions.length===1&&f.versions[0].text.startsWith('本次想法：'))f.hiddenFromCanvas=true}}let project=state.activeProject||'team',selected=[],refs=[],threadId=null,panel=null,filter=null,identity='林可',zoom=1,busy=false,showLinks=true;
const p=()=>state.projects[project],file=id=>p().files.find(f=>f.id===id),currentThread=()=>p().threads.find(t=>t.id===threadId),by=()=>p().team?identity:'我';
const paths={home:'M3 10 10 4l7 6v8H6v-8M8 18v-5h4v5',folder:'M2 6h6l2 2h8v10H2z',plus:'M10 3v14M3 10h14',chat:'M3 3h14v11H8l-5 4z',share:'M10 13V2M6 6l4-4 4 4M4 10v8h12v-8',help:'M7 7a3 3 0 0 1 6 0c0 2-3 2-3 4M10 15h.01',cursor:'m4 2 12 9-6 1-3 5z',note:'M4 2h9l4 4v12H4zM12 2v5h5M7 10h6M7 13h5',image:'M2 3h16v14H2zM2 14l5-5 4 4 3-2 4 4M13 6h.01',link:'m8 6 3-3a4 4 0 0 1 6 6l-3 3M6 8l-3 3a4 4 0 0 0 6 6l3-3M7 13l6-6',arrow:'M3 10h13M11 5l5 5-5 5',close:'m5 5 10 10M15 5 5 15',back:'m12 4-6 6 6 6',more:'M4 10h.01M10 10h.01M16 10h.01',layers:'m2 6 8-4 8 4-8 4zM2 10l8 4 8-4M2 14l8 4 8-4'};
function icon(name){return `<svg class="icon" viewBox="0 0 20 20" aria-hidden="true"><path d="${paths[name]||paths.note}"/></svg>`}function icons(){document.querySelectorAll('[data-icon]').forEach(n=>{n.innerHTML=icon(n.dataset.icon);n.removeAttribute('data-icon')})}icons();function persist(){state.activeProject=project;try{localStorage.setItem('morrow-canvas-v2',JSON.stringify(state));queueWorkspaceSync()}catch{toast('本机存储空间不足，请导出项目')}}function event(text){p().events.unshift({text,by:by(),time:time()});persist()}function time(){return new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'})}function toast(text){$('#toast').textContent=text;$('#toast').style.display='block';clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('#toast').style.display='none',3500)}function dialog(html){$('#dialog').classList.remove('reference-detail');$('#dialog-body').innerHTML=html;$('#dialog').showModal()}function close(){ $('#dialog').close() }function chip(r,remove=false){const f=file(r.id);return `<span class="context-chip">${esc(f?.name||'作品')} v${r.v}${remove?`<button data-remove-ref="${esc(r.id)}" aria-label="移除引用">×</button>`:''}</span>`}
function artwork(f,v){
if(f.type==='poster')return `<div class="poster-art"><img src="assets/earthrise.jpg" alt="NASA 月球地貌与地球"><div class="poster-text"><span class="poster-eyebrow">影像 · 书信 · 归属</span><h2 style="font-size:${v.size|| (v.v>2?'32':'36')}px">${esc(v.text).replaceAll('\n','<br>')}</h2><em>A Letter<br>from the Moon</em><span class="poster-bottom">A SHARED MOMENT, ACROSS THE DISTANCE.</span></div></div>`;
if(f.type==='web')return `<div class="website-art"><div class="website-nav"><b>月球上的一封家书</b><span>项目　 创作　 关于</span></div><div class="website-hero"><img src="assets/earthrise.jpg" alt="月球地貌"><b>${esc(v.text.slice(0,35))}</b><span>开始阅读</span></div></div>`;
if(f.type==='film')return `<div class="film-art"><small>FILM / STORYBOARD</small><h3>${esc(f.name)}</h3><p>${esc(v.text.slice(0,60))}</p><div class="film-frames"><span>01 / 距离</span><span>02 / 家书</span><span>03 / 相连</span></div></div>`;
const lines=v.text.split('\n').filter(Boolean);return `<div class="note-paper"><div class="paper-type">${esc(f.name)}</div><h3>${esc(lines[0]||'一个新的想法')}</h3><p>${esc(lines.slice(1).join('\n').slice(0,175)).replaceAll('\n','<br>')}</p><div class="lines"><p>资料与想法，慢慢生长。</p></div></div>`;
}
function renderObjects(){
$('#objects').innerHTML=p().files.filter(f=>!f.hiddenFromCanvas).map(f=>{
 const v=latest(f),older=f.versions.slice(0,-1).slice(-2),count=f.versions.length;
 const sheets=older.map((old,i)=>{const depth=older.length-i;return `<div class="stack-sheet" style="--depth:${depth};z-index:${i+1}" role="button" tabindex="0" data-stack-file="${esc(f.id)}" data-stack-version="${old.v}" aria-label="查看 ${esc(f.name)} v${old.v}"><div class="stack-sheet-label">v${old.v}<span>${esc(old.by)}</span></div><div class="old-art">${artwork(f,old)}</div></div>`}).join('');
 return `<article role="button" tabindex="0" class="canvas-object ${count>1?'has-stack':''} ${selected.includes(f.id)?'selected':''}" data-object="${esc(f.id)}" aria-label="选择 ${esc(f.name)}${count>1?'，悬停查看历史版本':''}" style="left:${f.x}px;top:${f.y}px"><div class="version-stack">${sheets}<div class="stack-current">${artwork(f,v)}${count>1?'<span class="current-label">v'+v.v+' · 最新</span>':''}</div></div><div class="object-caption"><span>${esc(f.by)} · ${esc(f.name)}</span>${count>1?`<button class="stack-count" data-stack-all="${esc(f.id)}" aria-label="查看全部 ${count} 个版本">${count} 个版本 ${icon('layers')}</button>`:`<span>v${v.v}</span>`}</div></article>`;
}).join('');$('#project-name').textContent=p().name;$('#space-tag').textContent=p().team?'团队空间':'个人空间';$('.members').style.display=p().team?'':'none';$('#connections').style.display=showLinks&&project==='team'?'':'none';$('#zoom-label').textContent=Math.round(zoom*100)+'%';updateToolbar();updateLinks();}
function updateToolbar(){const toolbar=$('#selection-toolbar');if(selected.length!==1){toolbar.hidden=true;return}const f=file(selected[0]);if(!f){toolbar.hidden=true;return}toolbar.hidden=false;toolbar.innerHTML=`<button data-action="edit">编辑</button><button data-action="ai-edit">让 AI 修改</button><span class="divider"></span><button data-action="related">相关讨论 · ${related(p(),f.id).length}</button><button data-action="versions">···</button>`;requestAnimationFrame(()=>{const object=document.querySelector(`[data-object="${f.id}"]`),canvas=$('.canvas-space');if(!object)return;const o=object.getBoundingClientRect(),c=canvas.getBoundingClientRect();toolbar.style.left=Math.max(12,Math.min(o.left-c.left,c.width-toolbar.offsetWidth-12))+'px';toolbar.style.top=Math.max(50,o.top-c.top-43)+'px'})}
function renderComposer(){const t=currentThread();$('#compose-context').innerHTML=refs.map(r=>chip(r,true)).join('')+(t?`<button class="context-thread" data-action="thread-options">继续：${esc(t.title)} ▾</button>`:'');$('#thread-hint').innerHTML=t?`<button data-action="thread-options" style="padding:0;font-size:9px;color:inherit">继续：${esc(t.title)} ▾</button>`:'新讨论 · 可选择多个作品引用';$('#prompt').placeholder=refs.length?'围绕选中的作品，告诉我想修改什么…':'从一个想法开始，或选中作品继续创作…';$('.send').disabled=busy;$('.send').innerHTML=busy?'<span>···</span>':icon('arrow')}
function setSelection(ids){selected=ids;refs=ids.map(id=>({id,v:latest(file(id)).v}));renderObjects();renderComposer()}
function openPanel(kind,filterId=null){panel=kind;filter=filterId;$('#conversation').hidden=false;$('#app').classList.add('panel-open');renderPanel();setTimeout(updateToolbar,30)}function closePanel(){panel=null;$('#conversation').hidden=true;$('#app').classList.remove('panel-open');updateToolbar()}
function renderPanel(){if(!panel)return;let head='',body='';if(panel==='library'){
 head=`<div class="panel-title-row"><span>项目资料</span><button data-action="close-panel" aria-label="收起资料">${icon('close')}</button></div><input id="library-query" type="search" aria-label="搜索项目资料" placeholder="搜索资料或作者"><button class="panel-new" data-action="upload">＋ 上传资料</button>`;
 body=p().files.map(f=>`<div class="library-row" data-library-row><button data-locate="${esc(f.id)}">${esc(f.name)}</button><small>${esc(f.by)} · v${latest(f).v}</small></div>`).join('')+p().uploads.map(u=>`<div class="library-row" data-library-row><button data-upload-id="${esc(u.id)}">${esc(u.name)}</button><small>${esc(u.by)}</small></div>`).join('')||'<div class="empty">上传第一份资料</div>';
}else if(panel==='team'){
 head=`<div class="panel-title-row"><span>团队与动态</span><button data-action="close-panel" aria-label="收起团队">${icon('close')}</button></div><button class="panel-new" data-action="share">成员与访问</button>`;
 body=p().team?`<div class="library-row">林可 · 王适 · 陈知遥 <small>演示成员</small></div>`:'<p class="empty">这是个人项目。</p>';
 body+=p().events.map(a=>`<div class="message"><strong>${esc(a.by)}</strong> <time>${esc(a.time)}</time><p>${esc(a.text)}</p></div>`).join('')||'<div class="empty">上传、讨论与提交会记录在这里。</div>';
}else if(panel==='list'){const list=filter?related(p(),filter):p().threads;head=`<div class="panel-title-row"><span>${filter?esc(file(filter)?.name)+' 的讨论':'项目协作'}</span><button data-action="close-panel" aria-label="收起对话">${icon('close')}</button></div><div class="panel-subtitle">${filter?'同一段讨论可以引用多个作品。':'围绕正在做的事情，持续讨论。'}</div>${filter?'<button data-action="all-threads" class="context-thread">← 全部讨论</button>':''}<button class="panel-new" data-action="new-thread">${icon('plus')}发起新讨论</button>`;body=list.map(t=>`<button class="thread-row" data-thread="${esc(t.id)}"><strong>${esc(t.title)}</strong><p>${esc(t.messages.at(-1)?.text.slice(0,72)||'还没有消息，从一个想法开始。')}</p><div class="thread-meta"><span class="avatar">${esc(t.by.slice(0,1))}</span>${esc(t.by)}发起<span class="thread-count">${t.messages.length} 条消息</span></div><span class="filter-chip">${t.refs.length} 个关联版本</span></button>`).join('')||'<div class="empty">这里还没有相关讨论。<br>可以选中作品，开始第一段协作。</div>'}else{const t=currentThread();if(!t){panel='list';renderPanel();return}const stale=t.refs.filter(r=>file(r.id)&&r.v<latest(file(r.id)).v);head=`<div class="panel-title-row"><div><button data-action="back-list" aria-label="返回讨论列表">${icon('back')}</button><span>${esc(t.title)}</span></div><button data-action="close-panel" aria-label="收起对话">${icon('close')}</button></div><div class="panel-subtitle">${esc(t.by)}发起 · ${t.messages.length} 条消息 · 共享讨论</div><div class="message-refs" style="margin-top:10px">${t.refs.slice(0,4).map(r=>`<button class="ref" data-preview="${esc(r.id)}" data-version="${r.v}">${esc(file(r.id)?.name)} v${r.v}</button>`).join('')}</div>`;body='<div class="history-date">讨论与作品关联，保留每次输入和产出</div>'+t.messages.map(m=>`<div class="message" id="message-${esc(m.id)}"><div class="message-head">${m.by==='Agent'?'<span class="agent-mark">✳</span>':`<span class="avatar">${esc(m.by[0])}</span>`}<span>${esc(m.by)}</span><time>${esc(m.time)}</time></div><div class="message-text">${esc(m.text)}</div><div class="message-refs">${(m.refs||[]).map(r=>`<button class="ref" data-preview="${esc(r.id)}" data-version="${r.v}">${esc(file(r.id)?.name)} v${r.v}</button>`).join('')}</div>${m.output?`<button class="output-card" data-preview="${esc(m.output.id)}" data-version="${m.output.v}"><strong>↗ ${esc(file(m.output.id)?.name)} · v${m.output.v}</strong><small>${esc(t.by)}发起 · ${m.base?'基于 v'+m.base.v+' → 新版本':'新建项目成果'}</small></button><div class="output-actions"><button data-locate="${esc(m.output.id)}">定位画布</button><button data-compare="${esc(m.output.id)}">比较版本</button></div>`:''}</div>`).join('');if(!t.messages.length)body+='<div class="empty">底部输入需求，<br>这段讨论会保留你的引用与成果。</div>';if(stale.length)body+=`<div class="warning-note">此讨论曾引用旧版本。继续前可保留原版，或切换为最新版本。<br><button data-action="latest-refs" style="font-size:10px;padding:4px 0">改用最新版本 ↗</button></div>`;if(busy&&t.id===threadId)body+='<div class="message-text"><span class="pending-dot"></span>Agent 正在整理演示结果…</div>'}$('#panel-head').innerHTML=head;$('#panel-body').innerHTML=body;renderComposer()}
function enterThread(id){if(busy&&id!==threadId){toast('当前演示任务完成后再切换讨论');return}threadId=id;const t=currentThread();refs=t.refs.filter(r=>file(r.id)).map(r=>({...r}));openPanel('thread',filter);setTimeout(()=>{const body=$('#panel-body');if(filter){const m=t.messages.find(m=>m.output?.id===filter||m.refs?.some(r=>r.id===filter));if(m)document.getElementById('message-'+m.id)?.scrollIntoView({block:'start'})}else body.scrollTop=body.scrollHeight},30)}
function newThread(){dialog(`<h2>开始一段新讨论</h2><p>保留选中的引用，让不同方向各自发展。</p><label for="thread-name">讨论名称</label><input id="thread-name" placeholder="例如：探索海报的新方向"><div style="display:flex;gap:6px;flex-wrap:wrap">${refs.map(r=>chip(r)).join('')||'<p>当前未指定文件，可从项目想法开始。</p>'}</div><div class="actions"><button data-action="close-dialog">取消</button><button class="primary" id="create-thread">开始讨论</button></div>`);$('#create-thread').onclick=()=>{const title=$('#thread-name').value.trim()||'新的项目讨论';const t=addThread(p(),title,refs,by());threadId=t.id;event('发起讨论「'+title+'」');close();enterThread(t.id);$('#prompt').focus()}}
function versionDiscussion(f,v){return p().threads.filter(t=>t.messages.some(m=>m.output?.id===f.id&&m.output?.v===v.v));}
async function addAttachment(target,blob,uploader,artifactId){
 const id=uid();
 const text=blob.type.startsWith('text/')||/\.(md|json|csv)$/i.test(blob.name)?(await blob.text()).slice(0,20000):'';
 await storeFile(id,blob);
 const attachment={id,name:blob.name,by:uploader,text,size:blob.size,stored:true,time:new Date().toLocaleString('zh-CN')};
 target.uploads.push(attachment);
 const artifact=target.files.find(f=>f.id===artifactId);
 if(artifact)(artifact.attachments||=[]).push({id,name:blob.name});
 else if(text)target.files.push({id,name:blob.name,type:'note',by:uploader,x:150,y:100,versions:[{v:1,text,by:uploader}]});
 target.events.unshift({text:'上传了「'+blob.name+'」',by:uploader,time:time()});
 persist();
}
async function downloadAttachment(u){
 try{
   const blob=await readFile(u.id);
   if(!blob){toast('本机找不到该文件');return;}
   const url=URL.createObjectURL(blob);
   const a=document.createElement('a');a.href=url;a.download=u.name;a.click();
   setTimeout(()=>URL.revokeObjectURL(url),3000);
 }catch{toast('无法读取本机文件');}
}
function versionExtras(f,v){
 const comments=f.comments?.filter(c=>c.v===v.v)||[];
 return `<section class="version-linked"><strong>版本讨论</strong>${comments.map(c=>`<p><b>${esc(c.by)}</b> · ${esc(c.time)}<br>${esc(c.text)}</p>`).join('')||'<p>还没有留言。</p>'}<form id="version-comment"><label>添加留言<textarea required maxlength="1000" rows="2"></textarea></label><button>发布留言</button></form></section>`;
}
function preview(id,v){
 const f=file(id);
 if(!f)return;
 const version=f.versions.find(x=>x.v===Number(v))||latest(f);
 const threads=versionDiscussion(f,version);
 const typeLabel={note:'研究与文案',poster:'海报设计',web:'网页原型',film:'视频与分镜',model:'三维与模型'}[f.type]||'作品';
 const navigation=p().files.filter(item=>!item.hiddenFromCanvas&&!item.id.startsWith('workshop-idea-'));
 const content=f.type==='note'
   ?`<pre class="draft-read">${esc(version.text)}</pre>`
   :f.type==='web'&&f.id==='web'
     ?'<iframe class="reference-web" src="moon-letter.html" title="声音家书网页预览"></iframe>'
     :artwork(f,version);
 dialog(`<header class="reference-detail-top"><button data-action="close-dialog">‹ 返回画布</button><span>${esc(p().name)}　/　${typeLabel}</span></header>
 <div class="reference-detail-grid">
 <nav aria-label="项目作品"><small>项目作品</small>${navigation.map(item=>`<button class="${item===f?'current':''}" data-detail-file="${esc(item.id)}">${esc(item.name)}</button>`).join('')}</nav>
 <main><h2>${esc(version.name||f.name)}</h2><p class="reference-meta">v${version.v} · ${esc(version.by)} · ${version===latest(f)?'当前稿':'历史稿'}${version.updatedAt?' · '+esc(new Date(version.updatedAt).toLocaleString('zh-CN')):''}</p>
 <div class="version-preview-art">${content}</div>
 ${version.checkpoint?`<p>保留说明 · ${esc(version.checkpoint)}</p>`:''}${version.change?`<p>本次修改 · ${esc(version.change)}</p>`:''}
 <div class="actions"><button id="edit-from-history">${version===latest(f)?'编辑当前稿':'基于此版编辑'}</button><button data-preview-ref="${esc(id)}" data-version="${version.v}">引用这版与 AI 讨论</button>${p().team?'<button id="adopt-version">标为团队采用稿</button>':''}</div>
 <div class="reference-version-row">${[...f.versions].reverse().map(item=>`<button data-detail-version="${item.v}" class="${item===version?'current':''}">v${item.v} · ${esc(item.by)}</button>`).join('')}</div></main>
 <aside><div class="reference-aside-head">留言与讨论</div>${versionExtras(f,version)}${f.adopted?.v===version.v?`<details><summary>团队采用稿 · 快照</summary><pre class="draft-read">${esc(f.adopted.text)}</pre></details>`:''}
 <section class="version-linked"><strong>关联讨论</strong>${threads.map(t=>`<button data-version-thread="${esc(t.id)}" data-version-file="${esc(id)}" data-version-number="${version.v}">${icon('chat')} ${esc(t.title)} ↗</button>`).join('')||'<p>暂无关联讨论。</p>'}</section></aside></div>`);
 $('#dialog').classList.add('reference-detail');
 $$('[data-detail-file]').forEach(button=>button.onclick=()=>{close();preview(button.dataset.detailFile);});
 $$('[data-detail-version]').forEach(button=>button.onclick=()=>{close();preview(id,button.dataset.detailVersion);});
 const adopt=$('#adopt-version');
 if(adopt)adopt.onclick=()=>{f.adopted=structuredClone(version);event('采用了「'+f.name+'」v'+version.v);close();preview(id,version.v);};
 $('#version-comment').onsubmit=e=>{
   e.preventDefault();
   const text=e.currentTarget.querySelector('textarea').value.trim();
   if(!text)return;
   (f.comments||=[]).push({v:version.v,by:by(),time:new Date().toLocaleString('zh-CN'),text});
   event('在「'+f.name+'」v'+version.v+' 留言');
   close();preview(id,version.v);
 };
 const branch=$('#edit-from-history');if(branch)branch.onclick=()=>{close();edit(f,version===latest(f)?null:version);}}
function versions(id=selected[0]){
 const f=file(id);
 if(!f)return;
 dialog(`<h2>${esc(f.name)} · 版本历史</h2><p>当前稿自动保存，保留的历史稿可以打开查看。</p><div class="actions"><button id="history-keep">保留当前稿</button></div>${[...f.versions].reverse().map(v=>`<div class="version-block"><strong>${v===latest(f)?'当前稿':'v'+v.v} · ${esc(v.by)}</strong><p>${esc(v.checkpoint||v.change||v.text.slice(0,100))}</p><button data-preview="${esc(id)}" data-version="${v.v}">查看原稿 ↗</button>${v!==latest(f)&&project==='team'?`<button data-canvas-version="${v.v}">拉到画布</button>`: ''}</div>`).join('')}`);
 $('#history-keep').onclick=()=>{close();checkpoint(f,()=>versions(id));};
 document.querySelectorAll('[data-canvas-version]').forEach(button=>{
   button.onclick=()=>{
     close();
     document.dispatchEvent(new CustomEvent('morrow:open-history',{detail:{id,version:Number(button.dataset.canvasVersion)}}));
   };
 });
}
function checkpoint(f,done=()=>{}){
 dialog(`<h2>保留当前稿</h2><p>${esc(f.name)}</p><input id="checkpoint-reason" maxlength="120" placeholder="保留说明（可选）"><div class="actions"><button data-action="close-dialog">取消</button><button class="primary" id="checkpoint-save">保留版本</button></div>`);
 $('#checkpoint-save').onclick=()=>{
  const kept=keepDraft(p(),f,$('#checkpoint-reason').value,by());
  persist();close();setSelection([f.id]);toast(kept?'已保留历史版本':'内容与最近保留稿相同');done();
 };
}
function edit(f=file(selected[0]),base=null){
 if(!f){toast('先选中一个作品');return;}
 if(busy){toast('请先处理 AI 修改预览');return;}
 const draft=latest(f);
 dialog(`<h2>${base?'基于历史稿编辑':'展开编辑'}</h2><p>${base?'应用前可以保留当前稿。':'当前稿 · 自动保存'}</p>
 <label>标题<input id="draft-name" value="${esc(base?.name||f.name)}"></label>
 <label>正文<textarea id="file-editor" class="edit-area" rows="13">${esc(base?.text??draft.text)}</textarea></label>
 <div class="actions">${base?'<button id="keep-before-restore">保留当前稿并应用</button><button class="primary" id="apply-history">应用到当前稿</button>':'<button id="edit-history">版本历史</button><button id="edit-keep">保留当前稿</button><button class="primary" data-action="close-dialog">完成</button>'}</div>`);
 const fields=()=>({name:$('#draft-name').value,text:$('#file-editor').value});
 const apply=keep=>{
  if(keep)keepDraft(p(),f,'应用历史稿前',by());
  updateDraft(f,fields(),by());persist();
 };
 if(base){
  $('#apply-history').onclick=()=>{apply(false);close();setSelection([f.id]);};
  $('#keep-before-restore').onclick=()=>{apply(true);close();setSelection([f.id]);};
 }else{
  $('#draft-name').oninput=$('#file-editor').oninput=()=>apply(false);
  $('#edit-history').onclick=()=>{close();versions(f.id);};
  $('#edit-keep').onclick=()=>{close();checkpoint(f,()=>edit(f));};
  $('#dialog').addEventListener('close',()=>setSelection([f.id]),{once:true});
 }
}
function reviewAI(f,proposed,name=f.name){
 return new Promise(resolve=>{
  dialog(`<h2>预览 AI 修改</h2><p>${esc(f.name)} · 选择如何应用建议</p><div class="draft-comparison"><div><b>当前稿 · ${esc(f.name)}</b><pre class="draft-read">${esc(latest(f).text)}</pre></div><div><b>建议稿（可编辑）</b><input id="ai-name" aria-label="建议标题" value="${esc(name)}"><textarea id="ai-proposal" rows="9">${esc(proposed)}</textarea></div></div><div class="actions"><button data-action="close-dialog">取消</button><button id="ai-keep">保留改前稿，再应用</button><button class="primary" id="ai-apply">直接更新当前稿</button></div>`);
  $('#dialog').addEventListener('close',()=>resolve(null),{once:true});
  const accept=keep=>{resolve({keep,name:$('#ai-name').value,text:$('#ai-proposal').value});close();};
  $('#ai-keep').onclick=()=>accept(true);
  $('#ai-apply').onclick=()=>accept(false);
 });
}
function newFile(){dialog('<h2>留下一点想法</h2><p>它会成为画布上的新笔记。</p><input id="new-name" placeholder="笔记名称"><div class="edit-area" id="new-text" contenteditable="true" role="textbox" aria-label="笔记内容">从这里开始…</div><div class="actions"><button class="primary" id="create-file">放到画布</button></div>');$('#create-file').onclick=()=>{const f={id:uid(),name:$('#new-name').value.trim()||'新的想法',type:'note',by:by(),x:140+(p().files.length%3)*160,y:80+(p().files.length%2)*160,versions:[{v:1,text:$('#new-text').innerText,by:by()}]};p().files.push(f);event('创建笔记「'+f.name+'」');close();setSelection([f.id]);toast('笔记已放入画布')}}
async function send(){
 const input=$('#prompt'),text=input.value.trim();if(!text||busy){if(!text)toast('先写下一点想法');return}
 let t=currentThread();if(!t){t=addThread(p(),text.length>15?text.slice(0,15)+'…':text,refs,by());threadId=t.id}
 const target=p(),captured=refs.map(r=>({...r})),sender=by();
 const targetRef=captured.find(r=>selected.includes(r.id))||captured.find(r=>target.files.find(f=>f.id===r.id)?.type!=='note')||captured[0];
 const existing=target.files.find(f=>f.id===targetRef?.id),intent=classifyIntent(text,existing);
 attach(t,captured);t.messages.push({id:uid(),by:sender,text,refs:captured,time:time()});input.value='';input.style.height='auto';busy=true;persist();openPanel('thread');$('#canvas-status').textContent=intent.kind==='discuss'?'正在讨论，画布保持不变…':'正在整理这次创作…';$('#panel-body').scrollTop=$('#panel-body').scrollHeight;
 await new Promise(resolve=>setTimeout(resolve,850));let out,base;
 if(intent.kind==='revise'){
  base={id:existing.id,v:targetRef.v};const old=existing.versions.find(v=>v.v===base.v)||latest(existing);
  let nextText=old.text;
  const quoted=text.match(/[“「](.*?)[”」]/);
  const rename=quoted&&existing.type==='note'&&/标题|名称/.test(text);
  if(rename)nextText=latest(existing).text;
  else if(quoted&&/改|标题|换/.test(text))nextText=quoted[1];
  else if(existing.type==='note')nextText=old.text+'\n\n'+(/简洁|精简|缩短/.test(text)?'精简方向：聚焦具体使用者，在共同的日常仪式中传递情感。':'完善方向：'+text);
  const decision=await reviewAI(existing,nextText,rename?quoted[1]:existing.name);
  if(!decision){
    busy=false;persist();renderComposer();if(panel)renderPanel();
    $('#canvas-status').textContent='已取消建议，当前稿保持原样。';return;
  }
  if(decision.keep)keepDraft(target,existing,'AI 修改前',sender);
  const version=updateDraft(existing,{name:decision.name,text:decision.text},sender);
  version.change=text;version.threadId=t.id;version.time=time();
  if(existing.type==='poster')version.size=/小|缩/.test(text)?Math.max(22,(Number(old.size)||32)-3):/大|放大/.test(text)?Math.min(44,(Number(old.size)||32)+3):old.size;
  out={id:existing.id,v:version.v};
 }else if(intent.kind==='create'){
  const type=intent.type,name=type==='web'?'家书网页 · 新作品':type==='film'?'家书短片分镜':type==='poster'?'家书海报 · 新作品':'项目文案';
  const anchor=existing||target.files.at(-1);const f={id:uid(),name,type,by:sender,x:Math.min(800,(anchor?.x||100)+290),y:Math.min(430,(anchor?.y||90)+45),versions:[{v:1,text:type==='poster'?'地月之间\n思念有回声':type==='web'?'把日常，写成跨越距离的一封信':type==='film'?'01 / 远距离生活\n02 / 共同书写家书\n03 / 日常中的陪伴':'月球上的一封家书\n\n在共同的时间里，书写跨越距离的日常。',by:sender,threadId:t.id}]};target.files.push(f);out={id:f.id,v:1};
 }
 if(out)attach(t,[out]);
 t.messages.push({id:uid(),by:'Agent',text:'【演示回复】'+(intent.kind==='revise'?'已应用建议并更新当前稿。':intent.kind==='create'?'这次是独立的新作品，已放在原作品旁边。后续修改会在它自己的版本堆叠里保留。':'我们先围绕'+(existing?'「'+existing.name+'」':'项目方向')+'讨论。可以从使用情境、表达方式和制作可行性比较想法。这里的建议只保留在讨论中，不会新增纸条，也不会修改作品。')+'\n\n当前为本地演示逻辑，未调用真实模型。',refs:captured,...(out?{output:out,base}:{}),time:time()});
 busy=false;persist();if(target===p()){if(out){selected=[out.id];refs=[out]}renderObjects();renderComposer();if(panel)renderPanel();$('#panel-body').scrollTop=$('#panel-body').scrollHeight;$('#canvas-status').textContent=intent.kind==='discuss'?'讨论已保留，画布没有增加新内容。':intent.kind==='revise'?'✓ 已更新当前稿':'✓ 独立新作品已放到画布上。';if(intent.kind==='revise'){const el=document.querySelector(`[data-object="${out.id}"]`);el?.classList.add('version-arrived');setTimeout(()=>el?.classList.remove('version-arrived'),700)}}
 if(out)toast(intent.kind==='revise'?'已更新当前稿':'独立新作品已加入画布');
}
function switchProject(id){if(!state.projects[id])return false;if(busy){toast('演示任务完成后再切换项目');return false}studentPages.hide();project=id;selected=[];refs=[];threadId=null;closePanel();close();persist();renderObjects();renderComposer();$('.project-thumb.active')?.classList.remove('active');$('.project-thumb'+(id==='team'?':not(.clay)':'.clay'))?.classList.add('active');return true}
const actions={projects:()=>studentPages.show('space'),portfolio:()=>studentPages.show('portfolio'),team:()=>openPanel('team'),personal:()=>switchProject('personal'),library:()=>openPanel('library'),new:newFile,edit,versions,related:()=>{if(selected.length)openPanel('list',selected[0])},threads:()=>panel?closePanel():openPanel('list'), 'close-panel':closePanel,'all-threads':()=>openPanel('list'),'back-list':()=>openPanel('list',filter),'new-thread':newThread,'thread-options':()=>{dialog(`<h2>继续或开启新方向</h2><p>当前：${esc(currentThread()?.title||'新的讨论')}</p><button class="library-row" data-action="new-thread">＋ 保留引用，新开讨论</button><button class="library-row" data-action="latest-refs">使用这些文件的最新版本</button><button class="library-row" data-action="choose-thread">选择其他讨论</button>`)} ,'choose-thread':()=>{close();openPanel('list')},'latest-refs':()=>{refs=refs.map(r=>({id:r.id,v:latest(file(r.id)).v}));close();renderComposer();toast('后续消息将引用最新版本；历史消息不变')},'ai-edit':()=>{refs=selected.map(id=>({id,v:latest(file(id)).v}));renderComposer();$('#prompt').focus()},send,select:()=>toast('点击选择，Shift 多选；拖动作品调整位置。'),connections:()=>{showLinks=!showLinks;renderObjects();toast(showLinks?'显示作品之间的引用连线':'已隐藏连线')},'zoom-in':()=>changeZoom(.1),'zoom-out':()=>changeZoom(-.1),fit:()=>{zoom=1;$('#scene').style.transform='';renderObjects()},upload:()=>{close();$('#upload').click()},tools:()=>dialog('<h2>你想做些什么？</h2><p>先表达创作意图，工具在需要时出现。</p><div class="tools-grid">'+[['研究','查找和整理可靠资料'],['写方案','完善项目方案与逻辑'],['做海报','探索新的海报视觉'],['做网页','基于方案制作一个网页'],['做三维','规划三维模型的结构'],['做视频','把方案整理成短片分镜']].map(([name,text])=>`<button data-tool="${text}"><strong>${name}</strong><small>${text}</small></button>`).join('')+'</div>'),'close-dialog':close,identity:()=>dialog('<h2>切换演示身份</h2><p>用于体验团队消息和修改归属；没有真实多人同步。</p><div class="identity-options">'+['林可','王适','陈知遥'].map(n=>`<button data-identity="${n}">${n}</button>`).join('')+'</div>'),share:()=>dialog(`<h2>空间成员与访问</h2><p>${p().team?'团队成员可查看资料、讨论和作品。':'当前是个人项目，仅当前浏览器可见。'}</p><div class="library-row">林可 · 王适 · 陈知遥 <small>演示成员</small></div><p>此 Demo 为私人预览。界面中的团队协作为模拟，尚未建立真实成员邀请和权限系统。</p>`),help:()=>dialog('<h2>从一个作品开始</h2><p>① 悬停海报，旧版本会错开；点击露出的版本，查看当时内容和对应讨论。</p><p>② 普通讨论只保留消息；修改建议确认后更新当前稿，主动保留的稿件才会进入叠层。</p><p>③ 明确说“另外做一张海报”等独立创作要求，才在旁边新增作品。</p><p>④ 按 Shift 多选文件，拖动作品整理画布；双击作品打开编辑。</p><p>⑤ 收起右侧对话，返回安静的创作桌面。</p><p class="modal-note">Agent 为演示逻辑，不联网、不扣费。数据保存在当前浏览器，清除浏览器数据会移除记录。</p>'),class:()=>studentPages.show('classes'),stages:()=>studentPages.show('tasks'),export:()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(p(),null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=p().name+'.json';a.click();URL.revokeObjectURL(url);toast('项目已导出')}};
function changeZoom(delta){zoom=Math.max(.4,Math.min(1.5,zoom+delta));const canvas=$('.canvas-space');const base=canvas.clientWidth<650?.58:canvas.clientWidth<1000?.8:1;$('#scene').style.transform=`translate(-50%,-50%) scale(${zoom*base})`;$('#zoom-label').textContent=Math.round(zoom*100)+'%';updateToolbar()}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.action){actions[b.dataset.action]?.();return}if(b.dataset.thread){enterThread(b.dataset.thread);return}if(b.dataset.removeRef){refs=refs.filter(r=>r.id!==b.dataset.removeRef);renderComposer();return}if(b.dataset.preview){preview(b.dataset.preview,b.dataset.version);return}if(b.dataset.compare){versions(b.dataset.compare);return}if(b.dataset.locate){const f=file(b.dataset.locate);if(!f)return;f.hiddenFromCanvas=false;persist();close();setSelection([f.id]);document.dispatchEvent(new CustomEvent('morrow:locate',{detail:f.id}));toast('已选中画布上的「'+f.name+'」');return}if(b.dataset.previewRef){refs=[{id:b.dataset.previewRef,v:Number(b.dataset.version)}];selected=[b.dataset.previewRef];close();renderObjects();renderComposer();toast('后续消息将引用指定历史版本');return}if(b.dataset.project){switchProject(b.dataset.project);return}if(b.dataset.identity){identity=b.dataset.identity;$('.mine').textContent=identity[0];close();toast('演示身份已切换为'+identity);return}if(b.dataset.tool){$('#prompt').value=b.dataset.tool;close();$('#prompt').focus();return}if(b.dataset.uploadId){
 const u=p().uploads.find(u=>u.id===b.dataset.uploadId);
 if(!u)return;
 dialog(`<h2>${esc(u.name)}</h2><p>${esc(u.by)} · ${esc(u.time||'上传资料')}</p>${u.text?`<pre class="draft-read">${esc(u.text)}</pre>`:''}${u.stored?'<button id="download-upload">下载原文件</button>':'<p>此记录只保留了文件信息。</p>'}`);
 const download=$('#download-upload');
 if(download)download.onclick=()=>downloadAttachment(u);
}});
let drag=null,suppress=false;$('#objects').addEventListener('pointerdown',e=>{if(e.target.closest('[data-stack-file],[data-stack-all]'))return;const el=e.target.closest('[data-object]');if(!el||e.button!==0)return;const id=el.dataset.object;const f=file(id);if(e.shiftKey){setSelection(selected.includes(id)?selected.filter(x=>x!==id):[...selected,id]);return}if(!selected.includes(id))setSelection([id]);const newEl=document.querySelector(`[data-object="${id}"]`);drag={id,startX:e.clientX,startY:e.clientY,x:f.x,y:f.y,el:newEl,scale:$('#scene').getBoundingClientRect().width/1000,moved:false};newEl.setPointerCapture(e.pointerId);e.preventDefault()});document.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.startX,dy=e.clientY-drag.startY;if(Math.abs(dx)+Math.abs(dy)<5&&!drag.moved)return;drag.moved=true;const f=file(drag.id);f.x=Math.max(0,Math.min(880,drag.x+dx/drag.scale));f.y=Math.max(20,Math.min(460,drag.y+dy/drag.scale));drag.el.style.left=f.x+'px';drag.el.style.top=f.y+'px';updateToolbar()});document.addEventListener('pointerup',()=>{if(drag){suppress=drag.moved;if(drag.moved)persist();drag=null;setTimeout(()=>suppress=false,100)}});$('#objects').addEventListener('dblclick',e=>{if(e.target.closest('[data-stack-file],[data-stack-all]'))return;const el=e.target.closest('[data-object]');if(el&&!suppress){setSelection([el.dataset.object]);edit()}});$('#objects').addEventListener('keydown',e=>{if(e.key==='Enter'){const stack=e.target.closest('[data-stack-file]');if(stack){e.preventDefault();preview(stack.dataset.stackFile,stack.dataset.stackVersion);return}const el=e.target.closest('[data-object]');if(el){setSelection([el.dataset.object]);edit()}}});$('.canvas-space').addEventListener('click',e=>{if(!e.target.closest('.canvas-object,.wb-viewport,.compose-zone,#selection-toolbar,.zoom')&&!suppress)setSelection([])});$('#prompt').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send()}});$('#prompt').addEventListener('input',e=>{e.target.style.height='auto';e.target.style.height=Math.min(e.target.scrollHeight,100)+'px'});$('#upload').onchange=async e=>{
 const target=p(), uploader=by(), files=[...e.target.files];
 e.target.value='';
 try{
   for(const blob of files)await addAttachment(target,blob,uploader);
   if(target===p()){renderObjects();if(panel==='library')renderPanel();}
   toast('已上传到本机项目资料');
 }catch{toast('上传失败，请检查本机存储后重试');}
};
window.addEventListener('resize',updateToolbar);document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#dialog').open)closePanel()});renderObjects();renderComposer();
function fitScene(){const canvas=$('.canvas-space');if(canvas.classList.contains('wb-active'))return;const scale=Math.min(1.12,(canvas.clientWidth-40)/1060,(canvas.clientHeight-135)/590)*zoom;$('#scene').style.transform=`translate(-50%,-50%) scale(${Math.max(.25,scale)})`;$('#zoom-label').textContent=Math.round(zoom*100)+'%';updateToolbar()}
const observer=new ResizeObserver(fitScene);observer.observe($('.canvas-space'));window.addEventListener('resize',fitScene);
const oldZoom=changeZoom;changeZoom=function(delta){zoom=Math.max(.4,Math.min(1.5,zoom+delta));fitScene()};actions.fit=()=>{zoom=1;fitScene()};
function updateLinks(){if(project!=='team')return;const n=file('research'),a=file('poster'),w=file('web');if(!n||!a||!w)return;const paths=$$('#connections path');const x=n.x+235,y=n.y+120,px=a.x,py=a.y+140;paths[0].setAttribute('d',`M${x} ${y} C${x+50} ${y} ${px-50} ${py} ${px} ${py}`);const ax=a.x+260,ay=a.y+230,wx=w.x,wy=w.y+90;paths[1].setAttribute('d',`M${ax} ${ay} C${ax+40} ${ay} ${wx-40} ${wy} ${wx} ${wy}`)}
function $$(s){return [...document.querySelectorAll(s)]}document.addEventListener('pointermove',updateLinks);updateLinks();
// Version handles are deliberately outside the object's drag interaction.
$('#objects').addEventListener('click',e=>{const old=e.target.closest('[data-stack-file]'),all=e.target.closest('[data-stack-all]');if(old){e.preventDefault();e.stopPropagation();preview(old.dataset.stackFile,old.dataset.stackVersion)}else if(all){e.preventDefault();e.stopPropagation();versions(all.dataset.stackAll)}},true);
document.addEventListener('click',e=>{const button=e.target.closest('[data-version-thread]');if(!button)return;const id=button.dataset.versionThread,fid=button.dataset.versionFile,v=Number(button.dataset.versionNumber);close();enterThread(id);requestAnimationFrame(()=>{const t=currentThread();const m=t?.messages.find(m=>m.output?.id===fid&&m.output.v===v);if(m)document.getElementById('message-'+m.id)?.scrollIntoView({block:'center'})})});

// Workshop adapter: keep the existing canvas, history and local project storage.
window.morrowWorkshop={
 getProject:()=>p(),getProjectId:()=>project,getAuthor:by,
 attachToArtifact:async(id,blob)=>{
   const target=p(),f=file(id);
   if(!f)throw Error('找不到成果');
   await addAttachment(target,blob,by(),id);
   if(target===p())renderObjects();
 },
 downloadAttachment:id=>{const u=p().uploads.find(u=>u.id===id);if(u)downloadAttachment(u);},
 getArtifact(projectId,id){const f=state.projects[projectId]?.files.find(x=>x.id===id);return f?structuredClone(latest(f)):null},
 openProject(id){if(state.projects[id]){switchProject(id)}},
 saveArtifact({id,name,text,projectId,projectName}){if(busy)throw new Error('请等待当前任务完成');let q=state.projects[projectId];if(!q){q=state.projects[projectId]={name:projectName,team:true,files:[],threads:[],uploads:[],events:[],submissions:[]}}let f=q.files.find(x=>x.id===id);if(f){updateDraft(f,{text},identity)}else{f={id,name,type:'note',by:identity,x:100+(q.files.length%3)*300,y:95+Math.floor(q.files.length/3)*230,versions:[{v:1,text,by:identity}]};q.files.push(f)}persist();return {id:f.id,v:latest(f).v}},
 showArtifact(projectId,id){switchProject(projectId);setSelection([id]);fitScene()},
 submit(projectId,stage,ids){const q=state.projects[projectId];const files=ids.map(id=>q.files.find(f=>f.id===id)).filter(Boolean);if(!files.length)throw new Error('请先保存阶段成果');q.submissions.push({stage,by:identity,time:new Date().toISOString(),files:files.map(f=>({id:f.id,version:structuredClone({...latest(f),name:f.name})}))});persist()}
};


window.morrowWorkshop.workbench = {
  isWorkshop: () => project === 'team',
  select: id => setSelection([id]),
  selectMany: ids => setSelection(ids.filter(id=>file(id))),
  preview,
  discussions:id=>openPanel('list',id),
  versions,
  checkpoint:id=>{const f=file(id);if(f)checkpoint(f);},
  draft(id,patch,refresh=false){const f=file(id);if(!f||busy)return;updateDraft(f,patch,by());persist();if(refresh)setSelection([id]);},
  edit: id => { setSelection([id]); edit(); },
  create: newFile,
  toast,
  ensureConcept() {
    const team = state.projects.team;
    const research=team.files.find(f=>f.id==='research');
    const draft=research?.versions[0];
    const example=seed().projects.team.files.find(f=>f.id==='research');
    const upgrade=research?.versions.length===1&&draft?.v===1&&!draft.updatedAt&&
      draft.text===example.versions[0].text&&research.name===example.name;
    if(upgrade)research.versions.push(...example.versions.slice(1));
    const previousResearch='月球家书 · 研究提纲\n\n对象：长期驻留月面的团队。\n场景：一天结束后的短暂休息。\n假设：熟悉的声音能带来陪伴感。\n\n验证：邀请同学体验两种声音原型，\n记录各自想到的生活场景。';
    const previousConcept='以一封家书连接两个世界。\n\n核心体验：声音、包裹感与睡前仪式。\n验证：观察使用者是否感到熟悉和安心。';
    const concept=team.files.find(f=>f.id==='workshop-concept');
    const refreshExample=(file,previous,next)=>{
      const version=file&&latest(file);
      if(version?.v!==3||version.updatedAt||version.text!==previous)return false;
      version.text=next;
      return true;
    };
    const researchUpdated=refreshExample(research,previousResearch,caseResearch);
    const conceptUpdated=refreshExample(concept,previousConcept,caseConcept);
    if (concept) {
      if(upgrade||researchUpdated||conceptUpdated)persist();
      return;
    }
    team.files.push({
      id:'workshop-concept', name:'月球家书 · 概念草案', type:'note',
      by:'陈知遥', x:520, y:370, versions:[
        {v:1,text:'以一封信连接地球与月球。',by:'林可'},
        {v:2,text:'睡眠仪式：用声音与触觉表达陪伴。',by:'王适'},
        {v:3,text:caseConcept,by:'陈知遥'}
      ]
    });
    persist();
  }
};

const studentPages=installStudentPages({art:artwork,state,getProject:p,getProjectId:()=>project,openProject:switchProject,preview,dialog,close,persist,download:id=>{const u=state.projects.team.uploads.find(item=>item.id===id);if(u)downloadAttachment(u);},author:()=>identity,toast,escape:esc});
document.addEventListener('input',e=>{
 if(e.target.id!=='library-query')return;
 const query=e.target.value.trim().toLowerCase();
 for(const row of $$('[data-library-row]'))row.hidden=!row.textContent.toLowerCase().includes(query);
});
const launchParams=new URLSearchParams(location.search);
if(!launchParams.has('workshop'))studentPages.show('space');
