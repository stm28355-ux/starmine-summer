// 絵巻の背景。5か所つづきの1枚の景色を、場所ごとの板に描いておく（大きさが変わったら描き直す）。
// 浮世絵のぼかし（空と水の色の段）と影絵。花火と提灯が主役なので、空の真ん中は暗く静かに。
import { V, VH, PLACE_W } from './view.js';
import { rng } from '../core/gen.js';

const SKY = [ // 上・中・下（地平線）・山の色・水
  ['#1a2660', '#33519a', '#e8a08c', '#2c4a86', '#3b6aa0'],
  ['#15265c', '#2c5a92', '#9fd0b4', '#23507a', '#3f8a9c'],
  ['#141f56', '#3a4794', '#ef9a86', '#2b3a7c', '#4a5fa6'],
  ['#0f1e50', '#235488', '#8fd0cf', '#1f4a78', '#2f7f9e'],
  ['#0b1440', '#25348a', '#a7a4ec', '#26397f', '#3a55b0'],
];
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const p = hex(a), q = hex(b); return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * t)).join(',')})`; };
export function tone(x, k) { // 絵巻の横位置 x での色
  const f = Math.max(0, Math.min(3.999, x / PLACE_W - 0.5)), i = Math.floor(f), t = f - i;
  return mix(SKY[i][k], SKY[i + 1][k], t * t * (3 - 2 * t));
}
const wave = (x, a) => a.reduce((s, [h, l, p]) => s + h * Math.sin(x / l + p), 0);
const HOR = 500;

let tiles = [];
export function clearBg() { tiles = []; }
export function drawBg(c) {
  for (let p = -1; p < 6; p++) {
    const x0 = p * PLACE_W;
    if (x0 + PLACE_W < V.cam - 2 || x0 > V.cam + V.vw + 2) continue;
    tiles[p + 1] ??= paint(p);
    c.drawImage(tiles[p + 1], Math.floor((x0 - V.cam) * V.s * V.dpr), 0);
  }
}
function paint(p) {
  const cv = document.createElement('canvas');
  const k = V.s * V.dpr;
  cv.width = Math.ceil(PLACE_W * k) + 1; cv.height = Math.round(V.h * V.dpr);
  const c = cv.getContext('2d');
  const x0 = p * PLACE_W, topY = -V.top / V.s;
  c.setTransform(k, 0, 0, k, -x0 * k, V.top * V.dpr);
  const r = rng(77 + p * 13);
  // 空
  for (let x = x0; x < x0 + PLACE_W + 10; x += 10) {
    const g = c.createLinearGradient(0, Math.min(-1, topY), 0, HOR);
    g.addColorStop(0, tone(x, 0)); g.addColorStop(0.62, tone(x, 1)); g.addColorStop(0.86, mix(rgb(tone(x, 1)), rgb(tone(x, 2)), 0.45)); g.addColorStop(1, tone(x, 2));
    c.fillStyle = g; c.fillRect(x, topY, 11, HOR - topY + 1);
  }
  // 天の川（沖）と星
  if (p >= 3) { c.save(); for (let i = 0; i < 900; i++) { const t = r(), x = 3300 + t * 2300, y = 380 - t * 420 + (r() + r() + r() - 1.5) * 90; if (x < x0 - 5 || x > x0 + PLACE_W + 5) continue; c.fillStyle = `rgba(${200 + r() * 55},${200 + r() * 40},255,${0.05 + r() * 0.3})`; c.fillRect(x, y, 1 + r() * 1.4, 1 + r() * 1.4); } c.restore(); }
  for (let i = 0; i < 120; i++) { const y = topY + r() * (430 - topY), a = 0.2 + r() * 0.6 * (1 - y / 520); c.fillStyle = `rgba(255,250,225,${Math.max(0.05, a)})`; const s = r() < 0.08 ? 1.7 : 0.9; c.beginPath(); c.arc(x0 + r() * PLACE_W, y, s, 0, 7); c.fill(); }
  // 横にたなびく霞（絵巻の雲）
  for (let i = 0; i < 5; i++) { const y = 395 + r() * 85, w = 160 + r() * 260, x = x0 + 24 + r() * (PLACE_W - w - 110); c.fillStyle = `rgba(255,236,220,${0.05 + r() * 0.07})`; for (let j = 0; j < 3; j++) { rr(c, x + j * 38 - 20, y + j * 9, w - j * 50, 8, 4); c.fill(); } }
  if (p === 1) moon(c, 1900, 90);
  // 山なみ（遠い順）
  const range = [[0.0, 0.55, 300], [0.3, 0.75, 220], [0.62, 1, 150]];
  range.forEach(([a, , l], n) => {
    c.beginPath(); c.moveTo(x0, HOR + 2);
    for (let x = x0; x <= x0 + PLACE_W + 6; x += 6) { const fade = Math.max(0, Math.min(1, (3500 - x) / 900)); const m = (52 - n * 13) * (0.35 + fade * 0.9); c.lineTo(x, HOR - 6 - Math.max(0, m + wave(x, [[m * 0.5, l, n * 2], [m * 0.28, l / 2.7, n], [3, 23, n * 5]])) * (0.25 + 0.75 * fade)); }
    c.lineTo(x0 + PLACE_W + 6, HOR + 2); c.closePath();
    c.save(); c.clip(); const k0 = Math.max(0, 0.42 - a * 0.6), k1 = 0.7 - a * 0.65;
    for (let x = x0; x < x0 + PLACE_W + 8; x += 10) { const g = c.createLinearGradient(0, HOR - 90, 0, HOR), A = rgb(tone(x, 3)), B = rgb(tone(x, 2)); g.addColorStop(0, mix(A, B, k0)); g.addColorStop(1, mix(A, B, k1)); c.fillStyle = g; c.fillRect(x, HOR - 130, 11, 134); }
    c.restore();
  });
  // 水
  for (let x = x0; x < x0 + PLACE_W + 10; x += 10) { const g = c.createLinearGradient(0, HOR, 0, VH); g.addColorStop(0, mix(rgb(tone(x, 4)), rgb(tone(x, 2)), 0.4)); g.addColorStop(0.35, tone(x, 4)); g.addColorStop(1, tone(x, 0)); c.fillStyle = g; c.fillRect(x, HOR, 11, VH - HOR + 1); }
  c.lineCap = 'round';
  for (let i = 0; i < 90; i++) { const y = HOR + 6 + r() ** 1.4 * 112, w = 8 + (y - HOR) * 0.5 * r(); c.strokeStyle = `rgba(230,240,255,${0.07 + r() * 0.14})`; c.lineWidth = 0.8 + (y - HOR) / 90; c.beginPath(); const x = x0 + r() * PLACE_W; c.moveTo(x, y); c.quadraticCurveTo(x + w / 2, y - 2, x + w, y); c.stroke(); }
  ([sawa, tanada, machi, minato, oki][p] ?? hashi)(c, x0, r);
  return cv;
}
const rgb = (s) => (s[0] === '#' ? s : `#${s.match(/\d+/g).map((v) => (+v).toString(16).padStart(2, '0')).join('')}`);
export function rr(c, x, y, w, h, q) { c.beginPath(); c.roundRect(x, y, w, h, q); }
const INK = '#16224c';
function moon(c, x, y) { const g = c.createRadialGradient(x, y, 10, x, y, 120); g.addColorStop(0, 'rgba(255,240,200,.55)'); g.addColorStop(1, 'rgba(255,240,200,0)'); c.fillStyle = g; c.fillRect(x - 130, y - 130, 260, 260); c.fillStyle = '#fff3cf'; c.beginPath(); c.arc(x, y, 26, 0, 7); c.fill(); c.fillStyle = 'rgba(230,205,150,.5)'; for (const [a, b, q] of [[-8, -6, 5], [7, 4, 7], [-4, 11, 3.5]]) { c.beginPath(); c.arc(x + a, y + b, q, 0, 7); c.fill(); } }
function pine(c, x, y, h, col = INK) { c.fillStyle = col; c.fillRect(x - 1.2, y - h * 0.3, 2.4, h * 0.3); for (let i = 0; i < 4; i++) { const w = h * (0.36 - i * 0.07), yy = y - h * (0.18 + i * 0.2); c.beginPath(); c.moveTo(x - w, yy); c.quadraticCurveTo(x, yy - h * 0.1, x, yy - h * 0.32); c.quadraticCurveTo(x, yy - h * 0.1, x + w, yy); c.quadraticCurveTo(x, yy + 3, x - w, yy); c.fill(); } }
const BANK = ['#1b2f62', '#1b2f62', '#1d4660', '#22285a', '#1c3f66', '#1c3f66', '#1c3f66'];
function bank(c, x0, y, amp, _col, seed = 0) {
  const p = Math.round(x0 / PLACE_W), at = (i) => BANK[Math.max(0, Math.min(6, i + 1))], end = p === 3;
  const g = c.createLinearGradient(x0, 0, x0 + PLACE_W, 0), half = (a, b) => mix(a, b, 0.5); g.addColorStop(0, half(at(p - 1), at(p))); g.addColorStop(0.14, at(p)); g.addColorStop(0.86, at(p)); g.addColorStop(1, half(at(p), at(p + 1))); c.fillStyle = g;
  c.beginPath(); c.moveTo(x0, HOR + 14);
  for (let x = x0; x <= x0 + PLACE_W + 5; x += 5) { const q = Math.min(1, (x - x0) / 130, Math.max(0, x0 + PLACE_W - x) / 130), s = q * q * (3 - 2 * q), tail = end ? Math.max(0, 1 - (x0 + PLACE_W - x) / 70) * 13 : 0; c.lineTo(x, 502 + (y - 502) * s + wave(x, [[amp, 90, seed], [amp * 0.4, 31, seed * 2]]) * s + tail); }
  c.lineTo(x0 + PLACE_W + 5, HOR + 14); c.fill();
}
function roof(c, x, y, w, h, col, win = '#ffcf7a') { c.fillStyle = '#26315f'; c.fillRect(x - w / 2 + 3, y - h, w - 6, h); c.fillStyle = win; for (let i = 0; i < Math.floor((w - 10) / 9); i++) c.fillRect(x - w / 2 + 7 + i * 9, y - h + 5, 5, Math.min(8, h - 7)); c.fillStyle = col; c.beginPath(); c.moveTo(x - w / 2 - 5, y - h + 2); c.quadraticCurveTo(x - w / 4, y - h - 4, x - w / 5, y - h - 13); c.lineTo(x + w / 5, y - h - 13); c.quadraticCurveTo(x + w / 4, y - h - 4, x + w / 2 + 5, y - h + 2); c.closePath(); c.fill(); c.strokeStyle = 'rgba(255,220,180,.35)'; c.lineWidth = 0.8; c.stroke(); }
function torii(c, x, y, k, col = '#e2513f') { c.strokeStyle = col; c.lineCap = 'butt'; c.lineWidth = 4 * k; c.beginPath(); c.moveTo(x - 15 * k, y); c.lineTo(x - 12 * k, y - 34 * k); c.moveTo(x + 15 * k, y); c.lineTo(x + 12 * k, y - 34 * k); c.stroke(); c.lineWidth = 3 * k; c.beginPath(); c.moveTo(x - 17 * k, y - 25 * k); c.lineTo(x + 17 * k, y - 25 * k); c.stroke(); c.lineWidth = 5 * k; c.beginPath(); c.moveTo(x - 23 * k, y - 38 * k); c.quadraticCurveTo(x, y - 33 * k, x + 23 * k, y - 38 * k); c.stroke(); c.strokeStyle = '#2a2350'; c.lineWidth = 1.8 * k; c.beginPath(); c.moveTo(x - 24 * k, y - 41 * k); c.quadraticCurveTo(x, y - 36 * k, x + 24 * k, y - 41 * k); c.stroke(); }
function stall(c, x, y, col) { c.fillStyle = '#3a2c4e'; c.fillRect(x - 11, y - 9, 22, 9); c.fillStyle = '#ffdc8c'; c.fillRect(x - 10, y - 16, 20, 7); for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#fff4e0' : col; c.beginPath(); c.moveTo(x - 14 + i * 4.7, y - 16); c.lineTo(x - 11 + i * 3.8, y - 24); c.lineTo(x - 7.2 + i * 3.8, y - 24); c.lineTo(x - 9.3 + i * 4.7, y - 16); c.fill(); } }
function hashi(c, x0, r) { if (x0 > 0) return; bank(c, x0, 490, 6, '#1b2f62', 1); for (let i = 0; i < 40; i++) pine(c, x0 + r() * PLACE_W, 500 - r() * 30, 30 + r() * 30, i % 3 ? '#16285a' : '#1e3a70'); for (let i = 0; i < 70; i++) pine(c, x0 + 6 + i * 15.6, 378 - Math.sin((PLACE_W - i * 15.6) / 170) * 26 - ((i * 7) % 5), 20 + r() * 20, '#182c60'); c.fillStyle = '#20376e'; c.beginPath(); c.moveTo(x0, HOR + 14); for (let x = x0; x <= x0 + PLACE_W + 2; x += 6) c.lineTo(x, 372 - Math.max(-6, Math.sin((x0 + PLACE_W - x) / 170) * 26)); c.lineTo(x0 + PLACE_W + 2, HOR + 14); c.fill(); }
function sawa(c, x0, r) {
  c.fillStyle = '#20376e'; c.beginPath(); c.moveTo(x0 - 3, HOR + 14); c.lineTo(x0 - 3, 372); c.bezierCurveTo(x0 + 90, 380, x0 + 130, 455, x0 + 330, HOR + 4); c.closePath(); c.fill();
  const g = c.createLinearGradient(0, 400, 0, 505); g.addColorStop(0, 'rgba(235,248,255,.9)'); g.addColorStop(1, 'rgba(200,230,255,.55)'); c.fillStyle = g; c.beginPath(); c.moveTo(x0 + 66, 392); c.quadraticCurveTo(x0 + 78, 450, x0 + 70, 508); c.lineTo(x0 + 100, 508); c.quadraticCurveTo(x0 + 94, 450, x0 + 78, 394); c.fill();
  for (let i = 0; i < 12; i++) { c.fillStyle = `rgba(235,248,255,${0.12 + r() * 0.2})`; c.beginPath(); c.arc(x0 + 60 + r() * 50, 502 + r() * 8, 6 + r() * 8, 0, 7); c.fill(); }
  bank(c, x0, 494, 5, '#1b2f62', 1);
  for (let i = 0; i < 34; i++) pine(c, x0 + 120 + r() * 960, 503 - r() * 5, 24 + r() * 30, i % 3 ? '#16285a' : '#1e3a70');
  for (let i = 0; i < 6; i++) pine(c, x0 + 4 + i * 11, 384 + i * 4, 22 + r() * 14, '#182c60');
  torii(c, x0 + 760, 508, 0.8);
}
function tanada(c, x0, r) {
  for (let i = 5; i >= 0; i--) { const y = 508 - i * 15; const g = c.createLinearGradient(0, y - 12, 0, y + 6); g.addColorStop(0, mix('#3f8f86', '#9fd0b4', i / 7)); g.addColorStop(1, mix('#1f4f6a', '#4f9a92', i / 7)); c.fillStyle = g; c.beginPath(); c.moveTo(x0 + 120 + i * 58, HOR + 14); for (let x = x0 + 120 + i * 58; x <= x0 + 1000 - i * 52; x += 8) { const q = (x - x0 - 120 - i * 58) / (880 - i * 110); c.lineTo(x, y - Math.sin(q * Math.PI) ** 0.6 * 12 + wave(x, [[2.2, 34, i]])); } c.lineTo(x0 + 1000 - i * 52, HOR + 14); c.fill(); c.strokeStyle = 'rgba(235,255,235,.35)'; c.lineWidth = 1; c.stroke(); }
  for (let i = 0; i < 60; i++) { c.strokeStyle = 'rgba(200,245,190,.5)'; c.lineWidth = 0.9; const x = x0 + 170 + r() * 780, y = 508 - r() * 20; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 2, y - 5); c.moveTo(x, y); c.lineTo(x + 2, y - 5); c.stroke(); }
  bank(c, x0, 503, 3, '#1d4660', 3);
  for (const [x, w] of [[230, 40], [282, 30], [905, 44]]) { c.fillStyle = '#4a3a52'; c.fillRect(x0 + x - w / 2 + 5, 490, w - 10, 15); c.fillStyle = '#ffcf7a'; c.fillRect(x0 + x - 5, 494, 9, 9); c.fillStyle = '#7a5f52'; c.beginPath(); c.moveTo(x0 + x - w / 2 - 3, 493); c.lineTo(x0 + x - 6, 470); c.lineTo(x0 + x + 6, 470); c.lineTo(x0 + x + w / 2 + 3, 493); c.fill(); }
  for (let i = 0; i < 10; i++) pine(c, x0 + (r() < 0.5 ? r() * 170 : 960 + r() * 140), 506, 22 + r() * 22, '#1a4058');
}
function machi(c, x0, r) {
  const cols = ['#38447e', '#443f7a', '#2f4b80', '#4a4478'];
  for (let i = 0; i < 29; i++) roof(c, x0 + 32 + i * 36.4 + r() * 8, 497, 34 + r() * 14, 12 + r() * 16, cols[i % 4], i % 5 ? '#ffcf7a' : '#ff9d7a');
  const px = x0 + 212; for (let i = 0; i < 5; i++) { const y = 494 - i * 17, w = 50 - i * 6; c.fillStyle = '#6b3550'; c.fillRect(px - w / 2 + 9, y - 14, w - 18, 14); c.fillStyle = '#ffd98a'; c.fillRect(px - 4, y - 10, 8, 7); c.fillStyle = '#2b2f66'; c.beginPath(); c.moveTo(px - w / 2 - 7, y - 11); c.quadraticCurveTo(px - w / 4, y - 16, px - w / 5, y - 20); c.lineTo(px + w / 5, y - 20); c.quadraticCurveTo(px + w / 4, y - 16, px + w / 2 + 7, y - 11); c.fill(); } c.strokeStyle = '#ffd98a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(px, 409); c.lineTo(px, 392); c.stroke();
  bank(c, x0, 502, 2, '#22285a', 5);
  for (let i = 0; i < 9; i++) stall(c, x0 + 470 + i * 62 + r() * 10, 509, ['#e2513f', '#3f8fd0', '#f0a33c', '#5cb57a'][i % 4]);
  // 太鼓橋
  const bx = x0 + 330; c.strokeStyle = '#d9483a'; c.lineWidth = 7; c.beginPath(); c.moveTo(bx - 95, 530); c.quadraticCurveTo(bx, 474, bx + 95, 530); c.stroke(); c.lineWidth = 2.2; c.strokeStyle = '#ff7a5e'; c.beginPath(); c.moveTo(bx - 95, 517); c.quadraticCurveTo(bx, 461, bx + 95, 517); c.stroke(); for (let i = -4; i <= 4; i++) { const q = (i + 4.75) / 9.5, x = bx + i * 20, y = 530 - 4 * 28 * q * (1 - q) + 1; c.strokeStyle = '#d9483a'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 14); c.stroke(); } c.strokeStyle = '#8f2f3c'; c.lineWidth = 4; for (const d of [-52, 52]) { c.beginPath(); c.moveTo(bx + d, 512); c.lineTo(bx + d, 542); c.stroke(); }
}
function boat(c, x, y, k, sail) { c.fillStyle = '#2a2b5c'; c.beginPath(); c.moveTo(x - 26 * k, y - 8 * k); c.quadraticCurveTo(x, y + 7 * k, x + 28 * k, y - 10 * k); c.lineTo(x + 20 * k, y + 2 * k); c.lineTo(x - 18 * k, y + 2 * k); c.fill(); c.strokeStyle = '#d9b98a'; c.lineWidth = 1.6 * k; c.beginPath(); c.moveTo(x, y - 6 * k); c.lineTo(x, y - 52 * k); c.stroke(); if (sail) { c.fillStyle = sail; c.beginPath(); c.moveTo(x - 17 * k, y - 48 * k); c.quadraticCurveTo(x + 5 * k, y - 30 * k, x - 17 * k, y - 12 * k); c.lineTo(x + 17 * k, y - 12 * k); c.quadraticCurveTo(x + 27 * k, y - 30 * k, x + 17 * k, y - 48 * k); c.fill(); c.strokeStyle = 'rgba(60,50,90,.35)'; c.lineWidth = 0.8; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(x - 14 * k, y - (12 + i * 9) * k); c.lineTo(x + 21 * k, y - (12 + i * 9) * k); c.stroke(); } } c.fillStyle = '#ffcf7a'; c.beginPath(); c.arc(x + 22 * k, y - 14 * k, 2.6 * k, 0, 7); c.fill(); }
function minato(c, x0, r) {
  for (let i = 0; i < 11; i++) roof(c, x0 + 34 + i * 42 + r() * 8, 499, 42, 15 + r() * 8, ['#2c5476', '#35507c', '#2a6078'][i % 3], '#ffe0a0');
  bank(c, x0, 503, 2, '#1c3f66', 2);
  c.fillStyle = '#1c3f66'; c.beginPath(); c.moveTo(x0 + 860, HOR + 12); c.quadraticCurveTo(x0 + 930, 470, x0 + 1010, 480); c.quadraticCurveTo(x0 + 1060, 488, x0 + 1100, HOR + 12); c.fill();
  c.fillStyle = '#f4ecdc'; c.beginPath(); c.moveTo(x0 + 958, 478); c.lineTo(x0 + 963, 420); c.lineTo(x0 + 979, 420); c.lineTo(x0 + 984, 478); c.fill(); c.fillStyle = '#e2513f'; c.fillRect(x0 + 961.5, 438, 19, 9); c.fillRect(x0 + 960, 458, 22, 9); c.fillStyle = '#ffe9a0'; c.fillRect(x0 + 964, 409, 14, 11); c.fillStyle = '#2a2b5c'; c.beginPath(); c.moveTo(x0 + 960, 409); c.lineTo(x0 + 971, 398); c.lineTo(x0 + 982, 409); c.fill();
  const g = c.createLinearGradient(x0 + 964, 0, x0 + 560, 0); g.addColorStop(0, 'rgba(255,236,160,.38)'); g.addColorStop(1, 'rgba(255,236,160,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x0 + 964, 413); c.lineTo(x0 + 560, 372); c.lineTo(x0 + 560, 440); c.lineTo(x0 + 964, 417); c.fill();
  boat(c, x0 + 560, 520, 0.8, '#fbeedb'); boat(c, x0 + 690, 512, 0.55, '#f7cdb4'); boat(c, x0 + 160, 532, 0.9, null);
}
function oki(c, x0, r) {
  for (let i = 0; i < 26; i++) { const x = x0 + r() * PLACE_W, y = 512 + r() * 96, k = 0.5 + (y - 500) / 90; c.strokeStyle = `rgba(215,225,255,${0.22 + r() * 0.2})`; c.lineWidth = 1.3 * k; for (let j = 0; j < 3; j++) { c.beginPath(); c.arc(x, y + 9 * k, (13 - j * 4) * k, Math.PI * 1.08, Math.PI * 1.92); c.stroke(); } }
  for (const [x, w, h] of [[150, 90, 40], [235, 50, 22], [930, 110, 34]]) { c.fillStyle = '#23327a'; c.beginPath(); c.moveTo(x0 + x - w, HOR + 6); c.quadraticCurveTo(x0 + x - w * 0.4, HOR - h, x0 + x, HOR - h * 0.9); c.quadraticCurveTo(x0 + x + w * 0.6, HOR - h * 0.7, x0 + x + w, HOR + 6); c.fill(); }
  for (let i = 0; i < 7; i++) pine(c, x0 + 110 + i * 13, 466 + Math.abs(i - 3) * 3, 18 + r() * 10, '#1b2866');
  torii(c, x0 + 640, 532, 1.5); c.strokeStyle = 'rgba(226,81,63,.35)'; c.lineWidth = 4; c.beginPath(); c.moveTo(x0 + 618, 536); c.lineTo(x0 + 620, 566); c.moveTo(x0 + 662, 536); c.lineTo(x0 + 660, 566); c.stroke();
  boat(c, x0 + 420, 516, 0.6, '#fbeedb');
}
