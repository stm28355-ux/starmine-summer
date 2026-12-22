// 画面の入口。絵巻（map）・晩（night）・玉づくり（bench）は同じ1枚の世界を見ていて、見る場所と出す物だけが変わる。
import * as G from '../core/game.js';
import { CREATURES, IDS, PLACES } from '../core/creatures.js';
import { STARS, CORES, SIZES } from '../core/stars.js';
import { starPaths, litBy, routes, strings, feeders, goalAt, fire, LANTERNS, H, W } from '../core/sky.js';
import { makeSky, genSky, rng } from '../core/gen.js';
import { masterPlan, routeAim } from '../core/bot.js';
import { TEST, SCENE, SCENES, scene, now, loop } from './test.js';
import { load, save, loadSettings, loadRecords, saveRecords, addCount, setMax } from './store.js';
import { V, PLACE_W, resize, sx, sy, wx, wy, camOf, camClamp, useWorld, useScreen } from './view.js';
import { drawBg, clearBg } from './bg.js';
import { drawCreature, compact, iconScale } from './beasts.js';
import { drawLantern, drawShell, drawStar, drawCore, drawBarge, drawCrowd, clearSprites, big, lanternR, digitColor, SERIF, LINE } from './art.js';
import { stepFx, drawFx, drawGlow, drawLabels, makeShow, clearFx, glow, ambient, setOrigin, label } from './fx.js';
import { setAudio, wake, snd } from './sound.js';
import { closeDialog, dialogOpen } from './dialog.js';
import { startPlaylog, note } from './playlog.js';
import { openBench, closeBench, benchKey, benchShell, PRACTICE } from './bench.js';
import { openHelp, openSettings } from './sheets.js';

const $ = (id) => document.getElementById(id);
const cW = $('world'), cF = $('fx'), cO = $('over');
const w = cW.getContext('2d'), f = cF.getContext('2d'), o = cO.getContext('2d');

export const app = { s: load() ?? G.newGame(), rec: loadRecords(), settings: loadSettings(), screen: 'title', place: 2 };
const ui = { pick: null, tube: 0, aim: null, pinned: false, rot: 0, show: null, live: null, enter: 0, t: 0, cam: 0, camTo: 0, hover: null, master: null, over: false, drag: null, amb: 1, fast: false, res: null, back: null, token: 0, hint: null };
setAudio(app.settings);

export function persist() { save(app.s); saveRecords(app.rec); }

// ---- 絵巻のどこに誰が眠っているか ----
const SPOTS = {};
for (let p = 0; p < 5; p++) { const ids = IDS.filter((id) => CREATURES[id].place === p); ids.forEach((id, i) => { const n = ids.length; SPOTS[id] = { x: p * PLACE_W + (PLACE_W / n) * (i + 0.5), y: [250, 150, 285, 165, 270][(i + p) % 5] }; }); }
SPOTS.ryu.y = 120; SPOTS.kujira.y = 300;

// ---- 画面の切り替え ----
export function go(screen, opt = {}) {
  app.screen = screen;
  document.body.dataset.screen = { title: '題名', map: '絵巻', night: '晩', bench: '玉づくり' }[screen];
  document.body.dataset.at = screen;
  clearFx(); document.body.classList.remove('showing'); ui.token++; ui.hint = null;
  ui.show = null; ui.trail = null; ui.hover = null; ui.over = false; ui.master = null; ui.res = null;
  $('title').hidden = screen !== 'title'; $('river').hidden = screen !== 'map'; $('barge').hidden = screen !== 'night'; $('result').hidden = true; $('note').hidden = true;
  if (screen !== 'bench') closeBench();
  if (screen !== 'map') { ui.pick = null; }
  $('invite').hidden = true;
  if (screen === 'title') { app.place = 2; ui.camTo = camOf(2); ui.live = null; ui.demo = 0.4; renderTitle(); } else ui.demo = null;
  if (screen === 'map') { ui.camTo = opt.cam ?? camClamp(camOf(app.place)); if (opt.pick) pick(opt.pick); renderRiver(); }
  if (screen === 'night') { const n = app.s.night; app.place = CREATURES[n.id].place; ui.camTo = camOf(app.place); ui.live = liveOf(n.sky); ui.enter = opt.now ? 9 : 0; ui.aim = null; ui.pinned = false; ui.rot = 0; ui.tube = [0, 1, 2].find((t) => G.canFire(app.s, t)) ?? 0; if (app.s.nights === 1 && !n.shots.length) ui.hint = routeAim(n.sky, app.s.shells[0], rng(4), 60, 0).aim; renderBarge(); if (G.nightOver(app.s)) finishNight(); }
  if (screen === 'bench') { ui.camTo = camOf(app.place); ui.live = liveOf(PRACTICE()); ui.enter = 9; openBench(); }
  if (opt.now) ui.cam = ui.camTo;
  setOrigin(screen === 'map' ? 0 : app.place * PLACE_W);
  renderHang(); renderTags(); renderTask();
}
const liveOf = (sky) => ({ lanterns: sky.lanterns.map((l) => ({ ...l })), goals: sky.goals.map((g) => ({ ...g })), clouds: sky.clouds, wind: sky.wind, ropes: (sky.ropes ?? []).slice(), dirty: true, links: [], feed: [], at: goalAt });

// ---- 文字と札（DOM） ----
const STAMP = ['', '銅', '銀', '金'];
const stamp = (rank) => `<i class="stamp s${4 - rank}">${STAMP[rank]}</i>`;
export function renderTask() { const t = app.screen === 'title' ? '' : app.screen === 'bench' ? '星を区画に詰めて、試し打ち' : app.screen === 'night' && !ui.over ? (ui.show ? '火が走っている' : ui.pinned ? '点火を押そう' : G.aimTask(app.s.night.id)) : G.nextTask(app.s); if ($('task').textContent !== t) $('task').textContent = t; $('task').hidden = !t || (app.screen === 'night' && ui.over); }
export function renderHang() {
  $('hang').innerHTML = `${app.screen === 'title' ? '' : `<div class="fuda coin" title="祝儀"><i></i><b>${big(app.s.coins)}</b></div>`}
    <button class="fuda" data-act="help">花火帳</button><button class="fuda" data-act="settings">設定</button>${app.screen === 'night' ? '<button class="fuda" data-act="leave">帰る</button>' : ''}`;
}
function renderTitle() {
  const has = app.s.nights > 0;
  $('title').innerHTML = `<h1><span>スターマイン</span><span>サマー</span></h1><p class="latin">Starmine Summer</p>
    <div class="start"><button class="han big" data-act="start">${has ? 'つづける' : 'はじめる'}</button></div>`;
}
function renderTags() {
  $('tags').hidden = app.screen !== 'map';
  if (app.screen !== 'map') { $('tags').innerHTML = ''; return; }
  $('tags').innerHTML = IDS.map((id) => {
    const open = G.opened(app.s, id), a = app.s.awake[id];
    return `<button class="kifuda ${open ? '' : 'closed'} ${a ? 'done' : ''}" data-act="pick:${id}" data-id="${id}"><b>${CREATURES[id].name}</b>${a ? stamp(a.rank ?? 1) : open ? '' : `<small>あと${G.remaining(app.s, id)}匹で会える</small>`}</button>`;
  }).join('');
  placeTags();
}
function placeTags() { for (const el of $('tags').children) { const p = SPOTS[el.dataset.id]; el.style.transform = `translate(${Math.round(sx(p.x))}px,${Math.round(sy(p.y + 66))}px) translate(-50%,0)`; } }
function renderRiver() {
  $('river').innerHTML = `<button class="kaji" data-act="pan:-1" aria-label="上流へ">◀</button>${PLACES.map((n, i) => { const ids = IDS.filter((id) => CREATURES[id].place === i); return `<button data-act="place:${i}" data-p="${i}"><b>${n}</b><span>${ids.map((id) => `<i class="${app.s.awake[id] ? 'on' : G.opened(app.s, id) ? 'open' : ''}"></i>`).join('')}</span></button>`; }).join('')}<button class="kaji" data-act="pan:1" aria-label="沖へ">▶</button><button class="han" data-act="bench">玉づくり</button>`;
}
const giftText = (g) => (g.star ? `${STARS[g.star].name} ＋${g.n}` : g.core ? CORES[g.core].name : g.sight ? (CREATURES.kuma.gift === g ? '遠見の筒' : '千里眼') : '');
export const giftDesc = (g) => (g.star ? STARS[g.star].desc : g.core ? CORES[g.core].desc : CREATURES.kuma.gift === g ? '狙うとき、生き物に何けたの数が届くか分かる' : '狙うとき、生き物に届く数が分かる');
function giftIcon(cv, g) { const c = cv.getContext('2d'); cv.width = cv.height = 72; c.translate(36, 36); if (g.star) drawStar(c, g.star, 0, 0, 27); else if (g.core) drawCore(c, g.core, 0, 0, 28); else { c.strokeStyle = LINE; c.lineWidth = 4; c.fillStyle = '#ffd24a'; c.beginPath(); c.ellipse(0, 0, 30, 18, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = LINE; c.beginPath(); c.arc(0, 0, 10, 0, 7); c.fill(); } }
export function pick(id) {
  ui.pick = id;
  const c = CREATURES[id], s = app.s, open = G.opened(s, id), a = s.awake[id];
  const need = open ? makeSky(id, s.tried[id] ?? 0) : null, rank = a?.rank ?? 0;
  const nt = need ? (c.fixed ? '3本の尾に、それぞれのけた' : `${big(need.need)}${c.body.length > 1 ? ' ずつ' : ''}${c.head ? `<small>頭は ${big(G.nightNeed({ sky: need }))}</small>` : ''}`) : '？';
  $('invite').innerHTML = `<button class="x" data-act="unpick" aria-label="閉じる">×</button><h2>${c.name}</h2>
    <div class="inv"><p class="quirk">${c.quirk}</p>
    <dl><dt>今夜の眠り</dt><dd class="need">${nt}</dd><dt>${a ? '教わった物' : '起こすと'}</dt><dd class="gift"><canvas></canvas><span><b>${giftText(c.gift)}</b><small>${giftDesc(c.gift)}</small></span></dd>
    ${a ? `<dt>一番の晩</dt><dd>最大 ${big(a.big)}<br>${a.shots}発で起こした</dd><dt>判</dt><dd class="han3">${stamp(rank)}<span>${rank < 3 && need ? `一番の数字を ${big(G.nightNeed({ sky: need }) * 10 ** rank)} にすると、${STAMP[rank + 1]}` : '金の判をもらった'}</span></dd>` : ''}</dl></div>
    ${open ? (G.hasShell(s) ? `<button class="han big" data-act="night:${id}">この空へ</button>` : '<button class="han big" data-act="bench">玉に星を詰める</button>') : `<p class="wait">あと${G.remaining(s, id)}匹起こすと会える</p>`}`;
  giftIcon($('invite').querySelector('canvas'), c.gift);
  $('invite').hidden = false; $('invite').classList.remove('in'); void $('invite').offsetWidth; $('invite').classList.add('in');
  const x = SPOTS[id].x; if (sx(x) < 120 || sx(x) > V.w - 420) ui.camTo = camClamp(x - (V.vw - 340 / V.s) / 2);
}
function unpick() { ui.pick = null; $('invite').hidden = true; }
function renderBarge() {
  const s = app.s, n = s.night;
  $('barge').innerHTML = `<div class="deck">${s.shells.map((sh, i) => `<button class="tama ${i === ui.tube ? 'on' : ''}" data-act="tube:${i}" ${G.canFire(s, i) ? '' : 'disabled'} aria-label="玉${i + 1}"><canvas></canvas><kbd>${i + 1}</kbd></button>`).join('')}
    <div class="turns"><button class="kifuda" data-act="rot:-1" aria-label="左へ回す">↺</button><button class="kifuda" data-act="rot:1" aria-label="右へ回す">↻</button></div>
    <button class="han big" data-act="fire" disabled>点火</button></div>${G.rounds(n.id) > 1 ? `<span class="round">${n.round + 1}巡目</span>` : ''}`;
  paintBarge();
}
function paintBarge() {
  const cvs = $('barge').querySelectorAll('canvas');
  cvs.forEach((cv, i) => { const z = Math.round(cv.getBoundingClientRect().width * V.dpr) || 80; if (cv.width !== z) { cv.width = z; cv.height = z; } const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, z, z); c.translate(z / 2, z / 2); drawShell(c, app.s.shells[i], z * 0.45, { rot: i === ui.tube ? ui.rot : 0, spent: app.s.night?.used[i] }); });
  const fb = $('barge').querySelector('[data-act=fire]'); if (fb) fb.disabled = !ui.pinned || !!ui.show || !G.canFire(app.s, ui.tube);
}

// ---- 晩 ----
function startNight(id) { const t = G.startNight(app.s, id); if (t === app.s) return; app.s = t; addCount(app.rec, 'nights'); note('盤', `晩:${id}:${app.s.night.n}`); snd.paper(); persist(); go('night'); }
const shellNow = () => (app.screen === 'bench' ? benchShell() : app.s.shells[ui.tube]);
const skyNow = () => (app.screen === 'bench' ? ui.practice : app.s.night?.sky);
function selectTube(i) { if (!G.canFire(app.s, i) || ui.show) return; ui.tube = i; $('barge').querySelectorAll('.tama').forEach((b, k) => b.classList.toggle('on', k === i)); ui.pre = null; snd.tap(); paintBarge(); }
function rotate(d) { if (ui.show) return; ui.rot += d; if (ui.aim) ui.aim = { ...ui.aim, rot: ui.rot }; ui.pre = null; paintBarge(); }
function launch() {
  if (app.screen !== 'night' || !ui.pinned || ui.show || !G.canFire(app.s, ui.tube)) return;
  const tube = ui.tube, sh = app.s.shells[tube], aim = { x: ui.aim.x, y: ui.aim.y, rot: ui.rot };
  const { s, r } = G.shoot(app.s, tube, aim, { log: true });
  note('盤', `打つ:${tube + 1}:${Math.round(aim.x)},${Math.round(aim.y)}:ともした${r.lit}:最大${Math.round(r.best)}`);
  app.s = s; addCount(app.rec, 'shots'); addCount(app.rec, 'lit', r.lit); setMax(app.rec, 'big', r.best); setMax(app.rec, 'lit', r.lit); persist();
  ui.res = r; ui.pinned = false; ui.hint = null; $('note').hidden = true;
  for (const l of ui.live.lanterns) l.val = null;
  ui.trail = trailOf(r.log); ui.show = makeShow({ log: r.log, end: r.end, world: ui.live, shell: sh, aim, from: { x: PLACE_W / 2, y: 545 }, onDone: afterShot });
  document.body.classList.add('showing'); paintBarge(); renderTask(); $('barge').querySelectorAll('.tama').forEach((b, i) => { b.disabled = true; b.classList.toggle('on', i === tube); });
}
function afterShot() {
  document.body.classList.remove('showing');
  const vals = ui.live.lanterns.map((l) => l.val);
  ui.live = liveOf(app.s.night.sky); ui.live.lanterns.forEach((l, i) => { l.val = l.st === 2 ? vals[i] ?? l.val : null; });
  ui.show = null; ui.aim = null; ui.pre = null; ui.fast = false;
  if (ui.res?.lit) label(W / 2, 484, `${ui.res.lit}個 咲いた　最大 ${big(ui.res.best)}`, digitColor(ui.res.best), 30, 2.6);
  if (G.nightOver(app.s)) { finishNight(); return; }
  ui.tube = [0, 1, 2].find((t) => G.canFire(app.s, t)); renderBarge(); renderTask();
}
function finishNight() {
  ui.over = true;
  const t = G.tally(app.s), n = app.s.night, c = CREATURES[n.id];
  if (!t.won) snd.dawn();
  if (t.first) { app.rec.laps.push(Math.round(app.rec.playSec)); addCount(app.rec, 'awake'); }
  const rows = [['ともした提灯', t.lit], ['鈴提灯', t.bell], ['起こしたお礼', t.wake], ['はじめての銀の判', t.silver], ['はじめての金の判', t.gold], ['見物のお礼', t.see], [`一番の数字 ${t.digits}けた`, t.big]].filter(([, v]) => v);
  const ratio = n.best / G.nightNeed(n), light = app.s.shells.some((sh) => sh.slots.some((x) => x && STARS[x].kind === 'light'));
  const times = `眠りの${ratio < 10 ? (Math.floor(ratio * 10) / 10).toFixed(1) : big(Math.floor(ratio))}倍`, next = t.rank === 3 ? '金の判' : t.rank === 2 ? '100倍で金の判' : '10倍で銀の判';
  $('result').innerHTML = `<h2>${t.won ? `${c.name}が目をさました${stamp(t.rank)}` : '夜が明けた'}</h2>${t.first ? `<p class="times">一番の数字 <b>${big(n.best)}</b>${times}。${next}</p>` : ''}
    <div class="cols"><ul>${rows.map(([k, v]) => `<li><span>${k}</span><b>＋${v}</b></li>`).join('')}<li class="sum"><span>祝儀${app.s.nights < 4 ? '<small>玉づくりで使う</small>' : ''}</span><b>＋${G.tallySum(t)}</b></li></ul>
    ${t.first ? `<div class="gift got"><canvas></canvas><span><small>教えてもらった</small><b>${giftText(c.gift)}</b><small>${giftDesc(c.gift)}</small></span></div>` : `<div class="gift"><span><small>一番大きい数字</small><b class="huge" style="color:${digitColor(n.best)}">${big(n.best)}</b><small>${t.won ? `${times}。${next}` : '次の晩は、空の並びが変わる'}</small></span></div>`}</div>
    <div class="btns">${light ? '<button class="kifuda" data-act="master">師匠の一発を見る</button>' : ''}<button class="kifuda" data-act="again">もう一晩</button><button class="han" data-act="home">絵巻へ</button></div>`;
  if (t.first) giftIcon($('result').querySelector('canvas'), c.gift);
  $('result').hidden = false; $('barge').hidden = true; $('task').hidden = true;
  if (t.won) setTimeout(() => { if (ui.over) { snd.stamp(t.rank); if (t.rank === 3) for (let i = 0; i < 7; i++) setTimeout(() => { if (ui.over) ambient(V.cam + V.vw * (0.12 + Math.random() * 0.76), 50 + Math.random() * 190); }, i * 170); } }, 420);
}
function closeNight(next) {
  const id = app.s.night.id, first = G.tally(app.s).first;
  app.s = G.endNight(app.s); persist(); snd.tap();
  if (next === 'again') { startNight(id); return; }
  go('map', first && id === 'ryu' ? {} : {});
  if (first && id === 'ryu') openHelp('end');
}
// 師匠の一発：この空に、今の玉で一番届く打ち方を、その場で探して見せる。仕込みの玉があれば、仕込み → 本番の2発
function master() {
  if (ui.show) return;
  const n = app.s.night, sky = makeSky(n.id, n.n), tok = ++ui.token, it = masterPlan(sky, app.s.shells, rng(n.n + 3)), b = $('result').querySelector('[data-act=master]');
  if (b) { b.disabled = true; b.textContent = '空を読んでいる…'; }
  const work = () => { // 小分けに探す（探している間も画面は動く。ほかの画面へ行ったらやめる）
    if (tok !== ui.token) return;
    const t0 = performance.now(); let q; do q = it.next(); while (!q.done && performance.now() - t0 < 12);
    if (!q.done) { setTimeout(work, 0); return; }
    note('盤', '師匠の一発'); $('result').hidden = true; document.body.classList.add('showing');
    playShots(sky, q.value.shots, { x: PLACE_W / 2, y: 545 }, (best) => { document.body.classList.remove('showing'); label(W / 2, 250, `最大 ${big(best)}`, digitColor(best), 30, 2.6); $('result').hidden = false; const m = $('result').querySelector('[data-act=master]'); if (m) { m.disabled = false; m.textContent = 'もう一度見る'; } });
  };
  setTimeout(work, 30);
}
// 決まった打ち方を続けて見せる（師匠の一発・試し打ち）。空は前の1発の後から続く。終わったら一番大きい数字を渡す
function playShots(from, shots, origin, done, i = 0, best = 0) {
  const { sh, aim } = shots[i], r = fire(from, sh, aim, { log: true }), vals = i ? ui.live.lanterns.map((l) => l.val) : [], top = Math.max(best, r.best);
  ui.live = liveOf(from); ui.live.lanterns.forEach((l, k) => { l.val = l.st === 2 ? vals[k] ?? null : null; }); if (!i) clearFx();
  ui.trail = trailOf(r.log); ui.show = makeShow({ log: r.log, end: r.end, world: ui.live, shell: sh, aim, from: origin, onDone: () => { if (shots[i + 1]) { playShots(r.sky, shots, origin, done, i + 1, top); return; } ui.show = null; ui.fast = false; done(top); } });
}
// 試し打ち（玉づくりから呼ぶ）。shells を順に、同じ空の真ん中へ打つ
export function practice(shells, done) {
  const list = shells.filter((sh) => sh.slots.some(Boolean)); if (ui.show) return; if (!list.length) { snd.no(); return; }
  const tok = ++ui.token; playShots(PRACTICE(), list.map((sh) => ({ sh, aim: { x: 550, y: benchY(), rot: 0 } })), { x: 550, y: 330 }, (best) => { done(best); setTimeout(() => { if (tok === ui.token && app.screen === 'bench' && !ui.show) { ui.live = liveOf(PRACTICE()); ui.trail = null; } }, 1100); });
}
export const benchY = () => wy(V.h * (V.w < 700 ? 0.13 : 0.172)); // 台の上に残った空の真ん中

// 題名の空：左の空に提灯をともし、ひとりでに花火を上げ続ける
let demoN = 0;
function demo(still) {
  const sky = genSky('suzume', 11 + demoN++ % 5, 0); sky.goals = []; sky.lanterns = sky.lanterns.filter((l) => l.x < 800);
  ui.trail = null; ui.live = liveOf(sky); ui.enter = still ? 9 : 0; ui.demo = null; const aim = { x: 280 + (demoN * 170) % 330, y: 170 + (demoN * 60) % 120, rot: demoN * 0.3 }, shell = { size: 2, core: 'oi', slots: ['kiku', 'kiku', 'kamuro', 'kiku', 'botan', 'kiku', 'kiku', 'kamuro', 'kiku', 'botan'] };
  const up = () => { if (app.screen !== 'title' || ui.show) return; const r = fire(sky, shell, aim, { log: true }); ui.trail = trailOf(r.log); ui.show = makeShow({ log: r.log, end: r.end, world: ui.live, shell, aim, from: { x: 170, y: 530 }, onDone: () => { ui.show = null; ui.demo = 2.4; } }); };
  if (still) { up(); skip(0.72); } else setTimeout(up, 2300);
}

const skip = (part) => { const end = ui.show.end * part; for (let q = 0; q < end; q += 0.03) { ui.show?.step(0.03); stepFx(0.03); } }; // 写真のために途中まで進める

// ---- 狙い ----
function setAim(px, py, pin) {
  const x = Math.max(12, Math.min(W - 12, wx(px) - app.place * PLACE_W)), y = Math.max(14, Math.min(H, wy(py)));
  ui.aim = { x, y, rot: ui.rot }; ui.pre = null;
  if (pin) { ui.trail = null; if (!ui.pinned) snd.tap(); ui.pinned = true; paintBarge(); renderTask(); }
}
const canAim = () => app.screen === 'night' && !ui.show && !ui.over && ui.enter > 1;
function preview() {
  if (ui.pre) return ui.pre;
  const sky = app.s.night.sky, sh = app.s.shells[ui.tube], aim = { ...ui.aim, rot: ui.rot };
  const paths = starPaths(sky, sh, aim), special = sh.core === 'kaze' || sh.core === 'nobi';
  const links = special ? strings(sky, sh, aim) : ui.live.links, feed = special ? feeders(sky, sh, aim) : ui.live.feed;
  const hits = litBy(sky, paths), marks = new Map(), light = sh.slots.some((x) => x && STARS[x].kind === 'light');
  for (const p of paths) if (STARS[p.id].kind === 'prep') for (const h of p.hits) marks.set(h.j, STARS[p.id].color);
  const pre = { paths, hits, marks, links: special ? links : null, routes: light ? routes(sky, hits.keys(), links, feed) : null, says: null };
  if (light) {
    const r = fire(sky, sh, aim), sees = app.s.sight >= 1, direct = new Set(paths.filter((p) => p.goal).map((p) => p.goal.g));
    // 木札の下に出す言葉：[文, 強さ]。くまの贈り物でけた数、龍の贈り物で数そのもの
    pre.says = sky.goals.map((g, i) => {
      if (g.awake) return null;
      if ((g.after != null && !sky.goals[g.after].awake) || (g.afterAll && sky.goals.some((q) => q !== g && !q.awake))) { pre.routes[i] = null; if (!r.given[i]) return ['順番はまだ', 0]; }
      if (app.s.sight >= 2) return r.sky.goals[i].awake ? ['起きる！', 2] : r.given[i] > 0 ? [`→ ＋${big(r.given[i])}`, 1] : ['→ 届かない', 0];
      const q = pre.routes[i], d = sees && r.given[i] ? `・${G.digits(r.given[i])}けた` : '';
      if (q && !r.came[i]) { pre.routes[i] = null; return ['途中で途切れる', 0]; } // 寄せ星で提灯が動く時など
      return q ? [`火の道 ${q.n}${d}`, 1] : direct.has(i) ? [`じかに届く${d}`, 1] : r.came[i] ? [`${sh.core === 'oi' ? '追い芯で' : '火が'}届く${d}`, 1] : ['火の道がない', 0];
    });
  }
  return (ui.pre = pre);
}

// 火が走った道：打った後も、数字の色の光る糸として空に残す（どこを通って増えたかが分かる）
const trailOf = (log) => log.filter((e) => ['spark', 'hop', 'jump'].includes(e.e)).map((e) => ({ a: e.from, b: e.to, g: e.goal != null ? goalAt(ui.live.goals[e.goal], e.t) : null, t: e.t1, v: e.v || 1 })); // 生き物は動くので、打った時の場所を覚える
function drawTrail(L) {
  if (!ui.trail) return; const now = ui.show ? ui.show.t : 1e9; w.save(); w.lineCap = 'round'; w.globalCompositeOperation = 'lighter';
  for (const e of ui.trail) { if (e.t > now) continue; const a = L.lanterns[e.a], b = e.g ?? L.lanterns[e.b]; if (!a || !b) continue; const lg = Math.log10(1 + e.v), age = ui.show ? Math.max(0, 1 - (now - e.t) / 1.2) : 0; w.globalAlpha = 0.44 + age * 0.5; w.strokeStyle = digitColor(e.v); w.lineWidth = 1.2 + lg * 0.75 + age * 1.6; w.beginPath(); w.moveTo(a.x, a.y); w.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 + (e.g != null ? 0 : 7), b.x, b.y); w.stroke(); }
  w.restore();
}

// ---- 描く ----
let fxOn = false;
function draw(dt) {
  useScreen(w); drawBg(w);
  useWorld(w); useWorld(o); o.save(); o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, cO.width, cO.height); o.restore();
  const t = ui.t, scr = app.screen;
  drawGlow(w);
  // 水に映る花火
  if (glow > 0.02) { w.save(); useScreen(w); w.globalCompositeOperation = 'lighter'; const hor = sy(500), n = 14, hh = (V.h - hor) / n; for (let i = 0; i < n; i++) { const q = i / n, src = hor - (i + 1) * hh * 2.6; w.globalAlpha = 0.5 * (1 - q * 0.55); if (src < 0) break; w.drawImage(cF, 0, src * V.dpr, cF.width, hh * 2.6 * V.dpr, Math.sin(t * 3 + i * 1.3) * (2 + i * 0.7), hor + i * hh, V.w, hh + 1); } w.restore(); }
  for (let p = 0; p < 5; p++) { const x0 = p * PLACE_W; if (x0 > V.cam + V.vw || x0 + PLACE_W < V.cam) continue; if (p < 4) drawCrowd(w, x0, t, scr === 'night' ? glow : glow * 0.7); }
  if (scr === 'map' || scr === 'title') drawMap(t);
  if (scr === 'title' || scr === 'map') drawBarge(w, V.cam + V.vw * (scr === 'map' ? 0.5 : 0.2), 540, t, [false, false, false], -1);
  if (scr !== 'map' && ui.live) drawNight(t);
  drawFx(f, dt);
  if (scr !== 'map') { o.save(); o.translate(app.place * PLACE_W, 0); drawLabels(o); o.restore(); }
}
// まだ会えない生き物は、夜の色の影にしておく（絵は1回だけ描く）
const ghosts = {};
function ghost(id) {
  if (ghosts[id]) return ghosts[id];
  const cv = document.createElement('canvas'); cv.width = cv.height = 520; const c = cv.getContext('2d'); c.scale(2, 2); c.translate(130, 130); drawCreature(c, id, compact(id, false), 0, { cloud: false });
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(58,78,160,.66)'; c.fillRect(0, 0, 520, 520); return (ghosts[id] = cv);
}
function drawMap(t) {
  for (const id of IDS) {
    const p = SPOTS[id], a = !!app.s.awake[id], open = G.opened(app.s, id);
    let x = p.x, y = p.y; if (a) { x += Math.sin(t * 0.32 + p.x) * 20; y += Math.sin(t * 0.55 + p.x * 2) * 10; }
    if (app.screen === 'title' && !a) continue;
    if (sx(x) < -200 || sx(x) > V.w + 200) continue;
    w.save(); w.translate(x, y); const k = iconScale(id) * (ui.pick === id ? 1.18 : 1); w.scale(k * (a && Math.cos(t * 0.32 + p.x) > 0 ? -1 : 1), k);
    if (!open) { w.drawImage(ghost(id), -130, -130, 260, 260); w.restore(); continue; } if (ui.pick === id) { const g = w.createRadialGradient(0, 0, 10, 0, 0, 120); g.addColorStop(0, 'rgba(255,226,150,.5)'); g.addColorStop(1, 'rgba(255,226,150,0)'); w.fillStyle = g; w.fillRect(-120, -120, 240, 240); }
    drawCreature(w, id, compact(id, a), t, {}); w.restore(); if (app.s.awake[id]?.rank === 3) gilt(x, y, t, p.x);
  }
}
// 金の判の生き物のまわりを、金の粉が回る
function gilt(x, y, t, k) {
  w.save(); w.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 12; i++) { const a = t * 0.5 + i * 0.524 + k, r = 62 + Math.sin(t * 1.3 + i * 2.1) * 14, z = 1.6 + Math.abs(Math.sin(t * 3.1 + i * 1.7)) * 3.2, px = x + Math.cos(a) * r * 1.25, py = y + Math.sin(a) * r * 0.8; w.fillStyle = i % 3 ? 'rgba(255,205,80,.9)' : 'rgba(255,248,210,.95)'; w.beginPath(); w.moveTo(px, py - z); w.lineTo(px + z * 0.32, py - z * 0.32); w.lineTo(px + z, py); w.lineTo(px + z * 0.32, py + z * 0.32); w.lineTo(px, py + z); w.lineTo(px - z * 0.32, py + z * 0.32); w.lineTo(px - z, py); w.lineTo(px - z * 0.32, py - z * 0.32); w.fill(); }
  w.restore();
}
function drawNight(t) {
  const L = ui.live; if (!L) return; const bench0 = app.screen !== 'bench';
  if (L.dirty) { const sk = { lanterns: L.lanterns, goals: L.goals, clouds: L.clouds, wind: L.wind, ropes: L.ropes }; L.links = strings(sk); L.feed = feeders(sk); L.dirty = false; }
  const ox = app.place * PLACE_W, aiming = ui.aim && canAim(), pre = aiming ? preview() : null;
  ui.dark = Math.max(0, Math.min(1, (ui.dark ?? 0) + (ui.show ? 0.05 : -0.05))); if (ui.dark && bench0) { w.save(); useScreen(w); w.fillStyle = `rgba(8,8,40,${0.36 * ui.dark})`; w.fillRect(0, 0, V.w, V.h); w.restore(); } // 火が走る間は、夜を深くする
  w.save(); w.translate(ox, 0); o.save(); o.translate(ox, 0);
  const st = ui.show ? Math.max(0, ui.show.t) : 0, bench = app.screen !== 'night';
  const goals = L.goals.map((g) => ({ ...goalAt(g, ui.show ? st : g.swim ? 0 : 0), awake: g.awake }));
  const drop = (i) => { const q = Math.min(1, Math.max(0, (ui.enter - (i % 17) * 0.022) * 1.6)); return (1 - q) ** 3 * 560; };
  // 雲
  for (const c of L.clouds ?? []) cloud(w, c, t);
  // 泳ぐ道
  for (const g of L.goals) if (g.swim) { w.strokeStyle = 'rgba(255,200,180,.62)'; w.setLineDash([5, 8]); w.lineWidth = 2; w.beginPath(); w.ellipse(g.x, g.y, g.swim.ax, g.swim.ay, 0, 0, 7); w.stroke(); w.setLineDash([]); if (!ui.show) { const d = Math.sign(g.swim.w), q = goalAt(g, 0.5 * 1); w.fillStyle = 'rgba(255,200,180,.7)'; const p0 = goalAt(g, 0.9); arrow(w, q.x, q.y, Math.atan2(p0.y - q.y, p0.x - q.x), 9); void d; } }
  for (const g of L.goals) if (g.hops && !g.awake) g.hops.forEach(([x, y], i) => { const k = (i - (g.hop ?? 0) + g.hops.length) % g.hops.length; if (!k) return; w.save(); w.globalAlpha = 0.55; w.strokeStyle = '#ffd0dc'; w.setLineDash([5, 6]); w.lineWidth = 1.8; w.beginPath(); w.ellipse(x, y, g.rx, g.ry, 0, 0, 7); w.stroke(); w.setLineDash([]); w.fillStyle = '#ffd0dc'; w.font = `800 20px ${SERIF}`; w.textAlign = 'center'; w.textBaseline = 'middle'; w.fillText(k === 1 ? '次' : 'その次', x, y); w.restore(); });
  const fade = Math.min(1, Math.max(0, ui.enter - 0.8) * 2.2);
  // 糸（火が走る道）
  if (fade > 0) {
    const li = pre?.links ?? L.links;
    li.forEach((q, i) => { const a = L.lanterns[q.a], b = L.lanterns[q.b]; if (!a || !b || a.st === 2 || b.st === 2) return; string(a, b, q.both, false, fade * (ui.show ? 0.45 : 0.8)); void i; });
    for (const q of L.feed) { const a = L.lanterns[q.j], g = goals[q.g]; if (!a || a.st === 2 || g.awake) continue; w.strokeStyle = `rgba(255,150,190,${0.55 * fade})`; w.lineWidth = 1.5; w.setLineDash([2, 5]); w.beginPath(); w.moveTo(a.x, a.y); w.lineTo(a.x + (g.x - a.x) * 0.72, a.y + (g.y - a.y) * 0.72); w.stroke(); w.setLineDash([]); }
    w.strokeStyle = '#8fb7ff'; w.lineWidth = 2.6; for (const [a, b] of L.ropes) { const p = L.lanterns[a], q = L.lanterns[b]; if (!p || !q || p.st === 2 || q.st === 2) continue; w.beginPath(); w.moveTo(p.x, p.y); w.quadraticCurveTo((p.x + q.x) / 2, (p.y + q.y) / 2 + 12, q.x, q.y); w.stroke(); }
  }
  if (pre?.routes) for (const [i, q] of pre.routes.entries()) if (q) drawRoute(q.path.map((j) => L.lanterns[j]), goals[i], t);
  drawTrail(L);
  if (L.wind) drawWind(L.wind, t);
  // 生き物
  if (!bench) { const id = app.s.night.id; w.save(); w.globalAlpha = Math.min(1, ui.enter * 1.2); L.goals.forEach((g, i) => { goals[i].face = 1; if (g.scare > 0) { goals[i].x += Math.sin(t * 60) * 5 * g.scare; g.scare -= 0.012; } }); drawCreature(w, id, goals, t); w.restore(); if (fade > 0) L.goals.forEach((g, i) => tag(o, g, goals[i], fade, pre?.says?.[i])); }
  // 提灯
  const top = !ui.show && ui.trail ? L.lanterns.filter((l) => l.st === 2 && l.val).sort((a, b) => b.val - a.val).slice(0, 5) : [];
  L.lanterns.forEach((l, i) => { if (l.tx != null) { l.x += (l.tx - l.x) * 0.14; l.y += (l.ty - l.y) * 0.14; if (Math.abs(l.tx - l.x) + Math.abs(l.ty - l.y) < 0.5) l.tx = null; L.dirty = L.dirty || l.tx == null; } l.hot = Math.max(0, (l.hot ?? 0) - 0.03); const d = drop(i); if (d) { w.save(); w.translate(0, d); } drawLantern(w, l, t, l.st === 2 ? 2 : l.st === 1 ? 1 : 0, l.hot); if (d) w.restore(); if (l.st === 2 && l.val && !ui.show && !top.includes(l)) { w.fillStyle = digitColor(l.val); w.globalAlpha = 0.8; w.font = `700 10.5px ${SERIF}`; w.textAlign = 'center'; w.textBaseline = 'middle'; w.fillText(big(l.val), l.x, l.y); w.globalAlpha = 1; } });
  if (top.length) { // 打った後：大きい方から5つは、はっきり残す
    o.textAlign = 'center'; o.textBaseline = 'middle'; o.lineJoin = 'round';
    top.forEach((l, i) => { o.font = `800 ${i ? 16 : 21}px ${SERIF}`; o.lineWidth = 4.5; o.strokeStyle = 'rgba(20,14,50,.92)'; o.strokeText(big(l.val), l.x, l.y); o.fillStyle = digitColor(l.val); o.fillText(big(l.val), l.x, l.y); });
  }
  if (pre) drawAim(pre);
  if (ui.hint && !ui.pinned && !ui.show && canAim()) drawHint(ui.hint, t);
  if (app.screen === 'bench' && !ui.show) { const sh = benchShell(); if (sh) { const sky = { lanterns: L.lanterns, goals: [], clouds: [] }, aim = { x: 550, y: benchY(), rot: 0 }; const ps = starPaths(sky, sh, aim); drawAim({ paths: ps, hits: litBy(sky, ps) }, aim); } }
  w.restore(); o.restore();
}
function string(a, b, both, hot, al) {
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 + 7;
  w.strokeStyle = hot ? `rgba(255,236,150,${al})` : `rgba(255,226,178,${0.42 * al})`; w.lineWidth = hot ? 2.4 : 1.15; w.beginPath(); w.moveTo(a.x, a.y); w.quadraticCurveTo(mx, my, b.x, b.y); w.stroke();
  if (!both) { w.fillStyle = `rgba(255,236,190,${0.85 * al})`; arrow(w, mx, my - 3, Math.atan2(b.y - a.y, b.x - a.x), 5.5); }
}
const arrow = (c, x, y, a, r) => { c.beginPath(); c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.lineTo(x + Math.cos(a + 2.5) * r, y + Math.sin(a + 2.5) * r); c.lineTo(x + Math.cos(a - 2.5) * r, y + Math.sin(a - 2.5) * r); c.fill(); };
function cloud(c, q, t) { c.save(); c.translate(q.x + Math.sin(t * 0.4 + q.y) * 2, q.y); for (const [dx, dy, k] of [[-0.5, 0.12, 0.62], [0.48, 0.14, 0.6], [0, -0.12, 0.82], [0, 0.22, 0.86]]) { c.fillStyle = dy > 0.1 ? '#2a2550' : '#3d3670'; c.beginPath(); c.ellipse(dx * q.rx, dy * q.ry, q.rx * k, q.ry * 0.85, 0, 0, 7); c.fill(); } c.strokeStyle = 'rgba(190,180,240,.4)'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(0, 0, q.rx, q.ry, 0, 0, 7); c.stroke(); c.restore(); }
function drawWind(v, t) { const a = Math.atan2(v[1], v[0]); w.save(); w.strokeStyle = 'rgba(220,240,255,.34)'; w.lineWidth = 2; w.lineCap = 'round'; for (let i = 0; i < 16; i++) { const q = ((t * 0.22 + i * 0.137) % 1), y = 30 + ((i * 83) % 420), x = v[0] > 0 ? -60 + q * 1240 : 1160 - q * 1240; w.globalAlpha = Math.sin(q * Math.PI); w.save(); w.translate(x, y + Math.tan(a) * (x - 550) * 0.3); w.rotate(a); w.beginPath(); w.moveTo(-34, 0); w.quadraticCurveTo(-8, -7, 16, 0); w.quadraticCurveTo(28, 4, 24, -6); w.stroke(); w.restore(); } w.restore(); }
// 生き物の横の木札：あといくつ・聞こえる数字の幅
function tag(c, g, p, al, pre) {
  if (g.awake) return;
  g.pop = Math.max(0, (g.pop ?? 0) - 0.05);
  const left = Math.max(0, g.need - g.got), cond = g.max && g.max < 1e6 ? `${String(g.max).length}けただけ` : g.min ? `${big(g.min)}より下は×` : g.flee ? `${big(g.flee)}より上は×` : '';
  const text = `あと ${big(Math.ceil(left))}`; const z = 17; c.save(); c.globalAlpha = al; c.font = `800 ${z}px ${SERIF}`; const tw = Math.max(c.measureText(text).width, cond ? 78 : 0) + 20, h = cond ? 47 : 32; let y = p.y + g.ry + 8; if (y + h > 498) y = p.y - g.ry - h - 8;
  c.translate(p.x, y); const k = 1 + g.pop * 0.1; c.scale(k, k); c.fillStyle = '#e9c68e'; c.strokeStyle = LINE; c.lineWidth = 2; c.beginPath(); c.moveTo(-tw / 2 + 6, 0); c.lineTo(tw / 2 - 6, 0); c.lineTo(tw / 2, 6); c.lineTo(tw / 2, h); c.lineTo(-tw / 2, h); c.lineTo(-tw / 2, 6); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = 'rgba(120,70,40,.25)'; c.fillRect(-tw / 2 + 7, h - 9, tw - 14, 5); c.fillStyle = '#e2513f'; c.fillRect(-tw / 2 + 7, h - 9, (tw - 14) * Math.min(1, g.got / g.need), 5);
  c.fillStyle = '#3a1f2c'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 0, 12.5); if (cond) { c.font = `800 12.5px ${SERIF}`; c.fillStyle = '#b3261e'; c.fillText(cond, 0, 29); }
  if (pre) { const [s, k] = pre; c.font = `800 17px ${SERIF}`; c.lineWidth = 4; c.strokeStyle = 'rgba(20,14,50,.9)'; c.strokeText(s, 0, h + 14); c.fillStyle = ['#aab4e0', '#ffe27a', '#ffffff'][k]; c.fillText(s, 0, h + 14); }
  c.restore();
}
// 生き物までの火の道：流れる金の糸
function drawRoute(ls, g, t) {
  w.save(); w.lineCap = 'round'; w.lineJoin = 'round';
  for (const [wd, c, dash] of [[5.5, 'rgba(255,170,60,.34)', []], [2.6, '#ffe27a', [9, 7]]]) {
    w.lineWidth = wd; w.strokeStyle = c; w.setLineDash(dash); w.lineDashOffset = -t * 46; w.beginPath(); w.moveTo(ls[0].x, ls[0].y);
    for (let i = 1; i < ls.length; i++) w.quadraticCurveTo((ls[i - 1].x + ls[i].x) / 2, (ls[i - 1].y + ls[i].y) / 2 + 7, ls[i].x, ls[i].y);
    const e = ls.at(-1); w.lineTo(e.x + (g.x - e.x) * 0.72, e.y + (g.y - e.y) * 0.72); w.stroke();
  }
  w.restore();
}
// はじめの晩だけ：ここを押してみよう
function drawHint(p, t) {
  const r = 20 + Math.sin(t * 4) * 4; o.strokeStyle = LINE; o.lineWidth = 6; o.beginPath(); o.arc(p.x, p.y, r, 0, 7); o.stroke(); o.strokeStyle = '#ff7a5c'; o.lineWidth = 3; o.stroke();
  o.font = `800 18px ${SERIF}`; const s = 'ここを押してみよう', tw = o.measureText(s).width + 24, y = p.y < 90 ? p.y + 36 : p.y - 68; o.fillStyle = '#fff3dc'; o.strokeStyle = LINE; o.lineWidth = 2; o.beginPath(); o.roundRect(p.x - tw / 2, y, tw, 32, 3); o.fill(); o.stroke(); o.fillStyle = '#a02a22'; o.textAlign = 'center'; o.textBaseline = 'middle'; o.fillText(s, p.x, y + 17);
}
function drawAim(pre, at = ui.aim) {
  const { x, y } = at; o.lineCap = 'round';
  for (const p of pre.paths) {
    const c = STARS[p.id].color; o.strokeStyle = c; o.globalAlpha = 0.9; o.lineWidth = 2; o.setLineDash(STARS[p.id].kind === 'prep' ? [2, 6] : [9, 5]); o.beginPath(); o.moveTo(x + p.dx * 9, y + p.dy * 9); o.lineTo(p.x1, p.y1); if (p.fall) o.lineTo(p.x1, p.y1 + p.fall); o.stroke(); o.setLineDash([]);
    const s = STARS[p.id], ey = p.y1 + (p.fall ?? 0), rad = s.reach ?? s.childRange; if (rad) { o.globalAlpha = 0.5; o.beginPath(); o.arc(p.x1, ey, rad, 0, 7); o.stroke(); } o.globalAlpha = 1; if (!p.hits.length || p.fall || s.kind === 'prep' || p.id === 'kamuro') { o.fillStyle = c; o.beginPath(); o.arc(p.x1, ey, 3, 0, 7); o.fill(); }
    if (p.goal) { o.strokeStyle = '#ff9ad2'; o.lineWidth = 3; o.beginPath(); o.arc(p.x1, p.y1, 9, 0, 7); o.stroke(); }
  }
  for (const [j, col] of pre.marks ?? []) { const l = ui.live.lanterns[j]; if (!l) continue; const r = lanternR(l.k) + 8; o.beginPath(); for (let i = 0; i < 6; i++) o.lineTo(l.x + Math.cos(i * 1.0472) * r, l.y + Math.sin(i * 1.0472) * r); o.closePath(); o.strokeStyle = LINE; o.lineWidth = 5; o.stroke(); o.strokeStyle = col; o.lineWidth = 2.4; o.stroke(); } // 作り替える星が効く提灯は六角
  for (const j of pre.hits.keys()) { const l = ui.live.lanterns[j]; if (!l) continue; const r = lanternR(l.k) + 6 + Math.sin(ui.t * 6) * 1.2; o.strokeStyle = LINE; o.lineWidth = 5; o.beginPath(); o.arc(l.x, l.y, r, 0, 7); o.stroke(); o.strokeStyle = '#fff3b0'; o.lineWidth = 2.6; o.stroke(); }
  o.fillStyle = ui.pinned ? '#e2513f' : '#fff3d0'; o.strokeStyle = LINE; o.lineWidth = 2; o.beginPath(); o.arc(x, y, ui.pinned ? 7.5 : 5, 0, 7); o.fill(); o.stroke();
  // 玉の「上」の印（向きが分かるように）
  const a = (app.screen === 'bench' ? 0 : ui.rot) - Math.PI / 2; o.fillStyle = '#fff3d0'; arrow(o, x + Math.cos(a) * 19, y + Math.sin(a) * 19, a, 5.5); o.stroke();
}

// ---- 指した物の説明（いつも同じ所） ----
function describe(px, py) {
  const n = $('note');
  if (!canAim() || !app.settings.notes) { n.hidden = true; return; }
  const x = wx(px) - app.place * PLACE_W, y = wy(py);
  const l = ui.live.lanterns.find((q) => Math.hypot(q.x - x, q.y - y) < lanternR(q.k) + 5);
  const g = ui.live.goals.findIndex((q) => { const p = goalAt(q, 0); return Math.hypot((p.x - x) / (q.rx + 8), (p.y - y) / (q.ry + 8)) < 1; });
  const h = l ? (l.st === 2 ? ['咲き終わった提灯', l.val ? `${big(l.val)} をまわりへ送った` : 'もう火は走らない'] : [LANTERNS[l.k].name, LANTERNS[l.k].desc]) : g >= 0 ? [CREATURES[app.s.night.id].name, CREATURES[app.s.night.id].quirk] : null;
  n.hidden = !h; if (h && n.dataset.k !== h.join()) { n.dataset.k = h.join(); n.innerHTML = `<b>${h[0]}</b><p>${h[1]}</p>`; }
}

// ---- 押す・動かす ----
const acts = {
  start() { snd.paper(); if (app.s.night) { go('night'); return; } go('map'); if (!app.s.nights) { pick('neko'); } }, help: () => openHelp(), settings: () => openSettings(),
  pick: (id) => { if (ui.pick === id) unpick(); else { pick(id); snd.paper(); } }, unpick,
  place: (i) => { unpick(); ui.camTo = camClamp(camOf(+i)); app.place = +i; snd.tap(); }, pan: (d) => { ui.camTo = camClamp(ui.camTo + d * V.vw * 0.7); snd.tap(); },
  night: (id) => startNight(id), bench: () => { snd.paper(); go('bench'); }, tube: (i) => selectTube(+i), rot: (d) => { rotate(+d * 0.13); snd.tap(); }, fire: launch,
  master, again: () => closeNight('again'), home: () => closeNight('home'),
  leave: () => { if (ui.over) closeNight('home'); else openSettings('leave'); }, back: () => { snd.paper(); if (app.s.fresh) { app.s = { ...app.s, fresh: null }; persist(); } go('map'); },
};
export function leaveNight() { ui.show = null; ui.token++; document.body.classList.remove('showing'); clearFx(); ui.live = liveOf(app.s.night.sky); app.s = { ...app.s, night: { ...app.s.night, used: [true, true, true] } }; persist(); closeDialog('leave'); finishNight(); }
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]'); if (!el || el.disabled) return; wake();
  const [a, b] = el.dataset.act.split(':'); if (acts[a] && !el.closest('.dlg')) { acts[a](b); el.blur?.(); }
});
cO.addEventListener('pointerdown', (e) => {
  wake(); if (e.button === 2) return;
  if (app.screen === 'night') { if (ui.show) { ui.fast = true; return; } if (!ui.over && ui.enter <= 1) ui.enter = 9; if (canAim()) { setAim(e.clientX, e.clientY, true); if (ui.hint) { if (Math.hypot(ui.aim.x - ui.hint.x, ui.aim.y - ui.hint.y) < 34) ui.aim = { ...ui.hint, rot: ui.rot }; ui.hint = null; } ui.drag = { id: e.pointerId, aim: true }; cO.setPointerCapture(e.pointerId); note('盤', `狙う:${ui.tube + 1}:${Math.round(ui.aim.x)},${Math.round(ui.aim.y)}`); } } else if (app.screen === 'map') { ui.drag = { id: e.pointerId, x: e.clientX, cam: ui.camTo, moved: 0 }; cO.setPointerCapture(e.pointerId); } else if (app.screen === 'title') acts.start();
});
cO.addEventListener('pointermove', (e) => {
  if (app.screen === 'night') { if (canAim() && (ui.drag?.aim || !ui.pinned) && e.pointerType !== 'touch' || ui.drag?.aim) setAim(e.clientX, e.clientY, !!ui.drag?.aim); describe(e.clientX, e.clientY); } else if (app.screen === 'map' && ui.drag?.id === e.pointerId) { const d = e.clientX - ui.drag.x; ui.drag.moved = Math.max(ui.drag.moved, Math.abs(d)); ui.camTo = ui.cam = camClamp(ui.drag.cam - d / V.s); }
});
const endDrag = (e) => { if (ui.drag && app.screen === 'map' && ui.drag.moved < 6) { const x = wx(e.clientX), y = wy(e.clientY), id = IDS.find((q) => Math.hypot(SPOTS[q].x - x, (SPOTS[q].y - y) * 1.2) < 72); if (id) acts.pick(id); else if (Math.abs(x - V.cam - V.vw / 2) < 95 && y > 500) acts.bench(); else if (ui.pick) unpick(); } ui.drag = null; ui.fast = false; };
cO.addEventListener('pointerup', endDrag); cO.addEventListener('pointercancel', () => { ui.drag = null; ui.fast = false; }); window.addEventListener('blur', () => { ui.drag = null; ui.fast = false; });
cO.addEventListener('contextmenu', (e) => { e.preventDefault(); if (ui.pinned && !ui.show) { ui.pinned = false; setAim(e.clientX, e.clientY, false); paintBarge(); renderTask(); } });
window.addEventListener('wheel', (e) => { if (dialogOpen()) return; if (app.screen === 'night') rotate(Math.sign(e.deltaY) * 0.09); else if (app.screen === 'map') ui.camTo = camClamp(ui.camTo + (e.deltaY + e.deltaX) * 0.9); }, { passive: true });
document.addEventListener('keydown', (e) => {
  if (dialogOpen() || e.ctrlKey || e.metaKey) return; const k = e.key;
  if (app.screen === 'night') { if (ui.over) return; if ('123'.includes(k)) selectTube(+k - 1); else if (k === 'q' || k === 'ArrowLeft') rotate(-0.09); else if (k === 'e' || k === 'ArrowRight') rotate(0.09); else if (k === ' ' || k === 'Enter') { e.preventDefault(); if (ui.show) ui.fast = true; else if (!e.repeat) launch(); } } else if (app.screen === 'map') { if (k === 'ArrowLeft') acts.pan(-0.4); else if (k === 'ArrowRight') acts.pan(0.4); else if (k === 'Escape') unpick(); } else if (app.screen === 'bench') { if (k === 'Escape' && !benchKey('Escape')) acts.back(); }
});
document.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') ui.fast = false; });

// ---- 確かめの場面 ----
const mid = () => { const s = G.newGame(); s.nights = 9; s.coins = 320; s.stars = { kiku: 18, kamuro: 7, senrin: 3, uki: 4, gin: 3, botan: 3, kin: 3 }; s.cores = ['oi']; for (const [i, id] of ['neko', 'suzume', 'usagi', 'kaeru', 'kame', 'shika'].entries()) s.awake[id] = { times: 1, shots: (i % 3) + 1, big: 40 * 4 ** i, rank: (i % 3) + 1 }; s.shells = [{ size: 1, core: 'none', slots: ['kiku', 'kamuro', 'kiku', 'kamuro', 'kiku', 'kamuro', 'kiku', 'kamuro'] }, { size: 1, core: 'oi', slots: ['uki', 'uki', 'kin', 'kin', 'gin', 'gin', 'uki', 'kin'] }, { size: 0, core: 'none', slots: ['kiku', 'botan', 'kiku', null, 'kiku', null] }]; return s; };
const late = () => { const s = mid(); s.coins = 12345; s.nights = 40; s.sight = 2; for (const id of IDS) s.awake[id] = { times: 2, shots: 1, big: 123456789, rank: IDS.indexOf(id) % 3 === 1 ? 2 : 3 }; s.cores = ['tou', 'omo', 'oi', 'kaze', 'nobi', 'nokori']; for (const id of Object.keys(STARS)) s.stars[id] = 14; s.shells = [0, 1, 2].map((i) => ({ size: 4, core: ['kaze', 'omo', 'nobi'][i], slots: Array.from({ length: 16 }, (_, k) => Object.keys(STARS)[(k * (i + 1)) % 12]) })); return s; };
const atNight = (s, id, aim, tube = 0) => { app.s = G.startNight(s, id); return () => { go('night', { now: true }); ui.tube = tube; if (aim) { ui.aim = { ...aim, rot: 0.2 }; ui.rot = 0.2; ui.pinned = true; } renderBarge(); }; };
scene('start', '題名', () => { app.s = G.newGame(); return () => { go('title', { now: true }); demo(true); }; });
scene('map', '絵巻（はじめ）', () => { app.s = G.newGame(); return () => { go('map', { now: true, pick: 'neko' }); }; });
scene('map2', '絵巻（中ほど・山の沢）', () => { app.s = mid(); app.place = 0; return () => go('map', { now: true }); });
scene('map3', '絵巻（沖・龍を選ぶ）', () => { app.s = late(); app.place = 4; return () => go('map', { now: true, pick: 'ryu' }); });
scene('play', '晩（はじめの猫）', () => atNight(G.newGame(), 'neko', { x: 330, y: 250 }));
scene('bench', '玉づくり', () => { app.s = mid(); return () => go('bench', { now: true }); });
scene('bench3', '玉づくり（3つ続けて試した後）', () => { app.s = mid(); return () => { go('bench', { now: true }); document.querySelector('[data-b=test]').click(); ui.show.skip(); document.querySelector('[data-b=test3]').click(); while (ui.show) ui.show.skip(); }; });
scene('bench2', '玉づくり（全部ある）', () => { app.s = late(); return () => go('bench', { now: true }); });
for (const id of IDS) scene(`n-${id}`, `晩：${CREATURES[id].name}`, () => atNight(id === 'ryu' || id === 'kuma' ? late() : { ...late(), sight: 0, shells: mid().shells }, id, { x: 420, y: 230 }));
const atResult = (id, won, k = 0) => { app.s = G.startNight(won ? mid() : G.newGame(), id); return () => { go('night', { now: true }); app.s = { ...app.s, night: { ...app.s.night, used: [true, true, !won], lit: 84, best: k ? G.nightNeed(app.s.night) * k : 1864, coins: 8, shots: [1, 2], sky: { ...app.s.night.sky, goals: app.s.night.sky.goals.map((g) => ({ ...g, awake: won, got: won ? g.need : g.need / 2 })) } } }; ui.live = liveOf(app.s.night.sky); finishNight(); }; };
scene('win', '起こした（初めて）', () => atResult('kappa', true));
scene('show', '火が走っている途中', () => { app.s = G.startNight({ ...late(), shells: mid().shells.map((x) => ({ ...x, size: 1 })) }, 'kame'); return () => { go('night', { now: true }); ui.tube = 0; ui.aim = { x: 480, y: 220, rot: 0 }; ui.pinned = true; launch(); skip(0.8); }; });
scene('aim', '狙っている（火の道）', () => atNight({ ...late(), sight: 0, shells: mid().shells }, 'kame', { x: 480, y: 220 }));
scene('again', '起こした（2回目・銀）', () => atResult('kame', true, 24));
scene('after', '打った後（火の道が残る）', () => { app.s = G.startNight({ ...late(), sight: 0, shells: mid().shells.map((x) => ({ ...x, size: 1 })) }, 'kame'); return () => { go('night', { now: true }); ui.tube = 0; ui.aim = { x: 640, y: 220, rot: 0 }; ui.pinned = true; launch(); ui.show.skip(); ui.aim = null; }; });
scene('lose', '夜が明けた', () => atResult('neko', false));
scene('help', '花火帳', () => { app.s = mid(); return () => { go('map', { now: true }); openHelp(); }; });
scene('help2', '花火帳（星と芯）', () => { app.s = mid(); return () => { go('map', { now: true }); openHelp('stars'); }; });
scene('end', '龍を起こした後', () => { app.s = late(); return () => { go('map', { now: true }); openHelp('end'); }; });
scene('settings', '設定', () => { return () => { go('map', { now: true }); openSettings(); }; });
export const debug = { app, ui, go, launch, V, G };

// ---- 始める ----
function fit() { resize([cW, cF, cO]); clearBg(); clearSprites(); ui.cam = ui.camTo = camClamp(app.screen === 'map' ? ui.camTo : camOf(app.place)); V.cam = ui.cam; if (app.screen === 'night') paintBarge(); if (app.screen === 'bench') { if (!ui.show) ui.live = liveOf(PRACTICE()); openBench(); } }
window.addEventListener('resize', fit);
let after = null; if (TEST && SCENES[SCENE]) after = SCENES[SCENE].setup() ?? null;
fit(); go('title', { now: true }); if (!after && app.s.night && !TEST) { app.place = CREATURES[app.s.night.id].place; } after?.();
if (!TEST) startPlaylog();
window.__scenes = Object.entries(SCENES).map(([name, v]) => ({ name, note: v.note })); window.__debug = debug;
if (document.fonts?.ready) document.fonts.ready.then(() => clearSprites());
let saveIn = 5000;
loop((ms) => {
  const dt = Math.min(0.05, ms / 1000);
  ui.t += dt; ui.enter += dt; app.rec.playSec += document.hidden ? 0 : ms / 1000;
  const far = Math.abs(ui.camTo - ui.cam); ui.cam += (ui.camTo - ui.cam) * (1 - Math.exp(-dt * 6)); if (far < 0.4) ui.cam = ui.camTo; if (V.cam !== ui.cam) { V.cam = ui.cam; if (app.screen === 'map') placeTags(); }
  if (app.screen === 'map') { const p = Math.max(0, Math.min(4, Math.floor((V.cam + V.vw / 2) / PLACE_W))); app.place = p; for (const b of $('river').querySelectorAll('[data-p]')) b.classList.toggle('on', +b.dataset.p === p); }
  const rate = app.settings.speed * (ui.fast ? 3 : 1) * (1 + Math.max(0, Math.min(1, ((ui.show?.t ?? 0) - 3) / 4)) * 1.3); // 長い連鎖は、だんだん速く走る
  let step = dt * (ui.show ? rate : 1);
  while (step > 0) { const q = Math.min(0.03, step); ui.show?.step(q); stepFx(q); step -= q; }
  if (ui.demo != null && (ui.demo -= dt) <= 0) demo();
  if (((app.screen === 'map' && G.cleared(app.s))) && (ui.amb -= dt) < 0) { ui.amb = 0.7 + Math.random() * 1.6; ambient(V.cam + V.vw * (0.1 + Math.random() * (app.screen === 'title' ? 0.62 : 0.8)), 60 + Math.random() * 210); }
  draw(dt);
  saveIn -= ms; if (saveIn <= 0) { saveIn = 5000; if (!TEST) saveRecords(app.rec); }
});
window.__ready = true;
export { now, SIZES };
