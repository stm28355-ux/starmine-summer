// 通しのボット。龍を起こすまで、人に近い狙い（1発に20か所）で遊び、相手ごとの晩の数・祝儀・玉の育ちを出す。
// node tools/bot.mjs [--seeds 8] [--style plain|prep] [--mono <scratchpad>/mono.json]
// 単調さは：node ~/.claude/skills/game-build/道具/単調さ.mjs <scratchpad>/mono.json
import { writeFileSync } from 'node:fs';
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { SEGMENT } from '../src/core/game.js';
import { playThrough } from '../src/core/player.js';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const seeds = Number(arg('--seeds', 8));
const style = arg('--style', 'plain');
if (arg('--one', null)) {
  process.send(playThrough(Number(arg('--one')), { style }), () => process.exit(0));
} else {
  const runs = await Promise.all(Array.from({ length: seeds }, (_, i) => new Promise((res) => fork(fileURLToPath(import.meta.url), ['--one', String(i + 1), '--style', style]).on('message', res))));
  const avg = (f) => runs.reduce((a, r) => a + f(r), 0) / runs.length;
  console.log(`${style}：通し ${seeds} 回　龍を起こせた ${runs.filter((r) => r.clear).length} 回　晩の数 平均 ${avg((r) => r.nights).toFixed(1)}（${runs.map((r) => r.nights).join('・')}）`);
  const ids = [...new Set(runs.flatMap((r) => r.segs.map((g) => g.id)))].sort((a, b) => avg((r) => r.segs.findIndex((g) => g.id === a)) - avg((r) => r.segs.findIndex((g) => g.id === b)));
  for (const id of ids) {
    const gs = runs.map((r) => r.segs.find((g) => g.id === id)).filter(Boolean);
    const m = (f) => gs.reduce((a, g) => a + f(g), 0) / gs.length;
    console.log(`  ${gs[0].name.padEnd(8, '　')} 晩 ${m((g) => g.nights).toFixed(1)}  祝儀 ${m((g) => g.coins).toFixed(0)}  玉 ${m((g) => g.sizes.reduce((a, b) => a + b, 0)).toFixed(1)}  一番の数字 ${Math.round(m((g) => g.best)).toLocaleString()}  (${gs.length}/${seeds})`);
  }
  const mono = arg('--mono', null);
  if (mono) {
    const segs = ids.map((id) => { const actions = {}; for (const r of runs) { const g = r.segs.find((x) => x.id === id); if (g) for (const [k, v] of Object.entries(g.actions)) actions[k] = (actions[k] ?? 0) + v; } return { name: id, actions }; });
    writeFileSync(mono, JSON.stringify({ game: 'Starmine Summer', unit: SEGMENT, segments: segs }, null, 1));
  }
}
