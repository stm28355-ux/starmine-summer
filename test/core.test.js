import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../src/core/game.js';
import { mk, fire, starPaths, strings, done } from '../src/core/sky.js';
import { emptyShell, SIZES } from '../src/core/stars.js';
import { makeSky } from '../src/core/gen.js';
import { CREATURES, IDS } from '../src/core/creatures.js';
import { playThrough } from '../src/core/player.js';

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
    const s = makeSky(id, k), sh = shell(['kiku', 'kamuro', 'botan', 'yanagi', 'kiku', 'kamuro']), aim = { x: 150 + k * 150, y: 120 + k * 40, rot: k * 0.4 };
    const want = new Set(starPaths(s, sh, aim).flatMap((p) => p.hits.map((h) => h.j)));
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
