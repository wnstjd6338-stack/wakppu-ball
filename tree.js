// 특성나무 화면. 왁스 열매를 찍으면 껍질이 깨지고, 가지와 잎이 자라면서 다음 열매가 드러난다.
// 값과 구입 처리는 game.js가 갖고 있고, 여기서는 api로 물어보기만 한다.
const TreeView = (() => {
  const U = 30, TOP = -39 * U, BOT = 6 * U, SIDE = 7 * U, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hash = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + 7.3) * 43758.5453; return v - Math.floor(v); };
  // 열매 왁스 색: 어두운 쪽부터
  const WAX = {
    weapon: ['#8a4b12', '#c07a1e', '#f2b02e', '#ffd451', '#fff3c4'], forge: ['#1c3573', '#2461b3', '#3b86d6', '#6cb9ec', '#d6f1ff'], trait: ['#4b2c8a', '#7d50c8', '#a27be0', '#c9adf7', '#efe4ff'],
    left: ['#85183f', '#c22c5e', '#ef628e', '#ff9fbb', '#ffe0e8'], right: ['#1f6b50', '#2f8f86', '#4fbfa6', '#8fe3cb', '#dcfbf0'], pal: ['#96441f', '#cf6a30', '#ff9a5e', '#ffc190', '#ffe9d6'],
    root: ['#7a1f1a', '#b93a24', '#ef6a3a', '#ffa45c', '#ffe3b8'], melt: ['#85183f', '#c22c5e', '#ef628e', '#ff9fbb', '#ffe0e8'], gold: ['#a85f12', '#dc9320', '#f9c83a', '#ffe87a', '#fffbd8'], star: ['#2a1f7a', '#4a3cb8', '#7668e0', '#aea6ff', '#eeecff'], core: ['#7a4a08', '#c98a1c', '#ffd451', '#fff0a8', '#ffffff'], mute: ['#4b3a52', '#6b5670', '#8d7890', '#ab98ab', '#cbbccb']
  };
  const famOf = n => n.kind === 'stat' ? n.x < 0 ? 'left' : 'right' : n.kind, radOf = n => ({ weapon: 17, star: 16, core: 18, melt: 15 })[n.kind] || 12, sky = n => n.kind === 'star' || n.kind === 'core';
  let cv, g, api, W = 100, H = 100, dpr = 1, steps = [2], zi = 0, sc = 2, cx = 0, cy = 0, vx = 0, vy = 0, goal = null, sel = 'd0', T = 0, drawn = -1, wake = true, lift = 0;
  const grow = {}, pop = {}, fx = [], rings = [];

  // ───────── 상태 ─────────
  const lv = n => api.level(n.id), open = n => lv(n) > 0 || n.from.every(f => api.level(f) > 0), met = n => n.kind !== 'pal' || api.met(n.q);
  const near = n => !open(n) && n.from.some(f => open(NODE[f]) && met(NODE[f]));
  const shown = n => n.kind === 'melt' || n.kind === 'root' ? api.warm() || n.kind === 'melt' && api.level('w3') > 0 : true;
  const ready = n => shown(n) && open(n) && met(n) && n.kind !== 'melt' && lv(n) < n.max && api.cost(n) <= api.purse(n);

  // ───────── 배경 띠: 뒷마당 → 노을 → 밤하늘, 아래는 흙 ─────────
  let strip = null;
  function paintStrip() {
    const h = BOT - TOP, c = strip = Art.cv(64, h), b = c.getContext('2d'), im = b.createImageData(64, h), px = new Uint32Array(im.data.buffer);
    const sky = [[.95, '#ffe9a6'], [-3, '#ffe08a'], [-7, '#ffc98a'], [-11, '#ffa79a'], [-15, '#e58bb4'], [-19, '#a878d0'], [-23, '#6a56b4'], [-27, '#3f3788'], [-31, '#282460'], [-35, '#1b1750'], [-39, '#120f3c']].map(([y, k]) => [y * U, rgb(k)]);
    const soil = ['#8a5a36', '#7a4c2f', '#683f2b', '#573428'].map(rgb), gr = ['#97e455', '#55b84e', '#2f8a46'].map(rgb), ground = Math.round(.95 * U);
    for (let y = 0; y < h; y++) for (let x = 0; x < 64; x++) {
      const wy = y + TOP, d = BAYER[((y & 3) << 2) | (x & 3)]; let col;
      if (wy < ground) { let i = 0; while (i < sky.length - 2 && wy < sky[i + 1][0]) i++; const t = clamp((sky[i][0] - wy) / (sky[i][0] - sky[i + 1][0]), 0, 1), q = clamp(Math.floor(t * 3 + d + .5), 0, 3) / 3; col = mixc(sky[i][1], sky[i + 1][1], q); }
      else { const e = wy - ground - (hash(x >> 1, 3) * 3 | 0); col = e < 2 ? gr[0] : e < 5 ? gr[1] : e < 7 ? gr[2] : soil[clamp(Math.floor((e - 7) / 34 + d * .8), 0, 3)]; if (e > 12 && hash(x >> 1, y >> 1) > .985) col = soil[0]; if (e > 12 && hash((x + 9) >> 1, y >> 1) > .985) col = soil[3]; }
      px[y * 64 + x] = col;
    }
    b.putImageData(im, 0, 0);
  }

  // ───────── 가지 ─────────
  const pathOf = (a, b) => { // 점과 굵기의 목록
    const x0 = a.x * U, y0 = a.y * U, x1 = b.x * U, y1 = b.y * U, trunk = b.kind === 'weapon', d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 2), out = [];
    const mx = trunk ? (x0 + x1) / 2 + (b.w & 1 ? 5 : -5) : x0 + (x1 - x0) * .62, my = trunk ? (y0 + y1) / 2 : y0 + (y1 - y0) * .05 + 3, w0 = trunk ? 12 - b.w * .55 : b.kind === 'root' || b.kind === 'melt' ? 6 : a.kind === 'weapon' ? 6 : 5, w1 = trunk ? 11.4 - b.w * .55 : b.kind === 'melt' ? 6 : 3;
    for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; out.push([u * u * x0 + 2 * u * t * mx + t * t * x1, u * u * y0 + 2 * u * t * my + t * t * y1, w0 + (w1 - w0) * t]); } return out;
  };
  const paths = {}, woods = {};
  function wood(c, P, ox, oy, upto = 1, root) {
    const n = Math.ceil(P.length * upto), tone = root ? ['#5a1f18', '#a8482a', '#e0763c'] : ['#5a2c26', '#94552f', '#c98a55'];
    c.fillStyle = PAL.k; for (let i = 0; i < n; i++) { const [x, y, w] = P[i], r = Math.round(w / 2) + 1; c.fillRect(Math.round(x - ox) - r, Math.round(y - oy) - r, r * 2, r * 2); }
    for (const [k, dx, dy, cut] of [[1, 0, 0, 0], [0, 1, 1, .5], [2, -1, -1, .55]]) { c.fillStyle = tone[k]; for (let i = 0; i < n; i++) { const [x, y, w] = P[i], s = Math.max(1, Math.round(w * (1 - cut))); const q = Math.round(w / 2); if (k === 1) c.fillRect(Math.round(x - ox) - q, Math.round(y - oy) - q, q * 2, q * 2); else if (k === 0) c.fillRect(Math.round(x - ox) + q - Math.ceil(s / 2), Math.round(y - oy) + q - Math.ceil(s / 2), Math.ceil(s / 2), Math.ceil(s / 2)); else if (w > 3) c.fillRect(Math.round(x - ox) - q, Math.round(y - oy) - q, Math.max(1, s >> 1), Math.max(1, s >> 1)); } }
  }
  function drawEdge(a, b, X, Y) {
    const id = b.id, P = paths[id] || (paths[id] = pathOf(a, b)), on = lv(b) > 0 || b.kind === 'melt', root = b.kind === 'root' || b.kind === 'melt', k = grow[id];
    if (on && k === undefined) { let c = woods[id]; if (!c) { const xs = P.map(p => p[0]), ys = P.map(p => p[1]), x0 = Math.floor(Math.min(...xs)) - 9, y0 = Math.floor(Math.min(...ys)) - 9; c = Art.cv(Math.ceil(Math.max(...xs)) - x0 + 10, Math.ceil(Math.max(...ys)) - y0 + 10); wood(c.getContext('2d'), P, x0, y0, 1, root); c.ox = x0; c.oy = y0; woods[id] = c; } g.drawImage(c, Math.round(X) + c.ox, Math.round(Y) + c.oy); return; }
    // 아직 안 자란 가지는 점선
    g.fillStyle = b.y < -19 ? '#ffffff' : PAL.k; g.globalAlpha = .38; for (let i = 3; i < P.length; i += 4) g.fillRect(Math.round(P[i][0] + X) - 1, Math.round(P[i][1] + Y) - 1, 2, 2); g.globalAlpha = 1;
    if (on) wood(g, P, -X, -Y, clamp(k, .05, 1), root);
  }

  // 이웃한 별을 잇는 선. 둘 다 초월하면 환하게 이어지고, 열두 개가 모이면 왁뿌볼 얼굴이 떠오른다
  function constellation(X, Y) {
    const R = NODES.filter(n => n.kind === 'star'), C = NODE.core, lit = R.filter(n => lv(n) > 0).length; if (!R.some(n => open(n) || near(n))) return;
    const dots = (a, b, on, k) => { const x0 = a.x * U, y0 = a.y * U, dx = b.x * U - x0, dy = b.y * U - y0, n = Math.hypot(dx, dy) / (on ? 1 : 5) | 0; for (let i = 0; i <= n; i++) { const t = i / (n || 1); if (on) { const g1 = !calm && Math.abs((T * .5 + k * .083) % 1 - t) < .07; g.fillStyle = g1 ? '#ffffff' : i % 3 ? '#8f86ee' : '#c9c3ff'; const q = g1 ? 3 : 2; g.fillRect(Math.round(x0 + dx * t + X) - (q >> 1), Math.round(y0 + dy * t + Y) - (q >> 1), q, q); } else { g.fillStyle = '#8f86ee'; g.globalAlpha = .55; g.fillRect(Math.round(x0 + dx * t + X), Math.round(y0 + dy * t + Y), 1, 1); g.globalAlpha = 1; } } };
    dots({ x: 0, y: NODE.w11.y - .6 }, R[0], false, 0); R.forEach((n, i) => { const m = R[(i + 1) % R.length]; dots(n, m, lv(n) > 0 && lv(m) > 0, i); });
    if (lit === R.length) { const cx = C.x * U + X, cy = C.y * U + Y, tw = i => calm || (T * 1.3 + i * .37) % 1 > .12; [-1, 1].forEach((s, i) => { for (let j = 0; j < 6; j++) if (tw(i + j)) { g.fillStyle = '#fff5c4'; g.fillRect(Math.round(cx + s * 34) - 2, Math.round(cy - 42 + j * 3), 4, 3); } }); for (let j = -6; j <= 6; j++) if (tw(j + 9)) { g.fillStyle = '#fff5c4'; g.fillRect(Math.round(cx + j * 4) - 1, Math.round(cy + 44 - j * j * .36), 3, 3); } }
  }

  // ───────── 열매 ─────────
  const fruits = {};
  // form: wax 덮임, dim 아직 못 사는 덮임, open 깨진 껍질, max 황금 테
  function fruit(fam, r, form, icon, swap) {
    const id = [fam, r, form, icon, swap].join(); if (fruits[id]) return fruits[id];
    const D = r * 2 + 3, c = Art.cv(D, D), b = c.getContext('2d'), im = b.createImageData(D, D), px = new Uint32Array(im.data.buffer), m = r + 1, R0 = WAX[form === 'max' ? 'gold' : fam].map(rgb), ramp = form === 'dim' ? R0.map((v, i) => mixc(v, rgb(WAX.mute[Math.min(4, i)]), .5)) : R0, cream = ['#e9cf97', '#f6e3b4', '#fff6dc', '#ffffff'].map(rgb), cut = form === 'open' || form === 'max';
    for (let y = 0; y < D; y++) for (let x = 0; x < D; x++) {
      const X = x - m, Y = y - m, q = Math.hypot(X, Y); if (q > r + .35) continue; const i = y * D + x; if (q > r - .75) { px[i] = INK; continue; }
      const nx = X / r, ny = Y / r, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)), l = Math.pow(Math.max(0, -.46 * nx - .62 * ny + .63 * nz + .2) / 1.2, .9), d = BAYER[((y & 3) << 2) | (x & 3)] * .6, a = Math.atan2(Y, X) * 2.55 + 9, edge = r - 3.1 - 1.9 * hash(Math.floor(a), r) * (a % 1 > .5 ? .6 : 1);
      if (cut && q < edge) { px[i] = q > edge - 1.1 ? ramp[0] : cream[clamp(Math.floor((X + Y < -r * .5 ? 3 : X + Y > r * .62 ? 1 : 2) + d * .5), 0, 3)]; continue; }
      px[i] = ramp[clamp(Math.floor(l * 5 + d), 0, 4)];
    }
    if (!cut) { const hl = (x, y) => { px[(m + y) * D + m + x] = ramp[4]; }; const s = Math.round(r * .5); for (const [x, y] of [[-s, -s], [-s + 1, -s - 1], [-s - 1, -s + 1], [-s + 1, -s], [-s, -s + 1]]) hl(x, y); }
    b.putImageData(im, 0, 0);
    const t = icon && Art.sprite(icon, cut ? swap : WAX[form === 'dim' ? 'mute' : fam][0]); if (t) { const x = m - (t.width >> 1), y = m - (t.height >> 1); if (!cut) { b.globalAlpha = .9; b.drawImage(Art.sprite(icon, ramp4(fam, form)), x + 1, y + 1); } b.drawImage(t, x, y); b.globalAlpha = 1; }
    return fruits[id] = c;
  }
  const ramp4 = (fam, form) => WAX[form === 'dim' ? 'mute' : fam][3];

  function drawNode(n, X, Y) {
    const x = Math.round(n.x * U + X), y = Math.round(n.y * U + Y), r = radOf(n), l = lv(n), fam = famOf(n), k = pop[n.id], on = l > 0 || n.kind === 'melt', can = ready(n);
    if (!open(n) && n.kind !== 'melt') { // 다음에 나올 열매의 그림자
      const arm = n.kind === 'weapon' || n.kind === 'star', c = fruit('mute', arm ? 15 : sky(n) ? 15 : 9, 'dim', arm ? '' : n.icon && sky(n) ? n.icon : 'i_q'); g.globalAlpha = .62; g.drawImage(c, x - (c.width >> 1), y - (c.height >> 1)); if (arm) { const w = sky(n) ? Art.sprite(WEAPONS[n.w].id + 'X', 'mist') : Art.sprite(WEAPONS[n.w].id, 'ink'); g.drawImage(w, x - (w.width >> 1), y - (w.height >> 1)); } g.globalAlpha = 1; return;
    }
    const known = met(n), form = on ? l >= n.max && n.max > 1 ? 'max' : n.max === 1 && n.kind === 'trait' ? 'max' : 'open' : can ? 'wax' : 'dim', c = fruit(known ? fam : 'mute', r, known ? form : 'dim', known ? n.icon : 'i_q', known && n.kind === 'pal' && api.goldPal(n.q) ? 'gold' : n.swap);
    const hop = can && !calm && !on ? Math.max(0, Math.sin(T * 4 + n.x * 2)) * 2 | 0 : 0, z = k === undefined ? 1 : k < .07 ? 1.3 : k < .14 ? .9 : 1.08, w = c.width * z, h = c.height * z;
    if (sky(n)) { const q = r + (on ? 9 : can ? 7 : 4) + (calm ? 0 : Math.round(Math.sin(T * 3 + n.x) * (can || on ? 1.5 : 0))); for (const [d, w, col] of [[q, 5, WAX[fam][on || can ? 1 : 0]], [q - 2, 3, WAX[fam][on ? 4 : can ? 3 : 1]]]) { g.fillStyle = col; for (let i = 0; i <= d; i++) { const t = Math.max(1, Math.round(w * (1 - i / d) * 2.2)); g.fillRect(x + i, y - (t >> 1), 1, t); g.fillRect(x - i, y - (t >> 1), 1, t); g.fillRect(x - (t >> 1), y + i, t, 1); g.fillRect(x - (t >> 1), y - i, t, 1); } } } // 별은 네 갈래 빛살을 두른다
    else { g.fillStyle = PAL.k; g.globalAlpha = .22; g.fillRect(x - r + 3, y + r + 1, r * 2 - 6, 2); g.globalAlpha = 1; }
    g.drawImage(c, Math.round(x - w / 2), Math.round(y - h / 2 - hop), Math.round(w), Math.round(h));
    if (n.kind === 'star') { const s = Art.sprite(WEAPONS[n.w].id + 'X', on ? undefined : can ? 'night' : 'mist'); g.drawImage(s, x - (s.width >> 1), y - (s.height >> 1) - hop); for (let i = 0; i < l; i++) g.drawImage(Art.sprite('pip'), x - l * 4 + i * 8, y + r + 1 - Math.abs(i - (l - 1) / 2) | 0); }
    if (n.kind === 'weapon') { const s = on ? Art.sprite(...api.look(n.w)) : Art.sprite(WEAPONS[n.w].id, WAX[can ? 'weapon' : 'mute'][0]); g.drawImage(s, x - (s.width >> 1), y - (s.height >> 1) - hop); if (on && api.cur() === n.w) { const q = Math.round(Math.sin(T * 5)); g.fillStyle = '#fff'; for (const e of [-1, 1]) { g.fillRect(x + e * (r + 4 + q) - 1, y - 3, 2, 6); } } }
    if (n.inf) { const s = Art.sprite('i_inf'); g.drawImage(s, x - 5, y - r - 4); }
    if (n.max > 1 && l > 0 && l < n.max && !n.inf && n.kind !== 'root' && !sky(n) || n.kind === 'root' && n.max < 100 && l > 0) { const bw = 18, f = Math.max(1, Math.round((bw - 2) * Math.min(1, l / n.max))); g.fillStyle = PAL.k; g.fillRect(x - 10, y + r - 2, bw + 2, 6); g.fillStyle = '#6b4a4f'; g.fillRect(x - 9, y + r - 1, bw, 4); g.fillStyle = l >= n.max ? '#ffe05c' : '#97e455'; g.fillRect(x - 9, y + r - 1, f + 2, 4); if (n.kind === 'forge' && l < FORGE_AT) { g.fillStyle = '#fff'; g.fillRect(x, y + r - 1, 1, 4); } }
    else if (l > 0 && (n.inf || n.max >= 1e5)) { const s = Art.num(String(l)); g.drawImage(s, x - (s.width >> 1), y + r - 4); }
    if (can && on) { const s = Art.sprite('u_up'), q = calm ? 0 : Math.round(Math.sin(T * 6 + n.y) * 1.2); g.drawImage(s, x + r - 5, y - r - 2 + q); }
    else if (can && !calm && (T * .9 + hash(n.x, n.y)) % 1 < .3) { const s = Art.sprite((T * 10 | 0) & 1 ? 'spot0' : 'spot1', 'white'); g.drawImage(s, x + r - 9, y - r - 1); }
    if (sel === n.id) { const q = r + 4 + (calm ? 0 : (T * 3 | 0) & 1); for (const [col, o] of [[PAL.k, 1], ['#fff', 0]]) { g.fillStyle = col; for (const e of [-1, 1]) for (const f of [-1, 1]) { const px = x + e * q - 1, py = y + f * q - 1; g.fillRect((e < 0 ? px : px - 5) - o, py - o, 7 + o * 2, 2 + o * 2); g.fillRect(px - o, (f < 0 ? py : py - 5) - o, 2 + o * 2, 7 + o * 2); } } }
  }
  function leaves(n, X, Y) {
    const l = lv(n); if (!l || n.kind === 'root' || n.kind === 'melt' || sky(n) || grow[n.id] < .8) return; const r = radOf(n), full = l >= n.max, c = n.kind === 'weapon' ? 6 : 2 + Math.ceil(3 * Math.min(1, l / Math.min(n.max, 10)));
    for (let i = 0; i < c; i++) { const a = hash(n.x * 3 + i, n.y) * 6.283, s = Art.sprite(hash(i, n.x) > .45 ? 'leaf1' : 'leaf2'), d = r + 1 + hash(n.y, i) * 5; g.drawImage(s, Math.round(n.x * U + X + Math.cos(a) * d - s.width / 2), Math.round(n.y * U + Y + Math.sin(a) * d * .9 - s.height / 2)); }
    if (full && n.kind !== 'weapon') for (let i = 0; i < 3; i++) { const a = hash(n.x + i * 5, n.y + 2) * 6.283, s = Art.sprite('flower'); g.drawImage(s, Math.round(n.x * U + X + Math.cos(a) * (r + 5) - 3), Math.round(n.y * U + Y + Math.sin(a) * (r + 3) - 3)); }
  }

  // ───────── 한 프레임 ─────────
  function size() {
    const r = cv.getBoundingClientRect(); dpr = window.devicePixelRatio || 1; if (r.width < 20 || r.height < 20) return; const at = zi === steps.length - 1;
    steps = [...new Set([.85, 1.35, 2].map(k => Math.max(1, Math.round(k * dpr))))]; zi = at ? steps.length - 1 : Math.min(zi, steps.length - 1); sc = steps[zi]; W = Math.ceil(r.width * dpr / sc); H = Math.ceil(r.height * dpr / sc); cv.width = W; cv.height = H; g.imageSmoothingEnabled = false; keep(); wake = true;
  }
  const keep = () => { const hx = Math.max(0, SIDE - W / 2), lo = TOP + H / 2, hi = BOT - H / 2; cx = clamp(cx, -hx, hx); cy = lo > hi ? (lo + hi) / 2 : clamp(cy, lo, hi); };
  function setZoom(i, ax = 0, ay = 0) { i = clamp(i, 0, steps.length - 1); if (i === zi) return; const o = sc; zi = i; sc = steps[i]; const k = 1 / o - 1 / sc; cx += ax * dpr * k; cy += ay * dpr * k; goal = null; size(); api.zoomed(zi === steps.length - 1); }
  function draw(rt) {
    if (!g || !cv.width || W < 12) return; T += rt; let move = fx.length || rings.length || ptr.size;
    if (goal) { const k = calm ? 1 : 1 - Math.exp(-rt * 11); cx += (goal[0] - cx) * k; cy += (goal[1] - cy) * k; if (Math.hypot(goal[0] - cx, goal[1] - cy) < .6) goal = null; keep(); move = 1; }
    else if (!ptr.size && Math.hypot(vx, vy) > 4) { cx += vx * rt; cy += vy * rt; vx *= Math.exp(-rt * 5); vy *= Math.exp(-rt * 5); keep(); move = 1; }
    for (const k in grow) { move = 1; if ((grow[k] += rt * 3.4) >= 1) delete grow[k]; } for (const k in pop) { move = 1; if ((pop[k] += rt) > .2) delete pop[k]; }
    if (!move && !wake && T - drawn < .1) return; wake = false; drawn = T;
    const X = Math.round(W / 2 - cx), Y = Math.round(H / 2 - cy); g.globalAlpha = 1;
    const sy = -TOP - Y; g.fillStyle = '#120f3c'; g.fillRect(0, 0, W, H); for (let x = ((X % 64) + 64) % 64 - 64; x < W; x += 64) g.drawImage(strip, x, -sy); if (Y + BOT < H) { g.fillStyle = '#573428'; g.fillRect(0, Y + BOT - 1, W, H); }
    const seen = (x, y, m) => x > -m && y > -m && x < W + m && y < H + m;
    for (let i = 0; i < 130; i++) { const y = -(18 + 21 * hash(i, 1)) * U, x = (hash(i, 2) - .5) * 2.4 * SIDE; if (seen(x + X, y + Y, 2) && (calm || (T * (.4 + hash(i, 4)) + hash(i, 3)) % 1 > .12)) { g.fillStyle = hash(i, 5) > .7 ? '#ffe9a8' : '#fff'; const s = hash(i, 6) > .85 ? 2 : 1; g.fillRect(Math.round(x + X), Math.round(y + Y), s, s); } }
    if (seen(5.3 * U + X, -35.9 * U + Y, 24)) g.drawImage(Art.sprite('moon'), Math.round(5 * U + X), Math.round(-36.2 * U + Y));
    for (let i = 0; i < 9; i++) { const c = Art.sprite('cloud'), y = -(3 + i * 1.75) * U, x = ((hash(i, 8) * 500 + (calm ? 0 : T * (2 + i % 3))) % 520) - 260; if (seen(x + X, y + Y, 30)) { g.globalAlpha = .8; g.drawImage(c, Math.round(x + X), Math.round(y + Y)); g.globalAlpha = 1; } }
    const vis = NODES.filter(n => shown(n) && (open(n) || near(n) || n.kind === 'melt')), on = vis.filter(n => seen(n.x * U + X, n.y * U + Y, 80));
    for (let i = -8; i < 9; i++) { const s = Art.sprite('tuft'), x = (i + hash(i, 9)) * 27 + X; if (seen(x, .9 * U + Y, 12)) g.drawImage(s, Math.round(x), Math.round(.95 * U + Y) - 2); }
    constellation(X, Y); for (const w of [0, 1]) for (const n of on) if (n.from.length && !sky(n) && (n.kind === 'weapon') === !!w) drawEdge(NODE[n.from[0]], n, X, Y); for (const n of on) leaves(n, X, Y); for (const n of on) drawNode(n, X, Y);
    for (const r of rings) { r.t += rt; const k = r.t / .3, q = r.r + 26 * k; g.fillStyle = k < .5 ? '#fff' : '#ffe9a8'; for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; g.fillRect(Math.round(r.x + X + Math.cos(a) * q), Math.round(r.y + Y + Math.sin(a) * q), k < .4 ? 3 : 2, k < .4 ? 3 : 2); } } for (let i = rings.length - 1; i >= 0; i--) if (rings[i].t > .3) rings.splice(i, 1);
    for (const p of fx) { p.l -= rt; p.vy += 520 * rt; p.x += p.vx * rt; p.y += p.vy * rt; g.fillStyle = PAL.k; g.fillRect(Math.round(p.x + X) - 1, Math.round(p.y + Y) - 1, p.s + 2, p.s + 2); g.fillStyle = p.c; g.fillRect(Math.round(p.x + X), Math.round(p.y + Y), p.s, p.s); } for (let i = fx.length - 1; i >= 0; i--) if (fx[i].l <= 0) fx.splice(i, 1);
  }

  // ───────── 반응 ─────────
  // 찍은 순간: 첫 레벨은 껍질이 깨지고, 그다음부터는 작게 튄다
  function bought(id, first, full) {
    const n = NODE[id], ramp = WAX[famOf(n)], x = n.x * U, y = n.y * U, r = radOf(n); pop[id] = 0; if (first) grow[id] = 0; if (calm) return;
    for (let i = 0; i < (first ? 26 : full ? 20 : 7); i++) { const a = Math.random() * 6.283, v = 40 + Math.random() * (first ? 150 : 80); fx.push({ x: x + Math.cos(a) * r * .7, y: y + Math.sin(a) * r * .7, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 70, l: .35 + Math.random() * .4, c: full && !first ? ['#ffe05c', '#fff5c4', '#ff9fbb'][i % 3] : ramp[1 + i % 4], s: first && i % 3 ? 3 : 2 }); }
    if (first || full) rings.push({ x, y, r: r - 2, t: 0 });
  }
  function select(id, go) { sel = id; wake = true; if (go) { const n = NODE[id]; goal = [n.x * U, n.y * U]; vx = vy = 0; if (sc !== steps[steps.length - 1] && go === 2) setZoomKeep(); } api.select(id); }
  function setZoomKeep() { const q = goal; zi = steps.length - 1; size(); goal = q; api.zoomed(true); }
  const ptr = new Map(); let moved = 0, pinch = 0, lastT = 0;
  function hit(e) { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * dpr / sc - W / 2 + cx, y = (e.clientY - r.top) * dpr / sc - H / 2 + cy, slack = Math.max(4, 22 * dpr / sc); let b = null, bd = 1e9; for (const n of NODES) { if (!shown(n) || !(open(n) || near(n) || n.kind === 'melt')) continue; const d = Math.hypot(n.x * U - x, n.y * U - y) - radOf(n); if (d < slack - 10 && d < bd) { bd = d; b = n; } } return b; }
  function bind() {
    cv.addEventListener('pointerdown', e => { ptr.set(e.pointerId, [e.clientX, e.clientY]); try { cv.setPointerCapture(e.pointerId); } catch (x) { } if (ptr.size === 1) { moved = 0; vx = vy = 0; goal = null; lastT = performance.now(); } else { const [a, b] = [...ptr.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); moved = 99; } });
    cv.addEventListener('pointermove', e => {
      const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]);
      if (ptr.size > 1) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), r = cv.getBoundingClientRect(), mx = (a[0] + b[0]) / 2 - r.left - r.width / 2, my = (a[1] + b[1]) / 2 - r.top - r.height / 2; if (d > pinch * 1.25) { setZoom(zi + 1, mx, my); pinch = d; } else if (d < pinch * .8) { setZoom(zi - 1, mx, my); pinch = d; } return; }
      moved += Math.abs(dx) + Math.abs(dy); if (moved < 7) return; const k = dpr / sc, now = performance.now(), dt = Math.max(.004, (now - lastT) / 1000); lastT = now; cx -= dx * k; cy -= dy * k; vx = vx * .5 - dx * k / dt * .5; vy = vy * .5 - dy * k / dt * .5; keep();
    });
    const end = e => { if (!ptr.delete(e.pointerId) || ptr.size) return; if (performance.now() - lastT > 90) vx = vy = 0; if (moved < 7 && e.type === 'pointerup') { const n = hit(e); if (n) { if (zi < steps.length - 1 && steps.length > 1) select(n.id, 2); else if (sel === n.id && open(n)) api.buy(n.id); else select(n.id); } } };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    cv.addEventListener('wheel', e => { e.preventDefault(); const r = cv.getBoundingClientRect(); if (e.ctrlKey || e.metaKey) { if (performance.now() - lastT > 180) { lastT = performance.now(); setZoom(zi + (e.deltaY < 0 ? 1 : -1), e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2); } return; } goal = null; vx = vy = 0; cx += e.deltaX * dpr / sc * .8; cy += e.deltaY * dpr / sc * .8; keep(); wake = true; }, { passive: false });
    cv.addEventListener('keydown', e => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (e.key === 'Enter') { e.preventDefault(); api.buy(sel); return; } if (!d) return; e.preventDefault();
      const a = NODE[sel]; let b = null, bd = 1e9; for (const n of NODES) { if (n === a || !shown(n) || !(open(n) || near(n) || n.kind === 'melt')) continue; const dx = n.x - a.x, dy = n.y - a.y, f = dx * d[0] + dy * d[1], s = Math.abs(dx * d[1]) + Math.abs(dy * d[0]); if (f > .2 && f + s * 2.2 < bd) { bd = f + s * 2.2; b = n; } } if (b) select(b.id, 1);
    });
  }
  return {
    init(el, a) { cv = el; g = cv.getContext('2d'); api = a; paintStrip(); zi = 9; steps = [2]; zi = 0; size(); cy = -1.1 * U; keep(); bind(); new ResizeObserver(size).observe(cv); },
    ring(id) { const n = NODE[id]; if (!calm) for (let i = 0; i < 3; i++) rings.push({ x: n.x * U, y: n.y * U, r: 10 + i * 7, t: -i * .08 }); wake = true; },
    draw, size, bought, select, ready, open, met, near, shown, get sel() { return sel; }, get whole() { return zi === 0 && steps.length > 1; },
    toggle() { if (zi === steps.length - 1) { const c = [cx, cy]; setZoom(0); [cx, cy] = c; keep(); } else select(sel, 2); }, touch() { wake = true; }, clear() { for (const k in grow) delete grow[k]; wake = true; }
  };
})();
