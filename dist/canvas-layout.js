// Merge neighboring rectangles by drawing only the exposed edges of their union.
export function outline(rectangles, gap = 18) {
  const boxes = rectangles.map(r => ({x:Math.round(r.x),y:Math.round(r.y),r:Math.round(r.r),b:Math.round(r.b)}));
  const original = [...boxes];
  original.forEach((a,i) => original.slice(i+1).forEach(b => {
    const [left,right] = a.x <= b.x ? [a,b] : [b,a];
    const [top,bottom] = a.y <= b.y ? [a,b] : [b,a];
    const y = Math.max(a.y,b.y), endY = Math.min(a.b,b.b);
    const x = Math.max(a.x,b.x), endX = Math.min(a.r,b.r);
    if (right.x >= left.r && right.x-left.r <= gap && endY-y > 24) {
      boxes.push({x:left.r-1,r:right.x+1,y:y+8,b:endY-8});
    } else if (bottom.y >= top.b && bottom.y-top.b <= gap && endX-x > 24) {
      boxes.push({x:x+8,r:endX-8,y:top.b-1,b:bottom.y+1});
    }
  }));
  const xs = [...new Set(boxes.flatMap(r=>[r.x,r.r]))].sort((a,b)=>a-b);
  const ys = [...new Set(boxes.flatMap(r=>[r.y,r.b]))].sort((a,b)=>a-b);
  const cells = xs.slice(0,-1).map((x,i)=>ys.slice(0,-1).map((y,j)=>
    boxes.some(r=>x>=r.x&&xs[i+1]<=r.r&&y>=r.y&&ys[j+1]<=r.b)));
  const edges = new Map();
  const add = (a,b) => {
    const key=a.join(',');
    if(!edges.has(key))edges.set(key,[]);
    edges.get(key).push(b);
  };
  cells.forEach((col,i)=>col.forEach((inside,j)=>{
    if(!inside)return;
    const a=[xs[i],ys[j]], b=[xs[i+1],ys[j]], c=[xs[i+1],ys[j+1]], d=[xs[i],ys[j+1]];
    if(!cells[i]?.[j-1])add(a,b);
    if(!cells[i+1]?.[j])add(b,c);
    if(!cells[i]?.[j+1])add(c,d);
    if(!cells[i-1]?.[j])add(d,a);
  }));
  const paths=[];
  while(edges.size){
    const start=edges.keys().next().value;
    const points=[start.split(',').map(Number)];
    let key=start;
    do {
      const choices=edges.get(key);
      if(!choices?.length)break;
      const point=choices.pop();
      if(!choices.length)edges.delete(key);
      key=point.join(',');
      if(key!==start)points.push(point);
    }while(key!==start);
    const corners=points.filter((p,i)=>{
      const prev=points.at(i-1), next=points[(i+1)%points.length];
      return !(prev[0]===p[0]&&next[0]===p[0]||prev[1]===p[1]&&next[1]===p[1]);
    });
    if(corners.length<3)continue;
    const toward=(p,q)=>p.map((value,i)=>value+Math.sign(q[i]-value)*Math.min(54,Math.abs(q[i]-value)*.40));
    const incoming=corners.map((p,i)=>toward(p,corners.at(i-1)));
    const outgoing=corners.map((p,i)=>toward(p,corners[(i+1)%corners.length]));
    let path='M'+incoming[0].join(' ');
    corners.forEach((p,i)=>{
      const from=outgoing[i], to=incoming[(i+1)%corners.length];
      const dx=to[0]-from[0],dy=to[1]-from[1],length=Math.hypot(dx,dy);
      const bow=Math.min(16,length*.095);
      const bend=length?[-dy/length*bow,dx/length*bow]:[0,0];
      const handle=t=>from.map((value,axis)=>value+(to[axis]-value)*t+bend[axis]);
      path+=`Q${p.join(' ')} ${from.join(' ')}C${handle(.28).join(' ')} ${handle(.72).join(' ')} ${to.join(' ')}`;
    });
    paths.push(path+'Z');
  }
  return paths.join('');
}

export function installLayout(viewport, {positions, save, select, camera}) {
  let gesture, space=false, hand=false, suppressClick=false, selected=new Set(), previous;
  const board=()=>viewport.querySelector('.wb-board');
  const objects=()=>[...viewport.querySelectorAll('[data-move]')];
  const zoom=()=>board().getBoundingClientRect().width/board().offsetWidth;
  const local=(rect)=>{
    const origin=board().getBoundingClientRect(), ratio=zoom();
    return {x:(rect.left-origin.left)/ratio,y:(rect.top-origin.top)/ratio,r:(rect.right-origin.left)/ratio,b:(rect.bottom-origin.top)/ratio};
  };
  function repaint() {
    if(!board()||!viewport.clientWidth)return;
    const layer=board().querySelector('.wb-boundary path');
    if(!layer)return;
    const stages=[...board().querySelectorAll('[data-stage-key]')];
    const groups=stages.map(stage=>{
      const title=stage.querySelector(':scope > h2');
      const footer=stage.querySelector(':scope > [data-stage-footer]');
      const content=[...stage.children].filter(el=>el!==title&&el!==footer)
        .flatMap(el=>{
          if(el.matches('.wb-expanded'))return [...el.querySelectorAll('[data-fan-piece],.wb-merge:not([disabled])')].filter(piece=>!piece.matches('.wb-merging .wb-merge'));
          if(el.matches('.wb-stickies')&&el.querySelector('.wb-sticky'))return [...el.children];
          if(el.matches('.wb-stack'))return [el,...el.querySelectorAll('.wb-old:not([hidden])')];
          return [el];
        });
      return {title,footer,boxes:content.filter(el=>el.getClientRects().length).map(el=>local(el.getBoundingClientRect()))};
    });
    const occupied=groups.flatMap(group=>group.boxes);
    const union=boxes=>({
      x:Math.min(...boxes.map(r=>r.x)),y:Math.min(...boxes.map(r=>r.y)),
      r:Math.max(...boxes.map(r=>r.r)),b:Math.max(...boxes.map(r=>r.b))
    });
    function place(el,x,edge,above){
      el.style.translate='none';
      const old=local(el.getBoundingClientRect()), width=old.r-old.x,height=old.b-old.y;
      let y=above?edge-height:edge;
      const overlap=r=>x<r.r+8&&x+width>r.x-8&&y<r.b+8&&y+height>r.y-8;
      let hits=occupied.filter(overlap);
      while(hits.length){
        y=above?Math.min(...hits.map(r=>r.y))-height-9:Math.max(...hits.map(r=>r.b))+9;
        hits=occupied.filter(overlap);
      }
      el.style.translate=`${x-old.x}px ${y-old.y}px`;
      const box={x,y,r:x+width,b:y+height};
      occupied.push(box);
      return box;
    }
    const rectangles=groups.filter(group=>group.boxes.length).map(({title,footer,boxes})=>{
      const bounds=union(boxes);
      if(title)boxes.push(place(title,bounds.x,bounds.y-22,true));
      if(footer)boxes.push(place(footer,bounds.x,bounds.b+24,false));
      const result=union(boxes);
      return {x:result.x-32,y:result.y-25,r:result.r+32,b:result.b+30};
    });
    layer.setAttribute('d',outline(rectangles, 8));
    const line=board().querySelector('.wb-connection path');
    const note=board().querySelector('.wb-sticky[data-adopted]');
    const research=board().querySelector('[data-move="workshop-linked-research"]');
    if(line&&note&&research){
      const a=local(note.getBoundingClientRect()), b=local(research.getBoundingClientRect());
      const y=(a.y+a.b)/2, end=(b.y+b.b)/2, bend=(a.r+b.x)/2;
      line.setAttribute('d',`M${a.r} ${y} C${bend} ${y} ${bend} ${end} ${b.x} ${end}`);
    }
  }
  function apply(){
    if(!board())return;
    board().querySelectorAll('[data-move],[data-stage-key]').forEach(el=>{
      const key=el.dataset.move||el.dataset.stageKey;
      const point=positions[key]||{x:0,y:0};
      el.style.translate=`${point.x}px ${point.y}px`;
      el.classList.toggle('wb-selected',selected.has(key));
    });
    repaint();
  }
  const sync=()=>select([...selected].map(id=>viewport.querySelector(`[data-move="${CSS.escape(id)}"]`)?.dataset.agentId||id));
  function drawSelection(){
    objects().forEach(el=>el.classList.toggle('wb-selected',selected.has(el.dataset.move)));
  }
  const clear=()=>{selected.clear();drawSelection();sync();};
  function undo(){
    if(!previous)return;
    Object.keys(positions).forEach(key=>delete positions[key]);
    Object.assign(positions,previous);
    previous=null;apply();save();
  }
  viewport.addEventListener('pointerdown',e=>{
    if(e.pointerType==='touch'||![0,1].includes(e.button)||!board())return;
    const panning=space||hand||e.button===1;
    if(e.button===1)e.preventDefault();
    if(!panning&&e.target.closest('input,textarea,[contenteditable],form,[draggable=true],.wb-cook,.wb-old,.wb-sticky button,.wb-cluster-title button'))return;
    const heading=e.target.closest('[data-stage-key] > h2');
    const item=e.target.closest('[data-move]');
    const stage=heading?.parentElement;
    if(!panning&&!stage&&!item&&e.target.closest('button'))return;
    const mode=panning?'pan':stage||item?'move':'box';
    const key=stage?.dataset.stageKey||item?.dataset.move;
    const keys=stage?[key]:selected.has(key)?[...selected]:key?[key]:[];
    gesture={mode,keys,key,startX:e.clientX,startY:e.clientY,ratio:zoom(),id:e.pointerId,
      view:camera.snapshot(),initial:structuredClone(positions),prior:new Set(selected),shift:e.shiftKey};
  });
  viewport.addEventListener('auxclick',e=>{if(e.button===1)e.preventDefault();});
  viewport.addEventListener('pointermove',e=>{
    if(!gesture||gesture.id!==e.pointerId)return;
    const g=gesture, dx=e.clientX-g.startX,dy=e.clientY-g.startY;
    if(!g.active&&Math.hypot(dx,dy)<5)return;
    if(!g.active){g.active=true;viewport.setPointerCapture(e.pointerId);viewport.classList.add('wb-gesturing');}
    if(g.mode==='pan'){camera.set({...g.view,x:g.view.x+dx,y:g.view.y+dy});return;}
    if(g.mode==='move'){
      for(const key of g.keys){
        const start=g.initial[key]||{x:0,y:0};
        positions[key]={x:start.x+dx/g.ratio,y:start.y+dy/g.ratio};
      }
      if(g.key&&!g.key.startsWith('stage-'))selected=new Set(g.keys);
      apply();return;
    }
    const box={left:Math.min(g.startX,e.clientX),top:Math.min(g.startY,e.clientY),right:Math.max(g.startX,e.clientX),bottom:Math.max(g.startY,e.clientY)};
    if(!g.box){g.box=document.createElement('div');g.box.className='wb-marquee';document.body.append(g.box);}
    Object.assign(g.box.style,{left:box.left+'px',top:box.top+'px',width:(box.right-box.left)+'px',height:(box.bottom-box.top)+'px'});
    selected=g.shift?new Set(g.prior):new Set();
    for(const el of objects()){
      const r=el.getBoundingClientRect();
      if(r.right>box.left&&r.left<box.right&&r.bottom>box.top&&r.top<box.bottom)selected.add(el.dataset.move);
    }
    drawSelection();
  });
  function finish(cancel=false){
    if(!gesture)return;
    const g=gesture;gesture=null;g.box?.remove();viewport.classList.remove('wb-gesturing');
    if(viewport.hasPointerCapture(g.id))viewport.releasePointerCapture(g.id);
    if(!g.active)return;
    suppressClick=true;setTimeout(()=>{suppressClick=false;},0);
    if(cancel){
      Object.keys(positions).forEach(key=>delete positions[key]);
      Object.assign(positions,g.initial);selected=g.prior;
      camera.set(g.view);
    }else if(g.mode==='move'){previous=g.initial;save();}
    apply();if(g.mode!=='pan')sync();
  }
  viewport.addEventListener('pointerup',()=>finish());
  viewport.addEventListener('pointercancel',()=>finish(true));
  viewport.addEventListener('click',e=>{
    if(suppressClick){e.stopImmediatePropagation();e.preventDefault();return;}
    if(e.target.closest('[contenteditable],[data-history-card]'))return;
    const item=e.target.closest('[data-move]');
    if(item&&!e.target.closest('.wb-old,[data-adopt],[data-task]')){
      const id=item.dataset.move;
      if(e.shiftKey){selected.has(id)?selected.delete(id):selected.add(id);drawSelection();sync();e.stopImmediatePropagation();return;}
      selected=new Set([id]);drawSelection();sync();
    }else if(!e.target.closest('button,input,form,[data-stage-key] > h2'))clear();
  },true);
  document.addEventListener('keydown',e=>{
    if(!viewport.clientWidth||document.querySelector('dialog[open]')||e.target.closest('input,textarea,[contenteditable]'))return;
    if(e.code==='Space'&&!e.target.closest('button')){space=true;e.preventDefault();viewport.classList.add('wb-pan');}
    if(e.key==='0'&&!e.ctrlKey&&!e.metaKey)camera.fit();
    if(e.key==='Escape'){if(gesture)finish(true);else clear();}
    if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'&&previous){e.preventDefault();undo();}
  });
  document.addEventListener('keyup',e=>{if(e.code==='Space'){space=false;viewport.classList.remove('wb-pan');}});
  window.addEventListener('blur',()=>{space=false;viewport.classList.remove('wb-pan');finish(true);});
  function toggleHand(){
    hand=!hand;viewport.classList.toggle('wb-hand-mode',hand);return hand;
  }
  return {apply,repaint,undo,toggleHand,reset(next){positions=next;selected.clear();previous=null;}};
}
