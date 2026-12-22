// 玉づくり：川の手前に作業台がせり上がる。上に残った空で試し打ちができる。
// 星を手に持って区画を押す（なぞると続けて詰まる）。右クリックか、手ぶらで押すと外れる。
import * as G from '../core/game.js';
import { STARS, STAR_IDS, CORES, CORE_IDS, SIZES, iroOf, kindsOf } from '../core/stars.js';
import { CREATURES, IDS } from '../core/creatures.js';
import { mk } from '../core/sky.js';
import { drawShell, drawStar, drawCore, slotPos, slotR, big } from './art.js';
import { app, benchY, persist, practice, renderHang, renderTask } from './main.js';
import { snd } from './sound.js';
import { note } from './playlog.js';

const $ = (id) => document.getElementById(id);
const SHR = 0.425, SHY = 0.03; // 切り口の絵の大きさと、紐の分の下げ
let sel = 0, hand = null, hover = [-1, -1], painting = null, msg = '';
const last = {}; // 前の試し打ちの数字（組み方を変えて、数字が上がるのを見る）
export const benchShell = () => app.s.shells[sel];
// 試し打ちの空：赤・金・長提灯と、少し離れた島を1つ
export const PRACTICE = () => { const L = []; for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) L.push(mk(300 + i * 62 + (r % 2) * 30, 52 + r * 66)); L.splice(13, 1); L[4] = mk(L[4].x, L[4].y, 'plus', { add: 3 }); L[10] = mk(L[10].x, L[10].y, 'bai', { mul: 2 }); L[20] = mk(L[20].x, L[20].y, 'plus', { add: 5 }); L[15] = mk(L[15].x, L[15].y, 'bai', { mul: 2 }); for (const [x, y] of [[985, 70], [1010, 140], [955, 185]]) L.push(mk(x, y)); const dy = benchY() - 118; for (const l of L) l.y += dy; return { id: 'practice', lanterns: L, goals: [], clouds: [], wind: null, ropes: [], rain: 0, drift: 0 }; };
const from = (k, id) => IDS.find((c) => CREATURES[c].gift[k] === id);

export function openBench() {
  const el = $('bench');
  el.hidden = false;
  el.innerHTML = `<div class="tamas"></div><div class="drawer"></div><div class="cores"></div><p class="say"></p>`;
  render();
}
export function closeBench() { $('bench').hidden = true; hand = null; painting = null; }
export function benchKey(k) { if (k === 'Escape' && hand) { hand = null; render(); return true; } return false; }

function render() {
  const s = app.s, el = $('bench');
  el.querySelector('.tamas').innerHTML = s.shells.map((sh, i) => {
    const z = SIZES[sh.size], nx = G.nextSize(s, i);
    return `<div class="tamaBox ${i === sel ? 'on' : ''}" data-tama="${i}"><canvas data-shell="${i}"></canvas><div class="side"><h3>${G.ownSize(sh) ? `<button class="sz" data-b="sz:${i}:-1" ${sh.size ? '' : 'disabled'} aria-label="小さい玉に替える">◀</button>` : ''}<span>${z.name}</span>${G.ownSize(sh) ? `<button class="sz" data-b="sz:${i}:1" ${sh.size < G.ownSize(sh) ? '' : 'disabled'} aria-label="大きい玉に替える">▶</button>` : ''}</h3><p>数字 <b>×${z.power}</b>　彩り <b class="iro k${Math.min(3, kindsOf(sh))}">×${iroOf(sh).toFixed(1)}</b><br>芯 <b>${CORES[sh.core].name}</b></p>
      ${nx ? `<button class="kifuda up" data-b="size:${i}" ${s.coins >= nx.price ? '' : 'disabled'}><b>${nx.name}へ</b><small>区画${nx.slots} 数字×${nx.power}</small><em>−${big(nx.price)}</em></button>` : '<p class="max">一番大きい玉</p>'}
      <div class="row"><button class="kifuda" data-b="fill:${i}" ${hand && STARS[hand] ? '' : 'disabled'}>埋める</button><button class="kifuda" data-b="clear:${i}" ${sh.slots.some(Boolean) ? '' : 'disabled'}>空にする</button></div></div></div>`;
  }).join('') + `<button class="han big" data-b="test">試し打ち</button><button class="kifuda three" data-b="test3">3つ続けて</button><button class="kifuda back" data-act="back">絵巻へ戻る</button>`;
  el.querySelector('.drawer').innerHTML = STAR_IDS.map((id) => {
    const own = s.stars[id] ?? 0, st = STARS[id], who = from('star', id);
    return `<div class="hako ${own ? '' : 'none'} ${hand === id ? 'on' : ''}"><button class="take" data-b="take:${id}" data-info="${id}" ${own ? '' : 'disabled'}><canvas data-star="${id}"></canvas><b>${st.name}</b><span>${own ? `残り <i>${G.freeStars(s, id)}</i>` : `${CREATURES[who]?.name ?? ''}`}</span></button>${own ? `<button class="buy" data-b="buy:${id}" ${G.canBuyStar(s, id) ? '' : 'disabled'}>＋1 <em>−${G.starPrice(s, id)}</em></button>` : '<span class="buy">に教わる</span>'}</div>`;
  }).join('');
  el.querySelector('.cores').innerHTML = `<h3>芯</h3>` + CORE_IDS.filter((c) => c !== 'none').map((id) => { const own = s.cores.includes(id), at = s.shells.findIndex((x) => x.core === id); return `<button class="kifuda core ${hand === id ? 'on' : ''}" data-b="take:${id}" data-info="${id}" ${own ? '' : 'disabled'}><canvas data-core="${id}"></canvas><span><b>${CORES[id].name}</b><small>${own ? (at >= 0 ? `玉${at + 1}に入っている` : '手元にある') : `${CREATURES[from('core', id)].name}に教わる`}</small></span></button>`; }).join('');
  paint(); say();
}
function say(id) {
  const k = id ?? hand, p = $('bench').querySelector('.say'); if (!p) return;
  const st = STARS[k], co = CORES[k];
  p.innerHTML = msg && !id ? msg : st ? `<b>${st.name}</b>${st.desc}${st.num ? `。数字 ${st.num}` : ''}` : co ? `<b>${co.name}</b>${co.desc}` : '星を手に持ち、玉の区画へ。違う火の星を2種類、3種類と混ぜると、彩りで数字が増える'; p.classList.toggle('hand', !!hand && !id);
}
function paint() {
  const el = $('bench'), dpr = Math.min(2, devicePixelRatio || 1);
  for (const cv of el.querySelectorAll('canvas')) {
    const z = Math.round(cv.getBoundingClientRect().width * dpr); if (!z) continue; if (cv.width !== z) cv.width = cv.height = z; const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, z, z); c.translate(z / 2, z / 2);
    if (cv.dataset.shell) { const i = +cv.dataset.shell; c.translate(0, z * SHY); drawShell(c, app.s.shells[i], z * SHR, { hover: hover[0] === i ? hover[1] : -1 }); } else if (cv.dataset.star) drawStar(c, cv.dataset.star, 0, 0, z * 0.42); else drawCore(c, cv.dataset.core, 0, 0, z * 0.44);
  }
}
// 玉のどこを指しているか：区画の番号、芯は 'core'
function where(cv, e) {
  const r = cv.getBoundingClientRect(), R = r.width * SHR, x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height * (0.5 + SHY), sh = app.s.shells[+cv.dataset.shell];
  if (Math.hypot(x, y) < R * 0.3) return 'core';
  let b = -1, bd = slotR(sh, R) * 1.45; sh.slots.forEach((_, i) => { const [a, q] = slotPos(sh, i, R), d = Math.hypot(a - x, q - y); if (d < bd) { bd = d; b = i; } }); return b;
}
function apply(next, sound) { msg = ''; if (next === app.s) return false; app.s = next; persist(); snd[sound](); renderHang(); renderTask(); return true; }
function touch(i, at, mode) {
  const sh = app.s.shells[i];
  if (at === 'core') { if (mode === 'off' || (!hand && sh.core !== 'none')) { if (apply(G.setCore(app.s, i, 'none'), 'put')) note('盤', `芯を外す:${i + 1}`); } else if (CORES[hand]) { if (apply(G.setCore(app.s, i, hand), 'put')) { note('盤', `芯:${i + 1}:${hand}`); hand = null; } } return; }
  if (at < 0) return;
  if (mode === 'off' || !hand) { if (sh.slots[at] && apply(G.setSlot(app.s, i, at, null), 'put')) note('盤', `外す:${i + 1}:${at}`); return; }
  if (!STARS[hand] || sh.slots[at] === hand) return;
  if (G.freeStars(app.s, hand) <= 0) { snd.no(); msg = `${STARS[hand].name}は、もう残っていない。ほかの玉から外すか、下の「＋1」で増やす`; return; }
  if (apply(G.setSlot(app.s, i, at, hand), 'put')) note('盤', `詰める:${i + 1}:${at}:${hand}`);
}
const root = $('bench');
root.addEventListener('contextmenu', (e) => e.preventDefault());
root.addEventListener('pointerdown', (e) => {
  const cv = e.target.closest('canvas[data-shell]'); if (!cv) { if (e.button === 2 && hand) { hand = null; render(); } return; }
  const i = +cv.dataset.shell, at = where(cv, e), sw = sel !== i; sel = i;
  painting = { i, mode: e.button === 2 || !hand ? 'off' : 'on', last: at }; if (!(sw && !hand)) touch(i, at, e.button === 2 ? 'off' : 'on'); render();
});
root.addEventListener('pointermove', (e) => {
  const cv = e.target.closest('canvas[data-shell]');
  if (!cv) { if (hover[0] >= 0) { hover = [-1, -1]; paint(); } const b = e.target.closest('[data-info]'); say(b?.dataset.info); return; }
  const i = +cv.dataset.shell, at = where(cv, e); if (hover[0] !== i || hover[1] !== at) { hover = [i, at]; const id = at === 'core' ? app.s.shells[i].core : app.s.shells[i].slots[at]; say(id && id !== 'none' && !hand ? id : undefined); paint(); }
  if (painting && e.buttons && painting.i === i && at !== painting.last) { painting.last = at; if (at !== 'core' && at >= 0) { touch(i, at, painting.mode); render(); } }
});
window.addEventListener('pointerup', () => { painting = null; }); window.addEventListener('blur', () => { painting = null; });
root.addEventListener('click', (e) => {
  const b = e.target.closest('[data-b]'); if (!b || b.disabled) { const box = e.target.closest('[data-tama]'); if (box && +box.dataset.tama !== sel) { sel = +box.dataset.tama; snd.tap(); render(); } return; }
  const [a, v, d] = b.dataset.b.split(':');
  if (a === 'take') { hand = hand === v ? null : v; msg = ''; snd.tap(); } else if (a === 'buy') apply(G.buyStar(app.s, v), 'buy'); else if (a === 'size') { sel = +v; apply(G.buySize(app.s, +v), 'buy'); } else if (a === 'sz') { sel = +v; apply(G.setSize(app.s, +v, app.s.shells[+v].size + +d), 'put'); } else if (a === 'fill') { sel = +v; if (hand) apply(G.fillShell(app.s, +v, hand), 'put'); } else if (a === 'clear') { sel = +v; apply(G.clearShell(app.s, +v), 'put'); } else if (a === 'test' || a === 'test3') { const three = a === 'test3'; note('盤', `試す:${three ? '3つ' : sel + 1}`); practice(three ? app.s.shells : [app.s.shells[sel]], (best) => { const was = last[a]; last[a] = best; msg = best ? `${three ? '3つ続けて' : '試し打ち'}：一番の数字 <b class="num">${big(best)}</b>${was != null ? `前は ${big(was)}` : ''}` : '火をつける星がない。「3つ続けて」なら、次の玉と合わせて試せる'; say(); }); return; }
  note('盤', `台:${b.dataset.b}`); render();
});
