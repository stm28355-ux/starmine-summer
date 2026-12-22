// 遊ぶ人に見せる物の総点検（手順22）。見つけた事を文で返す。空ならよい。test/audit.test.js が毎回見る。
import { STARS, CORES, SIZES } from './stars.js';
import { CREATURES, IDS, TIERS, PLACES } from './creatures.js';
import { LANTERNS, W, H } from './sky.js';
import { SKIES } from './skies.js';
import { makeSky } from './gen.js';

export function auditShown() {
  const out = [];
  const all = [...Object.values(STARS), ...Object.values(CORES), ...Object.values(LANTERNS), ...IDS.map((k) => ({ name: CREATURES[k].name, desc: CREATURES[k].quirk })), ...SIZES.map((z) => ({ name: z.name, desc: 'x' }))];
  const seen = new Set();
  for (const { name, desc } of all) {
    if (seen.has(name)) out.push(`名前が重なる：${name}`); seen.add(name);
    if (/[（(]/.test(name + desc)) out.push(`かっこで説明している：${name}`);
    if (!desc) out.push(`説明がない：${name}`); else if (desc.length > 42) out.push(`説明が長い（${desc.length}字）：${name}`);
  }
  // 説明に書いた数と、本当の数
  const says = (t, n, what) => { if (!t.includes(String(n))) out.push(`説明の数が合わない：${what}（${n}）`); };
  says(STARS.hachi.desc, STARS.hachi.hops, '蜂星'); says(STARS.senrin.desc, STARS.senrin.child, '千輪星'); says(CREATURES.shika.quirk, CREATURES.shika.flee, 'しか');
  says(CREATURES.suzume.quirk, CREATURES.suzume.body.length, 'すずめ'); says(CREATURES.unagi.quirk, CREATURES.unagi.body.length, 'うみへび'); says(CREATURES.ryu.quirk, CREATURES.ryu.body.length, '龍'); says(CREATURES.ryu.quirk, CREATURES.ryu.rounds, '龍の巡');
  // もらい物：初めから持つ菊のほかの星と芯が、ちょうど1度ずつ出る
  const gifts = IDS.map((k) => CREATURES[k].gift).flatMap((g) => [g.star, g.core]).filter(Boolean);
  for (const k of [...Object.keys(STARS).filter((x) => x !== 'kiku'), ...Object.keys(CORES).filter((x) => x !== 'none')]) if (gifts.filter((x) => x === k).length !== 1) out.push(`もらえる回数が1でない：${k}`);
  // 行き止まりがない：次の段は、今までの段の生き物だけで開く
  TIERS.forEach((need, t) => { if (IDS.filter((k) => CREATURES[k].tier < t).length < need) out.push(`段 ${t} を開く数が足りない`); });
  PLACES.forEach((p, i) => { if (IDS.filter((k) => CREATURES[k].place === i).length < 3) out.push(`生き物が少ない場所：${p}`); });
  // 空：晩ごとに違い、提灯が札や生き物に隠れない
  for (const id of IDS) {
    const n = SKIES[id]?.length ?? 0;
    if (n < 14) out.push(`晩が足りない：${id}（${n}）`);
    if (new Set(SKIES[id].map((x) => x[0])).size !== n) out.push(`同じ空がある：${id}`);
    for (let i = 0; i < n; i++) {
      const s = makeSky(id, i), at = `${id} の ${i + 1} 晩目`;
      if (s.lanterns.length < CREATURES[id].gen.N * 0.9) out.push(`提灯が少ない：${at}`);
      if (s.lanterns.some((l) => l.x < 20 || l.x > W - 20 || l.y < 20 || l.y > H - 20)) out.push(`空の外の提灯：${at}`);
      if (s.lanterns.some((l) => l.x < 135 && l.y < 88)) out.push(`札に隠れる提灯：${at}`);
      if (!CREATURES[id].swim && s.lanterns.some((l) => s.goals.some((g) => Math.hypot((l.x - g.x) / g.rx, (l.y - g.y) / g.ry) < 1))) out.push(`生き物に重なる提灯：${at}`);
      if (s.goals.some((g) => !(g.need >= 1) || g.x - g.rx < -10 || g.x + g.rx > W + 10 || g.y - g.ry < -10)) out.push(`生き物の置き方：${at}`);
      if (s.goals.some((g) => g.min && g.min > g.need)) out.push(`届かない決まり：${at}`);
    }
  }
  return out;
}
