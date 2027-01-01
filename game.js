// 왁뿌상회 본체
{
  const $ = id => document.getElementById(id), rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = a => a[Math.random() * a.length | 0];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ───────── 저장 ─────────
  const KEY = 'wakppu.v1';
  const fresh = () => ({ v: 1, g: 0, tot: 0, heat: 0, heatAll: 0, melts: 0, stage: 1, best: 1, ball: 0, auto: true, cur: 0, w: WEAPONS.map((_, i) => i ? 0 : 1), u: Object.fromEntries(UPGRADES.map(u => [u.id, 0])), s: SQUISH.map(() => 0), n: SQUISH.map(() => 0), ng: SQUISH.map(() => 0), p: Object.fromEntries(PERKS.map(p => [p.id, 0])), broke: 0, hits: 0, maxCombo: 0, played: 0, at: Date.now(), opt: { sfx: .9, bgm: .35, shake: calm ? 0 : 1, vib: 1 } });
  let S = fresh();
  const adopt = o => {
    if (!o || o.v !== 1) return false; const f = fresh(), num = (v, d) => Number.isFinite(v) && v >= 0 ? v : d;
    for (const k of ['g', 'tot', 'heat', 'heatAll', 'melts', 'stage', 'best', 'ball', 'cur', 'broke', 'hits', 'maxCombo', 'played', 'at']) f[k] = num(o[k], f[k]);
    for (const k of ['w', 's', 'n', 'ng']) f[k] = f[k].map((d, i) => num(o[k] && o[k][i], d)); for (const k of ['u', 'p', 'opt']) for (const j in f[k]) f[k][j] = num(o[k] && o[k][j], f[k][j]);
    f.auto = o.auto !== false; f.w[0] = Math.max(1, f.w[0]); f.stage = clamp(f.stage | 0, 1, 1e4); f.best = Math.max(f.stage, f.best | 0); f.ball = clamp(f.ball | 0, 0, PER_STAGE - 1); if (!f.w[f.cur]) f.cur = 0; S = f; return true;
  };
  const save = () => { S.at = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };
  const load = () => { try { return adopt(JSON.parse(localStorage.getItem(KEY))); } catch (e) { return false; } };

  // ───────── 숫자 ─────────
  const UNIT = ['', '만', '억', '조', '경', '해', '자', '양', '구', '간', '정', '재', '극'];
  function fmt(n, small) {
    if (!(n > 0)) return '0'; if (n < 1e4) return small && n < 100 && n % 1 ? n.toFixed(1) : String(Math.floor(n)).replace(/\B(?=(\d{3})+$)/g, ','); if (!isFinite(n)) return '끝없음';
    const u = Math.floor(Math.log10(n) / 4); if (u >= UNIT.length) return n.toExponential(2).replace('+', ''); const v = n / Math.pow(10, u * 4); return (v >= 1000 ? Math.floor(v) : v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)) + UNIT[u];
  }
  const fmtC = n => n < 1e32 ? fmt(n).replace(/,/g, '') : n.toExponential(1).replace('+', '');

  // ───────── 능력치 ─────────
  const perkDmg = () => 1 + S.p.hot, power = () => Eco.power(S.u.power) * perkDmg();
  const comboMul = () => 1 + Math.min(combo, 100) * Eco.combo(S.u.combo);
  const hitDmg = i => power() * WEAPONS[i].mul * Eco.wlv(S.w[i]);
  const cdOf = i => WEAPONS[i].cd * Eco.speed(S.u.speed);
  const pal1 = i => Eco.sdps(SQUISH[i], S.s[i], S.n[i]) * power() * Eco.friend(S.u.friend);
  const palDps = () => SQUISH.reduce((a, _, i) => a + pal1(i), 0);
  const gain = () => Eco.bag(S.u.bag) * (1 + .5 * S.p.rich);
  const goldP = () => (3 + S.p.gold) / 100, feverLen = () => 8 + S.p.long, startStage = () => 1 + S.p.head * 3;
  const earn = n => { S.g += n; S.tot += n; };

  // ───────── 화면 ─────────
  const view = $('view'), stage = $('stage'), g0 = view.getContext('2d'); let W = 200, H = 200, sc = 2, cx = 100, base = 150, tableY = 140, bg = null, rays = null, g = g0;
  function resize() {
    const r = stage.getBoundingClientRect(), dpr = window.devicePixelRatio || 1, dw = r.width * dpr, dh = r.height * dpr; if (dw < 10 || dh < 10) return;
    sc = Math.max(1, Math.floor(Math.min(dw / 164, dh / 150))); W = Math.ceil(dw / sc); H = Math.ceil(dh / sc); view.width = W; view.height = H; view.style.width = W * sc / dpr + 'px'; view.style.height = H * sc / dpr + 'px'; g0.imageSmoothingEnabled = false;
    cx = W >> 1; const th = clamp(H * .27 | 0, 44, 74); tableY = H - th; base = tableY + 17; paintBg();
    const n = W * tableY; rays = { a: new Uint8Array(n), img: new ImageData(W, tableY) }; for (let y = 0; y < tableY; y++) for (let x = 0; x < W; x++) rays.a[y * W + x] = (Math.atan2(y - base + 38, x - cx) / Math.PI + 1) * 128;
    rays.px = new Uint32Array(rays.img.data.buffer); rays.cv = Art.cv(W, tableY);
  }
  let slots = [];
  function paintBg() {
    const M = MATERIALS[ball ? ball.mat : Eco.matOf(S.stage)], c = bg = Art.cv(W, H), b = c.getContext('2d'), R = (x, y, w, h, col) => { b.fillStyle = col; b.fillRect(x | 0, y | 0, w | 0, h | 0); };
    R(0, 0, W, H, M.wall); const mo = Art.sprite('motif' + M.motif, M.wall2); for (let y = 0, j = 0; y < tableY; y += 18, j++) for (let x = (j & 1 ? 12 : 0) + (cx % 24) - 36; x < W; x += 24) b.drawImage(mo, x, y);
    // 전등 불빛 (밝기 세 단계)
    b.globalAlpha = .1; for (const [rx, ry] of [[82, 76], [62, 58], [44, 42]]) disc2(b, cx, base - 42, rx, ry, '#fff5c4'); b.globalAlpha = 1;
    // 진열장
    const wide = W > 250, per = wide ? 3 : 2, rowsN = wide ? 2 : 3, sw = per * 22 + 4, gap = clamp((tableY - 34) / rowsN | 0, 23, 34), top = clamp(tableY - 12 - gap * rowsN, 20, 60), side = wide ? clamp((cx - 62 - sw) / 2 | 0, 2, 60) : 1; slots = [];
    for (const s of [0, 1]) for (let r = 0; r < rowsN; r++) {
      const x = s ? W - side - sw : side, y = top + gap * (r + 1) - 2; R(x - 1, y, sw + 2, 5, PAL.k); R(x, y, sw, 2, PAL.t); R(x, y + 2, sw, 2, PAL.b); R(x + 4, y + 5, 3, 4, PAL.n); R(x + sw - 7, y + 5, 3, 4, PAL.n);
      for (let k = 0; k < per; k++) { const i = (s * rowsN * per) + r * per + k; slots[i] = { x: x + 2 + k * 22 + 11, y }; }
    }
    SQUISH.forEach((q, i) => { const sl = slots[i], sp = Art.sprite('s_' + q.id, S.n[i] ? S.ng[i] ? 'gold' : undefined : M.wall2); if (sl) b.drawImage(sp, sl.x - 10, sl.y - sp.height); });
    b.drawImage(Art.sprite('lamp'), cx - 15, -4);
    // 탁자
    R(0, tableY - 1, W, 1, PAL.k); R(0, tableY, W, H - tableY, '#c98a55'); R(0, tableY, W, 2, '#f0bd85'); R(0, tableY + 2, W, 2, '#dba067');
    for (let y = tableY + 14, k = 0; y < H; y += 13, k++) { R(0, y, W, 1, '#a96c40'); R(0, y + 1, W, 1, '#d99c65'); for (let x = (k * 67 + 20) % 90; x < W; x += 90) R(x, y - 12, 1, 12, '#a96c40'); }
    for (let k = 0; k < W / 9; k++) { const x = (k * 53 + 11) % W, y = tableY + 6 + (k * 37) % Math.max(8, H - tableY - 8); R(x, y, 5 + k % 6, 1, '#b97a4a'); }
    disc2(b, cx, base + 1, 51, 11, PAL.k); disc2(b, cx, base, 50, 10, '#ef628e'); disc2(b, cx, base - 1, 46, 8, '#ffd3de'); disc2(b, cx, base - 1, 41, 6, '#ff9fbb');
    if (W > 330) b.drawImage(Art.sprite('capsule'), 8, tableY - 15);
  }
  function disc2(c, x, y, rx, ry, col) { c.fillStyle = col; for (let j = -ry; j <= ry; j++) { const w = Math.round(rx * Math.sqrt(1 - j * j / (ry * ry + .01))); c.fillRect(Math.round(x - w), Math.round(y + j), w * 2 + 1, 1); } }
  const disc = (x, y, r, col) => { if (r >= .5) disc2(g, x, y, Math.round(r), Math.round(r), col); };
  function ring(x, y, r, th, col) { g.fillStyle = col; const n = Math.max(12, r * 6 | 0); for (let i = 0; i < n; i++) { const a = i / n * 6.2832; g.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * .94), th, th); } }
  function bar(x0, y0, x1, y1, th, col) { g.fillStyle = col; const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0; for (let i = 0; i <= n; i++) { const t = i / (n || 1), w = typeof th === 'function' ? th(t) : th; if (w >= .6) g.fillRect(Math.round(x0 + (x1 - x0) * t - w / 2), Math.round(y0 + (y1 - y0) * t - w / 2), Math.ceil(w), Math.ceil(w)); } }
  let camX = 0, camY = 0;
  function spr(img, x, y, ang = 0, px = img.width / 2, py = img.height / 2, sx = 1, sy = 1) { const c = Math.cos(ang), s = Math.sin(ang); g.setTransform(c * sx, s * sx, -s * sy, c * sy, Math.round(x) + camX, Math.round(y) + camY); g.drawImage(img, -Math.round(px), -Math.round(py)); g.setTransform(1, 0, 0, 1, camX, camY); }

  // ───────── 상태 ─────────
  let ball = null, next = 0, combo = 0, comboT = 0, comboPop = 0, fever = 0, gauge = 0, freeze = 0, shake = 0, kickX = 0, kickY = 0, flash = 0, flashC = '#fff', dim = 0, T = 0, world = 0, spot = null, spotT = 0, zoom = 0;
  const parts = [], shards = [], puffs = [], pops = [], swings = [], rings = [], flyers = [], bolts = [], pals = []; let pitch = 0, pitchT = 0, lastTick = 0, lastWord = 0, tickCount = 0;
  const bx = () => cx + ball.ox, by = () => base - ball.R + ball.oy;

  function spawn() {
    const mat = Eco.matOf(S.stage), boss = S.ball === PER_STAGE - 1, a = mat * 2, b = a + 1;
    let sq = boss ? (S.n[b] ? pick([a, b]) : b) : !S.n[a] ? a : !S.n[b] && Math.random() < .35 ? b : Math.random() < .62 ? a : b;
    const gold = S.broke > 8 && Math.random() < goldP(), old = ball && ball.mat; Sfx.need(MATERIALS[mat].id);
    ball = new Ball({ mat, sq, boss, gold, hp: Eco.hp(S.stage, boss) }); ball.cells.forEach((q, i) => q.i = i); next = 0; spot = null; spotT = .5; if (old !== mat || !bg) paintBg(); if (boss) { Sfx.play('boss', { g: .7, jit: 0 }); } hudStage(); hpLag = 1;
  }

  // ───────── 타격 ─────────
  function burst(x, y, n, cols, v, up = 0, life = .5) { for (let i = 0; i < n && parts.length < 420; i++) { const a = rand(0, 6.28), s = rand(.25, 1) * v; parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - up, l: rand(.5, 1) * life, c: pick(cols), s: Math.random() < .3 ? 2 : 1, g: 420 }); } }
  function breakOff(list, x, y, force, quiet) {
    const b = ball, room = 110 - shards.length; let k = 0;
    for (const i of list) {
      const q = b.cells[i], wx = bx() + q.x, wy = by() + q.y, d = Math.hypot(q.x - x, q.y - y) || 1, a = Math.atan2(q.y - y * .6, q.x - x * .6) + rand(-.5, .5), f = force * rand(.5, 1.15) * (1 - Math.min(.5, d / 160));
      if (k++ < room) shards.push({ im: b.piece(i), x: wx, y: wy, vx: Math.cos(a) * f + q.x * 1.6, vy: Math.sin(a) * f * .8 - rand(50, 150), r: rand(0, 6.28), vr: rand(-13, 13), f: rand(0, 6.28), vf: rand(-16, 16), fl: base + rand(-5, H - base - 5), b: 0, t: 0, m: b.mat, go: rand(.25, .75) });
      burst(wx, wy, quiet ? 1 : 3, [b.ramp[2], b.ramp[3], b.ramp[4], b.ramp[1]], force * .8, 50, .55);
    }
  }
  function word(text, x, y, col, big) { if (T - lastWord < .3 && !big) return; lastWord = T; pops.push({ im: Art.word(text, '#fff', col || PAL.y), x: clamp(x, 26, W - 26), y: clamp(y, 34, H), vx: rand(-14, 14), vy: -52, t: 0, l: big ? .75 : .55, r: rand(-.18, .18), big: big ? 1.5 : 1 }); }
  function number(n, x, y, crit, weak, quick) {
    const last = pops[pops.length - 1]; if (quick && last && last.num && last.q && last.t < .16) { last.num += n; last.im = img(last.num, crit || last.cr, weak); last.cr = crit || last.cr; last.t = Math.min(last.t, .05); return; }
    function img(v, c, w) { return Art.num(fmtC(Math.max(1, Math.round(v))) + (c ? '!' : ''), c ? PAL.y : '#fff', c ? PAL.o : w ? PAL.a : '#fff', c ? PAL.v : PAL.k); }
    pops.push({ num: n, cr: crit, q: quick, im: img(n, crit, weak), x: clamp(x + rand(-8, 8), 14, W - 14), y: y - 6, vx: rand(-34, 34), vy: crit ? -135 : -100, g: 260, t: 0, l: crit ? .9 : .65, big: crit ? 2 : 1 });
    if (pops.length > 46) pops.splice(0, pops.length - 46);
  }
  const jolt = (v, dx = 0, dy = 0) => { shake = Math.min(24, Math.max(shake, v * S.opt.shake)); kickX += dx * S.opt.shake; kickY += dy * S.opt.shake; };
  const stop = t => { freeze = Math.max(freeze, calm ? t * .5 : t); };
  const buzz = ms => { if (S.opt.vib && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { } };

  // 실제로 공에 꽂히는 순간. 모든 무기가 여기를 지난다
  function impact(wi, x, y, o = {}) {
    const w = WEAPONS[wi], b = ball; if (!b || b.free || b.hp <= 0) return false;
    const weak = MATERIALS[b.mat].weak === w.tag, hot = spot && Math.hypot(spot.x - x, spot.y - y) < 9 + w.rad * .25, crit = hot || Math.random() < Eco.critP(S.u.crit), heavy = w.stop > .07;
    combo++; comboT = 2.2; comboPop = .12; S.hits++; S.maxCombo = Math.max(S.maxCombo, combo);
    const dmg = hitDmg(wi) * (weak ? 2 : 1) * (crit ? Eco.critX(S.u.critd) : 1) * comboMul() * (fever > 0 ? 2 : 1) * (o.m || 1), before = b.hp, cellG = Eco.reward(S.stage, b.boss) * gain() * (b.gold ? 10 : 1) * (fever > 0 ? 2 : 1);
    const out = b.damage(x, y, dmg, w.rad * (crit ? 1.35 : 1), o.line); earn(cellG * .5 * (before - b.hp) / b.max); const wx = bx() + x, wy = by() + y, pan = (wx - cx) / (W * .6), ex = b.exposed;
    // 소리: 무기 + 재질 + 말랑이
    const up = Math.min(combo, 40) * .0035; Sfx.play(o.snd || w.id, { g: o.sg || 1, rate: (o.rate || 1) + up, pan });
    const id = MATERIALS[b.mat].id, fast = w.cd < .1; if (b.hp > 0) { Sfx.play(id + (out.length ? 1 : 0), { g: (out.length ? Math.min(1, .62 + out.length * .05) : .7) * (fast ? .55 : 1), rate: 1 + up, pan, at: o.late || 0 }); if (out.length > 7) Sfx.play(id + 1, { g: .7, rate: .84, pan: -pan, at: .028 }); }
    if (ex > .12 && (!fast || Math.random() < .3)) Sfx.play('squish', { g: clamp(ex * 1.1, .2, .95), rate: heavy ? .8 : 1.08, pan, at: .012, jit: .12 });
    if (crit) Sfx.play('crit', { g: fast ? .45 : .85, pan }); if (heavy) { Sfx.duck(.55, .22); }
    // 몸짓
    const n = Math.hypot(x, y) || 1, nx = x / n, ny = y / n, pw = o.pw || 1, pow = clamp(w.shake / 4, .35, 3.2) * (crit ? 1.35 : 1) * pw * (fast ? .6 : 1);
    b.dent(x, y, clamp(3.5 + w.shake * .9, 3, 15) * (1 + ex * .5) * pw, 20 + w.rad * .55); b.sqv += (o.sq === undefined ? 3.1 * pow * Math.max(.25, Math.abs(ny)) : o.sq); b.vx += (o.kx === undefined ? -nx * 62 * pow : o.kx); b.av += -nx * (ny < 0 ? 1 : -1) * 1.5 * pow; if (o.hop) b.vy -= o.hop; b.jel = Math.min(5, b.jel + pow * (.6 + ex * 1.7)); if ((heavy || crit && !fast) && mayFlash()) b.flash = .03; b.mood = b.mood === 'eye_wow' && b.moodT > .1 ? 'eye_wow' : 'eye_hurt'; b.moodT = .32;
    stop(w.stop * (crit ? 1.6 : 1) * (b.hp <= 0 ? 1.5 : 1)); jolt(w.shake * (crit ? 1.35 : 1), -nx * w.shake * .6, -ny * w.shake * .6); if (!fast || tickCount++ % 4 === 0) buzz(heavy ? 28 : 9);
    // 이펙트
    rings.push({ x: wx, y: wy, t: 0, k: crit || heavy ? 1 : 0, s: fast ? .6 : 1 }); if (crit) { for (let i = 0; i < 7; i++) parts.push({ x: wx, y: wy, vx: rand(-150, 150), vy: rand(-190, 20), l: rand(.35, .7), im: 'starry', g: 300 }); if (!fast) flashUp('#fff5c4', .3); }
    burst(wx, wy, fast ? 3 : 6, ['#fff', b.ramp[4], b.ramp[3]], 90 + w.shake * 12, 20, .35); if (ex > .3) burst(wx, wy, 2, [SQUISH[b.sq].ramp[2]], 60, 30, .4);
    breakOff(out, x, y, 62 + w.shake * 13 + (crit ? 40 : 0), out.length > 20); number(dmg, wx, wy - 8, crit, weak, fast || w.id === 'paw');
    if (crit) word('급소!', wx, wy - 26, PAL.o, !fast && T - lastWord > .25); else if (!o.mute) word(w.word, wx + nx * 30, wy - 24 + ny * 10);
    if (hot) { spot = null; spotT = .35; }
    if (fever <= 0) { gauge += Math.min(w.cd, .5) * (weak ? 1.5 : 1) * (crit ? 1.4 : 1) / 15; if (gauge >= 1) startFever(); }
    if (b.hp <= 0) finish(x, y); return true;
  }
  // 번쩍임은 1초에 세 번을 넘지 않게
  let lastFl = -9; const mayFlash = () => !calm && T - lastFl > .35 && ((lastFl = T), true);
  function flashUp(c, a) { if (T === lastFl || mayFlash()) { if (!calm) { flash = a; flashC = c; } } }
  function startFever() { gauge = 1; fever = feverLen(); Sfx.play('fever', { jit: 0 }); Sfx.fever(true); flashUp(PAL.y, .5); toast('피버 타임! 피해와 조각이 두 배'); jolt(5); }

  function finish(x, y) {
    const b = ball, reward = Eco.reward(S.stage, b.boss) * gain() * (b.gold ? 10 : 1) * (fever > 0 ? 2 : 1), id = MATERIALS[b.mat].id, left = b.shatter(), fastGame = b.R < 40 && palDps() > b.max * 2, first = !S.n[b.sq]; earn(reward * .5);
    next = fastGame && !first ? .34 : first || b.boss ? .95 : .62; b.exit = next - .2; // 다음 공 예약이 먼저, 연출은 그다음
    Sfx.play(id + 2, { g: 1, at: .03 }); Sfx.play(id + 1, { g: .8, rate: .8, at: .07 }); Sfx.play('sub', { g: b.boss ? 1 : .62, at: .03 }); Sfx.play('pop', { g: .95, at: .1 }); Sfx.duck(.75, .35);
    breakOff(left, x * .3, y * .3 + 8, b.boss ? 250 : 190); burst(bx(), by(), 40, [...b.ramp.slice(1), '#fff'], 260, 60, .8); rings.push({ x: bx(), y: by(), t: 0, k: 2, s: 1 }); stop(b.boss ? .24 : .11); jolt(b.boss ? 15 : 8); buzz(b.boss ? [40, 30, 70] : 35); flashUp('#fff', b.boss ? .6 : .3); zoom = b.boss ? .16 : .1;
    word(b.boss || b.gold ? '콰광!' : '파삭!', bx(), by() - b.R - 20, PAL.p, 1); b.hp = 0; b.mood = 'eye_wow'; b.moodT = .22; b.vy = b.boss ? -330 : -270; b.oy = -1; b.sqv = -7; b.jel = 4; b.dents = [];
    number(reward * .5, bx(), by() - 8, false, true);
    S.broke++; S.n[b.sq]++; if (b.gold) S.ng[b.sq]++;
    swings.filter(s => s.w === 6).forEach(s => s.dud = 1);
    if (S.stage < S.best && !S.auto) { S.ball = Math.min(S.ball, PER_STAGE - 2); } else if (++S.ball >= PER_STAGE) { S.ball = 0; S.stage++; if (S.stage > S.best) { S.best = S.stage; } if (Eco.matOf(S.stage) !== b.mat) later(() => toast(`${S.stage}단계 · 이번 껍질은 ${MATERIALS[Eco.matOf(S.stage)].name}`), 700); }
    if (first) { later(() => { Sfx.play('found', { jit: 0 }); toast(`새 말랑이 발견! ${SQUISH[b.sq].name}`, 's_' + SQUISH[b.sq].id); dirty = true; paintBg(); }, 380); } else if (b.gold) { later(() => { Sfx.play('unlock', { jit: 0 }); toast(`황금 ${SQUISH[b.sq].name}! 조각 열 배`, 's_' + SQUISH[b.sq].id, 'gold'); }, 300); }
    dirty = true;
  }
  const later = (f, ms) => setTimeout(f, ms);

  // ───────── 무기 휘두르기 ─────────
  const aim = { x: 0, y: -10, hover: false, down: false, n: 0 }; let ready = 0, buffered = 0, sideFlip = 1, sawT = 0, gunT = 0, heldFor = 0;
  function target() { const b = ball; let x = aim.x - bx(), y = aim.y - by(); const d = Math.hypot(x, y), m = b.R - 3; if (d > m) { x *= m / d; y *= m / d; } return { x, y }; }
  function attack(tap) {
    if (!ball) return; const i = S.cur, w = WEAPONS[i]; if (T < ready) { if (tap) buffered = T + .16; return; } if (ball.free || ball.hp <= 0 || !ball.landed && ball.oy < -60) { if (tap) buffered = T + .3; return; }
    ready = T + (tap || !w.hold ? cdOf(i) : w.hold * Eco.speed(S.u.speed)); buffered = 0; const p = target(), s = { w: i, x: p.x, y: p.y, t: 0, hit: false, side: p.x < -8 ? -1 : p.x > 8 ? 1 : (sideFlip *= -1) };
    if (w.id === 'finger') { s.T = 0; s.L = .15; } else if (w.id === 'paw') { s.T = .015; s.L = .22; } else if (w.id === 'pyong') { s.T = .05; s.L = .2; } else if (w.id === 'bat') { s.T = .085; s.L = .3; Sfx.play('whoosh', { g: .8 }); } else if (w.id === 'pan') { s.T = .09; s.L = .34; Sfx.play('whoosh', { g: .9, rate: .8 }); }
    else if (w.id === 'katana') { s.T = .03; s.L = .42; s.a = rand(.35, .8) * s.side; Sfx.play('katana', { g: .9 }); } else if (w.id === 'dynamite') { s.T = .5; s.L = .55; Sfx.play('fuse', { g: .9 }); Sfx.play('whoosh', { g: .5, rate: .7 }); }
    else if (w.id === 'anvil') { s.T = .17; s.L = .5; s.y = -Math.sqrt(Math.max(0, ball.R * ball.R - p.x * p.x)) + 3; Sfx.play('fall', { g: .9 }); } else if (w.id === 'thunder') { s.T = .13; s.L = .42; Sfx.play('zap', { g: .9 }); } else if (w.id === 'meteor') { s.T = .55; s.L = .6; Sfx.play('roar', { g: 1 }); }
    else if (w.id === 'saw') { if (sawT < T - .2) Sfx.play('rev', { g: .8 }); sawT = T; impact(i, p.x + rand(-3, 3), p.y + rand(-3, 3), { rate: 1 + combo % 7 * .012, pw: .7 }); for (let k = 0; k < 4; k++) parts.push({ x: bx() + p.x, y: by() + p.y, vx: s.side * rand(40, 190), vy: -rand(40, 200), l: rand(.2, .45), c: pick(['#ffe05c', '#fff5c4', '#ff9c40', '#fff']), s: 1, g: 500 }); return; }
    else if (w.id === 'bbgun') { gunT = T; const jx = p.x + rand(-8, 8), jy = p.y + rand(-8, 8); bolts.push({ k: 'shot', x0: muzzle(p).x, y0: muzzle(p).y, x1: bx() + jx, y1: by() + jy, t: 0, l: .05 }); impact(i, jx, jy, { pw: .6 }); parts.push({ x: bx() + jx, y: by() + jy, vx: rand(-130, 130), vy: -rand(60, 210), l: rand(.5, .9), im: 'pellet', g: 620, fl: base + rand(4, 26) }); return; }
    swings.push(s); if (s.T === 0) strike(s);
  }
  const muzzle = p => { const s = p.x < -8 ? -1 : 1; return { x: bx() + p.x * .5 + s * 58, y: by() + p.y * .4 + 30, s }; };
  function strike(s) {
    s.hit = true; const w = WEAPONS[s.w], id = w.id, b = ball; if (!b || b.free || s.dud) return; const x = s.x, y = s.y, wx = bx() + x, wy = by() + y;
    if (id === 'finger' || id === 'pyong') impact(s.w, x, y); else if (id === 'paw') { impact(s.w, x - 5 * s.side, y, { m: 1 }); if (Math.random() < .28) Sfx.play('meow', { g: .7, at: .02 }); s.second = .075; }
    else if (id === 'bat') impact(s.w, x, y, { kx: -s.side * 330, pw: 1.2 }); else if (id === 'pan') impact(s.w, x * .8, y * .8, { sq: 6.5, pw: 1.25 });
    else if (id === 'katana') { s.cutAt = .15; stop(.05); } else if (id === 'dynamite') { boom(wx, wy, 1); impact(s.w, x, y, { sq: 7, hop: 130 }); } else if (id === 'anvil') { impact(s.w, x, y, { sq: 11.5, kx: 0, pw: 1.3 }); dust(8); }
    else if (id === 'thunder') { zap(wx, wy); impact(s.w, x, y, { sq: 7, pw: 1.2 }); flashUp('#d8fbff', .6); } else if (id === 'meteor') { boom(wx, wy, 2); impact(s.w, x, y, { sq: 11, pw: 1.4 }); dust(16); flashUp('#fff5c4', .8); dim = 0; }
  }
  function dust(n) { for (let i = 0; i < n; i++) { const s = i & 1 ? 1 : -1; puffs.push({ x: cx + s * rand(28, 46), y: base + rand(-2, 6), vx: s * rand(40, 130), vy: -rand(4, 30), r: rand(3, 7), t: 0, l: rand(.3, .6), c: ['#fff0d8', '#e9c9a2', '#c79a70'] }); } }
  function boom(x, y, k) { for (let i = 0; i < 13 * k; i++) { const a = rand(0, 6.28), v = rand(10, 130) * k; puffs.push({ x: x + Math.cos(a) * 4, y: y + Math.sin(a) * 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 25, r: rand(7, 15) * (k > 1 ? 1.5 : 1), t: -rand(0, .07), l: rand(.35, .75), c: ['#ffffff', '#fff5c4', '#ffe05c', '#ff9c40', '#db6a22', '#6a4a58', '#4b2c4c'] }); } rings.push({ x, y, t: 0, k: 2, s: k }); burst(x, y, 26 * k, ['#ffe05c', '#ff9c40', '#fff', '#ff5060'], 300, 60, .7); }
  function zap(x, y) { for (let j = 0; j < 3; j++) { const p = [[x + rand(-30, 30), -6]]; for (let i = 1; i < 9; i++) p.push([p[0][0] + (x - p[0][0]) * i / 9 + rand(-12, 12), (y + 6) * i / 9]); p.push([x, y]); bolts.push({ k: 'zap', p, t: -j * .05, l: .11, w: j ? 1 : 3 }); } for (let j = 0; j < 7; j++) { const a = rand(0, 6.28), p = [[x, y]]; for (let i = 1; i < 6; i++) p.push([x + Math.cos(a) * i * 9 + rand(-6, 6), y + Math.sin(a) * i * 8 + rand(-6, 6)]); bolts.push({ k: 'zap', p, t: -rand(.02, .16), l: .1, w: 1 }); } burst(x, y, 20, ['#8ae7f2', '#fff', '#ffe05c'], 240, 30, .5); }

  const BIG = { bat: 1, pan: 1, anvil: 1, thunder: 1, meteor: 1 };
  function drawSwing(s) {
    const id = WEAPONS[s.w].id, XL = BIG[id], t = s.t, hitK = clamp(t / (s.T || .001), 0, 1), after = t - s.T, x = bx() + s.x, y = by() + s.y, im = XL ? Art.big(id) : Art.sprite(id), sd = s.side;
    if (id === 'finger') { const p = after < .03 ? -3 : after * 110 - 6; spr(im, x + sd * .55 * p, y + .8 * p, -.6 * sd, sd > 0 ? 9 : 9, 0, sd, 1); return; }
    if (id === 'paw') { const two = s.done2, k = two ? t - s.T - .075 : after, p = k < 0 ? -k * 700 + 2 : k < .03 ? -3 : k * 120 - 5, o = two ? 6 : -6; if (k < .11) spr(im, x + sd * (.55 * p + o), y + .8 * p, -.55 * sd, 12, 1, sd, 1); return; }
    if (id === 'katana') { const a = s.a - Math.PI / 2 * 0, dx = Math.cos(a), dy = Math.sin(a), L = 92; if (t < .2) { const k = clamp(t / .05, 0, 1), f = clamp((t - .07) / .13, 0, 1), th = u => 7 * Math.sin(Math.PI * clamp(u, 0, 1)) * (1 - f); const e = -L + 2 * L * k; bar(x - dx * L, y - dy * L, x + dx * e, y + dy * e, u => th(u) + 2 * (1 - f), '#8ae7f2'); bar(x - dx * L * .94, y - dy * L * .94, x + dx * e * .94, y + dy * e * .94, th, '#fff'); } if (t < .3) { const e = L * clamp(t / .05, 0, 1) * .8 + 6; spr(im, x + dx * e, y + dy * e, a + Math.PI / 2 + .25, 6, 30); } return; }
    if (id === 'dynamite') { if (!s.hit) { const fl = clamp(t / .3, 0, 1), sx = x + sd * 92 * (1 - fl), sy = y + 60 * (1 - fl) - Math.sin(fl * Math.PI) * 46; spr(im, sx + (fl === 1 ? rand(-1, 1) : 0), sy, sd * (1 - fl) * 7, 10, 15); if (Math.random() < .8) parts.push({ x: sx + 2, y: sy - 15, vx: rand(-50, 50), vy: -rand(10, 80), l: .22, c: pick(['#fff', '#ffe05c', '#ff9c40']), s: 1, g: 100 }); } return; }
    if (id === 'anvil') { const top = by() + ball.R + (s.y - ball.R) * (1 - ball.sq0), yy = s.hit ? top + 5 - Math.abs(Math.sin(Math.min(after, .2) * 15.7)) * 6 : -44 + (y + 44) * hitK * hitK; if (!s.hit) { bar(x - 26, yy - 80, x - 26, yy - 46, 2, '#fff'); bar(x + 26, yy - 74, x + 26, yy - 46, 2, '#fff'); bar(x, yy - 96, x, yy - 48, 2, '#fff'); } if (after < .28 || (after * 30 | 0) % 2) spr(im, x + (after > .28 ? sd * (after - .28) * 260 : 0), yy, after > .28 ? sd * (after - .28) * 6 : 0, 34, 43); return; }
    if (id === 'meteor') { if (!s.hit) { const k = hitK * hitK, mx = x + sd * 18 + sd * 130 * (1 - k), my = y - 26 - 220 * (1 - k); for (let i = 5; i > 0; i--) disc(mx + sd * i * 13, my - i * 20, 27 - i * 3.9 + rand(-2, 2), ['#fff5c4', '#ffe05c', '#ff9c40', '#db6a22', '#85183f'][i - 1]); spr(im, mx, my, t * 7); parts.push({ x: mx + sd * 24, y: my - 30, vx: sd * rand(20, 90), vy: -rand(20, 110), l: .4, c: pick(['#ffe05c', '#ff9c40', '#ff5060']), s: 2, g: 0 }); } return; }
    // 휘두르는 무기: 손잡이를 축으로 돌다가 닿는 순간 머리가 목표에 온다
    const P = { pyong: [1, 7, 16, 33, -.95, 1.75], bat: [2, 20, 12, 78, -.5, 2.2], pan: [16, 25, 26, 78, -.62, 1.9], thunder: [2, 18, 26, 62, -1, 2] }[id], [ax, ay, hx, hy, th, sw] = P, rx = ax - hx, ry = ay - hy, c = Math.cos(th), sn = Math.sin(th), gx = x - sd * (rx * c - ry * sn), gy = y - (rx * sn + ry * c);
    const back = after > 0 ? Math.min(1, after * 9) : 0, angAt = k => th + sw * (1 - Math.pow(k, 2.3)), a = s.hit ? th + .42 * back : angAt(hitK), ox = s.hit ? back * 7 * sd : 0, oy = s.hit ? -back * 6 : 0;
    if (after < .1) { const gh = XL ? Art.big(id, 'white') : Art.sprite(id, 'white'); for (let i = 3; i > 0; i--) { const k = s.hit ? 1 - i * .13 - after * 3 : hitK - i * .13; if (k > 0) { g.globalAlpha = .34 - i * .08; spr(gh, gx, gy, angAt(k) * sd, hx, hy, sd, 1); } } g.globalAlpha = 1; }
    if (after < .17 || (after * 40 | 0) % 2) spr(im, gx + ox, gy + oy, a * sd, hx, hy, sd, 1);
    if (id === 'thunder' && !s.hit) for (let i = 0; i < 2; i++) { const q = [[gx + rand(-30, 30), gy - 70]]; for (let j = 0; j < 4; j++) q.push([q[j][0] + rand(-9, 9), q[j][1] + rand(4, 10)]); bolts.push({ k: 'zap', p: q, t: 0, l: .03, w: 1 }); }
  }

  // ───────── 말랑이 조수 ─────────
  function syncPals() { pals.length = 0; let k = 0; SQUISH.forEach((q, i) => { if (!S.s[i]) return; const sd = k & 1 ? 1 : -1, row = k >> 1; pals.push({ i, sd, hx: sd * (44 + (row % 3) * 19 + (row >= 3 ? 9 : 0)), hy: row >= 3 ? 23 : 9 + (row % 2) * 5, t: rand(0, 1.1), a: 0, hop: rand(0, 6) }); k++; }); const room = cx - 11; for (const p of pals) if (Math.abs(p.hx) > room) p.hx = p.sd * (room - (Math.abs(p.hx) - room) * .6); pals.sort((a, b) => a.hy - b.hy); }
  function stepPals(dt) {
    for (const p of pals) {
      p.hop += dt * 5; p.t += dt; if (!p.a && p.t > 1.15 && ball && !ball.free && ball.landed) { p.a = .0001; p.t = rand(-.08, .08); p.ty = rand(2, 22); p.did = false; }
      if (p.a) { p.a += dt * (p.did ? 2.6 : 4.4); if (!p.did && p.a >= 1) { p.did = true; if (ball && !ball.free && ball.hp > 0) { const b = ball, x = p.sd * (b.R - 5), y = p.ty, d = pal1(p.i) * 1.15 * (fever > 0 ? 2 : 1), hb = b.hp, out = b.damage(x, y, d, 9); earn(Eco.reward(S.stage, b.boss) * gain() * (b.gold ? 10 : 1) * (fever > 0 ? 2 : 1) * .5 * (hb - b.hp) / b.max); breakOff(out, x, y, 70, out.length > 12); b.dent(x, y, 4, 20); b.vx -= p.sd * 24; b.jel = Math.min(4, b.jel + .5); b.sqv -= .8; Sfx.play('poke', { g: .55, rate: .9 + p.i * .03, pan: p.sd * .5 }); if (out.length) Sfx.play(MATERIALS[b.mat].id + (out.length > 3 ? 1 : 0), { g: .32, pan: p.sd * .5 }); number(d, bx() + x, by() + y - 4, false, false); if (b.hp <= 0) finish(x, y); } } if (p.a >= 2) p.a = 0; }
    }
  }
  function drawPal(p) {
    const q = SQUISH[p.i], im = Art.sprite('s_' + q.id, S.ng[p.i] ? 'gold' : undefined); let x = cx + p.hx, y = base + p.hy, sy = 1, r = 0;
    if (p.a && ball) { const k = p.did ? 2 - p.a : p.a, e = p.did ? k : k * k, tx = bx() + p.sd * (ball.R + 4), ty = base - ball.R + p.ty + 9; x += (tx - x) * e; y += (ty - y) * e - Math.sin(k * Math.PI) * 16; r = -p.sd * .5 * k; } else { const h = Math.sin(p.hop); y -= Math.max(0, h) * 2; sy = h < -.6 ? .9 : 1; }
    g.fillStyle = 'rgba(42,24,48,.28)'; g.fillRect(Math.round(x - 7), base + p.hy, 14, 2); spr(im, x, y + 1, r, 10, im.height, p.sd > 0 ? -1 : 1, sy);
  }

  // ───────── 한 프레임 ─────────
  function step(dt, rt) {
    const b = ball; if (b) { b.step(dt, (v, first) => { Sfx.play(first ? 'land' : 'boing', { g: first ? .9 : .4, rate: b.boss ? .75 : 1 }); if (first) { Sfx.play(MATERIALS[b.mat].id + '0', { g: .5 }); dust(4); jolt(b.boss ? 7 : 1.6); } }); if (b.exit !== undefined && (b.exit -= dt) <= 0) { b.gone = true; flyers.push({ i: b.sq, gold: b.gold, x: bx(), y: by(), x0: bx(), y0: by(), t: 0 }); for (let i = 0; i < 6; i++) puffs.push({ x: bx() + rand(-22, 22), y: by() + rand(-20, 20), vx: rand(-40, 40), vy: -rand(10, 50), r: rand(4, 8), t: 0, l: .28, c: ['#fff', '#ffe9f0', '#ffd3de'] }); Sfx.play('boing', { g: .8 }); b.exit = undefined; } }
    if (next > 0 && (next -= dt) <= 0) spawn();
    for (const s of swings) { s.t += dt; if (!s.hit && s.t >= s.T) strike(s); if (s.second && s.hit && s.t >= s.T + s.second) { s.second = 0; s.done2 = 1; impact(s.w, s.x + 5 * s.side, s.y + 3, { rate: 1.14, mute: 1 }); } if (s.cutAt && s.t >= s.cutAt) { s.cutAt = 0; if (b && !b.free && b.hp > 0) { const dx = Math.cos(s.a), dy = Math.sin(s.a); b.cut = { x: s.x, y: s.y, dx, dy, t: 0, o: 0 }; impact(s.w, s.x, s.y, { snd: 'cut', line: { x: dx, y: dy }, sq: 2, kx: 0 }); } } }
    rm(swings, s => s.t > s.L && !s.cutAt); stepPals(dt);
    for (const p of parts) { p.l -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > (p.fl || base + 22) && p.g) { p.y = p.fl || base + 22; p.vy *= -.35; p.vx *= .6; } } rm(parts, p => p.l <= 0);
    for (const p of puffs) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - 3 * dt; p.vy *= 1 - 3 * dt; } rm(puffs, p => p.t > p.l); for (const r of rings) r.t += dt; rm(rings, r => r.t > .3);
    for (const q of shards) {
      q.t += dt; if (q.away) { q.k = Math.min(1, q.k + dt * (1.3 + q.k * 4)); const e = q.k * q.k; q.x = q.sx + (22 - q.sx) * e + Math.sin(q.k * 3.1) * q.bow; q.y = q.sy + (-6 - q.sy) * e; q.r += dt * 9; q.f += dt * 7; if (q.k >= 1) { q.dead = 1; coin(); } continue; }
      q.vy += 640 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.r += q.vr * dt; q.f += q.vf * dt; if (q.x < 4 || q.x > W - 4) { q.vx *= -.5; q.x = clamp(q.x, 4, W - 4); }
      if (q.y > q.fl && q.vy > 0) { q.y = q.fl; if (q.b < 2 && T - lastTick > .016) { lastTick = T; Sfx.play(MATERIALS[q.m].id + 'T', { g: clamp(q.vy / 420, .12, .55) * (q.b ? .5 : 1), pan: (q.x - cx) / W, jit: .22 }); } q.b++; q.vy *= -.36; q.vx *= .55; q.vr *= .5; q.vf *= .35; if (Math.abs(q.vy) < 30) { q.vy = 0; q.vf = 0; q.vr = 0; q.vx *= .8; q.f = Math.round(q.f / Math.PI) * Math.PI; } }
      if (q.b > 1 && (q.go -= dt) <= 0) { q.away = 1; q.k = 0; q.sx = q.x; q.sy = q.y; q.bow = rand(-26, 26); }
    } rm(shards, q => q.dead);
    for (const f of flyers) { f.t += dt * 2.1; const s = slots[f.i] || { x: cx, y: 40 }, k = clamp(f.t, 0, 1); f.x = f.x0 + (s.x - f.x0) * k; f.y = f.y0 + (s.y - 8 - f.y0) * k - Math.sin(k * Math.PI) * 34; if (f.t >= 1) { f.dead = 1; Sfx.play('poke', { g: .8, rate: 1.3 }); burst(s.x, s.y - 8, 8, ['#fff', PAL.y, PAL.p], 70, 30, .4); if (f.gold) paintBg(); } } rm(flyers, f => f.dead);
  }
  const rm = (a, f) => { for (let i = a.length - 1; i >= 0; i--) if (f(a[i])) a.splice(i, 1); };
  const SCALE = [1, 1.125, 1.25, 1.5, 1.6667, 2, 2.25, 2.5, 3]; let coinT = 0;
  function coin() { if (T - pitchT > .5) pitch = 0; pitchT = T; if (T - coinT > .035) { coinT = T; Sfx.play('coin', { g: .42, rate: SCALE[Math.min(SCALE.length - 1, pitch >> 1)], jit: 0, pan: -.35 }); pitch++; } bump = .1; }

  function draw(rt) {
    const ko = freeze > 0, sh = shake, sx = Math.round(kickX + (sh ? rand(-1, 1) * sh * .55 : 0)), sy = Math.round(kickY + (sh ? rand(-1, 1) * sh * .55 : 0)); g = g0; camX = sx; camY = sy; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
    g.fillStyle = '#2a1830'; g.fillRect(0, 0, W, H); g.setTransform(1, 0, 0, 1, sx, sy); g.drawImage(bg, 0, 0); g.drawImage(bg, 0, 0, 1, H, -12, 0, 12, H); g.drawImage(bg, W - 1, 0, 1, H, W, 0, 12, H);
    if (fever > 0) { const o = (T * 60) & 255, A = rgb('#ffcf3f'), B = rgb('#ff7f9f'), px = rays.px, a = rays.a; for (let i = 0; i < a.length; i++) px[i] = ((a[i] + o) & 31) < 16 ? A : B; rays.cv.getContext('2d').putImageData(rays.img, 0, 0); g.globalAlpha = Math.min(1, fever * 2) * .82; g.drawImage(rays.cv, 0, 0); g.globalAlpha = 1; SQUISH.forEach((q, i) => { const s = slots[i]; if (s && S.n[i]) { const im = Art.sprite('s_' + q.id, S.ng[i] ? 'gold' : undefined); g.drawImage(im, s.x - 10, Math.round(s.y - im.height - Math.abs(Math.sin(T * 9 + i)) * 4)); } }); }
    if (dim > 0) { g.globalAlpha = dim * .6; g.fillStyle = '#2a1030'; g.fillRect(-12, -12, W + 24, tableY + 12); g.globalAlpha = 1; }
    const b = ball; if (b && !b.gone) { const k = clamp(1 + b.oy / 160, .3, 1); g.globalAlpha = .34; disc2(g, bx(), base + 1, Math.round((b.free ? b.Rc : b.R) * .86 * k * (1 + Math.max(0, b.sq0) * .6)), Math.max(2, Math.round(7 * k)), PAL.k); g.globalAlpha = 1; }
    for (const p of pals) if (!p.a && p.hy < 12) drawPal(p);
    if (b && !b.gone) {
      const jx = ko && !calm ? (Math.random() < .5 ? -1 : 1) * (b.hp > 0 ? 1 : 2) : 0, X = Math.round(bx() + jx), Y = Math.round(base - b.R + b.oy), im = b.render(), q = SQUISH[b.sq], lift = b.free ? b.R - b.Rc : 0;
      const topY = Y + lift + (b.free ? b.Rc : b.R) - (b.free ? b.Rc : b.R) * 2 * (1 - b.sq0), sw = b.gold ? 'gold' : undefined;
      if (b.free && q.top) { const t = Art.sprite(q.top, sw), e = Math.max(0, b.ear), h = t.height * e, off = q.pair ? q.pair * b.Rc / 35 : 0, dy = q.pair ? (q.id === 'bear' ? 11 : q.id === 'bunny' ? 7 : q.id === 'frog' ? 7 : 11) : 4; for (const s of off ? [-1, 1] : [1]) spr(t, X + s * off, topY + dy, s * (off ? .12 : 0) + b.ang, t.width / 2, t.height, off ? s * (q.id === 'cat' ? 1 : -1) : 1, clamp(h / t.height, .05, 1.35)); }
      g.drawImage(im, X - (b.D >> 1), Y + lift - (b.D >> 1)); if (b.free && q.legs) { const t = Art.sprite(q.legs, sw); spr(t, X, Y + lift + b.Rc + 2, 0, t.width / 2, t.height, 1.25, clamp(b.ear, .1, 1.3)); }
      if (spot && !b.free) { const s = spot; spr(Art.sprite((T * 6 | 0) & 1 ? 'spot0' : 'spot1', 'white'), X + s.x, Y + s.y, 0, 4, 4); }
    }
    for (const p of pals) if (p.a || p.hy >= 12) drawPal(p);
    for (const q of shards) { const c = Math.cos(q.f); spr(q.im, q.x, q.y, q.r, q.im.width / 2, q.im.height / 2, Math.abs(c) < .25 ? .25 : c, 1); }
    for (const p of puffs) if (p.t > 0) { const k = p.t / p.l; disc(p.x, p.y, p.r * (k < .2 ? .5 + k * 2.5 : 1 - (k - .2) * .85), p.c[Math.min(p.c.length - 1, k * p.c.length | 0)]); }
    for (const s of swings) drawSwing(s);
    if (b && !b.free) { const id = WEAPONS[S.cur].id, p = target(), tx = bx() + p.x, ty = by() + p.y, sd = p.x < -8 ? -1 : 1; if (id === 'saw' && T - sawT < .14) spr(Art.sprite('saw'), tx - sd * 6 + rand(-1, 1), ty + rand(-1, 1), sd * .22, 2, 10, sd, 1); if (id === 'bbgun' && T - gunT < .14) { const m = muzzle(p), a = Math.atan2(ty - m.y, (tx - m.x) * -sd); spr(Art.sprite('bbgun'), m.x + sd * rand(0, 3), m.y, -a * sd, 0, 8, sd, 1); spr(Art.sprite('hit0', (T * 30 | 0) & 1 ? 'white' : undefined), m.x, m.y, rand(0, 3)); } }
    for (const r of rings) { const k = r.t / .3; if (r.k < 2 && r.t < .13) { const f = Art.sprite(r.k ? (r.t < .045 ? 'hit0' : r.t < .09 ? 'hit1' : 'hit2') : r.t < .05 ? 'hit0' : 'hit2'); spr(f, r.x, r.y, 0, f.width / 2, f.height / 2, r.s, r.s); } if (r.k) ring(r.x, r.y, (r.k > 1 ? 24 + 90 * k * r.s : 10 + 42 * k), k < .35 ? 3 : k < .7 ? 2 : 1, k < .5 ? '#fff' : '#ffe9a8'); }
    for (const o of bolts) { if (o.t < 0) continue; if (o.k === 'shot') { bar(o.x0 + (o.x1 - o.x0) * .3, o.y0 + (o.y1 - o.y0) * .3, o.x1, o.y1, 2, '#ffe05c'); bar(o.x0 + (o.x1 - o.x0) * .6, o.y0 + (o.y1 - o.y0) * .6, o.x1, o.y1, 1, '#fff'); } else { for (let i = 1; i < o.p.length; i++) bar(...o.p[i - 1], ...o.p[i], o.w + 2, '#38a8da'); for (let i = 1; i < o.p.length; i++) bar(...o.p[i - 1], ...o.p[i], o.w, '#f4feff'); } }
    for (const p of parts) { if (p.im) spr(Art.sprite(p.im), p.x, p.y); else { g.fillStyle = p.c; g.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s); } }
    for (const f of flyers) { const im = Art.sprite('s_' + SQUISH[f.i].id, f.gold ? 'gold' : undefined); spr(im, f.x, f.y, f.t * 6.28); }
    // 마우스를 올려 두면 무기가 손에 들려 있다
    if (aim.hover && b && !aim.down && !swings.length && T - sawT > .14 && T - gunT > .14) { const w = WEAPONS[S.cur], im = Art.sprite(w.id), sd = aim.x < cx - 8 ? -1 : 1, bob = Math.round(Math.sin(T * 4) * 1.5), P = { finger: [9, 0, -.6, 5, 7], paw: [12, 1, -.55, 6, 9], saw: [2, 10, .22, 4, 0], bbgun: [0, 8, .35, 20, 14], anvil: [17, 21, 0, 0, -30], dynamite: [10, 15, .2, 14, 14], meteor: [16, 15, 0, 12, -34], katana: [6, 24, .7, 22, -6] }[w.id] || [im.width / 2, im.height - 4, .62, 26, 22]; spr(im, aim.x + sd * P[3], aim.y + P[4] + bob, P[2] * sd, P[0], P[1], sd, 1); }
    for (const nums of [0, 1]) for (const p of pops) { if (!!p.num !== !!nums) continue; const k = p.t / p.l, s = (p.t < .05 ? 1.6 : p.t < .09 ? 1.25 : 1) * (p.big || 1); if (k > .78 && (T * 40 | 0) & 1) continue; spr(p.im, p.x, p.y, p.r || 0, p.im.width / 2, p.im.height / 2, s, s); }
    g.setTransform(1, 0, 0, 1, 0, 0); if (flash > 0) { g.globalAlpha = Math.min(.75, flash); g.fillStyle = flashC; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    if (zoom > 0 && !calm) { const z = 1 + zoom, w = W / z, h = H / z, fy = base - 40; g.drawImage(view, cx - w / 2, clamp(fy - h / 2, 0, H - h), w, h, 0, 0, W, H); }
  }

  let last = 0, hpLag = 1, bump = 0, uiT = 0, saveT = 0;
  function frame(now) {
    requestAnimationFrame(frame); const rt = Math.min(.05, (now - last) / 1000 || 0); last = now; T += rt; S.played += rt; Sfx.pump(Sfx.on ? 4 : 9);
    if (aim.down) { heldFor += rt; attack(false); } if (buffered && T >= ready) { if (T <= buffered) attack(true); else buffered = 0; }
    let dt = rt; if (freeze > 0) { freeze -= rt; dt = 0; } if (ball && ball.free && !calm && ball.boss && ball.moodT > 0) dt *= .45; world += dt;
    for (let n = Math.ceil(dt / .009), i = 0; i < n; i++) step(dt / n, rt);
    if (ball && !ball.free) { if (spot) { spot.t += rt; const near = ball.cells.some(q => ball.alive[q.i] && Math.hypot(q.x - spot.x, q.y - spot.y) < 9); if (spot.t > 3.6 || !near) { spot = null; spotT = .4; } } else if ((spotT -= rt) <= 0 && ball.landed) { const al = ball.cells.filter(q => ball.alive[q.i] && Math.hypot(q.x, q.y) < ball.R * .78); if (al.length) { const q = pick(al); spot = { x: q.x, y: q.y, t: 0 }; } } }
    for (const o of bolts) o.t += rt; rm(bolts, o => o.t > o.l); for (const p of pops) { p.t += rt; p.vy += (p.g || 60) * rt; p.x += p.vx * rt; p.y += p.vy * rt; if (!p.g) p.vy *= 1 - 5 * rt; } rm(pops, p => p.t > p.l);
    shake *= Math.exp(-rt * (freeze > 0 ? 3 : 11)); if (shake < .3) shake = 0; kickX *= Math.exp(-rt * 17); kickY *= Math.exp(-rt * 17); flash = Math.max(0, flash - rt * 5); zoom = freeze > 0 ? zoom : Math.max(0, zoom - rt * .9); dim = swings.some(s => s.w === 11 && !s.hit) ? Math.min(1, dim + rt * 3) : Math.max(0, dim - rt * 4);
    if (comboT > 0 && (comboT -= rt) <= 0) combo = 0; if (fever > 0) { fever -= rt; gauge = Math.max(0, fever / feverLen()); if (fever <= 0) { gauge = 0; Sfx.fever(false); } }
    draw(rt); if (ball) ball.blink(rt); if (freeze > 0) for (const r of rings) r.t += rt * .4; hud(rt); if ((uiT += rt) > .2) { uiT = 0; refresh(); } if ((saveT += rt) > 5) { saveT = 0; save(); }
  }

  // ───────── 위쪽 정보 ─────────
  let shown = 0; const el = {}; for (const i of ['gold', 'hp', 'hplag', 'hpn', 'stname', 'pips', 'weak', 'combo', 'combon', 'combob', 'fever', 'feverbar', 'heat', 'heatn', 'prev', 'nextst', 'dps', 'toast', 'hint', 'list', 'bar', 'panel', 'bulk']) el[i] = $(i);
  const txt = (e, t) => { if (e._t !== t) { e._t = t; e.textContent = t; } }, cls = (e, c, on) => { if (e['_' + c] !== on) { e['_' + c] = on; e.classList.toggle(c, on); } }, sty = (e, p, v) => { const k = '_s' + p; if (e[k] !== v) { e[k] = v; e.style.setProperty(p, v); } };
  function hudStage() { const M = MATERIALS[ball.mat]; txt(el.stname, `${S.stage}단계 ${ball.gold ? '황금' : ''} ${ball.boss ? '왕왁뿌볼' : M.name}`.replace(/\s+/g, ' ')); el.pips.innerHTML = Array.from({ length: PER_STAGE }, (_, i) => `<i class="${i < S.ball ? 'on' : i === S.ball ? 'now' : ''}${i === PER_STAGE - 1 ? ' king' : ''}"></i>`).join(''); el.weak.replaceChildren(Art.icon('tag_' + M.weak, 2), Object.assign(document.createElement('span'), { textContent: TAGS[M.weak] + '에 약해요' })); el.prev.disabled = S.stage <= 1; el.nextst.disabled = S.stage >= S.best; }
  function hud(rt) {
    shown += (S.g - shown) * Math.min(1, rt * 14); if (Math.abs(S.g - shown) < 1) shown = S.g; txt(el.gold, fmt(shown)); bump = Math.max(0, bump - rt); cls(el.gold, 'bump', bump > 0);
    if (ball) { const k = ball.hp / ball.max; hpLag = Math.max(k, hpLag - rt * (freeze > 0 ? 0 : .9)); sty(el.hp, 'width', (k * 100).toFixed(1) + '%'); sty(el.hplag, 'width', (hpLag * 100).toFixed(1) + '%'); txt(el.hpn, ball.hp > 0 ? fmt(Math.ceil(ball.hp)) : '파삭!'); }
    cls(el.combo, 'show', combo > 2); if (combo > 2) { txt(el.combon, String(combo)); txt(el.combob, `피해 +${Math.round((comboMul() - 1) * 100)}%`); } comboPop = Math.max(0, comboPop - rt); cls(el.combo, 'pop', comboPop > .06); sty(el.feverbar, 'width', (gauge * 100).toFixed(1) + '%'); cls(el.fever, 'hot', fever > 0);
    const b = slotEl[S.cur]; if (b) sty(b, '--cd', WEAPONS[S.cur].cd > .3 ? clamp((ready - T) / cdOf(S.cur), 0, 1).toFixed(2) : '0');
  }
  let toastQ = [], toastOn = false; function toast(t, icon, sw) { toastQ.push([t, icon, sw]); if (toastQ.length > 3) toastQ.shift(); if (!toastOn) showToast(); }
  function showToast() { const n = toastQ.shift(); if (!n) { toastOn = false; el.toast.classList.remove('on'); return; } toastOn = true; el.toast.replaceChildren(...(n[1] ? [Art.icon(n[1], 2, n[2])] : []), Object.assign(document.createElement('span'), { textContent: n[0] })); el.toast.classList.remove('on'); void el.toast.offsetWidth; el.toast.classList.add('on'); later(showToast, 1900); }

  // ───────── 무기 줄 ─────────
  const slotEl = [];
  function buildBar() { el.bar.replaceChildren(); WEAPONS.forEach((w, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'slot'; b.id = 'slot-' + w.id; slotEl[i] = b; b.onclick = () => { if (S.w[i]) equip(i); else { setTab('weapon'); const c = $('row-w' + i); if (c) c.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); Sfx.play('deny'); } }; el.bar.append(b); paintSlot(i); }); }
  function paintSlot(i) { const b = slotEl[i], w = WEAPONS[i], own = S.w[i] > 0, tag = Art.icon('tag_' + w.tag, 1); tag.classList.add('tg'); b.replaceChildren(Art.icon(own ? w.id : 'i_lock', own ? 1 : 2), ...(own ? [tag] : [])); b.setAttribute('aria-label', own ? `${w.name}, ${TAGS[w.tag]}` : `잠긴 무기, 조각 ${fmt(w.cost)}개`); b.title = own ? `${w.name} · ${TAGS[w.tag]}` : `조각 ${fmt(w.cost)}`; b.classList.toggle('lock', !own); b.classList.toggle('sel', i === S.cur); b.setAttribute('aria-pressed', i === S.cur); }
  function equip(i) { if (!S.w[i]) return; const old = S.cur; S.cur = i; ready = Math.min(ready, T + .05); paintSlot(old); paintSlot(i); Sfx.play('whoosh', { g: .7, rate: 1.3 }); Sfx.play('tab'); const b = slotEl[i], p = el.bar; p.scrollTo({ left: b.offsetLeft - p.clientWidth / 2 + b.offsetWidth / 2, behavior: calm ? 'auto' : 'smooth' }); dirty = true; }

  // ───────── 가게 목록 ─────────
  let tab = 'weapon', bulk = 1, dirty = true, rowsNow = [];
  const costN = (c, n) => { let t = 0; for (let i = 0; i < n; i++) t += c(i); return t; };
  function plan(c, max) { if (bulk !== 'max') { const n = Math.min(bulk, max); return [n, costN(c, n)]; } let n = 0, t = 0; while (n < max && n < 500) { const k = c(n); if (t + k > S.g) break; t += k; n++; } return n ? [n, t] : [1, c(0)]; }
  function rowDefs() {
    if (tab === 'weapon') { const lim = WEAPONS.findIndex((w, i) => !S.w[i]); return WEAPONS.map((w, i) => i).filter(i => S.w[i] || lim < 0 || i <= lim + 1).map(i => { const w = WEAPONS[i], own = S.w[i]; return { id: 'w' + i, icon: [w.id, 1, own ? 0 : PAL.K], sel: i === S.cur, tag: w.tag, name: () => w.name, lv: () => own ? 'Lv.' + S.w[i] : '', note: w.note, stat: () => S.w[i] ? [`한 방 ${fmt(hitDmg(i) * (w.hits || 1), 1)}`, `초당 ${fmt(hitDmg(i) * (w.hits || 1) / (w.hold || w.cd) / Eco.speed(S.u.speed), 1)}`] : [`한 방 ${fmt(power() * w.mul * (w.hits || 1), 1)}`, TAGS[w.tag]], plan: () => own ? plan(k => Eco.wcost(w, S.w[i] + k), 1e9) : [1, w.cost], act: own ? '강화' : '구입', buy: n => { const nw = !S.w[i]; S.w[i] += n; if (nw) { equip(i); Sfx.play('unlock', { jit: 0 }); toast(`${w.name} 장만! 바로 때려 보세요`); paintSlot(i); } }, pick: own ? () => equip(i) : null }; }); }
    if (tab === 'up') return UPGRADES.map(u => ({ id: 'u' + u.id, icon: [u.icon, 2], name: () => u.name, lv: () => S.u[u.id] >= u.max ? '최대' : 'Lv.' + S.u[u.id], note: u.note, stat: () => { const l = S.u[u.id], f = { power: k => '×' + fmt(Eco.power(k)), crit: k => Math.round(Eco.critP(k) * 100) + '%', critd: k => '×' + Eco.critX(k).toFixed(1), bag: k => '×' + Eco.bag(k).toFixed(2), speed: k => '×' + (1 / Eco.speed(k)).toFixed(2), combo: k => '100콤보에 +' + Math.round(Eco.combo(k) * 1e4) / 1 + '%', friend: k => '×' + Eco.friend(k).toFixed(2) }[u.id]; return l >= u.max ? [f(l)] : [f(l), '다음 ' + f(l + 1)]; }, max: () => S.u[u.id] >= u.max, plan: () => plan(k => Eco.ucost(u, S.u[u.id] + k), u.max - S.u[u.id]), act: '강화', buy: n => { S.u[u.id] += n; } }));
    if (tab === 'squish') return SQUISH.map((q, i) => S.n[i] ? { id: 's' + i, icon: ['s_' + q.id, 2, S.ng[i] ? 'gold' : 0], name: () => q.name, lv: () => S.s[i] ? 'Lv.' + S.s[i] : '진열 중', note: null, stat: () => [`구출 ${fmt(S.n[i])}번`, S.s[i] ? `초당 ${fmt(pal1(i), 1)}` : '고용하면 공을 들이받아요'], plan: () => plan(k => Eco.scost(q, S.s[i] + k), 1e9), act: S.s[i] ? '강화' : '고용', buy: n => { const nw = !S.s[i]; S.s[i] += n; if (nw) { syncPals(); Sfx.play('pop'); } } } : { id: 's' + i, icon: ['s_' + q.id, 2, PAL.K], name: () => '아직 못 만난 말랑이', lv: () => '', stat: () => [`${q.mat * 4 + 1}단계 ${MATERIALS[q.mat].name} 속에 있어요`], locked: true }).filter((r, i) => !r.locked || SQUISH.slice(0, i).filter((_, k) => !S.n[k]).length < 2);
    return PERKS.map(p => ({ id: 'p' + p.id, icon: [p.icon, 2], name: () => p.name, lv: () => S.p[p.id] >= p.max ? '최대' : 'Lv.' + S.p[p.id], stat: () => S.p[p.id] >= p.max ? [p.note(S.p[p.id])] : [p.note(S.p[p.id]), '다음 ' + p.note(S.p[p.id] + 1).replace(/^.*?(?=[×\d])/, '')], max: () => S.p[p.id] >= p.max, heat: 1, plan: () => [1, p.cost(S.p[p.id])], act: '배우기', buy: () => { S.p[p.id]++; } }));
  }
  function build() {
    dirty = false; const keep = el.list.scrollTop, fo = document.activeElement && document.activeElement.id; rowsNow = rowDefs(); el.list.replaceChildren(); if (tab === 'melt') el.list.append(meltCard());
    for (const r of rowsNow) {
      const d = document.createElement('div'); d.className = 'row' + (r.sel ? ' sel' : '') + (r.locked ? ' locked' : ''); d.id = 'row-' + r.id; const ic = document.createElement(r.pick ? 'button' : 'div'); ic.className = 'ic'; if (r.pick) { ic.type = 'button'; ic.onclick = r.pick; ic.id = 'pick-' + r.id; ic.setAttribute('aria-label', r.name() + ' 들기'); } ic.append(Art.icon(r.icon[0], r.icon[1], r.icon[2] || undefined)); if (r.tag) { const t = Art.icon('tag_' + r.tag, 1); t.classList.add('tg'); ic.append(t); }
      const m = document.createElement('div'); m.className = 'tx'; m.innerHTML = '<b></b><em></em><p></p><small></small>'; [r.eN, r.eL, r.eP, r.eS] = m.children; if (r.note) r.eP.textContent = r.note; else r.eP.remove(); d.append(ic, m);
      if (!r.locked) { const b = r.btn = document.createElement('button'); b.type = 'button'; b.className = 'buy'; b.id = 'buy-' + r.id; r.eA = document.createElement('span'); r.eC = document.createElement('strong'); const c = document.createElement('span'); c.className = 'ct'; c.append(Art.icon(r.heat ? 'i_heat' : 'i_shard', 1), r.eC); b.append(r.eA, c); b.onclick = () => buy(r); d.append(b); }
      el.list.append(d);
    }
    el.list.scrollTop = keep; if (fo && $(fo) && el.list.contains($(fo))) $(fo).focus({ preventScroll: true }); refresh();
  }
  function buy(r) { if (r.max && r.max()) return; const [n, c] = r.plan(), have = r.heat ? S.heat : S.g; if (c > have || n < 1) { Sfx.play('deny'); r.btn.classList.remove('no'); void r.btn.offsetWidth; r.btn.classList.add('no'); return; } if (r.heat) S.heat -= c; else S.g -= c; r.buy(n); Sfx.play('buy', { jit: 0, rate: 1 + Math.random() * .06 }); buzz(12); dirty = true; build(); const nb = $('buy-' + r.id); if (nb) { nb.classList.add('yes'); } save(); }
  function refresh() {
    if (dirty) return build(); for (const r of rowsNow) { txt(r.eN, r.name()); txt(r.eL, r.lv()); txt(r.eS, r.stat().filter(Boolean).join(' · ')); if (!r.btn) continue; if (r.max && r.max()) { txt(r.eA, '완료'); txt(r.eC, '최대'); r.btn.disabled = true; continue; } const [n, c] = r.plan(); txt(r.eA, r.act + (n > 1 ? ' ×' + n : '')); txt(r.eC, fmt(c)); cls(r.btn, 'can', c <= (r.heat ? S.heat : S.g)); }
    txt(el.dps, palDps() > 0 ? `말랑이 초당 ${fmt(palDps(), 1)}` : ''); el.heat.hidden = !S.heatAll; txt(el.heatn, fmt(S.heat)); const mb = $('meltgo'); if (mb) { const h = Eco.heat(S.best); txt(mb.firstChild, h > 0 ? `녹이고 온기 ${h} 받기` : '20단계부터 녹일 수 있어요'); mb.disabled = h <= 0; }
    const can = { weapon: WEAPONS.some((w, i) => !S.w[i] && w.cost <= S.g), up: UPGRADES.some(u => S.u[u.id] < u.max && Eco.ucost(u, S.u[u.id]) <= S.g), squish: SQUISH.some((q, i) => S.n[i] && Eco.scost(q, S.s[i]) <= S.g), melt: PERKS.some(p => S.heat > 0 && S.p[p.id] < p.max && p.cost(S.p[p.id]) <= S.heat) }; for (const t of document.querySelectorAll('.tabs button')) cls(t, 'dot', !!can[t.dataset.t] && t.dataset.t !== tab);
    const h = S.broke === 0 ? '톡톡 때려서 껍질을 깨 보세요' : !S.w[1] && S.g >= WEAPONS[1].cost ? '무기 탭에서 뿅망치를 살 수 있어요' : ''; txt(el.hint, h); cls(el.hint, 'on', !!h);
  }
  function meltCard() { const d = document.createElement('div'); d.className = 'melt'; d.innerHTML = '<p>가게의 왁스를 몽땅 녹여 처음부터 다시 시작해요. 조각과 강화, 무기 레벨, 조수 레벨은 사라지고 <b>산 무기와 구출 기록, 배운 기술</b>은 남아요. 멀리 갔을수록 온기를 많이 받아요.</p>'; const b = document.createElement('button'); b.type = 'button'; b.id = 'meltgo'; b.className = 'big'; b.append(document.createElement('span')); let arm = 0; b.onclick = () => { if (T > arm) { arm = T + 4; txt(b.firstChild, '한 번 더 누르면 녹아요'); Sfx.play('tab'); uiT = -3.6; return; } arm = 0; uiT = 0; melt(); }; d.append(b); return d; }
  function melt() { const h = Eco.heat(S.best); if (h <= 0) return; S.heat += h; S.heatAll += h; S.melts++; S.g = 0; S.stage = S.best = startStage(); S.ball = 0; S.auto = true; S.w = S.w.map(l => l ? 1 : 0); for (const k in S.u) S.u[k] = 0; S.s = S.s.map(() => 0); combo = 0; gauge = 0; fever = Math.min(fever, .01); shards.length = swings.length = 0; Sfx.play('melt', { jit: 0 }); flashUp('#ff9c40', .9); jolt(9); syncPals(); ball = null; spawn(); dirty = true; build(); save(); cloud(true); toast(`온기 ${h}개를 얻었어요`, 'i_heat'); }
  function setTab(t) { tab = t; for (const b of document.querySelectorAll('.tabs button')) { const on = b.dataset.t === t; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); } el.bulk.hidden = t === 'melt'; el.list.scrollTop = 0; dirty = true; build(); }

  // ───────── 조작 ─────────
  const pos = e => { const r = view.getBoundingClientRect(); aim.x = (e.clientX - r.left) / r.width * W; aim.y = (e.clientY - r.top) / r.height * H; };
  const ids = new Set();
  stage.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; e.preventDefault(); Sfx.init(); pos(e); ids.add(e.pointerId); aim.hover = e.pointerType === 'mouse'; aim.down = true; heldFor = 0; try { stage.setPointerCapture(e.pointerId); } catch (x) { } attack(true); });
  stage.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') aim.hover = true; if (aim.hover || ids.has(e.pointerId)) pos(e); });
  const up = e => { ids.delete(e.pointerId); if (!ids.size) aim.down = false; }; for (const n of ['pointerup', 'pointercancel']) stage.addEventListener(n, up); addEventListener('blur', () => { ids.clear(); aim.down = false; }); stage.addEventListener('pointerleave', e => { if (!ids.has(e.pointerId)) aim.hover = false; }); stage.addEventListener('contextmenu', e => e.preventDefault());
  for (const n of ['pointerdown', 'pointerup', 'touchend']) addEventListener(n, () => Sfx.init(), true); // 터치는 손을 뗄 때라야 소리를 허락하는 브라우저가 있다
  addEventListener('keydown', e => { if (e.target.closest && e.target.closest('input,textarea,dialog') || e.ctrlKey || e.metaKey || e.altKey) return; const i = '1234567890-='.indexOf(e.key); if (i >= 0 && e.key.length === 1) { Sfx.init(); if (S.w[i]) equip(i); } else if (e.code === 'Space' && !(e.target.closest && e.target.closest('button'))) { e.preventDefault(); Sfx.init(); if (!e.repeat && ball) { if (!aim.hover) { const s = spot || { x: rand(-20, 20), y: rand(-22, 14) }; aim.x = bx() + s.x; aim.y = by() + s.y; } aim.down = true; ids.add('k'); attack(true); } } });
  addEventListener('keyup', e => { if (e.code === 'Space') up({ pointerId: 'k' }); });
  for (const b of document.querySelectorAll('.tabs button')) b.onclick = () => { Sfx.play('tab'); setTab(b.dataset.t); };
  for (const b of el.bulk.querySelectorAll('button')) b.onclick = () => { bulk = b.dataset.n === 'max' ? 'max' : +b.dataset.n; for (const c of el.bulk.querySelectorAll('button')) { c.classList.toggle('on', c === b); c.setAttribute('aria-pressed', c === b); } Sfx.play('tab'); refresh(); };
  const hopStage = d => { const t = clamp(S.stage + d, 1, S.best); if (t === S.stage) return; S.stage = t; S.auto = t === S.best; S.ball = 0; swings.length = 0; Sfx.play('whoosh', { g: .8 }); spawn(); }; el.prev.onclick = () => hopStage(-1); el.nextst.onclick = () => hopStage(1);

  // ───────── 설정 ─────────
  const dlg = $('opt'); $('gear').onclick = () => { Sfx.init(); Sfx.play('tab'); $('stats').textContent = `부순 왁뿌볼 ${fmt(S.broke)}개 · 때린 횟수 ${fmt(S.hits)}번 · 최고 콤보 ${fmt(S.maxCombo)} · 최고 ${S.best}단계`; dlg.showModal(); }; $('optx').onclick = () => dlg.close(); dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  const applyOpt = () => { Sfx.vol.sfx = S.opt.sfx; Sfx.vol.bgm = S.opt.bgm; Sfx.setVol(); $('vsfx').value = S.opt.sfx * 100; $('vbgm').value = S.opt.bgm * 100; $('vshake').value = S.opt.shake * 100; $('vvib').checked = !!S.opt.vib; };
  $('vsfx').oninput = e => { S.opt.sfx = e.target.value / 100; Sfx.vol.sfx = S.opt.sfx; Sfx.setVol(); }; $('vsfx').onchange = () => { Sfx.play('bat'); Sfx.play('wax1'); save(); }; $('vbgm').oninput = e => { S.opt.bgm = e.target.value / 100; Sfx.vol.bgm = S.opt.bgm; Sfx.setVol(); }; $('vshake').oninput = e => { S.opt.shake = e.target.value / 100; jolt(6); }; $('vvib').onchange = e => { S.opt.vib = e.target.checked ? 1 : 0; buzz(30); };
  const say = t => { $('optmsg').textContent = t; };
  $('copy').onclick = async () => { save(); const c = btoa(JSON.stringify(S)); $('code').value = c; try { await navigator.clipboard.writeText(c); say('세이브 코드를 복사했어요.'); } catch (e) { $('code').select(); say('칸에 있는 코드를 직접 복사해 주세요.'); } };
  $('paste').onclick = () => { try { if (!adopt(JSON.parse(atob($('code').value.trim())))) throw 0; restart(); say('불러왔어요.'); } catch (e) { say('코드를 읽지 못했어요. 처음부터 끝까지 복사됐는지 확인해 주세요.'); } };
  let wipe = 0; $('reset').onclick = () => { if (T > wipe) { wipe = T + 5; say('정말 처음부터 할까요? 한 번 더 누르면 모두 지워져요.'); return; } const o = S.opt; S = fresh(); S.opt = o; restart(); save(); cloud(true); say('새 가게를 열었어요.'); };
  function restart() { combo = gauge = 0; fever = 0; Sfx.fever(false); shown = S.g; ball = null; bg = null; shards.length = swings.length = flyers.length = 0; spawn(); syncPals(); buildBar(); applyOpt(); dirty = true; build(); save(); }

  // ───────── 자리 비운 사이 ─────────
  function offline() {
    const sec = clamp((Date.now() - S.at) / 1000, 0, 8 * 3600), d = palDps(); if (sec < 120 || d <= 0) return; const t = Eco.hp(S.stage) / d + .6, got = sec / t * Eco.reward(S.stage) * gain() * .5; if (got < 1) return; earn(got); shown = S.g;
    const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60); $('offt').textContent = `${h ? h + '시간 ' : ''}${m}분 동안 말랑이들이 왁뿌볼을 부숴서`; $('offn').textContent = `조각 ${fmt(got)}개`; $('off').showModal();
  }
  $('offx').onclick = () => { $('off').close(); Sfx.init(); Sfx.play('buy'); for (let i = 0; i < 12; i++) later(coin, i * 45); };

  // ───────── 계정에 함께 저장 (가능할 때만) ─────────
  let doc = null, lastCloud = 0; const rank = s => (s.heatAll || 0) * 1e6 + (s.broke || 0) * 10 + (s.best || 0);
  async function cloud(force) { if (!doc || (!force && Date.now() - lastCloud < 6e4)) return; lastCloud = Date.now(); save(); try { await doc.set({ data: JSON.stringify(S), at: S.at }); } catch (e) { } }
  async function link() { try { if (!window.claude || !claude.use) return; const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return; const id = await user.id(); if (!id) return; const d = db.doc('data/users/' + id + '/wakppu'), s = await d.get(); if (s.exists) { let o = null; try { o = JSON.parse(s.data().data); } catch (e) { } if (o && rank(o) > rank(S)) { const opt = S.opt; if (adopt(o)) { S.opt = { ...S.opt, ...opt }; restart(); offline(); toast('지난번 가게를 이어서 열었어요'); } } } doc = d; setInterval(cloud, 2e4); } catch (e) { } }

  // ───────── 개점 ─────────
  if (document.fonts) document.fonts.ready.then(() => resize());
  for (const [id, n, s] of [['gicon', 'i_shard', 2], ['hicon', 'i_heat', 2], ['gearic', 'i_gear', 2], ['t-weapon', 'pyong', 1], ['t-up', 'i_power', 2], ['t-squish', 's_mochi', 2], ['t-melt', 'i_heat', 2]]) $(id).append(Art.icon(n, s));
  const logo = Art.word('왁뿌볼', '#fff', PAL.y, PAL.k); logo.className = 'px'; logo.style.width = logo.width * 2 + 'px'; $('logo').prepend(logo);
  load(); const h = window.claude && claude.hot; if (h && h.data && h.data.v === 1 && rank(h.data) >= rank(S)) adopt(h.data); if (h && h.snapshot) h.snapshot(() => { save(); return S; }); if (h && h.ready) h.ready(d => { if (d && d.v === 1 && rank(d) > rank(S) && adopt(d)) restart(); });
  shown = S.g; new ResizeObserver(() => resize()).observe(stage); resize(); applyOpt(); buildBar(); setTab('weapon'); spawn(); resize(); syncPals(); offline(); equipQuiet(); requestAnimationFrame(frame); link();
  function equipQuiet() { const b = slotEl[S.cur]; el.bar.scrollLeft = b.offsetLeft - el.bar.clientWidth / 2; }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); cloud(true); Sfx.sleep(true); } else { last = performance.now(); Sfx.sleep(false); offline(); S.at = Date.now(); } }); addEventListener('pagehide', save);
  if (location.hash === '#test') window.__game = { get S() { return S; }, set S(v) { adopt(v); restart(); }, get ball() { return ball; }, aim, attack, equip, WEAPONS, get st() { return { shards: shards.length, parts: parts.length, combo, gauge, fever, T, W, H, sc }; }, fever: startFever, hop: n => { S.stage = S.best = n; S.ball = 0; spawn(); } };
}
