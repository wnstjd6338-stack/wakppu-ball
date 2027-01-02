// 왁뿌상회 장부: 무기, 재질, 말랑이, 강화 값과 공식
const TAGS = { blunt: '둔기', sharp: '칼날', rapid: '연타', blast: '폭발' };

// mul 한 방 세기, cd 다음 공격까지(초), rad 깨지는 범위(픽셀), stop 멈칫(초), shake 흔들림
const WEAPONS = [
  { id: 'finger', name: '손가락', tag: 'rapid', cost: 0, mul: 1, cd: .1, hold: .2, rad: 8, stop: .022, shake: 1, word: '톡!', note: '콕콕 찌르면 껍질에 잔금이 가요.' },
  { id: 'pyong', name: '뿅망치', tag: 'blunt', cost: 160, mul: 30, cd: .2, rad: 13, stop: .04, shake: 2, word: '뿅!', note: '뿅 소리로 때리는 장난감 망치예요.' },
  { id: 'paw', name: '냥냥펀치', tag: 'rapid', cost: 2400, mul: 320, cd: .18, hits: 2, rad: 11, stop: .025, shake: 1.6, word: '냥!', note: '앞발 두 번이 한 번처럼 들어가요.' },
  { id: 'bat', name: '나무 배트', tag: 'blunt', cost: 40000, mul: 37000, cd: .34, rad: 17, stop: .075, shake: 4.5, word: '딱!', note: '정통으로 맞으면 공이 옆으로 밀려요.' },
  { id: 'katana', name: '카타나', tag: 'sharp', cost: 7.5e5, mul: 9.2e5, cd: .38, rad: 8, line: 1, stop: .09, shake: 4, word: '서걱!', note: '한 줄로 벤 다음, 한 박자 뒤에 갈라져요.' },
  { id: 'pan', name: '프라이팬', tag: 'blunt', cost: 1.25e7, mul: 2.6e7, cd: .44, rad: 25, stop: .1, shake: 6, word: '땡!', note: '넓은 바닥으로 한 면을 통째로 때려요.' },
  { id: 'dynamite', name: '다이너마이트', tag: 'blast', cost: 2.1e8, mul: 1.1e9, cd: 1.05, rad: 34, stop: .13, shake: 11, word: '쾅!', note: '붙여 놓고 잠깐 기다리면 터져요.' },
  { id: 'saw', name: '전기톱', tag: 'sharp', cost: 3.3e9, mul: 2.2e9, cd: .07, rad: 10, stop: .012, shake: 1.7, word: '지잉', note: '꾹 누르고 문지르면 계속 갈려요.' },
  { id: 'anvil', name: '모루', tag: 'blunt', cost: 6.5e10, mul: 8e11, cd: .95, rad: 30, stop: .15, shake: 13, word: '쿵!', note: '위에서 떨어져 공을 납작하게 눌러요.' },
  { id: 'bbgun', name: '비비탄 기관총', tag: 'rapid', cost: 1.1e12, mul: 1.2e12, cd: .06, rad: 8, stop: .008, shake: 1.3, word: '다다다', note: '꾹 누르면 비비탄이 쏟아져요.' },
  { id: 'thunder', name: '번개망치', tag: 'blast', cost: 2.4e13, mul: 4.8e14, cd: .8, rad: 30, stop: .14, shake: 12, word: '번쩍!', note: '내려치면 번개가 껍질을 타고 번져요.' },
  { id: 'meteor', name: '운석', tag: 'blast', cost: 5.2e14, mul: 3.7e16, cd: 2.3, rad: 60, stop: .22, shake: 20, word: '콰광!', note: '가게 지붕이 남아날지 모르겠어요.' }
];

// 껍질 재질. ramp는 어두운 쪽부터 밝은 쪽
const MATERIALS = [
  { id: 'wax', name: '왁스', weak: 'blunt', ramps: [['#a63a68', '#d2588a', '#f283a9', '#ffb0c6', '#ffd6df'], ['#2b7f86', '#3eaaa6', '#6fd3c0', '#a5ecd6', '#d8fbec'], ['#b57a1e', '#e0a52f', '#f8cc4e', '#ffe488', '#fff6cd'], ['#5c4bab', '#7e6bd0', '#a594ec', '#c9bdfa', '#e9e3ff'], ['#2a66a8', '#3f8fd0', '#6cb9ec', '#a3daf8', '#d6f1ff']], wall: '#2f8f86', wall2: '#277b74', motif: 0 },
  { id: 'choco', name: '초코 코팅', weak: 'rapid', ramps: [['#3a1a18', '#54281f', '#743a29', '#96533a', '#c08a63'], ['#8a5a3c', '#b07a52', '#d6a477', '#ecc79c', '#fbe6c8'], ['#7c2f4f', '#a8476c', '#cf6d8e', '#eb9bb2', '#fbcdd7']], wall: '#b9713f', wall2: '#a36035', motif: 1 },
  { id: 'sugar', name: '탕후루 설탕', weak: 'sharp', glass: .46, ramps: [['#8f1230', '#c21f3c', '#ee3d4f', '#ff7b7b', '#ffd9d0'], ['#9b3b10', '#d15f17', '#f68b2a', '#ffb964', '#ffe9c0'], ['#6a1d4f', '#9c2f6c', '#d0568f', '#f597b9', '#ffe0ea']], wall: '#3b3f86', wall2: '#333675', motif: 2 },
  { id: 'ice', name: '얼음', weak: 'blast', glass: .3, ramps: [['#2f74ad', '#4d9fd1', '#82cbea', '#b9e8f8', '#f0fdff'], ['#4a63b8', '#6b8cd9', '#9bb9f0', '#c9dcfb', '#f4f8ff']], wall: '#4c8fb8', wall2: '#417fa6', motif: 3 },
  { id: 'ceramic', name: '도자기', weak: 'blunt', ramps: [['#8791ad', '#b3bcd2', '#d8deea', '#eef1f7', '#ffffff'], ['#4d8272', '#74ab95', '#a0cfb6', '#c8e8d5', '#ecfaf0']], wall: '#3f6a8c', wall2: '#365d7c', motif: 4 },
  { id: 'rock', name: '운석 껍질', weak: 'rapid', ramps: [['#241a33', '#3a2b4c', '#57436a', '#79618a', '#a48fb0'], ['#2c2320', '#4a3a33', '#6b564a', '#907665', '#bba28c']], wall: '#3a2b63', wall2: '#312455', motif: 5 }
];

// 껍질 속 말랑이. ramp 그림자 → 하이라이트
const SQUISH = [
  { id: 'mochi', name: '찹쌀떡', mat: 0, ramp: ['#b9a9c4', '#dcd2e6', '#f7f2fb', '#ffffff'], mouth: 'm_smile', cheek: '#ff9fbb' },
  { id: 'chick', name: '병아리', mat: 0, ramp: ['#c98a1c', '#f2b02e', '#ffe05c', '#fff5c4'], mouth: 'm_beak', top: 't_chick', cheek: '#ff9c40' },
  { id: 'pudding', name: '푸딩', mat: 1, ramp: ['#cf8f2c', '#f2b84a', '#ffdf7a', '#fff5c4'], mouth: 'm_smile', top: 't_pudding', cheek: '#ff9c40', paint: 'caramel' },
  { id: 'bear', name: '곰돌이', mat: 1, ramp: ['#6d3826', '#94552f', '#bd7843', '#dca06a'], mouth: 'm_muzzle', top: 't_bear', pair: 27, cheek: '#ef8f7e', paint: 'muzzle' },
  { id: 'berry', name: '딸기', mat: 2, ramp: ['#a51c40', '#d93049', '#ff5060', '#ff9a96'], mouth: 'm_smile', top: 't_berry', cheek: '#ffb0a8', paint: 'seeds' },
  { id: 'peach', name: '복숭아', mat: 2, ramp: ['#dd6a86', '#f79bad', '#ffc4c6', '#ffe9df'], mouth: 'm_open', top: 't_peach', cheek: '#ef628e', paint: 'crease' },
  { id: 'penguin', name: '펭귄', mat: 3, ramp: ['#1c3573', '#2461b3', '#3b86d6', '#8fc6f5'], mouth: 'm_beak', top: 't_penguin', cheek: '#ffb0c6', paint: 'belly' },
  { id: 'bunny', name: '눈토끼', mat: 3, ramp: ['#8f9fc4', '#c2cee6', '#eef3fb', '#ffffff'], mouth: 'm_smile', top: 't_bunny', pair: 15, cheek: '#8ae7f2' },
  { id: 'cat', name: '치즈냥', mat: 4, ramp: ['#b5521b', '#e5822d', '#ffac4f', '#ffd596'], mouth: 'm_cat', top: 't_cat', pair: 21, cheek: '#ff9fbb', paint: 'stripes' },
  { id: 'frog', name: '개구리', mat: 4, ramp: ['#2c7d48', '#55b84e', '#97e455', '#d3f99a'], mouth: 'm_frog', top: 't_frog', pair: 18, cheek: '#ff9fbb', paint: 'tummy' },
  { id: 'octo', name: '우주문어', mat: 5, ramp: ['#5a3a9c', '#8a62d4', '#c09bf3', '#e9d6ff'], mouth: 'm_octo', legs: 't_octo', cheek: '#ef628e', paint: 'dots' },
  { id: 'star', name: '별사탕', mat: 5, ramp: ['#cf8a16', '#f5bd2e', '#ffe873', '#fffbe0'], mouth: 'm_open', top: 't_star', cheek: '#ff9c40', paint: 'sparkle' }
];

// ───────── 초월 ─────────
// 운석까지 산 뒤 온기로 여는 별자리. 별 하나마다 그 무기 피해 ×STAR_UP, 모든 무기 피해 ×STAR_ALL, 녹일 때 얻는 온기 +STAR_HEAT
const STAR_COST = [45, 80, 130, 210, 320], STAR_UP = 2.5, STAR_ALL = 1.12, STAR_HEAT = .08, CORE = 1.5;
// SKILL은 전용 기술이 평소 피해에 보태는 몫. 별 0개부터 5개까지
const starMul = l => l ? 4 * Math.pow(STAR_UP, l - 1) : 1, SKILL = [0, .6, .8, 1.05, 1.35, 1.7];
// even 무엇을 초월해도 운석급이 되게 맞춘 배수, every 기운이 차기까지 때리는 횟수(빨리 휘두르면 그만큼 늘어난다), per 그 사이 평소 타격의 양, n 별마다 몇 번 나눠 때리는지
// hit 기술이 꽂힐 때의 손맛(WEAPONS와 같은 칸), col 대표 색 밝은 쪽부터
const STARS = [
  { name: '신의 손가락', even: 1.85e15, every: 12, per: 24, n: [1, 1, 2, 2, 3], hit: { rad: 34, stop: .15, shake: 12, cd: .6, word: '콕!' }, col: ['#ffffff', '#fff5c4', '#ffe05c'], note: '기운이 차면 하늘에서 거대한 손가락이 내려와요.' },
  { name: '100톤 뿅망치', even: 8e13, every: 5, per: 8, n: [1, 1, 2, 2, 3], hit: { rad: 36, stop: .16, shake: 13, cd: .6, word: '뿌웅!' }, col: ['#ffffff', '#ff9fbb', '#ff5060'], note: '기운이 차면 공을 납작하게 눌렀다가 튕겨 올려요.' },
  { name: '백호 펀치', even: 3.7e12, every: 6, per: 24, n: [3, 3, 4, 4, 5], hit: { rad: 9, line: 1, stop: .045, shake: 6, cd: .3, word: '크앙!' }, col: ['#ffffff', '#8ae7f2', '#38a8da'], note: '기운이 차면 호랑이 발톱이 공을 길게 찢어요.' },
  { name: '은하 배트', even: 1.2e11, every: 4, per: 9.2, n: [3, 4, 5, 6, 7], hit: { rad: 22, stop: .05, shake: 7, cd: .3, word: '퉁!' }, col: ['#ffffff', '#c09bf3', '#ff9fbb'], note: '기운이 차면 공이 벽 사이를 튕기며 부서져요.' },
  { name: '월광검', even: 6e9, every: 4, per: 6.4, n: [5, 6, 7, 8, 9], hit: { rad: 8, line: 1, stop: .03, shake: 5, cd: .3, word: '서걱!' }, col: ['#ffffff', '#8ae7f2', '#7d50c8'], note: '기운이 차면 시간을 멈추고 한꺼번에 베어요.' },
  { name: '태양 프라이팬', even: 3e8, every: 1, per: 1.74, n: [2, 3, 3, 4, 4], hit: { rad: 40, stop: .03, shake: 4, cd: .3, word: '땡!' }, col: ['#ffffff', '#ffe05c', '#ff9c40'], note: '칠 때마다 징처럼 울려서 껍질이 계속 떨어져요.' },
  { name: '불꽃놀이 다발', even: 8.9e6, every: 1, per: 1.9, n: [3, 4, 5, 6, 7], hit: { rad: 20, stop: .03, shake: 6, cd: .3, word: '펑!' }, col: ['#ffffff', '#ff5060', '#97e455'], note: '터질 때마다 축포가 줄줄이 날아와 박혀요.' },
  { name: '플라스마 톱', even: 4.9e5, every: 18, per: 36, n: [1, 1, 2, 2, 3], hit: { rad: 12, line: 1, stop: .07, shake: 9, cd: .4, word: '촤악!' }, col: ['#ffffff', '#ff9fbb', '#ef628e'], note: '기운이 차면 광선이 공을 통째로 꿰뚫어요.' },
  { name: '블랙홀 모루', even: 2.3e4, every: 1, per: 1.6, n: [1, 1, 1, 1, 1], hit: { rad: 44, stop: .12, shake: 12, cd: .6, word: '쿠웅!' }, col: ['#e9d6ff', '#c09bf3', '#7d50c8'], note: '블랙홀이 흩어진 파편을 빨아들였다가 터져요.' },
  { name: '별사탕 기관총', even: 500, every: 24, per: 48, n: [5, 6, 7, 8, 10], hit: { rad: 13, stop: .018, shake: 3, cd: .2, word: '펑!' }, col: ['#ffffff', '#ffe05c', '#ff9fbb'], note: '기운이 차면 별사탕이 한꺼번에 날아가 박혀요.' },
  { name: '뇌신의 망치', even: 29, every: 1, per: 1.75, n: [3, 4, 5, 6, 7], hit: { rad: 18, stop: .03, shake: 6, cd: .3, word: '번쩍!' }, col: ['#ffffff', '#ffe05c', '#8ae7f2'], note: '먹구름이 공을 따라다니며 벼락을 떨어뜨려요.' },
  { name: '떨어지는 토성', even: 1, every: 1, per: 1.9, n: [1, 1, 1, 1, 1], hit: { rad: 70, stop: .2, shake: 20, cd: 1, word: '콰광!' }, col: ['#ffffff', '#ffe9b8', '#ff9c40'], note: '부딪친 자리가 쪼그라들었다가 초신성으로 터져요.' }
];

// ───────── 특성나무 ─────────
// 줄기는 무기 열둘, 짝수 무기의 왼쪽으로는 손맛 가지, 홀수 무기의 오른쪽으로는 살림과 조수 가지가 뻗는다.
// 땅속 뿌리는 온기로 키우고 녹여도 남는다. x, y 한 칸은 30픽셀이고 위쪽이 음수.
// 단련 5단에서 각성(×1.5), 10단에서 황금 무기(×1.5)가 된다. 건너뛰고 조각을 모아 다음 무기를 사도 된다
const HOT = .25, RICH = .15, FORGE_AT = 5, forge = l => (1 + .3 * l) * (l >= FORGE_AT ? 1.5 : 1) * (l >= 10 ? 1.5 : 1);
const NODES = [], NODE = {};
{
  const add = (id, x, y, from, o) => { const n = { id, x, y, from, max: 1, grow: 1, kind: 'stat', ...o }; NODES.push(n); NODE[id] = n; };
  const pct = v => +(v * 100).toFixed(1) + '%', x1 = v => '×' + (v >= 100 ? Math.round(v) : +v.toFixed(v < 10 ? 2 : 1));
  const C = WEAPONS.map((w, i) => i ? w.cost : WEAPONS[1].cost / 10), X = [0, .25, -.2, .2, -.25, .2, -.15, .25, -.2, .2, -.2, 0], Y = i => +(-2.4 * i).toFixed(2);
  const LV = ['손가락 단련', '뿅 소리 키우기', '젤리 굳히기', '배트 길들이기', '칼 갈기', '팬 담금질', '화약 채우기', '톱날 세우기', '쇳덩이 덧대기', '탄창 늘리기', '번개 모으기', '운석 키우기'];
  // 무기마다 손맛이 바뀌는 특성 둘. a는 한 번에, b는 세 단계
  const TRAIT = [
    ['두 손가락', 'x_two', '한 번 누르면 두 번 콕콕 찔러요.', '긴 손톱', 'x_nail', '손가락의 급소 확률이 올라요.', l => '+' + l * 10 + '%p'],
    ['왕뿅망치', 'x_bigp', '망치가 두 배로 커져요. 피해 ×1.6, 더 넓게 깨져요.', '뿅뿅뿅', 'x_bounce', '튕겨 올랐다가 한 번 더 때릴 때가 있어요.', l => '확률 ' + [0, 30, 45, 60][l] + '%'],
    ['냥냥러시', 'x_rush', '두 번 치던 펀치가 네 번이 돼요.', '숨긴 발톱', 'x_claw', '칼날에 약한 껍질에도 강해지고, 급소를 더 세게 할퀴어요.', l => '급소 세기 +' + l],
    ['홈런', 'x_homer', '열 번째 스윙마다 피해 여섯 배로 날려 버려요.', '풀스윙', 'x_swing', '콤보가 30을 넘으면 배트가 더 세져요.', l => '피해 +' + l * 25 + '%'],
    ['십자 베기', 'x_cross', '한 박자 뒤에 반대로 한 번 더 베어요.', '발도', 'x_draw', '카타나의 급소가 훨씬 아파요.', l => '급소 세기 +' + l * 2],
    ['달군 프라이팬', 'x_burn', '맞은 공이 3초 동안 지글지글 녹아요.', '앞뒤로 땡', 'x_flip', '반대편에서 한 번 더 때릴 때가 있어요.', l => '확률 ' + l * 25 + '%'],
    ['다발 묶음', 'x_bundle', '큰 폭발 뒤에 작은 폭발이 세 번 따라와요.', '짧은 심지', 'x_fuse', '더 빨리 터지고 더 자주 던져요.', l => '간격 -' + l * 14 + '%'],
    ['과열', 'x_heat', '계속 갈수록 톱날이 달아올라 최대 2.5배까지 세져요.', '톱밥 모으기', 'x_dust', '전기톱으로 부수면 조각이 더 나와요.', l => '조각 +' + l * 30 + '%'],
    ['두 번 쿵', 'x_twice', '튕겨 올랐다가 한 번 더 내려앉아요.', '더 무겁게', 'x_weight', '공에 남은 체력만큼 더 아파요. 한 방의 1.5배까지요.', l => '남은 체력의 ' + l * 4 + '%'],
    ['쌍권총', 'x_dual', '양쪽에서 두 줄기로 쏟아부어요.', '은구슬', 'x_silver', '기관총의 급소 확률이 올라요.', l => '+' + l * 8 + '%p'],
    ['연쇄 번개', 'x_chain', '번개가 껍질을 타고 세 번 더 튀어요.', '과전압', 'x_volt', '때릴 때마다 피버 게이지를 채워요.', l => '한 방에 +' + l * 4 + '%'],
    ['유성우', 'x_rain', '큰 운석 뒤로 작은 운석 셋이 쏟아져요.', '크레이터', 'x_crater', '넘친 피해가 다음 공까지 이어져요.', l => '넘친 피해의 ' + l * 20 + '%']
  ];
  WEAPONS.forEach((w, i) => {
    const sd = i & 1 ? 1 : -1, t = TRAIT[i];
    add('w' + i, X[i], Y(i), i ? ['w' + (i - 1)] : [], { kind: 'weapon', w: i, name: w.name, note: w.note, base: w.cost });
    add('d' + i, X[i] + 1.45 * sd, Y(i) + .05, ['w' + i], { kind: 'forge', w: i, icon: 'x_forge', name: LV[i], note: `${FORGE_AT}단에 각성, 10단에 황금 무기가 돼요. 다른 무기도 3%씩 세져요.`, max: 10, era: i, k: .55, grow: 1.6, show: l => '피해 ' + x1(forge(l)) });
    add('a' + i, X[i] - 1.45 * sd, Y(i) + .05, ['w' + i], { kind: 'trait', w: i, icon: t[1], name: t[0], note: t[2], era: i, k: 3 });
    add('b' + i, X[i] - 1.5 * sd, Y(i) - 1.12, ['a' + i], { kind: 'trait', w: i, icon: t[4], name: t[3], note: t[5], max: 3, era: i, k: 4, grow: 3, show: t[6] });
  });
  const st = (id, x, y, from, icon, name, note, max, era, k, grow, show, o) => add(id, x, y, [from], { icon, name, note, max, era, k, grow, show, ...o });
  // 왼쪽: 손맛
  st('pow1', -2.8, -.25, 'd0', 'i_power', '손힘', '모든 피해가 세져요.', 10, 0, .9, 1.55, l => '피해 ' + x1(1 + .5 * l));
  st('crit1', -4, -.95, 'pow1', 'i_eye', '급소 눈', '급소가 터질 확률이 올라요.', 10, 0, 4, 1.6, l => pct(.05 + .015 * l));
  st('spot', -5.15, -1.75, 'crit1', 'i_lens', '돋보기', '반짝이는 점이 커지고, 맞히면 더 아파요.', 5, 0, 14, 2.2, l => '점 피해 ' + x1(1 + .4 * l));
  st('first', -2.95, -1.6, 'pow1', 'i_first', '첫인상', '새 공에 먹이는 첫 타가 세져요.', 5, 0, 9, 2.1, l => '첫 타 ' + x1(1 + l));
  st('speed1', -2.8, -5, 'd2', 'i_fast', '빠른 손', '무기를 더 빨리 휘둘러요.', 8, 2, 2.4, 1.9, l => '속도 ' + x1(1 / Math.pow(.96, l)));
  st('combo1', -4.05, -4.55, 'speed1', 'i_combo', '콤보 근성', '콤보가 쌓일 때마다 피해가 붙어요.', 10, 2, 2.2, 1.7, l => '콤보당 +' + (.4 + .15 * l).toFixed(2) + '%');
  st('comboT', -5.15, -5.35, 'combo1', 'i_clock', '끈기', '콤보가 더 천천히 끊겨요.', 5, 2, 4.5, 2.2, l => (2.2 + .5 * l).toFixed(1) + '초');
  st('pow2', -3.35, -6.2, 'speed1', 'i_grip', '악력기', '모든 피해가 세져요.', 10, 2, 3, 1.65, l => '피해 ' + x1(1 + .5 * l));
  st('critd1', -2.8, -9.8, 'd4', 'i_burst', '급소 한 방', '급소가 터졌을 때 더 아파요.', 10, 4, 1.4, 1.7, l => '급소 ' + x1(3 + .4 * l));
  st('boss', -4.05, -9.25, 'critd1', 'i_crown', '왕 사냥꾼', '왕왁뿌볼에 주는 피해가 커져요.', 10, 4, 1.8, 1.7, l => '왕 피해 ' + x1(1 + .2 * l));
  st('pow3', -3.35, -11, 'critd1', 'i_power', '쇠주먹', '모든 피해가 세져요.', 10, 4, 3, 1.65, l => '피해 ' + x1(1 + .5 * l), { swap: 'steel' });
  st('ccap', -5.1, -10.1, 'boss', 'i_cap', '한계 돌파', '콤보 추가 피해가 더 높이 쌓여요.', 5, 4, 8, 2.5, l => 100 + 50 * l + '콤보까지');
  st('feverx', -2.8, -14.6, 'd6', 'i_heat', '불타는 피버', '피버 동안 피해와 조각이 더 커져요.', 5, 6, 1.6, 2.3, l => '피버 ' + x1(2 + .3 * l));
  st('crit2', -4.05, -14.05, 'feverx', 'i_eye', '매의 눈', '급소가 터질 확률이 더 올라요.', 10, 6, 1.9, 1.75, l => '+' + 2 * l + '%p', { swap: 'gold' });
  st('speed2', -3.4, -15.85, 'feverx', 'i_fast', '잔상', '손이 안 보일 만큼 빨라져요.', 8, 6, 4.5, 2.1, l => '속도 ' + x1(1 / Math.pow(.96, l)), { swap: 'gold' });
  st('pow4', -2.8, -19.4, 'd8', 'i_power', '황금 주먹', '모든 피해가 세져요.', 10, 8, 1.6, 1.7, l => '피해 ' + x1(1 + .5 * l), { swap: 'gold' });
  st('critd2', -4.05, -18.9, 'pow4', 'i_burst', '회심의 한 방', '급소가 터졌을 때 훨씬 아파요.', 10, 8, 2.4, 1.75, l => '급소 +' + (.6 * l).toFixed(1), { swap: 'gold' });
  st('powE', -2.8, -24.2, 'd10', 'i_power', '끝없는 손힘', '몇 번이고 계속 세져요.', 1e6, 10, 2, 2.1, l => '피해 ' + x1(Math.pow(1.3, l)), { swap: 'gold', inf: 1 });
  st('critE', -4.05, -24.75, 'powE', 'i_burst', '끝없는 급소', '급소가 계속 아파져요.', 1e6, 10, 4, 2.3, l => '급소 +' + (.8 * l).toFixed(1), { swap: 'gold', inf: 1 });
  // 오른쪽: 살림
  st('bag1', 2.8, -2.65, 'd1', 'i_bag', '조각 주머니', '부순 껍질에서 조각이 더 나와요.', 10, 1, 1.3, 1.7, l => '조각 ' + x1(1 + .2 * l));
  st('fev1', 2.8, -7.4, 'd3', 'i_gauge', '피버 예열', '피버 게이지가 빨리 차요.', 8, 3, 1.5, 1.9, l => '게이지 ' + x1(1 + .12 * l));
  st('nap', 3.35, -8.65, 'fev1', 'i_nap', '낮잠 가게', '자리를 비운 사이 더 많이 모아요.', 5, 3, 2, 2.6, l => '평소의 ' + (15 + 5 * l) + '%');
  st('bag2', 2.8, -12.2, 'd5', 'i_bag', '큰 자루', '조각이 더 나와요.', 10, 5, 1.5, 1.75, l => '조각 ' + x1(1 + .2 * l), { swap: 'mint' });
  st('cheer1', 3.35, -13.45, 'bag2', 'i_paw', '말랑 응원', '조수들이 더 세게 들이받아요.', 10, 5, 2, 1.7, l => '조수 ' + x1(1 + .1 * l));
  st('gold1', 2.8, -17, 'd7', 'i_shard', '황금 코', '황금 왁뿌볼이 더 자주 나와요.', 5, 7, 1.5, 2.4, l => '+' + l + '%p', { swap: 'gold' });
  st('tip', 3.35, -18.25, 'gold1', 'i_gift', '왕의 팁', '왕왁뿌볼이 조각을 더 줘요.', 8, 7, 1.9, 1.9, l => '왕 조각 ' + x1(1 + .25 * l));
  st('bag3', 2.8, -21.8, 'd9', 'i_bag', '보물 창고', '조각이 더 나와요.', 10, 9, 1.5, 1.75, l => '조각 ' + x1(1 + .2 * l), { swap: 'gold' });
  st('cheer2', 3.35, -23.05, 'bag3', 'i_paw', '말랑 합창', '조수들이 더 세게 들이받아요.', 10, 9, 2, 1.75, l => '조수 ' + x1(1 + .1 * l), { swap: 'gold' });
  st('bagE', 2.8, -26.6, 'd11', 'i_bag', '끝없는 주머니', '조각이 계속 늘어요.', 1e6, 11, 1.7, 2.3, l => '조각 ' + x1(Math.pow(1.15, l)), { swap: 'gold', inf: 1 });
  st('cheerE', 3.35, -27.85, 'bagE', 'i_paw', '끝없는 응원', '조수가 계속 세져요.', 1e6, 11, 2.5, 2.1, l => '조수 ' + x1(Math.pow(1.3, l)), { swap: 'gold', inf: 1 });
  // 오른쪽 바깥: 구출한 말랑이가 조수로 매달린다
  const HY = [-2, -2.75, -6.8, -7.55, -11.6, -12.35, -16.4, -17.15, -21.2, -21.95, -26, -26.75], HF = ['bag1', 'h0', 'fev1', 'h2', 'bag2', 'h4', 'gold1', 'h6', 'bag3', 'h8', 'bagE', 'h10'];
  SQUISH.forEach((q, i) => add('h' + i, i & 1 ? 5.15 : 4.05, HY[i], [HF[i]], { kind: 'pal', q: i, icon: 's_' + q.id, name: q.name, note: '내가 가진 가장 센 무기의 힘을 빌려 들이받아요.', max: 10, era: i | 1, k: i & 1 ? 1.6 : .7, grow: 1.6 }));
  // 땅속: 온기로 키우는 뿌리
  const rt = (id, x, y, from, icon, name, note, max, cost, show) => add(id, x, y, [from], { kind: 'root', icon, name, note, max, cost, show, heat: 1 });
  add('melt', 0, 1.85, ['w0'], { kind: 'melt', icon: 'i_melt', name: '녹이기', note: '가게의 왁스를 몽땅 녹여 온기로 바꿔요.' });
  rt('hot', -1.45, 2.75, 'melt', 'i_power', '뜨거운 손', '모든 피해가 커져요.', 1e6, l => l + 1, l => '피해 ' + x1(1 + HOT * l));
  rt('rich', 1.45, 2.75, 'melt', 'i_bag', '녹인 왁스 재활용', '얻는 조각이 늘어요.', 1e6, l => l + 1, l => '조각 ' + x1(1 + RICH * l));
  rt('long', -2.75, 2.2, 'hot', 'i_combo', '식지 않는 피버', '피버가 길어져요.', 10, l => 2 + l * 2, l => 8 + l + '초');
  rt('gold', 2.75, 2.2, 'rich', 'i_shard', '황금 예감', '황금 왁뿌볼이 더 자주 나와요.', 12, l => 2 + l * 2, l => 3 + l + '%');
  rt('head', 0, 3.55, 'melt', 'i_fast', '단골 지름길', '녹인 뒤 더 높은 단계에서 시작해요.', 20, l => 3 + l * 3, l => 1 + l * 3 + '단계부터');
  rt('seed', 1.45, 4.1, 'head', 'i_seed', '씨앗 주머니', '녹인 뒤 조각을 조금 갖고 시작해요.', 9, l => 2 + l * 2, l => { const n = l ? 200 * Math.pow(8, l - 1) : 0; return '조각 ' + (n < 1e4 ? n : n < 1e8 ? Math.round(n / 1e4) + '만' : +(n / 1e8).toFixed(1) + '억') + '개'; });
  // 밤하늘: 운석까지 산 뒤 온기로 무기를 초월한다. 열두 별이 둥글게 모여 왁뿌볼 자리가 된다
  WEAPONS.forEach((w, i) => { const a = i * Math.PI / 6, S = STARS[i]; add('t' + i, +(3.05 * Math.sin(a)).toFixed(2), +(-32.9 + 3.7 * Math.cos(a)).toFixed(2), ['w11'], { kind: 'star', w: i, name: S.name, note: S.note, max: 5, cost: l => STAR_COST[l], show: l => '피해 ' + x1(starMul(l)), heat: 1 }); });
  add('core', 0, -32.9, WEAPONS.map((_, i) => 't' + i), { kind: 'core', icon: 'i_core', name: '왁뿌볼 자리', note: '모든 피해가 끝없이 세져요.', max: 1e6, cost: l => Math.round(200 * Math.pow(1.35, l)), show: l => '피해 ' + x1(Math.pow(CORE, l)), heat: 1, inf: 1 });
}
for (const n of NODES) if (n.k) n.base = n.k * (n.era ? WEAPONS[n.era].cost : WEAPONS[1].cost / 10);
const WARM = ['hot', 'rich', 'gold', 'long', 'head', 'seed'];

const PER_STAGE = 6, PER_MAT = 5, MELT_AT = 30; // 한 단계 공 여섯(마지막은 왕왁뿌볼), 재질 하나에 다섯 단계, 녹이기는 30단계부터
const Eco = {
  hp: (s, boss) => 13 * Math.pow(2.1, s - 1) * Math.pow(1 + .47 * (s - 1), 1.62) * (boss ? 3.5 : 1),
  reward: (s, boss) => 5.8 * Math.pow(1.55, s - 1) * (boss ? 4 : 1),
  matOf: s => Math.floor((s - 1) / PER_MAT) % MATERIALS.length,
  // 값은 화면에 보이는 자리에서 올린다. 가진 조각은 내려서 보이므로, 두 숫자가 같으면 꼭 살 수 있다
  ncost: (n, l) => { const c = n.cost ? n.cost(l) : n.base * Math.pow(n.grow, l), p = c < 1e4 ? 1 : Math.pow(10, Math.floor(Math.log10(c)) - 2); return Math.ceil(c / p - 1e-9) * p; },
  // 말랑이 한 마리가 가장 센 무기의 기본 힘에서 빌리는 몫. l 레벨, n 구출한 횟수
  share: (l, n) => l ? .05 * (1 + .2 * (l - 1)) * (1 + .005 * Math.min(n, 100)) : 0,
  heat: best => best < MELT_AT ? 0 : Math.floor(Math.pow((best - 24) / 3, 1.55))
};

// 찍은 특성(L: id → 레벨)을 게임에서 쓰는 수치로 모은다
function statsOf(L) {
  const A = (id, k) => 1 + k * L(id), all = WEAPONS.map((_, i) => L('d' + i)), forged = all.reduce((a, b) => a + b, 0), star = WEAPONS.map((_, i) => L('t' + i)), stars = star.reduce((a, b) => a + b, 0);
  return {
    dmg: A('pow1', .5) * A('pow2', .5) * A('pow3', .5) * A('pow4', .5) * Math.pow(1.3, L('powE')) * A('hot', HOT) * Math.pow(STAR_ALL, stars) * Math.pow(CORE, L('core')),
    w: WEAPONS.map((_, i) => forge(all[i]) * (1 + .03 * (forged - all[i])) * (i === 1 && L('a1') ? 1.6 : 1) * (star[i] ? STARS[i].even * starMul(star[i]) : 1)),
    star, stars, warm: 1 + STAR_HEAT * stars,
    wcrit: WEAPONS.map((_, i) => i === 0 ? .1 * L('b0') : i === 9 ? .08 * L('b9') : 0), wcx: WEAPONS.map((_, i) => i === 2 ? L('b2') : i === 4 ? 2 * L('b4') : 0),
    crit: .05 + .015 * L('crit1') + .02 * L('crit2'), cx: 3 + .4 * L('critd1') + .6 * L('critd2') + .8 * L('critE'), spot: A('spot', .4), spotR: L('spot') * 1.2, first: 1 + L('first'),
    speed: Math.pow(.96, L('speed1') + L('speed2')), cd: WEAPONS.map((_, i) => i === 6 ? 1 - .14 * L('b6') : 1),
    combo: .004 + .0015 * L('combo1'), comboCap: 100 + 50 * L('ccap'), comboT: 2.2 + .5 * L('comboT'), boss: A('boss', .2),
    gauge: A('fev1', .12), feverX: 2 + .3 * L('feverx'), feverT: 8 + L('long'),
    bag: A('bag1', .2) * A('bag2', .2) * A('bag3', .2) * Math.pow(1.15, L('bagE')) * A('rich', RICH), tip: A('tip', .25), goldP: (3 + L('gold') + L('gold1')) / 100, nap: .15 + .05 * L('nap'),
    cheer: A('cheer1', .1) * A('cheer2', .1) * Math.pow(1.3, L('cheerE')), head: 1 + 3 * L('head'), seed: L('seed') ? 200 * Math.pow(8, L('seed') - 1) : 0
  };
}
// 무기의 초당 피해. raw는 조수가 빌려 가는 기본 힘, 아니면 특성과 급소의 기대값까지
function dpsOf(i, X, L, raw) {
  const w = WEAPONS[i], a = L('a' + i), b = L('b' + i), one = X.dmg * X.w[i] * w.mul * (w.hits || 1) / ((w.hold || w.cd) * X.speed * X.cd[i]); if (raw) return one;
  return one * [1 + a, 1 + [0, .3, .45, .6][b], 1 + a, (1 + .5 * a) * (1 + .18 * b), 1 + .6 * a, (1 + .2 * a) * (1 + .15 * b), 1 + .9 * a, 1 + a, 1 + .6 * a, 1 + a, 1 + .75 * a, 1 + .9 * a][i] * (1 + Math.min(1, X.crit + X.wcrit[i]) * (X.cx + X.wcx[i] - 1)) * (1 + SKILL[X.star[i]]);
}
// 나무로 바뀌기 전 저장(v1)에서 강화에 쓴 조각을 모두 돌려준다
function refundV1(o) {
  const sum = (b, g, n) => { let t = 0; for (let i = 0; i < Math.min(n || 0, 2000); i++) t += b * Math.pow(g, i); return t; }, U = { power: [10, 1.16], crit: [120, 1.42], critd: [260, 1.38], bag: [90, 1.5], speed: [400, 1.9], combo: [700, 1.75], friend: [900, 1.6] }; let t = 0;
  for (const k in U) t += sum(...U[k], o.u && o.u[k]); [30, 45, 420, 3.6e3, 3e4, 2.4e5, 1.9e6, 1.5e7, 1.25e8, 1e9, 8e9, 7e10].forEach((up, i) => { t += sum(up, 1.55, (o.w && o.w[i] || 0) - 1); }); [30, 160, 1.3e3, 1.1e4, 9e4, 7e5, 5.5e6, 4.5e7, 3.6e8, 3e9, 2.4e10, 2e11].forEach((c, i) => { t += sum(c, 1.5, o.s && o.s[i]); }); return Number.isFinite(t) ? t : 0;
}
if (typeof module !== 'undefined') module.exports = { WEAPONS, MATERIALS, SQUISH, NODES, NODE, WARM, Eco, PER_STAGE, PER_MAT, MELT_AT, TAGS, FORGE_AT, STARS, STAR_COST, SKILL, starMul, statsOf, dpsOf, refundV1 };
