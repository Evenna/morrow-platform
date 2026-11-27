const clamp = zoom => Math.max(.12, Math.min(4, zoom));

export function createCamera(viewport, label) {
  let view = {x:0,y:0,zoom:1}, ready = false, frame = 0;
  const board = () => viewport.querySelector('.wb-board');
  function paint() {
    const el = board();
    if (!el) return;
    el.style.transform = `translate(${view.x}px,${view.y}px) scale(${view.zoom})`;
    label.textContent = `${Math.round(view.zoom*100)}%`;
  }
  function set(next) {
    cancelAnimationFrame(frame);
    view = next;
    paint();
  }
  const center = () => ({x:viewport.clientWidth/2,y:viewport.clientHeight/2});
  const point = (x,y) => {
    const rect = viewport.getBoundingClientRect();
    return {x:x-rect.left,y:y-rect.top};
  };
  function zoomAt(factor, anchor = center()) {
    const zoom = clamp(view.zoom*factor);
    const ratio = zoom/view.zoom;
    set({zoom,x:anchor.x-(anchor.x-view.x)*ratio,y:anchor.y-(anchor.y-view.y)*ratio});
  }
  function fit(initial = false) {
    const el = board();
    if (!el || !viewport.clientWidth) return;
    const origin = el.getBoundingClientRect();
    const items = [...el.querySelectorAll('[data-move], [data-stage-key] > h2, [data-stage-footer]')];
    const rects = items.map(item=>item.getBoundingClientRect());
    if(!rects.length)return;
    const margin=44;
    const left = (Math.min(...rects.map(r=>r.left))-origin.left)/view.zoom-margin;
    const top = (Math.min(...rects.map(r=>r.top))-origin.top)/view.zoom-margin;
    const width = (Math.max(...rects.map(r=>r.right))-origin.left)/view.zoom-left+margin;
    const height = (Math.max(...rects.map(r=>r.bottom))-origin.top)/view.zoom-top+margin;
    const zoom = Math.max(initial&&viewport.clientWidth<620?.38:.12, Math.min(1.1,viewport.clientWidth/width,viewport.clientHeight/height));
    set({zoom,x:Math.max(0,(viewport.clientWidth-width*zoom)/2)-left*zoom,
      y:Math.max(0,(viewport.clientHeight-height*zoom)/2)-top*zoom});
    ready = true;
  }
  function focus(el) {
    if (!el) return;
    const box=el.getBoundingClientRect(), target=center(), mid=point((box.left+box.right)/2,(box.top+box.bottom)/2);
    moveTo({...view,x:view.x+target.x-mid.x,y:view.y+target.y-mid.y});
  }
  function frameObject(el){
    const box=el.getBoundingClientRect(), area=viewport.getBoundingClientRect();
    const pad=24;
    if(box.left>=area.left+pad&&box.right<=area.right-pad&&box.top>=area.top+pad&&box.bottom<=area.bottom-pad)return;
    const zoom=clamp(view.zoom*Math.min(1,(area.width-pad*2)/box.width,(area.height-pad*2)/box.height));
    const ratio=zoom/view.zoom;
    const mid=point((box.left+box.right)/2,(box.top+box.bottom)/2);
    moveTo({zoom,x:area.width/2-(mid.x-view.x)*ratio,y:area.height/2-(mid.y-view.y)*ratio},440);
  }
  function moveTo(next,duration=260){
    const from={...view};
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){set(next);return;}
    cancelAnimationFrame(frame);
    const started=performance.now();
    function step(now){
      const t=Math.min(1,(now-started)/duration), eased=1-(1-t)**3;
      view={x:from.x+(next.x-from.x)*eased,y:from.y+(next.y-from.y)*eased,zoom:from.zoom+(next.zoom-from.zoom)*eased};
      paint();
      if(t<1)frame=requestAnimationFrame(step);
    }
    frame=requestAnimationFrame(step);
  }
  viewport.addEventListener('wheel',event=>{
    if(!board())return;
    const note=event.target.closest('.wb-sticky [contenteditable]');
    if(note&&note.scrollHeight>note.clientHeight&&!event.ctrlKey&&!event.metaKey)return;
    event.preventDefault();
    const unit=event.deltaMode===1?16:event.deltaMode===2?viewport.clientHeight:1;
    if(event.ctrlKey||event.metaKey)zoomAt(Math.exp(-event.deltaY*unit*.007),point(event.clientX,event.clientY));
    else set({...view,x:view.x-(event.shiftKey&&!event.deltaX?event.deltaY:event.deltaX)*unit,y:view.y-(event.shiftKey?0:event.deltaY)*unit});
  },{passive:false});
  let touch;
  function measure(touches){
    const a=touches[0], b=touches[1]||a;
    return {mid:point((a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2),distance:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),count:touches.length};
  }
  function resetTouch(event){touch=event.touches.length?measure(event.touches):null;}
  viewport.addEventListener('touchstart',resetTouch,{passive:true});
  viewport.addEventListener('touchend',resetTouch,{passive:true});
  viewport.addEventListener('touchcancel',resetTouch,{passive:true});
  viewport.addEventListener('touchmove',event=>{
    if(!touch||!event.touches.length||event.target.closest('input,textarea'))return;
    event.preventDefault();
    const next=measure(event.touches);
    if(touch.count===next.count){
      if(next.distance&&touch.distance)zoomAt(next.distance/touch.distance,touch.mid);
      set({...view,x:view.x+next.mid.x-touch.mid.x,y:view.y+next.mid.y-touch.mid.y});
    }
    touch=next;
  },{passive:false});
  return {set, paint, fit, focus, frameObject, zoomAt, snapshot:()=>({...view}), initialized:()=>ready};
}
