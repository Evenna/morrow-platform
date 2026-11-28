import {queueWorkspaceSync} from './student-sync.js?v=1';
import {uid,latest} from './model.js?v=canvas-5';

const stages=[
  ['brainstorm','灵感碰撞','选一条太空处境和一条地球线索，生成多个设计方向。','workshop-idea-'],
  ['research','研究探索','写清用户、情境、研究来源和验证计划。','research'],
  ['concept','概念发展','提交概念草案和原型验证方案。','workshop-concept'],
  ['delivery','制作与交付','选择海报、网页或其他项目成果。','poster']
];
const workshopName='太空未来设计训练营';
const classroomCode='SPACE';
const classKey='morrow-student-class-v1';
const notebook=[
  {id:'v1',kind:'video',name:'短讲视频：月球环境与人文想象',meta:'08:40',dur:'08:40'},
  {id:'v2',kind:'pdf',name:'讲义：月面驻留与通信基础',meta:'PDF · 2.4 MB'},
  {id:'v3',kind:'case',name:'案例研究：月面基站设计实践',meta:'文章 · 6 页'},
  {id:'v4',kind:'read',name:'阅读：从两条线索开始',meta:'文章 · 5 分钟'},
  {id:'v5',kind:'read',name:'延伸阅读：未来生活方式想象',meta:'文章 · 7 分钟'}
];

export function installStudentPages({state,getProject,getProjectId,openProject,preview,dialog,close,persist,download,author,toast,escape:esc,art}){
  const host=document.createElement('section');
  host.className='student-page';
  host.hidden=true;
  host.setAttribute('aria-label','学生导航');
  const workspaceParts=[...document.querySelectorAll('.workspace > .topbar,.workspace > .work-area')];
  function hide(){
    host.hidden=true;document.documentElement.classList.remove('student-mode');
    workspaceParts.forEach(el=>el.inert=false);
    const audio=host.querySelector('audio');if(audio)audio.pause();
  }
  document.querySelector('.workspace').append(host);
  let joined=localStorage.getItem(classKey)==='joined';
  const covers={team:'moon',personal:'culture',campus:'campus'};
  if(!state.projects.campus){
    state.projects.campus={name:'校园共享工具箱',team:false,uploads:[],threads:[],events:[],submissions:[],files:[
      {id:'campus-brief',name:'校园共享工具箱 · 项目构想',type:'note',by:'我',x:120,y:80,versions:[{v:1,by:'我',text:'借用一件工具，从找到它开始。\n\n为校园社团设计一份共享工具目录。\n标明物品位置、可用时间和归还方式。'}]}
    ]};
  }
  const p=()=>state.projects[getProjectId()]||state.projects.team;
  const files=()=>p().files.filter(f=>!f.hiddenFromCanvas);
  const cover=(id)=>covers[id]?`<img src="assets/project-${covers[id]}.jpg" alt="">`:'<div class="project-cover-empty">新项目</div>';
  const thumb=(f)=>{
    const v=latest(f), text=(v.text||'').replace(/\n+/g,' ').trim();
    if(f.type==='poster')return `<div class="art-thumb t-poster"><img src="assets/lunar-letter-poster.jpg" alt=""><span>月球上的<br>一封家书</span></div>`;
    if(f.type==='web')return `<div class="art-thumb t-web"><img src="assets/lunar-audio-prototype.jpg" alt=""><i></i></div>`;
    if(f.type==='film')return `<div class="art-thumb t-film"><span>${esc(f.name)}</span><small>短片 · 01:20</small></div>`;
    return `<div class="art-thumb t-note"><strong>${esc(f.name)}</strong><small>${esc(text.slice(0,120))}</small></div>`;
  };
  const teamMembers=`<span class="avatar-row"><img src="assets/project-moon.jpg" alt="林可"><img src="assets/project-culture.jpg" alt="王适"><img src="assets/project-campus.jpg" alt="陈知遥"></span>`;
  const projectTiles=(teamOnly,all=false)=>Object.entries(state.projects).filter(([,pr])=>!teamOnly||pr.team)
    .sort(([a],[b])=>Number(Boolean(covers[b]))-Number(Boolean(covers[a])))
    .slice(0,all?Infinity:3).map(([id,pr])=>{
    const recent=pr.files.filter(f=>!f.hiddenFromCanvas).at(-1);
    return `<button class="project-cover" data-project-overview data-student-project="${esc(id)}">${cover(id)}<strong>${esc(pr.name)}</strong><small>${pr.team?'团队项目':'个人项目'}${recent?' · '+esc(latest(recent).by):''}</small><span>${recent?'v'+latest(recent).v+' · 继续工作':'打开画布'}</span><i aria-hidden="true">→</i></button>`;
  }).join('');
  const button=(page,label,attrs='')=>`<button data-student-page="${page}" ${attrs}>${label}</button>`;
  const stageOf=()=>{const done=state.projects.team.submissions.map(r=>r.stage);return stages.find(s=>!done.includes(s[0]))||stages.at(-1)};
  const stageIndex=(id)=>stages.findIndex(s=>s[0]===id);

  /* ---------- home / teams ---------- */
  function homePage(page){
    const title=page==='teams'?'团队空间':'继续你的创作';
    const current=state.projects.team;
    const recent=Object.entries(state.projects).flatMap(([id,pr])=>pr.events.slice(0,1).map(e=>({id,...e}))).slice(0,3);
    const cur=stageOf();
    if(page==='teams'){
      const rows=Object.entries(state.projects).filter(([,pr])=>pr.team).map(([id,pr])=>{
        const last=pr.events[0];
        return `<article class="team-row"><button class="team-row-cover" data-student-project="${esc(id)}" data-project-overview>${cover(id)}</button>
          <div><h3>${esc(pr.name)}</h3><p>${workshopName} · ${esc(cur[1])}阶段</p>
          <div class="team-row-members">${teamMembers}<span>林可 组长 · 王适 视觉设计 · 陈知遥 内容策划</span></div>
          <small>作品 ${pr.files.filter(f=>!f.hiddenFromCanvas).length} 件 · 最近编辑 ${esc(pr.files.filter(f=>!f.hiddenFromCanvas).at(-1)?.name||'—')} v${pr.files.filter(f=>!f.hiddenFromCanvas).at(-1)?latest(pr.files.filter(f=>!f.hiddenFromCanvas).at(-1)).v:1}${last?' · '+esc(last.by)+' '+esc(last.time):''}</small></div>
          <button class="team-row-go" data-student-project="${esc(id)}" aria-label="进入 ${esc(pr.name)}">→</button></article>`;
      }).join('');
      const drafts=Object.entries(state.projects).filter(([,pr])=>!pr.team).map(([id,pr])=>`<button class="draft-row" data-student-project="${esc(id)}">${cover(id)}<span><strong>${esc(pr.name)}</strong><small>最后修改：${esc(pr.events[0]?.time||'示例')}</small></span><span class="share-link" data-student-share="${esc(id)}">分享到团队…</span></button>`).join('');
      return `<h1 tabindex="-1">团队空间</h1><p class="page-sub">和同学一起推进的项目</p>
        <div class="page-actions"><button data-student-join>加入项目</button><button class="student-primary" data-student-page="create">新建团队项目</button></div>
        <div class="team-rows">${rows}</div>
        <section class="draft-block"><h2>我的个人草稿</h2><p class="hint">个人草稿只有你能看到，选择后才会分享到团队</p><div class="draft-rows">${drafts||'<p class="hint">还没有个人草稿。</p>'}</div></section>`;
    }
    return `<section class="student-welcome"><div><div class="student-greeting"><i>${esc(author()[0])}</i>${esc(author())}，你好</div><h1 tabindex="-1">${title}</h1><p>推进项目、与团队协作，把想法变成作品。</p></div><button class="student-class-summary" data-student-page="workshop"><strong>我的课堂　›</strong><span>${workshopName}</span><small>付老师 · 四个阶段 · 进行中</small></button></section>
      <div class="student-rule"><h2>继续工作</h2>${page==='space'&&Object.keys(state.projects).length>3?button('all-projects','查看我的项目　›'):''}</div><div class="project-cover-grid">${projectTiles(page==='teams',page!=='space')}</div>
      <div class="student-home-bottom"><section><h2>最近更新</h2>${recent.length?recent.map(e=>`<button class="student-update" data-student-project="${esc(e.id)}"><strong>${esc(e.text)}</strong><small>${esc(e.by)} · ${esc(e.time)}</small></button>`).join(''):`<button class="student-update" data-student-project="team">${cover('team')}<span><strong>${esc(current.name)}</strong><small>研究、概念与交付示例</small></span></button>`}</section><section><h2>待处理</h2><button class="student-update" data-student-page="submit:${cur[0]}"><span><strong>教师反馈 · ${esc(cur[1])}</strong><small>${workshopName}</small></span><span>›</span></button><button class="student-update" data-student-page="tasks"><span><strong>查看阶段任务</strong><small>四个阶段 · ${esc(cur[1])}进行中</small></span><span>›</span></button></section></div>`;
  }

  /* ---------- classroom ---------- */
  function classPage(){
    const submitted=state.projects.team.submissions;
    const pending=stageOf();
    return `<section class="class-hero"><div><h1 tabindex="-1">${workshopName}</h1><p>付老师 · ${joined?'已加入':'示例课堂'}</p><p>从月面处境和地球日常出发，完成可展示的设计作品。</p></div></section>
      <div class="class-progress">${stages.map(([id,name],i)=>`<button data-student-page="stage:${id}"><i>${submitted.some(r=>r.stage===id)?'✓':i+1}</i>${name}</button>`).join('')}</div>
      <div class="class-columns"><section><h2>当前任务 · ${pending[1]}</h2><p>${pending[2]}</p><button class="student-primary" data-student-page="stage:${pending[0]}">查看阶段任务</button><div class="student-actions">${button('tasks','全部阶段')}${button('records','提交记录与反馈')}</div></section><section><a class="class-course-cover" data-student-page="course"><img src="assets/lunar-audio-prototype.jpg" alt=""><span>▷</span></a><h2>课程与资料</h2><p>月面驻留 · 声音家书设计示例</p>${button('course','进入课程阅读　›')}</section><section><h2>我的团队</h2><p>林可 · 王适 · 陈知遥</p><button class="student-primary" data-student-project="team">进入团队创作空间 ↗</button><div class="student-actions">${button('join','使用课堂码加入')}</div></section></div>`;
  }

  function stagePage(id){
    const stage=stages.find(s=>s[0]===id)||stages[0], idx=stageIndex(stage[0]);
    const done=state.projects.team.submissions.some(r=>r.stage===stage[0]);
    const need=[['概念草案',stage[0]==='concept'?'workshop-concept':'research'],['海报初稿','poster'],['研究笔记','research']];
    const picked=need.map(([label,prefix])=>{
      const f=files().find(x=>x.id.startsWith(prefix));
      return `<li><span class="req-icon">▤</span><span><strong>${label}</strong><small>${f?esc(f.name):'尚未选择作品'}</small></span><span class="req-state">${f?'已选 v'+latest(f).v:'未选择'}</span><button data-student-page="submit:${stage[0]}">${f?'更换版本':'选择版本'}</button></li>`;
    }).join('');
    return `<button class="back-link" data-student-page="workshop">‹ 返回课堂</button><div class="stage-head"><h1 tabindex="-1">${stage[1]}</h1><span class="tag">${done?'已提交':'进行中'}</span><span class="hint">截止 11月20日 示例</span></div>
      <div class="stage-grid"><div>
        <h2>老师的要求</h2><div class="teacher-note"><img src="assets/project-moon.jpg" alt="付老师"><div><strong>付老师</strong><small>课程导师</small><p>${stage[2]}请聚焦用户与场景，写清问题与机会点，输出完整的阶段方案，为后续制作与交付做好准备。</p></div></div>
        <h2>必交成果</h2><ul class="req-list">${picked}</ul>
        <h2>通过规则</h2><p class="hint">教师审核通过后进入下一阶段，未通过可继续探索；提交会保存版本快照，不影响画布编辑。</p>
        <div class="page-actions"><button class="student-primary" data-student-project="team" data-stage-focus="${stage[0]}">进入团队项目</button><button data-student-page="submit:${stage[0]}">选择版本并提交</button></div>
      </div><aside class="stage-side">
        <h3>阶段进度</h3><ol class="stage-steps">${stages.map(([sid,name],i)=>`<li ${sid===stage[0]?'aria-current="step"':''}><i>${i+1}</i><span><strong>${name}</strong><small>${i<idx?'已完成':sid===stage[0]?(done?'已提交':'进行中'):'待开始'}</small></span></li>`).join('')}</ol>
        <h3>参考资料</h3><button class="resource-row" data-student-page="course"><span class="res-doc">PDF</span><span><strong>阶段讲义（示例）</strong><small>PDF · 2.1 MB</small></span><span>↓</span></button>
        <button class="resource-row" data-student-page="course"><span class="res-doc">▷</span><span><strong>优秀案例解析</strong><small>视频 · 18:24</small></span><span>▷</span></button>
      </aside></div>`;
  }

  /* ---------- submission & feedback ---------- */
  function submitPage(stageId){
    const stage=stages.find(s=>s[0]===stageId)||stageOf();
    const list=files();
    const rows=list.map(f=>`<li><label><input type="checkbox" name="file" value="${esc(f.id)}" ${f.id.startsWith(stage[3])?'checked':''}> ${esc(f.name)}</label><select name="version-${esc(f.id)}" aria-label="${esc(f.name)}版本">${[...f.versions].reverse().map(v=>`<option value="${v.v}">v${v.v} · ${esc(v.by)}${v===latest(f)?'（当前稿）':''}</option>`).join('')}</select></li>`).join('');
    const record=[...state.projects.team.submissions].reverse().find(r=>r.stage===stage[0]);
    const feedback=record?`<div class="feedback-card"><div class="feedback-head"><img src="assets/project-moon.jpg" alt="付老师"><div><strong>付老师</strong><small>${esc(record.time)}</small></div><span class="tag warn">需要修改</span></div><p>${esc(record.feedback||'整体方向清晰。建议把「情境—问题—机会点」写得更具体，并补一句可行性判断。')}</p><p class="hint">右侧建议只针对提交快照，不改变你在画布上的编辑。</p></div>`:`<div class="feedback-card empty"><p class="hint">提交后，教师的意见会出现在这里。</p></div>`;
    return `<button class="back-link" data-student-page="stage:${stage[0]}">‹ 返回阶段任务</button><div class="stage-head"><h1 tabindex="-1">阶段成果 / ${stage[1]}</h1><span class="tag">${record?'已提交':'待提交'}</span></div>
      <div class="submit-grid"><aside class="stage-side"><h3>阶段流程</h3><ol class="stage-steps">${stages.map(([sid,name],i)=>`<li ${sid===stage[0]?'aria-current="step"':''}><i>${i+1}</i><span><strong>${name}</strong><small>${sid===stage[0]?'当前':'—'}</small></span></li>`).join('')}</ol></aside>
      <div><h2>本阶段需提交</h2><p class="hint">勾选要提交的作品，并为每件作品固定版本。</p>
        <form id="student-submit"><ul class="submit-list">${rows}</ul><p class="hint">提交后保存快照，团队成员和老师会收到通知。</p><p role="status"></p><button class="student-primary">提交选定版本</button><button type="button" class="ghost" data-student-page="records">查看提交记录</button></form>
        ${record?`<h2>上次提交</h2><div class="snapshot-row">${record.files.map(({version:v})=>`<article><strong>${esc(v.name)}</strong><small>v${v.v} · ${esc(record.by)} · ${esc(record.time)}</small></article>`).join('')}</div>`:''}
      </div>
      <div><h2>教师反馈</h2>${feedback}</div></div>`;
  }

  /* ---------- course reader ---------- */
  function coursePage(){
    const active=host.dataset.note||'v1';
    const cur=notebook.find(n=>n.id===active)||notebook[3];
    const outline=notebook.map(n=>`<button data-student-note="${n.id}" ${n.id===active?'aria-current="true"':''}><i>${n.kind==='video'?'▷':n.kind==='pdf'?'PDF':n.kind==='case'?'▤':'✎'}</i><span><strong>${n.name}</strong><small>${n.meta}</small></span></button>`).join('');
    const body=cur.kind==='video'
      ? `<div class="player"><img src="assets/lunar-audio-prototype.jpg" alt="课程视频"><button class="play" data-student-audio aria-label="播放短讲">▶</button><div class="player-bar"><span class="player-progress"></span></div><small>03:12 / 08:40</small></div><h2>短讲：月球环境与人文想象</h2><p>先看两件事：月面驻留者的真实作息，以及他们在长距离分离中如何维持与地球的联系。</p>`
      : `<h2 style="font-family:'Songti SC',serif;font-size:30px;margin:6px 0">${cur.name.split('：').at(-1)}</h2><p class="hint">付老师 · 更新于 01月18日 14:27</p>
        <p>当我们试着理解月球上的生活与设计，有两条彼此交织的线索值得同时关注：一条是人类对未知环境的适应与生存策略，另一条是文化与情感如何在极端环境中延续和生长。</p>
        <p>前者关乎科学与工程，讨论如何在资源有限、环境严苛的月面建立可持续的系统；后者关乎意义与归属，探寻人在遥远之地如何保持与他人、与地球、与自己的连接。</p>
        <p><mark>优秀的设计，往往发生在这两条线索的交汇处：既解决现实问题，又回应深层需求。</mark></p>
        <button class="inline-cite" data-student-cite="这段引用已放进画布">↳ 引用到项目</button>
        <p>在接下来的学习中，我们将围绕这两条线索展开研究与设计实践。</p>`;
    return `<button class="back-link" data-student-page="workshop">‹ 返回课堂</button><div class="reader-grid">
      <aside><h3>课程目录</h3>${outline}</aside>
      <main class="reader-main">${body}</main>
      <aside class="excerpts"><h3>我的摘录</h3>
        <article><span>03:45</span><p>设计不仅是形式的塑造，也是对极端环境中人类体验的回应。</p><button data-student-cite="摘录已放到画布">放到画布 →</button></article>
        <article><span>04:32</span><p>在资源有限的前提下，设计需要优先考虑可持续性、可维护性与多功能性。</p><button data-student-cite="摘录已放到画布">放到画布 →</button></article>
        <button class="ghost" data-student-cite="本节资料已引用到项目">把这节资料引用到项目</button>
      </aside></div>`;
  }

  /* ---------- portfolio / showcase ---------- */
  function portfolioPage(){
    const filter=host.dataset.folio||'all';
    const kinds=[['all','全部'],['poster','海报'],['web','网页'],['note','笔记'],['film','视频'],['model','模型']];
    const groups=Object.entries(state.projects).map(([id,pr])=>{
      const items=pr.files.filter(f=>!f.hiddenFromCanvas&&(filter==='all'||f.type===filter));
      if(!items.length)return '';
      return `<section class="folio-group"><h2>${esc(pr.name)}</h2><div class="folio-grid">${items.map(f=>`<button class="folio-item" data-student-project="${esc(id)}" data-student-artifact="${esc(f.id)}">${thumb(f)}<span><strong>${esc(f.name)}</strong><em>v${latest(f).v}</em></span><small>${pr.team?'我主笔 · 与王适合作':'个人作品'} · ${esc(latest(f).by)}</small></button>`).join('')}</div></section>`;
    }).join('');
    return `<h1 tabindex="-1">作品档案</h1><p class="page-sub">跨项目积累的作品与个人贡献</p>
      <div class="folio-toolbar"><nav>${kinds.map(([id,label])=>`<button data-student-folio="${id}" ${id===filter?'aria-current="true"':''}>${label}</button>`).join('')}</nav><div class="page-actions"><button data-action="export">导出</button><button class="student-primary" data-student-page="showcase">创建项目展示页</button></div></div>
      <div class="folio-layout"><div>${groups||'<p class="hint">还没有符合条件的作品。</p>'}</div>
        <aside><h3>我的贡献</h3><ul class="contrib"><li><strong>主笔 4 件 · 参与 3 件</strong><small>示例</small></li><li><strong>持续输出核心创意与执行</strong><small>研究 · 概念 · 视觉</small></li></ul><h3>近期被采纳的版本</h3><ul class="adopted">${files().slice(0,3).map(f=>`<li><button data-student-project="${esc(getProjectId())}" data-student-artifact="${esc(f.id)}">${thumb(f)}<span><strong>${esc(f.name)} v${latest(f).v}</strong><small>${esc(p().name)} · ${esc(latest(f).by)}</small></span></button></li>`).join('')}</ul></aside></div>`;
  }

  function showcasePage(){
    const list=files();
    const chosen=state.showcase?.ids||list.slice(0,3).map(f=>f.id);
    return `<button class="back-link" data-student-page="portfolio">‹ 返回作品档案</button>
      <div class="showcase-top"><span class="hint">发布前请确认范围 · 团队内容不会自动公开</span><div class="page-actions"><button data-student-publish="private">仅团队可见</button><button data-student-publish="preview">预览</button><button class="student-primary" data-student-publish="publish">发布展示页</button></div></div>
      <div class="showcase-grid"><aside><h3>选择作品与版本</h3><p class="hint">拖动可调整展示顺序，已选 ${chosen.length} 项</p>
        ${list.map(f=>`<div class="showcase-pick"><label><input type="checkbox" data-showcase-pick="${esc(f.id)}" ${chosen.includes(f.id)?'checked':''}> <span>${esc(f.name)}</span></label><small>v${latest(f).v} 采用稿</small></div>`).join('')}
        <p class="hint">支持展示 2–10 个作品</p></aside>
        <div class="showcase-preview"><header><h2>${esc(p().name)}</h2><p>A Letter from the Moon</p></header>
          <div class="showcase-hero">${cover(getProjectId())}</div>
          <p class="showcase-intro" contenteditable="true">人类第一次仰望月球，我们想知道那里有什么；<br>当我们走近月球，我们开始想念地球。<br>这是一封写给家人的信，也是写给未来的备忘。</p>
          <div class="showcase-row">${chosen.slice(0,2).map(id=>{const f=list.find(x=>x.id===id);return f?`<article>${thumb(f)}<strong>${esc(f.name)}</strong><small>v${latest(f).v} 采用稿</small></article>`:''}).join('')}</div>
          <footer><strong>团队</strong>${teamMembers}<span>林可 视觉设计 · 王适 交互设计 · 陈知遥 研究内容</span></footer>
        </div></div>`;
  }

  /* ---------- notification drawer & credits ---------- */
  function drawer(kind){
    const box=host.querySelector('.student-drawer');
    if(box&&box.dataset.kind===kind){box.remove();return;}
    if(box)box.remove();
    const read=JSON.parse(localStorage.getItem('morrow-notify-read')||'[]');
    const notes=[
      {id:'n1',by:'付老师',text:'给「概念草案 v2」留下反馈 · 需要修改',time:'10 分钟前',go:'submit:concept',who:'teacher'},
      {id:'n2',by:'王适',text:'修改了 月球家书海报 v3 → v4',time:'刚刚',go:'team',who:'wang'},
      {id:'n3',by:'陈知遥',text:'在 研究笔记 留言：想补充一些关于月面生活光照条件的观察',time:'11:26',go:'team',who:'chen'},
      {id:'n4',by:'林可',text:'上传了 月面生活访谈.pdf',time:'昨天 16:47',go:'team',who:'lin',divider:true}
    ];
    const html=kind==='notify'
      ? `<div class="drawer-head"><h2>通知与动态</h2><button data-student-drawer-close aria-label="关闭">✕</button></div>
         <nav class="drawer-tabs">${['全部','与我有关','教师反馈'].map((t,i)=>`<button ${i===0?'aria-current="true"':''}>${t}</button>`).join('')}</nav>
         <ul class="notify-list">${notes.map(n=>`<li class="${read.includes(n.id)?'':'unread'}"><i class="who ${n.who}"></i><div><p><strong>${n.by}</strong> ${esc(n.text)}</p><small>${n.time}</small><button data-student-page="${n.go}" class="locate">定位 →</button></div></li>`).join('')}</ul>
         <button class="drawer-foot" data-student-readall>全部标为已读</button>`
      : `<div class="drawer-head"><h2>创作额度</h2><button data-student-drawer-close aria-label="关闭">✕</button></div>
         <div class="credit-use"><span>本次将使用 · 班级额度</span><button class="ghost" data-student-credit-switch>更换</button></div>
         <div class="credit-row"><span>班级额度</span><small>剩余 1,240 点</small><i><b style="width:70%"></b></i></div>
         <div class="credit-row"><span>个人额度</span><small>剩余 80 点</small><i><b style="width:12%"></b></i></div>
         <h3>本次预计</h3><div class="credit-est"><span>生成视频分镜 · 约 120 点</span><span class="seg"><button aria-current="true">标准</button><button>高清</button></span></div>
         <h3>最近明细</h3><ul class="credit-log">${[['林可','生成视频分镜','-120','10:20'],['王适','扩写分镜脚本','-60','昨天 16:47'],['陈知遥','生成创意海报','-80','昨天 14:20'],['林可','生成研究图表','-40','01月18日']].map(([who,what,pt,time])=>`<li><i class="who"></i><div><strong>${who}</strong><small>${what}</small></div><span>${pt}</span><small>${time}</small></li>`).join('')}</ul>
         <p class="hint">不会自动使用个人额度 · 以上为示例数据，不产生真实消耗</p><button class="drawer-foot" data-student-page="credits">申请追加</button>`;
    box?box.remove():0;
    const el=document.createElement('aside');
    el.className='student-drawer';el.dataset.kind=kind;el.innerHTML=html;
    host.append(el);
  }

  /* ---------- router ---------- */
  function show(page){
    if(!page)page='space';
    if(page==='join'||page==='create'){openForm(page);return;}
    const [route,arg]=page.split(':');
    let title='',body='',area='home';
    if(route==='space'||route==='teams'||route==='all-projects'){
      body=homePage(route==='teams'?'teams':'space');area=route==='teams'?'teams':'home';
      if(route==='all-projects'){title='我的项目';body=`<h1 tabindex="-1">我的项目</h1><p class="page-sub">所有个人与团队项目</p><div class="page-actions"><button class="student-primary" data-student-page="create">新建项目</button></div><div class="project-cover-grid">${projectTiles(false,true)}</div>`;}
    }else if(route==='classes'||route==='workshop'){body=classPage();area='class';}
    else if(route==='stage'){title='阶段任务';body=stagePage(arg||stageOf()[0]);area='class';}
    else if(route==='submit'){title='阶段成果';body=submitPage(arg);area='class';}
    else if(route==='course'){title='课程资料';body=coursePage();area='class';}
    else if(route==='tasks'){
      title='阶段任务';area='class';
      const records=state.projects.team.submissions;
      body=`<h1 tabindex="-1">阶段任务</h1><div class="student-list">${stages.map(([id,name,desc])=>`<article><h3>${name}</h3><p>${desc}</p><div class="student-actions"><button data-student-page="stage:${id}">${records.some(r=>r.stage===id)?'再次提交':'查看阶段任务'}</button><button data-student-project="team" data-stage-focus="${id}">定位到画布</button></div></article>`).join('')}</div>`;
    }else if(route==='records'){
      title='提交记录与反馈';area='class';
      const records=state.projects.team.submissions;
      body=records.length?`<div class="student-list">${[...records].reverse().map((r,i)=>`<article><h3>${esc(stages.find(s=>s[0]===r.stage)?.[1]||r.stage||'阶段成果')}</h3><p>${esc(r.by)} · ${esc(r.time)} · ${esc(r.feedback?'已反馈':'待反馈')}</p><button data-student-record="${records.length-1-i}">查看提交快照</button>${r.feedback?`<p>${esc(r.feedback)}</p>`:''}</article>`).join('')}</div>`:'<p class="hint">提交阶段成果后，可以在这里回看当时的版本与教师反馈。</p>';
    }else if(route==='credits'){
      title='创作额度';area='home';
      const ledger=[['11/26','生图 4 张','−12','个人'],['11/25','视频片段 8 秒','−24','个人'],['11/25','生图 4 张','−12','团队'],['11/24','文案改写 3 次','−3','个人'],['11/22','生图 8 张','−24','团队']];
      body=`<h1 tabindex="-1">创作额度</h1><p class="page-sub">个人额度按账号计算，团队额度由队长分配</p>
        <div class="credits-grid">
          <article class="credit-card"><small>课堂额度</small><strong>1,240</strong><span>本月已用 260 · 12月1日重置</span><div class="credit-bar"><i style="width:17%"></i></div></article>
          <article class="credit-card"><small>个人额度</small><strong>80</strong><span>不随课堂额度变化 · 队长王适可分配</span><div class="credit-bar"><i style="width:8%"></i></div></article>
        </div>
        <div class="credit-cols"><section><h2>最近消耗</h2><table class="credit-ledger"><thead><tr><th>时间</th><th>用途</th><th>消耗</th><th>来源</th></tr></thead><tbody>${ledger.map(r=>`<tr>${r.map((c,i)=>`<td${i===2?' class="num"':''}>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></section>
        <aside><h3>额度不够了？</h3><p class="hint">课程内的阶段任务优先使用课堂额度，不会扣个人额度。</p><button class="student-primary" data-student-ask>申请追加额度</button><button class="ghost" data-student-page="workshop">查看课堂额度说明</button></aside></div>`;
    }else if(route==='portfolio'){title='作品档案';body=portfolioPage();area='folio';}
    else if(route==='showcase'){title='项目展示页';body=showcasePage();area='folio';}
    host.hidden=false;document.documentElement.classList.add('student-mode');
    workspaceParts.forEach(el=>el.inert=true);
    const nav=[['space','▱','我的项目'],['teams','♧','团队空间'],['classes','▤','我的课堂'],['portfolio','▧','作品档案']];
    const current=area==='home'?'space':area==='teams'?'teams':area==='class'?'classes':area==='folio'?'portfolio':'';
    const base=area==='home'?'我的空间':area==='teams'?'团队空间':area==='class'?'我的课堂':area==='folio'?'作品档案':'';
    const crumb=['stage','submit','course','showcase','tasks','records'].includes(route)&&title?base+'　›　'+title:(base||title);
    host.innerHTML=`<header class="student-nav"><strong>morrow</strong><span class="student-crumb">›　${crumb}</span><div class="student-nav-actions"><button data-student-drawer="notify">通知<span class="dot"></span></button><button data-student-project="${esc(getProjectId())}">返回画布 ↗</button><button class="student-primary" data-student-page="create">新建项目</button></div></header><div class="student-shell"><aside class="student-side">${nav.map(([id,icon,name])=>`<button data-student-page="${id}" ${current===id?'aria-current="page"':''}><i aria-hidden="true">${icon}</i>${name}</button>`).join('')}<div class="side-foot"><button data-student-drawer="credits">创作额度</button><button data-action="identity">${esc(author())}</button></div></aside><main class="${area==='class'?'class-main':''}">${title&&!['tasks','records','all-projects','portfolio'].includes(route)&&area!=='home'&&area!=='teams'?`<h1 tabindex="-1">${title}</h1>`:''}${body}</main></div>`;
    const h=host.querySelector('h1');if(h)h.focus({preventScroll:true});
    host.scrollTop=0;
  }

  function openForm(page){
    const create=page==='create';
    dialog(`<h2>${create?'创建项目':'加入课堂'}</h2><form id="student-entry">${create?'<p class="hint">给项目起一个能记住的名字，之后可以改。</p>':''}<label>${create?'项目名称':'课堂码（演示码 SPACE）'}<input name="name" required maxlength="60" autocomplete="off"></label>${create? '<fieldset><legend>项目类型</legend><label class="student-radio"><input type="radio" name="scope" value="personal" checked> 个人项目</label><label class="student-radio"><input type="radio" name="scope" value="team"> 团队项目</label></fieldset><fieldset class="student-start"><legend>从哪里开始</legend><label class="student-radio"><input type="radio" name="starter" value="empty" checked> 空白项目</label><label class="student-radio"><input type="radio" name="starter" value="research"> 研究笔记</label><label class="student-radio"><input type="radio" name="starter" value="proposal"> 项目提案</label></fieldset>' :''}<p role="status"></p><button class="primary">${create?'创建并打开':'加入课堂'}</button></form>`);
    document.querySelector('#student-entry').onsubmit=e=>{
      e.preventDefault();
      const fields=new FormData(e.currentTarget), value=fields.get('name').trim();
      if(!value)return;
      if(create){
        const id=uid();
        state.projects[id]={name:value,team:fields.get('scope')==='team',files:[],uploads:[],events:[],threads:[],submissions:[]};
        const starter=fields.get('starter');
        if(starter!=='empty'){
          const name=starter==='research'?'研究笔记':'项目提案';
          const text=starter==='research'?'研究问题\n\n资料与来源\n\n下一步验证':'项目目标\n\n使用情境\n\n概念与交付';
          state.projects[id].files.push({id:uid(),name,type:'note',by:author(),x:100,y:90,versions:[{v:1,name,text,by:author()}]});
        }
        if(!openProject(id)){delete state.projects[id];return;}
      }else if(value.toUpperCase()===classroomCode){
        joined=true;localStorage.setItem(classKey,'joined');queueWorkspaceSync();close();show('workshop');
      }else e.currentTarget.querySelector('[role=status]').textContent='课堂码有误，请检查后重试。';
    };
  }

  /* ---------- actions ---------- */
  document.addEventListener('submit',e=>{
    const form=e.target.closest('#student-submit');if(!form)return;
    e.preventDefault();
    const stage=new URLSearchParams();const route=(host.querySelector('.back-link')?.dataset.studentPage||'').split(':');
    const stageId=route[1]||stageOf()[0];
    const stageInfo=stages.find(s=>s[0]===stageId)||stages.at(-1);
    const fields=new FormData(form), list=files();
    const snapshots=fields.getAll('file').map(id=>{
      const f=list.find(item=>item.id===id), v=f?.versions.find(v=>v.v===Number(fields.get('version-'+id)));
      return v&&{id,type:f.type,version:structuredClone({...v,name:v.name||f.name}),attachments:structuredClone(f.attachments||[])};
    }).filter(Boolean);
    if(!snapshots.length){form.querySelector('[role=status]').textContent='请至少选一件作品。';return;}
    const project=state.projects.team, by=project.team?author():'我', time=new Date().toLocaleString('zh-CN');
    project.submissions.push({id:uid(),stage:stageId,by,time,files:snapshots});
    project.events.unshift({text:'提交了「'+stageInfo[1]+'」',by,time});
    persist();toast('已提交所选版本');show('submit:'+stageId);
  });

  document.addEventListener('click',e=>{
    const target=e.target.closest('[data-student-page],[data-student-project],[data-student-record],[data-student-download],[data-student-drawer],[data-student-drawer-close],[data-student-readall],[data-student-note],[data-student-folio],[data-student-publish],[data-student-cite],[data-student-share],[data-student-join],[data-student-audio],[data-student-credit-switch]');
    if(!target)return;
    const d=target.dataset;
    if(d.studentDownload)download(d.studentDownload);
    if(d.studentAudio){
      let audio=host.querySelector('audio');
      if(!audio){audio=new Audio('assets/moon-letter-sample.m4a');audio.className='sr-audio';host.append(audio)}
      const playing=!audio.paused;
      playing?audio.pause():audio.play();
      target.textContent=playing?'▶':'❚❚';
      host.querySelector('.player')?.classList.toggle('playing',!playing);
      audio.onended=()=>{target.textContent='▶';host.querySelector('.player')?.classList.remove('playing')};
      return;
    }
    if(d.studentDrawer){drawer(d.studentDrawer);return;}
    if(d.studentDrawerClose!==undefined){host.querySelector('.student-drawer')?.remove();return;}
    if(d.studentReadall!==undefined){
      localStorage.setItem('morrow-notify-read',JSON.stringify(['n1','n2','n3','n4']));
      host.querySelectorAll('.notify-list li').forEach(li=>li.classList.remove('unread'));toast('已全部标为已读');return;
    }
    if(d.studentNote){host.dataset.note=d.studentNote;show('course');return;}
    if(d.studentFolio){host.dataset.folio=d.studentFolio;show('portfolio');return;}
    if(d.studentCite){toast(d.studentCite);return;}
    if(d.studentShare){e.stopPropagation();toast('演示版：分享到团队需要真实协作后端');return;}
    if(d.studentJoin!==undefined){openForm('join');return;}
    if(d.studentCreditSwitch){toast('演示版：额度来源由班级统一配置');return;}
    if(d.studentPublish){
      const choice=d.studentPublish;
      if(choice==='preview'){toast('预览会在新标签打开展示页（演示版暂用当前预览）');return;}
      state.showcase={ids:[...host.querySelectorAll('[data-showcase-pick]:checked')].map(x=>x.dataset.showcasePick),scope:choice,at:new Date().toLocaleString('zh-CN')};
      persist();toast(choice==='private'?'已设为仅团队可见':'展示页已发布（演示版）');return;
    }
    if(d.studentPage){show(d.studentPage);return;}
    if(d.studentProject){
      if(!openProject(d.studentProject))return;
      if('projectOverview' in target.dataset)document.dispatchEvent(new CustomEvent('morrow:project-overview',{detail:d.studentProject}));
      if(d.studentArtifact)preview(d.studentArtifact);
      if(d.stageFocus)requestAnimationFrame(()=>document.dispatchEvent(new CustomEvent('morrow:stage-focus',{detail:d.stageFocus})));
      return;
    }
    if(d.studentRecord!==undefined){
      const record=state.projects.team.submissions[Number(d.studentRecord)];
      if(record)dialog(`<h2>提交快照</h2><p>${esc(record.by)} · ${esc(record.time)}</p>${record.files.map(({version:v,attachments=[]})=>`<h3>${esc(v.name)} · v${v.v}</h3><pre class="draft-read">${esc(v.text)}</pre>${attachments.map(a=>`<button data-student-download="${esc(a.id)}">下载 ${esc(a.name)}</button>`).join('')}`).join('')}<p>${esc(record.feedback||'等待教师反馈')}</p>`);
    }
  });
  return {show,hide};
}
