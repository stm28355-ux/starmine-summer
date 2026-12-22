// 空で眠る生き物の絵。1匹ずつ別の形で描く（図形を重ねた絵・明るい色・濃い輪郭）。
// 眠っている間は夜の色に沈め、目をさますと本来の色になる。座標は体（楕円）の真ん中が 0,0。
import { CREATURES } from '../core/creatures.js';

const LINE = '#241f4d';
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const cache = new Map();
function dim(h) { let v = cache.get(h); if (!v) { const p = hex(h), q = [52, 70, 140]; v = `rgb(${p.map((a, i) => Math.round(a + (q[i] - a) * 0.42)).join(',')})`; cache.set(h, v); } return v; }

let C, A, T; // 描く先・起きているか・時刻
const col = (h) => (A ? h : dim(h));
function fill(h, lw = 2.2) { if (h) { C.fillStyle = col(h); C.fill(); } if (lw) { C.lineWidth = lw; C.strokeStyle = LINE; C.stroke(); } }
const el = (x, y, a, b, h, lw, r = 0) => { C.beginPath(); C.ellipse(x, y, a, b, r, 0, 7); fill(h, lw); };
const path = (d, h, lw) => { const p = new Path2D(d); if (h) { C.fillStyle = col(h); C.fill(p); } if (lw !== 0) { C.lineWidth = lw ?? 2.2; C.strokeStyle = LINE; C.stroke(p); } };
const line = (d, h, lw) => { C.strokeStyle = h === LINE ? LINE : col(h); C.lineWidth = lw; C.lineCap = 'round'; C.stroke(new Path2D(d)); };
const blink = () => Math.sin(T * 1.3) > 0.985;
function eye(x, y, r = 4, look = 0) {
  if (!A || blink()) { C.strokeStyle = LINE; C.lineWidth = Math.max(1.6, r * 0.5); C.lineCap = 'round'; C.beginPath(); C.arc(x, y - r * 0.35, r, 0.25, Math.PI - 0.25); C.stroke(); return; }
  C.fillStyle = LINE; C.beginPath(); C.ellipse(x, y, r * 0.95, r * 1.2, 0, 0, 7); C.fill();
  C.fillStyle = '#fff'; C.beginPath(); C.arc(x - r * 0.3 + look, y - r * 0.45, r * 0.42, 0, 7); C.fill(); C.beginPath(); C.arc(x + r * 0.35 + look, y + r * 0.4, r * 0.2, 0, 7); C.fill();
}
const cheek = (x, y, r = 4) => { C.fillStyle = A ? 'rgba(255,120,130,.55)' : 'rgba(230,120,160,.35)'; C.beginPath(); C.ellipse(x, y, r, r * 0.62, 0, 0, 7); C.fill(); };
const mouth = (x, y, w = 3) => { C.strokeStyle = LINE; C.lineWidth = 1.5; C.beginPath(); if (A) { C.moveTo(x - w, y - 1); C.quadraticCurveTo(x, y + w * 1.3, x + w, y - 1); C.closePath(); C.fillStyle = '#e0506a'; C.fill(); C.stroke(); } else { C.moveTo(x - w, y); C.quadraticCurveTo(x - w / 2, y + 2, x, y); C.quadraticCurveTo(x + w / 2, y + 2, x + w, y); C.stroke(); } };

const D = {
  neko() {
    line('M44 10 C70 6 72 -18 58 -24', '#e8954f', 11); line('M44 10 C70 6 72 -18 58 -24', LINE, 0.01);
    path('M-46 22 C-56 -10 -20 -26 12 -24 C46 -22 60 4 52 24 C46 34 -38 34 -46 22Z', '#ffe9cf');
    path('M4 -24 C22 -25 40 -18 47 -4 C34 4 14 -4 4 -24Z', '#f2a35e', 0); path('M20 32 C24 18 40 16 52 20 C50 30 40 32 20 32Z', '#f2a35e', 0);
    path('M-58 -12 L-55 -34 L-40 -24 Q-32 -26 -24 -24 L-10 -34 L-7 -12 C-4 8 -18 16 -32 16 C-48 16 -62 6 -58 -12Z', '#ffe9cf');
    path('M-58 -12 L-55 -34 L-40 -24 C-42 -14 -50 -8 -58 -10Z', '#f2a35e', 0); path('M-52 -28 L-45 -23 L-53 -19Z', '#ff9fb0', 0); path('M-13 -28 L-20 -23 L-12 -19Z', '#ff9fb0', 0);
    eye(-43, -5, 4); eye(-22, -5, 4); cheek(-49, 3); cheek(-16, 3); mouth(-32.5, 3, 3); el(-32.5, -0.5, 2, 1.4, '#ff8296', 0);
    el(-24, 26, 10, 6, '#ffe9cf'); path('M-44 14 C-34 20 -28 20 -18 14 L-20 20 C-28 25 -36 25 -42 20Z', '#e2513f', 1.4); el(-31, 22, 3.6, 3.6, '#ffd24a', 1.4);
  },
  suzume() {
    path('M12 2 L28 -4 L24 8Z', '#8a5636'); el(0, 0, 18, 15, '#fff2dc'); path('M-17 -3 C-16 -18 16 -20 18 0 C8 -6 -8 -8 -17 -3Z', '#b5713f'); path('M2 0 C10 -6 18 -2 17 6 C10 8 4 6 2 0Z', '#8a5636', 1.6);
    path('M-17 1 L-25 4 L-16 6Z', '#ffc04a', 1.4); eye(-9, -1, 2.6); el(-5, 5, 2.6, 2.2, '#5a3a2c', 0); cheek(-13, 5, 2.4);
  },
  usagi() {
    path('M4 -22 C10 -58 28 -56 20 -20Z', '#ffffff'); path('M8 -24 C13 -48 21 -48 16 -22Z', '#ffb3c4', 0); path('M-12 -22 C-18 -60 2 -62 0 -22Z', '#ffffff'); path('M-9 -24 C-12 -50 -3 -52 -4 -24Z', '#ffb3c4', 0);
    el(30, 22, 9, 9, '#ffffff'); path('M-34 30 C-42 4 -26 -8 4 -6 C32 -4 40 16 34 32 C26 40 -28 40 -34 30Z', '#ffffff'); el(-6, -8, 24, 20, '#ffffff'); C.fillStyle = col('#ffffff'); C.fillRect(-16, 4, 26, 12);
    eye(-15, -7, 3.6); eye(4, -7, 3.6); cheek(-21, 0); cheek(10, 0); mouth(-5.5, 0, 2.6); el(-14, 34, 9, 5, '#ffffff'); path('M-24 9 C-10 18 4 18 14 9 L12 15 C2 21 -12 21 -23 15Z', '#4a8fe0', 1.4);
  },
  kaeru() {
    el(-34, 24, 15, 8, '#5cb84e'); el(34, 24, 15, 8, '#5cb84e'); path('M-44 16 C-46 -14 -24 -22 0 -22 C24 -22 46 -14 44 16 C40 34 -40 34 -44 16Z', '#7ed957'); path('M-28 18 C-26 4 26 4 28 18 C22 30 -22 30 -28 18Z', '#eaffd0', 0);
    el(-20, -22, 12, 12, '#7ed957'); el(20, -22, 12, 12, '#7ed957'); C.fillStyle = col('#7ed957'); C.fillRect(-28, -17, 56, 8);
    if (A) { el(-20, -23, 8, 8, '#ffffff', 1.2); el(20, -23, 8, 8, '#ffffff', 1.2); } eye(-20, -22, 4.4); eye(20, -22, 4.4); cheek(-31, -3, 5); cheek(31, -3, 5);
    C.strokeStyle = LINE; C.lineWidth = 2; C.beginPath(); C.moveTo(-17, -4); C.quadraticCurveTo(0, A ? 9 : 3, 17, -4); C.stroke();
    path('M-30 -36 C-14 -56 22 -56 34 -36 C20 -42 10 -36 2 -42 C-6 -36 -18 -42 -30 -36Z', '#3f9e63'); line('M2 -42 L2 -52', LINE, 2);
  },
  kingyo() {
    const w = Math.sin(T * 5) * 5; path(`M20 0 C34 -22 56 ${-26 + w} 62 ${-18 + w} C52 -8 50 2 60 ${14 + w} C48 ${24 + w} 32 18 20 4Z`, '#ff7a5c'); line(`M28 0 Q42 -10 54 ${-14 + w} M28 3 Q42 6 52 ${12 + w}`, '#ffd0b8', 2);
    path('M-8 -18 C0 -34 18 -30 18 -14Z', '#ff7a5c'); el(-4, 0, 34, 21, '#ff5a45'); path('M-36 4 C-26 20 10 24 26 8 C10 10 -14 10 -36 4Z', '#fff0e0', 0); path('M0 -20 C10 -16 14 -4 10 6 C0 4 -6 -10 0 -20Z', '#fff0e0', 0); path(`M-4 8 C-2 22 8 ${26 + w} 14 ${22 + w} C10 14 6 8 -4 8Z`, '#ff9a7c');
    eye(-24, -3, 4.4); cheek(-18, 6, 4); el(-37, 3, 3, 3.6, '#ffb8a0', 1.6); line('M8 -8 Q14 -2 8 5 M16 -7 Q22 -1 16 5', '#ffb49a', 1.6);
  },
  kame() {
    el(-56, 8, 15, 12, '#a6cf6a'); el(-34, 32, 13, 9, '#a6cf6a'); el(34, 32, 13, 9, '#a6cf6a'); path('M56 22 L70 26 L56 30Z', '#a6cf6a');
    path('M-50 24 C-52 -26 -20 -40 4 -40 C32 -40 56 -20 56 24 C40 34 -36 34 -50 24Z', '#2f8f7e'); path('M-50 24 C-36 16 42 16 56 24 C40 36 -36 36 -50 24Z', '#ffd98a');
    for (const [x, y, k] of [[2, -12, 1], [-25, -4, 0.75], [29, -4, 0.75], [-11, -31, 0.5], [16, -31, 0.5]]) path(`M${x - 12 * k} ${y} L${x - 6 * k} ${y - 11 * k} L${x + 6 * k} ${y - 11 * k} L${x + 12 * k} ${y} L${x + 6 * k} ${y + 11 * k} L${x - 6 * k} ${y + 11 * k}Z`, '#59c4a4', 1.6);
    eye(-62, 5, 3); eye(-51, 5, 3); cheek(-66, 11, 3); mouth(-57, 11, 2.4);
  },
  shika() {
    line('M-28 -34 C-36 -46 -34 -56 -40 -64 M-33 -48 L-46 -52 M-16 -34 C-10 -46 -12 -56 -6 -64 M-11 -48 L2 -52', '#c9a070', 4.5); for (const [x, y] of [[-40, -65], [-47, -52], [-6, -65], [3, -52]]) el(x, y, 4.4, 4.4, '#8be06a', 1.2);
    path('M-24 26 C-26 0 0 -8 24 -6 C46 -4 54 16 46 32 C36 42 -18 42 -24 26Z', '#c98a55'); for (const [x, y] of [[10, 4], [24, 2], [36, 10], [18, 16], [32, 22]]) el(x, y, 3.4, 2.8, '#fff0d8', 0); path('M-14 38 C-4 28 16 30 22 40Z', '#fff0d8', 0); el(47, 12, 6, 5, '#fff0d8', 1.6);
    path('M-46 -28 C-58 -34 -60 -24 -44 -18Z', '#c98a55'); path('M2 -28 C14 -34 16 -24 0 -18Z', '#c98a55'); path('M-44 -18 C-46 -40 2 -40 0 -18 C-2 0 -10 10 -22 10 C-34 10 -42 0 -44 -18Z', '#d99b62'); path('M-34 -2 C-30 -8 -14 -8 -10 -2 C-12 8 -32 8 -34 -2Z', '#fff0d8', 0);
    eye(-34, -14, 3.8); eye(-10, -14, 3.8); el(-22, -3, 4, 2.8, '#4a2f3f', 0); mouth(-22, 3, 2.4); cheek(-39, -6, 3.4); cheek(-5, -6, 3.4); path('M-32 9 C-26 14 -18 14 -12 9 L-14 17 L-30 17Z', '#e2513f', 1.4);
  },
  tanuki() {
    path('M34 20 C58 26 66 6 54 -6 C50 6 40 8 32 8Z', '#7a5240'); path('M50 -3 C60 2 62 12 57 18 L48 10Z', '#4c3440', 0); el(0, 14, 38, 30, '#8f6248'); el(-2, 20, 25, 21, '#ffe6c2', 0); el(-32, 18, 9, 13, '#7a5240', 2, 0.4); el(30, 18, 9, 13, '#7a5240', 2, -0.4);
    el(-24, -32, 9, 9, '#5a3d3c'); el(20, -32, 9, 9, '#5a3d3c'); path('M-36 -14 C-36 -36 32 -36 32 -14 C32 2 14 8 -2 8 C-18 8 -36 2 -36 -14Z', '#a87455'); path('M-31 -12 C-26 -22 -10 -20 -9 -10 C-12 -2 -28 -2 -31 -12Z M27 -12 C22 -22 6 -20 5 -10 C8 -2 24 -2 27 -12Z', '#4c3440', 0); path('M-13 0 C-10 -8 6 -8 9 0 C6 8 -10 8 -13 0Z', '#ffe6c2', 0);
    if (A) { el(-19, -11, 5, 5.6, '#ffffff', 0); el(15, -11, 5, 5.6, '#ffffff', 0); eye(-19, -11, 3.4); eye(15, -11, 3.4); } else { C.strokeStyle = '#ffe6c2'; C.lineWidth = 2; for (const x of [-19, 15]) { C.beginPath(); C.arc(x, -13, 4.4, 0.25, 2.9); C.stroke(); } }
    el(-2, -4, 3.6, 2.6, '#2c2040', 0); mouth(-2, 2, 2.6); path('M-6 -40 C-20 -52 -2 -62 14 -52 C10 -42 2 -38 -6 -40Z', '#6fcf4f', 1.8); line('M-6 -40 L8 -50', '#d6ffb0', 1.4); C.strokeStyle = LINE; C.lineWidth = 1.4; C.beginPath(); C.arc(-2, 24, 3, 0, 5); C.stroke();
  },
  fukurou() { // 目
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; el(Math.cos(a) * 29, Math.sin(a) * 29, 9, 7, i % 2 ? '#c79a6b' : '#e8c79a', 1.4, a); }
    el(0, 0, 28, 28, '#fff0d4'); if (A && !blink()) { el(0, 0, 20, 20, '#ffc93c'); el(0, 0, 11, 11, '#241f4d', 0); C.fillStyle = '#fff'; C.beginPath(); C.arc(-5, -6, 5, 0, 7); C.fill(); C.beginPath(); C.arc(5, 5, 2.2, 0, 7); C.fill(); } else { path('M-26 -4 C-14 14 14 14 26 -4 C20 -26 -20 -26 -26 -4Z', '#d9b07c', 0); line('M-24 -2 C-12 14 12 14 24 -2 M-14 7 L-18 13 M0 11 L0 17 M14 7 L18 13', LINE, 2.6); }
  },
  kappa() {
    path('M22 -2 C48 -6 50 36 24 36Z', '#2c7a68'); path('M-26 36 C-34 8 -18 0 0 0 C18 0 34 8 26 36 C14 42 -14 42 -26 36Z', '#6cc7a0'); path('M-15 36 C-18 14 18 14 15 36Z', '#fff0c8', 1.4); line('M-13 24 L13 24 M0 17 L0 37', '#d9b97a', 1.4);
    el(-26, 18, 7, 10, '#6cc7a0', 2, 0.5); for (let i = 0; i < 9; i++) { const a = Math.PI + 0.15 + i * 0.355; path(`M${Math.cos(a) * 24 - 5} ${-20 + Math.sin(a) * 15} L${Math.cos(a) * 35} ${-16 + Math.sin(a) * 20 + 7} L${Math.cos(a) * 24 + 5} ${-20 + Math.sin(a) * 15}Z`, '#2b4a5c', 1.2); }
    el(0, -14, 28, 22, '#7fd6ae'); el(0, -33, 17, 6, '#bff0ff'); if (A) { C.fillStyle = 'rgba(255,255,255,.8)'; C.beginPath(); C.ellipse(-5, -34, 6, 1.7, 0, 0, 7); C.fill(); } eye(-14, -15, 4); eye(14, -15, 4); cheek(-21, -6); cheek(21, -6); path('M-12 -7 C-6 -14 6 -14 12 -7 C6 1 -6 1 -12 -7Z', '#ffc64a', 1.8); line('M-10 -6 C-4 -3 4 -3 10 -6', LINE, 1.5);
    path('M28 6 L44 -14 L50 -8 L34 12Z', '#7cc94e', 1.8);
  },
  kitsune(g, i) { // 尾の先
    const s = Math.sin(T * 1.8 + i) * 3; path(`M-8 42 C-40 20 -34 -22 ${s} -38 C34 -22 40 20 8 42Z`, '#f59a42'); path(`M-24 -8 C-22 -24 -12 -32 ${s} -38 C12 -32 22 -24 24 -8 L14 -15 L6 -5 L-1 -14 L-9 -4 L-15 -14Z`, '#fff6e6', 1.6);
    if (g?.awake) { C.fillStyle = 'rgba(120,220,255,.9)'; C.beginPath(); C.arc(0, -54 + s, 6, 0, 7); C.fill(); }
  },
  tengu() {
    const f = A ? Math.sin(T * 3) * 6 : 6; path(`M-16 -6 C-44 ${-36 + f} -64 ${-20 + f} -66 ${10 + f} C-56 4 -52 14 -46 12 C-42 22 -34 20 -30 26 C-24 20 -18 12 -16 -6Z`, '#3c4280'); path(`M16 -6 C44 ${-36 + f} 64 ${-20 + f} 66 ${10 + f} C56 4 52 14 46 12 C42 22 34 20 30 26 C24 20 18 12 16 -6Z`, '#3c4280');
    path('M-22 34 C-28 2 -14 -10 0 -10 C14 -10 28 2 22 34 C12 44 -12 44 -22 34Z', '#4a5199'); path('M-13 8 L0 18 L13 8 L11 36 L-11 36Z', '#fff4e0', 1.6); for (const y of [16, 26]) { el(-7, y, 3.4, 3.4, '#ff8a4a', 1.2); el(7, y, 3.4, 3.4, '#ff8a4a', 1.2); }
    el(0, -18, 23, 20, '#4a5199'); path('M-7 -40 L7 -40 L5 -30 L-5 -30Z', '#2a2350', 1.6); line('M-5 -31 C-14 -28 -20 -22 -22 -16 M5 -31 C14 -28 20 -22 22 -16', '#e2513f', 2); el(-9, -19, 6, 6.6, '#fff8e6', 1.2); el(9, -19, 6, 6.6, '#fff8e6', 1.2); eye(-9, -18, 3.4); eye(9, -18, 3.4); path('M-7 -11 C-3 -15 3 -15 7 -11 L0 4Z', '#ffb93c', 1.8); path('M36 20 L58 0 L62 14 L56 26 L44 30Z', '#7ccf62', 1.6); line('M40 24 L56 8 M40 24 L58 18', '#d6ffb0', 1.4);
  },
  tako() {
    const legs = 6; for (let i = 0; i < legs; i++) { const x = -40 + i * 16, w = Math.sin(T * 2 + i) * 6; line(`M${x * 0.6} 18 C${x} 34 ${x - 10 + w} 44 ${x + w} 50`, LINE, 15); } for (let i = 0; i < legs; i++) { const x = -40 + i * 16, w = Math.sin(T * 2 + i) * 6; line(`M${x * 0.6} 18 C${x} 34 ${x - 10 + w} 44 ${x + w} 50`, '#ff6a5c', 11); el(x - 3 + w * 0.7, 42, 2.2, 2.2, '#ffd0c4', 0); }
    path('M-44 8 C-50 -34 -26 -52 0 -52 C26 -52 50 -34 44 8 C36 28 -36 28 -44 8Z', '#ff6a5c'); el(-20, -34, 8, 5, '#ff9c8c', 0, -0.5); path('M-47 -16 C-26 -28 26 -28 47 -16 L47 -7 C26 -19 -26 -19 -47 -7Z', '#fff4e0', 1.6); for (let i = 0; i < 5; i++) el(-30 + i * 15, -17 - Math.sin(i / 4 * 3.14) * 4, 2.6, 2.6, '#3f7fd0', 0); path('M46 -14 L60 -24 L58 -10 L64 0 L46 -8Z', '#fff4e0', 1.6);
    eye(-15, 3, 4.6); eye(15, 3, 4.6); el(0, 11, 6, 5, '#ff9c8c', 1.8); el(0, 11, 2.4, 2, '#8a2f4c', 0); cheek(-27, 11, 5); cheek(27, 11, 5);
  },
  shishi() {
    path('M26 -20 C74 -30 74 40 40 42 L10 40Z', '#2f9e78'); line('M50 -8 C60 -4 58 8 50 6 M46 20 C56 22 56 34 46 32', '#eaffd0', 3); for (let i = 0; i < 13; i++) { const a = Math.PI * 0.72 + i * 0.32; el(Math.cos(a) * 42, -4 + Math.sin(a) * 38, 11, 10, '#fff8ec', 1.6); }
    el(-28, -34, 9, 10, '#d9402f'); el(28, -34, 9, 10, '#d9402f'); path('M-40 -10 C-40 -36 40 -36 40 -10 L38 12 L-38 12Z', '#e8503c'); path('M-34 -16 C-26 -28 -10 -26 -6 -16 C-14 -20 -26 -20 -34 -16Z M34 -16 C26 -28 10 -26 6 -16 C14 -20 26 -20 34 -16Z', '#ffd24a', 1.4);
    el(-19, -8, 9, 8, '#ffd24a', 1.6); el(19, -8, 9, 8, '#ffd24a', 1.6); eye(-19, -8, 4); eye(19, -8, 4); path('M-12 4 C-12 -6 12 -6 12 4Z', '#c8362a', 1.6); el(-5, 2, 2, 1.6, '#241f4d', 0); el(5, 2, 2, 1.6, '#241f4d', 0);
    const m = A ? 8 + Math.sin(T * 9) * 5 : 3; path(`M-36 12 L36 12 L32 ${20 + m} C16 ${28 + m} -16 ${28 + m} -32 ${20 + m}Z`, '#7a1f33'); path('M-34 12 L34 12 L33 18 L-33 18Z', '#ffd98a', 1.4); path(`M-31 ${17 + m} L31 ${17 + m} L30 ${23 + m} L-30 ${23 + m}Z`, '#ffd98a', 1.4); for (let i = -3; i <= 3; i++) line(`M${i * 9} 12 L${i * 9} 18 M${i * 9} ${17 + m} L${i * 9} ${23 + m}`, LINE, 1.1); el(0, -30, 6, 6, '#ffd24a', 1.6);
  },
  unagi(g, i, n) {
    if (i === n - 1) { path('M-14 -30 L-6 -46 L2 -30 L10 -44 L16 -26Z', '#ffb04a'); path('M-38 6 C-42 -26 -10 -34 14 -28 C40 -22 42 14 26 26 C8 36 -34 32 -38 6Z', '#3fb8c4'); path('M-36 12 C-20 24 6 26 22 22 C6 36 -30 32 -36 12Z', '#e6fff0', 0); eye(-22, -2, 4.4); eye(2, -4, 4.4); cheek(-30, 9); cheek(11, 6); mouth(-11, 8, 4); line('M-32 14 C-44 14 -48 22 -52 18 M20 12 C32 12 36 20 42 14', '#ffb04a', 3); } else { path('M-10 -26 L0 -42 L10 -26Z', '#ffb04a'); el(0, 0, 32, 28, '#3fb8c4'); path('M-28 10 C-14 22 14 22 28 10 C18 32 -18 32 -28 10Z', '#e6fff0', 0); for (const [x, y] of [[-14, -8], [0, -13], [14, -8], [-7, 1], [7, 1]]) line(`M${x - 5} ${y} Q${x} ${y + 5} ${x + 5} ${y}`, '#a8f0e8', 2); if (i === 0) path('M-28 2 C-46 -10 -56 -18 -58 -4 C-60 8 -44 12 -28 10Z', '#ffb04a'); }
  },
  raiju() {
    for (const [x, r] of [[-38, 16], [-14, 20], [14, 20], [38, 16]]) el(x, 34, r, 13, '#dfe8ff', 1.8); C.fillStyle = col('#dfe8ff'); C.fillRect(-42, 28, 84, 12);
    path('M28 14 L52 -4 L44 -8 L66 -34 L58 -34 L72 -54 L48 -34 L54 -32 L36 -10 L42 -8 L22 4Z', '#ffe04a'); path('M-30 28 C-32 2 -6 -4 14 -2 C36 0 40 18 32 32 C20 38 -24 38 -30 28Z', '#fff7c8'); path('M4 -2 L14 10 L10 -2Z M18 0 L28 12 L24 0Z', '#4a8fe0', 0);
    path('M-42 -14 L-44 -40 L-26 -28 L-10 -40 L-6 -14 C-4 4 -14 12 -24 12 C-36 12 -44 2 -42 -14Z', '#fff7c8'); path('M-40 -34 L-31 -26 L-40 -22Z M-14 -34 L-20 -26 L-11 -22Z', '#4a8fe0', 0); path('M-28 -26 L-20 -26 L-23 -17 L-19 -17 L-27 -8 L-25 -16 L-29 -16Z', '#ffe04a', 1.2); eye(-34, -6, 3.6); eye(-14, -6, 3.6); mouth(-24, 3, 2.6); cheek(-39, 1, 3.4); cheek(-9, 1, 3.4);
    if (A && Math.sin(T * 7) > 0.6) line('M-60 -20 L-52 -8 L-58 -6 L-50 8 M56 14 L64 24', '#ffe04a', 2.6);
  },
  kujira() {
    const w = Math.sin(T * 1.4) * 8; path(`M150 6 C176 0 186 ${-24 + w} 214 ${-34 + w} C214 ${-14 + w} 206 ${-4 + w} 196 ${2 + w} C212 ${8 + w} 216 ${18 + w} 212 ${32 + w} C190 ${24 + w} 172 26 150 24Z`, '#3f6fc4', 3); path('M-184 10 C-186 -50 -100 -68 -20 -64 C70 -60 140 -30 170 10 C140 40 60 62 -40 62 C-120 62 -182 50 -184 10Z', '#4a80d8', 3);
    path('M-183 16 C-130 34 -40 40 40 32 C20 56 -20 61 -50 61 C-120 62 -180 50 -183 16Z', '#eef6ff', 2); for (let i = 0; i < 7; i++) line(`M${-160 + i * 26} ${30 + Math.min(i, 3) * 3} Q${-130 + i * 24} ${54 - i} ${-104 + i * 22} 59`, '#a8c4ec', 2); path('M-30 40 C-20 66 14 82 34 74 C28 58 10 42 -6 36Z', '#3f6fc4', 2.6);
    eye(-128, 4, 8); cheek(-112, 22, 10); line('M-182 14 C-160 24 -140 26 -120 24', LINE, 3); for (const [x, y, q] of [[-60, -36, 7], [-20, -44, 5], [20, -34, 6], [64, -22, 5]]) el(x, y, q, q * 0.6, '#7fabec', 0); line('M-100 -61 C-104 -72 -116 -78 -124 -72 M-100 -61 C-96 -74 -84 -78 -76 -72', '#cfeaff', A ? 7 : 0.01);
  },
  kuma() {
    el(44, 26, 14, 10, '#7a5038'); path('M-50 32 C-58 -2 -22 -22 10 -20 C44 -18 62 6 54 34 C42 48 -40 48 -50 32Z', '#8f5f40'); el(-42, -36, 11, 11, '#8f5f40'); el(-42, -36, 5.5, 5.5, '#e8b98a', 0); el(-4, -38, 11, 11, '#8f5f40'); el(-4, -38, 5.5, 5.5, '#e8b98a', 0); el(-23, -16, 32, 27, '#a87250');
    path('M-37 -6 C-34 -16 -12 -16 -9 -6 C-11 6 -35 6 -37 -6Z', '#f4d6ae', 0); eye(-37, -18, 4); eye(-9, -18, 4); el(-23, -9, 5, 3.6, '#241f4d', 0); mouth(-23, -2, 3); cheek(-45, -9); cheek(-1, -9); path('M-32 16 C-20 28 -4 26 4 14 C2 32 -26 36 -32 16Z', '#fff4d6', 1.4); el(-30, 38, 14, 8, '#a87250'); path('M20 -6 C32 -8 42 0 44 10 M26 6 C34 6 38 12 38 18', null, 1.6);
  },
  ryu(g, i, n) {
    if (i === n - 1) {
      path('M20 -22 C50 -44 66 -20 58 6 C66 14 60 34 40 34 L10 20Z', '#ffb84a'); line('M-6 -34 C-2 -56 10 -62 20 -74 M2 -52 L-10 -64 M20 -30 C28 -48 40 -52 50 -62 M31 -46 L26 -60', LINE, 9); line('M-6 -34 C-2 -56 10 -62 20 -74 M2 -52 L-10 -64 M20 -30 C28 -48 40 -52 50 -62 M31 -46 L26 -60', '#fff0c8', 5.4);
      path('M-58 6 C-60 -10 -40 -14 -26 -18 C-16 -40 24 -40 34 -14 C42 12 24 32 0 32 C-20 34 -56 28 -58 6Z', '#4fcf8c', 2.8); path('M-57 12 C-40 20 -10 20 8 22 C0 34 -54 32 -57 12Z', '#fff4c8', 2); path('M-22 -20 C-12 -34 6 -34 14 -24 C4 -26 -12 -24 -22 -20Z', '#ffb84a', 1.4); eye(-10, -9, 6); eye(-34, -7, 4.4); el(-52, -2, 2.4, 1.8, '#241f4d', 0); cheek(4, 5, 5);
      const w = Math.sin(T * 2) * 8; line(`M-52 8 C-76 6 -84 ${24 + w} -98 ${16 + w} M-30 16 C-40 36 -56 ${40 - w} -64 ${52 - w}`, '#ffd76a', 4); path('M-40 16 L-37 24 L-33 17Z M-22 18 L-19 26 L-15 19Z', '#ffffff', 1.2);
    } else { path('M-16 -26 L-8 -42 L0 -28 L8 -44 L18 -24Z', '#ffb84a'); el(0, 0, 36, 30, '#4fcf8c', 2.6); path('M-32 10 C-16 24 16 24 32 10 C22 34 -22 34 -32 10Z', '#fff4c8', 1.6); for (const [x, y] of [[-18, -8], [0, -14], [18, -8], [-9, 1], [9, 1]]) line(`M${x - 6} ${y} Q${x} ${y + 6} ${x + 6} ${y}`, '#b8ffd0', 2.2); if (i === 0) path('M-32 0 C-52 -20 -66 -8 -74 -22 C-78 4 -62 20 -32 14Z', '#ffb84a'); }
  },
};

// 体をつなぐ絵（ふくろうの体・きつね・うみへび・龍）
function backdrop(id, goals) {
  const all = goals.every((g) => g.awake);
  A = all;
  if (id === 'fukurou') {
    const [a, b] = goals, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, w = Math.abs(b.x - a.x) / 2;
    C.save(); C.globalAlpha *= all ? 0.55 : 0.2; C.fillStyle = col('#b98a5e'); C.beginPath(); C.moveTo(a.x - 60, a.y - 60); C.quadraticCurveTo(mx, my - 30 - w * 0.1, b.x + 60, b.y - 60); C.quadraticCurveTo(b.x + 90, my + 120, mx, my + 150 + w * 0.12); C.quadraticCurveTo(a.x - 90, my + 120, a.x - 60, a.y - 60); C.fill(); C.restore();
    C.save(); C.translate(mx, my + 26); const k = Math.min(1.6, 0.5 + w / 260); C.scale(k, k); path('M-14 -10 C-6 -18 6 -18 14 -10 L0 22Z', '#ffb93c'); C.restore();
  } else if (id === 'kitsune') {
    const mx = goals.reduce((s, g) => s + g.x, 0) / 3, my = Math.max(...goals.map((g) => g.y)) + (Math.abs(goals[0].x - goals[1].x) > 150 ? 120 : 62);
    for (const g of goals) { A = g.awake; line(`M${mx} ${my + 6} C${mx + (g.x - mx) * 0.4} ${my + 24} ${g.x} ${g.y + 100} ${g.x} ${g.y + 34}`, LINE, 18); line(`M${mx} ${my + 6} C${mx + (g.x - mx) * 0.4} ${my + 24} ${g.x} ${g.y + 100} ${g.x} ${g.y + 34}`, '#f59a42', 14); }
    A = all; C.save(); C.translate(mx, my); el(8, 14, 34, 20, '#f59a42'); path('M-34 -14 L-36 -38 L-18 -26 L-4 -26 L12 -38 L10 -14 C8 2 -4 12 -12 14 C-22 12 -34 2 -34 -14Z', '#f59a42'); path('M-30 -4 C-20 -8 -14 2 -12 13 C-22 10 -30 4 -30 -4Z M6 -4 C-4 -8 -10 2 -12 13 C-2 10 6 4 6 -4Z', '#fff6e6', 0); eye(-23, -8, 3.4); eye(-1, -8, 3.4); el(-12, 8, 2.6, 2, '#241f4d', 0); C.restore();
  } else if (id === 'unagi' || id === 'ryu') {
    const d = goals.map((g, i) => (i ? ` S${(goals[i - 1].x + g.x) / 2 + 10} ${g.y + (i % 2 ? 40 : -40)} ${g.x} ${g.y}` : `M${g.x} ${g.y}`)).join('').replace(/^M(\S+ \S+) S/, 'M$1 S');
    const c = id === 'ryu' ? ['#4fcf8c', 40] : ['#3fb8c4', 34]; line(d, LINE, c[1] + 5); line(d, c[0], c[1]); line(d, id === 'ryu' ? '#b8ffd0' : '#a8f0e8', 3);
  }
}

// 生き物を空に描く。goals は今の場所（動く生き物は動かした後）
export function drawCreature(c, id, goals, t, { cloud = true } = {}) {
  C = c; T = t;
  c.save(); c.lineJoin = 'round';
  if (cloud) for (const g of goals) if (!g.awake && id !== 'raiju') { c.fillStyle = 'rgba(190,205,250,.16)'; for (const [dx, k] of [[-0.6, 0.55], [0, 0.75], [0.62, 0.5]]) { c.beginPath(); c.ellipse(g.x + dx * g.rx, g.y + g.ry * 0.82, g.rx * k, g.ry * 0.34, 0, 0, 7); c.fill(); } }
  backdrop(id, goals);
  goals.forEach((g, i) => {
    c.save(); A = !!g.awake;
    const br = A ? Math.sin(t * 4 + i) * 3 : Math.sin(t * 1.2 + i * 0.8) * 1.6;
    c.translate(g.x, g.y + (A ? br : 0)); c.scale(g.face ?? 1, A ? 1 : 1 + br * 0.008);
    if (g.awake) { c.shadowColor = 'rgba(255,230,150,.9)'; c.shadowBlur = 0; }
    D[id](g, i, goals.length); c.restore();
    if (!A && !(id === 'unagi' && i < goals.length - 1) && !(id === 'ryu' && i < goals.length - 1) && id !== 'fukurou' && id !== 'kitsune') for (let k = 0; k < 3; k++) { const q = (t * 0.35 + k / 3 + i * 0.21) % 1; c.globalAlpha = 0.75 * Math.sin(q * Math.PI); c.fillStyle = '#e9efff'; c.font = `700 ${9 + q * 10}px "Yu Mincho","Hiragino Mincho ProN",serif`; c.fillText('z', g.x + g.rx * 0.45 + q * 22 + Math.sin(q * 9) * 4, g.y - g.ry * 0.9 - q * 26); c.globalAlpha = 1; }
  });
  c.restore();
}
// 絵巻や札に小さく描くときの、体の並び（離れた体を寄せる）
export function compact(id, awake) {
  const b = CREATURES[id].body;
  const at = { suzume: [[-34, 6], [4, -14], [38, 8]], fukurou: [[-33, 0], [33, 0]], kitsune: [[-52, -34], [0, -52], [52, -34]], unagi: [[84, 16], [38, -12], [-8, 14], [-58, -6]], ryu: [[110, 26], [66, -10], [18, 20], [-28, -10], [-84, 4]] }[id] ?? [[0, 0]];
  return at.map(([x, y], i) => ({ x, y, rx: b[i].rx, ry: b[i].ry, awake }));
}
export const iconScale = (id) => ({ kujira: 0.42, ryu: 0.66, unagi: 0.72, kitsune: 0.72, suzume: 1 }[id] ?? 0.95);
