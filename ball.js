// 왁뿌볼 한 알. 껍질을 수십 조각으로 미리 나눠 두고, 맞은 자리부터 금 → 파편 순으로 부순다.
// 공은 매 프레임 픽셀 단위로 다시 그려서 눌리고, 패이고, 출렁인다.
const rgb = h => { const n = parseInt(h.slice(1), 16); return (255 << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0; };
const mixc = (a, b, t) => { const f = s => ((a >> s & 255) * (1 - t) + (b >> s & 255) * t) | 0; return (255 << 24 | f(16) << 16 | f(8) << 8 | f(0)) >>> 0; };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16 - .5);
const GOLD = ['#a85f12', '#dc9320', '#f9c83a', '#ffe87a', '#fffbd8'];
const INK = rgb(PAL.k), WHITE = 0xffffffff;

class Ball {
  constructor({ mat, sq, boss, gold, hp, size = 47 }) {
    Object.assign(this, { mat, sq, boss, gold, hp, max: hp });
    const M = MATERIALS[mat], R = this.R = boss ? size : 39, Rc = this.Rc = R - 4, N = this.N = R * 2 + 3, c = this.c = R + 1;
    this.ramp = gold ? GOLD : M.ramps[Math.random() * M.ramps.length | 0];
    const other = M.ramps[(M.ramps.indexOf(this.ramp) + 1) % M.ramps.length];
    this.pal = this.ramp.map(rgb); this.glass = gold ? 0 : M.glass || 0;
    const sd = Math.random() * 1000, n2 = N * N;
    this.cell = new Int16Array(n2).fill(-1); this.nb = new Int16Array(n2).fill(-1); this.sub = new Uint8Array(n2); this.thr = new Float32Array(n2);
    this.shell = new Uint32Array(n2); this.core = new Uint32Array(n2);
    this.voronoi(sd); this.paintShell(M, other, sd); this.paintCore(); this.faces = {};
    if (this.glass) for (let i = 0; i < n2; i++) if (this.shell[i] && this.core[i] && this.shell[i] !== WHITE) this.shell[i] = mixc(this.shell[i], this.face('eye')[i], this.glass);
    this.alive = new Uint8Array(this.n).fill(1); this.chp = new Float64Array(this.n).fill(hp / this.n); this.ch = hp / this.n;
    this.vis = new Float32Array(this.n); this.tgt = new Float32Array(this.n); this.wait = new Float32Array(this.n); this.glow = new Float32Array(this.n); this.left = this.n;
    // 움직임
    this.sq0 = 0; this.sqv = 0; this.ox = 0; this.vx = 0; this.oy = -170; this.vy = 120; this.ang = 0; this.av = 0; this.jel = 0; this.ph = 0; this.dents = []; this.cut = null; this.flash = 0; this.mood = 'eye'; this.moodT = 0; this.free = 0; this.flat = 0; this.pin = null; this.ear = 0; this.earV = 0; this.landed = false;
    this.hat = boss ? { y: this.crest - 110, p: this.crest, v: 0, r: 0, w: 0, spin: 0, s: 0 } : null;
    const D = this.D = N + 44; this.img = new ImageData(D, D); this.px = new Uint32Array(this.img.data.buffer); this.cv = Art.cv(D, D); this.g = this.cv.getContext('2d');
  }
  voronoi(sd) {
    const { N, c, R } = this, h = (x, y, k) => { const v = Math.sin(x * 127.1 + y * 311.7 + k * 74.7 + sd) * 43758.5453; return v - Math.floor(v); };
    const site = (x, y, s, k) => { const gx = Math.floor(x / s), gy = Math.floor(y / s); let b = 1e9, bi = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const X = gx + i, Y = gy + j, dx = (X + .15 + .7 * h(X, Y, k)) * s - x, dy = (Y + .15 + .7 * h(X, Y, k + 1)) * s - y, d = dx * dx + dy * dy; if (d < b) { b = d; bi = (X + 64) * 256 + Y + 64; } } return bi; };
    const ids = new Map(), S = this.boss ? 9.6 : 9, subId = new Int32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x, dx = x - c, dy = y - c; if (dx * dx + dy * dy > (R + .3) * (R + .3)) continue;
      const wx = x + 2.2 * Math.sin(y * .55 + sd) + 1.2 * Math.sin(y * 1.7 + x * .6), wy = y + 2.2 * Math.sin(x * .5 + sd * 2) + 1.2 * Math.sin(x * 1.9 - y * .4);
      const a = site(wx, wy, S, 1); if (!ids.has(a)) ids.set(a, ids.size); this.cell[i] = ids.get(a); subId[i] = site(wx, wy, S * .6, 5);
    }
    // 너무 작은 가장자리 조각은 옆 조각에 붙인다
    let cnt = new Map(); for (const v of this.cell) if (v >= 0) cnt.set(v, (cnt.get(v) || 0) + 1);
    for (let pass = 0; pass < 6; pass++) for (let i = 0; i < N * N; i++) { const v = this.cell[i]; if (v < 0 || cnt.get(v) >= 26) continue; for (const o of [1, -1, N, -N]) { const w = this.cell[i + o]; if (w >= 0 && w !== v && cnt.get(w) >= 26) { this.cell[i] = w; break; } } }
    const re = new Map(); this.cells = [];
    for (let i = 0; i < N * N; i++) { const v = this.cell[i]; if (v < 0) continue; if (!re.has(v)) { re.set(v, re.size); this.cells.push({ p: [], x: 0, y: 0 }); } const k = this.cell[i] = re.get(v), q = this.cells[k]; q.p.push(i); q.x += i % N - c; q.y += (i / N | 0) - c; }
    for (const q of this.cells) { q.x /= q.p.length; q.y /= q.p.length; } this.n = this.cells.length;
    // 금이 가는 순서는 선분마다 하나로 정해서, 점이 아니라 선으로 이어져 보이게 한다
    const seg = (a, b, k) => .08 + .42 * h(Math.min(a, b) % 977, Math.max(a, b) % 983, k);
    for (let i = N; i < N * N - N; i++) {
      const v = this.cell[i]; if (v < 0) continue;
      for (const o of [1, N]) { const w = this.cell[i + o]; if (w >= 0 && w !== v) { this.nb[i] = w; this.thr[i] = seg(v, w, 9); break; } }
      if (this.nb[i] < 0) for (const o of [1, N]) if (subId[i] !== subId[i + o] && this.cell[i + o] >= 0) { this.sub[i] = 1; this.thr[i] = seg(subId[i], subId[i + o], 11); break; }
    }
  }
  // 왼쪽 위에서 오는 빛으로 구를 칠한다. steps 단계, 경계에는 디더링
  shade(x, y, R, steps, dith = .55) {
    const nx = x / R, ny = y / R, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)), l = -.46 * nx - .62 * ny + .63 * nz, rim = nx * nx + ny * ny > .8 && nx + ny > .55 ? .16 : 0;
    const v = Math.pow(Math.max(0, l + .18 + rim) / 1.18, .9) * steps + BAYER[((y & 3) << 2) | (x & 3)] * dith; return Math.max(0, Math.min(steps - 1, Math.floor(v)));
  }
  stamp(buf, name, sx, sy, swap, flip, only) {
    const g = Art.grid(name), w = g[0].length, { N, c } = this, x0 = Math.round(c + sx - w / 2), y0 = Math.round(c + sy - g.length / 2);
    g.forEach((l, y) => { for (let x = 0; x < w; x++) { const ch = l[flip ? w - 1 - x : x]; if (!ch || ch === '.') continue; const X = x0 + x, Y = y0 + y; if (X < 0 || Y < 0 || X >= N || Y >= N) continue; const i = Y * N + X; if (only[i]) buf[i] = rgb(swap ? swap(ch) : PAL[ch]); } });
  }
  paintShell(M, other, sd) {
    const { N, c, R, shell, pal } = this, id = this.gold ? 'gold' : M.id, alt = other.map(rgb), sin = Math.sin;
    const facet = (x, y) => { const s = 15, a = Math.floor((x + y * .5 + sd) / s), b = Math.floor((y - x * .35 + sd * .7) / s), v = Math.sin(a * 12.9 + b * 78.2 + sd) * 43758; return (v - Math.floor(v)) * 2 - 1; };
    const holes = []; if (id === 'rock') for (let k = 0; k < 9; k++) { const a = k * 2.4 + sd, d = R * Math.sqrt((k + .4) / 9) * .88; holes.push([Math.cos(a) * d, sin(a) * d, 3 + (k * 7 + sd) % 5]); }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x; if (this.cell[i] < 0) continue; const X = x - c, Y = y - c, r = Math.hypot(X, Y); let lv = this.shade(X, Y, R, 5), p = pal, col = 0;
      if (id === 'wax') { const w = sin(X * .1 + sin(Y * .13 + sd) * 1.9 + Y * .05 + sd); if (w > .62) lv = Math.min(4, lv + 1); else if (w < -.9) lv = Math.max(0, lv - 1); }
      else if (id === 'choco') { const z = (X * .8 + Y * .45 + 4 * sin(Y * .22 + X * .08 + sd) + 400) % 15; if (z < 3) { p = alt; lv = Math.min(4, lv + (z < 1 ? 1 : 0)); } else if (z < 4) lv = Math.max(0, lv - 1); }
      else if (id === 'ice') { lv = Math.max(0, Math.min(4, lv + Math.round(facet(X, Y) * 1.15))); }
      else if (id === 'sugar') { if (r > R * .76 && r < R * .84 && X < -R * .1 && Y < R * .15 && Y > -R * .74) col = WHITE; else if (r > R * .8 && X + Y > R * .7 && lv < 2) lv++; }
      else if (id === 'ceramic') { if (Math.abs(Math.abs(Y) - R * .74) < 1.1 || Math.abs(Math.abs(Y) - R * .84) < .6) col = mixc(rgb(PAL.u), pal[lv], lv > 2 ? .15 : 0); }
      else if (id === 'rock') { for (const [hx, hy, hr] of holes) { const d = Math.hypot(X - hx, Y - hy); if (d < hr) lv = Math.max(0, lv - 1 - (X - hx + Y - hy < -hr * .3 ? 1 : 0)); else if (d < hr + 1.2 && X - hx + Y - hy > 0) lv = Math.min(4, lv + 1); } const v = sin(X * .19 + sin(Y * .21 + sd) * 2.1) + sin(Y * .17 + sin(X * .16 + sd * 2) * 2.2); if (Math.abs(v) < .07) col = rgb(Math.abs(v) < .03 ? '#ffe05c' : '#ff7a2c'); }
      else if (id === 'gold') { const w = (X + Y + 200 + 2 * sin(X * .3)) % 26; if (w < 5) lv = Math.min(4, lv + 1); }
      shell[i] = col || p[lv];
      if (id !== 'rock' && id !== 'sugar') { const hx = (X + R * .42) * .8 + (Y + R * .5) * .6, hy = (Y + R * .5) * .8 - (X + R * .42) * .6; if (hx * hx / 70 + hy * hy / 16 < 1 && id !== 'choco' || hx * hx / 26 + hy * hy / 7 < 1) shell[i] = WHITE; }
    }
    const on = shell;
    if (id === 'choco') for (let k = 0; k < 22; k++) { const a = k * 2.399 + sd, d = R * Math.sqrt((k + .5) / 22) * .9, x = c + Math.cos(a) * d | 0, y = c + sin(a) * d | 0, cl = rgb([PAL.P, PAL.y, PAL.a, PAL.w][k % 4]), v = k & 1; for (let j = 0; j < 3; j++) { const i = (y + (v ? j : 0)) * N + x + (v ? 0 : j); if (on[i]) shell[i] = cl; } }
    if (id === 'ceramic') { const sw = this.ramp[0][1] === '4' ? ch => ({ u: '#ffffff', A: '#6fae98', U: '#3f7a68', y: '#ffe05c' })[ch] : null;[['blueflower', -15, -3], ['blueleaf', -2, 13], ['blueflower', 15, 6], ['blueleaf', 6, -13], ['blueleaf', -24, 14], ['blueleaf', 26, -9]].forEach(([n, x, y], k) => this.stamp(shell, n, x * R / 39, y * R / 39, sw, k & 1, on)); }
    if (id === 'gold') [[-16, 8], [14, -14], [18, 12], [-4, -24], [0, 22]].forEach(([x, y]) => this.stamp(shell, 'starry', x, y, () => '#ffffff', 0, on));
    const dark = mixc(INK, pal[0], .25);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; if (this.cell[i] >= 0 && Math.hypot(x - c, y - c) > R - 1.05) shell[i] = dark; }
  }
  paintCore() {
    const { N, c, Rc, core } = this, q = SQUISH[this.sq], ramp = (this.gold ? GOLD.slice(0, 4) : q.ramp).map(rgb), k = Rc / 35, E = (X, Y, x, y, rx, ry) => ((X - x * k) / (rx * k)) ** 2 + ((Y - y * k) / (ry * k)) ** 2 < 1;
    const lite = ['#c9b8a8', '#ecdccb', '#fff8ea', '#ffffff'].map(rgb), brown = ['#4b211c', '#87492d', '#b56a35', '#e0a061'].map(rgb), tan = ['#c98f5b', '#e9b985', '#fbdcae', '#fff1d2'].map(rgb), lime = ['#8fce62', '#c6f08a', '#e9ffc0', '#f8ffe6'].map(rgb), iv = ['#9a77d6', '#cdaef7', '#ead9ff', '#ffffff'].map(rgb);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const X = x - c, Y = y - c, r = Math.hypot(X, Y); if (r > Rc + .3) continue; const i = y * N + x; let lv = this.shade(X, Y, Rc, 4, .4), p = ramp; const P = q.paint, Xk = X / k, Yk = Y / k;
      if (P === 'caramel' && Yk < -11 + 3.2 * Math.sin(Xk * .36 + 1)) p = this.gold ? ramp : brown;
      else if (P === 'muzzle' && E(X, Y, 0, 11, 14, 10)) p = tan;
      else if (P === 'belly' && (E(X, Y, -11, -3, 14, 15) || E(X, Y, 11, -3, 14, 15) || E(X, Y, 0, 15, 25, 19))) p = lite;
      else if (P === 'tummy' && E(X, Y, 0, 27, 21, 15)) p = lime;
      else if (P === 'dots' && (E(X, Y, -17, -19, 4, 3) || E(X, Y, 6, -25, 5, 3) || E(X, Y, 20, -14, 3, 3))) p = iv;
      else if (P === 'crease' && Math.abs(Xk - 3 - (Yk + 34) * .1) < 1.1 && Yk < -9) lv = 0;
      else if (P === 'stripes' && ((Yk < -17 && Yk > -33 && [-8, 0, 8].some(s => Math.abs(Xk - s) < 1.7)) || (Math.abs(Xk) > 26 && [5, 11].some(s => Math.abs(Yk - s - Math.abs(Xk) * .1) < 1.3)))) lv = 0;
      else if (P === 'seeds') { const sy = Math.round(Yk / 10), sx = Xk + (sy & 1 ? 6 : 0), ix = Math.round(sx / 12) * 12; if (Math.abs(sx - ix) < 1.1 && Math.abs(Yk - sy * 10) < 1.6) { core[i] = rgb(PAL.y); continue; } }
      core[i] = p[lv]; if (E(X, Y, -15, -21, 6, 3)) core[i] = ramp[3];
      if (r > Rc - 1.05) core[i] = mixc(INK, ramp[0], .3);
    }
    if (q.paint === 'sparkle') [[-20, 14], [19, -17], [3, 25]].forEach(([x, y]) => this.stamp(core, 'starry', x, y, () => '#ffffff', 0, core));
  }
  // 표정만 바꾼 속살 그림
  face(mood) {
    if (this.faces && this.faces[mood]) return this.faces[mood];
    const b = new Uint32Array(this.core), q = SQUISH[this.sq], k = this.Rc / 35, ck = q.cheek;
    for (const s of [-1, 1]) { this.stamp(b, 'cheek', s * 22 * k, 7 * k, () => ck, 0, this.core); this.stamp(b, mood, s * 13 * k, -4 * k, null, s > 0 && mood !== 'eye' && mood !== 'eye_wow', this.core); }
    const own = mood === 'eye' || q.mouth === 'm_beak' || q.mouth === 'm_octo'; this.stamp(b, own || mood === 'eye_happy' && q.mouth !== 'm_smile' ? q.mouth : mood === 'eye_happy' ? 'm_open' : q.mouth === 'm_muzzle' ? q.mouth : 'm_hurt', 0, 9 * k, null, 0, this.core);
    if (this.faces) this.faces[mood] = b; return b;
  }
  get exposed() { return 1 - this.left / this.n; }

  // 맞은 자리 (x,y)에서 가까운 조각부터 피해를 나눠 먹인다. 부서진 조각 번호를 돌려준다
  damage(x, y, amt, rad, line) {
    const L = []; let sum = 0;
    for (let i = 0; i < this.n; i++) if (this.alive[i]) { const q = this.cells[i]; let d = line ? Math.abs((q.x - x) * line.y - (q.y - y) * line.x) : Math.hypot(q.x - x, q.y - y); const w = d < rad * 1.9 ? 1 / (1 + Math.pow(d / rad, 4)) : 0; L.push([d + Math.random() * 3, i, w]); sum += w; }
    L.sort((a, b) => a[0] - b[0]); let pool = Math.min(amt, this.hp), rest = pool; const out = [];
    for (const [, i, w] of L) if (w > 0) { const t = Math.min(this.chp[i], pool * w / sum); this.chp[i] -= t; rest -= t; }
    for (const [, i] of L) { if (rest <= this.max * 1e-9) break; const t = Math.min(this.chp[i], rest); this.chp[i] -= t; rest -= t; }
    for (const [d, i] of L) {
      const f = this.chp[i] / this.ch; if (f < .04) { this.alive[i] = 0; this.left--; out.push(i); continue; }
      const v = Math.max(1 - f, d < rad * 1.6 ? .32 * (1 - d / (rad * 1.6)) : 0); if (v > this.tgt[i]) { this.tgt[i] = v; this.wait[i] = d * .0016; } if (d < rad * .8) this.glow[i] = .05;
    }
    this.hp = Math.max(0, this.hp - pool); if (this.hp <= this.max * .02 || this.left <= Math.max(2, this.n * .05)) this.hp = 0;
    return out;
  }
  shatter() { const o = []; for (let i = 0; i < this.n; i++) if (this.alive[i]) { this.alive[i] = 0; o.push(i); } this.left = 0; this.free = 1; return o; }
  piece(i) { // 떨어져 나온 조각을 작은 그림으로
    const { N } = this, p = this.cells[i].p; let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0; for (const k of p) { const x = k % N, y = k / N | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const w = x1 - x0 + 1, h = y1 - y0 + 1, c = Art.cv(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), b = new Uint32Array(im.data.buffer), edge = mixc(this.pal[0], INK, .45);
    for (const k of p) { const rim = this.cell[k + 1] !== i || this.cell[k + N] !== i; b[((k / N | 0) - y0) * w + k % N - x0] = rim ? edge : this.cell[k - 1] !== i || this.cell[k - N] !== i ? this.pal[4] : this.shell[k]; }
    g.putImageData(im, 0, 0); return c;
  }
  dent(x, y, depth, rad) { const r = Math.hypot(x, y) || 1; if (this.dents.length > 3) this.dents.shift(); this.dents.push({ x, y, nx: x / r, ny: y / r, d: depth * .7, v: depth * 16, r: rad }); }

  // 머리 꼭대기 높이. 바닥이 0, 위쪽이 음수
  get crest() { return this.oy - 2 * (this.free ? this.Rc : this.R) * (1 - this.sq0); }
  // 왕관은 머리에 얹혀만 있다. 머리가 푹 눌리면 잠깐 허공에 뜨고, 튀어 오르면 들썩이고, 옆으로 밀리면 늦게 따라 기운다
  wear(dt, ting) {
    const h = this.hat, top = this.crest, up = (top - h.p) / dt; h.p = top; h.v += 1900 * dt; h.y += h.v * dt;
    if (h.y >= top) { const hit = h.v - up; h.y = top; h.v = Math.max(up * .5, -190); if (hit > 150) { h.v -= Math.min(90, hit * .2); h.w += (Math.random() - .5) * Math.min(7, hit * .012); ting(hit); } }
    if (h.spin > 0) { h.spin = Math.max(0, h.spin - dt * 11.5); h.s = -h.spin; }
    h.w += ((this.lean - h.r - Math.max(-.3, Math.min(.3, this.vx * .0016))) * 420 - 15 * h.w) * dt; h.r += h.w * dt;
  }
  // 맞을 때마다 달그락. 이미 떠 있으면 더 띄우지 않아서, 연타에도 날아가지 않는다
  knock(pow, side) { const h = this.hat; if (this.crest - h.y > 3) return; h.v = Math.min(h.v, -80 - 40 * pow); h.w += side * (.6 + pow); }
  get lean() { return this.pin ? 0 : Math.max(-.5, Math.min(.5, this.ang)); }

  step(dt, land, ting) {
    const soft = this.exposed, k = 1050 - 560 * soft, cc = 15 - 6 * soft;
    this.sqv += (-k * this.sq0 - cc * this.sqv) * dt; this.sq0 += this.sqv * dt; this.sq0 = Math.max(-.42, Math.min(.5, this.sq0));
    // 100톤 뿅망치에 눌린 동안은 납작하게 붙들려 있다가 튕겨 오른다
    if (this.flat > 0) { this.sq0 += (.5 - this.sq0) * Math.min(1, dt * 45); this.sqv = 0; if ((this.flat -= dt) <= 0) { this.sqv = -14; this.jel = 5; } }
    const p = this.pin; // 은하 배트에 맞으면 벽 사이를 굴러다닌다. w 벽까지 거리, n 남은 벽
    if (p) { this.vx = 0; this.ox += p.v * dt; this.ang += p.v * dt / this.R; if (this.ox * p.v > 0 && Math.abs(this.ox) >= p.w) { const sd = Math.sign(p.v); this.ox = sd * p.w; p.v = -sd * Math.min(p.w * 30, Math.abs(p.v) * 1.15); p.n--; p.hit(sd); if (p.n <= 0 || this.free) { this.pin = null; this.vx = p.v * .6; this.ang = Math.atan2(Math.sin(this.ang), Math.cos(this.ang)); this.av = 0; } } }
    else { this.vx += (-300 * this.ox - 15 * this.vx) * dt; this.ox += this.vx * dt; this.av += (-340 * this.ang - 13 * this.av) * dt; this.ang += this.av * dt; }
    if (this.oy < 0 || this.vy < 0) { this.vy += 1150 * dt; this.oy += this.vy * dt; if (this.oy >= 0) { const v = this.vy; this.oy = 0; this.vy = v > 190 ? -v * .24 : 0; this.sqv += Math.min(9, v * .022); this.jel += soft * 2; land(v, !this.landed); this.landed = true; } }
    this.jel *= Math.exp(-4.2 * dt); this.ph += 27 * dt; if (this.hat) this.wear(dt, ting);
    for (const d of this.dents) { d.v += (-1500 * d.d - 24 * d.v) * dt; d.d += d.v * dt; d.t = (d.t || 0) + dt; } this.dents = this.dents.filter(d => d.t < .45);
    for (let i = 0; i < this.n; i++) { if (this.wait[i] > 0) this.wait[i] -= dt; else if (this.vis[i] < this.tgt[i]) this.vis[i] = Math.min(this.tgt[i], this.vis[i] + dt * 9); }
    if (this.cut) { this.cut.t += dt; this.cut.o = 4 * Math.exp(-this.cut.t * 11); if (this.cut.t > .4) this.cut = null; }
    if (this.moodT > 0 && (this.moodT -= dt) <= 0) this.mood = this.free ? 'eye_happy' : 'eye';
    if (this.free) { this.earV += ((1 - this.ear) * 620 - 15 * this.earV) * dt; this.ear += this.earV * dt; }
  }
  // 섬광은 멈칫하는 동안에도 꺼져야 금 간 자리가 보인다
  blink(rt) { if (this.flash > 0) this.flash -= rt; for (let i = 0; i < this.n; i++) if (this.glow[i] > 0) this.glow[i] -= rt; }
  // 변형을 거꾸로 계산해서 화면 픽셀마다 원본 픽셀을 찾아 온다
  render() {
    const { N, c, R, Rc, D, px, cell, alive, vis, nb, sub, thr, shell, pal, glow } = this, core = this.face(this.mood), H = D / 2, sy = 1 - this.sq0, sx = 1 / Math.sqrt(Math.max(.35, sy)) + Math.max(0, this.sq0) * .18, ca = Math.cos(-this.ang), sa = Math.sin(-this.ang), base = this.free ? Rc : R;
    const jel = this.jel * (.25 + this.exposed), ph = this.ph, dn = this.dents, cut = this.cut, fl = this.flash > 0, crack = mixc(pal[0], INK, .62), side = mixc(pal[0], INK, .3), rc2 = Rc * Rc;
    px.fill(0);
    for (let Y = 0; Y < D; Y++) {
      const ry = Y - H, y1 = (ry - base) / sy + base, wob = jel * Math.sin(y1 * .15 + ph); if (y1 < -R - 8 || y1 > R + 2) continue;
      for (let X = 0; X < D; X++) {
        let x = (X - H) / sx + wob, y = y1;
        for (const d of dn) { const ex = x - d.x, ey = y - d.y, q = (ex * ex + ey * ey) / (d.r * d.r); if (q < 1) { const f = (1 - q) * (1 - q) * d.d; x += d.nx * f; y += d.ny * f; } }
        if (cut) { const s = (x - cut.x) * cut.dy - (y - cut.y) * cut.dx > 0 ? 1 : -1; x += s * cut.o * cut.dx - s * cut.o * .5 * cut.dy; y += s * cut.o * cut.dy + s * cut.o * .5 * cut.dx; }
        const u = Math.round(x * ca - y * sa) + c, v = Math.round(x * sa + y * ca) + c; if (u < 1 || v < 1 || u >= N - 1 || v >= N - 1) continue;
        const i = v * N + u, a = cell[i]; if (a < 0) continue; let col;
        if (alive[a]) {
          const e = nb[i], d = vis[a];
          if (fl || glow[a] > 0) col = WHITE;
          else if (e >= 0 && !alive[e]) col = crack;
          else if (e >= 0 && Math.max(d, vis[e]) > thr[i]) col = crack;
          else if (sub[i] && d > .42 + thr[i]) col = crack;
          else { const l = cell[i - 1], t = cell[i - N]; col = (l >= 0 && !alive[l]) || (t >= 0 && !alive[t]) ? pal[4] : d > .3 && ((nb[i - N] >= 0 && Math.max(d, vis[nb[i - N]]) > thr[i - N]) || (sub[i - N] && d > .42 + thr[i - N])) ? mixc(shell[i], WHITE, .35) : shell[i]; }
        } else {
          const uu = u - c, vv = v - c; if (uu * uu + vv * vv > rc2 + 8) continue; col = core[i]; if (!col) continue;
          if (fl) col = WHITE;
          else if (!this.free) { const t1 = cell[i - N - 1], t2 = i > 3 * N ? cell[i - 2 * N - 2] : -1, t3 = i > 5 * N ? cell[i - 4 * N - 3] : -1; if ((t1 >= 0 && alive[t1]) || (t2 >= 0 && alive[t2])) col = side; else if (t3 >= 0 && alive[t3]) col = mixc(col, INK, .32); }
        }
        px[Y * D + X] = col;
      }
    }
    this.g.putImageData(this.img, 0, 0); return this.cv;
  }
}
