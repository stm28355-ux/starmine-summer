// 空で眠っている生き物の表。癖（決まり）・空の作り方・起こすと教えてくれる物。
// place：絵巻の場所（0 山の沢・1 棚田・2 町・3 港・4 海） ／ tier：何匹起こすと会えるか（TIERS）
// range：起こすのに要る数の幅（晩ごとの数は tools/skies.mjs がボットで決めて skies.js に書く）。gen は空の作り方（N 提灯の数・bai 金の数・plus 赤の数と幅・holes すき間）
export const TIERS = [0, 1, 4, 8, 12, 15];
export const PLACES = ['山の沢', '棚田', '橋の町', '港', '沖'];

const one = (rx, ry, o = {}) => ({ rx, ry, ...o });

export const CREATURES = {
  neko: { name: 'ねむり猫', place: 2, tier: 0, quirk: '癖はない。届いた数字の合計で起きる', range: [40, 250],
    body: [one(58, 36)], gen: { N: 50, bai: 4, plus: 6, p: [2, 4], holes: 1, easy: true }, gift: { star: 'kamuro', n: 3 } },
  suzume: { name: 'すずめたち', place: 1, tier: 1, quirk: '6羽がばらばらに眠る。1羽ずつ起こす', range: [4, 80],
    body: Array.from({ length: 6 }, () => one(20, 17)), scatter: true, gen: { N: 58, bai: 3, plus: 6, p: [2, 4], holes: 3 }, gift: { star: 'senrin', n: 2 } },
  usagi: { name: 'うさぎ', place: 0, tier: 1, quirk: '玉が1つ終わるたびに、次の寝床へはねる', range: [60, 600],
    body: [one(38, 40)], hops: 3, gen: { N: 58, bai: 4, plus: 6, p: [2, 4], holes: 3 }, gift: { star: 'uki', n: 2 } },
  kaeru: { name: 'かえる', place: 1, tier: 1, quirk: '玉が1つ終わるたびに雨がふり、残った提灯の数字が増える', range: [150, 1500],
    body: [one(46, 34)], rain: 3, gen: { N: 58, bai: 3, plus: 4, p: [2, 3], holes: 3 }, gift: { star: 'gin', n: 2 } },
  kingyo: { name: '金魚', place: 3, tier: 1, quirk: '空をぐるりと泳いでいる。近くにいる時の火だけが届く', range: [100, 1500],
    body: [one(40, 26)], swim: { ax: 260, ay: 110, w: 0.55 }, gen: { N: 58, bai: 4, plus: 6, p: [2, 4], holes: 2 }, gift: { star: 'yanagi', n: 2 } },
  kame: { name: 'かめ', place: 3, tier: 2, quirk: 'こうらがかたい。小さい数字は聞こえない', range: [300, 4000], shell: 12,
    body: [one(62, 42)], gen: { N: 64, bai: 5, plus: 8, p: [3, 6], holes: 3 }, gift: { star: 'botan', n: 3 } },
  shika: { name: 'しか', place: 0, tier: 2, quirk: 'こわがり。60より大きい数字が来ると、その玉で届いた分を忘れる', range: [120, 600], flee: 60,
    body: [one(46, 46)], gen: { N: 62, bai: 6, plus: 7, p: [3, 6], holes: 3 }, gift: { core: 'oi' } },
  tanuki: { name: 'たぬき', place: 1, tier: 2, quirk: '葉っぱ提灯に化けている。そこを通ると数字が1に戻る', range: [300, 4000],
    body: [one(52, 44)], gen: { N: 66, bai: 5, plus: 8, p: [3, 6], holes: 2, ha: 9 }, gift: { star: 'kin', n: 2 } },
  fukurou: { name: 'ふくろう', place: 0, tier: 2, quirk: '右目と左目がはなれている。1つの玉で両方起こす', range: [60, 1500],
    body: [one(36, 36), one(36, 36)], apart: 620, pair: true, gen: { N: 66, bai: 5, plus: 8, p: [3, 6], holes: 3 }, gift: { star: 'hachi', n: 2 } },
  kappa: { name: 'かっぱ', place: 3, tier: 2, quirk: '提灯の多くが濡れている。咲くのが遅く、多くの火を集める', range: [300, 6000],
    body: [one(44, 42)], gen: { N: 64, bai: 5, plus: 7, p: [3, 6], holes: 3, nure: 18 }, gift: { core: 'tou' } },
  kitsune: { name: 'きつね', place: 2, tier: 3, quirk: '3本の尾が、1けた・2けた・3けたの数字だけを聞く', fixed: true,
    body: [one(30, 30, { max: 9, need: 8 }), one(30, 30, { min: 10, max: 99, need: 80 }), one(30, 30, { min: 100, max: 999, need: 800 })], apart: 300,
    gen: { N: 70, bai: 6, plus: 8, p: [4, 9], holes: 3 }, gift: { star: 'tsuna', n: 2 } },
  tengu: { name: 'からす天狗', place: 0, tier: 3, quirk: '強い風。火は風下へ遠く、風上へは少ししか走らない', range: [2000, 60000],
    body: [one(50, 48)], wind: 0.5, gen: { N: 68, bai: 6, plus: 8, p: [4, 9], holes: 3 }, gift: { core: 'kaze' } },
  tako: { name: 'たこ', place: 4, tier: 3, quirk: '墨の雲が火をさえぎる。雲は玉が終わるたびに流れる', range: [1000, 30000],
    body: [one(58, 50)], clouds: 3, drift: 170, gen: { N: 74, bai: 6, plus: 8, p: [4, 9], holes: 1 }, gift: { star: 'yose', n: 2 } },
  shishi: { name: '獅子舞', place: 2, tier: 3, quirk: '1つの玉で起こす。足りなければ、はじめから', range: [2000, 100000], oneShot: true,
    body: [one(60, 46)], gen: { N: 72, bai: 7, plus: 9, p: [4, 9], holes: 3 }, gift: { core: 'omo' } },
  unagi: { name: 'うみへび', place: 4, tier: 4, quirk: '体が4つ。しっぽから頭へ、順に起こす', range: [100, 60000], order: true, ease: 0.6,
    body: [one(34, 28), one(34, 28), one(34, 28), one(40, 34)], apart: 230, gen: { N: 80, bai: 7, plus: 9, p: [8, 20], holes: 2 }, gift: { star: 'tsugi', n: 2 } },
  raiju: { name: '雷獣', place: 2, tier: 4, quirk: '大提灯は、書いてある数がたまるまで咲かない。すき間が広い', range: [3000, 500000],
    body: [one(52, 42)], gen: { N: 66, bai: 6, plus: 8, p: [8, 20], holes: 5, oo: 5, th: 400 }, gift: { core: 'nobi' } },
  kujira: { name: 'くじら', place: 4, tier: 4, quirk: 'とても大きく、とても深く眠っている', range: [100000, 5000000],
    body: [one(190, 66)], gen: { N: 84, bai: 8, plus: 10, p: [8, 20], holes: 2 }, gift: { core: 'nokori' } },
  kuma: { name: 'くま', place: 0, tier: 4, quirk: '長提灯の林。火は上下にしか走らない所がある', range: [5000, 1000000],
    body: [one(62, 52)], gen: { N: 74, bai: 7, plus: 9, p: [8, 20], holes: 3, naga: 22 }, gift: { sight: 1 } },
  ryu: { name: '天の龍', place: 4, tier: 5, quirk: '体が5つ。頭は、ほかが全部起きてから。玉は2巡打てる', range: [5000, 1000000], head: true, rounds: 2,
    body: [one(38, 32), one(38, 32), one(38, 32), one(38, 32), one(56, 46, { weight: 3 })], apart: 210,
    gen: { N: 92, bai: 9, plus: 11, p: [10, 30], holes: 1, naga: 6 }, gift: { sight: 2 } },
};
export const IDS = Object.keys(CREATURES);
