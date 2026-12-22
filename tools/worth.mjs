// 星と芯の値打ち：その星（芯）を持つと、同じ人（1発に24か所）が3発でどこまで届くかが何倍になるか。相手ごと。
// 火をつける星は3つの玉の半分に、作り替える星は1つ目の玉の半分に入れる。node tools/worth.mjs（並べて回す。40秒ほど）
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { CREATURES, IDS } from '../src/core/creatures.js';
import { STARS, STAR_IDS, CORE_IDS, SIZES } from '../src/core/stars.js';
import { makeSky, rng } from '../src/core/gen.js';
import { someAim } from '../src/core/bot.js';
const self = fileURLToPath(import.meta.url), i0 = process.argv.indexOf('--id');
const NIGHTS = 4, TRY = 3;
if (i0 > 0) {
  const id = process.argv[i0 + 1], c = CREATURES[id], size = [0, 0, 1, 2, 3, 3][c.tier], n = SIZES[size].slots;
  const base = () => ({ size, core: 'none', slots: Array.from({ length: n }, (_, i) => (i % 2 ? 'kamuro' : 'kiku')) });
  const half = (id2) => ({ ...base(), slots: base().slots.map((x, i) => (i % 2 ? x : id2)) });
  const run = (trio) => { let s = 0; for (let k = 0; k < NIGHTS; k++) for (let q = 0; q < TRY; q++) { const r = rng(k * 100 + q + 7), sky0 = makeSky(id, k); let sky = { ...sky0, goals: sky0.goals.map((g) => ({ ...g, need: 1e30, after: undefined, afterAll: false, oneShot: false, pair: undefined })) }; for (const sh of trio) { let best = null; for (let i = 0; i < 24; i++) { const o = someAim(sky, sh, r, 1), light = o.r.sky.goals.reduce((a, g) => a + Math.log10(1 + g.got), 0), v = sh.prep ? someAim(o.r.sky, trio[1], r, 4).r.sky.goals.reduce((a, g) => a + Math.log10(1 + g.got), 0) : light; if (!best || v > best.v) best = { v, sky: o.r.sky }; } sky = best.sky; } s += sky.goals.reduce((a, g) => a + Math.log10(1 + g.got), 0) / sky.goals.length; } return s / NIGHTS / TRY; };
  const zero = run([base(), base(), base()]), out = {};
  for (const st of STAR_IDS) { if (st === 'kamuro' || st === 'kiku') { const t = { ...base(), slots: Array(n).fill(st) }; out[st] = run([t, t, t]) - zero; } else out[st] = run(STARS[st].kind === 'prep' ? [{ ...half(st), prep: 1 }, base(), base()] : [half(st), half(st), half(st)]) - zero; }
  for (const co of CORE_IDS) if (co !== 'none') { const t = { ...base(), core: co }; out[co] = run([t, base(), base()].map((x, i) => (co === 'nokori' ? x : i < 3 ? t : x))) - zero; }
  process.send(out, () => process.exit(0));
} else {
  const q = [...IDS], res = {};
  await Promise.all(Array.from({ length: 8 }, async () => { while (q.length) { const id = q.shift(); res[id] = await new Promise((ok) => fork(self, ['--id', id]).on('message', ok)); } }));
  const keys = [...STAR_IDS, ...CORE_IDS.slice(1)];
  console.log('相手        ' + keys.map((k) => k.slice(0, 6).padStart(7)).join(''));
  for (const id of IDS) console.log(id.padEnd(10) + keys.map((k) => `×${(10 ** res[id][k]).toFixed(1)}`.padStart(7)).join(''));
  console.log('一番になる相手の数・まん中');
  for (const k of keys) { const v = IDS.map((id) => 10 ** res[id][k]).sort((a, b) => a - b); console.log(`  ${k.padEnd(8)} まん中 ×${v[9].toFixed(2)}  最大 ×${v[18].toFixed(1)}（${IDS.reduce((a, b) => (res[a][k] > res[b][k] ? a : b))}）  1.3倍以上の相手 ${v.filter((x) => x >= 1.3).length}/19`); }
}
