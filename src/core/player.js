// 通しで遊ぶボット。style：plain＝菊と冠だけ、prep＝空を作り替える玉を1つ持つ
// eye：route＝画面に出る「生き物までの道」が長い所を30か所から選ぶ（人に近い）、calc＝20か所の結果を計算して一番よい所（うまい人）
import * as G from './game.js';
import { CREATURES, IDS } from './creatures.js';
import { STARS, CORES } from './stars.js';
import { rng } from './gen.js';
import { someAim, routeAim } from './bot.js';
import { fire, done } from './sky.js';

const LIGHT = ['kamuro', 'kiku'], LIGHTS = Object.keys(STARS).filter((x) => STARS[x].kind === 'light');
const ODD = ['shika', 'kitsune', 'kingyo', 'unagi']; // 道の長さが当てにならない相手
const PREP = ['kin', 'uki', 'tsuna', 'gin'];

// 相手ごとに、人が考える事（単調さを測るため。同じ考え方の相手は同じ名前にする）
export const ANSWER = { neko: '大きな数を届ける', kame: '大きな数を届ける', kujira: '大きな数を届ける', suzume: '散らばった相手を分ける', usagi: '次の寝床を読む', kaeru: '後に残す提灯を選ぶ', kingyo: '泳いで来る時を読む', shika: '数を抑える', tanuki: '葉っぱを避ける', fukurou: '両はしへ分ける', kappa: '遅い提灯へ集める', kitsune: 'けたを合わせる', tengu: '風上から走らせる', tako: '雲を避ける', shishi: '1発に仕込む', unagi: '順に起こす', raiju: '大提灯をためる', kuma: '上下の道を探す', ryu: '順に起こす' };
// 玉を組み直す。plain は冠と菊で3つ、mix は持っている火の星を順に混ぜる、prep は1つ目を作り替えの星で埋めて残りは mix、one:星 はその1種類（足りない分は空き）
function build(s, style, id) {
  for (const t of [0, 1, 2]) s = G.setSize(G.clearShell(s, t), t, id === 'kitsune' ? Math.min(2, G.ownSize(s.shells[t])) : G.ownSize(s.shells[t]));
  const own = (id) => G.freeStars(s, id) > 0;
  const fill = (t, list) => { for (const id of list) if (own(id)) s = G.fillShell(s, t, id); };
  const mix = (t) => { for (let i = 0, k = t; i < s.shells[t].slots.length; i++) { const l = LIGHTS.filter(own); if (!l.length) return; s = G.setSlot(s, t, i, l[k++ % l.length]); } };
  if (id === 'kitsune') { for (const t of [0, 1, 2]) { const st = [...LIGHTS].sort((a, b) => STARS[a].num - STARS[b].num).find(own); if (st) s = G.fillShell(s, t, st); } return s; }
  if (style.startsWith('one:')) { const st = style.slice(4); for (const t of [0, 1, 2]) fill(t, [s.stars[st] ? st : 'kiku']); } else if (style === 'mix') { mix(0); mix(1); mix(2); } else if (style === 'prep' && PREP.some((x) => (s.stars[x] ?? 0) >= 2)) { mix(1); mix(2); fill(0, PREP); } else { fill(0, LIGHT); fill(1, LIGHT); fill(2, LIGHT); }
  const cores = ['omo', 'kaze', 'nobi', 'oi'].filter((c) => s.cores.includes(c));
  if (cores[0]) s = G.setCore(s, 1, cores[0]);
  if (cores[1]) s = G.setCore(s, 2, cores[1]);
  return s;
}
function shop(s, style) {
  for (let i = 0; i < 80; i++) {
    const t = [1, 2, 0].reduce((a, b) => (s.shells[b].size < s.shells[a].size ? b : a), 1);
    const z = G.nextSize(s, t);
    const slots = s.shells.reduce((a, sh) => a + sh.slots.length, 0);
    const have = Object.values(s.stars).reduce((a, b) => a + b, 0);
    if (have < slots) {
      const least = LIGHTS.filter((x) => s.stars[x]).sort((a, b) => s.stars[a] - s.stars[b])[0];
      const want = style.startsWith('one:') ? (s.stars[style.slice(4)] ? style.slice(4) : 'kiku') : style === 'mix' ? least : style === 'prep' && i % 2 ? PREP.find((id) => s.stars[id] && s.stars[id] < 8) ?? 'kiku' : s.stars.kamuro && s.stars.kamuro < 12 ? 'kamuro' : 'kiku';
      if (G.canBuyStar(s, want)) { s = G.buyStar(s, want); continue; }
      if (G.canBuyStar(s, 'kiku')) { s = G.buyStar(s, 'kiku'); continue; }
      break;
    }
    if (z && s.coins >= z.price) { s = G.buySize(s, t); continue; }
    break;
  }
  return s;
}
// 作り替えの玉：いくつか置いてみて、その後の一番がよくなる所
function prepAim(sky, sh, main, r) {
  let best = null;
  for (let i = 0; i < 6; i++) {
    const aim = { x: 80 + r() * 940, y: 60 + r() * 340, rot: r() * 6.28 };
    const o = fire(sky, sh, aim);
    const v = someAim(o.sky, main, r, 8).v;
    if (!best || v > best.v) best = { v, aim };
  }
  return best;
}

export function playThrough(seed, { style = 'plain', max = 140, looks = 20, eye = 'route' } = {}) {
  const r = rng(seed * 977);
  let s = G.newGame();
  const segs = new Map();
  let fails = {};
  while (s.nights < max && !G.cleared(s)) {
    s = shop(s, style);
    const open = IDS.filter((id) => G.opened(s, id) && !s.awake[id]);
    // まだの相手から、失敗の少ない・手前の相手を選ぶ
    const pool = open.length ? open : ['neko'];
    pool.sort((a, b) => (fails[a] ?? 0) * 0.7 + CREATURES[a].tier - (fails[b] ?? 0) * 0.7 - CREATURES[b].tier);
    const id = pool[0];
    s = G.startNight(build(s, style, id), id);
    const g = segs.get(id) ?? { id, name: CREATURES[id].name, nights: 0, coins: 0, best: 0, sizes: [], actions: {} };
    segs.set(id, g);
    g.nights++;
    while (!G.nightOver(s)) {
      const t = [0, 1, 2].find((x) => G.canFire(s, x));
      const sh = s.shells[t];
      const isPrep = sh.slots.filter((x) => x && STARS[x].kind === 'prep').length > sh.slots.length / 3;
      const main = [2, 1].find((x) => x !== t && G.canFire(s, x));
      const aim = isPrep && main != null ? prepAim(s.night.sky, sh, s.shells[main], r).aim : eye === 'route' ? (ODD.includes(id) ? someAim(s.night.sky, sh, r, 6) : routeAim(s.night.sky, sh, r, 30)).aim : someAim(s.night.sky, sh, r, looks).aim;
      const kinds = [...new Set(sh.slots.filter(Boolean))].map((x) => STARS[x].name).sort().join('と');
      for (const k of [`相手：${ANSWER[id]}`, `玉：${kinds}${sh.core === 'none' ? '' : `・${CORES[sh.core].name}`}`]) g.actions[k] = (g.actions[k] ?? 0) + 1;
      s = G.shoot(s, t, aim).s;
    }
    g.best = Math.max(g.best, s.night.best);
    g.sizes = s.shells.map((x) => x.size);
    const won = done(s.night.sky);
    s = G.endNight(s);
    g.coins = s.coins;
    if (!won) fails[id] = (fails[id] ?? 0) + 1;
  }
  return { clear: G.cleared(s), nights: s.nights, segs: [...segs.values()], coins: s.coins };
}
