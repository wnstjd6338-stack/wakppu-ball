// 왁뿌상회 장부: 무기, 재질, 말랑이, 강화 값과 공식
const TAGS = { blunt: '둔기', sharp: '칼날', rapid: '연타', blast: '폭발' };

// mul 한 방 세기, cd 다음 공격까지(초), rad 깨지는 범위(픽셀), stop 멈칫(초), shake 흔들림
const WEAPONS = [
  { id: 'finger', name: '손가락', tag: 'rapid', cost: 0, up: 30, mul: 1, cd: .1, hold: .2, rad: 8, stop: .022, shake: 1, word: '톡!', note: '콕콕 찌르면 껍질에 잔금이 가요.' },
  { id: 'pyong', name: '뿅망치', tag: 'blunt', cost: 40, up: 45, mul: 3.2, cd: .2, rad: 13, stop: .04, shake: 2, word: '뿅!', note: '뿅 소리로 때리는 장난감 망치예요.' },
  { id: 'paw', name: '냥냥펀치', tag: 'rapid', cost: 550, up: 420, mul: 2.9, cd: .18, hits: 2, rad: 11, stop: .025, shake: 1.6, word: '냥!', note: '앞발 두 번이 한 번처럼 들어가요.' },
  { id: 'bat', name: '나무 배트', tag: 'blunt', cost: 6e3, up: 3.6e3, mul: 24, cd: .34, rad: 17, stop: .075, shake: 4.5, word: '딱!', note: '정통으로 맞으면 공이 옆으로 밀려요.' },
  { id: 'katana', name: '카타나', tag: 'sharp', cost: 5e4, up: 3e4, mul: 58, cd: .38, rad: 8, line: 1, stop: .09, shake: 4, word: '서걱!', note: '한 줄로 벤 다음, 한 박자 뒤에 갈라져요.' },
  { id: 'pan', name: '프라이팬', tag: 'blunt', cost: 4e5, up: 2.4e5, mul: 145, cd: .44, rad: 25, stop: .1, shake: 6, word: '땡!', note: '넓은 바닥으로 한 면을 통째로 때려요.' },
  { id: 'dynamite', name: '다이너마이트', tag: 'blast', cost: 3.2e6, up: 1.9e6, mul: 800, cd: 1.05, rad: 34, stop: .13, shake: 11, word: '쾅!', note: '붙여 놓고 잠깐 기다리면 터져요.' },
  { id: 'saw', name: '전기톱', tag: 'sharp', cost: 2.6e7, up: 1.5e7, mul: 115, cd: .07, rad: 10, stop: .012, shake: 1.7, word: '지잉', note: '꾹 누르고 문지르면 계속 갈려요.' },
  { id: 'anvil', name: '모루', tag: 'blunt', cost: 2.1e8, up: 1.25e8, mul: 3.6e3, cd: .95, rad: 30, stop: .15, shake: 13, word: '쿵!', note: '위에서 떨어져 공을 납작하게 눌러요.' },
  { id: 'bbgun', name: '비비탄 기관총', tag: 'rapid', cost: 1.7e9, up: 1e9, mul: 500, cd: .06, rad: 8, stop: .008, shake: 1.3, word: '다다다', note: '꾹 누르면 비비탄이 쏟아져요.' },
  { id: 'thunder', name: '번개망치', tag: 'blast', cost: 1.4e10, up: 8e9, mul: 1.5e4, cd: .8, rad: 30, stop: .14, shake: 12, word: '번쩍!', note: '내려치면 번개가 껍질을 타고 번져요.' },
  { id: 'meteor', name: '운석', tag: 'blast', cost: 1.2e11, up: 7e10, mul: 1e5, cd: 2.3, rad: 60, stop: .22, shake: 20, word: '콰광!', note: '가게 지붕이 남아날지 모르겠어요.' }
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
  { id: 'mochi', name: '찹쌀떡', mat: 0, dps: .6, cost: 30, ramp: ['#b9a9c4', '#dcd2e6', '#f7f2fb', '#ffffff'], mouth: 'm_smile', cheek: '#ff9fbb' },
  { id: 'chick', name: '병아리', mat: 0, dps: 1.6, cost: 160, ramp: ['#c98a1c', '#f2b02e', '#ffe05c', '#fff5c4'], mouth: 'm_beak', top: 't_chick', cheek: '#ff9c40' },
  { id: 'pudding', name: '푸딩', mat: 1, dps: 3.4, cost: 1.3e3, ramp: ['#cf8f2c', '#f2b84a', '#ffdf7a', '#fff5c4'], mouth: 'm_smile', top: 't_pudding', cheek: '#ff9c40', paint: 'caramel' },
  { id: 'bear', name: '곰돌이', mat: 1, dps: 8, cost: 1.1e4, ramp: ['#6d3826', '#94552f', '#bd7843', '#dca06a'], mouth: 'm_muzzle', top: 't_bear', pair: 27, cheek: '#ef8f7e', paint: 'muzzle' },
  { id: 'berry', name: '딸기', mat: 2, dps: 17, cost: 9e4, ramp: ['#a51c40', '#d93049', '#ff5060', '#ff9a96'], mouth: 'm_smile', top: 't_berry', cheek: '#ffb0a8', paint: 'seeds' },
  { id: 'peach', name: '복숭아', mat: 2, dps: 38, cost: 7e5, ramp: ['#dd6a86', '#f79bad', '#ffc4c6', '#ffe9df'], mouth: 'm_open', top: 't_peach', cheek: '#ef628e', paint: 'crease' },
  { id: 'penguin', name: '펭귄', mat: 3, dps: 85, cost: 5.5e6, ramp: ['#1c3573', '#2461b3', '#3b86d6', '#8fc6f5'], mouth: 'm_beak', top: 't_penguin', cheek: '#ffb0c6', paint: 'belly' },
  { id: 'bunny', name: '눈토끼', mat: 3, dps: 190, cost: 4.5e7, ramp: ['#8f9fc4', '#c2cee6', '#eef3fb', '#ffffff'], mouth: 'm_smile', top: 't_bunny', pair: 15, cheek: '#8ae7f2' },
  { id: 'cat', name: '치즈냥', mat: 4, dps: 420, cost: 3.6e8, ramp: ['#b5521b', '#e5822d', '#ffac4f', '#ffd596'], mouth: 'm_cat', top: 't_cat', pair: 21, cheek: '#ff9fbb', paint: 'stripes' },
  { id: 'frog', name: '개구리', mat: 4, dps: 950, cost: 3e9, ramp: ['#2c7d48', '#55b84e', '#97e455', '#d3f99a'], mouth: 'm_frog', top: 't_frog', pair: 18, cheek: '#ff9fbb', paint: 'tummy' },
  { id: 'octo', name: '우주문어', mat: 5, dps: 2100, cost: 2.4e10, ramp: ['#5a3a9c', '#8a62d4', '#c09bf3', '#e9d6ff'], mouth: 'm_octo', legs: 't_octo', cheek: '#ef628e', paint: 'dots' },
  { id: 'star', name: '별사탕', mat: 5, dps: 4800, cost: 2e11, ramp: ['#cf8a16', '#f5bd2e', '#ffe873', '#fffbe0'], mouth: 'm_open', top: 't_star', cheek: '#ff9c40', paint: 'sparkle' }
];

const UPGRADES = [
  { id: 'power', icon: 'i_power', name: '손힘', base: 10, grow: 1.16, max: 1e9, note: '모든 타격이 세져요. 25레벨마다 두 배.' },
  { id: 'crit', icon: 'i_eye', name: '급소 눈', base: 120, grow: 1.42, max: 45, note: '급소가 터질 확률.' },
  { id: 'critd', icon: 'i_burst', name: '급소 한 방', base: 260, grow: 1.38, max: 1e9, note: '급소가 터졌을 때의 세기.' },
  { id: 'bag', icon: 'i_bag', name: '조각 주머니', base: 90, grow: 1.5, max: 1e9, note: '부순 껍질에서 얻는 조각.' },
  { id: 'speed', icon: 'i_fast', name: '빠른 손', base: 400, grow: 1.9, max: 20, note: '무기를 다시 휘두르는 속도.' },
  { id: 'combo', icon: 'i_combo', name: '콤보 근성', base: 700, grow: 1.75, max: 30, note: '콤보가 쌓일수록 붙는 추가 피해.' },
  { id: 'friend', icon: 'i_paw', name: '말랑 응원', base: 900, grow: 1.6, max: 1e9, note: '말랑이 조수들의 몸통박치기.' }
];

const PERKS = [
  { id: 'hot', icon: 'i_power', name: '뜨거운 손', cost: l => l + 1, max: 1e9, note: l => `모든 피해 ×${1 + l}` },
  { id: 'rich', icon: 'i_bag', name: '녹인 왁스 재활용', cost: l => l + 1, max: 1e9, note: l => `얻는 조각 ×${(1 + .5 * l).toFixed(1)}` },
  { id: 'gold', icon: 'i_shard', name: '황금 예감', cost: l => 2 + l * 2, max: 12, note: l => `황금 왁뿌볼 확률 ${3 + l}%` },
  { id: 'long', icon: 'i_combo', name: '식지 않는 피버', cost: l => 2 + l * 2, max: 10, note: l => `피버 ${8 + l}초` },
  { id: 'head', icon: 'i_fast', name: '단골 지름길', cost: l => 3 + l * 3, max: 20, note: l => `${1 + l * 3}단계부터 시작` }
];

const PER_STAGE = 6; // 마지막은 왕왁뿌볼
const Eco = {
  hp: (s, boss) => 13 * Math.pow(1.63, s - 1) * Math.pow(1 + .58 * (s - 1), .55) * (boss ? 3.5 : 1),
  reward: (s, boss) => 4 * Math.pow(1.49, s - 1) * (boss ? 4 : 1),
  matOf: s => Math.floor((s - 1) / 4) % MATERIALS.length,
  power: l => (1 + l) * Math.pow(2, Math.floor(l / 25)),
  wlv: l => (1 + .2 * (l - 1)) * Math.pow(2, Math.floor(l / 10)),
  wcost: (w, l) => w.up * Math.pow(1.55, l - 1),
  ucost: (u, l) => u.base * Math.pow(u.grow, l),
  scost: (q, l) => q.cost * Math.pow(1.5, l),
  // 말랑이는 내 손힘을 빌려 때린다. l 레벨, n 구출한 횟수
  sdps: (q, l, n) => l ? q.dps * (1 + .25 * (l - 1)) * Math.pow(2, Math.floor(l / 10)) * (1 + .03 * n) : 0,
  critP: l => .05 + .01 * l, critX: l => 3 + .3 * l, bag: l => 1 + .15 * l + Math.pow(l, 1.6) * .02, speed: l => Math.pow(.97, l), combo: l => .004 + .001 * l, friend: l => 1 + .25 * l,
  heat: best => best < 20 ? 0 : Math.floor(Math.pow((best - 16) / 3, 1.55))
};
if (typeof module !== 'undefined') module.exports = { WEAPONS, MATERIALS, SQUISH, UPGRADES, PERKS, Eco, PER_STAGE, TAGS };
