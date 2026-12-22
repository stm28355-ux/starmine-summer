// 晩ごとの空を種から作る。同じ生き物・同じ種なら、いつも同じ空。
import { rand } from './rng.js';
import { CREATURES } from './creatures.js';
import { SKIES } from './skies.js';
import { W, H, mk, blocked } from './sky.js';

export function rng(seed) { let s = seed >>> 0; return () => { const [v, n] = rand(s); s = n; return v; }; }
const hash = (str) => { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

// 晩の空：n は何晩目か（選んである空を順に使う）
export function makeSky(id, n) {
  const list = SKIES[id];
  const [seed, need] = list[n % list.length];
  return genSky(id, seed, need);
}

export function genSky(id, seed, need = CREATURES[id].range?.[0] ?? 0) {
  const c = CREATURES[id];
  const r = rng(hash(id) + seed * 7919);
  const int = (a, b) => a + Math.floor(r() * (b - a + 1));
  const g = c.gen;

  // 生き物の場所
  const goals = [];
  const nice = (v) => { const k = 10 ** Math.max(0, Math.floor(Math.log10(v)) - 1); return Math.max(2, Math.round(v / k) * k); };
  const min = c.shell ? nice(need / c.shell) : null;
  const base = (b) => ({ rx: b.rx, ry: b.ry, need: b.need ?? need * (b.weight ?? 1), got: 0, awake: false, ...(b.min ?? min ? { min: b.min ?? min } : {}), ...(b.max ? { max: b.max } : {}), ...(c.flee ? { flee: c.flee } : {}), ...(c.oneShot ? { oneShot: true } : {}) });
  if (c.scatter) {
    c.body.forEach((b, i) => { let x, y, t = 0; do { x = 80 + r() * (W - 160); y = 60 + r() * (H - 130); } while (t++ < 200 && goals.some((o) => Math.hypot(o.x - x, o.y - y) < 190)); goals.push({ ...base(b), x, y, i }); });
  } else if (c.pair) {
    const left = 110 + r() * 120, y1 = 100 + r() * 220, y2 = 100 + r() * 220;
    goals.push({ ...base(c.body[0]), x: left, y: y1, pair: 1 }, { ...base(c.body[1]), x: left + c.apart + r() * 120, y: y2, pair: 0 });
  } else if (c.apart) {
    // 並んだ体（きつねの尾・うみへび・龍）：波うつ線の上に並べる
    const n = c.body.length, dir = r() < 0.5 ? 1 : -1, x0 = W / 2 - dir * (c.apart * (n - 1)) / 2, ph = r() * 6.28, amp = 70 + r() * 50;
    c.body.forEach((b, i) => goals.push({ ...base(b), x: x0 + dir * c.apart * i, y: 200 + Math.sin(ph + i * 1.5) * amp, i }));
    if (c.order) goals.forEach((o, i) => { if (i) o.after = i - 1; });
    if (id === 'kitsune') { const p = goals.map((o) => [o.x, o.y]); const k = int(0, 2); goals.forEach((o, i) => { [o.x, o.y] = p[(i + k) % 3]; }); }
  } else {
    const side = r();
    const x = g.easy ? 800 + r() * 120 : side < 0.42 ? 110 + r() * 170 : side < 0.84 ? W - 110 - r() * 170 : W / 2 + (r() - 0.5) * 240;
    const wide = c.body[0].rx > 100;
    goals.push({ ...base(c.body[0]), x: wide ? 260 + r() * (W - 520) : x, y: wide ? 90 : g.easy ? 170 : 85 + r() * 190 });
  }
  if (c.head) goals[goals.length - 1].afterAll = true;
  const G = goals[0];
  if (c.swim) { G.x = W / 2; G.y = 220; G.swim = { ...c.swim, p: r() * 6.28, w: c.swim.w * (r() < 0.5 ? 1 : -1) }; }
  if (c.hops) { G.hops = [[G.x, G.y]]; while (G.hops.length < c.hops) { const x = 90 + r() * (W - 180), y = 80 + r() * 210; if (G.hops.every(([a, b]) => Math.hypot(a - x, b - y) > 260)) G.hops.push([x, y]); } G.hop = 0; }

  // 雲・風・すき間
  const clouds = Array.from({ length: c.clouds ?? 0 }, (_, i) => ({ x: 150 + (i + r()) * (W - 300) / c.clouds, y: 120 + r() * 240, rx: 82 + r() * 34, ry: 30 + r() * 12 }));
  const an = r() < 0.5 ? (r() - 0.5) * 0.9 : Math.PI + (r() - 0.5) * 0.9;
  const wind = c.wind ? [Math.cos(an) * c.wind, Math.sin(an) * c.wind] : null;
  if (wind) G.x = wind[0] > 0 ? W - 120 - r() * 130 : 120 + r() * 130;
  const holes = Array.from({ length: g.holes ?? 0 }, () => ({ x: 90 + r() * (W - 180), y: 50 + r() * (H - 90), r: 62 + r() * 48 }));

  // 提灯
  const spots = [...goals, ...(G.hops ? G.hops.slice(1).map(([x, y]) => ({ ...G, x, y })) : [])];
  const ls = [];
  const gap = g.N > 80 ? 42 : 46;
  for (let t = 0; ls.length < g.N && t < 9000; t++) {
    const x = 26 + r() * (W - 52), y = 28 + r() * (H - 56);
    if (!c.swim && spots.some((o) => Math.hypot((x - o.x) / (o.rx + 22), (y - o.y) / (o.ry + 24)) < 1)) continue;
    if (x < 135 && y < 88) continue; // 左上は札が下がっている
    if (!c.swim && spots.some((o) => { const below = o.y + o.ry + 62 < 498, top = below ? o.y + o.ry : o.y - o.ry - 62; return Math.abs(x - o.x) < 74 && y > top - 4 && y < top + 80; })) continue; // 木札（あと いくつ）の所は空ける
    if (holes.some((h) => Math.hypot(x - h.x, y - h.y) < h.r)) continue;
    if (ls.some((l) => Math.hypot(l.x - x, l.y - y) < gap)) continue;
    ls.push(mk(Math.round(x), Math.round(y)));
  }
  let at = 0;
  const take = (n, fn) => { for (let i = 0; i < n && at < ls.length; i++) fn(ls[at++]); };
  take(g.bai ?? 0, (l) => { l.k = 'bai'; l.mul = r() < 0.16 ? 3 : 2; });
  take(g.plus ?? 0, (l) => { l.k = 'plus'; l.add = int(g.p[0], g.p[1]); });
  take(g.ha ?? 0, (l) => { l.k = 'ha'; });
  take(g.nure ?? 0, (l) => { l.k = 'nure'; });
  take(g.naga ?? 0, (l) => { l.k = 'naga'; });
  take(g.oo ?? 0, (l) => { l.k = 'oo'; l.th = g.th; });
  take(3, (l) => { l.k = 'suzu'; l.coin = 4 + c.tier * 3; });
  return { id, seed, need, lanterns: ls, goals, clouds, wind, ropes: [], rain: c.rain ?? 0, drift: c.drift ?? 0 };
}
export { blocked };
