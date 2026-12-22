// 音はその場で作る：琴（火が移る）・笛（打ち上げ）・太鼓と低い破裂音・虫の声。最初の押しで wake() を呼ぶ。
let ctx = null, master = null, wet = null, noise = null, set = { volume: 0.5, mute: false }, last = {}, bugs = null;
export function setAudio(o) { set = { ...set, ...o }; if (master) master.gain.setTargetAtTime(set.mute ? 0 : set.volume * 0.7, ctx.currentTime, 0.02); }
export function wake() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); master = ctx.createGain(); const comp = ctx.createDynamicsCompressor(); master.connect(comp); comp.connect(ctx.destination);
    wet = ctx.createGain(); wet.gain.value = 0.32; const d = ctx.createDelay(1), f = ctx.createGain(), lp = ctx.createBiquadFilter(); d.delayTime.value = 0.23; f.gain.value = 0.36; lp.type = 'lowpass'; lp.frequency.value = 1800; wet.connect(d); d.connect(lp); lp.connect(f); f.connect(d); lp.connect(master);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const a = noise.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
    setAudio(set); insects();
  }
  if (ctx.state === 'suspended') ctx.resume();
}
const ok = (k, gap) => { if (!ctx || set.mute || ctx.state !== 'running') return false; const t = performance.now(); if (t - (last[k] ?? -1e9) < gap) return false; last[k] = t; return true; };
const env = (g, t, a, v, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
const SCALE = [0, 2, 4, 7, 9]; // 五音
const note = (n) => 196 * 2 ** (Math.floor(n / 5) + SCALE[((n % 5) + 5) % 5] / 12);
const plucks = new Map();
function pluckBuf(f) { // 弦をはじく音（遅れて戻る波）
  const key = Math.round(f); if (plucks.has(key)) return plucks.get(key);
  const sr = ctx.sampleRate, N = Math.round(sr / f), len = Math.floor(sr * 1.3), b = ctx.createBuffer(1, len, sr), o = b.getChannelData(0), r = new Float32Array(N); for (let i = 0; i < N; i++) r[i] = (Math.random() * 2 - 1) * (i < N * 0.5 ? 1 : 0.6);
  let p = 0; for (let i = 0; i < len; i++) { const q = (p + 1) % N, v = (r[p] + r[q]) * 0.4985; o[i] = r[p] * (1 - i / len); r[p] = v; p = q; } plucks.set(key, b); return b;
}
function pluck(n, vol = 0.3, when = 0) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = pluckBuf(note(n)); g.gain.value = vol; s.connect(g); g.connect(master); g.connect(wet); s.start(ctx.currentTime + when); }
function hit(f, vol, d, when = 0) { const t = ctx.currentTime + when, o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(f * 2.2, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.07); env(g, t, 0.004, vol, d); o.connect(g); g.connect(master); o.start(t); o.stop(t + d + 0.1); }
function puff(freq, vol, d, when = 0, type = 'lowpass') { const t = ctx.currentTime + when, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; f.type = type; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(Math.max(60, freq * 0.25), t + d); env(g, t, 0.004, vol, d); s.connect(f); f.connect(g); g.connect(master); g.connect(wet); s.start(t, Math.random()); s.stop(t + d + 0.1); }
function insects() { bugs = ctx.createGain(); bugs.gain.value = 0.012; bugs.connect(master); for (const [f, r] of [[4200, 17], [4750, 13]]) { const o = ctx.createOscillator(), a = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain(), s = ctx.createOscillator(), sg = ctx.createGain(); o.frequency.value = f; a.gain.value = 0.3; l.frequency.value = r; lg.gain.value = 0.3; s.type = 'square'; s.frequency.value = r / 31; sg.gain.value = 0.3; l.connect(lg); lg.connect(a.gain); s.connect(sg); sg.connect(a.gain); o.connect(a); a.connect(bugs); o.start(); l.start(); s.start(); } }
export const snd = {
  rise() { if (!ok('rise', 50)) return; const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain(); o.frequency.setValueAtTime(500, t); o.frequency.exponentialRampToValueAtTime(2100, t + 0.8); l.frequency.value = 24; lg.gain.value = 45; l.connect(lg); lg.connect(o.frequency); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.07, t + 0.1); g.gain.linearRampToValueAtTime(0.0001, t + 0.82); o.connect(g); g.connect(master); g.connect(wet); o.start(t); l.start(t); o.stop(t + 0.85); l.stop(t + 0.85); hit(70, 0.5, 0.2); puff(500, 0.25, 0.15); },
  boom(k = 0) { if (!ok('boom', 60)) return; hit(46 - k * 3, 0.9, 0.5 + k * 0.12); puff(1400, 0.6, 0.5 + k * 0.1); puff(5000, 0.1, 0.9, 0.18, 'highpass'); },
  spark(v) { if (!ok('spark', 62)) return; pluck(Math.min(21, Math.round(Math.log2(1 + v) * 0.95)), 0.26); if (Math.random() < 0.5) puff(2600, 0.05, 0.14); },
  prep() { if (!ok('prep', 60)) return; pluck(12, 0.2); pluck(14, 0.16, 0.05); },
  goal(q) { if (!ok('goal', 70)) return; hit(88 + q * 50, 0.42, 0.18); },
  miss() { if (!ok('miss', 90)) return; hit(150, 0.12, 0.08); },
  flee() { if (!ok('flee', 200)) return; pluck(9, 0.3); pluck(5, 0.3, 0.12); pluck(1, 0.3, 0.24); },
  awake() { if (!ok('awake', 200)) return; [5, 7, 9, 10, 12, 15].forEach((n, i) => pluck(n, 0.34, i * 0.09)); [0, 0.18, 0.36, 0.45, 0.54].forEach((w) => hit(80, 0.6, 0.22, w)); },
  dawn() { if (!ok('dawn', 200)) return; [7, 5, 2, 0].forEach((n, i) => pluck(n, 0.28, i * 0.2)); },
  tap() { if (!ok('tap', 40)) return; hit(420, 0.12, 0.05); puff(3000, 0.05, 0.03); },
  put() { if (!ok('put', 40)) return; hit(300, 0.16, 0.06); pluck(10, 0.12); },
  stamp(k = 1) { if (!ok('stamp', 200)) return; hit(70, 0.8, 0.16); puff(900, 0.3, 0.08); if (k > 1) [12, 16, 19].forEach((n, i) => pluck(n, 0.24, 0.1 + i * 0.07)); if (k > 2) [19, 21, 24].forEach((n, i) => pluck(n, 0.26, 0.34 + i * 0.08)); },
  buy() { if (!ok('buy', 40)) return; pluck(15, 0.2); pluck(17, 0.2, 0.06); },
  no() { if (!ok('no', 80)) return; hit(130, 0.2, 0.1); hit(110, 0.2, 0.1, 0.09); },
  paper() { if (!ok('paper', 60)) return; puff(3800, 0.09, 0.16, 0, 'bandpass'); },
};
