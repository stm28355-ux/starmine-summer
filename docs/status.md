# 今の状況（次の会話・続きの回は、ここから続ける）

- 今どこ：0.2.0 遊べる形（絵巻・晩・玉づくり・花火帳・設定）。テスト33・押して通す確かめ42 が通る。1回目の下請けの確かめを出した（報告は scratchpad の review1.md）。
- 次にやること：報告を1件ずつ自分で再現して直す → 中身と釣り合いの見直し → game-ui の採点 → 2回目の下請け → 1.0.0（README・公開・タグ）→ ふり返り・成績表・手順書・記憶。
- 画面の部品：view.js（大きさ）・bg.js（絵巻の背景5か所）・beasts.js（生き物の絵）・art.js（提灯・玉・星）・fx.js（花火と出来事の再生）・bench.js（玉づくり）・sheets.js（花火帳と設定）・main.js（状態と操作）。
- 毎回の決まり：game-build の手順書に従う。試しの物は scratchpad に。長い測りは並べて1分以内に。時刻は Get-Date で取る。
- 確かめ方：`npm test`、`npm run check`（押して通す）、`node tools/bot.mjs --style plain|prep`（通し）、`node tools/worth.mjs`（星と芯の値打ち）、`node tools/skies.mjs`（起こす数の合わせ直し。星や提灯の数字を変えたら必ず）、`node tools/shots.mjs <scratchpad>/shots --n 1 --size 1366x657 --only 場面`（--n を変えて並べて回す）
- 使用量：始め 週 38%・5時間枠 41%（12/22 23:21）。0.2.0 で 週 40%・57%（23:59）。上限はどちらも 95%。5時間枠は 12/23 0:30 に戻る。
- 公開：GitHub 公開は許可済み（リポジトリ stm28355-ux/starmine-summer、Pages は main の /）。
