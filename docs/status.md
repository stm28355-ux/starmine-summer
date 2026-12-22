# 今の状況（次の会話・続きの回は、ここから続ける）

- 今どこ：0.1.0 心臓部ができた（空の決まり sky.js・星と芯 stars.js・生き物 creatures.js・空の作り gen.js・晩ごとの空 skies.js・状態 game.js・ボット bot.js/player.js）。次は画面（0.2.0）。
- 次にやること：画面＝絵巻（map）・晩（night）・玉づくり（bench）。計画の「画面の顔」に従う。土台の main.js は仮なので全部書き直す。
- 画面の部品：view.js（大きさ）・bg.js（絵巻の背景5か所）・beasts.js（生き物の絵）・art.js（提灯・玉・星）・fx.js（花火と出来事の再生）・main.js（状態と操作）。
- 毎回の決まり：game-build の手順書に従う。試しの物は scratchpad に。長い測りは並べて1分以内に。時刻は Get-Date で取る。
- 確かめ方：`npm test`、`node tools/bot.mjs --style plain|prep`、`node tools/skies.mjs`（need の合わせ直し）、`node tools/shots.mjs <scratchpad>/shots`、`npm run check`
- 使用量：始め 週 38%・5時間枠 41%（23:21）。上限はどちらも 95%。
- 公開：GitHub 公開は許可済み（リポジトリ stm28355-ux/starmine-summer、Pages は main の /）。
