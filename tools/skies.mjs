// 晩ごとの空を選び、「何の数字で起きるか」を合わせて src/core/skies.js に書く。
// 人に近いボット（空を眺めて、画面に出る「生き物までの道」が一番長い所へ打つ）が3発でどこまで届くかを何度も試し、
// 起こせる割合が段ごとのねらい（WIN）になる数を need にする。道が当てにならない相手（READ が some）は、6か所思いついて一番よい所。
// node tools/skies.mjs [--per 14]（生き物ごとに別のプロセスで並べて回す。30秒ほど）
import { spawn } from 'node:child_process';
import { writeFileSync, readFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { fileURLToPath } from 'node:url';
import { CREATURES, IDS } from '../src/core/creatures.js';
import { genSky, rng } from '../src/core/gen.js';
import { someAim, routeAim, bestAim, night, naiveAim } from '../src/core/bot.js';
import { SIZES } from '../src/core/stars.js';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const PER = Number(arg('--per', 14));
// 会える頃の、ふつうの人の手持ち（空を作り替える星は使わない）
export const refShell = (tier) => { const size = [0, 0, 1, 2, 3, 3][tier]; const n = SIZES[size].slots; return { size, core: 'none', slots: Array.from({ length: n }, (_, i) => (i % 2 && tier > 0 ? 'kamuro' : 'kiku')) }; };
// きつねは1けたの数も聞くので、数字の増えない1種類の玉（菊だけ）で会う
export const refTrio = (tier, id) => { const a = refShell(tier), b = id === 'kitsune' ? { ...a, slots: a.slots.map(() => 'kiku') } : a; return [b, b, b]; };
const WIN = [0.92, 0.6, 0.5, 0.42, 0.38, 0.4];
const SOME = ['shika', 'kitsune', 'kingyo', 'unagi'];
const LOOK = 30, looker = (id) => (r) => (sky, sh) => (SOME.includes(id) ? someAim(sky, sh, r, 6) : routeAim(sky, sh, r, LOOK));
const nice = (v) => { const k = 10 ** Math.max(0, Math.floor(Math.log10(v)) - 1); return Math.max(1, Math.round(v / k)) * k; };
const med = (a, p = 0.5) => [...a].sort((x, y) => x - y)[Math.floor((a.length - 1) * p)];

// 起こすのに要る数を無限にして、3発でどこまで届くか（一番足りない体で見る）
function reach(id, sky0, trio, pick) {
  const c = CREATURES[id];
  let sky = { ...sky0, goals: sky0.goals.map((g) => ({ ...g, base: g.need, need: 1e30, after: undefined, afterAll: false, oneShot: false, pair: undefined })) };
  const per = [];
  let prev = sky.goals.map(() => 0);
  for (const [i, sh] of Array.from({ length: c.rounds ?? 1 }, () => trio).flat().entries()) { if (i && i % 3 === 0) sky = { ...sky, lanterns: sky0.lanterns, ropes: [] }; const o = pick({ ...sky, goals: sky.goals }, sh); sky = o.r.sky; per.push(sky.goals.map((g, i) => g.got - prev[i])); prev = sky.goals.map((g) => g.got); }
  if (c.oneShot || c.pair) return Math.max(...per.map((p) => Math.min(...p)));
  return Math.min(...sky.goals.map((g) => g.got / (c.body[g.i ?? 0]?.weight ?? 1)));
}
// 届く数の合計を、体ごとに 0〜1 で見る代わりに、ばらつきをならすための狙い（体が複数の時は一番足りない体を増やす）
function pickFor(r, n = 20) {
  return (sky, sh) => {
    let best = null;
    for (let i = 0; i < n; i++) {
      const o = someAim(sky, sh, r, 1);
      const v = o.r.sky.goals.reduce((a, g) => a + Math.log10(1 + g.got), 0);
      if (!best || v > best.v) best = { v, aim: o.aim, r: o.r };
    }
    return best;
  };
}

if (arg('--id', null)) {
  const id = arg('--id');
  const c = CREATURES[id];
  const trio = refTrio(c.tier, id);
  const out = [];
  const lim = Date.now() + 45000;
  for (let seed = 1; out.length < PER && seed < 400 && Date.now() < lim; seed++) {
    const sky = genSky(id, seed);
    if (sky.lanterns.length < c.gen.N * 0.9) continue;
    const r = rng(seed * 101 + 5);
    let need = 0;
    if (!c.fixed) {
      const m = Array.from({ length: 15 }, () => reach(id, sky, trio, SOME.includes(id) ? pickFor(r, 6) : looker(id)(r)));
      need = nice(med(m, 1 - WIN[c.tier]) * (c.ease ?? 1));
      if (!(need >= c.range[0] && need <= c.range[1] * (c.tier > 2 ? 20 : 2))) continue;
    }
    // 確かめ：師匠（全部試す）は起こせて、素直（当たる数が多い所）だけでは起こせない空を残す
    const real = genSky(id, seed, need);
    const rate = Array.from({ length: 10 }, () => night(real, trio, looker(id)(r), c.rounds).won).filter(Boolean).length / 10;
    if (!c.fixed && Math.abs(rate - WIN[c.tier]) > (c.tier ? 0.25 : 0.12)) continue;
    if (!night(real, trio, (a, b) => bestAim(a, b, { step: 60, turns: 2, fine: false }), c.rounds).won) continue;
    if (c.tier > 0 && night(real, trio, naiveAim, c.rounds).won) continue;
    out.push([seed, need]);
  }
  process.stdout.write(JSON.stringify(out));
} else {
  const self = fileURLToPath(import.meta.url);
  const only = arg('--only', null)?.split(',') ?? IDS;
  const file = new URL('../src/core/skies.js', import.meta.url);
  let SKIES = {};
  try { SKIES = JSON.parse(readFileSync(file, 'utf8').split('SKIES = ')[1].replace(/;\s*$/, '')); } catch { /* まだない */ }
  const queue = [...only];
  const run = (id) => new Promise((res) => { let s = ''; const p = spawn(process.execPath, [self, '--id', id, '--per', String(PER)], { stdio: ['ignore', 'pipe', 'inherit'] }); p.stdout.on('data', (d) => { s += d; }); p.on('close', () => { try { SKIES[id] = JSON.parse(s); } catch { console.log(`× ${id} 読めない`); } const n = SKIES[id]?.map((x) => x[1]) ?? []; console.log(`${id.padEnd(8)} ${n.length} 晩  need ${Math.min(...n)}〜${Math.max(...n)}（中央 ${med(n)}）`); res(); }); });
  await Promise.all(Array.from({ length: Math.min(20, Math.max(2, cpus().length - 6)) }, async () => { while (queue.length) await run(queue.shift()); }));
  const body = IDS.filter((id) => SKIES[id]).map((id) => `  "${id}": ${JSON.stringify(SKIES[id])}`).join(',\n');
  writeFileSync(file, `// tools/skies.mjs が作る。手で直さない。生き物 → [種, 起こすのに要る数] の並び\nexport const SKIES = {\n${body}\n};\n`);
}
