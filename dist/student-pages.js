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

export function installStudentPages({state,getProject,getProjectId,openProject,preview,dialog,close,persist,download,author,toast,escape:esc}){
  const host=document.createElement('section');
  host.className='student-page';
  host.hidden=true;
  host.setAttribute('aria-label','学生导航');
  const workspaceParts=[...document.querySelectorAll('.workspace > .topbar,.workspace > .work-area')];
  function hide(){
    host.hidden=true;
    workspaceParts.forEach(el=>el.inert=false);
  }
  document.querySelector('.workspace').append(host);
  let joined=localStorage.getItem(classKey)==='joined';
  const covers={team:'moon',personal:'culture',campus:'campus'};
  if(!state.projects.campus){
    state.projects.campus={name:'校园共享工具箱',team:false,uploads:[],threads:[],events:[],submissions:[],files:[
      {id:'campus-brief',name:'校园共享工具箱 · 项目构想',type:'note',by:'我',x:120,y:80,versions:[{v:1,by:'我',text:'借用一件工具，从找到它开始。\n\n为校园社团设计一份共享工具目录。\n标明物品位置、可用时间和归还方式。'}]}
    ]};
  }
  const cover=(id)=>covers[id]?`<img src="assets/project-${covers[id]}.jpg" alt="">`:'<div class="project-cover-empty">新项目</div>';
  const projectTiles=(teamOnly,all=false)=>Object.entries(state.projects).filter(([,p])=>!teamOnly||p.team)
    .sort(([a],[b])=>Number(Boolean(covers[b]))-Number(Boolean(covers[a])))
    .slice(0,all?Infinity:3).map(([id,p])=>{
    const recent=p.files.filter(f=>!f.hiddenFromCanvas).at(-1);
    return `<button class="project-cover" data-project-overview data-student-project="${esc(id)}">${cover(id)}<strong>${esc(p.name)}</strong><small>${p.team?'团队项目':'个人项目'}${recent?' · '+esc(latest(recent).by):''}</small><span>${recent?'v'+latest(recent).v+' · 继续工作':'打开画布'}</span><i aria-hidden="true">→</i></button>`;
  }).join('');
  const button=(page,label)=>`<button data-student-page="${page}">${label}</button>`;
  function show(page){
    const project=getProject(), inWorkshop=getProjectId()==='team';
    let title='', body='';
    if(['space','teams','all-projects'].includes(page)){
      title=page==='teams'?'团队空间':'继续你的创作';
      const current=state.projects.team;
      const recent=Object.entries(state.projects).flatMap(([id,p])=>p.events.slice(0,1).map(e=>({id,...e}))).slice(0,3);
      body=`<section class="student-welcome"><div><div class="student-greeting"><i>${esc(author()[0])}</i>${esc(author())}，你好</div><h1 tabindex="-1">${title}</h1><p>推进项目、与团队协作，把想法变成作品。</p></div><button class="student-class-summary" data-student-page="workshop"><strong>我的课堂　›</strong><span>${workshopName}</span><small>付老师 · 四个阶段</small></button></section>
      <div class="student-rule"><h2>继续工作</h2>${page==='space'&&Object.keys(state.projects).length>3?button('all-projects','查看我的项目　›'):''}</div><div class="project-cover-grid">${projectTiles(page==='teams',page!=='space')}</div>
      <div class="student-home-bottom"><section><h2>最近更新</h2>${recent.length?recent.map(e=>`<button class="student-update" data-student-project="${esc(e.id)}"><strong>${esc(e.text)}</strong><small>${esc(e.by)} · ${esc(e.time)}</small></button>`).join(''):`<button class="student-update" data-student-project="team">${cover('team')}<span><strong>${esc(current.name)}</strong><small>研究、概念与交付示例</small></span></button>`}</section><section><h2>待处理</h2><button class="student-update" data-student-page="tasks"><span><strong>查看阶段任务</strong><small>太空未来设计训练营</small></span><span>›</span></button></section></div>`;
    }else if(page==='classes'||page==='workshop'){
      title=workshopName;
      const submitted=state.projects.team.submissions;
      const pending=stages.find(([id])=>!submitted.some(record=>record.stage===id))||stages.at(-1);
      body=`<section class="class-hero"><div><h1 tabindex="-1">${workshopName}</h1><p>付老师 · ${joined?'已加入':'示例课堂'}</p><p>从月面处境和地球日常出发，完成可展示的设计作品。</p></div></section>
      <div class="class-progress">${stages.map(([id,name],i)=>`<button data-student-stage="${id}"><i>${submitted.some(r=>r.stage===id)?'✓':i+1}</i>${name}</button>`).join('')}</div>
      <div class="class-columns"><section><h2>当前任务 · ${pending[1]}</h2><p>${pending[2]}</p><button class="student-primary" data-student-stage="${pending[0]}">选择版本并提交</button><div class="student-actions">${button('tasks','查看全部任务')}${button('records','提交记录与反馈')}</div></section><section><a class="class-course-cover" href="moon-letter.html" target="_blank" rel="noopener"><img src="assets/lunar-audio-prototype.jpg" alt=""><span>▷</span></a><h2>课程与资料</h2><p>月面驻留 · 声音家书设计示例</p>${button('course','查看课程资料 ↗')}</section><section><h2>我的团队</h2><p>林可 · 王适 · 陈知遥</p><button class="student-primary" data-student-project="team">进入团队创作空间 ↗</button><div class="student-actions">${button('join','使用课堂码加入')}</div></section></div>`;
    }else if(page==='course'){
      title='课程与资料';
      body=`<div class="student-list"><article><h3>从两条线索开始</h3><p>把一条太空处境和一件地球日常物品拖入 Cooking。比较生成的方向，选一个继续研究，保留两条线索的来源。</p></article><article><h3>月面生活与设计依据</h3><p>先找真实资料，再写明设计假设和课堂验证方式。</p><a href="https://future-design-lab.github.io/space.html" target="_blank" rel="noopener">付老师的太空资料 ↗</a> · <a href="https://www.nasa.gov/hrp/hazard-isolation-and-confinement/" target="_blank" rel="noopener">NASA 隔离研究 ↗</a></article><article><h3>声音家书示例</h3><a href="moon-letter.html" target="_blank" rel="noopener">查看并试听课堂原型 ↗</a></article></div>`;
    }else if(page==='tasks'){
      title='阶段任务';
      const records=state.projects.team.submissions;
      body=`<div class="student-list">${stages.map(([id,name,desc])=>`<article><h3>${name}</h3><p>${desc}</p><div class="student-actions"><button data-student-stage="${id}">${records.some(r=>r.stage===id)?'再次提交':'选择版本并提交'}</button><button data-student-project="team" data-stage-focus="${id}">定位到画布</button></div></article>`).join('')}</div>`;
    }else if(page==='records'){
      title='提交记录与反馈';
      const records=(inWorkshop?project:state.projects.team).submissions;
      body=records.length?`<div class="student-list">${[...records].reverse().map((r,i)=>`<article><h3>${esc(stages.find(s=>s[0]===r.stage)?.[1]||r.stage||'阶段成果')}</h3><p>${esc(r.by)} · ${esc(r.time)} · ${esc(r.feedback?'已反馈':'待反馈')}</p><button data-student-record="${records.length-1-i}">查看提交快照</button>${r.feedback?`<p>${esc(r.feedback)}</p>`:''}</article>`).join('')}</div>`:'<p>提交阶段成果后，可以在这里回看当时的版本与教师反馈。</p>';
    }else if(page==='portfolio'){
      title='作品档案';
      body=`<div class="student-actions"><button data-action="export">导出当前项目</button>${button('records','提交记录与反馈')}</div><div class="student-grid">${Object.entries(state.projects).flatMap(([id,p])=>p.files.filter(f=>!f.hiddenFromCanvas).map(f=>`<button class="student-tile" data-student-project="${esc(id)}" data-student-artifact="${esc(f.id)}"><small>${esc(p.name)}</small><strong>${esc(f.name)}</strong><span>${esc(latest(f).by)} · v${latest(f).v} · 查看作品 ↗</span></button>`)).join('')||'<p>项目成果会出现在这里。</p>'}</div>`;
    }
    if(page==='join'||page==='create'){openForm(page);return;}
    host.hidden=false;
    workspaceParts.forEach(el=>el.inert=true);
    const home=['space','teams','all-projects'].includes(page);
    const classroom=['classes','workshop','course','tasks','records'].includes(page);
    const nav=[['space','▱','我的项目'],['teams','♧','团队空间'],['classes','▤','我的课堂'],['portfolio','▧','作品档案']];
    host.innerHTML=`<header class="student-nav"><strong>morrow</strong><span class="student-crumb">›　${home?'我的空间':classroom?'我的课堂':title}</span><div class="student-nav-actions"><button data-student-project="${esc(getProjectId())}">返回画布 ↗</button><button class="student-primary" data-student-page="create">新建项目</button></div></header><div class="student-shell"><aside class="student-side">${nav.map(([id,icon,name])=>`<button data-student-page="${id}" ${page===id||(classroom&&id==='classes')?'aria-current="page"':''}><i aria-hidden="true">${icon}</i>${name}</button>`).join('')}</aside><main class="${classroom?'class-main':''}">${home||page==='classes'||page==='workshop'?'':`<h1 tabindex="-1">${title}</h1>`}${body}</main></div>`;
    host.querySelector('h1').focus({preventScroll:true});
  }
  function openForm(page){
    const create=page==='create';
    dialog(`<h2>${create?'创建项目':'加入课堂'}</h2><form id="student-entry"><label>${create?'项目名称':'课堂码（演示码 SPACE）'}<input name="name" required maxlength="60" autocomplete="off"></label>${create? '<fieldset><legend>项目类型</legend><label class="student-radio"><input type="radio" name="scope" value="personal" checked> 个人项目</label><label class="student-radio"><input type="radio" name="scope" value="team"> 团队项目</label></fieldset><fieldset class="student-start"><legend>从哪里开始</legend><label class="student-radio"><input type="radio" name="starter" value="empty" checked> 空白项目</label><label class="student-radio"><input type="radio" name="starter" value="research"> 研究笔记</label><label class="student-radio"><input type="radio" name="starter" value="proposal"> 项目提案</label></fieldset>' :''}<p role="status"></p><button class="primary">${create?'创建并打开':'加入课堂'}</button></form>`);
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
  function submitStage(id){
    const stage=stages.find(s=>s[0]===id);
    if(!stage)return;
    const project=state.projects.team;
    const files=project.files.filter(f=>!f.hiddenFromCanvas&&(id==='brainstorm'||!f.id.startsWith('workshop-idea-')));
    dialog(`<h2>${stage[1]} · 阶段提交</h2><p>${stage[2]}</p><form id="student-submit"><div class="student-submission-files">${files.map(f=>`<div><label><input type="checkbox" name="file" value="${esc(f.id)}" ${f.id.startsWith(stage[3])?'checked':''}> ${esc(f.name)}</label><select name="version-${esc(f.id)}" aria-label="${esc(f.name)}版本">${[...f.versions].reverse().map(v=>`<option value="${v.v}">v${v.v} · ${esc(v.by)}${v===latest(f)?'（当前稿）':''}</option>`).join('')}</select></div>`).join('')}</div><p role="status"></p><button class="primary">提交所选版本</button></form>`);
    document.querySelector('#student-submit').onsubmit=e=>{
      e.preventDefault();
      const fields=new FormData(e.currentTarget);
      const snapshots=fields.getAll('file').map(id=>{
        const f=files.find(item=>item.id===id), v=f?.versions.find(v=>v.v===Number(fields.get('version-'+id)));
        return v&&{id,type:f.type,version:structuredClone({...v,name:v.name||f.name}),attachments:structuredClone(f.attachments||[])};
      }).filter(Boolean);
      if(!snapshots.length){e.currentTarget.querySelector('[role=status]').textContent='请至少选一件作品。';return;}
      const by=project.team?author():'我', time=new Date().toLocaleString('zh-CN');
      project.submissions.push({id:uid(),stage:id,by,time,files:snapshots});
      project.events.unshift({text:'提交了「'+stage[1]+'」',by,time});
      persist();close();show('records');toast('已提交所选版本');
    };
  }
  document.addEventListener('click',e=>{
    const target=e.target.closest('[data-student-page],[data-student-project],[data-student-stage],[data-student-record],[data-student-download]');
    if(!target)return;
    const {studentPage,studentProject,studentStage,studentRecord,studentArtifact,stageFocus,studentDownload}=target.dataset;
    if(studentDownload)download(studentDownload);
    if(studentPage)show(studentPage);
    if(studentProject){if(!openProject(studentProject))return;if('projectOverview' in target.dataset)document.dispatchEvent(new CustomEvent('morrow:project-overview',{detail:studentProject}));if(studentArtifact)preview(studentArtifact);if(stageFocus)requestAnimationFrame(()=>document.dispatchEvent(new CustomEvent('morrow:stage-focus',{detail:stageFocus})));}
    if(studentStage)submitStage(studentStage);
    if(studentRecord!==undefined){
      const record=state.projects.team.submissions[Number(studentRecord)];
      if(record)dialog(`<h2>提交快照</h2><p>${esc(record.by)} · ${esc(record.time)}</p>${record.files.map(({version:v,attachments=[]})=>`<h3>${esc(v.name)} · v${v.v}</h3><pre class="draft-read">${esc(v.text)}</pre>${attachments.map(a=>`<button data-student-download="${esc(a.id)}">下载 ${esc(a.name)}</button>`).join('')}`).join('')}<p>${esc(record.feedback||'等待教师反馈')}</p>`);
    }
  });
  return {show,hide};
}
