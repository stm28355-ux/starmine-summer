// 空の決まり（純粋な関数）。乱数は使わない。同じ空・同じ玉・同じ狙いなら、いつも同じ結果になる。
// 提灯に火がつくと、FUSE 秒のあいだに届いた数字を全部足し、印（＋・×）をかけて、届く所の提灯と生き物へ同じ数字を送る。
import { STARS, SIZES, iroOf } from './stars.js';

export const W = 1100;
export const H = 470;
export const REACH = 95; // 提灯の火が届く長さ
export const SPEED = 260; // 火の粉の速さ（1秒に）
export const STAR_SPEED = 330;
export const FUSE = 0.45; // 火がついてから咲くまで
export const HIT = 19; // 星が提灯に当たる幅

// 提灯の種類
export const LANTERNS = {
  maru: { name: '丸提灯', desc: 'まわりの提灯へ火を送る' },
  plus: { name: '赤提灯', desc: '届いた数字に、書いてある数を足す' },
  bai: { name: '金提灯', desc: '届いた数字を、書いてある倍にする' },
  naga: { name: '長提灯', desc: '上と下にだけ、遠くまで火を送る' },
  oo: { name: '大提灯', desc: '書いてある数がたまるまで咲かない。咲くと3倍にして遠くまで送る' },
  nure: { name: '濡れ提灯', desc: 'なかなか咲かない。そのぶん多くの火を集める' },
  ha: { name: '葉っぱ提灯', desc: 'たぬきが化けている。届いた数字が1に戻る' },
  suzu: { name: '鈴提灯', desc: '火がつくと祝儀がもらえる' },
  ko: { name: '小提灯', desc: '浮き星が吊るした提灯。火の届く長さが短い' },
};

export const mk = (x, y, k = 'maru', o = {}) => ({ x, y, k, add: 1, mul: 1, ...o });

const reachOf = (l) => (l.k === 'oo' ? 170 : l.k === 'ko' ? 66 : REACH);
const fuseOf = (l) => (l.k === 'nure' ? FUSE * 2.6 : FUSE);

// 風・火の届く長さ（玉の芯で変わる）
export const KAZE = 0.32;
export function envOf(sky, shell, aim) {
  const a = (aim?.rot ?? 0) - Math.PI / 2;
  const core = shell?.core;
  return { wind: core === 'kaze' && aim ? [Math.cos(a) * KAZE, Math.sin(a) * KAZE] : sky.wind ?? null, stretch: core === 'nobi' ? 1.1 : 1 };
}

// 雲（楕円）が、2点の間をさえぎるか
export function blocked(clouds, x1, y1, x2, y2) {
  for (const c of clouds) {
    const ax = (x1 - c.x) / c.rx, ay = (y1 - c.y) / c.ry, bx = (x2 - c.x) / c.rx, by = (y2 - c.y) / c.ry;
    const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
    const t = L ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / L)) : 0;
    const px = ax + dx * t, py = ay + dy * t;
    if (px * px + py * py < 1) return true;
  }
  return false;
}

// 提灯 l の火が (x,y) に届くか。env：{ wind:[x,y]|null, stretch }
export function reaches(l, x, y, env, extra = 0) {
  const dx = x - l.x, dy = y - l.y, d = Math.hypot(dx, dy) - extra;
  if (l.k === 'naga') return Math.abs(dx) <= 26 + extra && Math.abs(dy) - extra <= 230 * env.stretch;
  let R = reachOf(l) * env.stretch;
  if (env.wind) R *= 1 + (dx * env.wind[0] + dy * env.wind[1]) / (d + extra || 1);
  return d <= R;
}

// 生き物の体（楕円）までの、外側からの距離
export const goalDist = (g, x, y) => {
  const k = Math.hypot((x - g.x) / g.rx, (y - g.y) / g.ry);
  return k <= 1 ? 0 : Math.hypot(x - g.x, y - g.y) * (1 - 1 / k);
};
// 動く生き物は、時刻 t の場所
export const goalAt = (g, t) => (g.swim ? { ...g, x: g.x + Math.cos(t * g.swim.w + g.swim.p) * g.swim.ax, y: g.y + Math.sin(t * g.swim.w + g.swim.p) * g.swim.ay } : g);
function goalReach(l, g, env) {
  if (l.k === 'naga') return Math.abs(l.x - g.x) <= g.rx + 10 && Math.abs(l.y - g.y) - g.ry <= 230 * env.stretch ? Math.max(0, Math.abs(l.y - g.y) - g.ry) : -1;
  const d = goalDist(g, l.x, l.y);
  let R = reachOf(l) * env.stretch;
  if (env.wind) { const e = Math.hypot(g.x - l.x, g.y - l.y) || 1; R *= 1 + ((g.x - l.x) * env.wind[0] + (g.y - l.y) * env.wind[1]) / e; }
  return d <= R ? d : -1;
}

// 線の上の提灯を近い順に。[{ j, t }]
function along(ls, x, y, dx, dy, range, ok) {
  const out = [];
  for (let j = 0; j < ls.length; j++) {
    if (!ok(ls[j])) continue;
    const px = ls[j].x - x, py = ls[j].y - y, t = px * dx + py * dy;
    if (t < -4 || t > range || Math.abs(px * dy - py * dx) > HIT) continue;
    out.push({ j, t: Math.max(0, t) });
  }
  return out.sort((a, b) => a.t - b.t);
}
const lit = (l) => l.st === 1 || l.st === 2;
// 雲で星が止まる長さ
function cut(clouds, x, y, dx, dy, range) {
  if (!clouds.length || !blocked(clouds, x, y, x + dx * range, y + dy * range)) return range;
  let lo = 0, hi = range;
  for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (blocked(clouds, x, y, x + dx * m, y + dy * m)) hi = m; else lo = m; }
  return lo;
}

// 玉の星が、どの向きへどう飛ぶか。画面の予告と本番が同じ関数を使う。
// 戻り値：[{ id, x0,y0,x1,y1, len, fall?, hits:[{j,t}], goal:{g,t}|null }]
export function starPaths(sky, shell, aim, half = 0) {
  const size = SIZES[shell.size];
  const far = shell.core === 'tou' ? 1.8 : shell.core === 'omo' ? 0.7 : 1;
  const ls = sky.lanterns, clouds = sky.clouds ?? [];
  const out = [];
  shell.slots.forEach((id, i) => {
    if (!id) return;
    const st = STARS[id];
    const a = aim.rot - Math.PI / 2 + ((i + half) / size.slots) * Math.PI * 2;
    const dx = Math.cos(a), dy = Math.sin(a);
    const range = cut(clouds, aim.x, aim.y, dx, dy, st.range * far);
    const p = { id, i, x0: aim.x, y0: aim.y, dx, dy, len: range, hits: [], goal: null };
    const fresh = (l) => l.st !== 2;
    if (id === 'kiku' || id === 'botan' || id === 'hachi' || id === 'kin') {
      const h = along(ls, aim.x, aim.y, dx, dy, range, fresh)[0];
      const g = id === 'kin' ? null : goalHit(sky, aim.x, aim.y, dx, dy, range);
      if (g && (!h || g.t < h.t)) { p.goal = g; p.len = g.t; } else if (h) { p.hits = [h]; p.len = h.t; }
    } else if (id === 'kamuro' || id === 'gin' || id === 'tsuna') {
      const g = id === 'kamuro' ? goalHit(sky, aim.x, aim.y, dx, dy, range) : null;
      if (g) { p.goal = g; p.len = g.t; }
      p.hits = along(ls, aim.x, aim.y, dx, dy, p.len, fresh);
    } else if (id === 'yanagi') {
      const sx = aim.x + dx * range, sy = aim.y + dy * range;
      const fall = cut(clouds, sx, sy, 0, 1, Math.min(st.fall * far, H + 20 - sy));
      p.fall = Math.max(0, fall);
      p.hits = along(ls, aim.x, aim.y, dx, dy, range, fresh);
      const seen = new Set(p.hits.map((h) => h.j));
      const g = goalHit(sky, sx, sy, 0, 1, p.fall);
      if (g) { p.goal = { g: g.g, t: range + g.t }; p.fall = g.t; }
      for (const h of along(ls, sx, sy, 0, 1, p.fall, fresh)) if (!seen.has(h.j)) p.hits.push({ j: h.j, t: range + h.t });
    }
    p.x1 = aim.x + dx * (id === 'yanagi' ? range : p.len); p.y1 = aim.y + dy * (id === 'yanagi' ? range : p.len);
    out.push(p);
  });
  return out;
}
// 千輪星が先で分かれた6つの、それぞれの当たり先
export function splitOf(sky, p) {
  const st = STARS.senrin, clouds = sky.clouds ?? [];
  return Array.from({ length: st.child }, (_, i) => {
    const an = (i / st.child) * Math.PI * 2 + Math.atan2(p.dy, p.dx), dx = Math.cos(an), dy = Math.sin(an);
    const r = cut(clouds, p.x1, p.y1, dx, dy, st.childRange);
    const h = along(sky.lanterns, p.x1, p.y1, dx, dy, r, (l) => l.st !== 2)[0], g = goalHit(sky, p.x1, p.y1, dx, dy, r);
    return g && (!h || g.t < h.t) ? { g } : { h };
  });
}
// 星が直に火をつける提灯：番号 → いくつの星が当たるか（作り替える星は数えない）
export function litBy(sky, paths) {
  const m = new Map(), put = (j) => m.set(j, (m.get(j) ?? 0) + 1);
  for (const p of paths) if (STARS[p.id].kind === 'light') { if (p.id === 'senrin') { for (const q of splitOf(sky, p)) if (q.h) put(q.h.j); } else for (const h of p.hits) put(h.j); }
  return m;
}
function goalHit(sky, x, y, dx, dy, range) {
  let best = null;
  sky.goals.forEach((g0, gi) => {
    if (g0.awake) return;
    const g = goalAt(g0, 0);
    // 楕円を円に直して交点を求める
    const ax = (x - g.x) / g.rx, ay = (y - g.y) / g.ry, bx = dx / g.rx, by = dy / g.ry;
    const A = bx * bx + by * by, B = ax * bx + ay * by, C = ax * ax + ay * ay - 1;
    if (C <= 0) { best = { g: gi, t: 0 }; return; }
    const D = B * B - A * C;
    if (D < 0) return;
    const t = (-B - Math.sqrt(D)) / A;
    if (t >= 0 && t <= range && (!best || t < best.t)) best = { g: gi, t };
  });
  return best;
}

const cloneSky = (s) => ({ ...s, lanterns: s.lanterns.map((l) => ({ ...l, sum: l.k === 'oo' ? l.sum ?? 0 : 0 })), goals: s.goals.map((g) => ({ ...g })), ropes: (s.ropes ?? []).slice() });

// 打ち上げる。sky は書き換えない。log が true なら、画面で流すための出来事も返す。
// 戻り値：{ sky, lit, best（一番大きい数字）, coins, end（終わりの時刻）, given（体ごとに、この玉で届いた数）, log }
export function fire(sky0, shell, aim, { log = false } = {}) {
  const sky = cloneSky(sky0);
  const ls = sky.lanterns, goals = sky.goals, clouds = sky.clouds ?? [];
  const power = SIZES[shell.size].power;
  const mult = shell.core === 'omo' ? 2.5 : shell.core === 'nobi' ? 0.5 : 1;
  const env = envOf(sky, shell, aim), iro = iroOf(shell);
  const numOf = (id) => Math.max(1, Math.round(STARS[id].num * power * mult * iro));
  const ev = log ? [] : null;
  const shotGot = goals.map(() => 0), given = goals.map(() => 0), came = goals.map(() => 0); // came：聞こえたかどうかに関わらず、届いた火の数
  let litN = 0, best = 0, coins = 0, end = 0;

  // 出来事の列（時刻の順）：[時刻, 種類, a, b, 値]
  const q = [];
  const push = (e) => { let i = q.length; q.push(e); while (i) { const p = (i - 1) >> 1; if (q[p][0] <= e[0]) break; q[i] = q[p]; i = p; } q[i] = e; };
  const pop = () => { const top = q[0], e = q.pop(); if (q.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= q.length) break; if (c + 1 < q.length && q[c + 1][0] < q[c][0]) c++; if (q[c][0] >= e[0]) break; q[i] = q[c]; i = c; } q[i] = e; } return top; };
  const HITL = 0, BURST = 1, GOAL = 2, FX = 3, SHELL = 4;

  push([0, SHELL, 0, 0, 0]);

  let jumps = shell.core === 'oi' ? 3 : 0, last = -1;
  while (q.length || jump()) {
    const [t, kind, a, b, v] = pop();
    if (kind !== FX) end = Math.max(end, t);
    if (kind === SHELL) {
      ev?.push({ t, e: 'shell', x: aim.x, y: aim.y, second: a > 0 });
      for (const p of starPaths(sky, shell, aim, a)) launch(t, p);
    } else if (kind === HITL) {
      const l = ls[a];
      if (l.st === 2) { ev?.push({ t, e: 'late', j: a, v }); continue; }
      l.sum += v;
      ev?.push({ t, e: 'hit', j: a, v, sum: l.sum, first: l.st !== 1 });
      if (l.k === 'oo') { if (l.sum >= l.th && l.st !== 1) { l.st = 1; push([t + FUSE, BURST, a, 0, 0]); } } else if (l.st !== 1) { l.st = 1; push([t + fuseOf(l), BURST, a, 0, 0]); }
    } else if (kind === BURST) {
      const l = ls[a];
      l.st = 2;
      litN++;
      const val = l.k === 'ha' ? 1 : (l.sum + l.add) * l.mul * (l.k === 'oo' ? 3 : 1);
      l.val = val;
      last = a;
      if (val > best) best = val;
      if (l.k === 'suzu') coins += l.coin ?? 5;
      ev?.push({ t, e: 'burst', j: a, v: val, coin: l.k === 'suzu' ? l.coin ?? 5 : 0 });
      for (let j = 0; j < ls.length; j++) {
        const m = ls[j];
        if (j === a || m.st === 2 || !reaches(l, m.x, m.y, env)) continue;
        if (clouds.length && blocked(clouds, l.x, l.y, m.x, m.y)) continue;
        send(t, a, j, val);
      }
      for (const r of sky.ropes) { const o = r[0] === a ? r[1] : r[1] === a ? r[0] : -1; if (o >= 0 && ls[o].st !== 2 && !reaches(l, ls[o].x, ls[o].y, env)) send(t, a, o, val); }
      goals.forEach((g0, gi) => {
        if (g0.awake) return;
        const g = goalAt(g0, t);
        const d = goalReach(l, g, env);
        if (d < 0 || (clouds.length && blocked(clouds, l.x, l.y, g.x, g.y))) return;
        const ta = t + d / SPEED;
        ev?.push({ t, e: 'spark', from: a, goal: gi, t1: ta, v: val });
        push([ta, GOAL, gi, a, val]);
      });
    } else if (kind === GOAL) {
      const g = goals[a];
      came[a]++;
      if (g.awake || g.scared) continue;
      let ok = true;
      if (g.min && v < g.min) ok = false;
      if (g.max && v > g.max) ok = false;
      if (g.flee && v > g.flee) { g.got -= shotGot[a]; shotGot[a] = 0; given[a] = 0; g.scared = true; ev?.push({ t, e: 'flee', g: a, v, got: g.got }); continue; }
      if (g.after != null && !goals[g.after].awake) ok = false;
      if (g.afterAll && goals.some((o) => o !== g && !o.awake)) ok = false;
      if (ok) { g.got += v; shotGot[a] += v; given[a] += v; if (g.got >= g.need) g.awake = true; }
      ev?.push({ t, e: 'goal', g: a, v, ok, got: g.got, awake: g.awake });
    } else if (kind === FX) a(t);
  }

  // 追い芯：火が途切れたら、最後に咲いた提灯から一番近い、まだの提灯へ
  function jump() {
    if (!jumps || last < 0) return false;
    let bj = -1, bd = 420;
    ls.forEach((l, j) => { if (lit(l)) return; const d = Math.hypot(l.x - ls[last].x, l.y - ls[last].y); if (d < bd) { bd = d; bj = j; } });
    if (bj < 0) return false;
    jumps--;
    const t0 = end + 0.25;
    ev?.push({ t: t0, e: 'jump', from: last, to: bj, t1: t0 + bd / STAR_SPEED });
    push([t0 + bd / STAR_SPEED, HITL, bj, 0, ls[last].val]);
    return true;
  }
  function send(t, from, to, val) {
    const d = Math.hypot(ls[from].x - ls[to].x, ls[from].y - ls[to].y);
    const ta = t + d / SPEED;
    ev?.push({ t, e: 'spark', from, to, t1: ta, v: val });
    push([ta, HITL, to, 0, val]);
  }
  function launch(t, p) {
    const st = STARS[p.id];
    const v = st.num ? numOf(p.id) : 0;
    ev?.push({ t, e: 'star', id: p.id, x0: p.x0, y0: p.y0, x1: p.x1, y1: p.y1, len: p.len, fall: p.fall ?? 0, v });
    const at = (d) => t + d / STAR_SPEED;
    const vf = (d) => (shell.core === 'tou' ? Math.max(1, Math.round(v * (1 + d / 70))) : v); // 遠芯：遠いほど大きい
    if (p.goal && st.kind === 'light') push([at(p.goal.t), GOAL, p.goal.g, -1, vf(p.goal.t)]);
    if (p.id === 'kiku' || p.id === 'botan' || p.id === 'kamuro' || p.id === 'yanagi') for (const h of p.hits) push([at(h.t), HITL, h.j, 0, vf(h.t)]);
    else if (p.id === 'hachi') { if (p.hits[0]) hop(at(p.hits[0].t), p.hits[0].j, st.hops, vf(p.hits[0].t)); } else if (p.id === 'gin') for (const h of p.hits) push([at(h.t), FX, (tt) => { const l = ls[h.j]; if (l.st === 2) return; l.add += v; if (l.k === 'maru' || l.k === 'ha') l.k = 'plus'; ev?.push({ t: tt, e: 'mark', j: h.j, add: l.add, mul: l.mul, k: l.k }); }, 0, 0]);
    else if (p.id === 'kin') { const h = p.hits[0]; if (h) push([at(h.t), FX, (tt) => { const l = ls[h.j]; if (l.st === 2) return; l.mul += 1; if (l.k === 'maru' || l.k === 'plus' || l.k === 'ha') l.k = 'bai'; ev?.push({ t: tt, e: 'mark', j: h.j, add: l.add, mul: l.mul, k: l.k }); }, 0, 0]); } else if (p.id === 'tsuna') { if (p.hits.length > 1) push([at(p.hits[p.hits.length - 1].t), FX, (tt) => { for (let i = 1; i < p.hits.length; i++) sky.ropes.push([p.hits[i - 1].j, p.hits[i].j]); ev?.push({ t: tt, e: 'rope', js: p.hits.map((h) => h.j) }); }, 0, 0]); } else if (p.id === 'uki') push([at(p.len), FX, (tt) => { const [x, y] = free(p.x1, p.y1); ls.push({ ...mk(x, y, 'ko'), sum: 0 }); ev?.push({ t: tt, e: 'hang', j: ls.length - 1, x, y }); }, 0, 0]);
    else if (p.id === 'yose') push([at(p.len), FX, (tt) => { const mv = []; ls.forEach((l, j) => { if (l.st === 2) return; const d = Math.hypot(l.x - p.x1, l.y - p.y1); if (d > st.reach) return; const k = Math.max(d * (1 - st.pull), Math.min(d, 30)) / (d || 1); l.x = p.x1 + (l.x - p.x1) * k; l.y = p.y1 + (l.y - p.y1) * k; l.add += v; if (l.k === 'maru') l.k = 'plus'; mv.push([j, l.x, l.y, l.add, l.k]); }); ev?.push({ t: tt, e: 'pull', x: p.x1, y: p.y1, mv }); }, 0, 0]);
    else if (p.id === 'tsugi') push([at(p.len), FX, (tt) => { const js = []; ls.forEach((l, j) => { if (l.st !== 2 || Math.hypot(l.x - p.x1, l.y - p.y1) > st.reach) return; l.st = 0; l.sum = 0; l.add += v; if (l.k === 'maru') l.k = 'plus'; js.push([j, l.add, l.k]); }); ev?.push({ t: tt, e: 'rehang', x: p.x1, y: p.y1, js }); }, 0, 0]);
    else if (p.id === 'senrin') push([at(p.len), FX, (tt) => {
      ev?.push({ t: tt, e: 'split', x: p.x1, y: p.y1, n: st.child, r: st.childRange });
      for (const { h, g } of splitOf(sky, p)) {
        if (g) push([tt + g.t / STAR_SPEED, GOAL, g.g, -1, vf(p.len)]);
        else if (h) push([tt + h.t / STAR_SPEED, HITL, h.j, 0, vf(p.len)]);
      }
    }, 0, 0]);
  }
  function hop(t, j, left, v) {
    push([t, HITL, j, 0, v]);
    if (!left) return;
    push([t, FX, (tt) => {
      let bj = -1, bd = STARS.hachi.hop;
      ls.forEach((l, k) => { if (k === j || lit(l)) return; const d = Math.hypot(l.x - ls[j].x, l.y - ls[j].y); if (d < bd && !(clouds.length && blocked(clouds, ls[j].x, ls[j].y, l.x, l.y))) { bd = d; bj = k; } });
      if (bj < 0) return;
      ev?.push({ t: tt, e: 'hop', from: j, to: bj, t1: tt + bd / STAR_SPEED });
      hop(tt + bd / STAR_SPEED, bj, left - 1, v);
    }, 0, 0]);
  }
  function free(x, y) {
    for (let r = 0; r <= 60; r += 10) for (let i = 0; i < 8; i++) {
      const nx = x + Math.cos(i * 0.785) * r, ny = y + Math.sin(i * 0.785) * r;
      if (nx > 15 && nx < W - 15 && ny > 15 && ny < H && ls.every((l) => l.st === 2 || Math.hypot(l.x - nx, l.y - ny) >= 28)) return [nx, ny];
    }
    return [x, y];
  }

  // 玉のあとの片付け
  for (const l of ls) {
    if (l.st === 1) l.st = 0;
    if (shell.core === 'nokori' && l.st === 2 && l.val != null && sky0.lanterns[ls.indexOf(l)]?.st !== 2) { l.st = 0; l.add = 1; l.mul = 1; l.val = null; l.sum = 0; if (l.k === 'plus' || l.k === 'bai') l.k = 'maru'; }
  }
  if (sky.rain) for (const l of ls) if (l.st !== 2) { l.add += sky.rain; if (l.k === 'maru') l.k = 'plus'; }
  goals.forEach((g) => {
    g.scared = false;
    if (g.awake) return;
    if (g.oneShot) g.got = 0;
    if (g.pair != null && goals[g.pair].awake) { goals[g.pair].awake = false; goals[g.pair].got = 0; g.got = 0; }
    if (g.hops) { g.hop = ((g.hop ?? 0) + 1) % g.hops.length; [g.x, g.y] = g.hops[g.hop]; }
  });
  if (sky.drift) sky.clouds = clouds.map((c) => ({ ...c, x: ((c.x + sky.drift + 200) % (W + 400)) - 200 }));
  return { sky, lit: litN, best, coins, end, given, came, log: ev };
}

// 提灯どうしの糸（火が走る道）。画面で見せる用。[{ a, b, both }]（both でなければ a → b だけ）
export function strings(sky, shell = null, aim = null) {
  const env = envOf(sky, shell, aim);
  const ls = sky.lanterns, clouds = sky.clouds ?? [];
  const out = [];
  for (let i = 0; i < ls.length; i++) {
    if (ls[i].st === 2) continue;
    for (let j = i + 1; j < ls.length; j++) {
      if (ls[j].st === 2) continue;
      const ab = reaches(ls[i], ls[j].x, ls[j].y, env), ba = reaches(ls[j], ls[i].x, ls[i].y, env);
      if (!ab && !ba) continue;
      if (clouds.length && blocked(clouds, ls[i].x, ls[i].y, ls[j].x, ls[j].y)) continue;
      out.push(ab && ba ? { a: i, b: j, both: true } : ab ? { a: i, b: j, both: false } : { a: j, b: i, both: false });
    }
  }
  return out;
}
// 生き物に届く提灯
export function feeders(sky, shell = null, aim = null) {
  const env = envOf(sky, shell, aim);
  const out = [];
  sky.lanterns.forEach((l, j) => {
    if (l.st === 2) return;
    sky.goals.forEach((g, gi) => { if (!g.awake && goalReach(l, goalAt(g, 0), env) >= 0 && !(sky.clouds?.length && blocked(sky.clouds, l.x, l.y, g.x, g.y))) out.push({ j, g: gi }); });
  });
  return out;
}
// 火がつく提灯から、体ごとに一番近い道：[{ n: 提灯いくつ分, path: [提灯の番号…] } | null]。長いほど数字が育ちやすい
export function routes(sky, hits, links = strings(sky), feed = feeders(sky)) {
  const prev = new Map(), dist = new Map(), q = [...hits], next = new Map();
  for (const j of q) { prev.set(j, -1); dist.set(j, 1); }
  const put = (a, b) => { if (!next.has(a)) next.set(a, []); next.get(a).push(b); };
  for (const e of links) { put(e.a, e.b); if (e.both) put(e.b, e.a); }
  for (const [a, b] of sky.ropes ?? []) if (sky.lanterns[a].st !== 2 && sky.lanterns[b].st !== 2) { put(a, b); put(b, a); }
  for (let i = 0; i < q.length; i++) for (const b of next.get(q[i]) ?? []) if (!dist.has(b)) { prev.set(b, q[i]); dist.set(b, dist.get(q[i]) + 1); q.push(b); }
  return sky.goals.map((g, gi) => {
    let best = null;
    for (const f of feed) if (f.g === gi && dist.has(f.j) && (!best || dist.get(f.j) < best.n)) best = { n: dist.get(f.j), j: f.j };
    if (!best || g.awake) return null;
    const path = [];
    for (let j = best.j; j >= 0; j = prev.get(j)) path.unshift(j);
    return { n: best.n, path };
  });
}
export const done = (sky) => sky.goals.every((g) => g.awake);
