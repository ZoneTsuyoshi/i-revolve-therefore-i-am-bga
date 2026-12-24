# UI を変えるときの決まり

BGA の Public Alpha の審査（姉妹 PROJECT EDGEWORTH が 2026-11-27 に受けた指摘）に先回りして作り直した UI（仕様書 [011](../specs/011-ui-redesign.md)・[012](../specs/012-bga-card-faces.md)・[013](../specs/013-ui-finish.md)・[014](../specs/014-card-effect-icons.md)）を、あとから崩さないための要約。迷ったら該当の仕様書を読む。

## 方針

**暗い卓の上に、回廊・カード・トークン・コマを直接置く。** ゲーム領域（`#ir-root`）には部品と、卓に印刷された線・小さなラベルだけを置く。Web アプリ風の面は置かない。

**核となる情報は、ホバーなしで読める**（作者の指示 2026-12-14。013 の原則）。核となる情報とは、床アクションのアイコンと数字、周遊ボーナス、移動コストの錠前、鍵、エネルギー、自己構成スコア、効果。

| 種類 | 見かけの下限 |
| --- | --- |
| 数字（コスト・エネルギー・スコア・枚数・床アクションの数値） | 高さ（フォントの大きさ）12 px 以上。目標は 14 px |
| アイコン（鍵・錠前・床アクション・周遊ボーナス・エネルギー・スコア・トークン） | 絵そのものの見かけの高さ 18 px 以上（枠の余白を含めない） |
| 効果 | カードの面にアイコンの式で出す（014）。全文はツールチップ |

## コマと手札の配置（[018](../specs/018-board-visibility.md)）

- コマ（ミープル・キューブ）は CSS の `filter: drop-shadow` で白い縁取りを付ける（画像は描き変えない）。ミープルは全員を白い床の面の上に置き、黒い卓にはみ出させない。大小の切り替えは CSS の `:has()` だけで行う。
- 自分の領域は、名前 → トークン → 手札 → 自我・獲得した目標 → 自己構成済みの順（DOM の順）。手札は左詰めで、`xl`・`wide` では盤面の右の列に置く。手札のボタンはレールの見出しの右端（出入りで手札を動かさない）。
- 大きさの変数はすべて `ui/Layout.js` が `:root` に入れる。`xl`・`wide` の手札の幅は枚数と見える高さで決まる（`layout-math.js` の `handCardWidth`）。手札の枚数が変わる処理を足したら、増やすときはカードを動かす前に、減らすときは動かした後に伝わることを確かめる。
- 右の列の高さに効くもの（名前・トークン・レール）を変えたら、`HAND_FIXED_H`・`TOKENS_WRAP_BELOW`・`TOKENS_ROW_H` を実測し直す。

## 使わないもの

- 白い角丸の箱、影の浮き、丸い札。`border-radius` は 3 px まで（部品〔カード・コマ・トークン・BGA 標準のボタン・ツールチップ〕だけが超えてよい。検査 8）。
- `#ir-root` とパネルの中の `position: fixed` / `sticky`、浮いたボタン（bga-jump-to は廃止済み。検査 2）。
- **幅を指定しない自作の `button`。** BGA の共通の CSS は `button` を親の幅いっぱい（`width: 100%`）にするので、`width` と `height` を必ず書く（016 B-9。プレビューの `preview.css` が同じ決まりをまねている）。
- 独自の見た目のボタン。ボタンは BGA 標準（`addActionButton`）だけで、`ui/buttons.js` の `addButton` を通す。
- **BGA の `addActionButton` の params に値が `undefined` のキーを入れること**（`classes: cond ? 'x' : undefined` など）。本物の BGA は `classes` を `split` して TypeError になり、描画が止まる。条件で付けるキーは `...(cond ? { classes: 'x' } : {})` にするか、`ui/buttons.js` の `definedParams()` を通す。プレビューの代用品も `undefined` のキーで例外にする。
- **状態クラス（`ActionState`・`MoveState` の派生）で `render()` を上書きすること。** `render()` は描画の例外の保護（`states/render-guard.js` の `runGuarded`）の入口で、上書きすると例外で画面が止まり、理由も `Reload the screen` も出ない。描き直しの本体は `renderAll()` に書く。`tests/js/render-guard.test.mjs` が検出する。
- `title` 属性（ツールチップは `ui/Tips.js`。検査 4）。記号の文字のアイコン（✓ ★ ◀ ▶ × など）。アイコンは SVG かスプライト。
- 点滅・ループするアニメーション。ホバーでの持ち上げ。
- 12 px 未満の文字（**例外: カードの面に重ねた文字 `.ir-face-layer` の中**。紙のカードと同じ縮尺で幅に比例し、全文はツールチップで 12 px 以上。ただし床の数字 `.ir-fl-n` と精神の `×N` は例外にしない）。32 × 32 px 未満の押せる要素。
- 入れ子のスクロール。
- 色だけで意味を伝えること（選べる / 選択中 / 選べない / 対象は、輪郭の太さ・印・破線でも区別する）。
- 翻訳文を断片から組み立てること。`_()` の引数は文のリテラルにし、数値や名前は `${name}` で差し込む。`_()` は `setup` 以降に呼ぶ（モジュールの読み込み時に呼ばない）。語尾の `(s)` は使わない。

## 操作のクラス

カード・部屋・トークン・精神カード・目標に、同じ意味で使う（011 §5。`cards/selection.js` が 1 か所で付け外しし、状態を出るとき全部外す）。

| クラス | 意味 |
| --- | --- |
| `ir-can` | 選べる |
| `ir-picked` | 選択中 |
| `ir-off` | 今は選べない（押すと理由をメッセージで出す。無反応にしない。同じ文は 2 秒以内に繰り返さない） |
| `ir-subject` | 効果の発生源・問いの対象 |

bga-cards の既定の選択の見た目（オレンジの破線、持ち上げ）は出さない。

## カードの面の層（012・014）

- 想い出・床・自我・目標・精神のカードの画像は**文字なし**（原稿から日本語だけを消したもの。`npm run build:card-faces`。生成は手元だけ）。名前・数字・アイコンの式は、`paintCardFace`（唯一の入口）が重ねる層 `.ir-face-layer` が出す。**画像に文字を焼かない。** 裏向きのカードと表以外のキーには層を作らない。キーが変わったら必ず作り直し、古い層を残さない（bga-cards は要素を使い回す）。
- 層の位置は `cards/card-regions.js`（`npm run build:card-regions` が `scripts/card-faces/data/` から生成するコミット物）の %。大きさは `cqw`（カードの幅に比例）。`pointer-events: none`。
- **効果は文でなくアイコンの式**（014）。式は `ui/effect-formulas.js` に書き、部品は `ui/effect-icons.js`。式は幅に合わせて `fitFormula` が収める。名前は 1 行（`fitText` が文字の幅を測って縮める）。全文は `texts.js` の `_()` で、ツールチップに出す。
- 面の英語の書体は **EB Garamond**（OFL。`src/fonts/` の woff2 を BGA が自動で読み込む。外部から読まない。生成は `npm run build:fonts`）。効果の式の数字 `.ir-fx-t` だけゴシック。日本語は明朝系に落とす（書体は同梱しない）。名前の幅は書体の読み込み後に測り（`loadFaceFonts`）、終わったら層を 1 回作り直す。プレビューには BGA の自動読み込みをまねた `@font-face` が `scripts/preview/*.css` にある（ゲームの CSS には書かない）。仕様書 015 §5。
- 数字を結晶・塊に重ねるときは、箱の中心でなく**本体の重心**に置く（`measured.json` の `crystalC`・`blobC`・`_icons`。015 §3）。部屋の想い出カードは床の面の台座に実物の大きさで合わせる（`floorSlot`。015 §1）。
- 画面に出るカードの英語名は、想い出カード 99 枚とも 1 行（014 §7）。新しい名前は `texts.js` と PHP の素材に同じ文字列で足す（client と server で一致させる）。
- キャプション（カードの下の英語名）はプレイヤー設定 `Card captions`（`gamepreferences.jsonc` の 100）。既定は Off。On のとき 2 行まで折り返す。

## アイコン

- **アイコンの式（014）の新しい部品は、等倍（DPR 1）の 18 px で見て読めるものだけ**にする。原稿（`icons.ai`）の絵を切り出して使い、図案を描き変えない。足りない分は単純な図形（SVG）で足す。
- 小さく縮めると線が欠ける絵は、2 通りに分ける。(1) 単純な絵（歯車・稲妻・砂時計・手・∞・矢印・山札・場札・足跡＋扉・人格）は、`npm run build:card-faces -- --vectors-js src/modules/js/ui/icon-vectors.js` が原稿の描画命令から作るベクター（`ui/icon-vectors.js`。生成物）のインライン SVG にする。(2) 複雑な絵（鍵・錠前・筆・脳・エネルギー・スコア・トークン）は、小さい版と大きい版（キー + `_l`）のスプライトを持ち、CSS が表示の大きさ × devicePixelRatio に近いほうを選ぶ。
- アイコンの記法は `{light}` など（名前は `ui/icon-names.js`）。文字の中では `renderText`、ステータスバー・ログでは `iconHtmlOf` / `textToHtml` を通す。ステータスバーの「数 + 鍵」の組は、改行で離さない（`.ir-nowrap`）。
- ログの整形（`ui/log-format.js`）がログ文の外で読む引数は、BGA が履歴のログ（読み込み直した後）で落とす。読む引数を増やしたら `Flow/Notice.php` の `LOG_ARGS` にも足す（007 §10.1）。
- スプライトを足したら `npm run build:sprites`（`src/img/` に出る。総量・1 枚の大きさの上限は `npm run lint:assets`）。

## ツールチップ

- ツールチップは `ui/Tips.js` の 1 つの管理役だけ。対象には `data-ir-tip`（カードは `.ir-card` か `data-ir-tip="card:<キー>"`、文字だけは `data-ir-tip="text"` + `data-ir-tip-text`）を付ける。新しい `title` を付けない。
- マウスは約 400 ms のホバー、タッチは長押し（約 500 ms。タップは操作）。位置は `placeTip`（画面内 8 px、ステータスバーの下、対象を覆わない）。
- カードの拡大画像は縦長 300 px・横長 360 px。欄には、**面に無い情報だけ**を出す（全文の効果、想起効果、床アクション、周遊ボーナス、条件・X・得点表、錠前、心光の状態）。面にある名前・数値は欄に出さない（012 §12）。

## 用語と文言

- 用語は [CLAUDE.md](../../CLAUDE.md) の用語表と、英語の対応（Construct / Psychoanalyze / Psychic Light / Omni-Move Key token / Memory card / open cards / Initial Ego / Enhanced Ego / Mind Track / tier など。根拠は [card-texts-review.md](../publishing/card-texts-review.md)）。禁止語は `scripts/lint/check-terms.mjs` が `_()`・`clienttranslate()`・jsonc の英語から見つける（`npm run lint:terms`）。
- UI の英語を足す・変えたら、`npm run build:translations-ja` を流して日本語の案が付くようにする（`scripts/data/translations-ja.json`。抜け・使われなくなった案は `tests/js/translations-ja.test.mjs` が失敗にする）。原文を変えたときは、[translation-changes-013.md](../publishing/translation-changes-013.md) と同じ形で、入れ直しの一覧を `docs/publishing/` に残す。

## 確認の道具と PR の前にやること

UI を変えたら、PR の前に次を実行する（`npm run preview`・`preview:shots` は Chrome が必要。場所は `CHROME_PATH`）。

1. `npm run preview:shots`: 全場面 × 画面の大きさ × ライト / ダークの画像を `scripts/preview/out/` に出し、自動検査（`scripts/preview/checks.mjs`。検査 2〜18。[README](../../scripts/preview/README.md)）を走らせる。**警告 0 を保つ。** 絞り込み: `-- --fixture 4p-late --size 390x844 --theme dark`。`--strict` で警告を失敗にする。ツールチップの検査は `--no-tips` で省ける。
2. 画像を自分で開いて見る（自動検査は見た目の不具合を拾えない。013 の不具合は検査 0 件のまま見つかった）。最低でも 1920x1080・1366x768・768x1024・390x844 の `4p-late`・`4p-move-plan` と、変えた場面。
3. カードの面を変えたら `npm run preview:faces`（`faces.html`。全カードを実物の `paintCardFace` で幅ごとに並べ、はみ出し・アイコンの見かけ・名前の収まりを測る。`--pseudo` で名前を約 40 % 長くする）。
   - 文言・カードの面・ボタンを変えたら、どちらも `--lang ja` を付けて日本語でも見る（017 §D。日本語は `scripts/data/translations-ja.json` と 002 から引く）。英語で収まっても、日本語では幅やアイコンの役割が違う
4. 操作・通知・状態クラスを変えたら `node scripts/preview/bridge/play.mjs --games 2:1:rich,3:2:plain --budget 120`（017 §D。本物の画面と本物のサーバーをつないで遊び、断られる手・行き止まり・読み込み直した画面との違いを探す。Docker が必要）。**問題 0 を保つ。** サーバーに状態を足したら、画面の状態クラスも足す（無いと何も押せない。017 B-1）。
5. `npm run lint`、`npm run test:js`、`npm run test:lint`。PHP を変えたら `npm run test:unit`（Docker）と PHPStan（`composer lint:stan`）。
6. プレビューでは確かめられないこと（BGA の枠の中のステータスバー、bga-cards のアニメーション、ライトテーマ、実機のスマホなど）は、[alpha-studio-check.md](../publishing/alpha-studio-check.md) に足して作者の Studio での確認に回す。確かめていないことを「確認済み」と書かない。
