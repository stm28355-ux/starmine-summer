// 花火帳（遊び方・提灯・星と芯・生き物）と設定。花火帳は1枚ずつの刷り物で、絵で見て分かるようにする。
import { STARS, STAR_IDS, CORES, CORE_IDS } from '../core/stars.js';
import { LANTERNS, mk } from '../core/sky.js';
import { CREATURES, IDS } from '../core/creatures.js';
import * as G from '../core/game.js';
import { VERSION } from '../version.js';
import { openDialog, closeDialog, setDialogFace } from './dialog.js';
import { drawLantern, drawStar, drawCore, drawShell, big, digitColor, SERIF, LINE } from './art.js';
import { drawCreature, compact, iconScale } from './beasts.js';
import { app, persist, go, renderHang, leaveNight, giftDesc } from './main.js';
import { V } from './view.js';
import { saveSettings, saveRecords, wipe, exportText, importText } from './store.js';
import { setAudio, snd } from './sound.js';
import { exportPlaylog } from './playlog.js';
import { time } from './format.js';

setDialogFace(({ title, kind }) => `${kind === 'book' ? `<nav class="tabs">${SHEETS.map(([k, n]) => `<button data-sheet="${k}">${n}</button>`).join('')}</nav>` : `<h2>${title}</h2>`}<button class="x" data-act="close" aria-label="閉じる">×</button><div data-dlg="body"></div><div data-dlg="foot"></div>`);
const SHEETS = [['how', '遊び方'], ['lanterns', '提灯'], ['stars', '星と芯'], ['beasts', '生き物']];

// 小さな絵：data-pic の名前ごとに描く
const lantern = (c, l, x, y, st = 0) => drawLantern(c, { ...l, x, y }, 0, st);
const thread = (c, pts) => { c.strokeStyle = 'rgba(255,226,178,.7)'; c.lineWidth = 1.5; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
const numb = (c, s, x, y, col, z = 17) => { c.font = `800 ${z}px ${SERIF}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = '#1a1440'; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); };
const boom = (c, x, y, r, col, n = 14) => { c.strokeStyle = col; c.lineWidth = 2; c.lineCap = 'round'; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; c.beginPath(); c.moveTo(x + Math.cos(a) * r * 0.45, y + Math.sin(a) * r * 0.45); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.stroke(); } };
const PICS = {
  aim: [200, 120, (c) => { thread(c, [[118, 40], [160, 66], [128, 98]]); thread(c, [[118, 40], [128, 98]]); boom(c, 52, 62, 15, '#ff8a3c', 8); c.setLineDash([7, 5]); c.strokeStyle = '#ff8a3c'; for (const [x, y] of [[104, 44], [40, 14], [98, 86], [12, 72]]) { c.beginPath(); c.moveTo(52, 62); c.lineTo(x, y); c.stroke(); } c.setLineDash([]); lantern(c, mk(0, 0), 118, 40); lantern(c, mk(0, 0), 160, 66); lantern(c, mk(0, 0), 128, 98); c.strokeStyle = '#fff3b0'; c.lineWidth = 2.6; c.beginPath(); c.arc(118, 40, 21, 0, 7); c.stroke(); }],
  sum: [200, 120, (c) => { thread(c, [[34, 32], [104, 60], [34, 92]]); thread(c, [[104, 60], [172, 60]]); lantern(c, mk(0, 0), 34, 32, 1); lantern(c, mk(0, 0), 34, 92, 1); lantern(c, mk(0, 0, 'plus', { add: 3 }), 104, 60, 1); lantern(c, mk(0, 0), 172, 60); numb(c, '4', 68, 36, digitColor(4)); numb(c, '5', 68, 86, digitColor(5)); numb(c, '12', 139, 46, digitColor(12), 20); }],
  wake: [200, 120, (c) => { c.save(); c.translate(130, 64); drawCreature(c, 'neko', compact('neko', true), 1); c.restore(); lantern(c, mk(0, 0), 26, 34, 1); lantern(c, mk(0, 0), 30, 94, 1); numb(c, '128', 62, 40, digitColor(128), 20); numb(c, '96', 62, 86, digitColor(96), 18); }],
  tama: [200, 120, (c) => { c.save(); c.translate(56, 60); drawShell(c, { size: 0, core: 'none', slots: ['kiku', 'kiku', 'kamuro', null, null, null] }, 48); c.restore(); boom(c, 146, 72, 9, '#fff', 6); c.strokeStyle = '#ff8a3c'; c.setLineDash([7, 5]); c.lineWidth = 2; for (const [i, l] of [[0, 52], [1, 52], [2, 60]]) { const a = -1.571 + i * 1.047; c.strokeStyle = i === 2 ? '#ffd76a' : '#ff8a3c'; c.beginPath(); c.moveTo(146, 72); c.lineTo(146 + Math.cos(a) * l, 72 + Math.sin(a) * l); c.stroke(); } c.setLineDash([]); }],
};
function pic(cv) {
  const d = Math.min(2, devicePixelRatio || 1), k = cv.dataset.pic, c = cv.getContext('2d'); let w = 72, h = 72, fn;
  if (PICS[k]) [w, h, fn] = PICS[k]; else { const [a, id] = k.split('-'); if (a === 'l') fn = (q) => { q.translate(36, 36); const z = id === 'oo' ? 0.86 : id === 'naga' ? 1.1 : 1.45; q.scale(z, z); lantern(q, mk(0, 0, id, { add: id === 'plus' ? 3 : 1, mul: id === 'bai' ? 2 : 1, th: 400 }), 0, 0); }; if (a === 's') fn = (q) => drawStar(q, id, 36, 36, 25); if (a === 'c') fn = (q) => drawCore(q, id, 36, 36, 27); if (a === 'b') { w = 150; h = 110; fn = (q) => { q.translate(75, 60); const z = iconScale(id) * (id === 'suzume' || id === 'kitsune' ? 0.78 : id === 'ryu' || id === 'unagi' ? 0.82 : 0.86); q.scale(z, z); drawCreature(q, id, compact(id, !!app.s.awake[id]), 1); }; } }
  cv.width = w * d * 1.5; cv.height = h * d * 1.5; c.setTransform(d * 1.5, 0, 0, d * 1.5, 0, 0);
  const s = V.s, dp = V.dpr; V.s = 1.5; V.dpr = d; fn(c); V.s = s; V.dpr = dp;
}
const row = (p, n, t, sub = '') => `<li><canvas data-pic="${p}"></canvas><div><b>${n}</b><p>${t}</p>${sub ? `<small>${sub}</small>` : ''}</div></li>`;
const BODY = {
  how: () => `<ol class="koma"><li><canvas data-pic="aim"></canvas><div><b>空を押して、点火</b><p>線の先の、輪がついた提灯に火がつく</p></div></li><li><canvas data-pic="sum"></canvas><div><b>火は糸を走り、合わさると足される</b><p>提灯の ＋ と × もかかる。火の道が長いほど、大きくなる。咲いた後に届いた火は消える</p></div></li><li><canvas data-pic="wake"></canvas><div><b>数字が届くと、目をさます</b><p>桃色の点線の提灯から届く。1晩に玉は3つ</p></div></li><li><canvas data-pic="tama"></canvas><div><b>詰めた向きへ、星が飛ぶ</b><p>もらった星は、玉づくりで詰める。違う火の星を3種類まで混ぜると、数字が増える</p></div></li></ol>
    <ul class="keys"><li><kbd>1</kbd><kbd>2</kbd><kbd>3</kbd> 玉を選ぶ</li><li><kbd>ホイール</kbd><kbd>←</kbd><kbd>→</kbd> 玉を回す</li><li><kbd>スペース</kbd> 点火。火が走る間は早送り</li><li><kbd>右クリック</kbd> 狙いを外す</li></ul>`,
  lanterns: () => `<ul class="list">${Object.entries(LANTERNS).map(([k, l]) => row(`l-${k}`, l.name, l.desc)).join('')}</ul><p class="digits">数字の色は、けたの数：${[4, 40, 400, 4000, 40000, 400000, 4000000].map((v) => `<b style="color:${digitColor(v)}">${big(v)}</b>`).join('')}</p>`,
  stars: () => `<h3>まるい星は、火をつける。1つの玉に2種類混ぜると数字が1.3倍、3種類で1.6倍</h3><ul class="list">${STAR_IDS.filter((k) => STARS[k].kind === 'light').map((k) => row(`s-${k}`, STARS[k].name, STARS[k].desc)).join('')}</ul><h3>六角の星は、空を作り替える。火はつけない</h3><ul class="list">${STAR_IDS.filter((k) => STARS[k].kind === 'prep').map((k) => row(`s-${k}`, STARS[k].name, STARS[k].desc)).join('')}</ul><h3>芯は、玉の真ん中に1つ</h3><ul class="list">${CORE_IDS.filter((k) => k !== 'none').map((k) => row(`c-${k}`, CORES[k].name, CORES[k].desc)).join('')}</ul>`,
  beasts: () => `<p class="digits">判は、一番大きい数字で決まる。起こすと <b>銅</b>眠りの10倍で <b>銀</b>100倍で <b>金</b></p><p class="digits">はじめて銀・金を取った晩は、祝儀をたくさんもらえる</p><ul class="list beasts">${IDS.map((k) => { const a = app.s.awake[k], c = CREATURES[k]; return row(`b-${k}`, c.name, c.quirk, a ? `${['', '銅', '銀', '金'][a.rank ?? 1]}の判・起こした ${a.times} 回・最大 ${big(a.big)}` : G.opened(app.s, k) ? 'まだ眠っている' : `あと${G.remaining(app.s, k)}匹で会える`); }).join('')}</ul>${records()}`,
};
function records() { const r = app.rec, s = app.s; return `<ul class="rec"><li><span>花火を上げた晩</span><b>${big(s.nights)}</b></li><li><span>ともした提灯</span><b>${big(r.counts.lit ?? 0)}</b></li><li><span>一番大きい数字</span><b style="color:${digitColor(s.big)}">${big(s.big)}</b></li><li><span>金の判</span><b>${Object.values(s.awake).filter((a) => a.rank === 3).length} / ${IDS.length}</b></li><li><span>遊んだ時間</span><b>${time(r.playSec)}</b></li></ul>`; }
export function openHelp(first = 'how') {
  if (first === 'end') { ending(); return; }
  openDialog({ title: '花火帳', kind: 'book', body: (el) => {
    const tabs = el.parentElement.querySelectorAll('[data-sheet]');
    const show = (k) => { el.innerHTML = BODY[k](); el.scrollTop = 0; el.dataset.sheet = k; tabs.forEach((b) => b.classList.toggle('on', b.dataset.sheet === k)); el.querySelectorAll('canvas[data-pic]').forEach(pic); };
    tabs.forEach((b) => b.addEventListener('click', () => { snd.paper(); show(b.dataset.sheet); })); show(first);
  } });
}
function ending() {
  openDialog({ title: '空じゅうが目をさました', kind: 'end', body: `<p class="lead">天の龍がのぼり、夏の空はにぎやかになった。</p>${records()}<p>千里眼をもらった。これからは、狙うときに届く数が分かる。<br>一番の数字が眠りの10倍で銀、100倍で金の判がつく。</p>`, buttons: [{ label: '夏の空へもどる', main: true }] });
}
export function openSettings(kind) {
  if (kind === 'leave') { openDialog({ title: 'この晩を終える？', kind: 'ask', body: '<p>残した玉は使わずに、祝儀を数えて帰る。</p>', buttons: [{ label: '続ける' }, { label: '終える', main: true, close: false, onClick: leaveNight }] }); return; }
  openDialog({ title: '設定', kind: 'settings', body: (el) => {
    const st = app.settings;
    el.innerHTML = `<label><span>音の大きさ</span><input type="range" min="0" max="1" step="0.05" value="${st.volume}" data-k="volume"></label><label><span>音を消す</span><input type="checkbox" ${st.mute ? 'checked' : ''} data-k="mute"></label>
      <div><span>火の走る速さ</span><span class="seg">${[[1, 'ふつう'], [1.6, '速い'], [2.5, 'とても速い']].map(([v, n]) => `<button class="kifuda ${st.speed === v ? 'on' : ''}" data-speed="${v}">${n}</button>`).join('')}</span></div>
      <label><span>指した提灯の説明を出す</span><input type="checkbox" ${st.notes ? 'checked' : ''} data-k="notes"></label>
      <div><span>続きの文字列</span><span class="seg"><button class="kifuda" data-do="out">書き出す</button><button class="kifuda" data-do="in">読み込む</button></span></div><textarea rows="2" placeholder="ここに書き出す・ここから読み込む"></textarea>
      <div><span>操作の記録</span><button class="kifuda" data-do="log">書き出す</button></div><div><span>はじめから</span><button class="kifuda" data-do="reset">消して始める</button></div><p class="ver">版 ${VERSION}</p>`;
    const io = el.querySelector('textarea'), set = () => { saveSettings(st); setAudio(st); };
    el.querySelector('[data-k=volume]').addEventListener('input', (e) => { st.volume = +e.target.value; set(); snd.put(); }); for (const k of ['mute', 'notes']) el.querySelector(`[data-k=${k}]`).addEventListener('change', (e) => { st[k] = e.target.checked; set(); });
    let armed = -1e9;
    el.addEventListener('click', (e) => {
      const sp = e.target.closest('[data-speed]'); if (sp) { st.speed = +sp.dataset.speed; set(); el.querySelectorAll('[data-speed]').forEach((b) => b.classList.toggle('on', b === sp)); return; }
      const b = e.target.closest('[data-do]'); if (!b) return; const k = b.dataset.do;
      if (k === 'out') { io.value = exportText(app.s); io.select(); } else if (k === 'in') { try { const next = importText(io.value); if (app.s.nights && b.dataset.sure !== io.value) { b.dataset.sure = io.value; b.textContent = 'もう一度押すと替わる'; return; } app.s = next; persist(); closeDialog('import'); go(app.s.night ? 'night' : 'map'); } catch { io.value = ''; io.placeholder = 'この文字列は読み込めない'; } } else if (k === 'log') exportPlaylog(); else if (k === 'reset') { if (performance.now() - armed > 3000) { armed = performance.now(); b.textContent = 'もう一度押すと消える'; return; } wipe(); app.s = G.newGame(); app.rec = { counts: {}, max: {}, playSec: 0, laps: [] }; saveRecords(app.rec); persist(); closeDialog('reset'); app.place = 2; go('title'); renderHang(); }
    });
  } });
}
export { giftDesc, LINE };
