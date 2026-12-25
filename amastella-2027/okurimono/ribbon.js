// サテンのリボン。1本の長い帯として計算して、はしを引くと輪が縮み、帯が結び目を通って抜けていきます。
window.RIBBON = (function(){
  const A = 104, B = 40, W = 21, T0 = 116, TILT = .36, V0 = 184;
  const sin = Math.sin, cos = Math.cos, PI = Math.PI, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const mix = (a, b, k) => a + (b - a) * k;
  function norm(a){ const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const LIGHT = norm([-.4, .62, .68]), HALF = norm([-.22, .36, .92]);

  // 点 = {p:[x,y,z], w:幅の向き, h:幅の半分, g:しぼり具合, z:重なり順}
  function loop(side, s, time){
    const out = [], n = 44, sway = sin(time * 1.3 + side) * .018;
    if (s < .015) return out;
    const th = (TILT + sway) * (.35 + .65 * s), c = cos(th), k = sin(th);
    for (let i = 0; i <= n; i++) {
      const t = i / n, a = sin(PI * t), X = A * s * Math.pow(a, .92), O = B * s * sin(2 * PI * t) * (.45 + .75 * a);
      const y = O * .62, z = -O * .78, x = side * (X * c - y * k * .6), yy = X * k + y * c;
      const gather = 1 - Math.pow(a, .55);
      out.push({ p: [x, yy, z], w: norm([-side * k * .75, .8, .6]), h: W * (.34 + .72 * Math.pow(a, .65)) * Math.min(1, .3 + s * 1.3), g: gather, z: z + 40 });
    }
    return out;
  }
  // はしの帯。k=0：箱にたれている形、k=1：横へ引かれて流れる形
  function tail(side, len, k, time){
    const out = [], step = 6;
    for (let q = 0; q <= len + step; q += step) {
      const r = q / T0;
      const rx = 92 * Math.pow(r, .9) + 7 * sin(r * 5.2), ry = -8 - 74 * Math.pow(r, 1.45) + 7 * sin(r * 6);
      const am = Math.min(1, q / 90), ex = q * .94, ey = -4 + 26 * smooth(q / 150) + 13 * am * sin(q / 40 - time * 6.5);
      const x = side * mix(rx, ex, k), y = mix(ry, ey, k);
      const tw = mix(.35 * sin(r * 5 + 1), .95 * am * sin(q / 52 - time * 5.2), k);
      out.push({ p: [x, y, 0], tw, h: W * (.42 + .52 * Math.min(1, q / 40)), g: Math.max(0, 1 - q / 34), z: -20 });
    }
    return out;
  }
  function finish(P){   // 長さと、幅の向きを計算
    let L = 0;
    for (let i = 0; i < P.length; i++) {
      const a = P[Math.max(0, i - 1)].p, b = P[Math.min(P.length - 1, i + 1)].p;
      P[i].t = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
      if (!P[i].w) { const c = cos(P[i].tw), s = sin(P[i].tw); P[i].w = norm([-P[i].t[1] * c, P[i].t[0] * c, s]); }
      if (i) { const c = P[i - 1].p, d = P[i].p; L += Math.hypot(d[0] - c[0], d[1] - c[1], d[2] - c[2]); }
      P[i].s = L;
    }
    // 向きが急に裏返らないように、となりとそろえる
    for (let i = 1; i < P.length; i++) { const a = P[i - 1].w, b = P[i].w; if (a[0] * b[0] + a[1] * b[1] + a[2] * b[2] < 0) P[i].w = [-b[0], -b[1], -b[2]]; }
    return L;
  }
  function at(P, s, i){
    while (i < P.length - 2 && P[i + 1].s < s) i++;
    const a = P[i], b = P[i + 1], k = clamp((s - a.s) / ((b.s - a.s) || 1), 0, 1), m = (u, v) => [mix(u[0], v[0], k), mix(u[1], v[1], k), mix(u[2], v[2], k)];
    return { i, p: m(a.p, b.p), w: norm(m(a.w, b.w)), t: norm(m(a.t, b.t)), h: mix(a.h, b.h, k), g: mix(a.g, b.g, k), z: mix(a.z, b.z, k) };
  }
  const RAMP = [[150, 100, 48], [203, 155, 84], [234, 197, 124], [251, 229, 176], [255, 251, 236]];
  function color(x){ x = clamp(x, 0, .999) * 4; const i = x | 0, k = x - i, a = RAMP[i], b = RAMP[i + 1]; return 'rgb(' + [0, 1, 2].map(j => mix(a[j], b[j], k) | 0) + ')'; }

  const NV = 9;
  function strip(cx, P, from, to, notch0, notch1){
    if (to - from < 4 || P.length < 2) return;
    const n = Math.min(210, Math.max(6, Math.round((to - from) / 3.4))), rows = [];
    for (let j = 0; j <= NV; j++) {
      const v = j / NV * 2 - 1, cut = (1 - Math.abs(v)) * 13, a = from + notch0 * cut, b = to - notch1 * cut, row = []; let i = 0;
      for (let u = 0; u <= n; u++) {
        const q = at(P, mix(a, b, u / n), i); i = q.i; q.v = v;
        q.x = q.p[0] + q.w[0] * v * q.h; q.y = -(q.p[1] + q.w[1] * v * q.h); row.push(q);
      }
      rows.push(row);
    }
    const quads = [];
    for (let j = 0; j < NV; j++) for (let u = 0; u < n; u++) {
      const a = rows[j][u], b = rows[j][u + 1], c = rows[j + 1][u + 1], d = rows[j + 1][u];
      const v = (a.v + d.v) / 2; let nn = cross(a.t, a.w); const back = nn[2] < 0; if (back) nn = nn.map(x => -x);
      const bend = v * .42 + sin(v * 8.5) * .5 * a.g;
      nn = norm([nn[0] + a.w[0] * bend, nn[1] + a.w[1] * bend, nn[2] + a.w[2] * bend]);
      const dif = Math.max(0, nn[0] * LIGHT[0] + nn[1] * LIGHT[1] + nn[2] * LIGHT[2]), sp = Math.pow(Math.max(0, nn[0] * HALF[0] + nn[1] * HALF[1] + nn[2] * HALF[2]), 16);
      let l = (.1 + .56 * dif + .32 * sp) * (back ? .8 : 1) - .16 * a.g;
      if (j === 0 || j === NV - 1) l -= .07;
      quads.push([a.z + a.w[2] * v * a.h * .2, a, b, c, d, l]);
    }
    quads.sort((x, y) => x[0] - y[0]);
    cx.lineWidth = .7; cx.lineJoin = 'round';
    for (const [, a, b, c, d, l] of quads) {
      cx.fillStyle = cx.strokeStyle = color(l);
      cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); cx.lineTo(c.x, c.y); cx.lineTo(d.x, d.y); cx.closePath(); cx.fill(); cx.stroke();
    }
  }
  function knot(cx, k){
    if (k <= .02) return;
    cx.save(); cx.scale(1 + (1 - k) * .25, .55 + .45 * k); cx.globalAlpha = Math.min(1, k * 2.5);
    const g = cx.createLinearGradient(-17, -14, 15, 16);
    g.addColorStop(0, '#c4934a'); g.addColorStop(.3, '#fdf0c8'); g.addColorStop(.55, '#dcae5c'); g.addColorStop(1, '#8b5c22');
    cx.fillStyle = g; cx.beginPath(); cx.moveTo(-13, -15); cx.bezierCurveTo(-5, -20, 6, -20, 13, -15); cx.bezierCurveTo(19, -6, 19, 7, 13, 15);
    cx.bezierCurveTo(5, 19, -6, 19, -13, 15); cx.bezierCurveTo(-19, 6, -19, -7, -13, -15); cx.fill();
    cx.strokeStyle = 'rgba(110,70,22,.42)'; cx.lineWidth = 1.3;
    [-7, 0, 6].forEach(x => { cx.beginPath(); cx.moveTo(x, -16); cx.bezierCurveTo(x + 3, -6, x - 3, 6, x + 1, 16); cx.stroke(); });
    cx.restore();
  }

  const LEN = (() => { const p = loop(1, 1, 0); return finish(p); })();
  const PULL = 2900;   // ほどけきるまでの時間（ミリ秒）
  // cx は「結び目が原点」の座標にしておく。ms：タップしてからの時間（まだなら -1）
  function draw(cx, ms, time){
    const go = ms >= 0, x = go ? clamp(ms / PULL, 0, 1) : 0;
    const total = LEN * 2 + T0 + 330;
    const d = go ? total * (.075 * smooth(x * 3.2) + .925 * Math.pow(x, 2.35)) : 0;
    const k = smooth(d / 95);
    const dR = Math.min(LEN, d * .72 + Math.max(0, d * .28 - LEN)), dL = Math.min(LEN, d - dR);
    const sR = 1 - dR / LEN, sL = 1 - dL / LEN, rest = Math.max(0, d - LEN * 2);

    // 箱のたての帯：結び目がほどけたあと、下から するする引き上げられる
    const e = go ? 640 * Math.pow(clamp((ms - 1950) / 1150, 0, 1), 1.9) : 0;
    if (e < 600) {
      const P = [], kk = smooth(e / 30);
      for (let y = -V0; y < -18; y += 5) P.push({ p: [0, y, 0], w: [-1, 0, .02], h: 15, g: 0, z: 0 });
      if (e > 0) for (let i = 0; i <= 10; i++) { const a = i / 10 * PI / 2; P.push({ p: [18 - 18 * cos(a), -18 + 18 * sin(a), 0], w: norm([-cos(a), sin(a) * .85, .5 * sin(a * 2)]), h: 15, g: 0, z: 0 }); }
      const base = P.length;
      if (e > 0) tail(1, 380, 1, time).slice(4).forEach(q => { q.p[0] -= 4; q.h = 15; q.g = 0; P.push(q); });
      else P.push({ p: [0, -2, 0], w: [-1, 0, .02], h: 15, g: 0, z: 0 });
      if (P[base] && e > 0) P[base].p[1] = mix(P[base].p[1], 0, .5 * kk);
      const L = finish(P); strip(cx, P, e, Math.min(L, e + V0 - 4), 0, 0);
      if (e < 44) { cx.fillStyle = 'rgba(70,40,8,.3)'; cx.fillRect(-15, 48, 30, 5); }
    }
    // 結び目を通る、1本の長い帯
    const lt = tail(-1, T0, 0, time).reverse(), P = lt.concat(loop(-1, sL, time), loop(1, sR, time), tail(1, T0 + Math.min(d, 420), k, time));
    if (rest > 0) lt.forEach(q => { q.p[1] = mix(q.p[1], -4, smooth(rest / 80) * .8); });
    const L = finish(P), used = T0 * 2 + LEN * 2;
    strip(cx, P, clamp(rest, 0, L), d > 420 ? L : Math.min(L, Math.max(rest, 0) + used + 12), 1, 1);
    knot(cx, 1 - smooth((d - LEN * 1.55) / (LEN * .45)));
  }
  return { draw, PULL };
})();
