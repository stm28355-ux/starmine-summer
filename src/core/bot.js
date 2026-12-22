// ボット：狙いを試して選ぶ。釣り合い（tools/tune.mjs）と「師匠ならこう打つ」が使う。
import { fire, starPaths, done, W, H } from './sky.js';
import { SIZES } from './stars.js';

const TAU = Math.PI * 2;
// 生き物がどれだけ起きそうか（0〜生き物の数）＋小さな足し
export function score(sky) {
  let s = 0;
  for (const g of sky.goals) s += g.awake ? 1.2 : Math.min(1, g.got / g.need);
  return s;
}
// 全部の数字を小さく見た差（同点のとき、数字が大きい方）
const tie = (r) => Math.log10(1 + r.best) * 1e-3 + r.lit * 1e-5;

// 決まった目で全部試す。step：目の細かさ、turns：向きの数
export function* grid(step = 40, turns = 6, slots = 8) {
  for (let y = 25; y < H; y += step) for (let x = 25; x < W; x += step) for (let k = 0; k < turns; k++) yield { x, y, rot: (k / turns) * (TAU / slots) };
}
export function bestAim(sky, shell, { step = 44, turns = 4, fine = true, full = false } = {}) {
  let best = null;
  const slots = SIZES[shell.size].slots;
  const same = !full && shell.core !== 'kaze' && new Set(shell.slots).size === 1;
  const T = same ? turns : slots;
  const consider = (aim) => { const r = fire(sky, shell, aim); const v = score(r.sky) + tie(r); if (!best || v > best.v) best = { v, aim, r }; };
  for (const aim of grid(step, T, same ? slots : 1)) consider(aim);
  if (fine) for (let i = 0, d = step / 2; i < 3; i++, d /= 2) { const c = best.aim; for (let a = 0; a < 8; a++) for (const dr of [-0.12, 0, 0.12]) consider({ x: c.x + Math.cos(a * 0.785) * d, y: c.y + Math.sin(a * 0.785) * d, rot: c.rot + dr }); }
  return best;
}
// 人に近い：n か所だけ思いついて、その中で一番よい所
export function someAim(sky, shell, r, n = 20) {
  let best = null;
  for (let i = 0; i < n; i++) {
    const aim = { x: 30 + r() * (W - 60), y: 30 + r() * (H - 60), rot: r() * TAU };
    const o = fire(sky, shell, aim);
    const v = score(o.sky) + tie(o);
    if (!best || v > best.v) best = { v, aim, r: o };
  }
  return best;
}
// 素直：最初に当たる提灯が一番多い所
export function naiveAim(sky, shell) {
  let best = null;
  for (const aim of grid(50, 3, SIZES[shell.size].slots)) {
    const p = starPaths(sky, shell, aim);
    const n = new Set(p.flatMap((q) => q.hits.map((h) => h.j))).size + p.filter((q) => q.goal).length * 0.5;
    if (!best || n > best.v) best = { v: n, aim };
  }
  return { ...best, r: fire(sky, shell, best.aim) };
}
// 1晩を通す。shells は3つ。pick(sky, shell) で狙いを決める
export function night(sky, shells, pick, rounds = 1) {
  const log = [], fresh = sky.lanterns;
  let best = 0;
  for (const [i, sh] of Array.from({ length: rounds }, () => shells).flat().entries()) {
    if (done(sky)) break;
    if (i && i % 3 === 0) sky = { ...sky, lanterns: fresh, ropes: [] };
    const o = pick(sky, sh);
    best = Math.max(best, o.r.best);
    log.push({ aim: o.aim, best: o.r.best, lit: o.r.lit, coins: o.r.coins, end: o.r.end });
    sky = o.r.sky;
  }
  return { sky, won: done(sky), shots: log.length, best, log };
}
