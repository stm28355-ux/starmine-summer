// 押して通す確かめ（手順13）。本物のブラウザ（画面なし）で、始める → 晩 → 終わり → 玉づくり → 花火帳・設定 → 読み込み直し、を本物の押し方で通す。
// 2つに分けて並べて回す：node tools/check.mjs（合わない所があれば終わりの番号が 1）
import { launch, attach, sleep } from './cdp.mjs';
import { serve } from './serve.mjs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PORT = 5380; // 写真の道具（5390〜）と重ならない番号
const server = await serve(PORT);
const errors = [], bad = [];
async function browser(n, run) {
  const conn = await launch({ headless: true, port: 9392 + n, userDataDir: join(tmpdir(), `pc-${Date.now()}-${n}`) });
  try {
    const { targetId } = await conn.send('Target.createTarget', { url: 'about:blank' });
    const p = await attach(conn, targetId);
    await p.send('Runtime.enable'); await p.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 657, deviceScaleFactor: 1, mobile: false });
    conn.on((m) => { if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description); if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value).join(' ')); });
    const ev = (x) => p.evaluate(x), S = (x) => ev(`(() => { const { app, ui, V, G } = window.__debug; return ${x}; })()`);
    const until = async (x, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await S(x).catch(() => false)) return true; await sleep(60); } return false; };
    const open = async (q) => { await p.send('Page.navigate', { url: `http://localhost:${PORT}/${q}` }); await sleep(100); for (let i = 0; i < 80 && !(await ev('window.__ready === true && !!window.__debug').catch(() => false)); i++) await sleep(60); };
    const mouse = async (type, x, y, button = 'left') => p.send('Input.dispatchMouseEvent', { type, x, y, button, buttons: type === 'mouseReleased' ? 0 : button === 'right' ? 2 : 1, clickCount: 1 });
    const press = async (x, y, b) => { await p.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }); await mouse('mousePressed', x, y, b); await mouse('mouseReleased', x, y, b); await sleep(40); };
    // 画面で本当に押せるか（上に何か重なっていれば失敗）も見る
    const click = async (sel, b) => { for (let i = 0; i < 30 && (await ev("document.getAnimations().some((a) => a.playState === 'running' && a.effect.getComputedTiming().iterations !== Infinity)")); i++) await sleep(50); // 動きが止まってから押す
      const r = await ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const q = e.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2, t = document.elementFromPoint(x, y); return { x, y, top: e === t || e.contains(t) }; })()`); if (!r) { ok(`${sel} がある`, false); return; } if (!r.top) ok(`${sel} が押せる（上に物が重ならない）`, false); await press(r.x, r.y, b); };
    const key = async (k, code = k, vk = 0) => { await p.send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, windowsVirtualKeyCode: vk }); await p.send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk }); await sleep(60); };
    const has = (sel) => ev(`!!document.querySelector(${JSON.stringify(sel)}) && !document.querySelector(${JSON.stringify(sel)}).hidden`);
    await run({ p, ev, S, until, open, press, click, key, has, mouse });
  } finally { await conn.close(); }
}
const ok = (name, v) => { console.log(`${v ? '○' : '×'} ${name}`); if (!v) bad.push(name); };

async function nights(t) {
  const { S, ev, until, open, press, click, key, has } = t;
  await open('?test=start'); await ev('localStorage.clear(); window.__debug.app.settings.speed = 6');
  await click('[data-act=start]'); ok('はじめる → 絵巻と、猫の巻紙', (await S('app.screen === "map" && ui.pick === "neko"')) && (await has('#invite')));
  await click('[data-act="night:neko"]'); ok('この空へ → 晩', await until('app.screen === "night"')); await press(700, 200); ok('提灯が上がりきる前でも、押せば狙える', await S('ui.pinned')); await press(700, 200, 'right'); ok('この空へ → 提灯がそろう', await until('app.screen === "night" && ui.enter > 1.3'));
  ok('狙う前は点火できない', await ev('document.querySelector("[data-act=fire]").disabled'));
  await press(560, 250); ok('空を押すと狙いが決まる', await S('ui.pinned && !document.querySelector("[data-act=fire]").disabled'));
  await press(560, 250, 'right'); ok('右クリックで狙いを外す', await S('!ui.pinned'));
  await press(520, 260); await click('[data-act=fire]'); ok('点火で火が走る', await S('!!ui.show')); ok('走った後に次の玉になる', await until('!ui.show && app.s.night && app.s.night.used[0] && (ui.over || ui.tube !== 0)', 15000));
  await open('?test'); ok('途中で読み込み直しても、同じ晩が残る', await S('app.s.night.used[0] === true && app.s.night.shots.length === 1')); await ev('window.__debug.app.settings.speed = 6');
  await click('[data-act=start]'); ok('つづける → 晩にもどる', await until('app.screen === "night" && ui.enter > 1.3'));
  for (let i = 0; i < 2 && !(await S('ui.over')); i++) { await key(String(i + 2), `Digit${i + 2}`, 50 + i); await press(400 + i * 300, 300); await key(' ', 'Space', 32); await until('!ui.show', 15000); }
  ok('晩の終わりの巻紙が出る', await until('ui.over') && await has('#result')); ok('祝儀の合計が内わけと合う', await ev('(() => { const n = [...document.querySelectorAll("#result li b")].map((e) => +e.textContent.replace(/[^0-9]/g, "")); return n.slice(0, -1).reduce((a, b) => a + b, 0) === n.at(-1); })()'));
  await click('[data-act=master]'); ok('師匠の一発が走り、巻紙にもどる', (await until('!!ui.show', 9000)) && (await until('!ui.show', 20000)) && await has('#result'));
  await click('[data-act=master]'); await until('!!ui.show', 9000); await until('!ui.show', 20000); await click('[data-act=again]'); ok('もう一晩 → 次の空', await until('app.s.nights === 2 && app.s.night.n === 1 && !ui.over && ui.enter > 1.3'));
  await click('[data-act=leave]'); ok('帰るは先に聞く', await has('.dlg')); await key('Escape', 'Escape', 27); ok('Esc なら続く', await S('!!app.s.night && !ui.over') && !(await has('.dlg')));
  await click('[data-act=leave]'); await click('.dlg [data-main]'); ok('終える → 巻紙', await until('ui.over')); await click('[data-act=home]'); ok('絵巻へ → 絵巻', await S('app.screen === "map" && !app.s.night && app.s.nights === 2'));
  await S('app.s.night'); ok('帰った後、札が薄いまま残らない', !(await ev('document.body.classList.contains("showing")')));
  const cam = await S('ui.camTo'); await click('[data-act="place:0"]'); ok('場所の名前で絵巻が動く', (await S('ui.camTo')) < cam && await until('Math.abs(ui.cam - ui.camTo) < 2'));
}
async function rooms(t) {
  const { S, ev, until, open, press, click, key, has } = t;
  await open('?test=bench'); const at = (i, k) => ev(`(() => { const r = document.querySelector('canvas[data-shell="${i}"]').getBoundingClientRect(), n = window.__debug.app.s.shells[${i}].slots.length, a = ${k} / n * 6.2832 - 1.5708, R = r.width * .425 * .7; return [r.left + r.width / 2 + Math.cos(a) * R, r.top + r.height * .53 + Math.sin(a) * R]; })()`);
  await click('[data-b="take:senrin"]'); const [x, y] = await at(2, 3); await press(x, y); ok('星を手に持って区画を押すと詰まる', await S('app.s.shells[2].slots[3] === "senrin"'));
  await key('Escape', 'Escape', 27); ok('Esc で手の星を離す（画面は閉じない）', await S('app.screen === "bench"') && !(await has('.hako.on'))); await press(x, y, 'right'); ok('右クリックで外れる', await S('app.s.shells[2].slots[3] === null'));
  const hold = await S('JSON.stringify(app.s.shells)'); for (const k of [0, 2, 4]) { await click('[data-tama="0"] h3'); await press(...(await at(1, k))); } ok('手ぶらで別の玉の絵を押しても、選ぶだけで星は外れない', (await S('JSON.stringify(app.s.shells)')) === hold && await ev('!!document.querySelector(\'[data-tama="1"].on\')'));
  await click('[data-b="take:oi"]'); await press(...(await ev('(() => { const r = document.querySelector(\'canvas[data-shell="0"]\').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * .53]; })()'))); ok('芯は真ん中へ。前の玉からは抜ける', await S('app.s.shells[0].core === "oi" && app.s.shells[1].core === "none"'));
  const c0 = await S('app.s.coins'); await click('[data-b="buy:kiku"]'); ok('星を買うと祝儀が減る', (await S('app.s.coins')) < c0); await click('[data-b="size:2"]'); ok('玉を大きくできる', await S('app.s.shells[2].size === 1'));
  await click('[data-b="sz:2:-1"]'); ok('小さい玉に替えられる', await S('app.s.shells[2].size === 0 && app.s.shells[2].slots.length === 6')); await click('[data-b="sz:2:1"]'); ok('大きい玉に戻せる', await S('app.s.shells[2].size === 1'));
  await click('[data-b=test]'); ok('試し打ちが走る', (await S('!!ui.show')) && await until('!ui.show', 15000)); ok('試し打ちの一番の数字が出る', await ev('+document.querySelector(".say .num")?.textContent.replace(/,/g, "") > 0')); await click('[data-b=test3]'); ok('3つ続けて試せる', (await S('!!ui.show')) && await until('!ui.show', 25000) && await ev('document.querySelector(".say").textContent.includes("3つ続けて")')); await key('Escape', 'Escape', 27); ok('Esc で絵巻へ', await S('app.screen === "map"'));
  await click('[data-act=help]'); for (const k of ['lanterns', 'stars', 'beasts', 'how']) { await click(`[data-sheet=${k}]`); ok(`花火帳：${k}`, await ev(`document.querySelector('[data-dlg=body]').dataset.sheet === '${k}' && document.querySelectorAll('[data-dlg=body] canvas').length > 3`)); }
  await press(8, 640); ok('窓の外で閉じる', !(await has('.dlg'))); await click('[data-act=help]'); await click('.dlg .x'); ok('× で閉じる', !(await has('.dlg')));
  await click('[data-act=settings]'); await click('[data-speed="1.6"]'); ok('速さが変わる', await S('app.settings.speed === 1.6')); await click('[data-do=out]'); const text = await ev('document.querySelector("textarea").value'); ok('書き出せる', text.length > 100);
  await click('[data-do=reset]'); ok('消すボタンは1回では効かない', await S('app.s.nights > 0')); await click('[data-do=reset]'); ok('2回目で消える', await S('app.s.nights === 0 && app.screen === "title"') && !(await has('.dlg')));
  await click('[data-act=settings]'); await ev(`document.querySelector("textarea").value = ${JSON.stringify(text)}`); await click('[data-do=in]'); if (await has('.dlg')) await click('[data-do=in]'); ok('読み込むと戻る', await S('app.s.nights === 9 && app.screen === "map"'));
  await click('[data-act=settings]'); await ev(`document.querySelector("textarea").value = '{"game":"starmine-summer","v":1}'`); await click('[data-do=in]'); await click('[data-do=in]'); ok('中身のない文字列は断る', await S('app.s.nights === 9') && (await has('.dlg'))); await key('Escape', 'Escape', 27);
  await open('?test=play'); for (let i = 0; i < 4; i++) { await press(520 + i, 240); } ok('空を続けて押しても、勝手に打たない', !(await S('ui.show')) && await S('app.s.night.used.every((x) => !x)'));
  await ev('window.__debug.launch()'); await click('[data-act=leave]'); await click('.dlg [data-main]'); ok('火が走る間に帰っても、巻紙が出て札は濃いまま', await until('ui.over && !ui.show') && !(await ev('document.body.classList.contains("showing")')) && await has('#result')); await ev(`document.querySelector('[data-act=master]').click(); document.querySelector('[data-act=home]').click()`); await sleep(1500); ok('師匠を探す間に絵巻へ行っても、巻紙は出てこない', await S('app.screen === "map" && !ui.show') && !(await has('#result')));
  await open('?test=end'); await click('.dlg [data-main]'); ok('終わりの文を閉じても遊び続けられる', !(await has('.dlg')) && await S('app.screen === "map"')); await click('[data-act="place:4"]'); await until('Math.abs(ui.cam - ui.camTo) < 1'); await click('[data-act="pick:ryu"]'); await until('Math.abs(ui.cam - ui.camTo) < 1'); await click('[data-act="night:ryu"]'); ok('龍の空へ行ける', await until('app.screen === "night" && app.s.night.id === "ryu"'));
}
try { await Promise.all([browser(0, nights), browser(1, rooms)]); ok(`エラー 0（${errors.length}）`, !errors.length); if (errors.length) console.log(errors.slice(0, 6).join('\n')); } finally { server.close(); }
process.exitCode = bad.length ? 1 : 0;
