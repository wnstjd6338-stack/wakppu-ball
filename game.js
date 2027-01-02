// 왁뿌상회 본체
const VER = '1.5.3';
game: {
  // 업데이트 직후 브라우저가 보관해 둔 옛 index.html에 새 파일이 섞이면 단추가 없어 멈춘다. 그때는 한 번만 새로 받는다
  if (document.documentElement.dataset.v !== VER) { let again = false; try { again = sessionStorage.getItem('wakppu.ver') !== VER; sessionStorage.setItem('wakppu.ver', VER); } catch (e) { } if (again) { location.reload(); break game; } }

  const $ = id => document.getElementById(id), rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = a => a[Math.random() * a.length | 0];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ───────── 저장 ─────────
  const KEY = 'wakppu.v1';
  const fresh = () => ({ v: 3, g: 0, tot: 0, heat: 0, heatAll: 0, melts: 0, stage: 1, best: 1, ball: 0, auto: true, cur: 0, t: { w0: 1 }, n: SQUISH.map(() => 0), ng: SQUISH.map(() => 0), snd: WEAPONS.map(() => 1), broke: 0, hits: 0, maxCombo: 0, played: 0, at: Date.now(), opt: { sfx: .9, bgm: .35, shake: calm ? 0 : 1, vib: 1, grow: 0, tip: 0, side: 0 } }); // snd: 초월 무기마다 0 기본판 소리, 1 초월판 소리
  let S = fresh(), X = null, moved = 0, shifted = 0; const L = id => S.t[id] || 0, own = i => L('w' + i) > 0, tune = () => { X = statsOf(L); X.raw = WEAPONS.reduce((a, _, i) => own(i) ? Math.max(a, dpsOf(i, X, L, true)) : a, 0); };
  const skin = i => L('d' + i) >= 10 ? 'gold' : undefined, bestW = () => WEAPONS.reduce((a, _, i) => own(i) && dpsOf(i, X, L) > dpsOf(a, X, L) ? i : a, 0); // 다 단련한 무기는 황금빛
  // 초월하면 모습도 소리도 바뀐다. 소리만은 무기마다 기본판으로 되돌려 쓸 수 있다
  const gem = i => X.star[i] > 0, look = i => gem(i) ? [WEAPONS[i].id + 'X'] : [WEAPONS[i].id, skin(i)], tone = i => gem(i) && S.snd[i] > 0, nm = (i, name) => tone(i) ? name + 'X' : name;
  const armed = (i, XL) => gem(i) ? Art.glow(WEAPONS[i].id + 'X', L('d' + i) >= 10 ? '#ffe05c' : STARS[i].col[1], XL) : XL ? Art.big(WEAPONS[i].id, skin(i)) : Art.sprite(WEAPONS[i].id, skin(i));
  const adopt = o => {
    if (!o || ![1, 2, 3].includes(o.v)) return false; const f = fresh(), num = (v, d) => Number.isFinite(v) && v >= 0 ? v : d;
    for (const k of ['g', 'tot', 'heat', 'heatAll', 'melts', 'stage', 'best', 'ball', 'cur', 'broke', 'hits', 'maxCombo', 'played', 'at']) f[k] = num(o[k], f[k]);
    for (const k of ['n', 'ng']) f[k] = f[k].map((d, i) => num(o[k] && o[k][i], d)); f.snd = f.snd.map((d, i) => +(num(o.snd && o.snd[i], d) > 0)); for (const j in f.opt) f.opt[j] = num(o.opt && o.opt[j], f.opt[j]);
    let t = o.t; moved = 0; // 목록 가게였던 옛 저장: 무기와 온기 기술은 그대로 옮기고, 강화에 쓴 조각은 돌려준다
    if (o.v === 1) { t = { ...o.p }; WEAPONS.forEach((_, i) => { if (o.w && o.w[i] > 0) t['w' + i] = 1; }); moved = refundV1(o); f.g += moved; }
    for (const n of NODES) { const l = Math.min(n.max, Math.floor(num(t && t[n.id], 0))); if (l > 0 && n.kind !== 'melt') f.t[n.id] = l; }
    if (o.keep && [1, 2, 3].includes(o.keep.v)) { f.keep = { ...o.keep }; delete f.keep.keep; } // 초월 시험 중에 보관해 둔 원래 기록
    f.auto = o.auto !== false; f.stage = clamp(f.stage | 0, 1, 1e4); f.best = Math.max(f.stage, f.best | 0); f.ball = clamp(f.ball | 0, 0, PER_STAGE - 1); if (!f.t['w' + f.cur]) f.cur = 0; S = f; tune(); shifted = 0;
    if (o.v < 3) { const d = dpsOf(bestW(), X, L) * .7, was = S.stage; while (S.stage > 1 && Eco.hp(S.stage) / d > 12) S.stage--; if (S.stage < was) { shifted = S.stage; S.ball = 0; S.auto = true; } } // 체력이 새로 맞춰져서, 지금 힘으로 깰 수 있는 단계로 옮긴다
    return true;
  };
  const save = () => { S.at = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };
  const load = () => { try { return adopt(JSON.parse(localStorage.getItem(KEY))); } catch (e) { return false; } };

  // ───────── 숫자 ─────────
  const UNIT = ['', '만', '억', '조', '경', '해', '자', '양', '구', '간', '정', '재', '극'];
  function fmt(n, small) {
    if (!(n > 0)) return '0'; if (n < 1e4) return small && n < 100 && n % 1 ? n.toFixed(1) : String(Math.floor(n)).replace(/\B(?=(\d{3})+$)/g, ','); if (!isFinite(n)) return '끝없음';
    const u = Math.floor(Math.log10(n) / 4); if (u >= UNIT.length) return n.toExponential(2).replace('+', ''); const v = n / Math.pow(10, u * 4); const d = v >= 100 ? 0 : v >= 10 ? 1 : 2, p = Math.pow(10, d); return (Math.floor(v * p + 1e-6) / p).toFixed(d) + UNIT[u];
  }
  const fmtC = n => n < 1e52 ? fmt(n).replace(/,/g, '') : n.toExponential(1).replace('+', '');

  // ───────── 능력치 ─────────
  const fm = () => fever > 0 && !cov ? X.feverX : 1, comboMul = () => 1 + Math.min(combo, X.comboCap) * X.combo, hitDmg = i => X.dmg * WEAPONS[i].mul * X.w[i], cdOf = i => WEAPONS[i].cd * X.speed * X.cd[i];
  const pal1 = i => Eco.share(L('h' + i), S.n[i]) * X.raw * X.cheer, palDps = () => SQUISH.reduce((a, _, i) => a + pal1(i), 0);
  // 부서진 공 하나의 조각 값
  const worth = b => Eco.reward(S.stage, b.boss) * X.bag * (b.boss ? X.tip : 1) * (b.gold ? 10 : 1) * fm();
  const earn = n => { S.g += n; S.tot += n; };

  // ───────── 화면 ─────────
  const view = $('view'), stage = $('stage'), out = view.getContext('2d'); let W = 200, H = 200, sc = 2, cx = 100, base = 150, tableY = 140, bg = null, rays = null, g = Art.paper(W, H); // g는 메모리 속 도화지. 다 그리면 out에 한 번에 올린다
  function resize() {
    const r = stage.getBoundingClientRect(), dpr = window.devicePixelRatio || 1, dw = r.width * dpr, dh = r.height * dpr; if (dw < 10 || dh < 10) return;
    // 세로로 긴 화면에서는 공을 더 크게 그린다
    sc = Math.max(1, Math.floor(Math.min(dw / (dh > dw * 1.2 ? 145 : 164), dh / 150))); W = Math.ceil(dw / sc); H = Math.ceil(dh / sc); view.width = W; view.height = H; view.style.width = W * sc / dpr + 'px'; view.style.height = H * sc / dpr + 'px'; out.imageSmoothingEnabled = false; g = Art.paper(W, H);
    roof(); cx = W >> 1; base = H - clamp(H * .285 | 0, 44, 84) + 17; if (H > W * 1.2) base = Math.max(base, Math.min(lid + 137 | 0, H - 38)); tableY = base - 17; paintBg(); syncPals(); // 공 위에 진열장 두 줄이 들어갈 만큼 내린다
    rays = new Uint8Array(W * tableY); for (let y = 0; y < tableY; y++) for (let x = 0; x < W; x++) rays[y * W + x] = (Math.atan2(y - base + 38, x - cx) / Math.PI + 1) * 128;
  }
  // 글자가 체력바 뒤로 숨지 않게, 위쪽 정보가 끝나는 높이를 재 둔다
  const goal = document.querySelector('.goal'); let lid = 34;
  function roof() { const r = stage.getBoundingClientRect(), q = goal.getBoundingClientRect(), was = lid; lid = r.width && q.height ? clamp((q.bottom - r.top) * W / r.width + 2, 16, H * .45) : 34; if (bg && Math.abs(lid - was) > 2) paintBg(); }
  if (window.ResizeObserver) new ResizeObserver(roof).observe(goal); // 약점 표시나 글꼴이 뒤늦게 떠도 다시 잰다
  let slots = [];
  function paintBg() {
    const M = MATERIALS[ball ? ball.mat : Eco.matOf(S.stage)], b = bg = Art.paper(W, H), R = (x, y, w, h, col) => { b.fillStyle = col; b.fillRect(x | 0, y | 0, w | 0, h | 0); };
    R(0, 0, W, H, M.wall); const mo = Art.sprite('motif' + M.motif, M.wall2); for (let y = 0, j = 0; y < tableY; y += 18, j++) for (let x = (j & 1 ? 12 : 0) + (cx % 24) - 36; x < W; x += 24) b.drawImage(mo, x, y);
    // 전등 불빛 (밝기 세 단계)
    b.globalAlpha = .1; for (const [rx, ry] of [[82, 76], [62, 58], [44, 42]]) disc2(b, cx, base - 42, rx, ry, '#fff5c4'); b.globalAlpha = 1;
    // 진열장
    const plank = (x, y, sw) => { R(x - 1, y, sw + 2, 5, PAL.k); R(x, y, sw, 2, PAL.t); R(x, y + 2, sw, 2, PAL.b); R(x + 4, y + 5, 3, 4, PAL.n); R(x + sw - 7, y + 5, 3, 4, PAL.n); }, over = base - 78 - lid; slots = [];
    if (H > W * 1.2 && over > 54) { // 세로로 길면 공 위에 길게 두 줄. 둘째 줄이 왕관에 가릴 높이면 공과 왕관을 비켜서, 양옆에 두 마리씩 그리고 한 마리씩 앉힌다
      const gap = clamp((over - 31) / 2 | 0, 27, 36), y = lid + gap | 0, e = Math.min(cx - 1, 72), row = (x, y, n) => { plank(x, y, n * 22 + 4); for (let k = 0; k < n; k++) slots.push({ x: x + 13 + k * 22, y }); };
      row(cx - 68, y, 6); if (over >= 85) row(cx - 68, y + gap, 6); else for (const n of [2, 1]) { row(cx - e, y + gap * (3 - n), n); row(cx + e - n * 22 - 4, y + gap * (3 - n), n); }
    }
    else {
    const wide = W > 250, per = wide ? 3 : 2, rowsN = wide ? 2 : 3, sw = per * 22 + 4, gap = clamp((tableY - 34) / rowsN | 0, 23, 34), top = clamp(tableY - 12 - gap * rowsN, 20, 60), side = wide ? clamp((cx - 62 - sw) / 2 | 0, 2, 60) : 1;
    for (const s of [0, 1]) for (let r = 0; r < rowsN; r++) {
      const x = s ? W - side - sw : side, y = top + gap * (r + 1) - 2; plank(x, y, sw);
      for (let k = 0; k < per; k++) { const i = (s * rowsN * per) + r * per + k; slots[i] = { x: x + 2 + k * 22 + 11, y }; }
    } }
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
  const ring = (x, y, r, th, col) => { g.fillStyle = col; g.loop(x, y, r, r * .94, th, Math.max(12, r * 6 | 0), 0, 6.2832, 0); };
  const bar = (x0, y0, x1, y1, th, col) => { g.fillStyle = col; g.bar(x0, y0, x1, y1, th); }; // th는 굵기. 길이를 따라 0~1을 받는 함수여도 된다
  let camX = 0, camY = 0;
  function spr(img, x, y, ang = 0, px = img.width / 2, py = img.height / 2, sx = 1, sy = 1) { if (!ang && sx === 1 && sy === 1) { g.drawImage(img, Math.round(x) - Math.round(px), Math.round(y) - Math.round(py)); return; } const c = Math.cos(ang), s = Math.sin(ang); g.setTransform(c * sx, s * sx, -s * sy, c * sy, Math.round(x) + camX, Math.round(y) + camY); g.drawImage(img, -Math.round(px), -Math.round(py)); g.setTransform(1, 0, 0, 1, camX, camY); }

  // ───────── 상태 ─────────
  let ball = null, next = 0, combo = 0, comboT = 0, comboPop = 0, fever = 0, gauge = 0, freeze = 0, shake = 0, kickX = 0, kickY = 0, flash = 0, flashC = '#fff', dim = 0, T = 0, world = 0, spot = null, spotT = 0, zoom = 0, todo = [], homer = 0, hotSaw = 0, carry = 0;
  const parts = [], shards = [], puffs = [], pops = [], swings = [], rings = [], flyers = [], bolts = [], pals = []; let pitch = 0, pitchT = 0, lastTick = 0, lastWord = 0, lastRank = 0, tickCount = 0, rush = 0; // rush는 요즘 몰아친 정도
  let tree = false, cov = false; // 특성 창이 열렸는지, 그 창이 무대를 덮었는지
  const bx = () => cx + ball.ox, by = () => base - ball.R + ball.oy;

  // 왕왁뿌볼은 더 크지만, 낮은 화면에서는 왕관이 체력 바 밑에 들어갈 만큼만 키운다
  function spawn() {
    const mat = Eco.matOf(S.stage), boss = S.ball === PER_STAGE - 1, a = mat * 2, b = a + 1;
    let sq = boss ? (S.n[b] ? pick([a, b]) : b) : !S.n[a] ? a : !S.n[b] && Math.random() < .35 ? b : Math.random() < .62 ? a : b;
    const gold = S.broke > 8 && Math.random() < X.goldP, old = ball && ball.mat; Sfx.need(MATERIALS[mat].id);
    ball = new Ball({ mat, sq, boss, gold, hp: Eco.hp(S.stage, boss), size: clamp((base - lid - 13) / 2 | 0, 40, 47) }); ball.cells.forEach((q, i) => q.i = i); next = 0; spot = null; spotT = .5; if (old !== mat || !bg) paintBg(); if (boss) { Sfx.play('boss', { g: .7, jit: 0 }); } hudStage(); hpLag = 1;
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
  function word(text, x, y, col, rank = 0) {
    if (T - lastWord < (rank < 2 && rush > 6 ? .9 : .3) && rank <= lastRank) return; if (rank > 1 || T - lastWord < .3) for (let i = pops.length; i--;) if (!pops[i].num) pops.splice(i, 1); lastWord = T; lastRank = rank;
    const im = Art.word(text, '#fff', col || PAL.y), big = rank ? 1.5 : 1, hw = im.width * big / 2 + 1; pops.push({ im, hw, x, y: clamp(y, lid + im.height * big / 2 + 7, H), vx: rand(-14, 14), vy: -52, t: 0, l: big > 1 ? .75 : .55, r: rand(-.18, .18), big });
  }
  function number(n, x, y, crit, weak, quick, tint, minor) {
    const last = pops[pops.length - 1]; if (quick && last && last.num && last.q && last.t < .16) { last.num += n; last.im = img(last.num, crit || last.cr, weak); last.hw = last.im.width / 2 + 1; last.cr = crit || last.cr; last.t = Math.min(last.t, .05); return; }
    function img(v, c, w) { return Art.digits(fmtC(Math.max(1, Math.round(v))) + (c ? '!' : ''), c ? PAL.y : '#fff', c ? PAL.o : tint || (w ? PAL.a : '#fff'), c ? PAL.v : PAL.k); }
    const im = img(n, crit, weak), big = crit && !quick && !minor ? 2 : 1, say = pops.filter(p => !p.num).pop(), away = say ? (x < say.x ? -1 : 1) : 0; // 글자 반대쪽으로 비켜 오른다
    // 공을 가리지 않게 큰 숫자는 한 번에 하나만 띄운다. 앞의 것은 작아지며 옆으로 비키고, 오래된 것부터 사라진다
    for (let i = pops.length, k = 0; i--;) { const p = pops[i]; if (!p.num) continue; if (big > 1 && p.big > 1) { p.big = 1; p.hw = p.im.width / 2 + 1; p.l = Math.min(p.l, p.t + .35); p.vx += p.vx < 0 ? -70 : 70; } if (++k > 7) p.l = Math.min(p.l, p.t + .05); }
    pops.push({ num: n, cr: crit, q: quick, im, big, hw: im.width * big / 2 + 1, top: lid + im.height * big / 2, x: x + rand(-8, 8), y: y - 6, vx: away ? away * rand(6, 44) : rand(-34, 34), vy: big > 1 ? -170 : -115, g: 230, t: 0, l: big > 1 ? .8 : .6 });
  }
  const jolt = (v, dx = 0, dy = 0) => { shake = Math.min(24, Math.max(shake, v * S.opt.shake)); kickX += dx * S.opt.shake; kickY += dy * S.opt.shake; };
  // 타격 순간 멈춤. 큰 한 방에는 화면이 통째로 멈춘다(freeze). 잔타가 몰릴 때도 그러면 한 장 걸러 한 장씩 서서 프레임이 떨어진 것처럼 보이므로,
  // 그때는 공만 떨고(bite) 나머지는 계속 흐른다. tired는 요즘 멈춰 있던 몫, thaw는 마지막으로 멈춰 있던 때, full은 꼭 지키는 큰 순간, soft는 연달아 들어가는 기술의 둘째 방부터
  let tired = 0, bite = 0, thaw = -9, lastHit = -9; const stop = (t, full, soft) => {
    const rapid = soft || (t < .045 ? T - lastHit < .18 : T - thaw < .1); lastHit = T; if (calm) t *= .5; bite = Math.max(bite, Math.min(t * .6, .03)); if (full || !rapid) freeze = Math.max(freeze, full ? t : t * clamp(2.5 - tired * 4.2, .1, 1));
  };
  // 진동은 부르는 것만으로도 폰에 짐이 되고, 촘촘하면 어차피 하나로 이어져 느껴진다. 방금 것보다 세지 않으면 0.09초에 한 번만 부른다
  let buzzT = -9, buzzK = 0; const buzz = ms => { const k = ms.length ? 99 : ms; if (!S.opt.vib || !navigator.vibrate || navigator.userActivation && !navigator.userActivation.hasBeenActive || T - buzzT < .09 && k <= buzzK) return; buzzT = T; buzzK = k; try { navigator.vibrate(ms); } catch (e) { } };

  // 실제로 공에 꽂히는 순간. 모든 무기가 여기를 지난다
  function impact(wi, x, y, o = {}) {
    const w = o.w || WEAPONS[wi], b = ball, st = X.star[wi]; if (!b || b.free || b.hp <= 0) return false;
    const wk = MATERIALS[b.mat].weak, weak = wk === w.tag || wk === 'sharp' && wi === 2 && L('b2') > 0, hot = spot && Math.hypot(spot.x - x, spot.y - y) < 9 + X.spotR + w.rad * .25, crit = hot || Math.random() < X.crit + X.wcrit[wi], heavy = w.stop > .07 && !o.small;
    combo++; comboT = X.comboT; comboPop = .12; S.hits++; S.maxCombo = Math.max(S.maxCombo, combo);
    const before = b.hp, dmg = (hitDmg(wi) * (weak ? 2 : 1) * (crit ? X.cx + X.wcx[wi] : 1) * (hot ? X.spot : 1) + (wi === 8 ? Math.min(before * .04 * L('b8'), hitDmg(8) * 1.5) : 0)) * comboMul() * fm() * (o.m || 1) * (b.boss ? X.boss : 1) * (b.fresh === undefined ? X.first : 1), cellG = worth(b) * (wi === 7 ? 1 + .3 * L('b7') : 1); b.fresh = 0; b.by = wi; if (before >= b.max && dmg >= b.max * 30 && !b.boss && st && S.auto) b.over = 1;
    const out = b.damage(x, y, dmg, w.rad * (crit ? 1.35 : 1) * (wi === 1 && L('a1') ? 1.45 : 1), o.line); earn(cellG * .5 * (before - b.hp) / b.max); const wx = bx() + x, wy = by() + y, pan = (wx - cx) / (W * .6), ex = b.exposed;
    // 소리: 무기 + 재질 + 말랑이
    const up = Math.min(combo, 40) * .0035, sn = o.snd === undefined ? nm(wi, w.id) : o.snd, tuned = /[XS]$/.test(sn); if (sn) Sfx.play(sn, { g: o.sg || 1, rate: (o.rate || 1) + (tuned ? 0 : up), jit: tuned ? .006 : .04, pan, v: o.v }); // 초월판은 배경음과 음이 맞으므로 높이를 흔들지 않는다
    const id = MATERIALS[b.mat].id, fast = w.cd < .1; if (b.hp > 0) { Sfx.play(id + (out.length ? 1 : 0), { g: (out.length ? Math.min(1, .62 + out.length * .05) : .7) * (fast ? .55 : 1), rate: 1 + up, pan, at: o.late || 0 }); if (out.length > 7) Sfx.play(id + 1, { g: .7, rate: .84, pan: -pan, at: .028 }); }
    if (ex > .12 && (!fast || Math.random() < .3)) Sfx.play('squish', { g: clamp(ex * 1.1, .2, .95), rate: heavy ? .8 : 1.08, pan, at: .012, jit: .12 });
    if (crit) Sfx.play('crit', { g: fast ? .45 : .85, pan }); if (heavy) { Sfx.duck(.55, .22); }
    // 몸짓
    const n = Math.hypot(x, y) || 1, nx = x / n, ny = y / n, pw = o.pw || 1, pow = clamp(w.shake / 4, .35, 3.2) * (crit ? 1.35 : 1) * pw * (fast ? .6 : 1);
    b.dent(x, y, clamp(3.5 + w.shake * .9, 3, 15) * (1 + ex * .5) * pw, 20 + w.rad * .55); b.sqv += (o.sq === undefined ? 3.1 * pow * Math.max(.25, Math.abs(ny)) : o.sq); b.vx += (o.kx === undefined ? -nx * 62 * pow : o.kx); b.av += -nx * (ny < 0 ? 1 : -1) * 1.5 * pow; if (o.hop) b.vy = Math.min(b.vy, Math.max(b.vy - o.hop, -o.hop * 1.6 * clamp(1 + b.oy / 50, 0, 1))); b.jel = Math.min(5, b.jel + pow * (.6 + ex * 1.7)); if (b.hat) b.knock(pow, nx); if ((heavy || crit && !fast) && mayFlash()) b.flash = .03; b.mood = b.mood === 'eye_wow' && b.moodT > .1 ? 'eye_wow' : 'eye_hurt'; b.moodT = .32;
    if (o.cast || !b.pin) stop(w.stop * (crit ? 1.6 : 1) * (b.hp <= 0 ? 1.5 : 1), o.cast && !o.mute && w.stop > .04, o.cast && o.mute && w.stop < .05); // 튕기는 동안의 평타는 박자를 끊지 않는다
    jolt(w.shake * (crit ? 1.35 : 1), -nx * w.shake * .6, -ny * w.shake * .6); if (!fast || tickCount++ % 4 === 0) buzz(heavy ? 28 : 9);
    // 이펙트
    rush++; const room = rings.length < (fast ? 4 : 8); if (room) rings.push({ x: wx, y: wy, t: 0, k: crit || heavy ? 1 : 0, s: fast ? .6 : 1 }); if (crit) { for (let i = 0; i < (fast ? 2 : rush > 6 ? 4 : 7); i++) parts.push({ x: wx, y: wy, vx: rand(-150, 150), vy: rand(-190, 20), l: rand(.35, .7), im: 'starry', g: 300 }); if (!fast) flashUp('#fff5c4', .3); }
    burst(wx, wy, fast ? 3 : 6, ['#fff', b.ramp[4], b.ramp[3]], 90 + w.shake * 12, 20, .35); if (ex > .3) burst(wx, wy, 2, [SQUISH[b.sq].ramp[2]], 60, 30, .4);
    const fl = L('d' + wi); if ((st || fl >= FORGE_AT) && !o.small && !calm) { const gold = fl >= 10, c = st ? STARS[wi].col : gold ? ['#fff5c4', '#ffe05c', '#ff9c40'] : ['#fff', '#8ae7f2', '#6fa8ff']; burst(wx, wy, fast ? 2 : (gold ? 12 : 8) + st, c, 150 + w.shake * 12, 40, .4); if (!fast && room) rings.push({ x: wx, y: wy, t: 0, k: 1, s: gold ? 1.3 : 1.1, c: st && c[1] }); if (st && !o.cast) for (let i = 0; i < (fast ? 1 : 3); i++) parts.push({ x: wx + rand(-9, 9), y: wy + rand(-9, 9), vx: rand(-90, 90), vy: -rand(30, 140), l: rand(.25, .55), im: 'starry', sw: c[1 + i % 2], g: 240 }); }
    breakOff(out, x, y, 62 + w.shake * 13 + (crit ? 40 : 0), out.length > 20);
    if (o.cast) { if (!o.mute) word(w.word, bx() - 62 * (o.sky || (x < 0 ? -1 : 1)), by() - 30, STARS[wi].col[2], 3); } else if (crit) word('급소!', wx + (wx < cx ? 1 : -1) * (fast ? 40 : 60), wy - 24, PAL.o, fast ? 0 : 1); else if (!o.mute) word(w.word, wx + nx * 30, wy - 24 + ny * 10);
    number(dmg, wx, o.cast ? Math.max(wy - 8, by() + 2) : wy - 8, crit, weak, !o.cast && (fast || w.id === 'paw'), o.cast && STARS[wi].col[1], o.cast && o.mute);
    if (hot) { spot = null; spotT = .35; }
    if (fever <= 0) { gauge += (o.cast ? .06 : Math.min(w.cd, .5)) * (weak ? 1.5 : 1) * (crit ? 1.4 : 1) * (o.m && o.m < 1 ? .4 : 1) * X.gauge / 15 + (wi === 10 && !o.small ? .04 * L('b10') : 0); if (gauge >= 1) startFever(); }
    if (wi === 11 && b.hp <= 0 && L('b11')) carry = Math.max(0, dmg - before) * .2 * L('b11');
    if (b.hp <= 0) finish(x, y); return true;
  }
  // 번쩍임은 1초에 세 번을 넘지 않게
  let lastFl = -9; const mayFlash = () => !calm && T - lastFl > .35 && ((lastFl = T), true);
  function flashUp(c, a) { if (T === lastFl || mayFlash()) { if (!calm) { flash = a; flashC = c; } } }
  function startFever() { gauge = 1; fever = X.feverT; Sfx.play('fever', { jit: 0 }); Sfx.fever(!cov); flashUp(PAL.y, .5); toast(`피버 타임! 피해와 조각이 ${+X.feverX.toFixed(1)}배`); jolt(5); }

  function finish(x, y) {
    const b = ball, reward = worth(b), id = MATERIALS[b.mat].id, left = b.shatter(), fastGame = b.R < 40 && (b.over || palDps() > b.max * 2), first = !S.n[b.sq]; earn(reward * .5);
    next = fastGame && !first ? .34 : b.boss ? 1.05 : first ? .95 : .62; b.exit = next - .2; // 다음 공 예약이 먼저, 연출은 그다음
    Sfx.play(id + 2, { g: 1, at: .03 }); Sfx.play(id + 1, { g: .8, rate: .8, at: .07 }); Sfx.play('sub', { g: b.boss ? 1 : .62, at: .03 }); Sfx.play('pop', { g: .95, at: .1 }); Sfx.duck(.75, .35);
    breakOff(left, x * .3, y * .3 + 8, b.boss ? 250 : 190); burst(bx(), by(), 40, [...b.ramp.slice(1), '#fff'], 260, 60, .8); rings.push({ x: bx(), y: by(), t: 0, k: 2, s: 1 }); stop(b.boss ? .24 : .11, 1); jolt(b.boss ? 15 : 8); buzz(b.boss ? [40, 30, 70] : 35); flashUp('#fff', b.boss ? .6 : .3); zoom = b.boss ? .16 : .1;
    word(b.boss || b.gold ? '콰광!' : '파삭!', bx(), by() - b.R - 20, PAL.p, 2); b.hp = 0; b.mood = 'eye_wow'; b.moodT = .22; b.vy = b.boss ? -330 : -270; b.oy = -1; b.sqv = -7; b.jel = 4; b.dents = []; b.pin = null; b.flat = 0; if (b.hat) { b.hat.v = -560; b.hat.spin = calm ? 0 : Math.PI * 2; } if (b.by !== undefined && X.star[b.by]) bloom(bx(), by(), STARS[b.by].col, 300, 30);
    number(reward * .5, bx(), by() + 22, false, true);
    S.broke++; S.n[b.sq]++; if (b.gold) S.ng[b.sq]++;
    swings.filter(s => s.w === 6).forEach(s => s.dud = 1);
    if (S.stage < S.best && !S.auto) { S.ball = Math.min(S.ball, PER_STAGE - 2); } else if (++S.ball >= PER_STAGE) { S.ball = 0; S.stage++; if (S.stage > S.best) { S.best = S.stage; } if (Eco.matOf(S.stage) !== b.mat) later(() => toast(`${S.stage}단계 · 이번 껍질은 ${MATERIALS[Eco.matOf(S.stage)].name}`), 700); } else if (b.over && S.ball < PER_STAGE - 1) { // 체력의 서른 배로 단숨에 부수면 남은 공의 조각을 한꺼번에 받고 왕왁뿌볼로 간다
      const k = PER_STAGE - 1 - S.ball; earn(Eco.reward(S.stage) * X.bag * fm() * k); S.broke += k; S.ball = PER_STAGE - 1; if (!S.opt.tip) { S.opt.tip = 1; later(() => toast('단숨에 부쉈어요! 바로 왕왁뿌볼이 나와요'), 500); }
    }
    if (first) { later(() => { Sfx.play('found', { jit: 0 }); toast(`새 말랑이 발견! ${SQUISH[b.sq].name}`, 's_' + SQUISH[b.sq].id); TreeView.touch(); paintBg(); }, 380); } else if (b.gold) { later(() => { Sfx.play('unlock', { jit: 0 }); toast(`황금 ${SQUISH[b.sq].name}! 조각 열 배`, 's_' + SQUISH[b.sq].id, 'gold'); }, 300); }
    TreeView.touch();
  }
  const later = (f, ms) => setTimeout(f, ms);

  // ───────── 무기 휘두르기 ─────────
  const aim = { x: 0, y: -10, hover: false, down: false, n: 0 }; let busy = -9, ready = 0, buffered = 0, sideFlip = 1, sawT = 0, gunT = 0, heldFor = 0;
  function target() { const b = ball; let x = aim.x - bx(), y = aim.y - by(); const d = Math.hypot(x, y), m = b.R - 3; if (d > m) { x *= m / d; y *= m / d; } return { x, y }; }
  function attack(tap) {
    if (!ball) return; if (halt > 0) { if (tap) buffered = T + halt + .1; return; } const i = S.cur, w = WEAPONS[i]; if (T < ready) { if (tap) buffered = T + .16; return; } if (ball.free || ball.hp <= 0 || !ball.landed && ball.oy < -60) { if (tap) buffered = T + .3; return; }
    ready = T + (tap || !w.hold ? cdOf(i) : w.hold * X.speed); buffered = 0; const p = target(), s = { w: i, x: p.x, y: p.y, t: 0, hit: false, side: p.x < -8 ? -1 : p.x > 8 ? 1 : (sideFlip *= -1) };
    if (w.id === 'finger') { s.T = 0; s.L = .15; } else if (w.id === 'paw') { s.T = .015; s.L = .22; } else if (w.id === 'pyong') { s.T = .05; s.L = .2; } else if (w.id === 'bat') { s.T = .085; s.L = .3; Sfx.play('whoosh', { g: .8 }); } else if (w.id === 'pan') { s.T = .09; s.L = .34; Sfx.play('whoosh', { g: .9, rate: .8 }); }
    else if (w.id === 'katana') { s.T = .03; s.L = .42; s.a = rand(.35, .8) * s.side; Sfx.play(nm(4, 'katana'), { g: .9 }); } else if (w.id === 'dynamite') { s.T = .5 * X.cd[6]; s.L = s.T + .05; Sfx.play(nm(6, 'fuse'), { g: .9 }); Sfx.play('whoosh', { g: .5, rate: .7 }); }
    else if (w.id === 'anvil') { s.T = .17; s.L = .5; s.y = -Math.sqrt(Math.max(0, ball.R * ball.R - p.x * p.x)) + 3; Sfx.play(nm(8, 'fall'), { g: .9 }); } else if (w.id === 'thunder') { s.T = .13; s.L = .42; Sfx.play(nm(10, 'zap'), { g: .9 }); } else if (w.id === 'meteor') { s.T = .55; s.L = .6; Sfx.play(nm(11, 'roar'), { g: 1 }); }
    else if (w.id === 'saw') { if (sawT < T - .2) Sfx.play(nm(7, 'rev'), { g: .8 }); sawT = T; hotSaw = L('a7') ? Math.min(1, hotSaw + w.cd * X.speed / 3) : 0; impact(i, p.x + rand(-3, 3), p.y + rand(-3, 3), { m: 1 + 1.5 * hotSaw, rate: 1 + combo % 7 * .012 + hotSaw * .22, pw: .7 + hotSaw * .3 }); charge(7); for (let k = 0; k < 4 + hotSaw * 7; k++) parts.push({ x: bx() + p.x, y: by() + p.y, vx: s.side * rand(40, 190), vy: -rand(40, 200), l: rand(.2, .45), c: pick(gem(7) ? STARS[7].col : ['#ffe05c', '#fff5c4', '#ff9c40', '#fff']), s: 1, g: 500 }); return; }
    else if (w.id === 'bbgun') { gunT = T; const jx = p.x + rand(-8, 8), jy = p.y + rand(-8, 8); bolts.push({ k: 'shot', x0: muzzle(p).x, y0: muzzle(p).y, x1: bx() + jx, y1: by() + jy, t: 0, l: .05, c: shotC() }); impact(i, jx, jy, { pw: .6, v: gem(9) ? full(9) : undefined }); charge(9); parts.push({ x: bx() + jx, y: by() + jy, vx: rand(-130, 130), vy: -rand(60, 210), l: rand(.5, .9), im: gem(9) ? 'candy' + (Math.random() * 5 | 0) : 'pellet', g: 620, fl: base + rand(4, 26) });
      if (L('a9')) after(cdOf(i) * .5, () => { const q = target(), m = muzzle(q, -1), x = q.x + rand(-9, 9), y = q.y + rand(-9, 9); bolts.push({ k: 'shot', x0: m.x, y0: m.y, x1: bx() + x, y1: by() + y, t: 0, l: .05, c: shotC() }); impact(i, x, y, { pw: .5, rate: tone(9) ? 1 : 1.12, v: gem(9) ? full(9) : undefined, small: 1 }); }); return; }
    swings.push(s); if (s.T === 0) strike(s);
  }
  const shotC = () => gem(9) ? pick(['#ff9fbb', '#8ae7f2', '#97e455', '#ffe05c']) : undefined;
  const muzzle = (p, k = 1) => { const s = (p.x < -8 ? -1 : 1) * k; return { x: clamp(bx() + p.x * .5 + s * 58, 26, W - 26), y: by() + p.y * .4 + 30, s }; };
  // 조금 뒤에 이어질 일. 그사이 공이 바뀌면 없던 일이 된다
  const after = (t, f) => todo.push({ t, f, b: ball });
  // 특성 때문에 한 번 더 나가는 같은 무기. t초 뒤에 시작한다
  const again = (s, t, o) => swings.push({ w: s.w, x: s.x, y: s.y, side: s.side, T: s.T, L: s.L, a: s.a, hit: false, echo: 1, ...o, t: -t });
  function strike(s) { blow(s); if (!s.echo && !s.dud && s.w !== 4) charge(s.w); } // 카타나는 갈라지는 순간에 기운이 찬다
  function blow(s) {
    s.hit = true; const w = WEAPONS[s.w], id = w.id, b = ball; if (!b || b.free || s.dud) return; const x = s.x, y = s.y, wx = bx() + x, wy = by() + y, a = !s.echo && L('a' + s.w), lb = s.echo ? 0 : L('b' + s.w), e = s.echo ? { m: s.m || 1, mute: 1, small: 1 } : {};
    if (id === 'finger') { const k = tone(0); impact(s.w, x, y, { ...e, rate: s.echo && !k ? 1.18 : 1, v: k ? Math.min(7, full(0) + (s.echo ? 2 : 0)) : undefined }); if (a) again(s, .055, { x: x + 11 * (x > 0 ? -1 : 1), y: y + rand(-6, 6), side: -s.side }); }
    else if (id === 'pyong') { const big = L('a1'); impact(s.w, x, y, { ...e, rate: (big ? tone(1) ? .9 : .78 : 1) * (s.echo ? 1.2 : 1), pw: big ? 1.35 : 1 }); if (big) { Sfx.play('sub', { g: .3, rate: 1.5 }); dust(3); } if (lb && Math.random() < [0, .3, .45, .6][lb]) again(s, .1, { x: x + rand(-8, 8), y: y + rand(-4, 6) }); }
    else if (id === 'paw') { impact(s.w, x - 5 * s.side, y, { ...e, rate: s.echo ? 1.1 : 1 }); if (!s.echo && !tone(2) && Math.random() < .28) Sfx.play('meow', { g: .7, at: .02 }); s.second = .075; if (a) again(s, .14, { x: x + rand(-9, 9), y: y + rand(-8, 8), side: -s.side }); }
    else if (id === 'bat') { const run = a && ++homer >= 10; if (run) { homer = 0; impact(s.w, x, y, { m: 6, kx: -s.side * 620, pw: 2, rate: .8, mute: 1, hop: 150 }); word('홈런!', wx, wy - 40, PAL.o, 3); Sfx.play('crit', { g: 1, rate: .8 }); Sfx.play('sub', { g: .9 }); stop(.16, 1); jolt(14, -s.side * 10); flashUp('#fff5c4', .5); } else impact(s.w, x, y, { kx: -s.side * 330, pw: 1.2, m: combo >= 30 ? 1 + .25 * lb : 1 }); }
    else if (id === 'pan') { impact(s.w, x * .8, y * .8, { ...e, sq: 6.5, pw: s.echo ? 1 : 1.25, rate: s.echo ? 1.14 : 1 }); if (a && b.hp > 0) { b.burn = 3; b.burnD = hitDmg(5) * 1.5 * comboMul() * fm() / 12; b.burnT = .25; } if (lb && Math.random() < .25 * lb) again(s, .13, { x: -x, y, side: -s.side, m: .6 }); }
    else if (id === 'katana') { s.cutAt = .15; stop(s.echo ? .03 : .05); if (a) again(s, .2, { a: -s.a, m: .6 }); }
    else if (id === 'dynamite') { boom(wx, wy, s.echo ? .5 : 1); impact(s.w, x, y, { ...e, sq: s.echo ? 3 : 7, hop: s.echo ? 40 : 130, sg: s.echo ? .6 : 1, rate: s.echo ? 1.35 : 1, pw: s.echo ? .6 : 1 }); if (a) for (let i = 0; i < 3; i++) after(.13 + i * .1, () => strike({ ...s, echo: 1, m: .3, x: rand(-26, 26), y: rand(-26, 22) })); }
    else if (id === 'anvil') { impact(s.w, x, y, { ...e, sq: s.echo ? 8 : 11.5, kx: 0, pw: s.echo ? .9 : 1.3, rate: s.echo ? 1.14 : 1, sg: s.echo ? .8 : 1 }); dust(s.echo ? 5 : 8); if (a) again(s, .16, { m: .6, T: .14, L: .46, low: 1 }); }
    else if (id === 'thunder') { zap(wx, wy); impact(s.w, x, y, { sq: 7, pw: 1.2 }); flashUp('#d8fbff', .6); if (a) for (let i = 0; i < 3; i++) after(.12 + i * .09, () => { const q = { x: rand(-30, 30), y: rand(-30, 24) }; bolts.push({ k: 'zap', p: [[bx() + x, by() + y], [bx() + (x + q.x) / 2 + rand(-9, 9), by() + (y + q.y) / 2 + rand(-9, 9)], [bx() + q.x, by() + q.y]], t: 0, l: .12, w: 2 }); impact(10, q.x, q.y, { m: .25, mute: 1, small: 1, snd: nm(10, 'zap'), rate: 1.3 + i * .15, sg: .7, pw: .5 }); }); }
    else if (id === 'meteor') { boom(wx, wy, s.echo ? 1 : 2); impact(s.w, x, y, { ...e, sq: s.echo ? 5 : 11, pw: s.echo ? .7 : 1.4, rate: s.echo ? 1.4 : 1, sg: s.echo ? .6 : 1 }); dust(s.echo ? 6 : 16); if (!s.echo) { flashUp('#fff5c4', .8); dim = 0; } if (a) for (let i = 0; i < 3; i++) again(s, .05 + i * .13, { m: .3, x: rand(-28, 28), y: rand(-28, 10), side: i & 1 ? 1 : -1, T: .24, L: .3, mini: 1 }); }
  }
  // 프라이팬에 달궈진 공이 지글지글 녹는다
  function burnTick(b) {
    b.burnT = .25; const q = pick(b.cells.filter(c => b.alive[c.i])) || { x: 0, y: 0 }, hb = b.hp, out = b.damage(q.x, q.y, b.burnD, 9); earn(worth(b) * .5 * (hb - b.hp) / b.max); breakOff(out, q.x, q.y, 50, true); number(b.burnD, bx() + q.x, by() + q.y - 4, false, false, true); Sfx.play('sizzle', { g: .8, jit: .1 }); b.jel = Math.min(4, b.jel + .3);
    for (let i = 0; i < 3; i++) puffs.push({ x: bx() + rand(-24, 24), y: by() + rand(-26, 8), vx: rand(-8, 8), vy: -rand(30, 70), r: rand(3, 5), t: 0, l: rand(.35, .6), c: ['#fff', '#ffe9f0', '#dfe5f2'] }); burst(bx() + q.x, by() + q.y, 3, ['#ffe05c', '#ff9c40', '#ff5060'], 60, 60, .4); if (b.hp <= 0) finish(q.x, q.y);
  }
  function dust(n) { for (let i = 0; i < n; i++) { const s = i & 1 ? 1 : -1; puffs.push({ x: cx + s * rand(28, 46), y: base + rand(-2, 6), vx: s * rand(40, 130), vy: -rand(4, 30), r: rand(3, 7), t: 0, l: rand(.3, .6), c: ['#fff0d8', '#e9c9a2', '#c79a70'] }); } }
  // 몰아칠 때는 불길 대부분을 공 뒤로 보내서(bk) 공이 보이게 한다
  function boom(x, y, k) { const many = rush > 5; for (let i = 0; i < (many ? 9 : 13) * k; i++) { const a = rand(0, 6.28), v = rand(10, 130) * k; puffs.push({ x: x + Math.cos(a) * 4, y: y + Math.sin(a) * 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 25, r: rand(7, 15) * (k > 1 ? 1.5 : 1), t: -rand(0, .07), l: rand(.35, .75), bk: many && i % 5 > 0, c: ['#ffffff', '#fff5c4', '#ffe05c', '#ff9c40', '#db6a22', '#6a4a58', '#4b2c4c'] }); } if (rings.length < 6) rings.push({ x, y, t: 0, k: 2, s: k }); burst(x, y, 26 * k, ['#ffe05c', '#ff9c40', '#fff', '#ff5060'], 300, 60, .7); }
  function zap(x, y) { for (let j = 0; j < 3; j++) { const p = [[x + rand(-30, 30), -6]]; for (let i = 1; i < 9; i++) p.push([p[0][0] + (x - p[0][0]) * i / 9 + rand(-12, 12), (y + 6) * i / 9]); p.push([x, y]); bolts.push({ k: 'zap', p, t: -j * .05, l: .11, w: j ? 1 : 3 }); } for (let j = 0; j < 7; j++) { const a = rand(0, 6.28), p = [[x, y]]; for (let i = 1; i < 6; i++) p.push([x + Math.cos(a) * i * 9 + rand(-6, 6), y + Math.sin(a) * i * 8 + rand(-6, 6)]); bolts.push({ k: 'zap', p, t: -rand(.02, .16), l: .1, w: 1 }); } burst(x, y, 20, ['#8ae7f2', '#fff', '#ffe05c'], 240, 30, .5); }

  // ───────── 초월: 무기마다 하나뿐인 기술 ─────────
  // 맞힐 때마다 기운이 차고, 다 차면 CAST[무기]가 나간다. 빨리 휘둘러도 나가는 간격은 같고 대신 한 방이 세진다
  const GUN = WEAPONS.map((w, i) => ({ ...w, ...STARS[i].hit })), tally = WEAPONS.map(() => 0), acts = []; let halt = 0;
  const need = i => Math.max(1, Math.round(STARS[i].every / (X.speed * X.cd[i]))), full = i => Math.min(7, tally[i] / need(i) * 8 | 0);
  const spark = p => { if (parts.length < 420) parts.push(p); };
  const act = o => { const a = { t: 0, l: 1, b: ball, x: bx(), y: by(), ...o }; acts.push(a); return a; };
  function charge(i) { if (gem(i) && ++tally[i] >= need(i) && ball && !ball.free && ball.hp > 0) { tally[i] = 0; cast(i); } }
  function cast(i) {
    const s = X.star[i], k = STARS[i], n = k.n[s - 1], on = tone(i), id = WEAPONS[i].id, b = ball, live = () => ball === b && !b.free && b.hp > 0, m = k.per * need(i) / k.every * SKILL[s] / n;
    CAST[i]({ n, b, on, live, p: target(), hit: (j, x, y, o) => live() && impact(i, x, y, { w: GUN[i], cast: 1, m, mute: j > 0, snd: on ? id + 'S' : i === 4 ? 'cut' : id, v: on ? j : undefined, rate: on ? 1 : .72 + j * .07, ...o }) });
  }
  function bloom(x, y, cols, v, n = 22) { for (let i = 0; i < n && parts.length < 420; i++) { const a = i / n * 6.283 + rand(-.06, .06), k = i & 1 ? 1 : .6; parts.push({ x, y, vx: Math.cos(a) * v * k, vy: Math.sin(a) * v * k, l: rand(.35, .65), c: cols[i % cols.length], s: i % 3 ? 2 : 1, g: 130, dr: 3.4 }); } } // 동그랗게 퍼지는 불꽃
  const oval = (x, y, rx, ry, th, col, a0 = 0, a1 = 6.2832, tilt = 0) => { g.fillStyle = col; g.loop(x - th / 2, y - th / 2, rx, ry, th, Math.max(10, (rx + ry) * (a1 - a0) * .55 | 0), a0, a1, tilt); };
  const beam = (x, y, dx, dy, len, w, cols) => { [[1, 0], [.66, 1], [.34, 2]].forEach(([k, c]) => { if (w * k >= .6) bar(x - dx * len, y - dy * len, x + dx * len, y + dy * len, w * k, cols[c]); }); };
  function rayFan(x, y, r, n, spin, cols, w = 9) { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + spin, c = Math.cos(a), s = Math.sin(a), r1 = r * (i & 1 ? .74 : 1); bar(x + c * 14, y + s * 14, x + c * r1, y + s * r1, t => Math.max(1, w * (1 - t)), cols[i % cols.length]); } }
  const CAST = [
    // 신의 손가락: 구름 위에서 거대한 손가락이 내려와 콕 누른다
    c => { for (let j = 0; j < c.n; j++) {
      const x = j ? rand(-22, 22) : clamp(c.p.x, -18, 18) * .6, y = 6 - Math.sqrt(c.b.R ** 2 - x * x); act({ t: -j * .3, l: .5,
        step(a) { if (!a.w) { a.w = 1; Sfx.play('whoosh', { g: .8, rate: .6 }); } if (!a.on && a.t >= .16) { a.on = 1; c.hit(j, x, y, { sq: 9, kx: 0, pw: 1.3, sky: 1 }); dust(8); } },
        back(a) { const k = Math.min(1, a.t / .08) * clamp((.5 - a.t) / .16, 0, 1); for (const [w, c2, o] of [[30, '#fff5c4', .3], [18, '#ffffff', .34]]) { g.globalAlpha = o * k; g.fillStyle = c2; g.fillRect(Math.round(a.x + x - w / 2), -12, w, base + 12); } g.globalAlpha = 1; },
        draw(a) { const up = a.t < .16 ? 150 * (1 - (a.t / .16) ** 2) : a.t < .27 ? -5 : 200 * ((a.t - .27) / .23) ** 2, X0 = a.x + x, Y0 = a.y + y - up, gl = Art.huge('fingerX', '#ffe05c'); for (const [p, q] of [[-2, 0], [2, 0], [0, 2]]) spr(gl, X0 + p, Y0 + q, 0, 52, 0, 1, -1); spr(Art.huge('fingerX'), X0, Y0, 0, 52, 0, 1, -1); } });
    } },
    // 100톤 뿅망치: 납작하게 눌러 붙들었다가 마지막에 튕겨 올린다
    c => { for (let j = 0; j < c.n; j++) {
      const sd = (c.p.x < 0 ? -1 : 1) * (j & 1 ? -1 : 1), end = j === c.n - 1, hold = end ? .28 : .13, b = c.b; act({ t: -j * .32, l: .14 + hold + .14,
        step(a) { if (!a.w) { a.w = 1; Sfx.play('whoosh', { g: .9, rate: .5 }); } if (!a.on && a.t >= .14) { a.on = 1; if (c.live()) { b.oy = b.vy = 0; b.landed = true; b.flat = hold; } c.hit(j, 0, 6 - b.R, { sq: 12, kx: 0, pw: 1.4, sky: sd }); dust(14); } if (a.on === 1 && end && a.t >= .14 + hold) { a.on = 2; if (c.live()) { b.vy = -290; b.oy = -1; } } },
        draw(a) { const k = Math.min(1, a.t / .14), y = a.y + b.R - 2 * b.R * (1 - b.sq0) + 7, th = -1.3, off = a.t > .14 + hold ? -150 * ((a.t - .14 - hold) / .14) ** 2 : 0, rx = -64, ry = -108, co = Math.cos(th), sn = Math.sin(th), gx = a.x - sd * (rx * co - ry * sn), gy = y - (rx * sn + ry * co) + off, an = th + 1.7 * (1 - k ** 2.2); if (k < 1) { g.globalAlpha = .3; spr(Art.huge('pyongX', 'white'), gx, gy, (an + .24) * sd, 70, 138, sd, 1); g.globalAlpha = 1; } spr(Art.huge('pyongX'), gx, gy, an * sd, 70, 138, sd, 1); } });
    } },
    // 백호 펀치: 호랑이 앞발이 지나간 자리에 발톱 자국이 남는다
    c => {
      const sd = c.p.x < 0 ? -1 : 1, an = Math.PI / 2 + .62 * sd, dx = Math.cos(an), dy = Math.sin(an), off = j => (j - (c.n - 1) / 2) * 12.5, at = j => .05 + j * .045; Sfx.play(c.on ? 'pawS' : 'meow', { jit: 0, rate: c.on ? 1 : .5 });
      act({ l: .46, j: 0, step(a) { while (a.j < c.n && a.t >= at(a.j)) { const o = off(a.j); c.hit(a.j, -dy * o, dx * o, { line: { x: dx, y: dy }, sq: 1.4, kx: -sd * 80, snd: nm(2, 'paw'), v: undefined, rate: .8 + a.j * .08, sg: .7 }); a.j++; } },
        draw(a) {
          for (let j = 0; j < c.n; j++) { const t = a.t - at(j) + .03, u = clamp(t / .055, 0, 1), f = clamp((t - .12) / .2, 0, 1), o = off(j), L = 80 - Math.abs(o) * .5; if (t <= 0 || f >= 1) continue; const px = a.x - dy * o - dx * L, py = a.y + dx * o - dy * L, th = w => q => w * Math.sin(Math.PI * clamp(q * u, 0, 1)) * (1 - f); for (const [w, col] of [[11, '#2461b3'], [8, '#8ae7f2'], [4, '#ffffff']]) bar(px, py, px + dx * 2 * L * u, py + dy * 2 * L * u, th(w), col); }
          if (a.t < .22) { const s = -130 + 250 * (a.t / .22) ** .85; spr(Art.huge('pawX'), a.x + dx * s, a.y + dy * s, an + Math.PI / 2, 48, 22, sd, 1); }
        } });
    },
    // 은하 배트: 공이 빛의 벽 사이를 점점 빠르게 튕긴다
    c => {
      const b = c.b; if (b.pin) { b.pin.n = Math.min(12, b.pin.n + c.n); return; } const w = Math.min(cx - b.R, 104), trail = [], hits = []; let j = 0;
      b.pin = { w, v: (c.p.x < 0 ? 1 : -1) * w * 13, n: c.n, hit: s => { const y = rand(-14, 14); hits.push({ s, y: by() + y, t: 0 }); c.hit(j++, s * (b.R - 5), y, { kx: 0, sq: -2.6, pw: 1.1 }); bloom(bx() + s * b.R, by() + y, STARS[3].col, 170, 14); jolt(7, s * 9); } };
      act({ l: 9, step(a, dt) { if (b.pin) a.l = a.t + 9; else if (a.l - a.t > 1) a.l = a.t + .3; if ((a.e = (a.e || 0) + dt) > .02) { a.e = 0; if (b.pin) trail.unshift([bx(), by()]); if (!b.pin || trail.length > 11) trail.pop(); if (b.pin) spark({ x: bx() + rand(-26, 26), y: by() + rand(-26, 26), vx: 0, vy: -20, l: rand(.25, .5), im: 'starry', sw: pick(STARS[3].col), g: 40 }); } for (const h of hits) h.t += dt; },
        back() { for (let i = trail.length - 1; i >= 0; i--) { g.globalAlpha = .62 - i * .04; disc(trail[i][0], trail[i][1], b.R * (1 - i * .05), ['#ff9fbb', '#c09bf3', '#8a62d4', '#5a3ec0', '#4b3aa0', '#33298a'][i >> 1]); } g.globalAlpha = 1; },
        draw() { for (const h of hits) { const k = h.t / .26; if (k >= 1) continue; const x = cx + h.s * (w + b.R + 1), q = (1 - k) * 44; bar(x, h.y - q, x, h.y + q, u => 6 * Math.sin(Math.PI * u) * (1 - k) + 1, '#c09bf3'); bar(x, h.y - q * .8, x, h.y + q * .8, u => 3 * Math.sin(Math.PI * u) * (1 - k) + .6, '#fff'); } } });
    },
    // 월광검: 시간이 멎고, 달빛 아래 한꺼번에 벤다
    c => {
      const n = c.n, b = c.b, t0 = .07, gap = .034, t1 = t0 + n * gap + .09, cuts = Array.from({ length: n }, (_, j) => ({ a: (j & 1 ? .5 : -.5) * Math.PI * rand(.3, .9) + rand(-.2, .2), x: rand(-16, 16), y: rand(-18, 18) })); halt = t1; Sfx.play(c.on ? 'katanaS' : 'katana', { jit: 0, rate: c.on ? 1 : .55 }); Sfx.duck(.8, .3);
      act({ real: 1, l: t1 + .3, j: 0,
        step(a) { while (a.j < n && a.t >= t0 + a.j * gap) { Sfx.play(nm(4, 'katana'), { g: .34, rate: 1 + a.j * .045, jit: 0 }); a.j++; } if (!a.on && a.t >= t1) { a.on = 1; halt = 0; flashUp('#d8fbff', .5); cuts.forEach((q, j) => after(j * .035, () => { const dx = Math.cos(q.a), dy = Math.sin(q.a); b.cut = { x: q.x, y: q.y, dx, dy, t: 0, o: 0 }; c.hit(j, q.x, q.y, { line: { x: dx, y: dy }, sq: 1.4, kx: 0, snd: nm(4, 'cut'), v: undefined, rate: .86 + j * .05, sg: .8 }); })); } },
        back(a) { const k = Math.min(1, a.t / .06) * clamp((t1 + .14 - a.t) / .14, 0, 1); g.globalAlpha = .74 * k; g.fillStyle = '#0d0b33'; g.fillRect(-12, -12, W + 24, H + 24); g.globalAlpha = k * .35; disc(a.x, a.y - 8, 68, '#8f86ee'); g.globalAlpha = k; disc(a.x, a.y - 8, 59, '#ffe9a8'); disc(a.x - 2, a.y - 10, 56, '#fff5c4'); for (const [x, y, r] of [[-36, -34, 7], [30, -42, 9], [46, -14, 5], [-48, -4, 5], [4, -52, 4], [40, 24, 7], [-42, 26, 6]]) { disc(a.x + x + 1, a.y - 8 + y + 1, r, '#fffbe6'); disc(a.x + x, a.y - 8 + y, r, '#ecd9a0'); } g.globalAlpha = 1; },
        draw(a) { const f = clamp((a.t - t1) / .2, 0, 1); cuts.forEach((q, j) => { const u = clamp((a.t - t0 - j * gap) / .05, 0, 1); if (!u || f >= 1) return; const dx = Math.cos(q.a), dy = Math.sin(q.a), L = 104, x0 = a.x + q.x - dx * L, y0 = a.y + q.y - dy * L, th = w => s => w * Math.sin(Math.PI * clamp(s * u, .02, 1)) * (1 - f) + .5 * (1 - f); bar(x0, y0, x0 + dx * 2 * L * u, y0 + dy * 2 * L * u, th(a.on ? 9 : 5), '#8ae7f2'); bar(x0, y0, x0 + dx * 2 * L * u, y0 + dy * 2 * L * u, th(a.on ? 5 : 2), '#ffffff'); }); if (!a.on && a.j) { const q = cuts[a.j - 1], e = 70; spr(armed(4), a.x + q.x + Math.cos(q.a) * e, a.y + q.y + Math.sin(q.a) * e, q.a + Math.PI / 2 + .25, 8, 33); } } });
    },
    // 태양 프라이팬: 징 소리가 물결처럼 번진다
    c => { const at = j => .1 + j * .13; act({ l: at(c.n) + .3, j: 0, sun: a => [clamp(a.t / .1, 0, 1) * clamp((a.l - a.t) / .25, 0, 1), a.j ? .22 * Math.max(0, 1 - (a.t - at(a.j - 1)) / .12) : 0],
      step(a) { while (a.j < c.n && a.t >= at(a.j)) { const an = rand(0, 6.28), r = rand(4, 24); c.hit(a.j, Math.cos(an) * r, Math.sin(an) * r, { sq: 2.4, kx: 0, pw: .8 }); if (c.live()) c.b.jel = 4; a.j++; } },
      back(a) { const on = acts.filter(q => q.sun && q.t >= 0); if (on[0] !== a) return; const k = on.map(q => q.sun(q)); g.globalAlpha = Math.max(...k.map(q => q[0])) * .9; rayFan(a.x, a.y, 72 + 72 * Math.max(...k.map(q => q[1])), 16, calm ? 0 : T * 1.3, ['#ffe05c', '#ff9c40'], 11); g.globalAlpha = 1; }, // 징이 겹쳐 울려도 햇살은 하나만 돈다
      draw(a) { for (let j = 0; j < a.j; j++) { const k = (a.t - at(j)) / .36; if (k < 1) { ring(a.x, a.y, 20 + 84 * k, k < .35 ? 4 : k < .7 ? 3 : 1, '#ff9c40'); ring(a.x, a.y, 17 + 84 * k, k < .4 ? 2 : 1, '#fff5c4'); } } } }); },
    // 불꽃놀이 다발: 축포가 꼬리를 물고 날아든다
    c => { const COL = [['#ffffff', '#ff5060', '#ff9c40'], ['#ffffff', '#8ae7f2', '#3b86d6'], ['#ffffff', '#97e455', '#ffe05c'], ['#ffffff', '#ff9fbb', '#c09bf3']]; for (let j = 0; j < c.n; j++) {
      const s = j & 1 ? -1 : 1, x0 = cx + s * (cx + 6), y0 = base + 16, qx = rand(-26, 26), qy = rand(-28, 18), col = COL[j % 4], fly = .36; act({ t: -.05 - j * .075, l: fly + .02,
        pos(a, t) { const u = 1 - t, mx = cx + s * cx * .9, my = -20; return [u * u * x0 + 2 * u * t * mx + t * t * (a.x + qx), u * u * y0 + 2 * u * t * my + t * t * (a.y + qy)]; },
        step(a) { if (!a.w) { a.w = 1; Sfx.play(c.on ? 'launch' : 'fuse', { g: .55, rate: c.on ? .94 + j * .06 : 1.7, pan: s * .5 }); } const [x, y] = a.pos(a, Math.min(1, a.t / fly)); for (let i = 0; i < 2; i++) spark({ x: x + rand(-2, 2), y: y + rand(-2, 2), vx: rand(-20, 20), vy: rand(0, 50), l: rand(.15, .4), c: pick(['#fff', '#ffe05c', '#ff9c40']), s: i + 1, g: 60 }); if (!a.on && a.t >= fly) { a.on = 1; if (!c.hit(j, qx, qy, { sq: 2.5, pw: .8 })) Sfx.play(nm(6, 'dynamite').replace('X', 'S'), { g: .4, v: j }); bloom(x, y, col, 300, 34); bloom(x, y, col.slice(1), 170, 16); if (rings.length < 7) rings.push({ x, y, t: 0, k: 2, s: .35, c: col[1] }); } },
        draw(a) { const t = Math.min(1, a.t / fly), [x, y] = a.pos(a, t), [x1, y1] = a.pos(a, Math.min(1, t + .04)); spr(Art.big('rocket'), x, y, Math.atan2(y1 - y, x1 - x || .01) + Math.PI / 2); } });
    } },
    // 플라스마 톱: 광선이 공을 꿰뚫는다
    c => { const a0 = rand(-.35, .35); for (let j = 0; j < c.n; j++) { const an = a0 + j * 1.05, dx = Math.cos(an), dy = Math.sin(an), qx = c.p.x * .3, qy = c.p.y * .3; act({ t: -j * .14, l: .36,
      step(a) { if (!a.on && a.t >= .06) { a.on = 1; c.hit(j, qx, qy, { line: { x: dx, y: dy }, sq: 2.4, kx: 0, rate: c.on ? 1 + j * .12 : .6 + j * .1 }); for (const s of [-1, 1]) for (let i = 0; i < 12; i++) parts.push({ x: a.x + dx * 38 * s, y: a.y + dy * 38 * s, vx: dx * s * rand(120, 380) + rand(-60, 60), vy: dy * s * rand(120, 380) + rand(-90, 40), l: rand(.2, .5), c: pick(STARS[7].col), s: i % 3 ? 2 : 1, g: 160 }); } },
      draw(a) { const w = a.t < .06 ? 2 : 24 * (1 - (a.t - .06) / .3) ** 1.3 + (calm ? 0 : rand(-1, 1)); beam(a.x + qx, a.y + qy, dx, dy, Math.max(W, H) * .75, w, ['#ef3e9a', '#ff9fd0', '#ffffff']); } }); } },
    // 블랙홀 모루: 파편까지 빨아들였다가 한꺼번에 터뜨린다
    c => { const T1 = .5; Sfx.play(c.on ? 'anvilS' : 'roar', { jit: 0, g: c.on ? 1 : .8, rate: c.on ? 1 : 1.5 }); act({ l: T1 + .32,
      step(a, dt) { if (a.t < T1) { const k = a.t / T1; for (const q of shards) { const ex = a.x - q.x, ey = a.y - q.y, d = Math.hypot(ex, ey) || 1; q.away = 0; q.b = 0; q.go = .3; q.vx += (ex / d * 2600 * k - q.vx * 3) * dt; q.vy += (ey / d * 2600 * k - 640 - q.vy * 3) * dt; if (d < 10 + 8 * k) q.dead = 1; } const an = rand(0, 6.28), r = rand(50, 84); parts.push({ x: a.x + Math.cos(an) * r, y: a.y + Math.sin(an) * r * .7, vx: -Math.cos(an) * r * 4 - Math.sin(an) * 60, vy: -Math.sin(an) * r * 2.8 + Math.cos(an) * 60, l: .22, c: pick(STARS[8].col), s: 2, g: 0 }); if (c.live()) { c.b.jel = Math.max(c.b.jel, 4 * k); shake = Math.max(shake, 3 * k * S.opt.shake); } }
        else if (!a.on) { a.on = 1; if (!c.hit(0, 0, 0, { sq: 8, kx: 0, pw: 1.3, snd: c.on ? '' : 'anvil', rate: .7 })) { if (!c.on) Sfx.play('anvil', { rate: .7, g: .7 }); } bloom(a.x, a.y, STARS[8].col, 330, 40); rings.push({ x: a.x, y: a.y, t: 0, k: 2, s: 1, c: '#c09bf3' }); dust(10); } },
      draw(a) { if (a.t >= T1) { const k = (a.t - T1) / .32; oval(a.x, a.y, 30 + 110 * k, 8 + 26 * k, k < .5 ? 3 : 2, '#e9d6ff'); oval(a.x, a.y, 24 + 96 * k, 6 + 22 * k, 2, '#7d50c8'); return; } const k = a.t / T1, r = 4 + 15 * Math.sqrt(k), sp = calm ? 0 : a.t * 15, disk = (a0, a1) => [['#33298a', 3.1, 4], ['#7d50c8', 2.7, 3], ['#c09bf3', 2.3, 3], ['#ffd9ff', 1.9, 3], ['#ffffff', 1.55, 2]].forEach(([c, q, w], i) => { oval(a.x, a.y, r * q, r * q * .3, w, c, a0, a1, -.3); for (let e = 0; e < 5; e++) { const an = ((sp * (1.5 - i * .15) + e * 1.257 + i) % 6.283 + 6.283) % 6.283; if (an >= a0 && an <= a1) oval(a.x, a.y, r * q, r * q * .3, w, i > 2 ? '#8ae7f2' : '#ffffff', an, Math.min(a1, an + .2), -.3); } });
        disk(3.1416, 6.2832); disc(a.x, a.y, r + 2, '#c09bf3'); disc(a.x, a.y, r + 1, '#ffffff'); disc(a.x, a.y, r, '#0d0618'); disk(0, 3.1416); } }); },
    // 별사탕 기관총: 총구에서 별사탕이 음계를 타고 쏟아진다
    c => { for (let j = 0; j < c.n; j++) { const m = muzzle(c.p, j & 1 && L('a9') ? -1 : 1), qx = rand(-28, 28), qy = rand(-28, 22), up = rand(28, 74), fly = .26; act({ t: -j * .036, l: fly,
      pos(a, t) { return [m.x + (a.x + qx - m.x) * t, m.y + (a.y + qy - m.y) * t - Math.sin(t * Math.PI) * up]; },
      step(a) { const [x, y] = a.pos(a, Math.min(1, a.t / fly)); if ((a.e = (a.e || 0) + 1) % 3 === 0) spark({ x, y, vx: 0, vy: 0, l: .16, im: 'starry', sw: STARS[9].col[j % 3], g: 0 }); if (!a.on && a.t >= fly * .96) { a.on = 1; c.hit(j, qx, qy, { sq: 1.2, pw: .7, rate: c.on ? 1 : .8 + j * .09 }); bloom(x, y, STARS[9].col, 150, 12); } },
      draw(a) { const [x, y] = a.pos(a, Math.min(1, a.t / fly)); spr(Art.sprite('candy' + j % 5), x, y, a.t * 16); } }); } },
    // 뇌신의 망치: 먹구름이 공을 따라다닌다
    c => { let a = acts.find(q => q.storm); if (!a) a = act({ storm: 1, l: 1e9, left: 0, wait: .1, idle: 0, px: bx(),
      step(a, dt) { a.px += (bx() - a.px) * Math.min(1, dt * 9); a.py = clamp(a.y - (ball ? ball.R : 39) - 26, 22, 400); if (a.left > 0 && a.c.live()) { a.idle = 0; if ((a.wait -= dt) <= 0) { a.wait = .085; a.left--; const x = rand(-28, 28), y = rand(-32, 12), X0 = a.px + rand(-20, 20), Y0 = a.py + 14, X1 = bx() + x, Y1 = by() + y, p = [[X0, Y0]]; for (let i = 1; i < 5; i++) p.push([X0 + (X1 - X0) * i / 5 + rand(-9, 9), Y0 + (Y1 - Y0) * i / 5]); p.push([X1, Y1]); bolts.push({ k: 'zap', p, t: 0, l: .11, w: 2, c: '#ffc62e' }); a.c.hit(a.j, x, y, { sky: 1, sq: 2.2, pw: .8, v: a.c.on ? a.j % 3 : undefined, rate: a.c.on ? 1 : 1.25 + a.j % 4 * .1, snd: a.c.on ? 'thunderS' : 'zap' }); a.j++; } } else { a.left = 0; if ((a.idle += dt) > .6) a.l = 0; } },
      draw(a) { const k = Math.min(1, a.t / .12, Math.max(0, (.6 - a.idle) / .14)), q = Art.big('storm'), jx = a.left && !calm ? rand(-1, 1) : 0; if (k > .05) spr(q, a.px + jx, a.py + Math.sin(T * 5) * 2, 0, q.width / 2, q.height / 2, k, k); } }); a.c = c; a.b = c.b; a.j = 0; a.left = Math.min(a.left + c.n, c.n + 3); },
    // 떨어지는 토성: 쪼그라들었다가 초신성으로 터진다
    c => { const T1 = .6; Sfx.play(c.on ? 'meteorS' : 'roar', { jit: 0, rate: c.on ? 1 : 1.25 }); act({ l: T1 + .6, dim: T1,
      step(a, dt) { if (a.t < T1) { const k = a.t / T1; for (let i = 0; i < 2; i++) { const an = rand(0, 6.28), r = rand(60, 110); parts.push({ x: a.x + Math.cos(an) * r, y: a.y + Math.sin(an) * r, vx: -Math.cos(an) * r * 4, vy: -Math.sin(an) * r * 4, l: .23, c: pick(['#fff', '#ffe9b8', '#ff9c40', '#c09bf3']), s: 2, g: 0 }); } if (c.live()) { c.b.jel = Math.max(c.b.jel, 3 * k); shake = Math.max(shake, 4 * k * S.opt.shake); } }
        else if (!a.on) { a.on = 1; c.hit(0, 0, 0, { sq: 6, kx: 0, pw: 1.5, hop: 150, snd: c.on ? '' : 'meteor', rate: .7 }); boom(a.x, a.y, 2); bloom(a.x, a.y, ['#fff', '#ffe05c', '#ff9c40'], 460, 46); bloom(a.x, a.y, ['#fff', '#c09bf3', '#8ae7f2'], 300, 30); flashUp('#fff5c4', .85); jolt(20); dust(16); } },
      draw(a) { if (a.t < T1) { const k = a.t / T1, r = 2 + 10 * k + (calm ? 0 : rand(-1, 1)), fl = 20 + 74 * k * k; for (const q of [0, .5]) { const u = 1 - (a.t * 2.6 + q) % 1; oval(a.x, a.y, 14 + 62 * u, 14 + 62 * u, 1, u > .5 ? '#ff9c40' : '#ffe9b8'); } beam(a.x, a.y, 1, 0, fl, 1 + 4 * k, ['#ff9c40', '#ffe9b8', '#fff']); beam(a.x, a.y, 0, 1, fl * .7, 1 + 4 * k, ['#ff9c40', '#ffe9b8', '#fff']); disc(a.x, a.y, r + 3, '#ff9c40'); disc(a.x, a.y, r + 1, '#ffe9b8'); disc(a.x, a.y, r, '#fff'); return; }
        const k = (a.t - T1) / .6, e = 1 - (1 - k) ** 2, w = k < .3 ? 5 : k < .6 ? 3 : 1; oval(a.x, a.y, 30 + 170 * e, 9 + 52 * e, w, '#ffe9b8', 0, 6.2832, -.28); oval(a.x, a.y, 22 + 150 * e, 6 + 44 * e, w, '#ff9c40', 0, 6.2832, -.28); ring(a.x, a.y, 16 + 130 * e, w, '#c09bf3'); if (k < .35) { beam(a.x, a.y, 1, 0, 130 * (1 - k * 2), 12 * (1 - k / .35), ['#ffe05c', '#fff5c4', '#fff']); beam(a.x, a.y, 0, 1, 110 * (1 - k * 2), 12 * (1 - k / .35), ['#ffe05c', '#fff5c4', '#fff']); } } }); }
  ];
  // 초월하는 순간: 새 모습이 빛살을 두르고 떠오른다
  const ascend = i => { const y0 = base - 50, im = armed(i, 1); bloom(cx, y0, STARS[i].col, 260, 40); act({ l: 1.5, step(a) { if (!calm && Math.random() < .4) parts.push({ x: cx + rand(-44, 44), y: y0 + rand(-40, 40), vx: 0, vy: -24, l: .5, im: 'starry', sw: pick(STARS[i].col), g: 0 }); }, draw(a) { const k = Math.min(1, a.t / .16), o = clamp((1.5 - a.t) / .25, 0, 1); g.globalAlpha = o * .8; rayFan(cx, y0, 88 * k, 14, calm ? 0 : a.t * .9, ['#fff5c4', STARS[i].col[1]], 13); g.globalAlpha = 1; if (o > .3 || (T * 30 | 0) & 1) spr(im, cx, y0 - Math.round(Math.sin(a.t * 3) * 3), 0, im.width / 2, im.height / 2, k, k); } }); };

  const BIG = { bat: 1, pan: 1, anvil: 1, thunder: 1, meteor: 1 };
  // 그림에서 손에 쥐는 자리. 뒤는 초월판으로, 빛 테두리 때문에 1픽셀씩 밀려 있다
  const GRIP = { finger: [[9, 0], [14, 1]], paw: [[12, 1], [13, 6]], katana: [[6, 30], [8, 33]], dynamite: [[10, 15], [11, 17]], anvil: [[34, 43], [35, 44]], saw: [[2, 10], [3, 12]], bbgun: [[0, 8], [1, 15]] }, grip = i => GRIP[WEAPONS[i].id][+gem(i)];
  function drawSwing(s) {
    if (s.t < 0) return; const id = WEAPONS[s.w].id, XL = (BIG[id] || id === 'pyong' && L('a1')) && !s.mini, t = s.t, hitK = clamp(t / (s.T || .001), 0, 1), after = t - s.T, x = bx() + s.x, y = by() + s.y, G = gem(s.w), im = armed(s.w, XL), P0 = GRIP[id] && grip(s.w), sd = s.side;
    if (id === 'finger') { const p = after < .03 ? -3 : after * 110 - 6; spr(im, x + sd * .55 * p, y + .8 * p, -.6 * sd, ...P0, sd, 1); return; }
    if (id === 'paw') { const two = s.done2, k = two ? t - s.T - .075 : after, p = k < 0 ? -k * 700 + 2 : k < .03 ? -3 : k * 120 - 5, o = two ? 6 : -6; if (k < .11) spr(im, x + sd * (.55 * p + o), y + .8 * p, -.55 * sd, ...P0, sd, 1); return; }
    if (id === 'katana') { const a = s.a - Math.PI / 2 * 0, dx = Math.cos(a), dy = Math.sin(a), L = 92; if (t < .2) { const k = clamp(t / .05, 0, 1), f = clamp((t - .07) / .13, 0, 1), th = u => 7 * Math.sin(Math.PI * clamp(u, 0, 1)) * (1 - f); const e = -L + 2 * L * k; bar(x - dx * L, y - dy * L, x + dx * e, y + dy * e, u => th(u) + 2 * (1 - f), G ? '#7f7bff' : '#8ae7f2'); bar(x - dx * L * .94, y - dy * L * .94, x + dx * e * .94, y + dy * e * .94, th, '#fff'); } if (t < .3) { const e = L * clamp(t / .05, 0, 1) * .8 + 6; spr(im, x + dx * e, y + dy * e, a + Math.PI / 2 + .25, ...P0); } return; }
    if (id === 'dynamite') { if (!s.hit) { const fl = clamp(t / .3, 0, 1), sx = x + sd * 92 * (1 - fl), sy = y + 60 * (1 - fl) - Math.sin(fl * Math.PI) * 46; spr(im, sx + (fl === 1 ? rand(-1, 1) : 0), sy, sd * (1 - fl) * 7, ...P0); if (Math.random() < .8) parts.push({ x: sx + 2, y: sy - 15, vx: rand(-50, 50), vy: -rand(10, 80), l: .22, c: pick(['#fff', '#ffe05c', '#ff9c40']), s: 1, g: 100 }); } return; }
    if (id === 'anvil') { const top = by() + ball.R + (s.y - ball.R) * (1 - ball.sq0), yy = s.hit ? top + 5 - Math.abs(Math.sin(Math.min(after, .2) * 15.7)) * 6 : s.low ? y - 34 * (1 - hitK * hitK) : -44 + (y + 44) * hitK * hitK; if (!s.hit && !s.low) { bar(x - 26, yy - 80, x - 26, yy - 46, 2, '#fff'); bar(x + 26, yy - 74, x + 26, yy - 46, 2, '#fff'); bar(x, yy - 96, x, yy - 48, 2, '#fff'); } if (after < .28 || (after * 30 | 0) % 2) spr(im, x + (after > .28 ? sd * (after - .28) * 260 : 0), yy, after > .28 ? sd * (after - .28) * 6 : 0, ...P0); return; }
    if (id === 'meteor') { if (!s.hit) { const k = hitK * hitK, ax = Math.min(130, W * .48), mx = x + sd * 18 + sd * ax * (1 - k), my = y - 26 - 220 * (1 - k); const q = s.mini ? .5 : 1; for (let i = 5; i > 0; i--) disc(mx + sd * i * ax * .1 * q, my - i * 20 * q, (27 - i * 3.9) * q + rand(-2, 2) * q, (G ? ['#ffffff', '#ffe9b8', '#ffc06a', '#a06bd0', '#4b3aa0'] : ['#fff5c4', '#ffe05c', '#ff9c40', '#db6a22', '#85183f'])[i - 1]); spr(im, mx, my, G ? sd * (.5 - t * 1.4) : t * 7); parts.push({ x: mx + sd * 24, y: my - 30, vx: sd * rand(20, 90), vy: -rand(20, 110), l: .4, c: pick(['#ffe05c', '#ff9c40', '#ff5060']), s: 2, g: 0 }); } return; }
    // 휘두르는 무기: 손잡이를 축으로 돌다가 닿는 순간 머리가 목표에 온다
    const P = (G ? { pyong: XL ? [3, 16, 35, 69, -.95, 1.75] : [2, 8, 18, 35, -.95, 1.75], bat: [3, 21, 13, 79, -.5, 2.2], pan: [17, 26, 27, 79, -.62, 1.9], thunder: [3, 25, 29, 85, -1, 2] } : { pyong: XL ? [2, 15, 32, 66, -.95, 1.75] : [1, 7, 16, 33, -.95, 1.75], bat: [2, 20, 12, 78, -.5, 2.2], pan: [16, 25, 26, 78, -.62, 1.9], thunder: [2, 18, 26, 62, -1, 2] })[id], [ax, ay, hx, hy, th, sw] = P, rx = ax - hx, ry = ay - hy, c = Math.cos(th), sn = Math.sin(th), gx = x - sd * (rx * c - ry * sn), gy = y - (rx * sn + ry * c);
    const back = after > 0 ? Math.min(1, after * 9) : 0, angAt = k => th + sw * (1 - Math.pow(k, 2.3)), a = s.hit ? th + .42 * back : angAt(hitK), ox = s.hit ? back * 7 * sd : 0, oy = s.hit ? -back * 6 : 0;
    if (after < .1) { const gn = G ? id + 'X' : id, gc = G ? STARS[s.w].col[1] : 'white', gh = XL ? Art.big(gn, gc) : Art.sprite(gn, gc); for (let i = 3; i > 0; i--) { const k = s.hit ? 1 - i * .13 - after * 3 : hitK - i * .13; if (k > 0) { g.globalAlpha = .34 - i * .08; spr(gh, gx, gy, angAt(k) * sd, hx, hy, sd, 1); } } g.globalAlpha = 1; }
    if (after < .17 || (after * 40 | 0) % 2) spr(im, gx + ox, gy + oy, a * sd, hx, hy, sd, 1);
    if (id === 'thunder' && !s.hit) for (let i = 0; i < 2; i++) { const q = [[gx + rand(-30, 30), gy - 70]]; for (let j = 0; j < 4; j++) q.push([q[j][0] + rand(-9, 9), q[j][1] + rand(4, 10)]); bolts.push({ k: 'zap', p: q, t: 0, l: .03, w: 1 }); }
  }

  // ───────── 말랑이 조수 ─────────
  function syncPals() { pals.length = 0; let k = 0; SQUISH.forEach((q, i) => { if (!L('h' + i)) return; const sd = k & 1 ? 1 : -1, row = k >> 1; pals.push({ i, sd, hx: sd * (44 + (row % 3) * 19 + (row >= 3 ? 9 : 0)), hy: row >= 3 ? 23 : 9 + (row % 2) * 5, t: rand(0, 1.1), a: 0, hop: rand(0, 6) }); k++; }); if (H - base > 46) pals.forEach((p, k) => { [p.hx, p.hy] = [[60, 9], [44, 21], [64, 25], [28, 31], [50, 39], [12, 37]][k >> 1]; p.hx *= p.sd; }); const room = cx - 11; for (const p of pals) if (Math.abs(p.hx) > room) p.hx = p.sd * (room - (Math.abs(p.hx) - room) * .6); pals.sort((a, b) => a.hy - b.hy); }
  let palSum = 0, palT = 0;
  function stepPals(dt) {
    for (const p of pals) {
      p.hop += dt * 5; p.t += dt; if (!p.a && p.t > 1.15 && ball && !ball.free && ball.landed) { p.a = .0001; p.t = rand(-.08, .08); p.ty = rand(2, 22); p.did = false; }
      if (p.a) { p.a += dt * (p.did ? 2.6 : 4.4); if (!p.did && p.a >= 1) { p.did = true; if (ball && !ball.free && ball.hp > 0) { const b = ball, x = p.sd * (b.R - 5), y = p.ty, d = pal1(p.i) * 1.15 * fm() * (b.boss ? X.boss : 1), hb = b.hp, out = b.damage(x, y, d, 9); earn(worth(b) * .5 * (hb - b.hp) / b.max); breakOff(out, x, y, 70, out.length > 12); b.dent(x, y, 4, 20); b.vx -= p.sd * 24; b.jel = Math.min(4, b.jel + .5); b.sqv -= .8; Sfx.play('poke', { g: .55, rate: .9 + p.i * .03, pan: p.sd * .5 }); if (out.length) Sfx.play(MATERIALS[b.mat].id + (out.length > 3 ? 1 : 0), { g: .32, pan: p.sd * .5 }); palSum += d; if (T - palT > .3) { number(palSum, bx() + x, by() + y - 4, false, false); palSum = 0; palT = T; } if (b.hp <= 0) finish(x, y); } } if (p.a >= 2) p.a = 0; }
    }
  }
  function drawPal(p) {
    const q = SQUISH[p.i], im = Art.sprite('s_' + q.id, S.ng[p.i] ? 'gold' : undefined); let x = cx + p.hx, y = base + p.hy, sy = 1, r = 0;
    if (p.a && ball) { const k = p.did ? 2 - p.a : p.a, e = p.did ? k : k * k, tx = bx() + p.sd * (ball.R + 4), ty = base - ball.R + p.ty + 9; x += (tx - x) * e; y += (ty - y) * e - Math.sin(k * Math.PI) * 16; r = -p.sd * .5 * k; } else { const h = Math.sin(p.hop); y -= Math.max(0, h) * 2; sy = h < -.6 ? .9 : 1; }
    g.fillStyle = 'rgba(42,24,48,.28)'; g.fillRect(Math.round(x - 7), base + p.hy, 14, 2); spr(im, x, y + 1, r, 10, im.height, p.sd > 0 ? -1 : 1, sy);
  }

  // 왕관이 머리에 내려앉는 소리. 연타에 시끄럽지 않게 세게 떨어졌을 때만, 드문드문
  let tinkT = 0; const tinkle = v => { if (v < 220 || T - tinkT < .22) return; tinkT = T; Sfx.play('crown', { g: clamp(v / 1100, .2, .75), pan: ball.ox / W, jit: .06 }); };

  // ───────── 한 프레임 ─────────
  function step(dt, rt) {
    const b = ball; if (b) { b.step(dt, (v, first) => { Sfx.play(first ? 'land' : 'boing', { g: first ? .9 : .4, rate: b.boss ? .75 : 1 }); if (first) { Sfx.play(MATERIALS[b.mat].id + '0', { g: .5 }); dust(4); jolt(b.boss ? 7 : 1.6); if (carry > 0) { const c = Math.min(carry, b.max * .8), out = b.damage(0, b.R * .6, c, 40); carry = 0; earn(worth(b) * .5 * c / b.max); breakOff(out, 0, b.R * .6, 120); number(c, bx(), by(), true, true); Sfx.play(MATERIALS[b.mat].id + '2', { g: .9 }); jolt(8); if (b.hp <= 0) finish(0, b.R * .5); } } }, tinkle); if (b.exit !== undefined && (b.exit -= dt) <= 0) { b.gone = true; flyers.push({ i: b.sq, gold: b.gold, x: bx(), y: by(), x0: bx(), y0: by(), t: 0 }); if (b.hat) shards.push({ im: Art.sprite('crown'), t: 0, away: 1, k: 0, sx: bx(), sy: base + b.hat.y, x: bx(), y: base + b.hat.y, r: b.hat.r, f: 0, bow: rand(-26, 26), z: .7 }); for (let i = 0; i < 6; i++) puffs.push({ x: bx() + rand(-22, 22), y: by() + rand(-20, 20), vx: rand(-40, 40), vy: -rand(10, 50), r: rand(4, 8), t: 0, l: .28, c: ['#fff', '#ffe9f0', '#ffd3de'] }); Sfx.play('boing', { g: .8 }); b.exit = undefined; } }
    if (next > 0 && (next -= dt) <= 0) spawn();
    for (const s of swings) { s.t += dt; if (!s.hit && s.t >= s.T) strike(s); if (s.second && s.hit && s.t >= s.T + s.second) { s.second = 0; s.done2 = 1; impact(s.w, s.x + 5 * s.side, s.y + 3, { rate: s.echo ? 1.24 : 1.14, mute: 1 }); } if (s.cutAt && s.t >= s.cutAt) { s.cutAt = 0; if (b && !b.free && b.hp > 0) { const dx = Math.cos(s.a), dy = Math.sin(s.a); b.cut = { x: s.x, y: s.y, dx, dy, t: 0, o: 0 }; impact(s.w, s.x, s.y, { snd: nm(4, 'cut'), line: { x: dx, y: dy }, sq: 2, kx: 0, m: s.m || 1, rate: s.echo ? 1.15 : 1, mute: s.echo }); if (!s.echo) charge(4); } } }
    rm(swings, s => s.t > s.L && !s.cutAt); for (const q of todo) if ((q.t -= dt) <= 0) { q.done = 1; if (ball === q.b && ball && !ball.free && ball.hp > 0) q.f(); } rm(todo, q => q.done);
    if (hotSaw && T - sawT > .25) hotSaw = Math.max(0, hotSaw - dt); if (b && b.burn > 0 && !b.free && b.hp > 0) { b.burn -= dt; if ((b.burnT -= dt) <= 0) burnTick(b); }
    stepPals(dt); for (const a of acts) if (!a.real) stepAct(a, dt); rm(acts, a => a.t > a.l || a.t < 0 && !(a.b === ball && ball && !ball.free && ball.hp > 0));
    for (const p of parts) { if (p.dr) { const e = Math.exp(-p.dr * dt); p.vx *= e; p.vy *= e; } p.l -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > (p.fl || base + 22) && p.g) { p.y = p.fl || base + 22; p.vy *= -.35; p.vx *= .6; } } rm(parts, p => p.l <= 0);
    for (const p of puffs) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - 3 * dt; p.vy *= 1 - 3 * dt; } rm(puffs, p => p.t > p.l); for (const r of rings) r.t += dt; rm(rings, r => r.t > .3);
    for (const q of shards) {
      q.t += dt; if (q.away) { q.k = Math.min(1, q.k + dt * (1.3 + q.k * 4)); const e = q.k * q.k; q.x = q.sx + (22 - q.sx) * e + Math.sin(q.k * 3.1) * q.bow; q.y = q.sy + (-6 - q.sy) * e; q.r += dt * 9; q.f += dt * 7; if (q.k >= 1) { q.dead = 1; coin(); } continue; }
      q.vy += 640 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.r += q.vr * dt; q.f += q.vf * dt; if (q.x < 4 || q.x > W - 4) { q.vx *= -.5; q.x = clamp(q.x, 4, W - 4); }
      if (q.y > q.fl && q.vy > 0) { q.y = q.fl; if (q.b < 2 && T - lastTick > .016) { lastTick = T; Sfx.play(MATERIALS[q.m].id + 'T', { g: clamp(q.vy / 420, .12, .55) * (q.b ? .5 : 1), pan: (q.x - cx) / W, jit: .22 }); } q.b++; q.vy *= -.36; q.vx *= .55; q.vr *= .5; q.vf *= .35; if (Math.abs(q.vy) < 30) { q.vy = 0; q.vf = 0; q.vr = 0; q.vx *= .8; q.f = Math.round(q.f / Math.PI) * Math.PI; } }
      if (q.b > 1 && (q.go -= dt) <= 0) { q.away = 1; q.k = 0; q.sx = q.x; q.sy = q.y; q.bow = rand(-26, 26); }
    } rm(shards, q => q.dead);
    for (const f of flyers) { f.t += dt * 2.1; const s = slots[f.i] || { x: cx, y: 40 }, k = clamp(f.t, 0, 1); f.x = f.x0 + (s.x - f.x0) * k; f.y = f.y0 + (s.y - 8 - f.y0) * k - Math.sin(k * Math.PI) * 34; if (f.t >= 1) { f.dead = 1; Sfx.play('poke', { g: .8, rate: 1.3 }); burst(s.x, s.y - 8, 8, ['#fff', PAL.y, PAL.p], 70, 30, .4); if (f.gold) paintBg(); } } rm(flyers, f => f.dead);
  }
  const stepAct = (a, dt) => { a.t += dt; if (ball && a.b === ball && !ball.gone) { a.x = bx(); a.y = by(); } if (a.t >= 0 && a.step) a.step(a, dt); };
  const rm = (a, f) => { for (let i = a.length - 1; i >= 0; i--) if (f(a[i])) a.splice(i, 1); };
  const SCALE = [1, 1.125, 1.25, 1.5, 1.6667, 2, 2.25, 2.5, 3]; let coinT = 0;
  function coin() { if (T - pitchT > .5) pitch = 0; pitchT = T; if (T - coinT > .035) { coinT = T; Sfx.play('coin', { g: .42, rate: SCALE[Math.min(SCALE.length - 1, pitch >> 1)], jit: 0, pan: -.35 }); pitch++; } bump = .1; }

  function draw(rt) {
    const ko = freeze > 0 || bite > 0, sh = shake, sx = Math.round(kickX + (sh ? rand(-1, 1) * sh * .55 : 0)), sy = Math.round(kickY + (sh ? rand(-1, 1) * sh * .55 : 0)); camX = sx; camY = sy; g.back(bg, sx, sy, '#2a1830'); g.setTransform(1, 0, 0, 1, sx, sy); g.globalAlpha = 1;
    if (fever > 0) { g.globalAlpha = Math.min(1, fever * 2) * .82; g.rays(rays, tableY, T * 60 & 255, '#ffcf3f', '#ff7f9f'); g.globalAlpha = 1; SQUISH.forEach((q, i) => { const s = slots[i]; if (s && S.n[i]) { const im = Art.sprite('s_' + q.id, S.ng[i] ? 'gold' : undefined); g.drawImage(im, s.x - 10, Math.round(s.y - im.height - Math.abs(Math.sin(T * 9 + i)) * 4)); } }); }
    if (dim > 0) { g.globalAlpha = dim * .6; g.fillStyle = '#2a1030'; g.fillRect(-12, -12, W + 24, tableY + 12); g.globalAlpha = 1; }
    for (const a of acts) if (a.back && a.t >= 0) a.back(a);
    if (gem(S.cur) && STARS[S.cur].every > 1) { const k = Math.min(1, tally[S.cur] / need(S.cur)), c = STARS[S.cur].col; oval(cx, base + 2, 54, 12, 2, '#33298a', .25, 2.89); if (k > 0) oval(cx, base + 2, 54, 12, k > .99 ? 4 : 3, k > .8 && (T * 10 | 0) & 1 ? '#fff' : c[1], 2.89 - 2.64 * k, 2.89); } // 방석 앞 테두리에 기운이 차오른다
    const b = ball; if (b && !b.gone) { const k = clamp(1 + b.oy / 160, .3, 1); g.globalAlpha = .34; disc2(g, bx(), base + 1, Math.round((b.free ? b.Rc : b.R) * .86 * k * (1 + Math.max(0, b.sq0) * .6)), Math.max(2, Math.round(7 * k)), PAL.k); g.globalAlpha = 1; }
    for (const p of pals) if (!p.a && p.hy < 12) drawPal(p);
    const smoke = bk => { for (const p of puffs) if (p.t > 0 && !!p.bk === bk) { const k = p.t / p.l; disc(p.x, p.y, p.r * (k < .2 ? .5 + k * 2.5 : 1 - (k - .2) * .85), p.c[Math.min(p.c.length - 1, k * p.c.length | 0)]); } }; smoke(true);
    if (b && !b.gone) {
      const jx = ko && !calm ? (Math.random() < .5 ? -1 : 1) * (b.hp > 0 ? 1 : 2) : 0, X = Math.round(bx() + jx), Y = Math.round(base - b.R + b.oy), im = b.render(), q = SQUISH[b.sq], lift = b.free ? b.R - b.Rc : 0;
      const topY = Y + lift + (b.free ? b.Rc : b.R) - (b.free ? b.Rc : b.R) * 2 * (1 - b.sq0), sw = b.gold ? 'gold' : undefined;
      if (b.free && q.top) { const t = Art.sprite(q.top, sw), e = Math.max(0, b.ear), h = t.height * e, off = q.pair ? q.pair * b.Rc / 35 : 0, dy = q.pair ? (q.id === 'bear' ? 11 : q.id === 'bunny' ? 7 : q.id === 'frog' ? 7 : 11) : 4; for (const s of off ? [-1, 1] : [1]) spr(t, X + s * off, topY + dy, s * (off ? .12 : 0) + b.ang, t.width / 2, t.height, off ? s * (q.id === 'cat' ? 1 : -1) : 1, clamp(h / t.height, .05, 1.35)); }
      g.drawImage(im, X - (b.D >> 1), Y + lift - (b.D >> 1)); if (b.free && q.legs) { const t = Art.sprite(q.legs, sw); spr(t, X, Y + lift + b.Rc + 2, 0, t.width / 2, t.height, 1.25, clamp(b.ear, .1, 1.3)); }
      if (b.hat) { const h = b.hat, r = (b.free ? b.Rc : b.R) - 11, air = clamp(1 - (b.crest - h.y) / 12, 0, 1); spr(Art.sprite('crown'), X + Math.sin(b.lean) * r + Math.sin(h.r) * 12 - Math.sin(b.ph - r * .15) * b.jel * (.25 + b.exposed) * air, base + h.y + 11 + r * (1 - Math.cos(b.lean)) - Math.cos(h.r) * 12, Math.abs(h.r + h.s) < .03 ? 0 : h.r + h.s, 22, 13); }
      if (spot && !b.free) { const s = spot; const z = L('spot') ? 1 + (L('spot') > 2) : 1; spr(z > 1 ? Art.big((T * 6 | 0) & 1 ? 'spot0' : 'spot1', 'white') : Art.sprite((T * 6 | 0) & 1 ? 'spot0' : 'spot1', 'white'), X + s.x, Y + s.y, 0, 4 * z, 4 * z); }
    }
    for (const p of pals) if (p.a || p.hy >= 12) drawPal(p);
    for (const q of shards) { const c = Math.cos(q.f), z = q.z ? 1 - q.z * q.k : 1; spr(q.im, q.x, q.y, q.r, q.im.width / 2, q.im.height / 2, (Math.abs(c) < .25 ? .25 : c) * z, z); }
    smoke(false);
    for (const s of swings) drawSwing(s); for (const a of acts) if (a.draw && a.t >= 0) a.draw(a);
    if (b && !b.free) { const id = WEAPONS[S.cur].id, p = target(), tx = bx() + p.x, ty = by() + p.y, sd = p.x < -8 ? -1 : 1; if (id === 'saw' && T - sawT < .14) spr(armed(7), tx - sd * 6 + rand(-1, 1), ty + rand(-1, 1), sd * .22, ...grip(7), sd, 1); if (id === 'bbgun' && T - gunT < .14) { const m = muzzle(p), a = Math.atan2(ty - m.y, (tx - m.x) * -sd); spr(armed(9), m.x + sd * rand(0, 3), m.y, -a * sd, ...grip(9), sd, 1); spr(Art.sprite('hit0', (T * 30 | 0) & 1 ? 'white' : undefined), m.x, m.y, rand(0, 3)); if (L('a9')) { const q = muzzle(p, -1), c = Math.atan2(ty - q.y, (tx - q.x) * sd); spr(armed(9), q.x - sd * rand(0, 3), q.y, c * sd, ...grip(9), -sd, 1); spr(Art.sprite('hit0', (T * 30 | 0) & 1 ? undefined : 'white'), q.x, q.y, rand(0, 3)); } } }
    for (const r of rings) { const k = r.t / .3; if (r.k < 2 && r.t < .13) { const f = Art.sprite(r.k ? (r.t < .045 ? 'hit0' : r.t < .09 ? 'hit1' : 'hit2') : r.t < .05 ? 'hit0' : 'hit2'); spr(f, r.x, r.y, 0, f.width / 2, f.height / 2, r.s, r.s); } if (r.k) ring(r.x, r.y, (r.k > 1 ? 24 + 90 * k * r.s : 10 + 42 * k), k < .35 ? 3 : k < .7 ? 2 : 1, k < .5 ? '#fff' : r.c || '#ffe9a8'); }
    for (const o of bolts) { if (o.t < 0) continue; if (o.k === 'shot') { bar(o.x0 + (o.x1 - o.x0) * .3, o.y0 + (o.y1 - o.y0) * .3, o.x1, o.y1, 2, o.c || '#ffe05c'); bar(o.x0 + (o.x1 - o.x0) * .6, o.y0 + (o.y1 - o.y0) * .6, o.x1, o.y1, 1, '#fff'); } else { for (let i = 1; i < o.p.length; i++) bar(...o.p[i - 1], ...o.p[i], o.w + 2, o.c || '#38a8da'); for (let i = 1; i < o.p.length; i++) bar(...o.p[i - 1], ...o.p[i], o.w, '#f4feff'); } }
    for (const p of parts) { if (p.im) spr(Art.sprite(p.im, p.sw), p.x, p.y); else { g.fillStyle = p.c; g.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s); } }
    for (const f of flyers) { const im = Art.sprite('s_' + SQUISH[f.i].id, f.gold ? 'gold' : undefined); spr(im, f.x, f.y, f.t * 6.28); }
    // 마우스를 올려 두면 무기가 손에 들려 있다
    if (aim.hover && b && !aim.down && !swings.length && T - sawT > .14 && T - gunT > .14) { const w = WEAPONS[S.cur], im = armed(S.cur), sd = aim.x < cx - 8 ? -1 : 1, bob = Math.round(Math.sin(T * 4) * 1.5), mid = [im.width / 2, im.height / 2], P = [...({ anvil: mid, meteor: mid, katana: [grip(4)[0], grip(4)[1] - 6] }[w.id] || (GRIP[w.id] ? grip(S.cur) : [im.width / 2, im.height - 4])), ...({ finger: [-.6, 5, 7], paw: [-.55, 6, 9], saw: [.22, 4, 0], bbgun: [.35, 20, 14], anvil: [0, 0, -30], dynamite: [.2, 14, 14], meteor: [0, 12, -34], katana: [.7, 22, -6] }[w.id] || [.62, 26, 22])]; spr(im, aim.x + sd * P[3], aim.y + P[4] + bob, P[2] * sd, P[0], P[1], sd, 1); }
    for (const lay of [0, 1, 2]) for (const p of pops) { if ((p.num ? p.big > 1 ? 2 : 1 : 0) !== lay) continue; const k = p.t / p.l, s = (p.t < .05 ? 1.6 : p.t < .09 ? 1.25 : 1) * (p.big || 1); if (k > .78 && (T * 40 | 0) & 1) continue; spr(p.im, p.x, p.y, p.r || 0, p.im.width / 2, p.im.height / 2, s, s); }
    g.show(out); if (flash > 0) { out.globalAlpha = Math.min(.75, flash); out.fillStyle = flashC; out.fillRect(0, 0, W, H); out.globalAlpha = 1; }
    if (zoom > 0 && !calm) { const z = 1 + zoom, w = W / z, h = H / z, fy = base - 40; out.drawImage(view, cx - w / 2, clamp(fy - h / 2, 0, H - h), w, h, 0, 0, W, H); }
  }

  let last = 0, hpLag = 1, bump = 0, uiT = 0, saveT = 0;
  function frame(now) {
    requestAnimationFrame(frame); if (now - last < 9.7) return; // 1초에 60장이면 된다. 120Hz 화면에서 두 배로 그리느라 힘들어지면 오히려 들쭉날쭉해진다
    const rt = Math.min(.05, (now - last) / 1000 || 0); last = now; T += rt; S.played += rt; if (aim.down) busy = T; Sfx.pump(Sfx.on ? 4 : 9, T - busy > 1);
    if (aim.down) { heldFor += rt; attack(false); } if (buffered && T >= ready) { if (T <= buffered) attack(true); else buffered = 0; }
    let dt = rt; rush *= Math.exp(-1.5 * rt); tired += ((freeze > 0) - tired) * Math.min(1, rt * 1.6); bite -= rt; if (freeze > 0) { freeze -= rt; dt = 0; thaw = T; } if (halt > 0) { halt -= rt; dt = 0; } for (const a of acts) if (a.real) stepAct(a, rt); // 월광검이 시간을 멈춘 동안은 그 연출만 움직인다
    if (ball && ball.free && !calm && ball.boss && ball.moodT > 0) dt *= .45; world += dt;
    for (let n = Math.ceil(dt / .009), i = 0; i < n; i++) step(dt / n, rt);
    if (ball && !ball.free) { if (spot) { spot.t += rt; const near = ball.cells.some(q => ball.alive[q.i] && Math.hypot(q.x - spot.x, q.y - spot.y) < 9); if (spot.t > 3.6 || !near) { spot = null; spotT = .4; } } else if ((spotT -= rt) <= 0 && ball.landed) { const al = ball.cells.filter(q => ball.alive[q.i] && Math.hypot(q.x, q.y) < ball.R * .78); if (al.length) { const q = pick(al); spot = { x: q.x, y: q.y, t: 0 }; } } }
    for (const o of bolts) o.t += rt; rm(bolts, o => o.t > o.l); for (const p of pops) { p.t += rt; p.vy += (p.g || 60) * rt; p.x = Math.min(Math.max(p.x + p.vx * rt, p.hw), Math.max(W - p.hw, p.hw)); p.y += p.vy * rt; if (!p.g) p.vy *= 1 - 5 * rt; else if (p.y < p.top) { if (!p.up) { p.up = 1; for (const q of pops) if (q.up && q !== p && Math.abs(q.x - p.x) < q.hw + p.hw) { const o = q.big > p.big ? p : q; o.l = Math.min(o.l, o.t + .03); } } p.y = p.top; p.vy = 0; p.g = 12; } } rm(pops, p => p.t > p.l);
    shake *= Math.exp(-rt * (freeze > 0 ? 3 : 11)); if (shake < .3) shake = 0; kickX *= Math.exp(-rt * 17); kickY *= Math.exp(-rt * 17); flash = Math.max(0, flash - rt * 5); zoom = freeze > 0 ? zoom : Math.max(0, zoom - rt * .9); dim = swings.some(s => s.w === 11 && !s.hit) || acts.some(a => a.dim > a.t && a.t > 0) ? Math.min(1, dim + rt * 3) : Math.max(0, dim - rt * 4);
    if (!cov && comboT > 0 && (comboT -= rt) <= 0) combo = 0; if (!cov && fever > 0) { fever -= rt; gauge = Math.max(0, fever / X.feverT); if (fever <= 0) { gauge = 0; Sfx.fever(false); } }
    // 안 보이는 쪽은 그리지 않는다
    if (!cov) draw(rt); if (tree) TreeView.draw(rt); if (ball) ball.blink(rt); if (freeze > 0) for (const r of rings) r.t += rt * .4; hud(rt); if ((uiT += rt) > .2) { uiT = 0; refresh(); } if ((saveT += rt) > 5) { saveT = 0; save(); }
  }

  // ───────── 위쪽 정보 ─────────
  let shown = 0; const el = {}; for (const i of ['gold', 'hp', 'hplag', 'hpn', 'stname', 'pips', 'weak', 'combo', 'combon', 'combob', 'fever', 'feverbar', 'heat', 'heatn', 'prev', 'nextst', 'dps', 'toast', 'hint', 'bar', 'card', 'cic', 'cname', 'clv', 'cstat', 'cnote', 'cbuy', 'cact', 'ccost', 'ccur', 'find', 'findn', 'fit', 'door', 'doorn', 'doort', 'wname', 'grow', 'snd', 'snd0', 'snd1']) el[i] = $(i);
  const txt = (e, t) => { if (e._t !== t) { e._t = t; e.textContent = t; } }, cls = (e, c, on) => { if (e['_' + c] !== on) { e['_' + c] = on; e.classList.toggle(c, on); } }, sty = (e, p, v) => { const k = '_s' + p; if (e[k] !== v) { e[k] = v; e.style.setProperty(p, v); } }, bar1 = (e, k) => sty(e, 'transform', `scaleX(${k.toFixed(3)})`);
  function hudStage() { const M = MATERIALS[ball.mat]; txt(el.stname, `${S.stage}단계 ${ball.gold ? '황금' : ''} ${ball.boss ? '왕왁뿌볼' : M.name}`.replace(/\s+/g, ' ')); el.pips.innerHTML = Array.from({ length: PER_STAGE }, (_, i) => `<i class="${i < S.ball ? 'on' : i === S.ball ? 'now' : ''}${i === PER_STAGE - 1 ? ' king' : ''}"></i>`).join(''); el.weak.replaceChildren(Art.icon('tag_' + M.weak, 2), Object.assign(document.createElement('span'), { textContent: TAGS[M.weak] + '에 약해요' })); el.prev.disabled = S.stage <= 1; el.nextst.disabled = S.stage >= S.best; }
  // 글자와 막대는 두 장에 한 번만 고친다. 고칠 때마다 브라우저가 글자 자리를 다시 재고 칠하기 때문이다
  let hudN = 0;
  function hud(rt) {
    shown += (S.g - shown) * Math.min(1, rt * 14); if (Math.abs(S.g - shown) < 1) shown = S.g; bump = Math.max(0, bump - rt); comboPop = Math.max(0, comboPop - rt); const k = ball ? ball.hp / ball.max : 0; hpLag = Math.max(k, hpLag - rt * (freeze > 0 ? 0 : .9)); if (++hudN & 1) return;
    txt(el.gold, fmt(shown)); cls(el.gold, 'bump', bump > 0); if (ball) { bar1(el.hp, k); bar1(el.hplag, hpLag); txt(el.hpn, ball.hp > 0 ? fmt(Math.ceil(ball.hp)) : '파삭!'); }
    cls(el.combo, 'show', combo > 2); if (combo > 2) { txt(el.combon, String(combo)); txt(el.combob, `피해 +${Math.round((comboMul() - 1) * 100)}%`); } cls(el.combo, 'pop', comboPop > .06); bar1(el.feverbar, gauge); cls(el.fever, 'hot', fever > 0);
    const b = slotEl[S.cur]; if (b) sty(b, '--cd', WEAPONS[S.cur].cd > .3 ? clamp((ready - T) / cdOf(S.cur), 0, 1).toFixed(2) : '0');
  }
  let toastQ = [], toastOn = false; function toast(t, icon, sw) { toastQ.push([t, icon, sw]); if (toastQ.length > 3) toastQ.shift(); if (!toastOn) showToast(); }
  function showToast() { const n = toastQ.shift(); if (!n) { toastOn = false; el.toast.classList.remove('on'); return; } toastOn = true; el.toast.replaceChildren(...(n[1] ? [Art.icon(n[1], WEAPONS.some(w => w.id === n[1]) || /X$/.test(n[1]) ? 1 : 2, n[2])] : []), Object.assign(document.createElement('span'), { textContent: n[0] })); el.toast.classList.remove('on'); void el.toast.offsetWidth; el.toast.classList.add('on'); later(showToast, 1900); }

  // ───────── 무기 줄 ─────────
  const slotEl = [];
  function buildBar() { el.bar.replaceChildren(); WEAPONS.forEach((w, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'slot'; b.id = 'slot-' + w.id; slotEl[i] = b; b.onclick = () => { if (own(i)) { equip(i); TreeView.select('w' + i, 1); } else showTree(true, 'w' + Math.min(i, WEAPONS.findIndex((_, j) => !own(j)))); }; el.bar.append(b); paintSlot(i); }); }
  function paintSlot(i) { const b = slotEl[i], w = WEAPONS[i], on = own(i), tag = Art.icon('tag_' + w.tag, 1); tag.classList.add('tg'); const st = X.star[i], pips = document.createElement('span'); pips.className = 'pips'; for (let k = 0; k < st; k++) pips.append(Art.icon('pip', 1)); b.replaceChildren(on ? Art.icon(look(i)[0], 1, look(i)[1]) : Art.icon('i_lock', 2), ...(on ? [tag] : []), ...(st ? [pips] : [])); b.classList.toggle('star', st > 0); b.setAttribute('aria-label', on ? `${st ? STARS[i].name + ' 별 ' + st + '개' : w.name}, ${TAGS[w.tag]}` : `잠긴 무기, 조각 ${fmt(w.cost)}개`); b.title = on ? `${st ? STARS[i].name : w.name} · ${TAGS[w.tag]}` : `조각 ${fmt(w.cost)}`; b.classList.toggle('lock', !on); b.classList.toggle('sel', i === S.cur); b.setAttribute('aria-pressed', i === S.cur); }
  function equip(i) { if (!own(i)) return; const old = S.cur; S.cur = i; ready = Math.min(ready, T + .05); paintSlot(old); paintSlot(i); if (gem(i)) Sfx.want(WEAPONS[i].id); Sfx.play('whoosh', { g: .7, rate: 1.3 }); Sfx.play('tab'); const b = slotEl[i], p = el.bar; p.scrollTo({ left: b.offsetLeft - p.clientWidth / 2 + b.offsetWidth / 2, behavior: calm ? 'auto' : 'smooth' }); TreeView.touch(); if (!tree) tag(i); }
  // 무기를 바꾸면 그 칸 위에 이름이 잠깐 뜬다
  function tag(i) { const b = slotEl[i], p = el.bar, e = el.wname; e.textContent = `${gem(i) ? STARS[i].name : WEAPONS[i].name} · ${TAGS[WEAPONS[i].tag]}`; const mid = b.offsetLeft + b.offsetWidth / 2, x = p.getBoundingClientRect().left - stage.getBoundingClientRect().left + mid - clamp(mid - p.clientWidth / 2, 0, Math.max(0, p.scrollWidth - p.clientWidth)); e.style.left = clamp(x - e.offsetWidth / 2, 6, stage.clientWidth - e.offsetWidth - 6) + 'px'; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }

  // ───────── 특성 창 ─────────
  // 좁은 화면에서는 무대를 덮고, 넓은 화면에서는 무대 옆에 선다
  const app = $('app'), beside = matchMedia('(min-width: 820px), (min-width: 600px) and (max-height: 520px)'); let watch = null;
  function layTree() {
    const was = cov; cov = tree && !beside.matches; cls(app, 'open', tree); cls(app, 'cover', cov); if (cov === was) return;
    stage.inert = cov; if (cov) { ids.clear(); aim.down = false; } if (fever > 0) Sfx.fever(!cov);
    if (watch) { const w = watch; watch = null; w.destroy(); } if (cov && window.CloseWatcher) try { watch = new CloseWatcher(); watch.onclose = () => { watch = null; showTree(false); }; } catch (e) { } // 폰의 뒤로 가기로도 닫힌다
  }
  function showTree(on, id) {
    if (on && id) TreeView.select(id, 1); if (on === tree) return; tree = on; release(); if (beside.matches) S.opt.side = +on; Sfx.play('whoosh', { g: .5, rate: on ? 1.5 : 1.9 });
    // 고른 열매가 이미 끝난 것이면, 그 가까이에서 지금 찍을 수 있는 열매로 옮겨 준다
    const s = NODE[TreeView.sel]; if (on && !id && L(s.id) >= s.max) { const a = buyable().sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y))[0]; if (a) TreeView.select(a.id, 1); }
    layTree(); $('dooric').replaceChildren(Art.icon(on ? 'u_x' : 'u_tree', 2)); txt(el.doort, on ? '닫기' : '특성'); el.door.setAttribute('aria-expanded', on); if (on) { TreeView.size(); refresh(); TreeView.draw(0); }
  }
  // 무대가 덮여 있으면 창을 닫고 나서 보여 준다
  const onStage = f => { if (!cov) return f(); later(() => { if (cov) showTree(false); f(); }, 650); };

  // ───────── 특성나무 ─────────
  const costOf = n => Eco.ncost(n, L(n.id)), purse = n => n.heat ? S.heat : S.g; let melting = 0;
  const api = { level: id => id === 'melt' ? +(S.heatAll > 0) : L(id), // 한 번 녹인 뒤부터 뿌리가 열린다
    cost: costOf, purse, met: q => S.n[q] > 0, goldPal: q => S.ng[q] > 0, warm: () => S.heatAll > 0 || S.best >= MELT_AT - 5, cur: () => S.cur, look, buy: id => buy(id), select: () => { melting = 0; card(); if (Sfx.on) Sfx.play('tab'); }, zoomed: () => tools() };
  const w0 = n => WEAPONS[n.w].id, jong = t => (t.charCodeAt(t.length - 1) - 0xac00) % 28 > 0;
  const spend = n => { const c = costOf(n), first = !L(n.id); if (n.heat) S.heat -= c; else S.g -= c; S.t[n.id] = L(n.id) + 1; tune(); TreeView.bought(n.id, first, L(n.id) >= n.max); return first; };
  function buy(id, quiet) {
    const n = NODE[id]; if (n.kind === 'melt') return; if (n.kind === 'weapon' && L(id)) { equip(n.w); return; }
    if (!TreeView.ready(n)) { if (!quiet && L(id) < n.max) { Sfx.play('deny'); el.cbuy.classList.remove('no'); void el.cbuy.offsetWidth; el.cbuy.classList.add('no'); } return false; }
    const up = n.kind === 'weapon' ? gain(n.w).slice(5) : n.kind === 'star' ? '×' + times(starGain(n)) : '', first = spend(n), l = L(id), full = l >= n.max;
    if (n.kind === 'star') starBought(n, l, first, up);
    else { // 열매 껍질도 왁뿌볼이다
    Sfx.play(first ? 'wax2' : 'wax0', { g: first ? .9 : .6, rate: 1 + Math.min(l, 12) * .03 }); Sfx.play('buy', { jit: 0, rate: 1 + Math.min(l, 10) * .035, g: .9 }); if (first) Sfx.play('pop', { g: .6, rate: 1.15, at: .05 }); if (full && n.max > 1) Sfx.play('unlock', { jit: 0, at: .08 }); buzz(first ? 24 : 10); }
    if (n.kind === 'weapon') { onStage(() => { }); Sfx.play('unlock', { jit: 0 }); equip(n.w); toast(`${n.name} 장만! 힘이 ${up}`, ...look(n.w)); if (fever <= 0) gauge = 1; if (n.w === 11) later(() => skyOpen(1), 2600); } // 새 무기는 첫 방부터 피버로 시작한다
    else if (n.kind === 'forge' && (l === FORGE_AT || l === 10)) {
      Sfx.play(l === 10 ? 'unlock' : 'found', { jit: 0 }); paintSlot(n.w); cardOf = ''; TreeView.ring('w' + n.w);
      toast(`${l === 10 ? '황금 ' : ''}${WEAPONS[n.w].name} ${l === 10 ? '완성' : '각성'}! 피해 ×1.5`, ...look(n.w)); if (ball && !ball.free) { jolt(4); flashUp(PAL.y, .35); }
    } else if (n.kind === 'trait' && first) toast(`${WEAPONS[n.w].name} 특성 · ${n.name}`, n.icon); if (n.kind === 'pal' && first) syncPals();
    el.cbuy.classList.remove('yes'); void el.cbuy.offsetWidth; el.cbuy.classList.add('yes'); card(); refresh(); save(); return true;
  }
  // 무기를 초월한 순간
  function starBought(n, l, first, up) {
    const i = n.w, id = WEAPONS[i].id; Sfx.want(id); Sfx.play('ascend', { jit: 0, g: first ? 1 : .75, rate: first ? 1 : 1 + .06 * (l - 1) }); Sfx.duck(.8, .6); buzz([30, 40, 80]); if (first) S.snd[i] = 1;
    tally[i] = 0; equip(i); paintSlot(i); cardOf = ''; TreeView.ring(n.id); if (first || !cov) onStage(() => { ascend(i); flashUp('#fff5c4', .5); jolt(8); }); if (fever <= 0) gauge = 1;
    toast(first ? `${n.name} 초월! ${up === '×1' || parseFloat(up.slice(1)) < 1.05 ? '모든 무기도 세졌어요' : '힘이 ' + up}` : `${n.name} 별 ${l}개! 피해 ×${STAR_UP}`, id + 'X');
    if (first && X.stars === 1) later(() => toast('특성 창에서 무기 소리를 바꿀 수 있어요'), 2100), later(() => toast('특성 창의 새싹을 켜면 저절로 찍혀요', 'u_grow'), 2200);
    if (first && X.star.every(Boolean)) { later(() => { toast('왁뿌볼 자리가 깨어났어요!', 'i_core'); TreeView.select('core', 1); TreeView.ring('core'); Sfx.play('ascend', { jit: 0, rate: 1.12 }); }, 2400); }
  }
  const peek = id => { const K = j => L(j) + (j === id); return [statsOf(K), K]; }, starGain = n => { const [Y, K] = peek(n.id); return dpsOf(n.w, Y, K) / dpsOf(bestW(), X, L); }, times = v => v >= 10 ? fmt(Math.round(v)) : v.toFixed(1).replace(/\.0$/, '');
  const skyOpen = go => { if (!own(11) || X.stars) return; toast('나무 꼭대기에 별자리가 떴어요. 온기로 무기를 초월해요', 'i_heat'); if (go) TreeView.select('t0', 1); };
  // 새 무기가 지금 가진 가장 센 무기보다 몇 배인지
  const gainOf = i => dpsOf(i, X, L) / dpsOf(bestW(), X, L), gain = i => '지금보다 ×' + times(gainOf(i));
  let cardOf = '';
  function card() {
    const n = NODE[TreeView.sel], l = L(n.id), open = TreeView.open(n) || n.kind === 'melt', known = TreeView.met(n), key = n.id + open + known + (n.kind === 'pal' && S.ng[n.q] > 0), arm = n.kind === 'weapon' || n.kind === 'star';
    if (cardOf !== key) { cardOf = key; el.cic.replaceChildren(arm ? n.kind === 'star' ? Art.icon(WEAPONS[n.w].id + 'X', 1, open ? undefined : PAL.K) : open ? Art.icon(look(n.w)[0], 1, look(n.w)[1]) : Art.icon(WEAPONS[n.w].id, 1, PAL.K) : Art.icon(open && known ? n.icon : 'i_q', n.kind === 'pal' && known ? 2 : open && known ? 3 : 3, n.kind === 'pal' && S.ng[n.q] ? 'gold' : n.swap)); el.ccur.replaceChildren(Art.icon(n.heat ? 'i_heat' : 'i_shard', 1)); }
    let name = n.name, lvl = '', stat = '', note = n.note, act = '', cost = '', can = false, off = false;
    if (n.kind === 'melt') { const h = heatNow(); note = X.stars ? '무기, 뿌리, 별과 초월한 무기의 단련은 그대로 남아요.' : '나무가 처음부터 다시 자라요. 산 무기와 뿌리는 남아요.'; stat = h ? `지금 녹이면 온기 ${h}개` : `${meltAt()}단계부터 녹일 수 있어요`; act = T < melting ? '한 번 더' : '녹이기'; cost = h ? '온기 ' + h : ''; can = h > 0; off = !h; }
    else if (!open && n.kind === 'core') { const k = X.star.filter(Boolean).length; lvl = `${k} / 12`; stat = k ? `별 ${X.stars}개: 모든 피해 ×${times(Math.pow(STAR_ALL, X.stars))}, 온기 +${Math.round(X.warm * 100 - 100)}%` : ''; note = '열두 무기를 모두 초월하면 열려요.'; off = true; act = '잠김'; }
    else if (!open && n.kind === 'star') { stat = '운석까지 사면 초월할 수 있어요'; off = true; act = '잠김'; cost = fmt(n.cost(0)); }
    else if (!open) { name = n.kind === 'weapon' ? n.name : '아직 모르는 열매'; const p = NODE[n.from[0]]; if (n.kind === 'weapon') stat = gain(n.w); note = p.kind === 'melt' ? '한 번 녹이면 열려요.' : `‘${p.name}’${jong(p.name) ? '을' : '를'} 먼저 찍으면 열려요.`; off = true; act = '잠김'; if (n.kind === 'weapon') cost = fmt(costOf(n)); }
    else if (!known) { const q = SQUISH[n.q]; name = '아직 못 만난 말랑이'; note = `${q.mat * PER_MAT + 1}단계 ${MATERIALS[q.mat].name} 속에 있어요. 구출하면 조수로 고용할 수 있어요.`; off = true; act = '잠김'; }
    else {
      const full = l >= n.max; can = !full && costOf(n) <= purse(n); act = full ? '완료' : n.kind === 'star' ? l ? '별 올리기' : '초월' : n.kind === 'weapon' ? '구입' : n.kind === 'pal' ? l ? '훈련' : '고용' : l ? '강화' : '찍기'; cost = full ? '최대' : fmt(costOf(n)); off = full; lvl = n.max > 1 ? n.max >= 1e5 ? `Lv.${l}` : `${l} / ${n.max}` : '';
      if (n.kind === 'weapon') { const w = WEAPONS[n.w]; lvl = TAGS[w.tag]; if (gem(n.w)) { name = STARS[n.w].name; note = STARS[n.w].note; lvl = `★${X.star[n.w]} ${lvl}`; } const one = hitDmg(n.w) * (w.hits || 1); stat = l ? `한 방 ${fmt(one)} · 초당 ${fmt(one * (1 + SKILL[X.star[n.w]]) / ((w.hold || w.cd) * X.speed * X.cd[n.w]))}` : gain(n.w); if (l) { off = S.cur === n.w; act = off ? '드는 중' : '들기'; cost = ''; can = !off; } }
      else if (n.kind === 'star') { lvl = `★${l} / ${n.max}`; const k = l ? 0 : starGain(n); stat = full ? n.show(l) : l ? `${n.show(l)} → ${n.show(l + 1).slice(3)}` : k >= 1.05 ? '지금보다 ×' + times(k) : `모든 무기 ×${STAR_ALL}, 온기 +${STAR_HEAT * 100}%`; }
      else if (n.kind === 'pal') stat = l ? `초당 ${fmt(pal1(n.q), 1)} · 구출 ${fmt(S.n[n.q])}번` : `구출 ${fmt(S.n[n.q])}번`;
      else if (n.show) stat = full ? n.show(l) : l ? `${n.show(l)} → ${n.show(l + 1).replace(/^[^×\d+-]*/, '')}` : n.show(1);
    }
    txt(el.cname, name); txt(el.clv, lvl); txt(el.cstat, stat.replace(/\d{5,}/g, fmt)); txt(el.cnote, note); txt(el.cact, act); txt(el.ccost, cost); el.ccur.hidden = !cost || n.kind === 'melt' || cost === '최대'; cls(el.cbuy, 'can', can); el.cbuy.disabled = off; cls(el.card, 'dark', !open || !known);
    const sw = n.w !== undefined && gem(n.w); el.snd.hidden = !sw; if (sw) for (const k of [0, 1]) { const e = el['snd' + k], on = S.snd[n.w] === k; if (e._on !== on) { e._on = on; e.setAttribute('aria-pressed', on); } }
  }
  const tools = () => { const w = TreeView.whole; el.fit.replaceChildren(Art.icon(w ? 'u_near' : 'u_fit', 2)); el.fit.setAttribute('aria-label', w ? '가까이 보기' : '나무 전체 보기'); };
  let findAt = 0; const buyable = () => NODES.filter(n => TreeView.ready(n)).sort((a, b) => costOf(a) - costOf(b));
  function refresh() {
    if (S.opt.grow && X.stars) sprout(); el.grow.hidden = !X.stars; if (tree) card(); const c = buyable().length, k = WEAPONS.findIndex((_, i) => !own(i)); txt(el.findn, String(c)); cls(el.find, 'hot', c > 0); txt(el.doorn, String(c)); cls(el.door, 'hot', c > 0); cls(el.door, 'new', !tree && c > 0 && Object.keys(S.t).length < 4); slotEl.forEach((b, i) => cls(b, 'can', i === k && TreeView.ready(NODE['w' + i]))); txt(el.dps, palDps() > 0 ? `말랑이 초당 ${fmt(palDps(), 1)}` : ''); el.heat.hidden = !S.heatAll; txt(el.heatn, fmt(S.heat));
    const spent = Object.keys(S.t).length > 1, h = S.broke === 0 && !spent ? '톡톡 때려서 껍질을 깨 보세요' : !spent && S.g >= costOf(NODE.d0) ? tree ? '나무에서 반짝이는 열매를 찍어 보세요' : '특성 단추를 눌러 힘을 키워 보세요' : own(11) && !X.stars ? S.heat >= STAR_COST[0] ? `${tree ? '' : '특성 창 '}별자리에서 무기를 초월해 보세요` : S.heat + heatNow() >= STAR_COST[0] ? `${tree ? '' : '특성 창에서 '}나무를 녹이면 초월할 온기가 모여요` : '' : ''; txt(el.hint, h); cls(el.hint, 'on', !!h && !toastOn);
  }
  // 저절로 자라기: 조각으로 찍는 특성을 싼 것부터 조용히 찍는다. 무기와 온기는 건드리지 않는다
  function sprout() { let pal = false; const forged = []; for (let k = 0; k < 5; k++) { const n = buyable().find(q => !q.heat && q.kind !== 'weapon'); if (!n) break; const first = spend(n); if (n.kind === 'pal' && first) pal = true; if (n.kind === 'forge' && L(n.id) === 10) forged.push(n.w); } if (pal) syncPals(); for (const i of forged) { paintSlot(i); cardOf = ''; } }
  // 녹이기는 시작 단계에서 열 단계는 올라온 뒤에. 지름길 바로 앞에서 온기만 거듭 받아 가지 못하게 한다
  const meltAt = () => Math.max(MELT_AT, X.head + 10), heatNow = () => S.best >= meltAt() ? Math.floor(Eco.heat(S.best) * X.warm) : 0;
  function melt() { const h = heatNow(), keepN = {}; if (h <= 0) return; S.heat += h; S.heatAll += h; S.melts++; for (const n of NODES) if (L(n.id) && (['weapon', 'root', 'star', 'core'].includes(n.kind) || n.w !== undefined && gem(n.w))) keepN[n.id] = L(n.id); S.t = keepN; tune(); S.g = X.seed; S.stage = S.best = X.head; S.ball = 0; S.auto = true; combo = 0; gauge = 0; if (fever > 0) { fever = 0; Sfx.fever(false); } calmDown(); Sfx.play('melt', { jit: 0 }); flashUp('#ff9c40', .9); jolt(9); syncPals(); ball = null; spawn(); WEAPONS.forEach((_, i) => paintSlot(i)); TreeView.clear(); const sky = NODES.filter(n => n.kind === 'star' && own(11) && L(n.id) < n.max).sort((a, b) => costOf(a) - costOf(b))[0]; TreeView.select(sky ? sky.id : 'hot', 1); refresh(); save(); cloud(true); toast(`온기 ${h}개를 얻었어요. ${sky ? '별자리에' : '뿌리에'} 써 보세요`, 'i_heat'); }
  const calmDown = () => { shards.length = swings.length = todo.length = acts.length = 0; carry = homer = halt = 0; tally.fill(0); };

  // ───────── 조작 ─────────
  const pos = e => { const r = view.getBoundingClientRect(); aim.x = (e.clientX - r.left) / r.width * W; aim.y = (e.clientY - r.top) / r.height * H; };
  const ids = new Set();
  stage.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; e.preventDefault(); Sfx.init(); pos(e); ids.add(e.pointerId); aim.hover = e.pointerType === 'mouse'; aim.down = true; heldFor = 0; try { stage.setPointerCapture(e.pointerId); } catch (x) { } attack(true); });
  stage.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') aim.hover = true; if (aim.hover || ids.has(e.pointerId)) pos(e); });
  const up = e => { ids.delete(e.pointerId); if (!ids.size) aim.down = false; }; for (const n of ['pointerup', 'pointercancel']) stage.addEventListener(n, up); addEventListener('blur', () => { ids.clear(); aim.down = false; }); stage.addEventListener('pointerleave', e => { if (!ids.has(e.pointerId)) aim.hover = false; }); stage.addEventListener('contextmenu', e => e.preventDefault());
  for (const n of ['pointerdown', 'pointerup', 'touchend']) addEventListener(n, () => Sfx.init(), true); // 터치는 손을 뗄 때라야 소리를 허락하는 브라우저가 있다
  addEventListener('keydown', e => { if (e.target.closest && e.target.closest('input,textarea,dialog') || e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === 'Escape' && tree) { showTree(false); return; } const i = '1234567890-='.indexOf(e.key); if (i >= 0 && e.key.length === 1) { Sfx.init(); if (own(i)) equip(i); } else if (e.code === 'Space' && !(e.target.closest && e.target.closest('button'))) { e.preventDefault(); Sfx.init(); if (!e.repeat && ball && !cov) { if (!aim.hover) { const s = spot || { x: rand(-20, 20), y: rand(-22, 14) }; aim.x = bx() + s.x; aim.y = by() + s.y; } aim.down = true; ids.add('k'); attack(true); } } });
  addEventListener('keyup', e => { if (e.code === 'Space') up({ pointerId: 'k' }); });
  // 마우스로 누른 단추에 초점이 남아 있으면 스페이스가 때리기 대신 그 단추를 또 누르므로 초점을 푼다
  let byMouse = false; addEventListener('click', e => { byMouse = e.detail > 0; }, true); addEventListener('click', () => { const f = document.activeElement; if (byMouse && f && f.tagName === 'BUTTON' && !f.closest('dialog')) f.blur(); });
  // 찍기 단추: 누르면 한 번, 꾹 누르고 있으면 계속
  let holdB = 0; const press = () => { const n = NODE[TreeView.sel]; if (n.kind !== 'melt') return buy(n.id); if (T < melting) { melting = 0; melt(); } else { melting = T + 4; Sfx.play('tab'); card(); } }, release = () => { clearTimeout(holdB); holdB = 0; };
  el.cbuy.addEventListener('pointerdown', e => { if (e.button) return; Sfx.init(); press(); const n = NODE[TreeView.sel]; if (['weapon', 'melt', 'star'].includes(n.kind)) return; const go = () => { holdB = setTimeout(() => { if (buy(n.id, true)) go(); }, 85); }; release(); holdB = setTimeout(go, 330); });
  for (const n of ['pointerup', 'pointercancel', 'pointerleave']) el.cbuy.addEventListener(n, release); addEventListener('blur', release); el.cbuy.addEventListener('click', e => { if (e.detail === 0) press(); }); el.cbuy.addEventListener('contextmenu', e => e.preventDefault());
  el.find.onclick = () => { const a = buyable(); if (!a.length) { Sfx.play('deny'); toast('조각을 더 모으면 찍을 수 있어요'); return; } const i = a.findIndex(n => n.id === TreeView.sel); TreeView.select(a[i < 0 ? 0 : (i + 1) % a.length].id, 2); };
  el.fit.onclick = () => { TreeView.toggle(); Sfx.play('tab'); tools(); }; el.door.onclick = () => showTree(!tree);
  el.growic = $('growic'); el.growic.append(Art.icon('u_grow', 2)); const growUI = () => el.grow.setAttribute('aria-pressed', !!S.opt.grow); el.grow.onclick = () => { S.opt.grow = S.opt.grow ? 0 : 1; growUI(); Sfx.play('tab'); toast(S.opt.grow ? '이제 특성이 저절로 찍혀요' : '저절로 자라기를 멈췄어요', 'u_grow'); refresh(); save(); };
  // 소리 고르기: 누르면 그 소리로 한 번 들려준다
  function preview(i) { const id = WEAPONS[i].id, p = (n, at, o) => Sfx.play(nm(i, n), { at, jit: 0, ...o }), many = (n, k, gap, up) => { for (let j = 0; j < k; j++) p(n, j * gap, { v: tone(i) ? up * j : undefined, rate: 1 + (tone(i) ? 0 : j * .01) }); }; ({ finger: () => many(id, 5, .11, 1), paw: () => many(id, 2, .09, 1), saw: () => { p('rev', 0, { g: .7 }); many(id, 8, .07, 1); }, bbgun: () => many(id, 8, .06, 1), katana: () => { p(id, 0); p('cut', .15); }, dynamite: () => { p('fuse', 0, { g: .7 }); p(id, .4); }, anvil: () => { p('fall', 0, { g: .8 }); p(id, .17); }, thunder: () => { p('zap', 0, { g: .8 }); p(id, .14); }, meteor: () => { p('roar', 0); p(id, .55); } }[id] || (() => p(id, 0)))(); }
  for (const k of [0, 1]) el['snd' + k].onclick = () => { const n = NODE[TreeView.sel]; if (n.w === undefined || !gem(n.w)) return; Sfx.init(); S.snd[n.w] = k; preview(n.w); card(); save(); };
  const hopStage = d => { const t = clamp(S.stage + d, 1, S.best); if (t === S.stage) return; S.stage = t; S.auto = t === S.best; S.ball = 0; swings.length = acts.length = halt = 0; Sfx.play('whoosh', { g: .8 }); spawn(); }; el.prev.onclick = () => hopStage(-1); el.nextst.onclick = () => hopStage(1);

  // ───────── 설정 ─────────
  const dlg = $('opt'); $('gear').onclick = () => { Sfx.init(); Sfx.play('tab'); $('stats').textContent = `부순 왁뿌볼 ${fmt(S.broke)}개 · 때린 횟수 ${fmt(S.hits)}번 · 최고 콤보 ${fmt(S.maxCombo)} · 최고 ${S.best}단계${X.stars ? ` · 별 ${X.stars}개` : ''}`; $('allsnd').hidden = !X.stars; allUI(); trialUI(); say(''); dlg.showModal(); }; $('optx').onclick = () => dlg.close(); dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); }); dlg.addEventListener('close', () => { if (byMouse) $('gear').blur(); });
  const applyOpt = () => { Sfx.vol.sfx = S.opt.sfx; Sfx.vol.bgm = S.opt.bgm; Sfx.setVol(); $('vsfx').value = S.opt.sfx * 100; $('vbgm').value = S.opt.bgm * 100; $('vshake').value = S.opt.shake * 100; $('vvib').checked = !!S.opt.vib; growUI(); };
  $('vsfx').oninput = e => { S.opt.sfx = e.target.value / 100; Sfx.vol.sfx = S.opt.sfx; Sfx.setVol(); }; $('vsfx').onchange = () => { Sfx.play('bat'); Sfx.play('wax1'); save(); }; $('vbgm').oninput = e => { S.opt.bgm = e.target.value / 100; Sfx.vol.bgm = S.opt.bgm; Sfx.setVol(); }; $('vshake').oninput = e => { S.opt.shake = e.target.value / 100; jolt(6); }; $('vvib').onchange = e => { S.opt.vib = e.target.checked ? 1 : 0; buzz(30); };
  const allUI = () => { for (const k of [0, 1]) $('all' + k).setAttribute('aria-pressed', WEAPONS.every((_, i) => !gem(i) || S.snd[i] === k)); };
  for (const k of [0, 1]) $('all' + k).onclick = () => { WEAPONS.forEach((_, i) => { if (gem(i)) S.snd[i] = k; }); if (gem(S.cur)) preview(S.cur); card(); save(); allUI(); say(k ? '초월한 무기 소리를 모두 초월판으로 바꿨어요.' : '초월한 무기 소리를 모두 기본판으로 바꿨어요.'); };
  const say = t => { $('optmsg').textContent = t; };
  $('copy').onclick = async () => { save(); const c = btoa(JSON.stringify(S)); $('code').value = c; try { await navigator.clipboard.writeText(c); say('세이브 코드를 복사했어요.'); } catch (e) { $('code').select(); say('칸에 있는 코드를 직접 복사해 주세요.'); } };
  $('paste').onclick = () => { const k = S.keep; try { if (!adopt(JSON.parse(atob($('code').value.trim())))) throw 0; if (k && !S.keep) S.keep = k; restart(); trialUI(); say('불러왔어요.'); } catch (e) { say('코드를 읽지 못했어요. 처음부터 끝까지 복사됐는지 확인해 주세요.'); } };
  let wipe = 0; $('reset').onclick = () => { const k = S.keep; if (T > wipe) { wipe = T + 5; say(`정말 처음부터 할까요? 한 번 더 누르면 ${k ? '테스트하던 기록이' : '모두'} 지워져요.`); return; } const o = S.opt; S = fresh(); S.opt = o; if (k) S.keep = k; restart(); save(); cloud(true); say('새 가게를 열었어요.'); };
  // 초월 시험: 초월만 남기고 모두 연 가게를 잠깐 빌려 쓴다. 원래 기록은 저장 안(S.keep)에 넣어 두어서, 다시 켜거나 세이브 코드를 옮겨도 함께 다닌다
  const TRIAL_HEAT = 1e4; let back = 0; // 열두 무기를 모두 별 다섯까지 올리고도 조금 남는 온기
  const trialUI = () => { const k = S.keep; $('trial').textContent = k ? '테스트 끝내고 원래 기록으로' : '초월 직전까지 모두 열기'; $('trialt').textContent = k ? `초월 테스트 중이에요. 원래 기록(최고 ${k.best}단계)은 보관하고 있어요.` : '온기도 1만 개로 채워요. 지금 기록은 보관해 뒀다가 언제든 되돌릴 수 있어요.'; };
  $('trial').onclick = () => {
    if (S.keep) { // 소리 크기 같은 설정은 지금 것을 그대로 쓴다
      if (T > back) { back = T + 5; say('테스트하던 기록은 사라져요. 한 번 더 누르면 끝내요.'); return; }
      const o = S.opt; back = 0; adopt(S.keep); S.opt = { ...o, grow: S.opt.grow, tip: S.opt.tip }; restart(); cloud(true); trialUI(); say('원래 기록으로 돌아왔어요.'); return;
    }
    const keep = JSON.parse(JSON.stringify(S)), h = Math.max(0, TRIAL_HEAT - S.heat); S.keep = keep; S.heat += h; S.heatAll += h; S.n = S.n.map(n => Math.max(n, 1));
    for (const n of NODES) if (!['melt', 'star', 'core'].includes(n.kind)) S.t[n.id] = Math.max(L(n.id), n.max < 1e6 ? n.max : 1);
    tune(); S.cur = bestW(); const d = dpsOf(S.cur, X, L) * .7; while (Eco.hp(S.best + 1) / d < 12) S.best++; S.stage = S.best; S.ball = 0; S.auto = true; // 지금 힘으로 막 벽을 느끼는 단계
    dlg.close(); restart(); cloud(true); toast('초월만 남기고 모두 열었어요', 'i_core'); showTree(true, (NODES.filter(n => n.kind === 'star' && L(n.id) < n.max).sort((a, b) => costOf(a) - costOf(b))[0] || NODE.core).id);
  };
  // 가게가 통째로 바뀌었을 때. 앞 가게의 알림은 버리고, 보던 열매가 아직 안 열렸으면 손에 든 무기로 돌아간다
  function restart() { toastQ.length = 0; combo = gauge = 0; fever = 0; Sfx.fever(false); shown = S.g; ball = null; bg = null; flyers.length = 0; calmDown(); tune(); bake(); spawn(); syncPals(); buildBar(); equipQuiet(); applyOpt(); TreeView.clear(); cardOf = ''; if (!TreeView.open(NODE[TreeView.sel])) TreeView.select('w' + S.cur, 1); refresh(); save(); told(); }
  // 초월한 무기의 소리를 미리 굽는다. 지금 든 무기가 맨 먼저, 나머지는 손을 쉬는 사이에
  const bake = () => { if (own(11)) Sfx.want('ascend', 1); WEAPONS.forEach((w, i) => { if (gem(i)) Sfx.want(w.id, i !== S.cur); }); };
  const told = () => { if (own(11) && !X.stars) later(() => skyOpen(1), 900); if (moved > 0) { const m = moved; moved = 0; later(() => toast(`강화가 나무로 바뀌어서 쓴 조각 ${fmt(m)}개를 돌려드렸어요`, 'i_shard'), 600); } if (shifted) { const m = shifted; shifted = 0; later(() => toast(`무기 힘이 새로 맞춰져서 ${m}단계부터 이어 가요`), 700); } };

  // ───────── 자리 비운 사이 ─────────
  function offline() {
    const sec = clamp((Date.now() - S.at) / 1000, 0, 8 * 3600), d = palDps(); if (sec < 120 || d <= 0) return; const t = Eco.hp(S.stage) / d + .6, got = sec / t * Eco.reward(S.stage) * X.bag * X.nap; if (got < 1) return; earn(got); shown = S.g;
    const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60); $('offt').textContent = `${h ? h + '시간 ' : ''}${m}분 동안 말랑이들이 왁뿌볼을 부숴서`; $('offn').textContent = `조각 ${fmt(got)}개`; $('off').showModal();
  }
  $('offx').onclick = () => { $('off').close(); Sfx.init(); Sfx.play('buy'); for (let i = 0; i < 12; i++) later(coin, i * 45); };

  // ───────── 계정에 함께 저장 (가능할 때만) ─────────
  let doc = null, lastCloud = 0; const rank = s => (s.heatAll || 0) * 1e6 + (s.broke || 0) * 10 + (s.best || 0);
  async function cloud(force) { if (!doc || (!force && Date.now() - lastCloud < 6e4)) return; lastCloud = Date.now(); save(); try { await doc.set({ data: JSON.stringify(S), at: S.at }); } catch (e) { } }
  async function link() { try { if (!window.claude || !claude.use) return; const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return; const id = await user.id(); if (!id) return; const d = db.doc('data/users/' + id + '/wakppu'), s = await d.get(); if (s.exists) { let o = null; try { o = JSON.parse(s.data().data); } catch (e) { } if (o && rank(o) > rank(S)) { const opt = S.opt; if (adopt(o)) { S.opt = { ...S.opt, ...opt }; restart(); offline(); toast('지난번 가게를 이어서 열었어요'); } } } doc = d; setInterval(cloud, 2e4); } catch (e) { } }

  // ───────── 개점 ─────────
  if (document.fonts) document.fonts.ready.then(() => resize());
  for (const [id, n, s] of [['gicon', 'i_shard', 2], ['hicon', 'i_heat', 2], ['gearic', 'i_gear', 2], ['findic', 'u_find', 2]]) $(id).append(Art.icon(n, s)); $('dooric').append(Art.icon('u_tree', 2));
  $('logo').prepend(Art.still(Art.word('왁뿌볼', '#fff', PAL.y, PAL.k), 2));
  load(); tune(); const h = window.claude && claude.hot; if (h && h.data && h.data.v && rank(h.data) >= rank(S)) adopt(h.data); if (h && h.snapshot) h.snapshot(() => { save(); return S; }); if (h && h.ready) h.ready(d => { if (d && d.v && rank(d) > rank(S) && adopt(d)) restart(); });
  shown = S.g; new ResizeObserver(() => resize()).observe(stage); resize(); applyOpt(); buildBar(); spawn(); resize(); TreeView.init($('tree'), api); tools(); syncPals(); refresh(); offline(); bake(); told(); equipQuiet(); if (beside.matches && S.opt.side) showTree(true); addEventListener('resize', layTree); requestAnimationFrame(frame); link();
  // 앱의 뒤로 가기: 열린 창이 있으면 그것부터 닫는다
  window.wakBack = () => { const d = document.querySelector('dialog[open]'); if (d) d.close(); else if (cov) showTree(false); else return 0; return 1; };
  function equipQuiet() { const b = slotEl[S.cur]; el.bar.scrollLeft = b.offsetLeft - el.bar.clientWidth / 2; }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); cloud(true); Sfx.sleep(true); } else { last = performance.now(); Sfx.sleep(false); offline(); S.at = Date.now(); } }); addEventListener('pagehide', save);
  if (location.hash === '#test') window.__game = { get S() { return S; }, set S(v) { adopt(v); restart(); }, get X() { return X; }, buy, TreeView, L, get ball() { return ball; }, aim, attack, equip, WEAPONS, cast, acts, tally, get halt() { return halt; }, ascend, melt, get snd() { return S.snd; }, showTree, get cov() { return cov; }, get st() { return { acts: acts.length, shards: shards.length, parts: parts.length, combo, gauge, fever, T, world, W, H, sc, lid }; }, fever: startFever, hop: n => { S.stage = S.best = n; S.ball = 0; spawn(); } };
}
