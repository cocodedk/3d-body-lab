(() => {
  const $=id=>document.getElementById(id);
  const modes={
    pair:['Imported pair','Choose an eye to unlock, or Together to align both eyes at their average direction.'],
    both:['Synchronized','Move both eyes in parallel. Select 3D target to focus on a point.'],
    target:['Shared target','Drag to aim. Shift-drag up or down for depth. Both eyes share one point.'],
    left:['Left eye unlocked','Only the character’s left eye (screen right) moves. Together aligns both eyes.'],
    right:['Right eye unlocked','Only the character’s right eye (screen left) moves. Together aligns both eyes.']
  };
  let s=Gaze.neutral(), before=null, drag=null;
  const undo=[], redo=[];
  const eyes=$('eyes'), pad=$('pad');
  let draw=makeEyeView(eyes);
  const deg=x=>(Math.abs(x)<0.05?0:x).toFixed(1)+'°';
  function paint() {
    const [h,v]=Gaze.active(s);
    $('unsupported').hidden=!!draw;
    draw?.(s.eyes);
    for(const button of document.querySelectorAll('[data-mode]'))
      button.setAttribute('aria-pressed',String(button.dataset.mode===s.mode));
    for(const [i,name] of ['left','right'].entries()){
      const [x,y]=s.eyes[i];
      $(name[0]+'data').textContent='H '+deg(x)+' · V '+deg(y);
      $(name[0]+'label').classList.toggle('active',s.mode===name);
    }
    $('modeLabel').textContent=modes[s.mode][0];
    $('guide').textContent=modes[s.mode][1];
    for(const id of ['pad','padRow','sliders']) $(id).hidden=s.mode==='pair';
    $('padLabel').textContent=s.mode==='target'?'Target direction':'Aim';
    $('h').value=h; $('v').value=v; $('depth').value=s.point[2]*100;
    $('hx').textContent=deg(h); $('vy').textContent=deg(v);
    $('dz').textContent=(s.point[2]*100).toFixed(1)+' cm';
    $('focus').hidden=$('distance').hidden=s.mode!=='target';
    if(s.mode==='target'){
      const [x,y,z]=s.point, length=45+50*Math.log(z/.18)/Math.log(3/.18);
      const px=length*x/z, py=102-length;
      $('rays').setAttribute('d','M-24 102 L'+px+' '+py+' L24 102');
      $('point').setAttribute('cx',px); $('point').setAttribute('cy',py);
      $('xyz').textContent='XYZ · '+[x,y,z].map(v=>(Math.abs(v)<.0005?0:v*100).toFixed(1)).join(' / ')+' cm';
    }
    $('dot').style.left=((h+35)/70*100)+'%';
    $('dot').style.top=((22-v)/57*100)+'%';
    $('undo').disabled=!undo.length; $('redo').disabled=!redo.length;
  }
  function begin() { before??=s; $('status').textContent=''; }
  function finish(cancel=false) {
    if(!before) return;
    if(cancel) { s=before; $('status').textContent=''; }
    else if(JSON.stringify(s)!==JSON.stringify(before)){
      undo.push(before); if(undo.length>80) undo.shift();
      redo.length=0;
    }
    before=null; drag=null; paint();
  }
  function update([next,ok]){
    begin(); s=next;
    $('status').textContent=ok?'':'At the eye rotation limit. Move back toward the centre.';
    paint();
  }
  function aim(h,v){ update(Gaze.approach(s,[h,v],a=>Gaze.aim(s,a))); }
  function change(next){
    finish(); begin(); s=next; finish();
  }
  for(const button of document.querySelectorAll('[data-mode]')) button.onclick=()=>{
    const mode=button.dataset.mode;
    if(mode===s.mode) return;
    if(mode==='target'){
      const focused={...s,mode,point:[0,0,s.point[2]]};
      const next=Gaze.aim(focused,Gaze.active(s));
      if(!next){ $('status').textContent='Aim nearer the centre before enabling the target.'; return; }
      change(next);
    } else if(mode==='both') change(Gaze.direct(s,mode,Gaze.active(s)));
    else change({...s,mode});
  };
  $('reset').onclick=()=>change(Gaze.neutral());
  for(const [id,from,to] of [['undo',undo,redo],['redo',redo,undo]])
    $(id).onclick=()=>{finish(true); if(from.length){to.push(s);s=from.pop();$('status').textContent='';paint();}};
  for (const id of ['h','v','depth']){
    $(id).oninput=()=>{
      if(id==='depth') update(Gaze.approach(s,[...s.point.slice(0,2),Number($('depth').value)/100],Gaze.target));
      else {
        const a=[...Gaze.active(s)]; a[id==='h'?0:1]=Number($(id).value);
        aim(...a);
      }
    };
    $(id).onchange=()=>finish();
    $(id).onblur=()=>{if(!drag)finish();};
  }
  for(const el of [pad,eyes]){
    el.onpointerdown=e=>{
      if(s.mode==='pair'){ $('status').textContent='Select a gaze mode to edit.'; return; }
      if(drag||e.button!==0) return;
      begin(); el.setPointerCapture(e.pointerId);
      drag={x:e.clientX,y:e.clientY,id:e.pointerId};
      if(el===pad && !(s.mode==='target' && e.shiftKey)){
        const b=pad.getBoundingClientRect();
        aim((e.clientX-b.left)*70/b.width-35,22-(e.clientY-b.top)*57/b.height);
      }
    };
    el.onpointermove=e=>{
      if(e.pointerId!==drag?.id)return;
      const [h,v]=Gaze.active(s);
      if(s.mode==='target' && e.shiftKey){
        const z=Math.max(.18,Math.min(3,s.point[2]*Math.exp((drag.y-e.clientY)/90)));
        update(Gaze.approach(s,[s.point[0],s.point[1],z],Gaze.target));
      } else aim(h+(e.clientX-drag.x)*70/el.clientWidth,v-(e.clientY-drag.y)*57/el.clientHeight);
      drag.x=e.clientX;drag.y=e.clientY;
    };
    el.onpointerup=e=>{if(e.pointerId===drag?.id)finish();};
    el.onpointercancel=el.onlostpointercapture=e=>{if(e.pointerId===drag?.id)finish(true);};
  }
  addEventListener('keydown',e=>{if(e.key==='Escape')finish(true);});
  $('save').onclick=()=>{
    const bytes=EyeGLB.encode(s.eyes);
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([bytes],{type:'model/gltf-binary'}));
    link.download='gaze.glb'; link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),10000);
  };
  $('open').onclick=()=>$('file').click();
  $('file').onchange=async e=>{
    const file=e.target.files[0]; if(!file) return;
    e.target.value='';
    const prior=s;
    try {
      if(file.size>4194304)throw Error('Use an eye GLB up to 4 MiB.');
      const poses=EyeGLB.decode(new Uint8Array(await file.arrayBuffer()));
      if(prior!==s||before)throw Error('Pose changed. Please select the file again.');
      const same=poses[0].every((x,i)=>Math.abs(x-poses[1][i])<1e-6);
      change({...Gaze.neutral(),eyes:poses,mode:same?'both':'pair'});
      $('status').textContent='Eye rotations imported. No tracking target was added.';
    }catch(error){$('status').textContent=error.message;}
  };
  eyes.onwebglcontextlost=e=>{e.preventDefault();draw=null;paint();};
  eyes.onwebglcontextrestored=()=>{draw=makeEyeView(eyes);paint();};
  new ResizeObserver(paint).observe(eyes); paint();
})();
