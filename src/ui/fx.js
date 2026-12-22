// 花火の粒と、打ち上げの出来事（core/sky.js の log）の再生。計算はもう終わっていて、ここは見せるだけ。
import { V, useWorld } from './view.js';
import { STARS } from '../core/stars.js';
import { STAR_SPEED, SPEED, H } from '../core/sky.js';
import { digitColor, big, SERIF } from './art.js';
import { snd } from './sound.js';

const MAX = 4200;
let P = []; // 粒：[x,y,vx,vy,寿命,はじめの寿命,色,大きさ,落ちる強さ,抵抗,またたき]
let labels = []; // 数字の札
let rings = [];
let idle = 0, org = 0;
export const setOrigin = (x) => { org = x; }; // 晩は、その場所の左はしが 0
export let glow = 0; // 空の明るさ（見物人と水が使う）
let glowC = '#ffd9a0', glowX = 0, glowY = 200;
export function clearFx() { P = []; labels = []; rings = []; glow = 0; }
export const busyFx = () => P.length > 0 || labels.length > 0;

const add = (x, y, vx, vy, life, color, size, grav = 40, drag = 1.6, tw = 0) => { if (P.length < MAX) P.push([x, y, vx, vy, life, life, color, size, grav, drag, tw]); };
export function flash(x, y, c, k) { glow = Math.min(1.4, glow + k); glowC = c; glowX = x; glowY = y; }
// 丸く開く花（菊の花びらのように、輪を重ねる）
export function bloom(x, y, color, { n = 24, r = 40, size = 1.8, life = 0.8, core = '#ffffff', grav = 26 } = {}) {
  const v = r * 2.3, off = Math.random();
  for (let i = 0; i < n; i++) { const a = ((i + off) / n) * 6.283, q = 0.92 + Math.random() * 0.12; add(x, y, Math.cos(a) * v * q, Math.sin(a) * v * q, life * (0.8 + Math.random() * 0.35), color, size, grav, 2.3); }
  for (let i = 0; i < n * 0.5; i++) { const a = Math.random() * 6.283, q = 0.3 + Math.random() * 0.35; add(x, y, Math.cos(a) * v * q, Math.sin(a) * v * q, life * 0.7, core, size * 0.8, grav, 2.3); }
  rings.push({ x, y, r: 4, v: v * 0.55, a: 0.7, c: color });
}
export function label(x, y, text, color, size, keep = 0.9) { labels.push({ x, y, text, color, size, t: 0, keep }); if (labels.length > 70) labels.shift(); }

export function stepFx(dt) {
  glow = Math.max(0, glow - dt * (0.9 + glow));
  for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p[4] -= dt; if (p[4] <= 0) { P[i] = P[P.length - 1]; P.pop(); continue; } const k = Math.exp(-p[9] * dt); p[2] *= k; p[3] = p[3] * k + p[8] * dt; p[0] += p[2] * dt; p[1] += p[3] * dt; }
  for (const r of rings) { r.r += r.v * dt; r.v *= Math.exp(-3 * dt); r.a -= dt * 1.7; } rings = rings.filter((r) => r.a > 0);
  for (const l of labels) l.t += dt; labels = labels.filter((l) => l.t < l.keep);
}
// 粒の板：前の絵を少しずつ薄くして、尾を引かせる
export function drawFx(c, dt) {
  c.setTransform(1, 0, 0, 1, 0, 0);
  if (!P.length && !rings.length) { idle += dt; if (idle > 0.7) { c.clearRect(0, 0, c.canvas.width, c.canvas.height); if (idle < 1.5) idle = 1.5; return; } } else idle = 0;
  c.globalCompositeOperation = 'destination-out'; c.fillStyle = `rgba(0,0,0,${1 - Math.exp(-dt * 9)})`; c.fillRect(0, 0, c.canvas.width, c.canvas.height);
  c.globalCompositeOperation = 'lighter'; useWorld(c); c.translate(org, 0); c.lineCap = 'round';
  for (const p of P) { const q = p[4] / p[5]; c.globalAlpha = Math.min(1, q * 1.7) * (p[10] ? 0.4 + 0.6 * Math.abs(Math.sin(p[4] * 38)) : 1); c.strokeStyle = p[6]; c.lineWidth = p[7] * (0.45 + 0.55 * q); c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[0] - p[2] * 0.04 - 0.01, p[1] - p[3] * 0.04); c.stroke(); }
  for (const r of rings) { c.globalAlpha = r.a * 0.5; c.strokeStyle = r.c; c.lineWidth = 1.6; c.beginPath(); c.arc(r.x, r.y, r.r, 0, 7); c.stroke(); }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
}
export function drawGlow(c) { if (glow < 0.02) return; c.save(); c.translate(org, 0); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(glowX, glowY, 10, glowX, glowY, 620); g.addColorStop(0, glowC); g.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = Math.min(0.42, glow * 0.24); c.fillStyle = g; c.fillRect(glowX - 640, -400, 1280, 1040); c.restore(); }
export function drawLabels(c) {
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  for (const l of labels) { const q = l.t / l.keep, z = l.size * (q < 0.12 ? 0.6 + q * 4 : 1.08 - Math.min(0.08, (q - 0.12) * 0.4)); c.globalAlpha = q > 0.7 ? (1 - q) / 0.3 : 1; c.font = `800 ${z}px ${SERIF}`; c.lineWidth = Math.max(3, z * 0.2); c.strokeStyle = 'rgba(20,14,50,.9)'; c.strokeText(l.text, l.x, l.y - q * 14); c.fillStyle = l.color; c.fillText(l.text, l.x, l.y - q * 14); }
  c.globalAlpha = 1;
}

// 打ち上げの再生。world：{ lanterns, goals, clouds, goalAt }（画面用の写し。出来事に合わせて書き換える）
export function makeShow({ log, end, world, shell, aim, from, onDone, onGoal }) {
  const RISE = 0.85, power = shell.size;
  let t = -RISE, i = 0, finished = false, risen = false;
  const comets = [], sparks = [];
  let tail = 0, peak = 0;
  log = [...log].sort((a, b) => a.t - b.t);
  const L = world.lanterns;
  function run(e) {
    if (e.e === 'shell') {
      flash(e.x, e.y, '#ffe2b0', 0.8 + power * 0.12); snd.boom(power);
      const cs = shell.slots.filter(Boolean).map((s) => STARS[s].color);
      bloom(e.x, e.y, cs[0] ?? '#ffd76a', { n: 40 + power * 12, r: 58 + power * 9, size: 2, life: 1.1 }); bloom(e.x, e.y, cs[Math.floor(cs.length / 2)] ?? '#fff', { n: 22, r: 32, life: 0.8 });
    } else if (e.e === 'star') comets.push({ ...e, t0: e.t, dur: e.len / STAR_SPEED, fdur: e.fall / STAR_SPEED, c: STARS[e.id].color, em: 0 });
    else if (e.e === 'hit') { const l = L[e.j]; if (!l) return; l.sum = e.sum; if (l.st !== 1 && l.k !== 'oo') { l.st = 1; l.t1 = t; } else if (l.k === 'oo' && e.sum >= l.th) l.st = 1; l.hot = Math.min(1.5, (l.hot ?? 0) + 0.4); for (let k = 0; k < 4; k++) add(l.x, l.y, (Math.random() - 0.5) * 90, (Math.random() - 0.5) * 90, 0.3, digitColor(e.v), 1.4); } else if (e.e === 'burst') {
      const l = L[e.j]; l.st = 2; l.val = e.v; const c = digitColor(e.v), lg = Math.log10(1 + e.v);
      bloom(l.x, l.y, c, { n: 20 + Math.round(lg * 7), r: 34 + lg * 13 + (l.k === 'oo' ? 60 : 0), size: 1.8 + lg * 0.2, life: 0.85 + lg * 0.09 });
      if (lg > 2.3) bloom(l.x, l.y, lg > 4 ? '#ffffff' : '#ffd76a', { n: 12 + Math.round(lg * 2), r: 18 + lg * 8, size: 1.6, life: 0.7 }); // 3けたからは二重の花
      flash(l.x, l.y, c, 0.14 + lg * 0.05); snd.spark(e.v); const top = e.v > peak; if (top) peak = e.v; if (e.v >= peak * 0.12) label(l.x, l.y - 4, big(e.v), c, (top ? 16 : 12) + lg * (top ? 3.6 : 2.8), top ? 1.25 : 0.8); // 育っている所の数字だけ出す if (e.coin) label(l.x, l.y + 18, `祝儀 ＋${e.coin}`, '#ffd24a', 12, 1.3);
    } else if (e.e === 'spark' || e.e === 'hop' || e.e === 'jump') {
      const a = L[e.from], b = e.goal != null ? null : L[e.to]; if (!a) return;
      sparks.push({ x0: a.x, y0: a.y, b, g: e.goal, t0: e.t, t1: e.t1, c: e.e === 'jump' ? '#ffffff' : e.v ? digitColor(e.v) : '#ffe14a', w: e.v ? 1.6 + Math.log10(1 + e.v) * 0.42 : 2, far: e.e === 'jump' }); if (e.e === 'jump') snd.rise();
    } else if (e.e === 'goal') {
      const g = world.goals[e.g]; if (e.ok) { g.got = e.got; g.pop = 1; } if (e.awake && !g.awake) { g.awake = true; g.pop = 2; const q = world.at(g, Math.max(0, t)); for (let k = 0; k < 3; k++) bloom(q.x, q.y, ['#ffe45e', '#ff9ad2', '#8fe6ff'][k], { n: 34, r: 60 + k * 34, size: 2.4, life: 1.2 }); flash(q.x, q.y, '#fff0c0', 1); snd.awake(); }
      const q = world.at(g, Math.max(0, t)); label(q.x + (Math.random() - 0.5) * g.rx, q.y - g.ry * 0.3 - Math.random() * 20, e.ok ? big(e.v) : '…', e.ok ? digitColor(e.v) : '#aab4e0', e.ok ? 17 + Math.log10(1 + e.v) * 4 : 16, 0.9); if (e.ok) snd.goal(Math.min(1, e.got / g.need)); else snd.miss(); onGoal?.(e);
    } else if (e.e === 'late') { const l = L[e.j]; if (l) for (let k = 0; k < 5; k++) add(l.x + (Math.random() - 0.5) * 12, l.y, (Math.random() - 0.5) * 60, 10 + Math.random() * 50, 0.45, '#8a86b8', 1.5, 90); } else if (e.e === 'flee') { const g = world.goals[e.g], q = world.at(g, t); g.got = e.got ?? 0; g.scare = 1; label(q.x, q.y - g.ry - 10, `${big(e.v)} びくっ！`, '#ffb0c0', 22, 1.6); snd.flee(); } else if (e.e === 'mark') { const l = L[e.j]; l.add = e.add; l.mul = e.mul; l.k = e.k; bloom(l.x, l.y, e.mul > 1 ? '#ffd24a' : '#dfe9ff', { n: 10, r: 18, life: 0.4 }); snd.prep(); } else if (e.e === 'hang') { L[e.j] = { x: e.x, y: e.y, k: 'ko', add: 1, mul: 1, st: 0, sum: 0 }; bloom(e.x, e.y, '#ff9fd0', { n: 10, r: 16, life: 0.4 }); snd.prep(); } else if (e.e === 'pull') { for (const [j, x, y, add, k] of e.mv) { L[j].tx = x; L[j].ty = y; L[j].add = add; L[j].k = k; } bloom(e.x, e.y, '#63e0c8', { n: 20, r: 30, life: 0.5 }); snd.prep(); world.dirty = true; } else if (e.e === 'rehang') { for (const [j, add, k] of e.js) { L[j].st = 0; L[j].val = null; L[j].sum = 0; L[j].add = add; L[j].k = k; } bloom(e.x, e.y, '#9be86b', { n: 20, r: 34, life: 0.6 }); snd.prep(); world.dirty = true; } else if (e.e === 'rope') { for (let k = 1; k < e.js.length; k++) world.ropes.push([e.js[k - 1], e.js[k]]); snd.prep(); } else if (e.e === 'split') bloom(e.x, e.y, '#c58bff', { n: e.n * 4, r: e.r * 0.8, life: 0.5 });
  }
  const pos = (x0, y0, x1, y1, q) => [x0 + (x1 - x0) * q, y0 + (y1 - y0) * q];
  return {
    end, get t() { return t; },
    step(dt) {
      t += dt;
      if (t < 0) { // のぼる玉
        if (!risen) { risen = true; snd.rise(); }
        const q = 1 - (1 - (t + RISE) / RISE) ** 2, [x, y] = pos(from.x, from.y, aim.x, aim.y, q); for (let k = 0; k < 3; k++) add(x + (Math.random() - 0.5) * 3, y + (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 18, 30 + Math.random() * 40, 0.45, k ? '#ffb45e' : '#fff6d8', 1.8 + power * 0.25, 60); return;
      }
      while (i < log.length && log[i].t <= t) run(log[i++]);
      for (const c of comets) {
        const q = t - c.t0; if (q > c.dur + c.fdur + 0.05) { c.dead = true; continue; }
        const [x, y] = q < c.dur ? pos(c.x0, c.y0, c.x1, c.y1, q / Math.max(0.01, c.dur)) : [c.x1, c.y1 + (q - c.dur) * STAR_SPEED];
        const long = c.id === 'kamuro' || c.id === 'yanagi'; for (let k = 0; k < (long ? 3 : 2); k++) add(x + (Math.random() - 0.5) * 3, y + (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14 + (long ? 10 : 0), long ? 0.9 : 0.42, c.c, c.id === 'botan' ? 4 : 2.3, long ? 34 : 14, 1.6, long ? 1 : 0);
      }
      for (let k = comets.length - 1; k >= 0; k--) if (comets[k].dead) comets.splice(k, 1);
      for (let k = sparks.length - 1; k >= 0; k--) { const s = sparks[k]; if (t >= s.t1) { sparks.splice(k, 1); continue; } const to = s.b ?? world.at(world.goals[s.g], s.t0); const q = Math.max(0, (t - s.t0) / Math.max(0.01, s.t1 - s.t0)); const [x, y] = pos(s.x0, s.y0, to.x, to.y, q); const arc = Math.sin(q * Math.PI) * (s.far ? 60 : 7); add(x, y - arc, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12, s.far ? 0.6 : 0.26, s.c, s.w * 1.3, 12); }
      if (i >= log.length && !comets.length && !sparks.length) { tail += dt; if (tail > 0.7 && !finished) { finished = true; onDone(); } }
    },
    // すぐ終わりまで（見ている間に画面を離れる時など）
    skip() { while (i < log.length) { t = Math.max(t, log[i].t); run(log[i++]); } comets.length = 0; sparks.length = 0; tail = 1; if (!finished) { finished = true; onDone(); } },
  };
}
// 起きた生き物・題名のための、ひとりでに上がる花火
const SHOWC = ['#ff8a3c', '#ffd76a', '#ff4f79', '#8fe6ff', '#c58bff', '#9be86b', '#ff9fd0'];
export function ambient(x, y, quiet = true) { const c = SHOWC[Math.floor(Math.random() * SHOWC.length)], d = SHOWC[Math.floor(Math.random() * SHOWC.length)], r = 46 + Math.random() * 50; bloom(x, y, c, { n: 44, r, size: 2, life: 1.4 }); bloom(x, y, d, { n: 24, r: r * 0.55, size: 1.8, life: 1.1 }); flash(x, y, c, 0.5); if (!quiet) snd.boom(0); }
export { SPEED, H };
