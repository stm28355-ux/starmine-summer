// 星（玉に詰める物）と芯（玉の真ん中に1つ）の表。数字はここだけに書く。
// kind：light＝提灯に火をつける星 ／ prep＝空を作り替える星（火はつけない）
// range：飛ぶ長さ ／ num：運ぶ数字（玉の大きさで掛ける）

export const STARS = {
  kiku: { name: '菊星', kind: 'light', range: 170, num: 2, price: 12, color: '#ff8a3c', desc: 'まっすぐ飛び、最初の提灯に火をつける' },
  kamuro: { name: '冠星', kind: 'light', range: 210, num: 7, price: 26, color: '#fff0c4', desc: '通り道の提灯ぜんぶに火をつける' },
  botan: { name: '牡丹星', kind: 'light', range: 90, num: 4, price: 22, color: '#ff4f79', desc: '遠くへは飛ばない。近くの提灯に数字が集まる' },
  yanagi: { name: '柳星', kind: 'light', range: 70, fall: 270, num: 3, price: 28, color: '#5fd38a', desc: '少し飛んでから真下へ落ち、下の提灯ぜんぶに火をつける' },
  hachi: { name: '蜂星', kind: 'light', range: 130, num: 4, hops: 4, hop: 120, price: 30, color: '#ffe14a', desc: '火をつけたら、次の提灯へ4回とび移る' },
  senrin: { name: '千輪星', kind: 'light', range: 150, num: 5, child: 6, childRange: 75, price: 30, color: '#c58bff', desc: '提灯を飛びこえ、先で6つに分かれて火をつける' },
  uki: { name: '浮き星', kind: 'prep', range: 130, price: 26, color: '#ff9fd0', desc: '飛んだ先に、小さな提灯を吊るす' },
  gin: { name: '銀星', kind: 'prep', range: 240, num: 5, price: 24, color: '#dfe9ff', desc: '通り道の提灯の数字を増やす' },
  kin: { name: '金星', kind: 'prep', range: 200, price: 34, color: '#ffc21a', desc: '最初に当たった提灯の倍率を1つ上げる' },
  yose: { name: '寄せ星', kind: 'prep', range: 140, reach: 140, pull: 0.45, num: 3, price: 34, color: '#63e0c8', desc: '飛んだ先へ、まわりの提灯を引き寄せ、数字も増やす' },
  tsuna: { name: '綱星', kind: 'prep', range: 330, price: 28, color: '#8fb7ff', desc: '通り道の提灯を順に綱でつなぐ。遠くても火が走る' },
  tsugi: { name: '継ぎ星', kind: 'prep', range: 140, reach: 240, num: 16, price: 34, color: '#9be86b', desc: '飛んだ先で、咲き終わった提灯を吊るし直し、数字も増やす' },
};

export const CORES = {
  none: { name: '芯なし', desc: 'そのまま咲く' },
  tou: { name: '遠芯', price: 90, desc: '星が 1.8 倍遠くまで飛ぶ。遠くの提灯ほど、大きな数字で火がつく' },
  omo: { name: '重芯', price: 110, desc: '星の数字が2.5倍。飛ぶ長さは 0.7 倍' },
  oi: { name: '追い芯', price: 140, desc: '火が途切れたら、近くの提灯へ飛び移る。3回まで' },
  kaze: { name: '風芯', price: 150, desc: '玉の上の向きへ風が吹く。火はその向きへ遠く、逆へは短く走る' },
  nobi: { name: '伸び芯', price: 180, desc: '提灯の火が 1.1 倍遠くまで届く。星の数字は半分' },
  nokori: { name: '残り芯', price: 200, desc: 'この玉で咲いた提灯が、次の玉でもう一度咲く。提灯の印は ＋1 に戻る' },
};

// 玉の大きさ：詰められる星の数と、星の数字に掛かる倍率
export const SIZES = [
  { name: '三号玉', slots: 6, power: 1, price: 0 },
  { name: '五号玉', slots: 8, power: 2, price: 120 },
  { name: '七号玉', slots: 10, power: 4, price: 320 },
  { name: '尺玉', slots: 12, power: 10, price: 800 },
  { name: '三尺玉', slots: 16, power: 30, price: 2000 },
];

// 彩り：1つの玉に、違う火の星を何種類混ぜたか。3種類までで、星の数字が増える
export const IRO = [1, 1, 1.3, 1.6];
export const kindsOf = (shell) => new Set(shell.slots.filter((x) => x && STARS[x].kind === 'light')).size;
export const iroOf = (shell) => IRO[Math.min(3, kindsOf(shell))];

export const STAR_IDS = Object.keys(STARS);
export const CORE_IDS = Object.keys(CORES);

// 玉の設計：{ size, slots: [星の id か null], core }
// own は手に入れた大きさ、size は今の大きさ（小さい方へは、いつでも替えられる）
export const emptyShell = (size = 0) => ({ own: size, size, slots: Array(SIZES[size].slots).fill(null), core: 'none' });
