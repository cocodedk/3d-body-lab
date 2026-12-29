// Fixed head frame, metres, +Z forward. Character left is screen right.
globalThis.Gaze = (() => {
  const rad = Math.PI / 180;
  const centers = [0.032, -0.032]; // Eye.L, Eye.R
  const neutral = () => ({ mode: 'both', eyes: [[0, 0], [0, 0]], point: [0, 0, 0.6] });
  function allowed([h, v]) {
    return Number.isFinite(h) && Number.isFinite(v) &&
      (h / 35) ** 2 + (v / (v > 0 ? 22 : 35)) ** 2 <= 1 + 1e-8;
  }
  function rotation([h, v]) {
    const y = rad * h / 2, x = -rad * v / 2;
    return [Math.sin(x)*Math.cos(y), Math.cos(x)*Math.sin(y),
      -Math.sin(x)*Math.sin(y), Math.cos(x)*Math.cos(y)];
  }
  function fromPoint([x, y, z], center) {
    return [Math.atan2(x - center, z) / rad, Math.atan2(y, Math.hypot(x - center, z)) / rad];
  }
  function target(point) {
    const [x,y,z] = point;
    if (![x,y,z].every(Number.isFinite) || z < 0.18 || z > 3) return null;
    const eyes = centers.map(c => fromPoint(point, c));
    return eyes.every(allowed) ? {mode:'target', eyes, point} : null;
  }
  function direct(state, mode, angles) {
    if (!allowed(angles) || !['left','right','both'].includes(mode)) return null;
    const eyes = state.eyes.map((old,i) => mode === 'both' || mode === ['left','right'][i] ? angles : old);
    return {...state, mode, eyes};
  }
  function active(s) {
    if(s.mode==='pair')return s.eyes[0].map((x,i)=>(x+s.eyes[1][i])/2);
    return s.mode === 'target' ? fromPoint(s.point, 0) : s.eyes[s.mode === 'right' ? 1 : 0];
  }
  function aim(s, [h,v]) {
    if (!Number.isFinite(h) || !Number.isFinite(v) || Math.abs(h)>35 || v>22 || v< -35) return null;
    if (s.mode !== 'target') return direct(s, s.mode, [h,v]);
    const z = s.point[2], x = z*Math.tan(h*rad);
    return target([x, Math.hypot(x,z)*Math.tan(v*rad), z]);
  }
  // Stop on the requested path. Neither eye may lose the shared target.
  function approach(s, values, propose) {
    const end = propose(values);
    if (end) return [end, true];
    const start = propose === target ? s.point : active(s);
    let lo = 0, hi = 1, last = s;
    for (let i=0; i<24; i++) {
      const t = (lo+hi)/2;
      const next = propose(start.map((a,j) => a+(values[j]-a)*t));
      if (next) { last = next; lo = t; } else hi = t;
    }
    return [last, false];
  }
  return {centers, neutral, allowed, rotation, fromPoint, target, direct, active, aim, approach};
})();
