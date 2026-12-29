// A rigid pair of eye meshes. No skeleton, external resources or baked orientation.
globalThis.EyeGLB = (() => {
  const magic = 0x46546c67, jsonType = 0x4e4f534a, binType = 0x004e4942;
  const names = ['Eye.L','Eye.R'];
  function sphere() {
    const position=[], normal=[], color=[], index=[];
    const N = 48;
    const rings = [0, 9, 10, 12, 20, 27, 28, 29, 30, ...Array.from({length:25},(_,j)=>36+6*j)];
    for (const [j,deg] of rings.entries()) {
      const t=deg*Math.PI/180;
      for(let i=0;i<N;i++) {
        const a=i*2*Math.PI/N;
        const v=[Math.cos(a)*Math.sin(t),Math.sin(a)*Math.sin(t),Math.cos(t)];
        normal.push(...v);
        position.push(...v.map(x=>0.012*x));
        const iris = i%2 ? [0.03,0.28,0.24] : [0.02,0.19,0.16];
        color.push(...(deg<=9 || deg===28 || deg===29 ? [0.006,0.014,0.021] :
          deg<30 ? iris : [0.93,0.91,0.84]));
        if(!j) continue;
        const k=(j-1)*N+i, l=(j-1)*N+(i+1)%N;
        if(j>1) index.push(k,k+N,l);
        if(deg<180) index.push(l,k+N,l+N);
      }
    }
    return [position,normal,color].map(a=>new Float32Array(a)).concat(new Uint16Array(index));
  }
  function encode(eyes) {
    if (eyes.length!==2 || !eyes.every(Gaze.allowed)) throw Error('Invalid pose');
    const parts=sphere(), bufferViews=[], accessors=[];
    let size=0;
    for(const [i,p] of parts.entries()) {
      bufferViews.push({buffer:0, byteOffset:size, byteLength:p.byteLength,target:i===3?34963:34962});
      accessors.push({bufferView:i,componentType:i===3?5123:5126,
        type:i===3?'SCALAR':'VEC3',count:p.length/(i===3?1:3)});
      size+=p.byteLength;
    }
    const r=Math.fround(.012);
    Object.assign(accessors[0],{min:[-r,-r,-r],max:[r,r,r]});
    const doc={asset:{version:'2.0',generator:'Limb Studio gaze'},scene:0,scenes:[{nodes:[0,1]}],
      nodes:names.map((name,i)=>({name,mesh:0,translation:[Gaze.centers[i],0,0],rotation:Gaze.rotation(eyes[i])})),
      meshes:[{name:'Globe',primitives:[{attributes:{POSITION:0,NORMAL:1,COLOR_0:2},indices:3,material:0}]}],
      materials:[{pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:0.35}}],
      buffers:[{byteLength:size}],bufferViews,accessors};
    const json=new TextEncoder().encode(JSON.stringify(doc));
    const padded=(json.length+3)&~3;
    const bytes=new Uint8Array(28+padded+size), view=new DataView(bytes.buffer);
    [magic,2,bytes.length,padded,jsonType].forEach((n,i)=>view.setUint32(i*4,n,true));
    bytes.fill(32,20,20+padded); bytes.set(json,20);
    view.setUint32(20+padded,size,true); view.setUint32(24+padded,binType,true);
    let at=28+padded;
    for(const p of parts) { bytes.set(new Uint8Array(p.buffer),at); at+=p.byteLength; }
    return bytes;
  }
  const check=(ok,msg='Expected a two-eye GLB')=>{ if (!ok) throw Error(msg); };
  function basis([x,y,z,w]) {
    return [1-2*(y*y+z*z),2*(x*y+w*z),2*(x*z-w*y),
      2*(x*y-w*z),1-2*(x*x+z*z),2*(y*z+w*x),
      2*(x*z+w*y),2*(y*z-w*x),1-2*(x*x+y*y)];
  }
  const vector=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(Number.isFinite);
  function angles(node,i) {
    let pos, axes;
    if(node.matrix) {
      const m=node.matrix;
      check(vector(m,16)&&!node.rotation&&!node.scale&&!node.translation);
      check(m[3]===0&&m[7]===0&&m[11]===0&&m[15]===1);
      axes=[...m.slice(0,3),...m.slice(4,7),...m.slice(8,11)];
      pos=m.slice(12,15);
    } else {
      pos=node.translation;
      const q=node.rotation??[0,0,0,1], scale=node.scale??[1,1,1];
      check(vector(q,4)&&Math.abs(Math.hypot(...q)-1)<1e-5);
      check(vector(scale,3)&&scale.every(v=>Math.abs(v-1)<1e-5));
      axes=basis(q);
    }
    check(vector(pos,3)&&Math.hypot(pos[0]-Gaze.centers[i],pos[1],pos[2])<1e-6,'Eye centre changed');
    const pose=Gaze.fromPoint(axes.slice(6),0);
    check(Gaze.allowed(pose),'Eye rotation beyond the supported range');
    const expected=basis(Gaze.rotation(pose));
    check(axes.every((x,j)=>Math.abs(x-expected[j])<1e-5),'Unsupported roll, scale or shear');
    return pose;
  }
  // Read only transforms, never instantiate an incoming scene.
  function decode(bytes) {
    check(bytes.byteLength>=28&&bytes.byteLength<=4*1024*1024);
    const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
    const u=i=>d.getUint32(i,true), end=20+u(12);
    check(u(0)===magic&&u(4)===2&&u(8)===d.byteLength&&u(16)===jsonType);
    check(end%4===0&&end+8<=d.byteLength&&u(end+4)===binType&&end+8+u(end)===d.byteLength);
    const doc=JSON.parse(new TextDecoder().decode(bytes.subarray(20,end)));
    const ids=doc.scenes?.[doc.scene??0]?.nodes;
    check(doc.asset?.version==='2.0'&&Array.isArray(ids)&&ids.length===2&&!doc.animations?.length);
    const nodes=ids.map(id=>doc.nodes[id]);
    return names.map((name,i)=>{
      const node=nodes.find(n=>n.name===name);
      check(node&&Number.isInteger(node.mesh)&&!node.children?.length&&node.skin===undefined,
        'Expected rigid Eye.L and Eye.R root objects');
      return angles(node,i);
    });
  }
  return {encode,decode};
})();
