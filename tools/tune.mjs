// 生き物ごとに、素直・人に近い・師匠の3つのボットで何晩起こせるかを出す。need を合わせるために使う。
// node tools/tune.mjs [--seeds 20] [--only neko,kame] [--fast]
import { CREATURES, IDS } from '../src/core/creatures.js';
import { makeSky, rng } from '../src/core/gen.js';
import { STARS } from '../src/core/stars.js';
import { night, naiveAim, someAim, bestAim } from '../src/core/bot.js';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const seeds = Number(arg('--seeds', 16));
const only = arg('--only', null)?.split(',');
// tier ごとの、ふつうの人の手持ち（作り替えの星なし。菊と冠）
export const REF = [0, 0, 1, 2, 3, 3].map((size) => size);
const shellOf = (tier) => { const size = REF[tier]; const n = [6, 8, 10, 12, 16][size]; return { size, slots: Array.from({ length: n }, (_, i) => (i % 2 ? 'kiku' : tier > 1 ? 'kamuro' : 'kiku')), core: 'none' }; };
const q = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor((s.length - 1) * p)]; };
for (const id of only ?? IDS) {
  const c = CREATURES[id];
  const sh = shellOf(c.tier);
  const res = { n: [], s: [], b: [], b1: [], got: [], t: [] };
  const t0 = performance.now();
  for (let s = 1; s <= seeds; s++) {
    const sky = makeSky(id, s);
    const r = rng(s * 31);
    const trio = [sh, sh, sh];
    res.n.push(night(sky, trio, naiveAim));
    res.s.push(night(sky, trio, (a, b) => someAim(a, b, r, 20)));
    const m = night(sky, trio, (a, b) => bestAim(a, b, { step: 50, turns: 3 }));
    res.b.push(m);
  }
  const win = (a) => `${Math.round((a.filter((x) => x.won).length / a.length) * 100)}%`.padStart(4);
  const sum = (a) => a.map((x) => x.sky.goals.reduce((p, g) => p + g.got, 0));
  const shots = res.b.filter((x) => x.won).map((x) => x.shots);
  console.log(`${id.padEnd(8)} t${c.tier} N${makeSky(id, 1).lanterns.length} need ${c.need}  勝ち 素直${win(res.n)} 人${win(res.s)} 師匠${win(res.b)}（1発 ${shots.filter((x) => x === 1).length}/${seeds}）  届いた数 素直 ${Math.round(q(sum(res.n), 0.5))} 人 ${Math.round(q(sum(res.s), 0.5))} 師匠 ${Math.round(q(sum(res.b), 0.5))}  最大 ${Math.round(q(res.b.map((x) => x.best), 0.5))}  長さ ${q(res.b.flatMap((x) => x.log.map((l) => l.end)), 0.5).toFixed(1)}秒  ${Math.round(performance.now() - t0)}ms`);
}
