// 遊び全体の状態と決まり（純粋な関数。state は書き換えず、新しい state を返す）
import { STARS, CORES, SIZES, emptyShell } from './stars.js';
import { CREATURES, IDS, TIERS } from './creatures.js';
import { makeSky } from './gen.js';
import { fire, done } from './sky.js';

export const SAVE_VERSION = 1;
export const SEGMENT = '生き物';

export function newGame() {
  const shell = () => ({ ...emptyShell(0), slots: Array(SIZES[0].slots).fill('kiku') });
  return { v: SAVE_VERSION, coins: 0, stars: { kiku: 18 }, cores: [], shells: [shell(), shell(), shell()], bought: {}, awake: {}, tried: {}, sight: 0, nights: 0, night: null, big: 0 };
}

export const awakeCount = (s) => Object.keys(s.awake).length;
export const opened = (s, id) => awakeCount(s) >= TIERS[CREATURES[id].tier];
export const remaining = (s, id) => Math.max(0, TIERS[CREATURES[id].tier] - awakeCount(s));

// ---- 玉づくり ----
export const usedStars = (s, id) => s.shells.reduce((a, sh) => a + sh.slots.filter((x) => x === id).length, 0);
export const freeStars = (s, id) => (s.stars[id] ?? 0) - usedStars(s, id);
const withShell = (s, t, sh) => ({ ...s, shells: s.shells.map((x, i) => (i === t ? sh : x)) });
export function setSlot(s, tube, i, star) {
  const sh = s.shells[tube];
  if (s.night || i < 0 || i >= sh.slots.length || sh.slots[i] === star) return s;
  if (star && freeStars(s, star) <= 0) return s;
  if (star && star === s.fresh) s = { ...s, fresh: null };
  return withShell(s, tube, { ...sh, slots: sh.slots.map((x, k) => (k === i ? star : x)) });
}
// 空いている区画を、残っている星でぐるりと埋める
export function fillShell(s, tube, star) {
  let n = freeStars(s, star);
  if (s.night || n <= 0) return s;
  const sh = s.shells[tube];
  const slots = sh.slots.map((x) => (x || n <= 0 ? x : (n--, star)));
  return slots.some((x, i) => x !== sh.slots[i]) ? withShell(s, tube, { ...sh, slots }) : s;
}
export function clearShell(s, tube) {
  const sh = s.shells[tube];
  return s.night || sh.slots.every((x) => !x) ? s : withShell(s, tube, { ...sh, slots: sh.slots.map(() => null) });
}
// 芯は1つずつしか持てない。ほかの玉に入っていれば、そこから移す
export function setCore(s, tube, core) {
  if (s.night || (core !== 'none' && !s.cores.includes(core)) || s.shells[tube].core === core) return s;
  return { ...s, fresh: core === s.fresh ? null : s.fresh, shells: s.shells.map((x, i) => (i === tube ? { ...x, core } : x.core === core && core !== 'none' ? { ...x, core: 'none' } : x)) };
}

// ---- 星屋 ----
export const starPrice = (s, id) => STARS[id].price + Math.min(12, s.bought[id] ?? 0) * Math.round(STARS[id].price / 6);
export const canBuyStar = (s, id) => (s.stars[id] ?? 0) > 0 && s.coins >= starPrice(s, id) && !s.night;
export function buyStar(s, id) {
  if (!canBuyStar(s, id)) return s;
  return { ...s, coins: s.coins - starPrice(s, id), stars: { ...s.stars, [id]: s.stars[id] + 1 }, bought: { ...s.bought, [id]: (s.bought[id] ?? 0) + 1 } };
}
export const nextSize = (s, tube) => SIZES[s.shells[tube].size + 1] ?? null;
export function buySize(s, tube) {
  const z = nextSize(s, tube);
  if (!z || s.night || s.coins < z.price) return s;
  const sh = s.shells[tube];
  return { ...withShell(s, tube, { ...sh, size: sh.size + 1, slots: [...sh.slots, ...Array(z.slots - sh.slots.length).fill(null)] }), coins: s.coins - z.price };
}

// ---- 晩 ----
export function startNight(s, id) {
  if (s.night || !opened(s, id)) return s;
  const n = s.tried[id] ?? 0;
  return { ...s, fresh: null, nights: s.nights + 1, tried: { ...s.tried, [id]: n + 1 }, night: { id, n, sky: makeSky(id, n), used: [false, false, false], round: 0, shots: [], coins: 0, lit: 0, best: 0 } };
}
export const rounds = (id) => CREATURES[id].rounds ?? 1;
export const canFire = (s, tube) => !!s.night && !s.night.used[tube] && s.shells[tube].slots.some(Boolean) && !done(s.night.sky);
export const nightOver = (s) => !!s.night && (done(s.night.sky) || [0, 1, 2].every((t) => !canFire(s, t)));

// 打ち上げる。{ s, r（fire の結果）}
export function shoot(s, tube, aim, opt = {}) {
  if (!canFire(s, tube)) return { s, r: null };
  const n = s.night;
  const r = fire(n.sky, s.shells[tube], aim, opt);
  let sky = r.sky, used = n.used.map((u, i) => u || i === tube), round = n.round;
  // 2巡ある晩：3つとも打ったら、提灯を吊るし直してもう一度3つ打てる
  if (!done(sky) && round + 1 < rounds(n.id) && [0, 1, 2].every((t) => used[t] || !s.shells[t].slots.some(Boolean))) { used = [false, false, false]; round++; sky = { ...sky, lanterns: makeSky(n.id, n.n).lanterns, ropes: [] }; }
  const night = { ...n, sky, used, round, shots: [...n.shots, { tube, aim, shell: s.shells[tube] }], coins: n.coins + r.coins, lit: n.lit + r.lit, best: Math.max(n.best, r.best) };
  return { s: { ...s, night, big: Math.max(s.big, r.best) }, r };
}

// 祝儀の内わけ
export function tally(s) {
  const n = s.night, c = CREATURES[n.id], k = c.tier + 1, won = done(n.sky);
  const left = won ? n.used.filter((u, t) => !u && s.shells[t].slots.some(Boolean)).length : 0;
  return { won, first: won && !s.awake[n.id], lit: Math.round(n.lit * 0.35 * (1 + c.tier * 0.6)), bell: n.coins, wake: won ? 30 * k : 0, left: left * 15 * k, leftN: left };
}
export const tallySum = (t) => t.lit + t.bell + t.wake + t.left;

export function endNight(s) {
  if (!s.night) return s;
  const n = s.night, c = CREATURES[n.id], t = tally(s);
  let o = { ...s, night: null, coins: s.coins + tallySum(t) };
  if (t.won) {
    const old = s.awake[n.id];
    const shots = n.shots.length;
    o.awake = { ...s.awake, [n.id]: { times: (old?.times ?? 0) + 1, shots: Math.min(old?.shots ?? 99, shots), big: Math.max(old?.big ?? 0, n.best) } };
    if (!old) {
      const g = c.gift;
      o.fresh = g.star ?? g.core ?? null;
      if (g.star) o.stars = { ...o.stars, [g.star]: (o.stars[g.star] ?? 0) + g.n };
      if (g.core) o.cores = [...o.cores, g.core];
      if (g.sight) o.sight = o.sight + g.sight;
    }
  }
  return o;
}
export const allAwake = (s) => IDS.every((id) => s.awake[id]);
export const cleared = (s) => !!s.awake.ryu;

// 今やること
export function nextTask(s) {
  const n = s.night;
  if (n) {
    if (nightOver(s)) return done(n.sky) ? '目をさました！' : '夜が明けた';
    return '空を押して、咲かせる所を決めよう';
  }
  if (!s.awake.neko) return 'ねむり猫を花火で起こそう';
  if (s.fresh) return `玉づくりで、教わった${(STARS[s.fresh] ?? CORES[s.fresh]).name}を詰めよう`;
  const free = Object.keys(s.stars).some((id) => freeStars(s, id) > 0) && s.shells.some((sh) => sh.slots.some((x) => !x));
  if (free) return '玉づくりで、新しい星を玉に詰めよう';
  if (!cleared(s) && opened(s, 'ryu')) return '沖の空で、天の龍が待っている';
  const open = IDS.filter((id) => opened(s, id) && !s.awake[id]).length;
  if (open) return `眠っている生き物を選ぼう。会えるのは ${open} 匹`;
  return cleared(s) ? '好きな空で、大きな花火を' : '起こした生き物にもう一度会って、玉を育てよう';
}
export { CORES };
