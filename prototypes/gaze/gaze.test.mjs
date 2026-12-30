import './solver.js';
import './glb.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';

const near=(x,y,eps=1e-8)=>assert.ok(Math.abs(x-y)<eps, x+' vs '+y);
function checkEyes(actual,expected) {
  actual.flat().forEach((a,i)=>near(a,expected.flat()[i],1e-4));
}

test('parallel by default, unlock either side, reset',()=>{
  const base=Gaze.neutral(), s=Gaze.aim(base,[10,-15]);
  assert.deepEqual(s.eyes,[[10,-15],[10,-15]]);
  assert.deepEqual(Gaze.direct(s,'left',[5,8]).eyes,[[5,8],[10,-15]]);
  assert.deepEqual(Gaze.direct(s,'right',[5,8]).eyes,[[10,-15],[5,8]]);
  assert.deepEqual(Gaze.neutral().eyes,[[0,0],[0,0]]);
});

test('both forward rays hit the selected point in three dimensions',()=>{
  for(const p of [[0,0,.18],[.07,.03,.35],[-.1,-.15,1],[0,0,3]]) {
    const pose=Gaze.target(p);
    for(const [i,eye] of pose.eyes.entries()) {
      const [x,y,z,w]=Gaze.rotation(eye);
      const forward=[2*(x*z+w*y),2*(y*z-w*x),1-2*(x*x+y*y)];
      const t=p[2]/forward[2];
      near(Gaze.centers[i]+t*forward[0],p[0]);
      near(t*forward[1],p[1]);
      near(Math.hypot(x,y,z,w),1);
    }
  }
  const [l,r]=Gaze.target([0,0,.18]).eyes;
  near(l[0],-r[0]); near(r[0],10.0806,.001);
  assert.ok(r[0]>Gaze.target([0,0,3]).eyes[1][0]);
});

test('limits prevent excessive angles, off-axis extremes and invalid targets',()=>{
  for(const a of [[35,0],[-35,0],[0,22],[0,-35]])assert.ok(Gaze.allowed(a));
  for(const a of [[35,1],[0,23],[-36,0],[0,-36],[NaN,0]])assert.ok(!Gaze.allowed(a));
  for(const p of [[0,0,0],[0,0,-1],[0,0,.17],[0,0,4],[Infinity,0,1],[.2,0,.18]])
    assert.equal(Gaze.target(p),null);
  const s=Gaze.target([0,0,.18]);
  assert.equal(Gaze.aim(s,[180,0]),null);
  const [stop,full]=Gaze.approach(s,[34,0],a=>Gaze.aim(s,a));
  assert.equal(full,false);
  near(stop.eyes[1][0],35,.001);
  assert.deepEqual(Gaze.target(stop.point),stop);
});

const fixture=Gaze.target([.07,.03,.35]).eyes;
test('GLB preserves independent rotations and rejects altered eye centres',()=>{
  const bytes=EyeGLB.encode(fixture);
  checkEyes(EyeGLB.decode(bytes),fixture);
  assert.throws(()=>EyeGLB.decode(bytes.subarray(0,200)));
  const altered=Buffer.from(bytes);
  altered.write('0.035',altered.indexOf('0.032'));
  assert.throws(()=>EyeGLB.decode(altered),/centre/);
});

if(process.env.GAZE_FIXTURE)writeFileSync(process.env.GAZE_FIXTURE, EyeGLB.encode(fixture));
for(const file of process.argv.slice(2))test(file.split('/').pop(),()=>{
  const expected=file.endsWith('-edit.glb')?[[12,0],fixture[1]]:fixture;
  checkEyes(EyeGLB.decode(readFileSync(file)),expected);
});

test('reject unsupported roll, scale, missing and swapped identities without changing input',()=>{
  const bytes=EyeGLB.encode(fixture);
  const json=JSON.parse(new TextDecoder().decode(bytes.slice(20,20+new DataView(bytes.buffer).getUint32(12,true))));
  function modify(change) {
    const doc=structuredClone(json);
    change(doc.nodes,doc);
    const data=new TextEncoder().encode(JSON.stringify(doc));
    const padded=(data.length+3)&~3;
    const bin=bytes.slice(20+new DataView(bytes.buffer).getUint32(12,true));
    const b=new Uint8Array(20+padded+bin.length);
    b.set(bytes.slice(0,20)); b.fill(32,20); b.set(data,20); b.set(bin,20+padded);
    new DataView(b.buffer).setUint32(8,b.length,true);
    new DataView(b.buffer).setUint32(12,padded,true);
    return b;
  }
  assert.throws(()=>EyeGLB.decode(modify(n=>n[0].rotation=[0,0,.6,.8])));
  assert.throws(()=>EyeGLB.decode(modify(n=>n[0].scale=[1,1,1.1])));
  assert.throws(()=>EyeGLB.decode(modify(n=>n[1].name='Eye.L')));
  assert.throws(()=>EyeGLB.decode(modify((n,doc)=>{n.pop();doc.scenes[0].nodes.pop()})),/two-eye/);
  assert.throws(()=>EyeGLB.decode(modify(n=>n[0].rotation=Gaze.rotation([40,0]))));
  checkEyes(EyeGLB.decode(modify(n=>n.reverse())),fixture);
  checkEyes(EyeGLB.decode(bytes),fixture);
});
