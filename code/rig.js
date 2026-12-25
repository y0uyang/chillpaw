/* Chillpaw procedural capsule rig v5 — SUBJECT: dog (limb-clear animal). Web twin of rig_pil.py.
 * 胶囊骨集合每帧现算；两遍画（整组描边→整组填色）近似 SDF 融合轮廓。
 * 运动数学移植 cat-cursor：stance55/swing45 步态相位 + 抬腿弧、2× 步频 bob、双骨 IK 膝盖、
 * 对角小跑相位 [0,.5,.5,0]、尾摆 = 3× 步频 sin、tap = strike 调制共享 walk 姿态。
 * 单位：~240x220，地面原点 (W/2, H*0.72)，y 向上。 */
window.Rig = (() => {
  const S = {
    body: '#E0B070', leg: '#B08050', ear: '#9A6A38', snout: '#EED0A0', outline: '#5E3A20',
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
    const stride = 14, lift = 5, freq = 2.2;
    const stand = !!opts.stand;
    const earLag = opts.ear || 0;
    const wagMul = opts.wag == null ? 1 : opts.wag;
    const ph = t * freq;
    const bob = Math.sin(ph * 4 * Math.PI) * (stand ? 0.35 : 1.7);
    const bodyY = 24 + bob - strike * 2;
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
        foot = [rest[0] + (-20 - rest[0]) * q, rest[1] + (3 - rest[1]) * q + Math.sin(Math.PI * q) * 3];
      }
      const knee = ik(hips[i], foot, 11, 11, i < 2 ? -1 : 1);
      legs.push([hips[i], knee, foot, i]);
    }
    for (const i of [1, 3, 0, 2]) {
      const [h, k, f, idx] = legs[i];
      const far = idx === 1 || idx === 3;
      const c = far ? shade(C.body, -18) : C.body;
      const ra = far ? 5.2 : 6.0, rb = far ? 4.6 : 5.4;
      parts.push({ a: h, b: k, ra, rb: rb - 0.4, c });
      parts.push({ a: k, b: f, ra: rb - 0.4, rb: rb - 0.6, c });
    }
    parts.push({ a: [-4, bodyY], b: [8, bodyY], ra: 12.5, rb: 12, c: C.body });
    const wag = Math.sin(ph * 3 * Math.PI) * 5 * wagMul;
    parts.push({ a: [12, bodyY + 4], b: [26, bodyY + 16 + wag], ra: 3.6, rb: 2.2, c: C.body });
    const headC = [-16 - strike * 3, bodyY + 2 - strike * 1.5], headR = 17;
    parts.push({ a: [-8, bodyY + 5], b: headC, ra: 9.5, rb: 9.5, c: C.body });
    parts.push({ a: headC, b: headC, ra: headR, rb: headR, c: C.body });
    parts.push({ a: add(headC, [-10, -1]), b: add(headC, [-22, -2]), ra: 7.0, rb: 5.6, c: C.snout });
    const er = add(headC, [3, 15]), eb0 = add(headC, [14, -10]);
    const ca = Math.cos(earLag), sa = Math.sin(earLag);
    const eb = [er[0] + (eb0[0] - er[0]) * ca - (eb0[1] - er[1]) * sa,
                er[1] + (eb0[0] - er[0]) * sa + (eb0[1] - er[1]) * ca];
    parts.push({ a: er, b: eb, ra: 6.6, rb: 5.0, c: C.ear });
    face.eyeAt = add(headC, [-9, 7]); face.blushAt = add(headC, [-5, -3]);
    face.noseAt = add(headC, [-22, -2]); face.snoutAt = add(headC, [-11, 1]);
    face.eye2At = add(headC, [-14, 6]);
    const bounce = stand ? 0 : Math.sin(ph * 4 * Math.PI) * 1.2;
    face.yuzuAt = add(headC, [1 + strike * 2, 12 + bounce]);
    return { parts, face };
  }

  function poseSleep(t) {
    const parts = [], face = { eye: 'closed', blush: true };
    const br = Math.sin(t * 1.4) * 0.8;
    const bodyY = 20 + br;
    parts.push({ a: [-12, bodyY - 6], b: [12, bodyY - 6], ra: 4.2, rb: 4.2, c: shade(C.body, -16) });
    parts.push({ a: [-11, bodyY], b: [10, bodyY], ra: 13.5, rb: 13, c: C.body });
    parts.push({ a: [13, bodyY - 4], b: [-4, bodyY - 11], ra: 3.4, rb: 2.8, c: C.body });
    parts.push({ a: [-6, bodyY - 15], b: [8, bodyY - 15], ra: 3.8, rb: 3.8, c: C.body });
    const headC = [-13, bodyY + 8];
    parts.push({ a: [-8, bodyY + 3], b: headC, ra: 8, rb: 8, c: C.body });
    parts.push({ a: headC, b: headC, ra: 15, rb: 15, c: C.body });
    parts.push({ a: add(headC, [-9, -1]), b: add(headC, [-17, -3]), ra: 5.6, rb: 4.6, c: C.snout });
    parts.push({ a: add(headC, [5, 9]), b: add(headC, [9, -2]), ra: 4.2, rb: 3.4, c: C.ear });
    face.eyeAt = add(headC, [-8, 5]); face.blushAt = add(headC, [-4, 0]);
    face.noseAt = add(headC, [-17, -3]); face.snoutAt = add(headC, [-10, 1]);
    face.yuzuAt = add(headC, [1, 12]);
    return { parts, face };
  }

  function pose(state, t, opts = {}) {
    if (state === 'walk' || state === 'wake') return poseWalk(t, 0, opts);
    if (state === 'sleep') return poseSleep(t);
    if (state === 'tap') return poseWalk(0.15, clamp(t, 0, 1), opts);
    return poseWalk(t, 0, opts);
  }

  const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

  // 真 SDF 融合渲染：逐像素胶囊距离场 + smin 熔体 → 软体贴纸轮廓（cat-cursor 同款思路）
  function render(ctx, W, H, st) {
    const sc = Math.min(W, H) / 150;
    const ox = W / 2, oy = H * 0.72;
    const X = p => ox + p[0] * sc, Y = p => oy - p[1] * sc;
    const K = 9.0, OUT = 3.0;
    const P = st.parts, np = P.length;
    const img = ctx.createImageData(W, H), data = img.data;
    const oR = C.outline[0], oG = C.outline[1], oB = C.outline[2];
    for (let py = 0; py < H; py++) {
      const y = (oy - py - 0.5) / sc;
      for (let px = 0; px < W; px++) {
        const x = (px + 0.5 - ox) / sc;
        let d = 1e9, nd = 1e9, col = null;
        for (let i = 0; i < np; i++) {
          const q = P[i];
          const abx = q.b[0] - q.a[0], aby = q.b[1] - q.a[1];
          const ll = abx * abx + aby * aby || 1;
          const t = Math.max(0, Math.min(1, ((x - q.a[0]) * abx + (y - q.a[1]) * aby) / ll));
          const dx = x - (q.a[0] + abx * t), dy = y - (q.a[1] + aby * t);
          const r = q.ra + (q.rb - q.ra) * t;
          const dd = Math.sqrt(dx * dx + dy * dy) - r;
          if (dd < nd) { nd = dd; col = q.c; }
          d = smin(d, dd, K);
        }
        const o = (py * W + px) * 4;
        if (d > OUT + 0.6) continue;                      // 透明
        const inside = d < 0;
        const a = inside ? 1 : Math.max(0, Math.min(1, OUT + 0.6 - d));
        data[o] = inside ? col[0] : oR; data[o + 1] = inside ? col[1] : oG;
        data[o + 2] = inside ? col[2] : oB; data[o + 3] = (a * 255) | 0;
      }
    }
    ctx.putImageData(img, 0, 0);
    // 五官层
    ctx.lineCap = 'round';
    const f = st.face;
    if (f.yuzuAt) {
      const y = f.yuzuAt;
      ctx.fillStyle = S.outline; ctx.beginPath();
      ctx.arc(X(y), Y(y), 7.6 * sc, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(94,58,32,0.25)'; ctx.beginPath();
      ctx.ellipse(X(y), Y(y) + 5.8 * sc, 5.8 * sc, 2.0 * sc, 0, 0, 7); ctx.fill();
      ctx.fillStyle = S.yuzu; ctx.beginPath(); ctx.arc(X(y), Y(y), 6.6 * sc, 0, 7); ctx.fill();
      ctx.strokeStyle = S.yuzuLine; ctx.lineWidth = 0.8 * sc;
      for (const a of [-0.7, 0, 0.7]) { ctx.beginPath(); ctx.moveTo(X(y), Y(y));
        ctx.lineTo(X(y) + Math.cos(a) * 7 * sc, Y(y) - Math.sin(a) * 7 * sc); ctx.stroke(); }
      ctx.fillStyle = S.leaf;
      for (const s of [-1, 1]) { ctx.beginPath();
        ctx.ellipse(X(y) + s * 5.8 * sc, Y(y) - 6.4 * sc, 4.2 * sc, 2.2 * sc, s * 0.7, 0, 7); ctx.fill(); }
    }
    if (f.snoutAt) { const m = f.snoutAt; ctx.fillStyle = S.snout; ctx.beginPath();
      ctx.ellipse(X(m), Y(m), 9.5 * sc, 7.5 * sc, 0, 0, 7); ctx.fill(); }
    if (f.eyeAt) {
      const e = f.eyeAt;
      if (f.eye === 'open') {
        ctx.fillStyle = S.eye; ctx.beginPath();
        ctx.arc(X(e), Y(e), 4.8 * sc, 0, 7); ctx.fill();
        ctx.fillStyle = '#FFFFFF'; ctx.beginPath();
        ctx.arc(X(e) - 1.3 * sc, Y(e) - 1.3 * sc, 1.7 * sc, 0, 7); ctx.fill();
      }
      else { ctx.strokeStyle = S.eye; ctx.lineWidth = 1.5 * sc;
        ctx.beginPath(); ctx.moveTo(X(e) - 2.6 * sc, Y(e)); ctx.lineTo(X(e) + 2.6 * sc, Y(e)); ctx.stroke(); }
      if (f.eye2At) {
        const e2 = f.eye2At;
        if (f.eye === 'open') {
          ctx.fillStyle = S.eye; ctx.beginPath();
          ctx.arc(X(e2), Y(e2), 3.6 * sc, 0, 7); ctx.fill();
          ctx.fillStyle = '#FFFFFF'; ctx.beginPath();
          ctx.arc(X(e2) - 1.0 * sc, Y(e2) - 1.0 * sc, 1.2 * sc, 0, 7); ctx.fill();
        } else { ctx.strokeStyle = S.eye; ctx.lineWidth = 1.4 * sc;
          ctx.beginPath(); ctx.moveTo(X(e2) - 2.2 * sc, Y(e2)); ctx.lineTo(X(e2) + 2.2 * sc, Y(e2)); ctx.stroke(); }
      }
    }
    if (f.noseAt) { const n = f.noseAt; ctx.fillStyle = S.nose; ctx.beginPath();
      ctx.ellipse(X(n), Y(n), 2.8 * sc, 2.5 * sc, 0, 0, 7); ctx.fill(); }
    if (f.blush) { const b = f.blushAt; ctx.fillStyle = S.blush; ctx.beginPath();
      ctx.arc(X(b), Y(b), 4.4 * sc, 0, 7); ctx.fill(); }
    return st;
  }

  return { pose, render, S };
})();