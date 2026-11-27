import {queueWorkspaceSync} from './student-sync.js?v=1';
import './workshop.js?v=cloud-1';
import {createCamera} from './canvas-camera.js?v=6';
import {installLayout} from './canvas-layout.js?v=9';
import {generateIdeas, ideaText} from './workshop-model.js';

const api = window.morrowWorkshop;
const controls = api.workbench;
const canvas = document.querySelector('.canvas-space');
const viewport = document.createElement('div');
viewport.className = 'wb-viewport';
canvas.prepend(viewport);
const css = document.createElement('link');
css.rel = 'stylesheet';
css.href = 'workbench.css?v=15';
document.head.append(css);
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const key = 'morrow-canvas-brainstorm-v1';
let session = {custom:[], picks:{}, ideas:[], round:0, adopted:null};
try { session = {...session,...JSON.parse(localStorage.getItem(key))}; } catch {}
session.positions ||= {};
session.historyCards ||= {};
session.projectPositions ||= {};
let renderedProject;
let overview=false;
const save = () => {localStorage.setItem(key, JSON.stringify(session));queueWorkspaceSync();};
const art = (x,y,w,h) => `style="--ax:${x};--ay:${y};--aw:${w};--ah:${h}"`;
const photo = (crop, cls='') => `<span class="wb-photo ${cls}" ${art(...crop)}></span>`;
const samples = [
  ['space','月面行走',[135,264,56,55],0,28,92,92],
  ['space','月壤与触感',[218,241,43,43],92,8,53,53],
  ['space','轨道与通信',[260,279,37,38],137,35,63,63],
  ['space','想念地球的气味',[153,381,77,68],35,106,139,139],
  ['space','深空环境',[222,307,24,24],100,80,36,36],
  ['space','太空生活',null,0,126,58,58],
  ['space','睡眠',null,167,142,49,49],
  ['space','长期驻留',[265,478,31,31],149,230,62,62],
  ['space','轨道空间站',[135,510,37,35],6,229,68,68],
  ['space','昼夜节律',[198,522,27,27],83,261,49,49],
  ['earth','便携灯',[503,232,67,73],36,10,75,93],
  ['earth','记忆泡沫',[548,260,137,98],107,38,128,95],
  ['earth','收音机',[489,385,63,63],8,125,85,75],
  ['earth','桌面植物',[565,382,66,69],88,140,81,86],
  ['earth','陶瓷杯',[642,402,44,47],174,145,60,66],
  ['earth','电热水壶',[610,490,64,65],139,224,83,82],
  ['earth','家里的味道',null,12,213,111,43],
  ['earth','睡前阅读',null,29,263,97,42]
].map(([side,title,crop,x,y,w,h],i)=>({id:'sample-'+i,side,title,crop,x,y,w,h,description:'工作坊演示素材',source:'画布示例'}));
let corpus = [];
fetch('workshop/materials.json').then(r=>r.json()).then(items=>{corpus=items;}).catch(()=>{});
const materials = () => [...samples,...session.custom,...corpus];
const lookup = id => materials().find(item=>item.id===id);
const chosen = side => lookup(session.picks[side]);
const selectedTile = side => {
  const item = chosen(side);
  return item ? `<button class="wb-pick ${side}" data-clear="${side}" title="移除 ${esc(item.title)}">${item.crop?photo(item.crop):esc(item.title)}<span>×</span></button>`
    : `<span class="wb-empty ${side}">${side==='space'?'太空':'地球'}</span>`;
};
function cluster(side) {
  const name = side==='space'?'太空处境':'地球日常';
  const cards = samples.filter(item=>item.side===side).map(item=>`<button draggable="true" class="wb-tile" data-material="${item.id}" aria-label="${esc(item.title)}" title="${esc(item.title)}" style="left:${item.x*1.15}px;top:${item.y*1.15}px;width:${item.w*1.15}px;height:${item.h*1.15}px">${item.crop?photo(item.crop):esc(item.title)}</button>`).join('');
  return `<div class="wb-cluster ${side}" data-move="materials-${side}"><div class="wb-cluster-title"><span>${name}</span><button data-library="${side}" aria-label="浏览${name}资料">⌕</button></div><div class="wb-tiles">${cards}</div>
  <form data-custom="${side}"><input required maxlength="60" aria-label="添加${name}线索" placeholder="添加${side==='space'?'太空线索':'地球物件'}…"><button aria-label="添加素材">＋</button></form>
  <div class="wb-custom">${session.custom.filter(item=>item.side===side).slice(-3).map(item=>`<button draggable="true" data-material="${item.id}" title="${esc(item.title)}">${esc(item.title)}</button>`).join('')}</div></div>`;
}
const expandedStacks = new Set();
function stack(file) {
  if (!file) return '';
  const latest = file.versions.at(-1);
  const poster = file.type==='poster';
  const web = file.type==='web';
  const research=['research','workshop-linked-research'].includes(file.id);
  const visual=research
    ? '<img class="wb-case-media earthrise" src="assets/earthrise.jpg" alt="从月面上空望见地球"><a class="wb-case-source" href="https://www.nasa.gov/hrp/hazard-isolation-and-confinement/" target="_blank" rel="noopener noreferrer">NASA · 隔离与封闭环境 ↗</a>'
    : file.id==='workshop-concept'?'<img class="wb-case-media" src="assets/lunar-audio-prototype.jpg" alt="织物外壳的月面声音家书播放器概念图">':'';
  const sheet = (v,i,old) => {const tag=!old&&file.type==='note'?'div':'button';return `<${tag} tabindex="0" class="wb-sheet ${old?'wb-old wb-old-'+i:'wb-front'}" ${old?'title="点击铺开全部版本，或拖出这一页"':''} ${old?'aria-expanded="false"':''} data-version="${v.v}" data-file="${esc(file.id)}" aria-label="${esc(file.name)} v${v.v}">
    ${old||!poster?`<span class="wb-version"><i>${esc(v.by?.[0]||'同')}</i>${esc(v.by)} · v${v.v}</span>`:''}
    ${poster?casePoster(v):web?caseWeb(v):`<b data-inline="name">${esc(v.name||file.name)}</b><p data-inline="text">${esc(old?v.text.slice(0,140):v.text)}</p>${old?'':visual}`}
    </${tag}>`;};
  const expanded=expandedStacks.has(file.id)&&file.versions.length>1;
  const tools=`<div class="wb-by"><span>${esc(latest.by)}</span><span>${file.adopted?'团队采用 v'+file.adopted.v+' · ':''}当前稿</span></div><div class="wb-draft-tools"><button data-work-detail="${esc(file.id)}">作品详情</button><button data-work-discussion="${esc(file.id)}">相关讨论</button>${(file.attachments||[]).map(a=>`<button data-attachment="${esc(a.id)}" title="${esc(a.name)}">下载附件</button>`).join('')}${file.type==='note'?'':`<button data-expand="${esc(file.id)}">展开编辑</button>`}<button data-checkpoint="${esc(file.id)}">保留当前稿</button><button data-history="${esc(file.id)}">版本历史</button></div>`;
  const actions=poster?`<button class="wb-case-action" data-poster-view="${esc(file.id)}">查看完整海报 ↗</button>`
    :web&&file.id==='web'?'<a class="wb-case-action" href="moon-letter.html" target="_blank" rel="noopener">打开网站体验 ↗</a>':'';
  const current=`${sheet(latest,0,false)}${actions}${tools}`;
  const old=file.versions.slice(0,-1);
  const contents=expanded
    ? `<div class="wb-fan-row"><div class="wb-fan-current" data-fan-piece>${current}</div>${[...old].reverse().map(v=>historyCard(file,v,null)).join('')}</div><button class="wb-merge" data-merge="${esc(file.id)}">合并</button>`
    : `${old.slice(-2).map((v,i)=>sheet(v,i,true)).join('')}${current}`;
  return `<div data-move="${esc(file.id)}" class="wb-stack ${poster?'poster':web?'web':'note'}${expanded?' wb-expanded':''}">${contents}</div>`;
}
const casePoster = version => `<div class="wb-poster-preview" data-cover="${version.v%3}">
  <div class="wb-poster-copy"><small>月面驻留 · 课堂设计提案</small><strong>${esc(version.text)}</strong><span lang="en">A Letter from the Moon</span></div>
  <div class="wb-poster-footer"><span>把家里的声音，寄到月球。</span><span>太空未来设计工作坊</span></div>
</div>`;
const caseWeb = version => `<div class="wb-web-preview">
  <div class="wb-web-preview-bar"><span>月球上的一封家书</span><span>声音体验</span></div>
  <div class="wb-web-preview-body"><div><small>月面驻留 · 课堂设计提案</small><strong>${esc(version.text==='写一封，从月球寄回家的信'?'月球上的一封家书':version.text)}</strong><em>A Letter from the Moon</em><span class="wb-web-preview-player">▷　厨房里的灯</span></div><img src="assets/lunar-audio-prototype.jpg" alt=""></div>
</div>`;
const historyKey = (id,version) => JSON.stringify([id,Number(version)]);
function historyCard(file, version, point) {
  const key=historyKey(file.id,version.v);
  const copy=session.historyCards[key]?.copy;
  const name=copy?.name??version.name??file.name;
  const text=copy?.text??version.text;
  const artwork=file.type==='poster'||file.type==='web';
  return `<article class="wb-history-card" data-history-card="${esc(key)}" tabindex="0" ${point?`data-move="history-${esc(key)}" style="left:${point.x}px;top:${point.y}px"`:'data-fan-piece'}>
    <div class="wb-history-grip"><span>v${version.v} · <span data-history-status>${copy?'编辑副本':esc(version.by)}</span></span>${point?`<button data-dock="${esc(key)}" aria-label="收回叠层">↙</button>`:''}</div>
    <b data-inline="name">${esc(name)}</b>${artwork?(file.type==='poster'?casePoster(version):caseWeb(version)):''}<p data-inline="text">${esc(text)}</p>
  </article>`;
}
function openHistory(id, version, rect) {
  const file=getFiles().find(item=>item.id===id);
  const entry=file?.versions.find(item=>item.v===Number(version));
  if(!entry)return;
  const key=historyKey(id,version);
  const area=viewport.getBoundingClientRect();
  const x=rect?Math.min(rect.right+20,area.right-155):area.left+area.width/2;
  const y=rect?rect.top+15:area.top+area.height/3;
  const point=session.historyCards[key]?.point??boardPoint(x,y);
  session.historyCards[key]={...session.historyCards[key],point};
  save();
  render();
  viewport.querySelector(`[data-history-card="${CSS.escape(key)}"]`)?.focus({preventScroll:true});
}
function boardPoint(x,y) {
  const rect=viewport.querySelector('.wb-board').getBoundingClientRect();
  const {zoom}=camera.snapshot();
  return {x:(x-rect.left)/zoom,y:(y-rect.top)/zoom};
}
const task = (id,title) => `<div data-stage-footer><button class="wb-task" data-task="${id}">＋　${title}</button></div>`;
const camera = createCamera(viewport, document.querySelector('#zoom-label'));
let fileSignature = '';
let editing = null;
const ideaSummary = /(?<=\n\n设计设想\n)[\s\S]*?(?=\n\n组合逻辑\n)/;
const stickyText = (file, idea) => {
  const text = file?.versions.at(-1).text;
  return text?.match(ideaSummary)?.[0] ?? text ?? idea.text;
};
const getFiles = () => api.getProject().files;
function render() {
  canvas.classList.add('wb-active');
  const project=api.getProjectId();
  const layoutKey=overview&&project==='team'?project+'-overview':project;
  const changed=renderedProject!==layoutKey;
  const viewButton=document.querySelector('#canvas-view');
  viewButton.hidden=!controls.isWorkshop();
  viewButton.textContent=overview?'工作坊流程':'项目总览';
  if(changed){
    layout.reset(layoutKey==='team'?session.positions:(session.projectPositions[layoutKey]??={}));
    expandedStacks.clear();
    renderedProject=layoutKey;
  }
  const files = getFiles();
  const find = id=>files.find(f=>f.id===id);
  const extra = files.filter(f=>!f.hiddenFromCanvas&&!f.id.startsWith('workshop-idea-')&&!['research','workshop-concept','poster','web','workshop-idea','workshop-linked-research'].includes(f.id));
  const notes = session.ideas.map(idea => `<article class="wb-sticky" data-move="sticky-${esc(idea.id)}" data-agent-id="workshop-idea-${esc(idea.id)}" ${session.adopted===idea.id?'data-adopted':''} tabindex="0">
    <strong data-inline="name">${esc(find('workshop-idea-'+idea.id)?.name||idea.title)}</strong><p data-inline="text">${esc(stickyText(find('workshop-idea-'+idea.id),idea))}</p><button data-adopt="${esc(idea.id)}">${session.adopted===idea.id?'查看研究':'继续研究'} ↗</button>
  </article>`).join('');
  viewport.innerHTML = `<div class="wb-extent"><div class="wb-board">
    <svg class="wb-boundary" aria-hidden="true"><path/></svg>
    ${controls.isWorkshop()&&overview?overviewBoard(files):controls.isWorkshop()?`<section class="wb-stage wb-brain" data-stage-key="stage-brain"><h2 title="拖动整个阶段"><span>01</span> 灵感碰撞<small>从月面处境与地球日常各选一条线索</small></h2>${cluster('space')}${cluster('earth')}
      <div class="wb-cook" data-move="cooking" aria-label="素材组合拖放区"><div class="wb-picks">${selectedTile('space')}<span>×</span>${selectedTile('earth')}</div><button data-cook ${!chosen('space')||!chosen('earth')?'disabled':''}>✧ Cooking</button></div>
      <div class="wb-stickies">${notes||'<span class="wb-sticky-empty">Cooking 后，灵感便签会贴在这里。</span>'}</div>
    </section>
    <section class="wb-stage wb-research" id="wb-research" data-stage-key="stage-research"><h2 title="拖动整个阶段"><span>02</span> 研究探索<small>驻留者在什么时候最想听见家里的声音？</small></h2>${stack(find('workshop-linked-research')||find('research'))}${stack(find('workshop-interview'))||task('workshop-interview','用户访谈')}</section>
    <section class="wb-stage wb-concept" data-stage-key="stage-concept"><h2 title="拖动整个阶段"><span>03</span> 概念发展<small>把一段家里的声音做成睡前原型</small></h2>${stack(find('workshop-concept'))}${stack(find('workshop-prototype'))||task('workshop-prototype','原型验证')}</section>
    <section class="wb-stage wb-delivery" data-stage-key="stage-delivery"><h2 title="拖动整个阶段"><span>04</span> 制作与交付<small>用海报和交互网页呈现体验</small></h2>${stack(find('poster'))}${stack(find('web'))}${stack(find('workshop-film')||extra.find(f=>f.type==='film'))||task('workshop-film','宣传短片')}</section>
    ${session.adopted?'<svg class="wb-connection"  aria-hidden="true"><path d="M 584 555 C 660 555 618 359 690 359"/></svg>':''}
    ${extra.filter(f=>!['workshop-film','workshop-interview','workshop-prototype'].includes(f.id)&&f.type!=='film').map(f=>`<section class="wb-stage wb-extra" data-stage-key="stage-extra-${esc(f.id)}"><h2 title="拖动整个区域">补充资料</h2>${stack(f)}</section>`).join('')}
    `:`<section class="wb-free" aria-label="自由画布作品">${files.filter(f=>!f.hiddenFromCanvas).map(stack).join('')||'<div class="wb-empty-project"><h2>从一件作品开始</h2><button data-action="new">＋ 新建笔记</button></div>'}</section>`}
    ${Object.entries(session.historyCards).map(([key,card])=>{
      const [id,v]=JSON.parse(key), file=find(id);
      if(!card.point||expandedStacks.has(id))return '';
      const version=file?.versions.find(item=>item.v===v);
      return version?historyCard(file,version,card.point):'';
    }).join('')}
    </div></div>`;
  fileSignature = JSON.stringify(files);
  camera.paint();
  layout.apply();
  if (changed||!camera.initialized()) camera.fit(true);
}
function overviewBoard(files){
  const visible=files.filter(f=>!f.hiddenFromCanvas&&!f.id.startsWith('workshop-idea-'));
  const rows=[
    ['研究',f=>['research','workshop-linked-research','workshop-interview'].includes(f.id)],
    ['方案',f=>['workshop-concept','workshop-prototype'].includes(f.id)],
    ['制作',f=>!['research','workshop-linked-research','workshop-interview','workshop-concept','workshop-prototype'].includes(f.id)]
  ];
  return `<section class="wb-overview" aria-label="项目总览">${rows.map(([title,filter])=>`<div class="wb-overview-row"><h2>${title}</h2><div>${visible.filter(filter).map(stack).join('')}</div></div>`).join('')}</section>`;
}
document.querySelector('#canvas-view').onclick=()=>{editing?.blur();overview=!overview;render();};
document.addEventListener('morrow:project-overview',e=>{
  if(e.detail==='team'){overview=true;render();}
});
function pick(item) {
  if (!item) return;
  session.picks[item.side]=item.id;
  save();
  render();
}
function popup(title,body) {
  const d=document.createElement('dialog');
  d.className='wb-dialog';
  d.innerHTML=`<button class="wb-close" aria-label="关闭">×</button><h2>${esc(title)}</h2>${body}`;
  document.body.append(d);
  d.querySelector('.wb-close').onclick=()=>d.close();
  d.addEventListener('close',()=>d.remove());
  d.showModal();
  return d;
}
function library(side) {
  const d=popup(side==='space'?'太空处境':'地球日常','<input type="search" aria-label="搜索素材" placeholder="搜索素材…"><div class="wb-library-results"></div>');
  const input=d.querySelector('input');
  const results=d.querySelector('.wb-library-results');
  const refresh=()=>{
    const query=input.value.trim().toLowerCase();
    const items=materials().filter(i=>i.side===side&&`${i.title} ${i.description}`.toLowerCase().includes(query));
    results.innerHTML=items.map(i=>`<div><strong>${esc(i.title)}</strong><p>${esc(i.description)}</p><button data-library-item="${esc(i.id)}">加入组合 ＋</button></div>`).join('')||'<p>没有匹配的素材</p>';
  };
  input.oninput=refresh;
  results.onclick=e=>{const b=e.target.closest('[data-library-item]');if(b){pick(lookup(b.dataset.libraryItem));d.close();}};
  refresh();
}
function saveArtifact(id,name,text) {
  return api.saveArtifact({id,name,text,projectId:'team',projectName:api.getProject().name});
}
function editTask(id,name) {
  const d=popup(name,'<form><label>成果内容<textarea rows="6" placeholder="写下成果，或粘贴作品链接"></textarea></label><label>上传成果附件<input type="file"></label><p role="status"></p><button class="wb-primary">保存到画布</button></form>');
  d.querySelector('form').onsubmit=async e=>{
    e.preventDefault();
    const form=e.currentTarget, blob=form.querySelector('[type=file]').files[0];
    const value=form.querySelector('textarea').value.trim();
    if(!value&&!blob){form.querySelector('[role=status]').textContent='请填写成果或选择附件。';return;}
    const button=form.querySelector('button');
    button.disabled=true;
    try{
      saveArtifact(id,name,value||blob.name);
      if(blob)await api.attachToArtifact(id,blob);
      d.close();
      render();
    }catch{form.querySelector('[role=status]').textContent='保存未完成，可重试。';button.disabled=false;}
  };
}
viewport.addEventListener('submit',e=>{
  const form=e.target.closest('[data-custom]');
  if (!form) return;
  e.preventDefault();
  const title=form.querySelector('input').value.trim();
  if (!title) return;
  const item={id:crypto.randomUUID(),side:form.dataset.custom,title,description:'同学补充的线索',source:'学生自带线索'};
  session.custom.push(item);
  pick(item);
});
viewport.addEventListener('dragstart',e=>{
  const tile=e.target.closest('[data-material]');
  if(tile) e.dataTransfer.setData('text/plain',tile.dataset.material);
});
viewport.addEventListener('dragover',e=>{if(e.target.closest('.wb-cook'))e.preventDefault();});
viewport.addEventListener('drop',e=>{
  if (!e.target.closest('.wb-cook')) return;
  e.preventDefault();
  pick(lookup(e.dataTransfer.getData('text/plain')));
});
viewport.addEventListener('click',e=>{
  if(e.target.closest('a')){e.stopPropagation();return;}
  if(e.target.closest('[contenteditable]')){e.stopPropagation();return;}
  const field=e.target.closest('[data-inline]');
  const history=field?.closest('[data-history-card]');
  const id=field?.closest('.wb-front')?.dataset.file||field?.closest('.wb-sticky')?.dataset.agentId;
  if(field&&(id||history)&&!e.shiftKey&&!viewport.classList.contains('wb-hand-mode')){
    e.stopPropagation();
    inlineEdit(field,id,e,history);
    return;
  }
  const b=e.target.closest('button,.wb-front');
  if (!b||b.dataset.action) return;
  e.stopPropagation();
  const {material,clear,idea,version,file,task:taskId,library:side}=b.dataset;
  if(b.dataset.merge){
    toggleFan(b.dataset.merge,false);
  } else if(b.dataset.dock){
    const key=b.dataset.dock;
    delete session.historyCards[key].point;
    save();render();
  } else if('posterView' in b.dataset){
    const poster=getFiles().find(item=>item.type==='poster'&&item.id===b.dataset.posterView);
    if(poster)popup(poster.name,`<div class="wb-poster-view">${casePoster(poster.versions.at(-1))}</div>`).classList.add('wb-poster-dialog');
  } else if(b.matches('.wb-old')){
    toggleFan(file,true);
  } else if(b.dataset.attachment) api.downloadAttachment(b.dataset.attachment);
  else if(b.dataset.workDetail) controls.preview(b.dataset.workDetail);
  else if(b.dataset.workDiscussion) controls.discussions(b.dataset.workDiscussion);
  else if (b.dataset.expand) controls.edit(b.dataset.expand);
  else if (b.dataset.checkpoint) controls.checkpoint(b.dataset.checkpoint);
  else if (b.dataset.history) controls.versions(b.dataset.history);
  else if (material) pick(lookup(material));
  else if (clear){delete session.picks[clear];save();render();}
  else if (side) library(side);
  else if ('cook' in b.dataset) {
    const generated=generateIdeas([chosen('space')],[chosen('earth')],'',++session.round);
    for(const idea of generated)saveArtifact('workshop-idea-'+idea.id,idea.title,ideaText(idea));
    session.ideas.push(...generated);
    save();render();
  } else if(idea!==undefined){session.active=Number(idea);save();render();}
  else if ('adopt' in b.dataset) {
    const result=session.ideas.find(item=>item.id===b.dataset.adopt);
    if(!result)return;
    if(!api.getArtifact('team','workshop-idea-'+result.id))saveArtifact('workshop-idea-'+result.id,result.title,ideaText(result));
    session.researched ||= [];
    if(!session.researched.includes(result.id)){
      const existing=api.getArtifact('team','workshop-linked-research');
      const line=`引用灵感：${result.title}\\n\\n${result.test}`.replaceAll('\\n','\n');
      saveArtifact('workshop-linked-research','研究笔记',existing?`${existing.text}\n\n${line}`:line);
    }
    if(!session.researched.includes(result.id))session.researched.push(result.id);
    session.adopted=result.id;save();render();
    controls.select('workshop-linked-research');
    camera.focus(viewport.querySelector('[data-move="workshop-linked-research"]'));
  } else if (file){
    controls.select(file);
    const f=getFiles().find(x=>x.id===file);
    if(Number(version)!==f.versions.at(-1).v) controls.preview(file,version);
  } else if(taskId) editTask(taskId,b.textContent.replace(/^＋\s*/,'').trim());
});
function inlineEdit(element,id,event,history) {
  const key=history?.dataset.historyCard;
  const [fileId,version]=key?JSON.parse(key):[id];
  const file=getFiles().find(item=>item.id===fileId);
  if(!file||element.isContentEditable)return;
  const field=element.dataset.inline;
  const entry=key?file.versions.find(item=>item.v===version):file.versions.at(-1);
  const card=key&&(session.historyCards[key]??={});
  const initialName=card?.copy?.name??entry.name??file.name;
  const source=card?.copy?.text??entry.text;
  const summary=field==='text'&&element.closest('.wb-sticky')&&source.match(ideaSummary);
  const position=event&&document.caretPositionFromPoint?.(event.clientX,event.clientY);
  const hit=position?null:event&&document.caretRangeFromPoint?.(event.clientX,event.clientY);
  const node=position?.offsetNode||hit?.startContainer;
  event?.preventDefault();
  element.contentEditable='plaintext-only';
  element.setAttribute('role','textbox');
  element.setAttribute('aria-label',field==='name'?'编辑标题':'编辑正文');
  element.setAttribute('aria-multiline',String(field==='text'));
  editing=element;
  element.focus({preventScroll:true});
  const caret=document.createRange();
  caret.selectNodeContents(element);
  caret.collapse(false);
  if(node&&element.contains(node)){
    caret.setStart(node,position?.offset??hit.startOffset);
    caret.collapse(true);
  }
  const selection=window.getSelection();
  selection.removeAllRanges();
  selection.addRange(caret);
  const saveText=()=>{
    const value=element.innerText;
    const text=field==='name'?value.trim()||initialName:value;
    if(card){
      const original=field==='name'?initialName:source;
      if(text!==original||card.copy){
        card.copy={name:initialName,text:source,...card.copy,[field]:text};
        history.querySelector('[data-history-status]').textContent='编辑副本';
        save();
      }
    }else controls.draft(id,{[field]:summary?source.replace(ideaSummary,()=>text):text});
    fileSignature=JSON.stringify(getFiles());
    return text;
  };
  element.oninput=event=>{
    if(!event.isComposing)saveText();
    layout.repaint();
  };
  element.oncompositionend=saveText;
  element.onblur=()=>{
    const text=saveText();
    editing=null;
    element.removeAttribute('contenteditable');
    element.removeAttribute('role');
    element.removeAttribute('aria-label');
    element.removeAttribute('aria-multiline');
    element.oninput=element.onkeydown=element.oncompositionend=element.onblur=null;
    if(field==='name'&&element.textContent!==text)element.textContent=text;
    const front=element.closest('.wb-front');
    if(front){
      const draft=file.versions.at(-1);
      front.setAttribute('aria-label',file.name+' v'+draft.v);
      const version=front.querySelector('.wb-version');
      if(version){
        version.querySelector('i').textContent=draft.by?.[0]||'同';
        version.lastChild.textContent=draft.by+' · v'+draft.v;
      }
      front.parentElement.querySelector('.wb-by span').textContent=draft.by;
    }
    layout.repaint();
  };
  element.onkeydown=event=>{
    event.stopPropagation();
    if(event.isComposing||event.keyCode===229)return;
    if(event.key==='Escape'||event.key==='Enter'&&(field==='name'||event.ctrlKey||event.metaKey)){
      event.preventDefault();
      element.blur();
    }
  };
  layout.repaint();
}
viewport.addEventListener('keydown',event=>{
  if(event.key!=='Enter'||event.target.isContentEditable)return;
  const item=event.target;
  const id=item.dataset.file||item.dataset.agentId;
  const history=item.closest('[data-history-card]');
  const field=item.querySelector('[data-inline="text"]');
  if((!id&&!history)||!field||item.matches('.wb-old'))return;
  event.preventDefault();
  inlineEdit(field,id,null,history);
});
let fanInMotion=false;
let pendingFan;
async function toggleFan(id,open){
  if(fanInMotion){
    if(expandedStacks.has(id)!==open)pendingFan={id,open};
    return;
  }
  if(expandedStacks.has(id)===open)return;
  const selector=`.wb-stack[data-move="${CSS.escape(id)}"]`;
  const before=viewport.querySelector(selector);
  if(!before)return;
  fanInMotion=true;
  editing?.blur();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const anchor=before.querySelector('.wb-front').getBoundingClientRect();
  const backs=new Map([...before.querySelectorAll('.wb-old')].map(card=>[Number(card.dataset.version),card.getBoundingClientRect()]));
  const stages=()=>[...viewport.querySelectorAll('[data-stage-key]')];
  const stageLeft=new Map(stages().map(stage=>[stage.dataset.stageKey,stage.getBoundingClientRect().left]));
  const {zoom}=camera.snapshot();
  function repaintDuring(animations){
    if(!animations.length)return Promise.resolve();
    let frame;
    const update=()=>{layout.repaint();frame=requestAnimationFrame(update);};
    frame=requestAnimationFrame(update);
    return Promise.allSettled(animations.map(animation=>animation.finished)).finally(()=>{
      cancelAnimationFrame(frame);
      layout.repaint();
    });
  }
  function spread(stack,opening){
    if(reduced)return [];
    return [...stack.querySelectorAll('[data-fan-piece]')].slice(1).map((card,index)=>{
      const rect=card.getBoundingClientRect();
      const [,version]=JSON.parse(card.dataset.historyCard);
      const back=opening?backs.get(version):null;
      const x=((back?.left??anchor.left)-rect.left)/zoom+(back?0:index%2?-10:12);
      const y=((back?.top??anchor.top)-rect.top)/zoom-(back?0:index%2?28:16);
      const folded={transform:`translate(${x}px,${y}px) rotate(${index%2?-5:5}deg) scale(.98)`,opacity:.94};
      const laid={transform:'translate(0,0) rotate(0) scale(1)',opacity:1};
      return card.animate(opening?[folded,laid]:[laid,folded],{duration:opening?440:290,delay:Math.min(index,6)*(opening?23:11),easing:'cubic-bezier(.22,.75,.2,1)',fill:'both'});
    });
  }
  try{
    if(!open){
      before.classList.add('wb-merging');
      await repaintDuring(spread(before,false));
      expandedStacks.delete(id);
      for(const [key,card] of Object.entries(session.historyCards)){
        if(JSON.parse(key)[0]===id)delete card.point;
      }
      save();
    }else expandedStacks.add(id);
    render();
    const after=viewport.querySelector(selector);
    if(!after)return;
    const animations=open?spread(after,true):[];
    if(!reduced)for(const stage of stages()){
      const left=stageLeft.get(stage.dataset.stageKey);
      if(left===undefined)continue;
      const dx=(left-stage.getBoundingClientRect().left)/zoom;
      if(Math.abs(dx)>1)animations.push(stage.animate([{transform:`translateX(${dx}px)`},{transform:'translateX(0)'}],{duration:open?440:290,easing:'cubic-bezier(.22,.75,.2,1)'}));
    }
    if(open)camera.frameObject(after);
    await repaintDuring(animations);
    animations.forEach(animation=>animation.cancel());
    layout.repaint();
    after.querySelector(open?'.wb-merge':'.wb-old')?.focus({preventScroll:true});
  }finally{
    fanInMotion=false;
    if(pendingFan){
      const next=pendingFan;
      pendingFan=null;
      toggleFan(next.id,next.open);
    }
  }
}
let historyDrag;
viewport.addEventListener('pointerdown',event=>{
  if(event.button!==0||viewport.matches('.wb-pan,.wb-hand-mode'))return;
  const old=event.target.closest('.wb-old');
  const grip=event.target.closest('.wb-history-grip');
  if(!old&&(!grip||event.target.closest('button,[data-fan-piece]')))return;
  editing?.blur();
  const card=grip?.closest('[data-history-card]');
  const key=card?.dataset.historyCard||historyKey(old.dataset.file,old.dataset.version);
  const [id,number]=JSON.parse(key);
  const file=getFiles().find(item=>item.id===id);
  const version=file?.versions.find(item=>item.v===number);
  const target=viewport.querySelector(`.wb-front[data-file="${CSS.escape(id)}"]`);
  if(!version)return;
  const origin=boardPoint(event.clientX,event.clientY);
  const rect=(card||old).getBoundingClientRect();
  const start=boardPoint(rect.left,rect.top);
  historyDrag={pointer:event.pointerId,origin,start,card,old,key,file,version,target};
  event.stopImmediatePropagation();
},true);
viewport.addEventListener('pointermove',event=>{
  const drag=historyDrag;
  if(!drag||event.pointerId!==drag.pointer)return;
  const point=boardPoint(event.clientX,event.clientY);
  const dx=point.x-drag.origin.x,dy=point.y-drag.origin.y;
  if(!drag.active){
    if(Math.hypot(dx,dy)*camera.snapshot().zoom<5)return;
    drag.active=true;
    if(!drag.card){
      const board=viewport.querySelector('.wb-board');
      drag.card=board.querySelector(`[data-history-card="${CSS.escape(drag.key)}"][data-move]`);
      if(!drag.card){
        board.insertAdjacentHTML('beforeend',historyCard(drag.file,drag.version,drag.start));
        drag.card=board.lastElementChild;
      }
      drag.old.hidden=true;
    }
    viewport.setPointerCapture(event.pointerId);
    drag.card.classList.add('wb-history-dragging');
  }
  drag.point={x:drag.start.x+dx,y:drag.start.y+dy};
  Object.assign(drag.card.style,{left:drag.point.x+'px',top:drag.point.y+'px'});
  const box=drag.target?.getBoundingClientRect();
  if(!box)return;
  const near=16;
  const sheet=drag.card.getBoundingClientRect();
  drag.docking=event.clientX>=box.left-near&&event.clientX<=box.right+near&&event.clientY>=box.top-near&&event.clientY<=box.bottom+near;
  if(!drag.docking&&drag.point){
    drag.docking=Math.abs(sheet.left-box.left)<near&&Math.abs(sheet.top-box.top)<near;
  }
  drag.target.classList.toggle('wb-docking',drag.docking);
});
function finishHistoryDrag(event,cancel=false){
  const drag=historyDrag;
  if(!drag||event.pointerId!==drag.pointer)return;
  historyDrag=null;
  if(!drag.active){
    if(!cancel&&drag.old&&event.target.closest('.wb-old')===drag.old)toggleFan(drag.file.id,true);
    return;
  }
  if(viewport.hasPointerCapture(event.pointerId))viewport.releasePointerCapture(event.pointerId);
  if(!cancel){
    const card=session.historyCards[drag.key]??={};
    if(drag.docking)delete card.point;
    else card.point=drag.point;
    save();
  }
  render();
}
viewport.addEventListener('pointerup',event=>finishHistoryDrag(event));
viewport.addEventListener('pointercancel',event=>finishHistoryDrag(event,true));
document.addEventListener('click',e=>{

  const action=e.target.closest('.zoom button')?.dataset.action;
  if(!['zoom-in','zoom-out','fit'].includes(action))return;
  e.stopImmediatePropagation();
  if(action==='fit')camera.fit();
  else camera.zoomAt(action==='zoom-in'?1.2:1/1.2);
},true);
const layout=installLayout(viewport,{positions:session.positions,save,select:ids=>controls.selectMany(ids),camera});
document.addEventListener('morrow:open-history',event=>{
  const {id,version}=event.detail;
  const current=viewport.querySelector(`.wb-front[data-file="${CSS.escape(id)}"]`);
  openHistory(id,version,current?.getBoundingClientRect());
  camera.focus(viewport.querySelector(`[data-history-card="${CSS.escape(historyKey(id,version))}"]`));
});
const undoButton=document.createElement('button');
undoButton.textContent='↶';
undoButton.title='撤销上一次移动';
undoButton.setAttribute('aria-label','撤销上一次移动');
undoButton.className='wb-undo';
const handButton=document.createElement('button');
handButton.textContent='平移';
handButton.title='拖动画布（空格）';
handButton.className='wb-undo wb-hand';
handButton.setAttribute('aria-pressed','false');
handButton.onclick=()=>{const active=layout.toggleHand();handButton.setAttribute('aria-pressed',String(active));handButton.textContent=active?'切回选择':'平移';};
document.querySelector('.tool-shelf [data-action=select]').addEventListener('click',event=>{

  event.stopPropagation();
  if(handButton.getAttribute('aria-pressed')==='true')handButton.click();
});
const canvasControls=document.createElement('div');
canvasControls.className='wb-canvas-controls';
canvas.append(canvasControls);
canvasControls.append(handButton);

undoButton.onclick=()=>layout.undo();
canvasControls.append(undoButton);
css.addEventListener('load',()=>{layout.apply();camera.fit(true);}, {once:true});
if (new URLSearchParams(location.search).has('workshop')) api.openProject('team');
document.addEventListener('morrow:stage-focus',e=>{
  if(overview){overview=false;render();}
  camera.focus(viewport.querySelector(`[data-stage-key="stage-${CSS.escape(e.detail==='brainstorm'?'brain':e.detail)}"]`));
});
document.addEventListener('morrow:locate',e=>requestAnimationFrame(()=>camera.focus(viewport.querySelector(`[data-file="${CSS.escape(e.detail)}"].wb-front,[data-agent-id="${CSS.escape(e.detail)}"]`))));
controls.ensureConcept();
if(!session.ideas.length&&!session.round){
  const space=samples[5], earth=samples[12];
  const sources=[space,earth];
  session.ideas=[
    {id:'example-audio-letter',title:'把家里的声音寄到月球',text:'用一段 30 秒的厨房声或问候，做成睡前能单键播放的声音家书。',mechanism:'独处舱位 × 收音机的单键操作',test:'比较家人语音和日常环境声，记录体验者愿意再次播放哪一种。',sources,note:'课堂示例 · 待验证'},
    {id:'example-quiet-window',title:'给独处留一盏灯',text:'用桌灯的亮暗标记可打扰时间。交接班后，驻留者可以自己设定独处时段。',mechanism:'轮班后的私人时间 × 家里的台灯',test:'用纸面原型检查同伴是否能读懂灯光状态。',sources:[space,samples[10]],note:'课堂示例 · 待验证'},
    {id:'example-morning-sound',title:'同一天的早晨',text:'家人各录一段晨间声音，月面驻留者在自己的早晨收听。',mechanism:'月面昼夜差异 × 日常电台',test:'比较固定播放与自行选择时段的体验。',sources:[samples[9],earth],note:'课堂示例 · 待验证'}
  ];
  for(const idea of session.ideas)saveArtifact('workshop-idea-'+idea.id,idea.title,ideaText(idea));
  save();
}
render();
new ResizeObserver(()=>{if(!camera.initialized())camera.fit(true);}).observe(viewport);
new MutationObserver(()=>{
  if(renderedProject!==(overview&&controls.isWorkshop()?'team-overview':api.getProjectId()) || (!editing&&JSON.stringify(getFiles())!==fileSignature))render();
  else camera.paint();
}).observe(document.querySelector('#objects'),{childList:true});
