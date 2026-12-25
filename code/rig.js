/* Chillpaw procedural capsule rig v5 — SUBJECT: dog (limb-clear animal). Web twin of rig_pil.py.
 * 胶囊骨集合每帧现算；两遍画（整组描边→整组填色）近似 SDF 融合轮廓。
 * 运动数学移植 cat-cursor：stance55/swing45 步态相位 + 抬腿弧、2× 步频 bob、双骨 IK 膝盖、
 * 对角小跑相位 [0,.5,.5,0]、尾摆 = 3× 步频 sin、tap = strike 调制共享 walk 姿态。
 * 单位：~240x220，地面原点 (W/2, H*0.72)，y 向上。 */
window.Rig = (() => {
  const S = {
    body: '#E0B070', leg: '#9A6A44', ear: '#BA8448', snout: '#EED0A0', outline: '#5E3A20',
    blush: '#E89684', eye: '#2B1E16', nose: '#2B1E16', yuzu: '#F2C94C', yuzuLine: '#D9A62E', leaf: '#7BA05B',
  };
  const OUT = 3.0;
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const mul = (a, s) => [a[0] * s, a[1] * s];
  const len = a => Math.hypot(a[0], a[1]);
  const norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l]; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const shade = (c, d) => c.map(v => clamp(v + d, 0, 255));
  const rgb = c => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const C = {}; for (const k in S) C[k] = hex(S[k]);

  function ik(root, foot, l1, l2, bend) {
    const d = clamp(len(sub(foot, root)), Math.abs(l1 - l2) + 0.01, l1 + l2 - 0.01);
    const dr = norm(sub(foot, root));
    const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(l1 * l1 - a * a, 0));
    const perp = [-dr[1] * bend, dr[0] * bend];
    return add(add(root, mul(dr, a)), mul(perp, h));
  }
  function footPath(p, stride, lift) {
    p = ((p % 1) + 1) % 1;
    if (p < 0.55) { const t = p / 0.55; return [stride / 2 - stride * t, 0]; }
    const t = (p - 0.55) / 0.45;
    return [-stride / 2 + stride * t, lift * Math.sin(Math.PI * t)];
  }

  function poseWalk(t, strike = 0, opts = {}) {
    const parts = [], face = { eye: 'open', blush: true };
    const stride = 30, lift = 9, freq = 2.2;
    const stand = !!opts.stand;
    const earLag = opts.ear || 0;
    const wagMul = opts.wag == null ? 1 : opts.wag;
    const ph = t * freq;
    const bob = Math.sin(ph * 4 * Math.PI) * (stand ? 0.35 : 1.7);
    const bodyY = 36 + bob - strike * 2;
    const hips = [[-8, bodyY - 8], [2, bodyY - 9], [9, bodyY - 8], [19, bodyY - 9]];
    let offs = [0, 0.5, 0.5, 0];
    if (strike > 0) offs = [0, 0, 0, 0];               // tap：四腿扎稳，只抬一爪
    const legs = [];
    for (let i = 0; i < 4; i++) {
      let rest;
      if (stand || strike > 0) rest = [hips[i][0], 0];
      else { const [fx, fy] = footPath(ph + offs[i], stride, lift); rest = [hips[i][0] + fx, fy]; }
      let foot = rest;
      if (i === 0 && strike > 0) {                     // 抬爪→地面拍击，带弧线
        const q = Math.min(1, strike * 1.6);
        foot = [rest[0] + (-24 - rest[0]) * q, rest[1] + (4 - rest[1]) * q + Math.sin(Math.PI * q) * 4];
      }
      const knee = ik(hips[i], foot, 15, 15, i < 2 ? -1 : 1);
      legs.push([hips[i], knee, foot, i]);
    }
    for (const i of [1, 3, 0, 2]) {
      const [h, k, f, idx] = legs[i];
      const far = idx === 1 || idx === 3;
      const c = far ? shade(C.leg, -45) : C.leg;
      const ra = far ? 4.2 : 4.6, rb = far ? 3.6 : 4.0;
      parts.push({ a: h, b: k, ra, rb: rb - 0.4, c });
      parts.push({ a: k, b: f, ra: rb - 0.4, rb: rb - 0.6, c });
    }
    parts.push({ a: [-6, bodyY], b: [13, bodyY], ra: 16, rb: 15.5, c: C.body });
    const wag = Math.sin(ph * 3 * Math.PI) * 7 * wagMul;
    parts.push({ a: [16, bodyY + 6], b: [30, bodyY + 20 + wag], ra: 3.2, rb: 1.8, c: C.body });
    const headC = [-26 - strike * 6, bodyY + 15 - strike * 3], headR = 12;
    parts.push({ a: [-14, bodyY + 5], b: headC, ra: 8, rb: 8, c: C.body });
    parts.push({ a: headC, b: headC, ra: headR, rb: headR, c: C.body });
    parts.push({ a: add(headC, [-7, -1]), b: add(headC, [-17, -2]), ra: 5.5, rb: 4.4, c: C.snout });
    const er = add(headC, [4, 9]), eb0 = add(headC, [6, 0]);
    const ca = Math.cos(earLag), sa = Math.sin(earLag);
    const eb = [er[0] + (eb0[0] - er[0]) * ca - (eb0[1] - er[1]) * sa,
                er[1] + (eb0[0] - er[0]) * sa + (eb0[1] - er[1]) * ca];
    parts.push({ a: er, b: eb, ra: 4.0, rb: 3.0, c: C.ear });
    face.eyeAt = add(headC, [-5, 4]); face.blushAt = add(headC, [-1, 0]);
    face.noseAt = add(headC, [-17, -2]); face.yuzuAt = add(headC, [0, 15]);
    return { parts, face };
  }

  function poseSleep(t) {
    const parts = [], face = { eye: 'closed', blush: true };
    const br = Math.sin(t * 1.4) * 0.8;
    const bodyY = 26 + br;
    parts.push({ a: [-12, bodyY - 6], b: [12, bodyY - 6], ra: 4.2, rb: 4.2, c: shade(C.leg, -45) });
    parts.push({ a: [-13, bodyY], b: [13, bodyY], ra: 17, rb: 16, c: C.body });
    parts.push({ a: [13, bodyY - 4], b: [-4, bodyY - 11], ra: 3.4, rb: 2.8, c: C.body });
    parts.push({ a: [-6, bodyY - 15], b: [8, bodyY - 15], ra: 3.8, rb: 3.8, c: C.leg });
    const headC = [-17, bodyY + 8];
    parts.push({ a: [-9, bodyY + 2], b: headC, ra: 7.5, rb: 7.5, c: C.body });
    parts.push({ a: headC, b: headC, ra: 11.5, rb: 11.5, c: C.body });
    parts.push({ a: add(headC, [-7, -1]), b: add(headC, [-15, -3]), ra: 5.0, rb: 4.2, c: C.snout });
    parts.push({ a: add(headC, [4, 8]), b: add(headC, [6, 0]), ra: 3.6, rb: 2.8, c: C.ear });
    face.eyeAt = add(headC, [-5, 4]); face.blushAt = add(headC, [-1, 0]);
    face.noseAt = add(headC, [-15, -3]); face.yuzuAt = add(headC, [0, 14]);
    return { parts, face };
  }

  function pose(state, t, opts = {}) {
    if (state === 'walk' || state === 'wake') return poseWalk(t, 0, opts);
    if (state === 'sleep') return poseSleep(t);
    if (state === 'tap') return poseWalk(0.15, clamp(t, 0, 1), opts);
    return poseWalk(t, 0, opts);
  }

  function render(ctx, W, H, st) {
    const sc = Math.min(W, H) / 150;
    const ox = W / 2, oy = H * 0.72;
    const X = p => ox + p[0] * sc, Y = p => oy - p[1] * sc;
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = 'round';
    const capsule = (a, b, r, col) => {
      ctx.strokeStyle = col; ctx.lineWidth = 2 * r * sc;
      ctx.beginPath(); ctx.moveTo(X(a), Y(a)); ctx.lineTo(X(b), Y(b)); ctx.stroke();
    };
    for (const q of st.parts) capsule(q.a, q.b, Math.max(q.ra, q.rb) + OUT, S.outline);
    if (st.face.yuzuAt) {
      ctx.fillStyle = S.outline; ctx.beginPath();
      ctx.arc(X(st.face.yuzuAt), Y(st.face.yuzuAt), 8.4 * sc, 0, 7); ctx.fill();
    }
    for (const q of st.parts) capsule(q.a, q.b, Math.max(q.ra, q.rb), rgb(q.c));
    const f = st.face;
    if (f.yuzuAt) {
      const y = f.yuzuAt;
      ctx.fillStyle = S.yuzu; ctx.beginPath(); ctx.arc(X(y), Y(y), 7.2 * sc, 0, 7); ctx.fill();
      ctx.strokeStyle = S.yuzuLine; ctx.lineWidth = 0.8 * sc;
      for (const a of [-0.7, 0, 0.7]) { ctx.beginPath(); ctx.moveTo(X(y), Y(y));
        ctx.lineTo(X(y) + Math.cos(a) * 6.8 * sc, Y(y) - Math.sin(a) * 6.8 * sc); ctx.stroke(); }
      ctx.fillStyle = S.leaf;
      for (const s of [-1, 1]) { ctx.beginPath();
        ctx.ellipse(X(y) + s * 6 * sc, Y(y) - 6.5 * sc, 4.2 * sc, 2.1 * sc, s * 0.7, 0, 7); ctx.fill(); }
    }
    if (f.eyeAt) {
      const e = f.eyeAt;
      if (f.eye === 'open') { ctx.fillStyle = S.eye; ctx.beginPath();
        ctx.arc(X(e), Y(e), 1.8 * sc, 0, 7); ctx.fill(); }
      else { ctx.strokeStyle = S.eye; ctx.lineWidth = 1.5 * sc;
        ctx.beginPath(); ctx.moveTo(X(e) - 2.2 * sc, Y(e)); ctx.lineTo(X(e) + 2.2 * sc, Y(e)); ctx.stroke(); }
    }
    if (f.noseAt) { const n = f.noseAt; ctx.fillStyle = S.nose; ctx.beginPath();
      ctx.ellipse(X(n), Y(n), 2.2 * sc, 2.0 * sc, 0, 0, 7); ctx.fill(); }
    if (f.blush) { const b = f.blushAt; ctx.fillStyle = S.blush; ctx.beginPath();
      ctx.arc(X(b), Y(b), 2.4 * sc, 0, 7); ctx.fill(); }
    return st;
  }

  return { pose, render, S };
})();