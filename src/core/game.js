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
export const ownSize = (sh) => sh.own ?? sh.size;
export const nextSize = (s, tube) => SIZES[ownSize(s.shells[tube]) + 1] ?? null;
export function buySize(s, tube) {
  const z = nextSize(s, tube);
  if (!z || s.night || s.coins < z.price) return s;
  const own = ownSize(s.shells[tube]) + 1;
  return setSize({ ...withShell(s, tube, { ...s.shells[tube], own }), coins: s.coins - z.price }, tube, own);
}
// 手に入れた大きさまでなら、いつでも替えられる（小さい数字がほしい相手がいる）。前にその大きさで詰めた形があれば、残っている星で戻す
export function setSize(s, tube, size) {
  const sh = s.shells[tube];
  if (s.night || size === sh.size || size < 0 || size > ownSize(sh)) return s;
  const n = SIZES[size].slots, was = sh.memo?.[size], memo = { ...sh.memo, [sh.size]: sh.slots };
  const want = was ?? Array.from({ length: n }, (_, i) => sh.slots[i] ?? null);
  let o = withShell(s, tube, { ...sh, size, memo, slots: Array(n).fill(null) });
  want.forEach((star, i) => { if (star && freeStars(o, star) > 0) o = withShell(o, tube, { ...o.shells[tube], slots: o.shells[tube].slots.map((x, k) => (k === i ? star : x)) }); });
  return o;
}

// ---- 晩 ----
export const hasShell = (s) => s.shells.some((sh) => sh.slots.some(Boolean));
export function startNight(s, id) {
  if (s.night || !opened(s, id) || !hasShell(s)) return s;
  const n = s.tried[id] ?? 0;
  return { ...s, nights: s.nights + 1, tried: { ...s.tried, [id]: n + 1 }, night: { id, n, sky: makeSky(id, n), used: [false, false, false], round: 0, shots: [], coins: 0, lit: 0, best: 0 } };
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

// 判：一番大きい数字が、その晩の眠りの何倍になったか（1 銅＝起こした・2 銀＝10倍・3 金＝100倍）
export const nightNeed = (n) => Math.max(...n.sky.goals.map((g) => g.need));
export const rankOf = (best, need) => (best >= need * 100 ? 3 : best >= need * 10 ? 2 : 1);
export const digits = (v) => Math.max(0, String(Math.floor(v)).length);
// 祝儀の内わけ
export function tally(s) {
  const n = s.night, c = CREATURES[n.id], k = c.tier + 1, won = done(n.sky);
  const d = n.best ? digits(n.best) : 0, rank = won ? rankOf(n.best, nightNeed(n)) : 0, was = s.awake[n.id] ? s.awake[n.id].rank ?? 1 : 0;
  return { won, first: won && !s.awake[n.id], rank, silver: rank >= 2 && was < 2 ? 120 * k : 0, gold: rank === 3 && was < 3 ? 300 * k : 0, lit: Math.round(n.lit * 0.35 * (1 + c.tier * 0.6)), bell: n.coins, wake: won ? 30 * k : 0, see: won || !n.shots.length ? 0 : 10 * k, big: d * 4 * k, digits: d };
}
export const tallySum = (t) => t.lit + t.bell + t.wake + t.see + t.big + t.silver + t.gold;

export function endNight(s) {
  if (!s.night) return s;
  const n = s.night, c = CREATURES[n.id], t = tally(s);
  let o = { ...s, night: null, coins: s.coins + tallySum(t) };
  if (t.won) {
    const old = s.awake[n.id];
    const shots = n.shots.length;
    o.awake = { ...s.awake, [n.id]: { times: (old?.times ?? 0) + 1, shots: Math.min(old?.shots ?? 99, shots), big: Math.max(old?.big ?? 0, n.best), rank: Math.max(old?.rank ?? 1, t.rank) } };
    if (!old) {
      const g = c.gift;
      o.fresh = g.star ?? g.core ?? null;
      if (g.star) o.stars = { ...o.stars, [g.star]: (o.stars[g.star] ?? 0) + g.n };
      if (g.core) o.cores = [...o.cores, g.core];
      if (g.sight) o.sight = Math.max(o.sight, g.sight); // くま 1（何けたか）・龍 2（数そのもの）
    }
  }
  return o;
}
export const allAwake = (s) => IDS.every((id) => s.awake[id]);
export const cleared = (s) => !!s.awake.ryu;

// 今やること
// 道が長いほどよい、とは言えない相手には、別の助言を出す
const TIPS = { shika: '驚かせない、小さめの数を届けよう', kitsune: '小さい玉や1種類の玉なら、1けたも出せる', kingyo: '泳いで来る先で咲かせよう' };
export const aimTask = (id) => TIPS[id] ?? '火の道が長くなる所を押そう';
export function nextTask(s) {
  const n = s.night;
  if (n) {
    if (nightOver(s)) return done(n.sky) ? '目をさました！' : '夜が明けた';
    return aimTask(n.id);
  }
  if (!s.awake.neko) return 'ねむり猫を花火で起こそう';
  if (s.fresh) return `玉づくりで、教わった${(STARS[s.fresh] ?? CORES[s.fresh]).name}を詰めよう`;
  const free = Object.keys(s.stars).some((id) => freeStars(s, id) > 0) && s.shells.some((sh) => sh.slots.some((x) => !x));
  if (!hasShell(s)) return '玉づくりで、玉に星を詰めよう';
  if (free) return '玉づくりで、新しい星を玉に詰めよう';
  if (!cleared(s) && opened(s, 'ryu')) return '沖の空で、天の龍が待っている';
  const open = IDS.filter((id) => opened(s, id) && !s.awake[id]).length;
  if (open) return `眠っている生き物を選ぼう。会えるのは ${open} 匹`;
  return cleared(s) ? '全部の生き物で、金の判を取ろう' : '起こした生き物にもう一度会って、玉を育てよう';
}
// 保存の中身が、今の決まりで読める形かを見る。読めれば足りない欄を補って返し、だめなら null
export function checkSave(o) {
  try {
    const num = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0;
    if (o?.v !== SAVE_VERSION || !num(o.coins) || !num(o.nights) || !Array.isArray(o.cores) || !Array.isArray(o.shells) || o.shells.length !== 3) return null;
    if (!Object.entries(o.stars).every(([k, n]) => STARS[k] && num(n)) || !o.cores.every((c) => CORES[c]) || !Object.keys(o.awake).every((id) => CREATURES[id])) return null;
    if (!o.shells.every((sh) => SIZES[sh.size] && CORES[sh.core] && Array.isArray(sh.slots) && sh.slots.length === SIZES[sh.size].slots && sh.slots.every((x) => x === null || STARS[x]))) return null;
    const counts = (q) => (q && typeof q === 'object' && !Array.isArray(q) && Object.values(q).every(num) ? q : {});
    const memo = (q) => Object.fromEntries(Object.entries(q && typeof q === 'object' ? q : {}).filter(([z, l]) => SIZES[z] && Array.isArray(l) && l.length === SIZES[z].slots && l.every((x) => x === null || STARS[x])));
    const s = { ...newGame(), ...o, bought: counts(o.bought), tried: counts(o.tried), shells: o.shells.map((sh) => ({ ...sh, ...(sh.memo ? { memo: memo(sh.memo) } : {}), own: Math.min(SIZES.length - 1, Math.max(sh.size, num(sh.own) ? sh.own : 0)) })) };
    if (Object.keys(STARS).some((id) => freeStars(s, id) < 0)) return null;
    const n = s.night;
    if (n && !(CREATURES[n.id] && num(n.n) && n.used?.length === 3 && Array.isArray(n.shots) && n.sky?.lanterns?.every((l) => num(l.x) && num(l.y)) && n.sky.goals.length === makeSky(n.id, n.n).goals.length)) s.night = null;
    return s;
  } catch { return null; }
}
export { CORES };
