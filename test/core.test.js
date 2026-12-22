import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../src/core/game.js';
import { mk, fire, starPaths, litBy, routes, strings, done } from '../src/core/sky.js';
import { emptyShell, SIZES, iroOf } from '../src/core/stars.js';
import { makeSky } from '../src/core/gen.js';
import { CREATURES, IDS } from '../src/core/creatures.js';
import { playThrough } from '../src/core/player.js';
import { masterPlan } from '../src/core/bot.js';
import { rng } from '../src/core/gen.js';

const sky = (lanterns, goals = [], o = {}) => ({ lanterns, goals, clouds: [], wind: null, ropes: [], rain: 0, drift: 0, ...o });
const shell = (list, core = 'none', size = 0) => ({ size, core, slots: Array.from({ length: SIZES[size].slots }, (_, i) => list[i] ?? null) });
const goal = (o = {}) => ({ x: 500, y: 200, rx: 40, ry: 30, need: 10, got: 0, awake: false, ...o });
const UP = { x: 200, y: 300, rot: 0 }; // 区画0の星は真上へ

test('火は糸を走り、数字は合わさって増える', () => {
  // 真上の提灯 → 右どなり → そのまた右。菊星の数字は2
  const s = sky([mk(200, 200), mk(280, 200, 'plus', { add: 3 }), mk(360, 200, 'bai', { mul: 2 })]);
  const { sky: t, lit, best } = fire(s, shell(['kiku']), UP);
  assert.equal(lit, 3); assert.ok(t.lanterns.every((l) => l.st === 2));
  const v = [2 + 1, 3 + 3]; // 1つ目は＋1、2つ目は＋3
  assert.ok(best >= v[1] * 2, `最後は倍になる（${best}）`);
});
test('fire は空を書き換えず、同じ狙いなら同じ結果', () => {
  const s = makeSky('neko', 0), copy = JSON.stringify(s), aim = { x: 500, y: 200, rot: 0.3 };
  const a = fire(s, shell(['kiku', 'kiku', 'kamuro']), aim, { log: true }), b = fire(s, shell(['kiku', 'kiku', 'kamuro']), aim, { log: true });
  assert.equal(JSON.stringify(s), copy); assert.deepEqual(a, b);
});
test('画面の予告（輪のつく提灯）と、本当に火がつく提灯が同じ', () => {
  for (const id of ['neko', 'kappa', 'tako', 'tengu']) for (let k = 0; k < 6; k++) {
    const s = makeSky(id, k), sh = shell(['kiku', 'kamuro', 'botan', 'yanagi', 'senrin', 'hachi']), aim = { x: 150 + k * 150, y: 120 + k * 40, rot: k * 0.4 };
    const want = new Set(litBy(s, starPaths(s, sh, aim)).keys());
    const log = fire(s, sh, aim, { log: true }).log, sparked = new Set(log.filter((e) => ['spark', 'hop', 'jump'].includes(e.e)).map((e) => e.to));
    const got = new Set(log.filter((e) => e.e === 'hit').map((e) => e.j));
    for (const j of got) assert.ok(want.has(j) || sparked.has(j), `${id} ${k}：予告にない提灯 ${j}`);
    for (const j of want) assert.ok(got.has(j) || log.some((e) => e.e === 'burst' && e.j === j) || log.some((e) => e.e === 'late'), `${id} ${k}：予告したのに火がつかない ${j}`);
  }
});
test('ログの最後の合計は、生き物に届いた数と同じ', () => {
  for (const id of IDS) { const s = makeSky(id, 1), r = fire(s, shell(['kiku', 'kiku', 'kamuro', 'kiku', 'kiku', 'kamuro']), { x: 550, y: 230, rot: 0 }, { log: true }); r.sky.goals.forEach((g, i) => { const e = r.log.filter((x) => x.e === 'goal' && x.g === i && x.ok).at(-1); if (e && !g.swim && !CREATURES[id].oneShot && !CREATURES[id].pair) assert.equal(e.got, g.got, id); }); }
});
test('癖：小さい数は聞こえない・大きい数で逃げる・けたの幅', () => {
  const near = () => [mk(200, 200), mk(280, 200)], G1 = (o) => goal({ x: 370, y: 200, ...o });
  assert.equal(fire(sky(near(), [G1({ min: 1000 })]), shell(['kiku']), UP).sky.goals[0].got, 0);
  assert.ok(fire(sky(near(), [G1({ need: 1e6 })]), shell(['kiku']), UP).sky.goals[0].got > 0);
  assert.equal(fire(sky(near(), [G1({ flee: 1, need: 1e6 })]), shell(['kiku']), UP).sky.goals[0].got, 0);
  assert.equal(fire(sky(near(), [G1({ max: 1, need: 1e6 })]), shell(['kiku']), UP).sky.goals[0].got, 0);
});
test('作り替える星：浮き星は提灯を足し、銀星は数字を、金星は倍率を増やす。火はつかない', () => {
  const s = sky([mk(200, 200), mk(200, 130)]);
  const u = fire(s, shell(['uki']), UP); assert.equal(u.sky.lanterns.length, 3); assert.equal(u.lit, 0);
  const g = fire(s, shell(['gin']), UP); assert.ok(g.sky.lanterns.every((l) => l.add === 6 && !l.st));
  const k = fire(s, shell(['kin']), UP); assert.equal(k.sky.lanterns[0].mul, 2); assert.equal(k.sky.lanterns[1].mul, 1);
});
test('遠芯は遠いほど大きい数字。綱はどれだけ離れても火が走る', () => {
  const far = (d, core) => fire(sky([mk(200, 300 - d)]), shell(['kiku'], core), UP).best;
  assert.ok(far(160, 'tou') > far(40, 'tou')); assert.equal(far(160, 'none'), far(40, 'none'));
  const s = sky([mk(200, 200), mk(200, 60)]); assert.equal(strings(s).length, 0);
  const t = fire(s, shell(['tsuna']), UP).sky; assert.equal(t.ropes.length, 1); assert.equal(fire(t, shell(['kiku']), UP).lit, 2);
});

test('玉づくり：持っている数より多く詰められない。芯は1つの玉にだけ入る', () => {
  let s = { ...G.newGame(), stars: { kiku: 18, kamuro: 1 }, cores: ['oi'] };
  s = G.setSlot(s, 0, 0, 'kamuro'); assert.equal(s.shells[0].slots[0], 'kamuro'); assert.equal(G.setSlot(s, 0, 1, 'kamuro'), s);
  s = G.setCore(s, 0, 'oi'); s = G.setCore(s, 1, 'oi'); assert.deepEqual(s.shells.map((x) => x.core), ['none', 'oi', 'none']);
  assert.equal(G.buyStar(s, 'kiku'), s, 'お金がないと買えない');
  const r = G.buyStar({ ...s, coins: 100 }, 'kiku'); assert.equal(r.stars.kiku, 19); assert.equal(r.coins, 88);
  const z = G.buySize({ ...s, coins: 130 }, 0); assert.equal(z.shells[0].slots.length, 8); assert.equal(z.coins, 10); assert.equal(z.shells[0].slots[0], 'kamuro');
});
test('晩：3つ打つと終わり。空の玉は打てず、残りが空なら終わる。負けても減る物はない', () => {
  let s = G.startNight({ ...G.newGame(), coins: 50 }, 'neko'); const aim = { x: 30, y: 460, rot: 0 };
  for (const t of [0, 1, 2]) { assert.ok(G.canFire(s, t)); s = G.shoot(s, t, aim).s; assert.equal(G.shoot(s, t, aim).r, null, '同じ玉は2度打てない'); }
  assert.ok(G.nightOver(s)); const e = G.endNight(s); assert.ok(e.coins >= 50); assert.equal(e.night, null); assert.equal(e.stars.kiku, 18);
  assert.notDeepEqual(G.startNight(e, 'neko').night.sky.lanterns, s.night.sky.lanterns, '次の晩は空の並びが変わる');
  let o = { ...G.newGame() }; o = G.clearShell(G.clearShell(o, 1), 2); o = G.startNight(o, 'neko'); o = G.shoot(o, 0, aim).s; assert.ok(G.nightOver(o));
});
test('龍の晩は玉を2巡打てる。起こすと贈り物は1度だけ', () => {
  const all = Object.fromEntries(IDS.filter((x) => x !== 'ryu').map((x) => [x, { times: 1, shots: 1, big: 1 }]));
  let s = G.startNight({ ...G.newGame(), awake: all }, 'ryu'); const aim = { x: 30, y: 460, rot: 0 }; for (const t of [0, 1, 2]) s = G.shoot(s, t, aim).s;
  assert.equal(G.nightOver(s), false); assert.equal(s.night.round, 1); for (const t of [0, 1, 2]) s = G.shoot(s, t, aim).s; assert.ok(G.nightOver(s));
  const win = (b) => { let n = G.startNight(b, 'neko'); n = { ...n, night: { ...n.night, sky: { ...n.night.sky, goals: n.night.sky.goals.map((g) => ({ ...g, awake: true })) } } }; assert.ok(done(n.night.sky)); return G.endNight(n); };
  const one = win(G.newGame()); assert.equal(one.stars.kamuro, 3); assert.equal(one.fresh, 'kamuro'); assert.equal(win(one).stars.kamuro, 3); assert.equal(win(one).awake.neko.times, 2);
});
test('保存できる形（JSON にして戻しても同じ）で、今やることの文は短い', () => {
  let s = G.startNight(G.newGame(), 'neko'); s = G.shoot(s, 0, { x: 500, y: 200, rot: 0 }).s; assert.deepEqual(JSON.parse(JSON.stringify(s)).night.sky.goals, s.night.sky.goals);
  assert.ok(G.nextTask(s).length <= 24 && G.nextTask(G.newGame()).length <= 24);
});
test('通しのボットは、どちらの組み方でも龍を起こせる', () => {
  for (const style of ['plain', 'prep']) { const r = playThrough(3, { style }); assert.ok(r.clear, style); assert.equal(r.segs.length, IDS.length); assert.ok(r.nights < 70, `${style} ${r.nights}晩`); }
  assert.equal(emptyShell(2).slots.length, 10);
});
test('火の道：輪のつく提灯から生き物までの一番短い道。切れていれば無い', () => {
  const s = sky([mk(200, 200), mk(280, 200), mk(360, 200), mk(700, 400)], [goal({ x: 450, y: 200 })]);
  const [q] = routes(s, [0]); assert.deepEqual(q.path, [0, 1, 2]); assert.equal(q.n, 3); assert.deepEqual(routes(s, [3]), [null]);
});
test('届いた数は、起こし切れなくても given に出る。しかが驚いても、前の玉の分は残る', () => {
  const s = sky([mk(200, 200), mk(280, 200)], [goal({ x: 370, y: 200, need: 1e6, oneShot: true })]), r = fire(s, shell(['kiku']), UP);
  assert.ok(r.given[0] > 0); assert.equal(r.sky.goals[0].got, 0);
  const d = fire(sky([mk(200, 200), mk(280, 200)], [goal({ x: 370, y: 200, need: 1e6, got: 7, flee: 1 })]), shell(['kiku']), UP); assert.equal(d.sky.goals[0].got, 7); assert.equal(d.given[0], 0);
});
test('葉っぱ提灯は、銀星か金星で化けの皮がはがれる。残り芯で吊るし直した大提灯は、たまった数も0から', () => {
  const l = fire(sky([mk(200, 200, 'ha')]), shell(['gin']), UP).sky.lanterns[0]; assert.equal(l.k, 'plus'); assert.equal(l.add, 6);
  const o = fire(sky([mk(200, 200, 'oo', { th: 2 })]), shell(['kiku'], 'nokori'), UP).sky.lanterns[0]; assert.equal(o.st, 0); assert.equal(o.sum, 0);
});
test('玉は、手に入れた大きさまでなら小さい方にも替えられる。戻すと前の詰め方になる', () => {
  let s = { ...G.newGame(), coins: 1000, stars: { kiku: 26 } }; s = G.buySize(s, 0); s = G.fillShell(s, 0, 'kiku'); assert.equal(s.shells[0].slots.filter(Boolean).length, 8);
  const small = G.setSize(s, 0, 0); assert.equal(small.shells[0].slots.length, 6); assert.equal(G.freeStars(small, 'kiku'), G.freeStars(s, 'kiku') + 2); assert.equal(G.setSize(small, 0, 2), small);
  assert.deepEqual(G.setSize(small, 0, 1).shells[0].slots, s.shells[0].slots); assert.equal(G.nextSize(small, 0).slots, 10, '次に買うのは、持っている大きさの次');
});
test('判は、一番大きい数字が眠りの10倍で銀・100倍で金。遠見と千里眼は、どちらを先にもらっても千里眼が残る', () => {
  assert.deepEqual([1, 9.9, 10, 99, 100].map((v) => G.rankOf(v * 50, 50)), [1, 1, 2, 2, 3]);
  const all = Object.fromEntries(IDS.filter((x) => x !== 'ryu' && x !== 'kuma').map((x) => [x, { times: 1, shots: 1, big: 1, rank: 1 }]));
  const win = (b, id) => { let n = G.startNight(b, id); n = { ...n, night: { ...n.night, sky: { ...n.night.sky, goals: n.night.sky.goals.map((g) => ({ ...g, awake: true })) } } }; return G.endNight(n); };
  const base = { ...G.newGame(), awake: all }; assert.equal(win(win(base, 'ryu'), 'kuma').sight, 2); assert.equal(win(base, 'kuma').sight, 1);
});
test('保存の中身を確かめる：正しい物は通り、欠けた物・知らない星・多すぎる星は断る', () => {
  const s = G.startNight(G.newGame(), 'neko'), j = (o) => JSON.parse(JSON.stringify(o)); assert.deepEqual(G.checkSave(j(s)), j(s));
  assert.equal(G.checkSave({ v: 1 }), null); assert.equal(G.checkSave({ ...j(s), stars: { kiku: 3 } }), null); assert.equal(G.checkSave({ ...j(s), shells: j(s).shells.slice(1) }), null); assert.equal(G.checkSave({ ...j(s), stars: { kiku: 18, nazo: 1 } }), null);
  assert.equal(G.checkSave({ ...j(s), night: { id: 'neko' } }).night, null, '壊れた晩は、晩だけ捨てる'); assert.equal(G.startNight({ ...G.newGame(), shells: G.newGame().shells.map((x) => ({ ...x, slots: x.slots.map(() => null) })) }, 'neko').night, null, '玉が全部空なら晩へ行けない');
});
test('師匠は、仕込みの玉を持つ人には、よければ2発を見せる', () => {
  const run = (it) => { let q; do q = it.next(); while (!q.done); return q.value; }; const s = makeSky('kujira', 0), full = (id, size, core = 'none') => ({ size, core, slots: Array(SIZES[size].slots).fill(id) });
  const one = run(masterPlan(s, [full('botan', 3)], rng(1))), two = run(masterPlan(s, [full('kin', 3), full('botan', 3)], rng(1))); assert.equal(one.shots.length, 1); assert.ok(two.v >= one.v);
});
test('彩り：違う火の星を混ぜるほど、つく火の数字が大きい。作り替える星は数えない', () => {
  const v = (l) => fire(sky([mk(200, 200)]), shell(l), UP).best; assert.deepEqual([['kiku'], ['kiku', 'gin'], ['kiku', null, 'kamuro'], ['kiku', null, 'kamuro', 'botan'], ['kiku', 'kamuro', 'botan', 'yanagi']].map((l) => iroOf(shell(l))), [1, 1, 1.3, 1.6, 1.6]);
  const big = (l) => fire(sky([mk(200, 200)]), shell(l, 'none', 2), UP).best; assert.ok(big(['kiku', null, null, 'kamuro']) > big(['kiku'])); assert.ok(v(['kiku']) > 0);
});
test('祝儀：打たずに帰った晩は0。はじめて銀・金を取った晩だけ、ごほうびが付く', () => {
  const s = G.startNight(G.newGame(), 'neko'); assert.equal(G.tallySum(G.tally(s)), 0);
  const win = (b, k) => { const n = G.startNight(b, 'neko'); return { ...n, night: { ...n.night, best: G.nightNeed(n.night) * k, sky: { ...n.night.sky, goals: n.night.sky.goals.map((g) => ({ ...g, awake: true })) } } }; };
  const a = win(G.newGame(), 100), t = G.tally(a); assert.ok(t.silver > 0 && t.gold > t.silver); const u = G.tally(win(G.endNight(a), 1000)); assert.equal(u.silver + u.gold, 0); const c = G.tally(win(G.endNight(win(G.newGame(), 10)), 100)); assert.ok(!c.silver && c.gold > 0);
});
test('教わった星の知らせは、詰めに行くまで消えない。火の星がない玉だけなら、師匠は何も見せない', () => {
  const n = G.startNight(G.newGame(), 'neko'), s = G.endNight({ ...n, night: { ...n.night, sky: { ...n.night.sky, goals: n.night.sky.goals.map((g) => ({ ...g, awake: true })) } } }); assert.ok(s.fresh); assert.equal(G.startNight(s, 'neko').fresh, s.fresh);
  const it = masterPlan(makeSky('neko', 0), [shell(['kin', 'gin'])], rng(1)); let q; do q = it.next(); while (!q.done); assert.equal(q.value, null);
});
test('保存：買った数・覚えた詰め方の形がおかしければ、そこだけ空にする', () => {
  const s = G.newGame(), bad = G.checkSave(JSON.parse(JSON.stringify({ ...s, bought: null, tried: [1], shells: s.shells.map((x) => ({ ...x, memo: { 0: 'x', 9: [], 1: [1] } })) }))); assert.deepEqual([bad.bought, bad.tried, bad.shells[0].memo], [{}, {}, {}]);
});
