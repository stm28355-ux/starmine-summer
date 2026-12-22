// ボット：狙いを試して選ぶ。釣り合い（tools/tune.mjs）と「師匠ならこう打つ」が使う。
import { fire, starPaths, litBy, strings, feeders, routes, done, W, H } from './sky.js';
import { SIZES, STARS } from './stars.js';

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
export function bestAim(sky, shell, opt) { const it = bestAimG(sky, shell, opt); let q; do q = it.next(); while (!q.done); return q.value; }
// 画面で小分けに回せる形（少し進むたびに yield）
function* bestAimG(sky, shell, { step = 44, turns = 4, fine = true, full = false } = {}) {
  let best = null;
  const slots = SIZES[shell.size].slots;
  const same = !full && shell.core !== 'kaze' && new Set(shell.slots).size === 1;
  const T = same ? turns : slots;
  const consider = (aim) => { const r = fire(sky, shell, aim); const v = score(r.sky) + tie(r); if (!best || v > best.v) best = { v, aim, r }; };
  let k = 0;
  for (const aim of grid(step, T, same ? slots : 1)) { consider(aim); if (++k % 6 === 0) yield; }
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
// 道を読む人：n か所を眺めて、画面に出る「生き物までの道」が一番長い所へ打つ（届かない体があれば、まずそこ）。仕込みの玉は4か所思いつく
export function routeAim(sky, shell, r, n = 12, rot = null) {
  if (!shell.slots.some((x) => x && STARS[x].kind === 'light')) return someAim(sky, shell, r, 4);
  const special = shell.core === 'kaze' || shell.core === 'nobi';
  const L = special ? null : strings(sky), F = special ? null : feeders(sky);
  let best = null;
  for (let i = 0; i < n; i++) {
    const aim = { x: 30 + r() * (W - 60), y: 30 + r() * (H - 60), rot: rot ?? r() * TAU };
    const hits = litBy(sky, starPaths(sky, shell, aim));
    const ro = routes(sky, hits.keys(), L ?? strings(sky, shell, aim), F ?? feeders(sky, shell, aim));
    let v = hits.size * 0.02;
    sky.goals.forEach((g, k) => { if (!g.awake && !(g.after != null && !sky.goals[g.after].awake)) v += ro[k] ? 4 + ro[k].n : 0; });
    if (!best || v > best.v) best = { v, aim };
  }
  return { ...best, r: fire(sky, shell, best.aim) };
}
// 師匠の打ち方：今の玉で一番届く1発。仕込みの玉があれば、仕込み → 本番の2発も試して、よい方。{ v, shots: [{ sh, aim }] }
export function* masterPlan(sky, shells, r) {
  const count = (sh, kind) => sh.slots.filter((x) => x && STARS[x].kind === kind).length;
  const uniq = [...new Map(shells.filter((sh) => sh.slots.some(Boolean)).map((sh) => [JSON.stringify([sh.size, sh.core, sh.slots]), sh])).values()];
  let best = null, main = null;
  for (const sh of uniq) if (count(sh, 'light')) { const m = yield* bestAimG(sky, sh, { step: 62, turns: 2 }); if (!best || m.v > best.v) best = { v: m.v, shots: [{ sh, aim: m.aim }] }; if (count(sh, 'light') > count(sh, 'prep') && (!main || m.v > main.v)) main = { v: m.v, sh }; }
  const prep = uniq.find((sh) => count(sh, 'prep') >= count(sh, 'light') && sh !== main?.sh);
  if (prep && main) {
    let b = null;
    for (let i = 0; i < 16; i++) { const aim = { x: 80 + r() * (W - 160), y: 60 + r() * (H - 130), rot: r() * TAU }, o = fire(sky, prep, aim), m = routeAim(o.sky, main.sh, r, 8), v = score(m.r.sky) + tie(m.r); if (!b || v > b.v) b = { v, aim, sky: o.sky }; yield; }
    const m = yield* bestAimG(b.sky, main.sh, { step: 62, turns: 2 });
    if (!best || m.v > best.v) best = { v: m.v, shots: [{ sh: prep, aim: b.aim }, { sh: main.sh, aim: m.aim }] };
  }
  return best;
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
