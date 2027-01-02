// 왁뿌상회 소리 공방. 모든 소리를 파형 한 샘플씩 계산해서 만든다 (녹음 파일 없음).
// 한 번의 타격 = [무기 소리] + [껍질 재질 소리] + [드러난 말랑이 소리] + [저역 쿵] 을 겹친 것.
const makeSynth = () => {
  const SR = 44100, TAU = Math.PI * 2, SALT = 20289411;
  let seed = SALT;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const R = (a, b) => a + rnd() * (b - a);
  const X = (a, b) => a * Math.pow(b / a, rnd());
  const mk = s => new Float32Array(Math.ceil(s * SR));

  // 음이 떨어지는 사인파. 쿵, 퍽, 뽁의 몸통
  function thump(o, t, f0, f1, glide, dec, amp, drive = 0) {
    let p = 0; const n0 = t * SR | 0, N = Math.min(o.length - n0, dec * 7 * SR | 0), dk = Math.tanh(drive) || 1;
    for (let i = 0; i < N; i++) {
      const tt = i / SR; p += TAU * (f1 + (f0 - f1) * Math.exp(-tt / glide)) / SR;
      let s = Math.sin(p); if (drive) s = Math.tanh(s * drive) / dk;
      o[n0 + i] += s * amp * Math.exp(-tt / dec) * Math.min(1, tt / .0007);
    }
  }
  // 물체 고유의 울림 (쇠, 나무, 유리): [주파수, 감쇠, 세기]
  function modal(o, t, list, amp) {
    const n0 = t * SR | 0;
    for (const [f, d, a] of list) {
      if (f > 19000) continue;
      const N = Math.min(o.length - n0, d * 7 * SR | 0), w = TAU * f / SR, c = 2 * Math.cos(w), k = Math.exp(-1 / (d * SR));
      let y1 = 0, y2 = -Math.sin(w), e = a * amp;
      for (let i = 0; i < N; i++) { const y = c * y1 - y2; y2 = y1; y1 = y; o[n0 + i] += y * e * Math.min(1, i / 14); e *= k; }
    }
  }
  // 필터가 움직이는 잡음. 바람, 폭발, 질척임
  function noise(o, t, dur, { a = .001, d = .05, type = 'bp', f0 = 1000, f1 = f0, glide = dur / 3, q = 1, amp = 1, am = 0, amHz = 40, hold = 0 }) {
    const n0 = t * SR | 0, N = Math.min(o.length - n0, dur * SR | 0); let lo = 0, bp = 0;
    for (let i = 0; i < N; i++) {
      const tt = i / SR, f = f1 + (f0 - f1) * Math.exp(-tt / glide), g = Math.min(1.4, 2 * Math.sin(Math.PI * Math.min(f, 10500) / SR / 1));
      const x = rnd() * 2 - 1, hi = x - lo - bp / q; bp += g * .5 * hi; lo += g * .5 * bp; const h2 = x - lo - bp / q; bp += g * .5 * h2; lo += g * .5 * bp;
      const s = type === 'bp' ? bp / Math.sqrt(q) : type === 'lp' ? lo : hi;
      let e = tt < a ? tt / a : tt < a + hold ? 1 : Math.exp(-(tt - a - hold) / d);
      if (am) e *= 1 - am * .5 * (1 + Math.sin(TAU * amHz * tt + 2 * Math.sin(tt * 90)));
      o[n0 + i] += s * e * amp * Math.min(1, (N - i) / 90);
    }
  }
  // 바삭 알갱이 하나: 아주 짧은 잡음으로 공명기를 툭 친다
  function grain(o, t, f, dec, amp, ex = .0009) {
    const n0 = t * SR | 0; if (n0 < 0) return;
    const N = Math.min(o.length - n0, (dec * 7 + ex) * SR | 0), r = Math.exp(-1 / (dec * SR)), c = 2 * r * Math.cos(TAU * Math.min(f, 17000) / SR), ne = ex * SR, gain = amp * Math.sqrt(1 - r) * 2.3;
    let y1 = 0, y2 = 0, px = 0;
    for (let i = 0; i < N; i++) { const x = i < ne ? rnd() * 2 - 1 : 0, y = c * y1 - r * r * y2 + (x - px); px = x; y2 = y1; y1 = y; o[n0 + i] += y * gain; }
  }
  // 알갱이 수십 개가 우르르: 파사삭. pow가 클수록 앞쪽에 몰린다
  function crunch(o, t, { n, dur, lo, hi, d0 = .0015, d1 = .006, amp = 1, pow = 2, fall = 1.6 }) {
    for (let i = 0; i < n; i++) {
      const u = Math.pow(rnd(), pow); grain(o, t + u * dur, X(lo, hi), X(d0, d1), amp * X(.25, 1) * Math.exp(-u * fall));
    }
  }
  function click(o, t, amp, f = 5000) { grain(o, t, f, .0006, amp * 1.3, .0005); grain(o, t, f * .45, .0012, amp, .0007); }
  // 말랑한 몸통의 질척, 찌걱
  function squelch(o, t, dur, f0, f1, amp) {
    noise(o, t, dur, { a: .006, d: dur * .32, f0, f1, glide: dur * .35, q: 4.5, amp: amp * .9, am: .75, amHz: R(34, 62) });
    const k = 3 + (rnd() * 4 | 0);
    for (let i = 0; i < k; i++) bubble(o, t + rnd() * dur * .6, X(260, 760), X(.008, .022), amp * R(.2, .5));
  }
  function bubble(o, t, f, d, amp, up = 1.9) {
    const n0 = t * SR | 0, N = Math.min(o.length - n0, d * 6 * SR | 0); let p = 0;
    for (let i = 0; i < N; i++) { const u = i / (d * 6 * SR); p += TAU * f * (1 + (up - 1) * u) / SR; o[n0 + i] += Math.sin(p) * amp * Math.exp(-i / (d * SR)) * Math.min(1, i / 40); }
  }
  // 목소리처럼 들리는 삑. 배음 많은 펄스를 포먼트 두 개로 거른다
  function voice(o, t, dur, pitch, fm, amp, { vib = 0, breath = .05, a = .008, duty = .3 } = {}) {
    const n0 = t * SR | 0, N = Math.min(o.length - n0, dur * SR | 0); let p = 0; const st = fm.map(() => [0, 0]);
    for (let i = 0; i < N; i++) {
      const u = i / N, f = pitch(u) * (1 + vib * Math.sin(TAU * 7 * i / SR)); p += f / SR; p -= p | 0;
      const src = (p < duty ? 1 : -duty / (1 - duty)) + breath * (rnd() * 2 - 1); let s = src * .12;
      fm.forEach(([f0, f1, q, g], k) => { const S = st[k], w = 2 * Math.sin(Math.PI * (f0 + (f1 - f0) * u) / SR), h = src - S[0] - S[1] / q; S[1] += w * h; S[0] += w * S[1]; s += S[1] * g / q * 2; });
      o[n0 + i] += s * amp * Math.min(1, i / (a * SR)) * Math.min(1, (N - i) / (dur * .35 * SR));
    }
  }
  // 마무리: 살짝 포화시키고 정해진 크기로 맞춘다
  function fin(o, peak = .9, drive = 1.2) {
    let m = 0; for (const v of o) m = Math.max(m, Math.abs(v)); if (!m) return o;
    const k = drive / m, t = Math.tanh(drive), fade = Math.min(o.length, 400);
    for (let i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] * k) / t * peak * Math.min(1, (o.length - i) / fade);
    return o;
  }

  // ───────── 재질: lv 0 금 가는 소리, 1 깨지는 소리, 2 와장창 ─────────
  const MAT = {
    wax: lv => {
      const o = mk([.13, .24, .95][lv]);
      click(o, 0, [.7, 1, 1.2][lv], 4200); thump(o, 0, [330, 250, 190][lv], [180, 130, 70][lv], .02, [.014, .026, .07][lv], [.3, .45, .95][lv]); modal(o, 0, [[R(980, 1180), [.007, .01, .016][lv], .5], [R(1900, 2300), .005, .4]], .7);
      crunch(o, 0, { n: [16, 46, 130][lv], dur: [.06, .13, .3][lv], lo: 1500, hi: 6800, d0: .0009, d1: .0042, amp: [1, 1.1, 1.3][lv], pow: 2.2 });
      if (lv) crunch(o, .01, { n: 16 * lv, dur: .09 * lv, lo: 700, hi: 1700, d0: .003, d1: .009, amp: .7, pow: 1.7 });
      if (lv > 1) { crunch(o, .16, { n: 46, dur: .7, lo: 2200, hi: 7600, d0: .001, d1: .004, amp: .55, pow: 1.4, fall: 2.4 }); noise(o, 0, .2, { d: .035, f0: 3600, f1: 1400, q: .8, amp: .5 }); }
      return fin(o, [.55, .74, .95][lv], 1.5);
    },
    choco: lv => {
      const o = mk([.13, .26, .9][lv]);
      click(o, 0, 1, 2600); thump(o, 0, [300, 230, 170][lv], [150, 110, 60][lv], .018, [.02, .036, .08][lv], [.55, .7, 1][lv], 1.5);
      modal(o, 0, [[R(820, 940), .014, .8], [R(1400, 1650), .01, .7], [R(2300, 2700), .006, .6]], 1);
      crunch(o, .002, { n: [10, 26, 80][lv], dur: [.05, .12, .3][lv], lo: 750, hi: 3200, d0: .002, d1: .008, amp: 1, pow: 2 });
      if (lv > 1) { for (let i = 0; i < 9; i++) { const t = .05 + Math.pow(rnd(), 1.4) * .55; click(o, t, .5, 2200); thump(o, t, R(260, 420), 160, .01, .014, .3); } }
      return fin(o, [.6, .78, .95][lv], 1.5);
    },
    sugar: lv => {
      const o = mk([.24, .5, 1.5][lv]), n = [3, 9, 34][lv];
      click(o, 0, .9, 8200); thump(o, 0, 420, 190, .012, .012, [.25, .4, .9][lv]);
      for (let i = 0; i < n; i++) { const t = Math.pow(rnd(), 2) * [.03, .14, .75][lv], f = X(2600, 8200), a = X(.2, .8) * Math.exp(-t * 2.2); modal(o, t, [[f, X(.014, .075), a], [f * R(1.48, 1.72), X(.01, .04), a * .6], [f * R(2.2, 2.6), .012, a * .35]], .5); }
      crunch(o, 0, { n: [10, 30, 90][lv], dur: [.04, .1, .3][lv], lo: 3200, hi: 11000, d0: .0008, d1: .004, amp: .8, pow: 2.3 });
      return fin(o, [.5, .68, .92][lv], 1.25);
    },
    ice: lv => {
      const o = mk([.2, .36, 1.3][lv]);
      for (let i = 0; i < [1, 2, 6][lv]; i++) { const t = i * R(.012, .05); thump(o, t, R(4200, 6400), R(500, 950), R(.003, .007), R(.012, .03), .8 * Math.exp(-i * .3)); }
      click(o, 0, 1, 6000); thump(o, 0, 260, [150, 110, 60][lv], .02, [.012, .024, .08][lv], [.4, .7, 1.3][lv]);
      modal(o, 0, [[R(1750, 2050), .03, .4], [R(3100, 3500), .022, .35], [R(4700, 5300), .016, .25]], .6);
      crunch(o, .003, { n: [12, 36, 120][lv], dur: [.05, .13, .36][lv], lo: 2000, hi: 9000, d0: .001, d1: .006, amp: 1, pow: 2 });
      if (lv > 1) for (let i = 0; i < 16; i++) modal(o, .1 + Math.pow(rnd(), 1.3) * .8, [[X(2400, 6200), X(.01, .03), R(.1, .35)]], .7);
      return fin(o, [.55, .72, .94][lv], 1.3);
    },
    ceramic: lv => {
      const o = mk([.26, .5, 1.5][lv]), n = [2, 6, 24][lv];
      click(o, 0, 1, 5200); thump(o, 0, 330, [190, 140, 70][lv], .015, [.014, .024, .07][lv], [.5, .7, 1.2][lv]);
      for (let i = 0; i < n; i++) { const t = Math.pow(rnd(), 1.8) * [.02, .15, .8][lv], f = X(1350, 3900), a = X(.25, .9) * Math.exp(-t * 2); modal(o, t, [[f, X(.02, .07), a], [f * R(1.58, 1.7), X(.014, .05), a * .7], [f * R(2.4, 2.75), .02, a * .5], [f * 3.9, .008, a * .3]], .55); grain(o, t, f * 2, .003, a); }
      crunch(o, 0, { n: [8, 24, 80][lv], dur: [.04, .11, .3][lv], lo: 1800, hi: 8000, d0: .001, d1: .005, amp: .9, pow: 2.2 });
      return fin(o, [.55, .72, .94][lv], 1.35);
    },
    rock: lv => {
      const o = mk([.2, .4, 1.4][lv]);
      click(o, 0, 1, 2200); thump(o, 0, [230, 180, 140][lv], [90, 70, 42][lv], .02, [.03, .055, .16][lv], [.75, .9, 1.2][lv], 2);
      crunch(o, 0, { n: [14, 40, 130][lv], dur: [.08, .2, .55][lv], lo: 300, hi: 2600, d0: .002, d1: .011, amp: 1.1, pow: 1.8 });
      crunch(o, .01, { n: [6, 20, 60][lv], dur: [.1, .25, .9][lv], lo: 2400, hi: 6000, d0: .001, d1: .003, amp: .45, pow: 1.3 });
      noise(o, 0, [.15, .3, 1][lv], { d: [.03, .07, .24][lv], type: 'lp', f0: 900, f1: 160, q: .8, amp: .7 });
      return fin(o, [.62, .8, .96][lv], 1.8);
    }
  };
  // 조각이 탁자에 떨어지는 소리
  const TICK = {
    wax: o => { grain(o, 0, X(2400, 4600), .0035, 1); grain(o, .002, X(1200, 1900), .004, .6); },
    choco: o => { grain(o, 0, X(1100, 2000), .006, 1); thump(o, 0, 420, 260, .01, .008, .3); },
    sugar: o => { const f = X(3600, 7200); modal(o, 0, [[f, .04, .6], [f * 1.61, .02, .3]], 1); },
    ice: o => { thump(o, 0, X(3600, 5200), 1500, .004, .012, .7); grain(o, 0, 5200, .002, .5); },
    ceramic: o => { const f = X(2100, 3800); modal(o, 0, [[f, .035, .6], [f * 1.64, .025, .4], [f * 2.6, .012, .3]], 1); },
    rock: o => { grain(o, 0, X(500, 1300), .008, 1); thump(o, 0, 300, 150, .01, .012, .5); }
  };

  // ───────── 무기 ─────────
  const WPN = {
    finger: v => { const o = mk(.11); click(o, 0, .9, 3200); thump(o, 0, 480 + v * 40, 260, .012, .017, .9); modal(o, 0, [[1350 + v * 90, .006, .6], [2900, .004, .5]], .9); noise(o, 0, .05, { d: .009, f0: 1700, q: 1.2, amp: .6 }); return fin(o, .55); },
    pyong: v => {
      const o = mk(.34), b = [1, 1.09, .94, 1.16][v % 4];
      click(o, 0, .8, 2400); thump(o, 0, 240, 110, .02, .03, .9);
      voice(o, .004, .15, u => b * (620 + 980 * Math.sin(Math.min(1, u * 1.35) * Math.PI * .62)), [[1300, 2500, 5, .9], [2900, 3800, 6, .55]], 1, { breath: .16, a: .004, duty: .22 });
      voice(o, .17, .1, u => b * (1180 - 420 * u), [[2100, 1500, 5, .7], [3600, 3000, 6, .35]], .42, { breath: .3, a: .008, duty: .22 });
      noise(o, .002, .12, { d: .035, type: 'hp', f0: 3000, q: 1, amp: .18 });
      return fin(o, .74, 1.4);
    },
    paw: v => {
      const o = mk(.3); thump(o, 0, 210 + v * 14, 82, .02, .045, 1.3, 1.4); noise(o, 0, .07, { d: .014, type: 'lp', f0: 1500, f1: 400, q: .7, amp: .9 }); click(o, 0, .35, 1800);
      noise(o, 0, .05, { d: .007, f0: 2200, f1: 1100, q: .8, amp: 1.1 }); for (let i = 0; i < 4; i++) grain(o, .003 + i * .004, X(2600, 5200), .002, .7);
      return fin(o, .72, 1.3);
    },
    meow: v => { const o = mk(.3), b = [1, 1.13, .9][v % 3]; voice(o, 0, .26, u => b * (560 + 420 * Math.sin(Math.PI * Math.pow(u, .7))), [[500, 1250, 4, 1], [2300, 1700, 6, .6], [3300, 3300, 7, .25]], 1, { breath: .05, a: .02, duty: .34, vib: .01 }); return fin(o, .5, 1.1); },
    bat: v => {
      const o = mk(.34), b = R(.96, 1.05); click(o, 0, 3.4, 4800);
      modal(o, 0, [[545 * b, .05, .9], [1210 * b, .034, 1], [1960 * b, .022, .9], [2870 * b, .015, .7], [3950 * b, .01, .5]], 1);
      thump(o, 0, 190, 74, .018, .06, 1.5, 1.6); noise(o, 0, .1, { d: .012, f0: 3200, f1: 1600, q: .8, amp: 1.1 });
      return fin(o, .92, 2);
    },
    katana: v => {
      const o = mk(.75), b = R(.95, 1.06);
      noise(o, 0, .2, { a: .018, d: .035, f0: 1800, f1: 9000, glide: .04, q: 1.6, amp: 1.3 });
      modal(o, .012, [[2870 * b, .1, .25], [2877 * b, .22, .28], [4630 * b, .16, .3], [4642 * b, .24, .2], [6910 * b, .12, .24], [9120 * b, .07, .16]], .7);
      return fin(o, .6, 1.1);
    },
    cut: v => { const o = mk(.4); click(o, 0, 1.4, 7400); noise(o, 0, .12, { d: .02, f0: 7500, f1: 2400, q: .9, amp: 1.2 }); thump(o, 0, 260, 70, .016, .05, .8, 1.4); crunch(o, 0, { n: 34, dur: .1, lo: 2600, hi: 9500, amp: 1 }); return fin(o, .88, 1.8); },
    pan: v => {
      const o = mk(1.7), b = [1, 1.06, .945, 1.12][v % 4], M = [];
      for (const [f, d, a] of [[318, .62, .9], [747, .5, .75], [1216, .42, .8], [1894, .3, .6], [2652, .2, .5], [3710, .12, .4], [5120, .06, .3]]) M.push([f * b, d, a], [f * b * 1.0055 + 1.7, d * .9, a * .7]);
      modal(o, 0, M, .55); click(o, 0, 1.4, 4200); thump(o, 0, 210, 68, .02, .075, 1.6, 1.6); noise(o, 0, .08, { d: .01, f0: 4200, f1: 2000, q: .7, amp: 1 });
      return fin(o, .9, 1.9);
    },
    fuse: () => { const o = mk(.5); noise(o, 0, .45, { a: .02, hold: .25, d: .07, type: 'hp', f0: 4200, q: 1, amp: .35, am: .8, amHz: 53 }); crunch(o, 0, { n: 50, dur: .42, lo: 3500, hi: 9000, d0: .0006, d1: .002, pow: 1, fall: 0, amp: .8 }); return fin(o, .34, 1); },
    dynamite: v => {
      const o = mk(1.7); thump(o, 0, 150, 32, .07, .24, 1.3, 2.4); click(o, 0, 3, 2400); noise(o, 0, .5, { d: .07, f0: 5200, f1: 900, glide: .08, q: .7, amp: 2 });
      noise(o, 0, 1.5, { a: .002, d: .17, type: 'lp', f0: 7000, f1: 190, glide: .09, q: .75, amp: 1.9 }); noise(o, .03, 1.5, { a: .05, d: .38, type: 'lp', f0: 700, f1: 110, glide: .3, q: .8, amp: 1.1, am: .5, amHz: 19 });
      crunch(o, .06, { n: 60, dur: 1, lo: 500, hi: 3800, d0: .002, d1: .008, amp: .5, pow: 1.5 });
      return fin(o, .99, 3.2);
    },
    saw: v => { // 톱날이 파고드는 한 박자
      const o = mk(.13), f = 104 + v * 7; let p = 0;
      for (let i = 0; i < o.length; i++) { const u = i / o.length; p += f * (1 + .25 * Math.sin(u * 3)) / SR; p -= p | 0; o[i] = Math.tanh(((p * 2 - 1) + .6 * (((p * 3.01) % 1) * 2 - 1)) * 2.2) * .5 * Math.min(1, i / 60) * Math.exp(-u * 2.6); }
      noise(o, 0, .12, { d: .04, f0: 3600, f1: 2200, q: 1.2, amp: .8, am: .9, amHz: 210 }); crunch(o, 0, { n: 14, dur: .07, lo: 1800, hi: 6000, d1: .004, amp: .8, pow: 1.2 }); thump(o, 0, 150, 80, .02, .02, .7);
      return fin(o, .6, 1.6);
    },
    rev: () => { const o = mk(.5); let p = 0; for (let i = 0; i < o.length; i++) { const u = i / o.length, f = 46 + 90 * Math.sin(Math.min(1, u * 2.2) * 1.57); p += f / SR; p -= p | 0; o[i] = Math.tanh(((p * 2 - 1) + .7 * ((p * 2 % 1) * 2 - 1) + .4 * (rnd() * 2 - 1)) * 1.8) * Math.min(1, u * 14) * Math.min(1, (1 - u) * 4); } return fin(o, .34, 1); },
    fall: () => { const o = mk(.3); let p = 0; for (let i = 0; i < o.length; i++) { const u = i / o.length; p += TAU * (1900 - 1250 * u) / SR; o[i] = Math.sin(p + .5 * Math.sin(p * 2)) * Math.min(1, u * 20) * Math.min(1, (1 - u) * 12); } return fin(o, .2, 1); },
    anvil: v => {
      const o = mk(1.5), b = R(.97, 1.03); thump(o, 0, 120, 38, .035, .16, 1.4, 2.2); click(o, 0, 4, 3400);
      modal(o, 0, [[428 * b, .36, .6], [431 * b, .3, .4], [1093 * b, .26, .7], [1099 * b, .22, .4], [1738 * b, .2, .6], [2604 * b, .13, .5], [3880 * b, .08, .5], [5300 * b, .04, .4]], 1);
      noise(o, 0, .3, { d: .035, type: 'lp', f0: 5200, f1: 300, glide: .03, q: .7, amp: 1.5 }); crunch(o, .01, { n: 26, dur: .2, lo: 500, hi: 2600, d0: .002, d1: .007, amp: .7 });
      return fin(o, .98, 2.6);
    },
    bbgun: v => { const o = mk(.09); click(o, 0, 1.2, 5600); modal(o, 0, [[R(1700, 2100), .007, .8], [R(2900, 3500), .005, .5]], 1); thump(o, 0, 300, 120, .008, .014, .5, 1.3); noise(o, 0, .05, { d: .008, f0: 3000, f1: 1200, q: .9, amp: .7 }); return fin(o, .6, 1.6); },
    zap: () => { const o = mk(.4); noise(o, 0, .34, { a: .12, d: .07, f0: 900, f1: 7600, glide: .14, q: 2, amp: .8, am: 1, amHz: 88 }); for (let i = 0; i < 30; i++) grain(o, rnd() * .28, X(2500, 9000), .0016, rnd() * 1.2); return fin(o, .4, 1.5); },
    thunder: v => {
      const o = mk(1.8); click(o, 0, 2.2, 6200); thump(o, 0, 170, 34, .05, .24, 1.8, 2.4);
      noise(o, 0, .22, { d: .035, type: 'hp', f0: 2400, q: .8, amp: 1.1 });
      for (let i = 0; i < 34; i++) { const t = Math.pow(rnd(), 1.5) * .34; grain(o, t, X(1400, 9500), X(.001, .004), 2 * Math.exp(-t * 6)); }
      let p = 0; for (let i = 0; i < .3 * SR; i++) { const u = i / (.3 * SR); p += (92 + 40 * Math.sin(u * 50)) / SR; p -= p | 0; o[i] += (p < .12 ? 1 : -.1) * .8 * Math.exp(-u * 4) * (rnd() > .25 ? 1 : 0); }
      modal(o, 0, [[612, .24, .5], [1484, .18, .45], [2390, .1, .35]], .6);
      noise(o, .08, 1.7, { a: .05, d: .36, type: 'lp', f0: 520, f1: 90, glide: .4, q: .9, amp: 1.5, am: .6, amHz: 11 });
      return fin(o, .99, 2.8);
    },
    roar: () => { const o = mk(.75); noise(o, 0, .74, { a: .55, d: .1, f0: 260, f1: 1500, glide: .5, q: 1.1, amp: 1, am: .35, amHz: 27 }); let p = 0; for (let i = 0; i < .7 * SR; i++) { const u = i / (.7 * SR); p += TAU * (900 - 640 * u) / SR; o[i] += Math.sin(p) * .16 * u; } return fin(o, .5, 1.4); },
    meteor: v => {
      const o = mk(2.6); thump(o, 0, 130, 26, .12, .42, 1.5, 2.8); noise(o, 0, .8, { d: .12, f0: 6000, f1: 700, glide: .12, q: .7, amp: 2.2 }); thump(o, 0, 320, 60, .03, .09, 1.2, 2); click(o, 0, 2.4, 2000);
      noise(o, 0, 2.5, { a: .002, d: .3, type: 'lp', f0: 8500, f1: 150, glide: .13, q: .7, amp: 2 }); noise(o, .05, 2.5, { a: .1, d: .6, type: 'lp', f0: 420, f1: 70, glide: .6, q: .9, amp: 1.6, am: .55, amHz: 14 });
      crunch(o, .1, { n: 120, dur: 1.9, lo: 260, hi: 3000, d0: .002, d1: .012, amp: .7, pow: 1.5 });
      return fin(o, 1, 3.4);
    }
  };

  // ───────── 초월판 무기 소리 ─────────
  // 기본판보다 낮은 쿵을 깊게 깔고, 배경음과 같은 다장조 오음계 종소리를 얹는다. 이름 끝 X는 타격음, S는 전용 기술
  const PENTA = [1046.5, 1174.7, 1318.5, 1568, 1760, 2093, 2349.3, 2637];
  const bell = (o, t, f, d, a) => modal(o, t, [[f, d, a], [f * 2.004, d * .7, a * .5], [f * 3.01, d * .4, a * .28], [f * 4.17, d * .22, a * .18], [f * 5.43, d * .12, a * .12]], 1);
  // 음이 미끄러지는 소리. wave 0은 사인, 1에 가까울수록 네모에 가까운 전자음
  function sweep(o, t, dur, f0, f1, amp, { pow = 1, a = .004, d = dur, wave = 0, vib = 0, hz = 8 } = {}) {
    const n0 = t * SR | 0, N = Math.min(o.length - n0, dur * SR | 0); let p = 0;
    for (let i = 0; i < N; i++) { const u = i / N, tt = i / SR; p += TAU * f0 * Math.pow(f1 / f0, Math.pow(u, pow)) * (1 + vib * Math.sin(TAU * hz * tt)) / SR; const s = Math.sin(p); o[n0 + i] += (wave ? Math.tanh(s * (1 + wave * 7)) : s) * amp * Math.min(1, tt / a) * Math.exp(-tt / d) * Math.min(1, (N - i) / 300); }
  }
  // 일그러진 톱니 화음: 뇌신의 기타
  function power(o, t, dur, notes, amp, { lp = 2600, drive = 5, d = dur / 3 } = {}) {
    const n0 = t * SR | 0, N = Math.min(o.length - n0, dur * SR | 0), ph = notes.flatMap(() => [rnd(), rnd()]); let y = 0, z = 0;
    for (let i = 0; i < N; i++) { const tt = i / SR; let s = 0; notes.forEach((f, k) => { for (const e of [0, 1]) { const j = k * 2 + e; ph[j] += f * (e ? 1.006 : .997) / SR; ph[j] -= ph[j] | 0; s += ph[j] * 2 - 1; } }); const c = 1 - Math.exp(-TAU * lp * (.25 + .75 * Math.exp(-tt / (d * .7))) / SR); y += (Math.tanh(s / notes.length * drive) - y) * c; z += (y - z) * c; o[n0 + i] += z * amp * Math.min(1, tt / .002) * Math.exp(-tt / d) * Math.min(1, (N - i) / 400); }
  }
  // 빨려 들어가듯 커지는 바람
  const suck = (o, t, dur, f0, f1, amp) => noise(o, t, dur, { a: dur * .96, d: .012, f0, f1, glide: dur * .6, q: 2.2, amp, am: .35, amHz: 23 });
  const choir = (o, t, dur, fs, amp) => fs.forEach((f, i) => voice(o, t + i * .012, dur, () => f, [[760, 820, 4, 1], [1180, 1250, 5, .6], [2800, 2900, 6, .25]], amp, { vib: .007, breath: .1, a: .05, duty: .36 }));
  const glitter = (o, t, dur, n, amp) => { for (let i = 0; i < n; i++) { const f = PENTA[rnd() * 8 | 0] * (rnd() < .5 ? 2 : 1); modal(o, t + rnd() * dur, [[f, .05, .7], [f * 2.01, .03, .3]], amp * R(.4, 1)); } };
  const STAR = {
    fingerX: v => { const o = mk(.45); click(o, 0, .9, 3600); thump(o, 0, 320, 92, .016, .034, 1.1, 1.3); bell(o, .002, PENTA[v], .085, .5); noise(o, 0, .05, { d: .008, f0: 2400, q: 1, amp: .5 }); return fin(o, .6, 1.3); },
    fingerS: () => { const o = mk(1.9); thump(o, 0, 150, 30, .05, .3, 1.7, 2.4); click(o, 0, 2.6, 2600); noise(o, 0, .5, { d: .07, type: 'lp', f0: 5200, f1: 200, glide: .05, q: .7, amp: 1.7 }); [523.3, 659.3, 784, 1046.5].forEach((f, i) => bell(o, .01 + i * .022, f, .42, .34)); choir(o, .03, 1.2, [523.3, 784], .16); glitter(o, .12, .7, 9, .18); return fin(o, .98, 2.3); },
    pyongX: v => {
      const o = mk(.6), b = [1, 1.1, .92, 1.19][v % 4]; click(o, 0, 1.8, 2600); thump(o, 0, 190, 50, .026, .085, 1.15, 2);
      voice(o, .004, .2, u => b * (290 + 640 * Math.sin(Math.min(1, u * 1.3) * Math.PI * .6)), [[950, 2000, 5, .95], [2300, 3300, 6, .55]], 1.6, { breath: .15, a: .004, duty: .24 });
      voice(o, .215, .17, u => b * (800 - 360 * u), [[1700, 1000, 5, .75], [3000, 2400, 6, .35]], .8, { breath: .26, a: .01, duty: .24 });
      modal(o, 0, [[742 * b, .13, .5], [1133 * b, .1, .45], [1917 * b, .07, .4], [3080 * b, .04, .3]], .75); return fin(o, .86, 1.9);
    },
    pyongS: () => { // 납작: 뿌웅 눌렸다가 0.3초 뒤 뾰용 튀어 오른다
      const o = mk(1.1); thump(o, 0, 130, 27, .05, .26, 1.8, 2.6); click(o, 0, 2.4, 2200); noise(o, 0, .3, { d: .04, type: 'lp', f0: 3800, f1: 260, q: .7, amp: 1.4 });
      voice(o, .01, .3, u => 620 - 430 * Math.pow(u, .6), [[1500, 600, 5, 1], [2900, 1500, 6, .5]], .95, { breath: .2, a: .005, duty: .26, vib: .03 });
      sweep(o, .31, .4, 240, 1250, .8, { pow: .7, d: .22, vib: .16, hz: 19 }); voice(o, .31, .2, u => 420 + 900 * u, [[1400, 2900, 5, .8], [3000, 3900, 6, .4]], .5, { breath: .15, a: .004, duty: .22 }); thump(o, .31, 220, 90, .02, .05, .9);
      return fin(o, .95, 2);
    },
    pawX: v => {
      const o = mk(.42), b = [1, 1.09, .93, 1.15][v % 4]; thump(o, 0, 190, 52, .024, .075, 1.7, 2); click(o, 0, .8, 2000); noise(o, 0, .08, { d: .014, type: 'lp', f0: 2200, f1: 400, q: .7, amp: 1.1 });
      for (let i = 0; i < 3; i++) noise(o, .004 + i * .017, .05, { a: .004, d: .011, f0: 7200, f1: 2600, q: 1.1, amp: 1 });
      voice(o, .012, .3, u => b * (168 - 74 * u) * (1 + .09 * Math.sin(u * 95)), [[560, 380, 3, 1], [1350, 900, 4, .7], [2700, 2100, 5, .3]], .62, { breath: .5, a: .014, duty: .42 }); return fin(o, .8, 1.8);
    },
    pawS: () => { // 크앙!
      const o = mk(1); thump(o, 0, 170, 38, .035, .17, 1.5, 2.2); for (let i = 0; i < 3; i++) { noise(o, .01 + i * .05, .16, { a: .006, d: .034, f0: 8600, f1: 1500, glide: .05, q: 1.3, amp: 1.7 }); click(o, .01 + i * .05, 1.1, 6400); }
      voice(o, 0, .72, u => (118 + 130 * Math.sin(Math.min(1, u * 1.5) * Math.PI)) * (1 + .12 * Math.sin(u * 190)), [[640, 480, 2.6, 1.1], [1180, 980, 3.4, .8], [2600, 2200, 5, .4]], .95, { breath: .7, a: .03, duty: .4 }); return fin(o, .95, 2.6);
    },
    batX: v => {
      const o = mk(1), b = R(.97, 1.04); click(o, 0, 4, 5600); modal(o, 0, [[742 * b, .07, .6], [1487 * b, .2, .5], [1494 * b, .17, .3], [2990 * b, .15, .5], [4660 * b, .1, .4], [6480 * b, .055, .3]], 1); thump(o, 0, 180, 48, .02, .11, 1.9, 2.2); noise(o, 0, .1, { d: .013, f0: 4200, f1: 1800, q: .8, amp: 1.2 }); glitter(o, .05, .35, 6, .16); return fin(o, .95, 2.2);
    },
    batS: v => { const o = mk(.6); thump(o, 0, 270, 62, .022, .08, 1.3, 1.9); click(o, 0, 1.8, 2600); modal(o, 0, [[411, .05, .8], [873, .035, .8], [1560, .02, .5]], 1); bell(o, .003, 784, .14, .75); bell(o, .003, 1175, .11, .5); return fin(o, .86, 1.8); },
    katanaX: v => {
      const o = mk(1.1), b = R(.985, 1.02); noise(o, 0, .22, { a: .02, d: .036, f0: 2000, f1: 10000, glide: .04, q: 1.5, amp: 1.2 }); sweep(o, .004, .2, 900, 4200, .22, { d: .09 });
      modal(o, .014, [[2093 * b, .3, .3], [2100 * b, .26, .24], [3136 * b, .3, .32], [3150 * b, .24, .2], [4186 * b, .24, .28], [6272 * b, .16, .22], [8372 * b, .09, .14]], .75); return fin(o, .64, 1.2);
    },
    cutX: v => { const o = mk(.95); click(o, 0, 1.9, 8000); noise(o, 0, .16, { d: .026, f0: 9200, f1: 2400, q: .9, amp: 1.5 }); thump(o, 0, 240, 40, .02, .14, 1.5, 2); crunch(o, 0, { n: 42, dur: .13, lo: 2600, hi: 10500, amp: 1 }); bell(o, .006, [1568, 1760, 2093][v % 3], .2, .3); bell(o, .03, [2349.3, 2637, 3136][v % 3], .17, .2); return fin(o, .93, 2); },
    katanaS: () => { const o = mk(.8); bell(o, 0, 4186, .22, .5); bell(o, .002, 3136, .26, .35); click(o, 0, 1.2, 8600); thump(o, 0, 90, 40, .06, .16, .9); suck(o, .02, .38, 500, 5200, 1); sweep(o, .02, .38, 180, 720, .2, { a: .3, wave: .3 }); return fin(o, .62, 1.3); }, // 시간이 멎는 소리
    panX: v => {
      const o = mk(2.7), b = [1, 1.06, .945][v % 3], M = []; for (const [f, d, a] of [[131, .95, .36], [196.5, .85, .36], [262, .75, .55], [393, .6, .8], [524, .52, .85], [668, .42, .75], [842, .36, .75], [1121, .28, .8], [1497, .2, .8], [2230, .13, .75], [3340, .075, .7], [4480, .04, .5]]) M.push([f * b, d, a], [f * b * 1.007 + .9, d * .9, a * .75]);
      modal(o, 0, M, .46); thump(o, 0, 190, 52, .022, .1, 1, 2); click(o, 0, 2.4, 3800); noise(o, .01, 1.2, { a: .08, d: .28, f0: 1200, f1: 4200, glide: .12, q: 1.3, amp: .8 }); return fin(o, .97, 3);
    },
    panS: v => { const o = mk(.9); for (const [f, a] of [[196, .5], [392, .55], [588, .5], [785, .45], [1176, .3], [1568, .18]]) { sweep(o, 0, .85, f, f * .995, a * .5, { a: .028, d: .2, vib: .004 }); sweep(o, 0, .85, f * 1.011, f * 1.006, a * .4, { a: .028, d: .2 }); } thump(o, 0, 120, 52, .03, .06, .6); bell(o, .01, PENTA[[0, 2, 3, 5][v % 4]], .16, .3); return fin(o, .62, 1.4); },
    fuseX: () => { const o = mk(.55); noise(o, 0, .5, { a: .02, hold: .3, d: .07, type: 'hp', f0: 4800, q: 1, amp: .3, am: .8, amHz: 61 }); crunch(o, 0, { n: 70, dur: .46, lo: 4200, hi: 11000, d0: .0006, d1: .002, pow: 1, fall: 0, amp: .8 }); sweep(o, .03, .45, 620, 2300, .2, { a: .1, vib: .02, hz: 30 }); return fin(o, .36, 1); },
    dynamiteX: v => {
      const o = mk(2); thump(o, 0, 155, 31, .07, .25, 1.5, 2.6); click(o, 0, 3, 2600); noise(o, 0, .6, { d: .09, f0: 6400, f1: 1300, glide: .09, q: .7, amp: 3.1 }); noise(o, 0, 1, { a: .002, d: .15, type: 'lp', f0: 7600, f1: 200, glide: .09, q: .75, amp: 1.8 });
      for (let i = 0; i < 64; i++) { const u = Math.pow(rnd(), 1.15), t = .13 + u * 1.45; grain(o, t, X(2800, 9800), X(.001, .0035), 1.5 * Math.exp(-u * 1.7) * R(.4, 1)); } glitter(o, .14, 1, 12, .3); return fin(o, .99, 2.9); // 타다닥 터지는 불꽃
    },
    launch: () => { const o = mk(.36); sweep(o, 0, .34, 820, 3100, .5, { pow: .8, a: .03, d: .3, vib: .03, hz: 34 }); noise(o, 0, .34, { a: .05, d: .12, f0: 1800, f1: 5200, q: 1.5, amp: .5 }); return fin(o, .26, 1.1); },
    dynamiteS: v => { const o = mk(1.1); thump(o, 0, 250, 56, .03, .08, 1.6, 2.2); click(o, 0, 2, 3600); noise(o, 0, .3, { d: .05, f0: 5600, f1: 1000, glide: .05, q: .7, amp: 1.5 }); for (let i = 0; i < 26; i++) { const u = rnd(); grain(o, .07 + u * .8, X(3200, 10000), X(.001, .003), 1.2 * Math.exp(-u * 2)); } bell(o, .005, PENTA[[0, 2, 3, 4, 5][v % 5]], .13, .34); return fin(o, .84, 2); },
    sawX: v => { // 전기가 흐르는 한 박자
      const o = mk(.15), f = 98 + v * 5; let p = 0; for (let i = 0; i < o.length; i++) { const u = i / o.length; p += f / SR; const m = Math.sin(TAU * p * 2.01); o[i] = Math.tanh((Math.sin(TAU * p + 3.2 * m) + .7 * Math.sin(TAU * p * 5 + 2 * m)) * 1.9) * .6 * Math.min(1, i / 50) * Math.exp(-u * 2.2); }
      noise(o, 0, .14, { d: .045, f0: 5200, f1: 2600, q: 2.4, amp: 1, am: .9, amHz: 236 }); crunch(o, 0, { n: 12, dur: .08, lo: 3000, hi: 9500, d1: .003, amp: .8, pow: 1.2 }); thump(o, 0, 130, 62, .02, .028, .9); return fin(o, .6, 1.5);
    },
    revX: () => { const o = mk(.6); sweep(o, 0, .55, 62, 200, .5, { pow: .5, a: .02, wave: .8 }); sweep(o, .02, .5, 260, 1700, .55, { pow: .6, a: .06, wave: .4, vib: .03, hz: 27 }); noise(o, 0, .5, { a: .12, d: .12, f0: 600, f1: 4200, q: 2, amp: .5, am: .8, amHz: 120 }); return fin(o, .4, 1.3); },
    sawS: () => { const o = mk(1.3); click(o, 0, 2, 7800); noise(o, 0, .5, { d: .09, f0: 10000, f1: 1100, glide: .12, q: 2.2, amp: 2 }); sweep(o, 0, .55, 2900, 120, .8, { pow: .55, d: .2, wave: .5 }); thump(o, 0, 190, 34, .05, .22, 1.7, 2.4); modal(o, .01, [[1568, .26, .3], [2349.3, .22, .28], [3136, .18, .24], [4699, .1, .18]], .7); return fin(o, .93, 2.1); },
    fallX: () => { const o = mk(.34); sweep(o, 0, .32, 1150, 150, .7, { pow: .8, a: .02, vib: .05, hz: 24 }); suck(o, 0, .3, 200, 1500, .6); return fin(o, .3, 1.1); },
    anvilX: v => {
      const o = mk(2.2), b = R(.97, 1.03), M = []; for (const [f, d, a] of [[214, .5, .6], [322, .44, .65], [548, .34, .8], [869, .26, .8], [1305, .18, .8], [1942, .12, .7], [3010, .07, .65], [4620, .04, .5]]) M.push([f * b, d, a], [f * b * 1.009, d * .85, a * .6]);
      thump(o, 0, 125, 25, .05, .34, 1.4, 2.8); click(o, 0, 4, 3200); modal(o, 0, M, .8); noise(o, 0, .5, { d: .06, type: 'lp', f0: 5600, f1: 180, glide: .05, q: .7, amp: 1.7 }); return fin(o, .99, 2.6);
    },
    anvilS: () => { const o = mk(2.3); suck(o, 0, .5, 220, 3200, 1.3); sweep(o, 0, .5, 46, 240, .5, { a: .46, pow: 1.6, wave: .2 }); thump(o, .5, 210, 21, .06, .46, 2, 3); click(o, .5, 2.6, 2400); noise(o, .5, 1.2, { a: .002, d: .16, type: 'lp', f0: 6500, f1: 130, glide: .08, q: .8, amp: 1.9 }); [130.8, 196, 311.1, 466.2].forEach(f => bell(o, .505, f, .42, .24)); return fin(o, .97, 2.5); }, // 0.5초 동안 빨아들인 뒤 터진다
    bbgunX: v => { const o = mk(.24), f = PENTA[v]; sweep(o, 0, .07, f * 2.4, f * .5, .9, { pow: .6, d: .03, wave: .25 }); bell(o, .002, f, .05, .42); click(o, 0, .9, 6000); thump(o, 0, 280, 105, .009, .017, .7, 1.3); return fin(o, .54, 1.5); },
    bbgunS: v => { const o = mk(.5), f = PENTA[v]; click(o, 0, 1.3, 5200); thump(o, 0, 430, 120, .014, .04, 1.3, 1.5); bell(o, .002, f, .12, .7); bell(o, .002, f * 1.5, .08, .3); crunch(o, 0, { n: 18, dur: .07, lo: 3800, hi: 10500, amp: .7 }); return fin(o, .7, 1.6); },
    zapX: () => { const o = mk(.42); noise(o, 0, .36, { a: .15, d: .07, f0: 700, f1: 9000, glide: .15, q: 2, amp: .9, am: 1, amHz: 104 }); sweep(o, 0, .32, 150, 1500, .3, { a: .2, wave: .8, vib: .06, hz: 40 }); for (let i = 0; i < 46; i++) grain(o, Math.sqrt(rnd()) * .3, X(2500, 11000), .0016, rnd() * 1.4); return fin(o, .46, 1.5); },
    thunderX: v => {
      const o = mk(2.3); click(o, 0, 3, 7000); thump(o, 0, 175, 29, .05, .3, 2, 2.8); noise(o, 0, .25, { d: .04, type: 'hp', f0: 2600, q: .8, amp: 1.4 }); for (let i = 0; i < 48; i++) { const t = Math.pow(rnd(), 1.5) * .4; grain(o, t, X(1400, 10500), X(.001, .004), 2.1 * Math.exp(-t * 5)); }
      power(o, .004, 1.5, v % 2 ? [55, 82.4, 110, 164.8] : [65.4, 98, 130.8, 196], 1.5, { d: .34 }); noise(o, .08, 2.1, { a: .05, d: .42, type: 'lp', f0: 560, f1: 85, glide: .4, q: .9, amp: 1.5, am: .6, amHz: 11 }); return fin(o, .99, 2.7);
    },
    thunderS: v => { const o = mk(.9); click(o, 0, 2.6, 7600); thump(o, 0, 220, 46, .022, .1, 1.6, 2); noise(o, 0, .14, { d: .022, type: 'hp', f0: 3000, q: .8, amp: 1.3 }); for (let i = 0; i < 26; i++) { const t = Math.pow(rnd(), 1.4) * .2; grain(o, t, X(1800, 11000), X(.001, .003), 1.8 * Math.exp(-t * 9)); } power(o, .002, .5, [[130.8, 196], [146.8, 220], [164.8, 246.9]][v % 3], .9, { d: .1, lp: 3600 }); return fin(o, .84, 2.2); },
    roarX: () => { const o = mk(.8); noise(o, 0, .76, { a: .58, d: .1, f0: 240, f1: 1900, glide: .5, q: 1.1, amp: 1, am: .3, amHz: 19 }); sweep(o, 0, .74, 1500, 170, .34, { a: .3, vib: .02, hz: 11 }); choir(o, .05, .65, [392, 523.3], .1); return fin(o, .52, 1.4); },
    meteorX: v => {
      const o = mk(2.9); thump(o, 0, 135, 23, .12, .5, 1.8, 3); thump(o, 0, 330, 58, .03, .1, 1.3, 2); click(o, 0, 2.8, 2200); noise(o, 0, .8, { d: .12, f0: 6600, f1: 700, glide: .12, q: .7, amp: 2.2 }); noise(o, 0, 2.7, { a: .002, d: .32, type: 'lp', f0: 8800, f1: 140, glide: .13, q: .7, amp: 2 });
      [130.8, 196, 261.6, 392, 523.3].forEach(f => bell(o, .004, f * (v ? 1.122 : 1), .6, .3)); crunch(o, .1, { n: 70, dur: 1.6, lo: 300, hi: 3400, d0: .002, d1: .01, amp: .6, pow: 1.5 }); return fin(o, 1, 3);
    },
    meteorS: () => { // 초신성: 0.6초 동안 쪼그라들었다가 하얗게 터진다
      const o = mk(3.2); suck(o, 0, .6, 380, 7600, 1.5); sweep(o, 0, .6, 190, 2100, .34, { a: .55, pow: 1.5 }); thump(o, .6, 140, 20, .15, .6, 2, 3.2); click(o, .6, 3.2, 3000); noise(o, .6, .9, { d: .15, f0: 9800, f1: 600, glide: .16, q: .7, amp: 2.4 }); noise(o, .6, 2.5, { a: .002, d: .42, type: 'lp', f0: 9000, f1: 120, glide: .18, q: .7, amp: 1.9 });
      [523.3, 784, 1046.5, 1318.5, 1568, 2093].forEach((f, i) => bell(o, .605 + i * .035, f, .55, .24)); choir(o, .62, 1.6, [392, 523.3, 659.3], .13); glitter(o, .8, 1.5, 16, .2); return fin(o, 1, 2.8);
    },
    ascend: () => { // 무기가 초월하는 순간
      const o = mk(2.6); [523.3, 587.3, 659.3, 784, 880, 1046.5, 1174.7, 1318.5].forEach((f, i) => bell(o, i * .045, f, .16, .36)); suck(o, 0, .4, 500, 7000, .8); thump(o, .4, 150, 30, .07, .34, 1.9, 2.4); click(o, .4, 2, 6400); [523.3, 784, 1046.5, 1318.5, 2093].forEach(f => bell(o, .4, f, .6, .3)); choir(o, .4, 1.7, [523.3, 659.3, 784], .2); glitter(o, .5, 1.3, 14, .2); return fin(o, .9, 1.9);
    }
  };

  // ───────── 말랑이와 연출 ─────────
  const ETC = {
    squish: v => { const o = mk(.24); squelch(o, 0, .2, X(900, 1500), X(260, 420), 1); thump(o, 0, 190, 95, .03, .04, .5); return fin(o, .5, 1.3); },
    pop: v => { // 뽁! 하고 껍질에서 빠져나오는 소리
      const o = mk(.5); let p = 0;
      for (let i = 0; i < .11 * SR; i++) { const u = i / (.11 * SR); p += TAU * (210 + 1050 * u * u) / SR; o[i] = Math.sin(p) * 1.2 * Math.min(1, u * 12) * Math.min(1, (1 - u) * 9); }
      squelch(o, .03, .26, 1700, 420, .9); thump(o, .1, 520, 150, .02, .035, .9); click(o, .1, .7, 2600);
      return fin(o, .8, 1.4);
    },
    boing: v => { const o = mk(.3); let p = 0; const b = [1, 1.2, .88][v % 3]; for (let i = 0; i < o.length; i++) { const u = i / o.length; p += TAU * b * (300 + 190 * Math.sin(u * 26) * Math.exp(-u * 3) + 160 * u) / SR; o[i] = Math.sin(p + .4 * Math.sin(p * 2)) * Math.exp(-u * 4.5) * Math.min(1, u * 40); } return fin(o, .38, 1.2); },
    poke: v => { const o = mk(.08); thump(o, 0, 620 + v * 70, 380, .01, .013, .8); grain(o, 0, 2600, .002, .6); return fin(o, .3, 1); },
    crit: v => { const o = mk(.7); click(o, 0, 1.6, 7800); thump(o, 0, 230, 52, .025, .09, .9, 1.6); crunch(o, 0, { n: 20, dur: .05, lo: 2400, hi: 9000, amp: .8 }); modal(o, .004, [[2093, .09, .4], [3136, .12, .4], [4186, .15, .35], [6272, .1, .25]], .8); noise(o, 0, .2, { d: .03, type: 'hp', f0: 4200, q: .8, amp: .6 }); return fin(o, .8, 1.7); },
    sub: () => { const o = mk(.9); thump(o, 0, 105, 31, .06, .22, 1.4, 1.6); return fin(o, .95, 1.5); },
    land: () => { const o = mk(.3); thump(o, 0, 170, 70, .02, .05, 1.2, 1.3); noise(o, 0, .1, { d: .018, type: 'lp', f0: 1800, f1: 400, q: .7, amp: .7 }); click(o, 0, .3, 2200); return fin(o, .6, 1.3); },
    whoosh: v => { const o = mk(.2); noise(o, 0, .19, { a: .07, d: .035, f0: 420, f1: 1900 + v * 260, glide: .07, q: 1.3, amp: 1 }); return fin(o, .3, 1); },
    coin: () => { const o = mk(.26); modal(o, 0, [[1046.5, .05, .7], [2093, .07, .5], [3139, .03, .25], [5240, .015, .15]], .8); grain(o, 0, 5200, .001, .4); return fin(o, .3, 1); },
    crown: v => { const o = mk(.7), f = [1661, 1760, 1865][v % 3]; modal(o, 0, [[f, .1, .5], [f * 1.506, .15, .45], [f * 2.37, .09, .32], [f * 3.43, .05, .2]], .7); for (let i = 0; i < 4; i++) modal(o, .03 + i * .036 + rnd() * .014, [[f * X(2.1, 4.1), .035, .34 - i * .06]], .6); grain(o, 0, 6200, .001, .5); thump(o, 0, 430, 250, .01, .012, .45); return fin(o, .32, 1.1); }, // 금관과 보석이 찰랑
    buy: () => { const o = mk(.5); [[0, 659.3], [.06, 880], [.12, 1318.5]].forEach(([t, f]) => modal(o, t, [[f, .09, .7], [f * 2, .05, .35], [f * 4.1, .02, .25]], .7)); thump(o, 0, 240, 130, .02, .03, .7); click(o, 0, .5, 3200); return fin(o, .5, 1.2); },
    unlock: () => { const o = mk(1.1); [[0, 523.3], [.08, 659.3], [.16, 784], [.24, 1046.5], [.24, 1318.5]].forEach(([t, f]) => modal(o, t, [[f, .2, .6], [f * 2, .12, .35], [f * 3, .06, .2], [f * 5.4, .02, .15]], .6)); thump(o, .24, 160, 62, .03, .09, 1); return fin(o, .6, 1.3); },
    deny: () => { const o = mk(.16); thump(o, 0, 190, 150, .05, .03, 1, 2.5); thump(o, .07, 150, 120, .05, .03, 1, 2.5); return fin(o, .34, 1.2); },
    tab: () => { const o = mk(.05); grain(o, 0, 1900, .004, 1); thump(o, 0, 520, 380, .01, .006, .5); return fin(o, .26, 1); },
    found: () => { const o = mk(1.9); [[0, 784], [.1, 784], [.2, 784], [.3, 1046.5], [.48, 932.3], [.64, 1046.5], [.64, 1318.5], [.64, 1568]].forEach(([t, f]) => modal(o, t, [[f, t > .6 ? .4 : .1, .6], [f * 2.003, t > .6 ? .25 : .07, .4], [f * 3, .08, .25], [f * 6.2, .02, .12]], .5)); return fin(o, .55, 1.3); },
    sizzle: () => { const o = mk(.34); noise(o, 0, .32, { a: .02, d: .11, type: 'hp', f0: 5200, q: .8, amp: .55, am: .7, amHz: 47 }); for (let i = 0; i < 26; i++) grain(o, rnd() * .26, X(2600, 8200), X(.0008, .003), .9 * R(.3, 1)); return fin(o, .3, 1.2); },
    fever: () => { const o = mk(1.5); noise(o, 0, .5, { a: .4, d: .05, f0: 500, f1: 8000, glide: .3, q: 1.5, amp: .6 }); [523.3, 659.3, 784, 1046.5, 1318.5, 1568].forEach((f, i) => modal(o, i * .07, [[f, .12, .5], [f * 2, .1, .35], [f * 3, .05, .2]], .5)); [523.3, 784, 1046.5, 1318.5].forEach(f => modal(o, .46, [[f, .4, .5], [f * 2, .22, .35]], .5)); thump(o, .46, 150, 42, .05, .2, 1.6, 2); click(o, .46, 1, 6000); return fin(o, .75, 1.6); },
    boss: () => { const o = mk(1.3); [0, .22, .44].forEach((t, i) => { thump(o, t, 130, 40, .03, .16, 1.3 + i * .3, 2); noise(o, t, .2, { d: .03, type: 'lp', f0: 2400, f1: 200, q: .7, amp: .8 }); }); return fin(o, .8, 1.8); },
    melt: () => { const o = mk(1.9); noise(o, 0, 1.8, { a: .5, d: .5, f0: 2600, f1: 240, glide: .5, q: 2.2, amp: .8, am: .5, amHz: 9 }); for (let i = 0; i < 46; i++) { const t = rnd() * 1.4; bubble(o, t, X(180, 900), X(.01, .03), .6 * R(.3, 1), 2.1); } [261.6, 392, 523.3, 659.3].forEach((f, i) => modal(o, .9 + i * .09, [[f, .4, .4], [f * 2, .2, .2]], .6)); return fin(o, .7, 1.4); }
  };

  // ───────── 배경음: 장난감 가게 오르골, 여덟 마디 ─────────
  function bgm() {
    const sr = 22050, spb = 60 / 104, len = Math.round(32 * spb * sr), o = new Float32Array(len), hz = m => 440 * Math.pow(2, (m - 69) / 12), steps = [];
    const put = (b, d, fn) => steps.push(() => { const n0 = Math.round(b * spb * sr), N = d * sr | 0; for (let i = 0; i < N; i++) o[(n0 + i) % len] += fn(i / sr); });
    const box = (b, m, a) => put(b, 1.3, t => a * Math.exp(-t / .3) * Math.min(1, t * 400) * (Math.sin(TAU * hz(m) * t) + .35 * Math.exp(-t / .09) * Math.sin(TAU * hz(m) * 4.02 * t) + .18 * Math.sin(TAU * hz(m) * 2 * t)));
    const bass = (b, m, d, a) => put(b, d, t => { const p = hz(m) * t % 1, tri = 4 * Math.abs(p - .5) - 1; return a * tri * Math.min(1, t * 200) * Math.min(1, (d - t) * 30) * (.6 + .4 * Math.exp(-t / .2)); });
    const pluck = (b, m, a) => put(b, .5, t => a * Math.exp(-t / .1) * Math.min(1, t * 500) * ((hz(m) * t % 1 < .25 ? 1 : -.33)));
    const chords = [[48, 64, 67, 71], [45, 64, 67, 72], [50, 65, 69, 72], [43, 62, 65, 71], [48, 64, 67, 71], [52, 62, 67, 71], [53, 64, 69, 72], [43, 65, 69, 74]];
    const mel = [[0, 79], [.5, 76], [1, 79], [2, 84], [3, 83], [3.5, 79], [4, 81], [4.5, 79], [5, 76], [6, 72], [7, 74], [7.5, 76], [8, 77], [8.5, 76], [9, 74], [10, 81], [11, 79], [11.5, 77], [12, 79], [13, 74], [14, 71], [14.5, 74], [15, 79],
    [16, 84], [16.5, 83], [17, 79], [18, 76], [19, 79], [20, 83], [20.5, 79], [21, 76], [22, 74], [22.5, 76], [23, 79], [24, 81], [25, 84], [25.5, 86], [26, 88], [27, 86], [27.5, 84], [28, 83], [29, 79], [30, 81], [30.5, 83], [31, 79]];
    chords.forEach((c, i) => {
      const b = i * 4; bass(b, c[0] - 12 < 36 ? c[0] : c[0] - 12, spb * 1.3, .2); bass(b + 1.5, c[0], spb * .4, .13); bass(b + 2, c[0] - 12 < 36 ? c[0] : c[0] - 12, spb * .9, .18); bass(b + 3.5, c[0] + 7, spb * .4, .12);
      for (const s of [.5, 1.5, 2.5, 3.5]) c.slice(1).forEach(m => pluck(b + s, m, .028));
      for (let s = 0; s < 8; s++) put(b + s / 2, .05, t => (rnd() * 2 - 1) * (s % 2 ? .05 : .022) * Math.exp(-t / .012));
      for (const s of [0, 2]) put(b + s, .16, t => .22 * Math.exp(-t / .05) * Math.sin(TAU * (48 * t + 3.2 * (1 - Math.exp(-t / .03)))));
      for (const s of [1, 3]) put(b + s, .1, t => .08 * Math.exp(-t / .03) * (rnd() * 2 - 1 + Math.sin(TAU * 1900 * t)));
    });
    mel.forEach(([b, m]) => box(b, m, .15));
    steps.push(() => { let m = 0, l = 0; for (let i = 0; i < len; i++) { l += (o[i] - l) * .62; o[i] = l; m = Math.max(m, Math.abs(l)); } for (let i = 0; i < len; i++) o[i] *= .8 / m; });
    return { data: o, sr, steps };
  }
  // 짧은 방 울림 (두 채널). 울림 효과는 오디오 장치와 샘플레이트가 똑같아야 해서 받은 값으로 만든다 (폰은 대개 48000)
  function room(sr = SR) { const n = sr * .55 | 0, ch = [new Float32Array(n), new Float32Array(n)]; for (const c of ch) { let l = 0; for (let i = 0; i < n; i++) { const t = i / sr; l += ((rnd() * 2 - 1) - l) * (.5 - .35 * t / .55); c[i] = l * Math.exp(-t / .1) * (t < .008 ? .2 : 1); } for (const d of [.011, .017, .023, .031]) c[(d + rnd() * .004) * sr | 0] += .7; } return ch; }

  const MATS = ['wax', 'choco', 'sugar', 'ice', 'ceramic', 'rock'];
  // 만들 목록: 이름, 변주 수, 만드는 함수
  const jobs = [];
  const VAR = { finger: 4, pyong: 4, paw: 4, meow: 3, bat: 4, katana: 3, cut: 3, pan: 4, fuse: 1, dynamite: 2, saw: 5, rev: 1, fall: 1, anvil: 3, bbgun: 6, zap: 1, thunder: 2, roar: 1, meteor: 2, squish: 5, crown: 3, sizzle: 3, pop: 2, boing: 3, poke: 4, whoosh: 3 };
  const add = (name, n, fn) => { for (let v = 0; v < n; v++) jobs.push([name, v, () => fn(v)]); };
  for (const k of ['finger', 'squish', 'poke', 'pop', 'crit', 'sub', 'land', 'boing', 'coin', 'crown', 'tab', 'buy', 'deny', 'unlock', 'pyong', 'paw', 'meow', 'bat', 'whoosh', 'pan', 'katana', 'cut', 'found', 'fever', 'boss', 'fuse', 'dynamite', 'saw', 'rev', 'sizzle', 'fall', 'anvil', 'bbgun', 'zap', 'thunder', 'roar', 'meteor', 'melt']) add(k, VAR[k] || 1, WPN[k] || ETC[k]);
  const matJobs = m => { const j = []; [5, 5, 3].forEach((n, lv) => { for (let v = 0; v < n; v++) j.push([m + lv, v, () => MAT[m](lv)]); }); for (let v = 0; v < 6; v++) j.push([m + 'T', v, () => { const o = mk(.2); TICK[m](o); return fin(o, .4, 1); }]); return j; };
  // 초월판은 그 무기를 초월했을 때만 굽는다
  const STARV = { fingerX: 8, pyongX: 4, pawX: 4, batX: 3, batS: 1, katanaX: 2, cutX: 3, panX: 3, panS: 4, dynamiteX: 2, dynamiteS: 5, sawX: 5, anvilX: 2, bbgunX: 8, bbgunS: 8, thunderX: 2, thunderS: 3, meteorX: 2 }, KIT = { katana: ['katanaX', 'cutX', 'katanaS'], dynamite: ['fuseX', 'dynamiteX', 'launch', 'dynamiteS'], saw: ['revX', 'sawX', 'sawS'], anvil: ['fallX', 'anvilX', 'anvilS'], thunder: ['zapX', 'thunderX', 'thunderS'], meteor: ['roarX', 'meteorX', 'meteorS'], ascend: ['ascend'] };
  const starJobs = id => (KIT[id] || [id + 'X', id + 'S']).flatMap(n => Array.from({ length: STARV[n] || 1 }, (_, v) => [n, v, () => STAR[n](v)]));
  // 긴 소리는 한 번에 굽지 않고 한 층씩 나눠 굽는다. 적는 동안(tape)에는 악기가 바로 그리지 않고 할 일만 남긴다
  let tape = null; const defer = f => (...a) => { if (!tape) return f(...a); tape.push(() => f(...a)); };
  thump = defer(thump); modal = defer(modal); noise = defer(noise); crunch = defer(crunch); voice = defer(voice); sweep = defer(sweep); power = defer(power); fin = defer(fin);
  // 소리마다 씨앗이 정해져 있어서 어떤 순서로 굽든, 몇 번을 켜든 늘 같은 소리와 크기가 나온다
  const plant = n => { seed = n % 2147483646 + 1; rnd(); rnd(); rnd(); };
  const layers = ([n, v, f], salt = SALT) => {
    let s = salt + v * 7919; for (const c of n) s = (s * 31 + c.charCodeAt(0)) % 2147483647; const todo = tape = []; plant(s); try { f(); } finally { tape = null; }
    return todo.map((g, i) => () => { plant(s + (i + 1) * 104729); return g(); });
  };
  const job = (n, v) => jobs.find(j => j[0] === n && j[1] === v) || (STAR[n] ? [n, v, () => STAR[n](v)] : matJobs(n.slice(0, -1)).find(j => j[0] === n && j[1] === v));
  return { SR, jobs, matJobs, starJobs, job, layers, MATS, bgm, room };
};
const Synth = makeSynth();

// ───────── 재생기 ─────────
const Sfx = (() => {
  const raw = {}, buf = {}, rr = {}; let ctx, bus, wet, comp, out, music, musicSrc, musicLp, live = 0, tries = 0;
  const vol = { sfx: .9, bgm: .35 };
  const done = new Set();
  const put = (n, v, d) => { (raw[n] = raw[n] || [])[v] = d; }, run = j => { let d; for (const f of Synth.layers(j)) d = f(); put(j[0], j[1], d); };
  // 한 층 굽기. cur는 굽다 만 소리
  let cur = null; function step() { if (!cur) { const j = queue.shift(), todo = Synth.layers(j); if (!todo.length) return; cur = { n: j[0], v: j[1], todo }; } const c = cur, f = c.todo.shift(); if (!c.todo.length) cur = null; const d = f(); if (!cur) put(c.n, c.v, d); }
  // 첫 탭 전에 미리 구워 둔다. 화면이 멈추지 않게 조금씩
  let queue = [...Synth.matJobs('wax').slice(0, 13), ...Synth.jobs, ...Synth.matJobs('wax').slice(13)];
  const need = m => { if (!done.has(m)) { done.add(m); if (m !== 'wax') queue.unshift(...Synth.matJobs(m)); } };
  // 초월판 소리. 손에 든 무기 것은 맨 먼저 굽고, 나머지(rest)는 손을 쉬는 동안 굽는다
  const spare = new Set(), want = (id, rest) => {
    const js = Synth.starJobs(id), k = new Set(js.map(j => j[0])), mine = done.has('*' + id) ? queue.filter(j => k.has(j[0])) : js, others = queue.filter(j => !k.has(j[0])); done.add('*' + id);
    for (const n of k) rest ? spare.add(n) : spare.delete(n); queue = rest ? [...others, ...mine] : [...mine, ...others];
  };
  let tune = null;
  // 소리는 따로 도는 일꾼(Worker)이 굽는다. 게임과 한 줄에서 구우면 소리 하나에 프레임이 몇 장씩 밀린다.
  // lent는 맡긴 소리. 급한 것이 새치기할 수 있게 둘씩만 맡긴다. 일꾼을 못 쓰는 곳에서는(hand가 없으면) pump가 프레임 사이에 조금씩 굽는다
  const lent = new Map(); let hand = null, since = 0, quiet = 0, heard = false;
  const lend = (k, j) => { lent.set(k, j); hand.postMessage(j ? [j[0], j[1]] : []); };
  function feed() {
    if (!tune && !lent.has('bgm') && vol.bgm > 0 && (!queue.length || spare.has(queue[0][0]))) lend('bgm');
    while (queue.length && lent.size < 2) { const j = queue.shift(); lend(j[0] + j[1], j); }
  }
  function fire() { hand.terminate(); hand = null; queue.unshift(...[...lent.values()].filter(Boolean)); lent.clear(); }
  function hire() {
    const url = URL.createObjectURL(new Blob([`const S = (${makeSynth})(); onmessage = ({ data: [n, v] }) => { let d, t; if (n) for (const f of S.layers(S.job(n, v))) d = f(); else { t = S.bgm(); t.steps.forEach(f => f()); d = t.data; } postMessage([n, v, d, t && t.sr], [d.buffer]); };`], { type: 'text/javascript' }));
    hand = new Worker(url); since = performance.now(); hand.onerror = e => { e.preventDefault(); if (hand) fire(); };
    hand.onmessage = ({ data: [n, v, d, sr] }) => { if (!heard) { heard = true; URL.revokeObjectURL(url); } if (n) { lent.delete(n + v); put(n, v, d); } else { lent.delete('bgm'); tune = { data: d, sr, steps: [] }; } if (hand) feed(); };
    feed();
  }
  // 아직 안 구워진 소리 대신 낼 소리. 초월판은 기본판으로, 새 껍질은 왁스로
  const kin = n => n.replace(/[XS]$/, '').replace(/^(choco|sugar|ice|ceramic|rock)(?=.$)/, 'wax');
  function pump(ms = 6, rest) {
    if (hand && !heard) { const t = performance.now(); quiet += Math.min(100, t - since); since = t; if (quiet > 4000) fire(); } // 일꾼이 대답이 없다. 화면이 꺼져 있던 시간은 세지 않는다
    if (hand) { feed(); if (ctx && vol.bgm > 0 && tune && !musicSrc) startMusic(); return; }
    const t = performance.now(), go = () => performance.now() - t < ms, hot = () => cur || queue.length && !spare.has(queue[0][0]); while (hot() && go()) step(); if (hot()) return;
    if (ctx && vol.bgm > 0 && !musicSrc) { if (!tune) tune = Synth.bgm(); while (tune.steps.length && go()) tune.steps.shift()(); if (!tune.steps.length) startMusic(); }
    else if (rest) while (queue.length && go()) step();
  }
  function init() {
    if (ctx) { if (ctx.state !== 'running') ctx.resume().catch(() => { }); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC || tries++ > 2) return;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { }
    const c = new AC({ latencyHint: 'interactive' }); try { wire(c); } catch (e) { c.close(); throw e; }
    ctx = c; setVol(); ctx.resume().catch(() => { });
  }
  // 소리 길을 다 이은 뒤에만 ctx로 쓴다. 중간에 실패하면 소리 없이 게임만 돈다
  function wire(ctx) {
    bus = ctx.createGain(); wet = ctx.createGain(); wet.gain.value = .2; comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -13; comp.ratio.value = 4.5; comp.attack.value = .003; comp.release.value = .11; comp.knee.value = 8;
    const sh = ctx.createWaveShaper(), cv = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = i / 512 - 1; cv[i] = Math.tanh(x * 1.5) / Math.tanh(1.5); } sh.curve = cv;
    out = ctx.createGain(); out.gain.value = .93; bus.connect(comp); comp.connect(sh); sh.connect(out); out.connect(ctx.destination);
    music = ctx.createGain(); music.gain.value = 0; musicLp = ctx.createBiquadFilter(); musicLp.type = 'lowpass'; musicLp.frequency.value = 5200; musicLp.connect(music); music.connect(ctx.destination); // 배경음은 0에서 시작해 setVol이 부드럽게 올린다
    const conv = ctx.createConvolver(), r = Synth.room(ctx.sampleRate), ir = ctx.createBuffer(2, r[0].length, ctx.sampleRate); r.forEach((c, i) => ir.copyToChannel(c, i)); conv.buffer = ir; bus.connect(wet); wet.connect(conv); conv.connect(comp);
  }
  function startMusic() {
    if (musicSrc || !ctx) return;
    const { data, sr } = tune, b = ctx.createBuffer(1, data.length, sr); b.copyToChannel(data, 0);
    musicSrc = ctx.createBufferSource(); musicSrc.buffer = b; musicSrc.loop = true; musicSrc.connect(musicLp); musicSrc.start();
  }
  function setVol() { if (!ctx) return; bus.gain.setTargetAtTime(vol.sfx * 1.05, ctx.currentTime, .02); music.gain.setTargetAtTime(vol.bgm * .5, ctx.currentTime, .05); }
  function play(name, o = {}) {
    const { g = 1, rate = 1, pan = 0, at = 0, jit = .04, v: nth } = o;
    if (!ctx || vol.sfx <= 0 || ctx.state === 'closed') return;
    if (live > 40 && g < .5 || live > 8 && ctx.state !== 'running') return;
    if (!raw[name] || !raw[name].length) {
      if (cur && cur.n === name) while (cur) step(); else {
        const i = queue.findIndex(j => j[0] === name), j = i < 0 ? [...lent.values()].find(j => j && j[0] === name) : queue.splice(i, 1)[0], q = kin(name); if (!j) return;
        if (hand && q !== name && raw[q] && raw[q].length) { if (i >= 0) queue.unshift(j); return play(q, { ...o, v: undefined }); } run(j); // 일꾼이 곧 가져오니 이번만 비슷한 소리로 낸다
      }
    }
    const list = raw[name], n = list.length; let v = (Math.random() * n) | 0; if (n > 1 && v === rr[name]) v = (v + 1) % n; if (nth !== undefined) v = nth % n; rr[name] = v;
    let d = list[v]; if (!d) { d = list.find(Boolean); v = list.indexOf(d); }
    const id = name + v; let b = buf[id]; if (!b) { b = buf[id] = ctx.createBuffer(1, d.length, Synth.SR); b.copyToChannel(d, 0); }
    const s = ctx.createBufferSource(), a = ctx.createGain(); s.buffer = b; s.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * jit); a.gain.value = g * (1 - Math.random() * .08);
    s.connect(a); let tail = a; if (ctx.createStereoPanner && pan) { tail = ctx.createStereoPanner(); tail.pan.value = Math.max(-.8, Math.min(.8, pan)); a.connect(tail); } tail.connect(bus);
    live++; s.onended = () => { live--; }; s.start(ctx.currentTime + at); return s;
  }
  // 큰 타격 순간 배경음을 눌러 줘서 더 세게 들리게 한다
  function duck(amount, t = .25) { if (!ctx) return; const g = music.gain, n = ctx.currentTime, v = vol.bgm * .5; g.cancelScheduledValues(n); g.setTargetAtTime(v * (1 - amount), n, .006); g.setTargetAtTime(v, n + t * .4, t); }
  function fever(on) { if (!ctx) return; if (musicSrc) musicSrc.playbackRate.setTargetAtTime(on ? 1.19 : 1, ctx.currentTime, .15); musicLp.frequency.setTargetAtTime(on ? 11000 : 5200, ctx.currentTime, .1); }
  const sleep = on => { if (ctx) (on ? ctx.suspend() : ctx.resume()).catch(() => { }); };
  // 소리는 덤이다. 어떤 기기에서 무슨 오류가 나도 게임 진행까지 막지 않는다
  let told = false; const safe = f => (...a) => { try { return f(...a); } catch (e) { if (!told) { told = true; console.warn('소리 오류', e); } } };
  if (typeof Worker === 'function' && typeof document === 'object') try { hire(); } catch (e) { hand = null; lent.clear(); }
  return { init: safe(init), play: safe(play), duck: safe(duck), fever: safe(fever), need, want, pump: safe(pump), vol, setVol: safe(setVol), sleep: safe(sleep), get on() { return !!ctx; }, get left() { return queue.length + lent.size; }, get hand() { return !!hand; } };
})();
if (typeof module !== 'undefined') module.exports = { Synth };
