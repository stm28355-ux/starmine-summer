// 画面の大きさと、絵巻の座標 → 画面の座標。空は 0〜470、地平線 500、川は 500〜620。横は1か所 1100
import { W } from '../core/sky.js';
export const VH = 620;
export const PLACE_W = W;
export const EDGE = 260; // 絵巻の両はしの余り
export const V = { w: 0, h: 0, dpr: 1, s: 1, top: 0, vw: 0, cam: 0 };
export function resize(canvases) {
  V.w = innerWidth; V.h = innerHeight;
  V.dpr = Math.min(2, devicePixelRatio || 1);
  V.s = Math.min(V.h / VH, V.w / 1240);
  V.top = V.h - VH * V.s; // 絵巻の上に空く分（空を上へ伸ばす）
  V.vw = V.w / V.s;
  for (const c of canvases) { c.width = Math.round(V.w * V.dpr); c.height = Math.round(V.h * V.dpr); }
}
export const sx = (x) => (x - V.cam) * V.s;
export const sy = (y) => y * V.s + V.top;
export const wx = (px) => px / V.s + V.cam;
export const wy = (py) => (py - V.top) / V.s;
// 場所 p を真ん中に見るときの cam
export const camOf = (p) => p * PLACE_W + PLACE_W / 2 - V.vw / 2;
export const camClamp = (x) => Math.max(-EDGE, Math.min(5 * PLACE_W + EDGE - V.vw, x));
export function useWorld(c) { c.setTransform(V.s * V.dpr, 0, 0, V.s * V.dpr, -V.cam * V.s * V.dpr, V.top * V.dpr); }
export function useScreen(c) { c.setTransform(V.dpr, 0, 0, V.dpr, 0, 0); }
