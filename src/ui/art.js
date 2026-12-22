// 提灯・玉・星・台船の絵。提灯は同じ物を何度も描くので、一度描いた絵を使い回す。
import { V } from './view.js';
import { STARS } from '../core/stars.js';

export const SERIF = '"Yu Mincho","YuMincho","Hiragino Mincho ProN","Noto Serif JP",serif';
export const LINE = '#241f4d';
let sprites = new Map();
export const clearSprites = () => { sprites = new Map(); };
// 数字の大きさ（けた）ごとの色。連鎖の火も、数字の札も同じ色
export const DIGIT = ['#ffb45e', '#ffb45e', '#ffe45e', '#9ff06a', '#6fe6f2', '#8fb0ff', '#d79bff', '#ff9ad2', '#ffffff'];
export const digitColor = (v) => DIGIT[Math.min(8, String(Math.floor(Math.max(1, v))).length)];
export function big(v) {
  v = Math.floor(v);
  if (v < 10000) return v.toLocaleString('ja-JP');
  const [d, u] = v < 1e8 ? [1e4, '万'] : v < 1e12 ? [1e8, '億'] : v < 1e16 ? [1e12, '兆'] : [1e16, '京'];
  const q = v / d;
  return `${q < 10 ? (Math.floor(q * 100) / 100).toFixed(2).replace(/\.?0+$/, '') : q < 100 ? (Math.floor(q * 10) / 10).toFixed(1).replace(/\.0$/, '') : Math.floor(q).toLocaleString('ja-JP')}${u}`;
}

const LOOK = {
  maru: { w: 14, h: 14, a: '#fff3d6', b: '#ffc987', cap: '#3b2b4f' },
  plus: { w: 16, h: 15, a: '#ff8a70', b: '#d63a3a', cap: '#3b1f3f', ink: '#ffffff' },
  bai: { w: 17, h: 16, a: '#fff0a0', b: '#f5b21f', cap: '#5a3416', ink: '#5a2410' },
  naga: { w: 10, h: 23, a: '#e8ffe0', b: '#7fd08a', cap: '#1f4a44', ink: '#1f5a3c' },
  oo: { w: 29, h: 27, a: '#ffd9c0', b: '#ee6a48', cap: '#3b1f3f', ink: '#4a1420' },
  nure: { w: 14, h: 14, a: '#c8e6ff', b: '#4f94dc', cap: '#1d2f66' },
  ha: { w: 15, h: 14, a: '#d8c0a0', b: '#96704e', cap: '#3a2a34', ink: '#fff6e0' },
  suzu: { w: 14, h: 14, a: '#ffd8ec', b: '#f07fb4', cap: '#5a1f4a' },
  ko: { w: 9.5, h: 9.5, a: '#ffe3f2', b: '#ff9fd0', cap: '#5a1f4a' },
};
export const lanternR = (k) => LOOK[k].h;
function body(c, k, on) {
  const L = LOOK[k];
  c.lineJoin = 'round';
  c.strokeStyle = 'rgba(255,230,180,.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, -L.h - 9); c.lineTo(0, -L.h - 3); c.stroke();
  c.beginPath();
  if (k === 'bai') { for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + (i * Math.PI) / 4; c.lineTo(Math.cos(a) * L.w * 1.06, Math.sin(a) * L.h * 1.06); } c.closePath(); } else if (k === 'naga') c.roundRect(-L.w, -L.h, L.w * 2, L.h * 2, 6); else c.ellipse(0, 0, L.w, L.h, 0, 0, 7);
  const g = c.createRadialGradient(-L.w * 0.25, -L.h * 0.2, 1, 0, 0, Math.max(L.w, L.h) * 1.1); g.addColorStop(0, on ? '#ffffff' : L.a); g.addColorStop(1, on ? L.a : L.b); c.fillStyle = g; c.fill();
  c.save(); c.clip(); c.strokeStyle = 'rgba(90,40,50,.28)'; c.lineWidth = 0.9; for (let y = -L.h + 4; y < L.h; y += k === 'oo' ? 6 : 4) { c.beginPath(); c.ellipse(0, y - 3, L.w * 1.05, 3.4, 0, 0.1, Math.PI - 0.1); c.stroke(); } c.restore();
  c.strokeStyle = LINE; c.lineWidth = 1.7; c.stroke();
  const q = k === 'oo' ? 13 : k === 'ko' ? 4 : 6.4; c.fillStyle = L.cap; for (const s of [-1, 1]) { c.beginPath(); c.roundRect(-q, s * L.h - 2.2, q * 2, 4.4, 1.6); c.fill(); }
  c.strokeStyle = k === 'bai' ? '#e2513f' : '#ffd27a'; c.lineWidth = 1.5; for (const d of k === 'ko' ? [0] : [-2.4, 0, 2.4]) { c.beginPath(); c.moveTo(d * 0.6, L.h + 2); c.lineTo(d, L.h + (k === 'oo' ? 11 : 8)); c.stroke(); }
  if (k === 'nure') { c.fillStyle = 'rgba(255,255,255,.9)'; for (const [x, y, s] of [[-5, 0, 1], [5, -3, 0.8], [2, 6, 0.9]]) { c.beginPath(); c.moveTo(x, y - 5 * s); c.quadraticCurveTo(x + 4 * s, y + 1, x, y + 3 * s); c.quadraticCurveTo(x - 4 * s, y + 1, x, y - 5 * s); c.fill(); } }
  if (k === 'ha') { c.fillStyle = '#6fcf4f'; c.strokeStyle = '#1f4a2a'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-2, -L.h - 1); c.bezierCurveTo(-14, -L.h - 6, -8, -L.h - 17, 11, -L.h - 13); c.bezierCurveTo(10, -L.h - 4, 4, -L.h, -2, -L.h - 1); c.fill(); c.stroke(); }
  if (k === 'suzu') { c.fillStyle = '#ffd24a'; c.strokeStyle = '#7a4a10'; c.lineWidth = 1.3; c.beginPath(); c.arc(0, 0, 6.6, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-6, 1); c.lineTo(6, 1); c.stroke(); c.fillStyle = '#7a4a10'; c.beginPath(); c.arc(0, 3.6, 1.5, 0, 7); c.fill(); }
  if (k === 'naga') { c.fillStyle = L.ink; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, s * 16); c.lineTo(-5, s * 8); c.lineTo(5, s * 8); c.fill(); } }
}
// 提灯に書く数字：[真ん中, 札]。＋ と × は、どの種類の提灯でも必ず両方出す（星や雨で増えた分も見える）
export function lanternText(l) {
  const add = l.add > 1 ? `＋${big(l.add)}` : '', mul = l.mul > 1 ? `×${l.mul}` : '';
  if (l.k === 'ha') return ['1', ''];
  if (l.k === 'oo') return [big(Math.max(0, l.th - (l.sum ?? 0))), add + mul];
  if (l.k === 'bai') return [mul, add];
  if (l.k === 'plus') return [add, mul];
  return ['', add + mul];
}
function label(c, l) {
  const [s, sub] = lanternText(l), L = LOOK[l.k];
  if (sub) { c.font = `800 10.5px ${SERIF}`; c.textAlign = 'center'; c.textBaseline = 'middle'; const tw = c.measureText(sub).width + 6, y = L.h + 7; c.fillStyle = sub[0] === '×' ? '#ffcf3a' : '#e2513f'; c.strokeStyle = LINE; c.lineWidth = 1.4; c.beginPath(); c.roundRect(-tw / 2, y - 6.5, tw, 13, 3); c.fill(); c.stroke(); c.fillStyle = sub[0] === '×' ? '#5a2410' : '#fff'; c.fillText(sub, 0, y + 0.5); }
  if (!s) return;
   c.fillStyle = L.ink; c.textAlign = 'center'; c.textBaseline = 'middle';
  const z = l.k === 'oo' ? 19 : s.length > 4 ? 9 : s.length > 3 ? 10.5 : s.length > 2 ? 12.5 : 14.5; c.font = `800 ${z}px ${SERIF}`; c.fillText(s, 0, 1);
}
// 提灯1つ。st：0 まだ・1 火がついた・2 咲き終わった
export function drawLantern(c, l, t, st = 0, hot = 0) {
  if (st === 2) { c.save(); c.globalAlpha *= 0.5; c.translate(l.x, l.y); c.strokeStyle = '#c9b2a0'; c.lineWidth = 1; const L = LOOK[l.k]; c.beginPath(); c.ellipse(0, 0, L.w * 0.72, L.h * 0.72, 0, 0, 7); c.stroke(); c.beginPath(); c.ellipse(0, 0, L.w * 0.3, L.h * 0.72, 0, 0, 7); c.stroke(); c.restore(); return; }
  const key = `${l.k}|${lanternText(l).join('|')}|${st}`;
  let sp = sprites.get(key);
  const k = V.s * V.dpr, R = LOOK[l.k].h + 26;
  if (!sp) {
    sp = document.createElement('canvas'); sp.width = sp.height = Math.ceil(R * 2 * k);
    const q = sp.getContext('2d'); q.setTransform(k, 0, 0, k, R * k, R * k);
    const g = q.createRadialGradient(0, 0, 3, 0, 0, R * 0.95); const a = st ? 0.85 : 0.34; g.addColorStop(0, `rgba(255,214,140,${a})`); g.addColorStop(1, 'rgba(255,190,110,0)'); q.fillStyle = g; q.fillRect(-R, -R, R * 2, R * 2);
    body(q, l.k, st === 1); label(q, l); sprites.set(key, sp);
  }
  const sway = Math.sin(t * 1.1 + l.x * 0.05) * 1.1;
  c.save(); c.translate(l.x + sway * 0.5, l.y); if (st === 1) { const z = 1 + 0.08 * Math.sin(t * 40) + hot * 0.12; c.scale(z, z); } else c.rotate(sway * 0.02); c.drawImage(sp, -R, -R, R * 2, R * 2); c.restore();
}

// ---- 星（玉に詰める丸い粒）。色と形の両方で見分ける ----
const GLYPH = {
  kiku: (c) => { for (let i = 0; i < 8; i++) { c.moveTo(0, 0); c.lineTo(Math.cos(i * 0.785) * 5.6, Math.sin(i * 0.785) * 5.6); } },
  kamuro: (c) => { c.moveTo(-6, 0); c.lineTo(6, 0); c.moveTo(-3, -3.5); c.lineTo(-3, 3.5); c.moveTo(0.5, -3.5); c.lineTo(0.5, 3.5); c.moveTo(4, -3.5); c.lineTo(4, 3.5); },
  botan: (c) => { c.moveTo(4.6, 0); c.arc(0, 0, 4.6, 0, 7); c.moveTo(1.6, 0); c.arc(0, 0, 1.6, 0, 7); },
  yanagi: (c) => { for (const d of [-1, 1]) { c.moveTo(0, -5); c.quadraticCurveTo(d * 5.5, -5, d * 5.5, 5); } c.moveTo(0, -5); c.lineTo(0, 5.5); },
  hachi: (c) => { c.moveTo(-6, 3); c.lineTo(-2, -4); c.lineTo(2, 4); c.lineTo(6, -3); },
  senrin: (c) => { for (let i = 0; i < 6; i++) { const x = Math.cos(i * 1.047) * 4.4, y = Math.sin(i * 1.047) * 4.4; c.moveTo(x + 1.1, y); c.arc(x, y, 1.1, 0, 7); } },
  uki: (c) => { c.moveTo(4, 1); c.ellipse(0, 1, 4, 4.4, 0, 0, 7); c.moveTo(0, -3.4); c.lineTo(0, -6.5); c.moveTo(-4, 1); c.lineTo(4, 1); },
  gin: (c) => { c.moveTo(-5.5, 0); c.lineTo(5.5, 0); c.moveTo(0, -5.5); c.lineTo(0, 5.5); },
  kin: (c) => { c.moveTo(-4.4, -4.4); c.lineTo(4.4, 4.4); c.moveTo(-4.4, 4.4); c.lineTo(4.4, -4.4); },
  yose: (c) => { for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { c.moveTo(x * 6.5, y * 6.5); c.lineTo(x * 2, y * 2); c.moveTo(x * 2 + (x ? x * 2 : 2), y * 2 + (y ? y * 2 : 2)); c.lineTo(x * 2, y * 2); c.lineTo(x * 2 + (x ? x * 2 : -2), y * 2 + (y ? y * 2 : -2)); } },
  tsuna: (c) => { c.moveTo(-0.5, 0); c.ellipse(-3, 0, 3.4, 2.4, 0, 0, 7); c.moveTo(6.4, 0); c.ellipse(3, 0, 3.4, 2.4, 0, 0, 7); },
  tsugi: (c) => { c.moveTo(4.6, -1.5); c.arc(0, 0, 4.8, -0.3, 4.9); c.moveTo(4.8, -5.4); c.lineTo(4.6, -1.2); c.lineTo(0.8, -2.2); },
};
export function drawStar(c, id, x, y, r) {
  const s = STARS[id];
  c.save(); c.translate(x, y); c.scale(r / 9, r / 9);
  const g = c.createRadialGradient(-3, -3.5, 0.5, 0, 0, 9.5); g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, s.color); g.addColorStop(1, s.color);
  c.fillStyle = g; c.beginPath();
  if (s.kind === 'prep') { for (let i = 0; i < 6; i++) c.lineTo(Math.cos(i * 1.047 + 0.52) * 9.6, Math.sin(i * 1.047 + 0.52) * 9.6); c.closePath(); } else c.arc(0, 0, 9, 0, 7);
  c.fill(); c.strokeStyle = LINE; c.lineWidth = 1.6; c.stroke();
  c.beginPath(); GLYPH[id](c); c.strokeStyle = LINE; c.lineWidth = 1.7; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); c.restore();
}
export const CORE_LOOK = { none: ['', '#4a3c50', '#cbb8a4'], tou: ['遠', '#4f94dc', '#fff'], omo: ['重', '#8a3f5c', '#fff'], oi: ['追', '#e2703f', '#fff'], kaze: ['風', '#3fa88a', '#fff'], nobi: ['伸', '#7a62c8', '#fff'], nokori: ['残', '#c89a2c', '#fff'] };
// 芯の印：字を読まなくても働きが分かる絵
function coreMark(c, id, r, col) {
  const line = (...p) => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x * r, y * r) : c.moveTo(x * r, y * r))); c.stroke(); }, disc = (x, y, q) => { c.beginPath(); c.arc(x * r, y * r, q * r, 0, 7); c.fill(); }, ring = (x, y, q, a = 0, b = 7) => { c.beginPath(); c.arc(x * r, y * r, q * r, a, b); c.stroke(); };
  c.strokeStyle = c.fillStyle = col; c.lineWidth = Math.max(1.2, r * 0.15); c.lineCap = c.lineJoin = 'round';
  if (id === 'tou') { line([-0.5, 0.5], [0.45, -0.45]); line([0, -0.5], [0.5, -0.5], [0.5, 0]); disc(-0.48, 0.48, 0.15); } // 遠くへ飛ぶ矢
  else if (id === 'omo') { [0.38, 0.02, -0.34].forEach((y, i) => { c.beginPath(); c.ellipse(0, y * r, (0.56 - i * 0.12) * r, 0.17 * r, 0, 0, 7); c.fill(); }); } // 重なった餅
  else if (id === 'oi') { disc(-0.46, 0.34, 0.17); ring(0, 0.24, 0.42, Math.PI * 1.08, Math.PI * 1.86); line([0.12, -0.14], [0.42, 0.12], [0.5, -0.26]); ring(0.46, 0.44, 0.14); } // 途切れた所から、次の提灯へ飛び移る
  else if (id === 'kaze') [[-0.3, 0.3], [0.04, 0.5], [0.38, 0.2]].forEach(([y, x], i) => { line([-0.56, y], [x, y]); if (i < 2) ring(x, y - 0.13, 0.13, -Math.PI / 2 - 1.2, Math.PI / 2); }); // 風
  else if (id === 'nobi') { disc(0, 0, 0.17); for (const k of [-1, 1]) { line([k * 0.26, 0], [k * 0.62, 0]); line([k * 0.42, -0.2], [k * 0.62, 0], [k * 0.42, 0.2]); } } // 両側へ伸びる
  else if (id === 'nokori') { c.beginPath(); c.ellipse(0, 0.04 * r, 0.4 * r, 0.44 * r, 0, 0, 7); c.stroke(); line([-0.18, -0.5], [0.18, -0.5]); line([-0.18, 0.58], [0.18, 0.58]); disc(0, 0.12, 0.17); } // 火種の残る提灯
}
export function drawCore(c, id, x, y, r) {
  const [, a, b] = CORE_LOOK[id]; c.save(); c.translate(x, y); c.fillStyle = a; c.strokeStyle = LINE; c.lineWidth = r * 0.12; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.stroke();
  if (id === 'none') { c.setLineDash([r * 0.3, r * 0.25]); c.strokeStyle = 'rgba(255,240,220,.4)'; c.beginPath(); c.arc(0, 0, r * 0.72, 0, 7); c.stroke(); } else { c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = r * 0.07; c.beginPath(); c.arc(0, 0, r * 0.8, 0, 7); c.stroke(); coreMark(c, id, r, b); }
  c.restore();
}
// 花火玉の切り口。R は外の半径。区画 i の向き＝空へ飛ぶ向き
export const slotPos = (shell, i, R, rot = 0) => { const a = rot - Math.PI / 2 + (i / shell.slots.length) * Math.PI * 2; return [Math.cos(a) * R * 0.66, Math.sin(a) * R * 0.66]; };
export const slotR = (shell, R) => Math.min(R * 0.17, (R * 0.66 * Math.PI) / shell.slots.length * 0.9);
export function drawShell(c, shell, R, { rot = 0, hover = -1, spent = false } = {}) {
  c.save(); if (spent) c.globalAlpha *= 0.28;
  c.fillStyle = 'rgba(10,8,30,.35)'; c.beginPath(); c.ellipse(R * 0.05, R * 0.14, R, R * 0.98, 0, 0, 7); c.fill();
  c.strokeStyle = '#c94a3a'; c.lineWidth = R * 0.05; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * R * 0.16, -R * 0.98, R * 0.13, 0, 7); c.stroke(); }
  c.fillStyle = '#d9a866'; c.beginPath(); c.arc(0, 0, R, 0, 7); c.fill(); c.strokeStyle = LINE; c.lineWidth = R * 0.035; c.stroke();
  c.strokeStyle = 'rgba(120,70,40,.5)'; c.lineWidth = R * 0.014; for (const k of [0.965, 0.93, 0.895]) { c.beginPath(); c.arc(0, 0, R * k, 0, 7); c.stroke(); }
  const g = c.createRadialGradient(0, 0, R * 0.1, 0, 0, R * 0.87); g.addColorStop(0, '#6a4c58'); g.addColorStop(1, '#3c2c48'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R * 0.87, 0, 7); c.fill(); c.stroke();
  for (let i = 0; i < 70; i++) { const a = i * 2.4, q = Math.sqrt(i / 70) * R * 0.84; c.fillStyle = i % 3 ? 'rgba(255,220,180,.16)' : 'rgba(20,10,30,.4)'; c.beginPath(); c.arc(Math.cos(a) * q, Math.sin(a) * q, R * 0.018, 0, 7); c.fill(); }
  const sr = slotR(shell, R);
  shell.slots.forEach((id, i) => { const [x, y] = slotPos(shell, i, R, rot); c.fillStyle = 'rgba(20,12,34,.55)'; c.strokeStyle = i === hover ? '#ffe9a0' : 'rgba(255,230,200,.35)'; c.lineWidth = i === hover ? 2.6 : 1.2; c.beginPath(); c.arc(x, y, sr, 0, 7); c.fill(); c.stroke(); if (id) drawStar(c, id, x, y, sr * 0.86); });
  drawCore(c, shell.core, 0, 0, R * 0.24);
  c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = R * 0.05; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, R * 0.935, -2.6, -1.9); c.stroke();
  c.restore();
}
// 川の台船と、3つの筒
export function drawBarge(c, x, y, t, used, active) {
  const b = Math.sin(t * 1.3) * 1.4;
  c.save(); c.translate(x, y + b); c.lineJoin = 'round'; c.strokeStyle = LINE; c.lineWidth = 2;
  c.fillStyle = 'rgba(15,20,60,.35)'; c.beginPath(); c.ellipse(0, 17, 92, 7, 0, 0, 7); c.fill();
  [0, 1, 2].forEach((i) => { const dx = (i - 1) * 34; c.save(); c.translate(dx, -2 + (active === i ? -4 : 0)); c.fillStyle = used[i] ? '#5a5074' : '#3f7a62'; c.beginPath(); c.roundRect(-10, -30, 20, 34, 3); c.fill(); c.stroke(); c.strokeStyle = used[i] ? '#8a80a0' : '#ffd27a'; c.lineWidth = 2.4; for (const q of [-22, -9]) { c.beginPath(); c.moveTo(-10, q); c.lineTo(10, q); c.stroke(); } c.fillStyle = '#1c1838'; c.strokeStyle = LINE; c.lineWidth = 1.6; c.beginPath(); c.ellipse(0, -30, 10, 3.4, 0, 0, 7); c.fill(); c.stroke(); c.restore(); });
  c.fillStyle = '#a8683f'; c.beginPath(); c.moveTo(-90, -1); c.lineTo(90, -1); c.quadraticCurveTo(86, 17, 70, 18); c.lineTo(-70, 18); c.quadraticCurveTo(-86, 17, -90, -1); c.fill(); c.stroke();
  c.strokeStyle = 'rgba(70,30,30,.5)'; c.lineWidth = 1.2; for (const q of [5, 11]) { c.beginPath(); c.moveTo(-84, q); c.lineTo(84, q); c.stroke(); } c.fillStyle = '#c98a55'; c.strokeStyle = LINE; c.lineWidth = 1.8; c.beginPath(); c.roundRect(-94, -5, 188, 6, 2); c.fill(); c.stroke();
  // 花火師（はっぴの後ろ姿）
  c.translate(-74, -5); c.fillStyle = '#2f66b8'; c.beginPath(); c.moveTo(-9, 0); c.lineTo(-7, -17); c.quadraticCurveTo(0, -22, 7, -17); c.lineTo(9, 0); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, -9, 3.8, 0, 7); c.fill(); c.fillStyle = '#e2513f'; c.font = `800 6px ${SERIF}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('祭', 0, -8.6);
  c.fillStyle = '#ffd9b8'; c.beginPath(); c.arc(0, -25, 6.6, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#3a2742'; c.beginPath(); c.arc(0, -26, 6.6, Math.PI * 0.95, Math.PI * 2.05); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-6.4, -26); c.lineTo(6.4, -26); c.stroke(); c.lineWidth = 1.8; c.beginPath(); c.moveTo(5, -26); c.lineTo(10, -30); c.moveTo(5, -26); c.lineTo(10, -24); c.stroke();
  c.restore();
}
// 川岸の見物人（影絵）。hop は花火の明るさで上がる
export function drawCrowd(c, x0, t, glow) {
  for (let i = 0; i < 46; i++) {
    const h = ((i * 7919) % 97) / 97, x = x0 + 20 + i * 23.4 + h * 9; if (x > x0 + 1090) break;
    if (i % 11 === 5) continue;
    const y = 511 + (i % 3) * 2 - Math.max(0, Math.sin(t * 9 + i * 1.7)) * Math.min(5, glow * 6), k = 0.8 + h * 0.35, kid = i % 7 === 2 ? 0.7 : 1;
    c.save(); c.translate(x, y); c.scale(k * kid, k * kid); c.fillStyle = `rgb(${24 + glow * 70},${28 + glow * 46},${72 + glow * 40})`; c.beginPath(); c.moveTo(-5.5, 6); c.quadraticCurveTo(-6, -8, 0, -9); c.quadraticCurveTo(6, -8, 5.5, 6); c.fill(); c.beginPath(); c.arc(0, -12.5, 4, 0, 7); c.fill(); if (i % 4 === 1) { c.beginPath(); c.arc(0, -17, 2.3, 0, 7); c.fill(); } if (glow > 0.35 && i % 3 === 0) { c.strokeStyle = c.fillStyle; c.lineWidth = 2; c.beginPath(); c.moveTo(-4, -5); c.lineTo(-7, -14); c.moveTo(4, -5); c.lineTo(7, -14); c.stroke(); }
    if (i % 6 === 3) { c.fillStyle = '#ffcf7a'; c.beginPath(); c.arc(8, -2, 2.4, 0, 7); c.fill(); } c.restore();
  }
}
