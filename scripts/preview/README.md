# ローカルのプレビュー環境

BGA Studio に上げなくても、実際のクライアント（`src/modules/js/Game.js` と `src/irevolvethereforeiam.css`）を手元のブラウザで表示し、各画面幅 × ライト・ダークのスクリーンショットを撮るための開発用ツール。BGA へは同期しない（同期の対象は `src/**` だけ。仕様書 010 §11.1）。

## 前提

- `npm ci` 済みであること。スプライト（`src/img/`）はコミット済みなので、事前の生成は不要。
- ネットワークに接続できること。bga-cards と bga-animations を BGA の CDN（`x.boardgamearena.net`）から読み込む。
- スクリーンショットには Google Chrome が必要。場所は環境変数 `CHROME_PATH`（既定 `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`）。ブラウザのダウンロードはしない。
- 固定データを作り直すときだけ Docker が必要（`npm run preview:fixtures`）。

## 使い方

```bash
npm run preview          # サーバーを起動し、開く URL を表示（ポートは PREVIEW_PORT、既定 8765。127.0.0.1 のみ）
npm run preview:shots    # 全場面 × 全サイズ × 2 テーマを撮影（数分かかる）
npm run preview:shots -- --fixture 4p-late --size 1920x1080 --theme dark
npm run preview:fixtures # 固定データを本物のサーバーのコードから作り直す（Docker。dump-fixtures.php と dump-choices.php）
```

- URL の引数: `fixture`（固定データの名前）、`theme`（`light` / `dark`）、`spectator=1`（観戦者）、`animations=1`（アニメーションを有効に。既定は無効）、`touch=0/1`（タッチ端末の扱いを固定）、`captions=0/1`（Card captions。既定は On。011 §7.3）。
- `preview:shots` の引数は `--fixture` / `--size` / `--theme`（いずれもカンマ区切りで複数可）、`--spectator`、`--strict`（警告が 1 件でもあれば失敗にする）、`--captions 0/1`（Card captions を固定。既定は Off）。サイズは 360x780、390x844、768x1024、1024x768、1280x800、1366x768、1440x900、1920x1080、2560x1440。
- 出力は `scripts/preview/out/<fixture>/<W>x<H>-<theme>.png`（見えている範囲）と `...-full.png`（ページ全体）。`out/` は `.gitignore` 済み。
- ページのエラー（`pageerror`、`console.error`、リクエスト失敗、`data-error`）があると一覧を出して終了コード 1 になる。ページの横はみ出し（`scrollWidth > innerWidth`）は別に数えて警告として出す（`--strict` で失敗にする）。読み込みが終わると `<html data-ready="1">` が立つ。
- 画面の大きさ（`--size`）の高さは、デスクトップ幅（980px 以上）ではブラウザのタブ・アドレスバーの約 130px を引いたものを見える高さ（ビューポート）にする（スクリーンショットの高さは `--size` より 130px 低い）。モバイル幅は `--size` のまま。
- 配置の検証: 撮影のたびに、配置（`data-layout`）、環の下端と見える高さ（`xl` / `wide` で `W` が下限 160 より大きいとき、環が収まるか）、盤面の左右の余白 8px、画面の外へはみ出す要素を数えて出力する（警告のみ。010 §11.1）。
- 操作の記録: `performAction` は `console.log` され、`window.__irActions` に積まれる。

## 書体（仕様書 015 §5）

カードの面の英語は EB Garamond（`src/fonts/`）。BGA は `fonts` ディレクトリの書体を自動で読み込むが、ローカルのプレビューにはその仕組みが無いので、`preview.css`・`faces.css` の先頭に同じ対応の `@font-face` を置いてある（ゲームの CSS には書かない）。`serve.mjs` は woff2 を配信する。名前の測りは書体の読み込みを待つ（`faceFontsLoaded()`）。

## 効果の式の一覧（`faces.html`。仕様書 014）

カードの面ができるまでの、全カードの効果の式の一覧。`npm run preview` で起動して `/scripts/preview/faces.html` を開く（引数: `w`・`lw`・`fw` = 想い出・横長・床の幅 px、`only` = icons / mem / land / floor、`from`・`count` = 想い出カードの範囲）。想い出カードは幅 99・128・176 px の紙の面の大きさ（想起効果の欄はベージュ）、横長カードは 118・160 px の欄の大きさ、床は 150・89 px で並べ、はみ出し・アイコンの高さ・数字の大きさ・名前の 1 行の収まりを測って警告を出す。

```bash
npm run preview:faces                    # 等倍（DPR 1）と 2 倍で撮影。scripts/preview/out/faces/<part>-dpr<1|2>.png。警告があれば一覧を出す
npm run preview:faces -- --dpr 1 --part mem --strict
```

- 原稿の絵の部品（歯車・稲妻・足跡・筆など。別の担当が `icons.ai` から UI スプライトへ切り出している最中）は、まだ UI スプライトに無いので、試作 `build/design-notes/mock/i/*.png`（Git 管理外）を `out/mock-icons/` に写して代用する（`prepare-faces-placeholders.mjs`。試作が無ければ空のまま）。UI スプライトに入ったら `faces.js` の `MOCK` を外す。

## 画面とサーバーをつないで遊ぶ検査（`bridge/`）

本物の画面（`src/modules/js`）と本物のサーバー（`src/modules/php`、SQLite）をつなぎ、ヘッドレス Chrome で画面をでたらめに押して遊ぶ。Docker（`ir-test-php`）と Google Chrome が要る。

```bash
node scripts/preview/bridge/play.mjs --games 2:1:plain,3:2:rich --budget 70
```

- `--games`: `人数:種:plain|rich[:配置]` のカンマ区切り。`rich` は `tests/Support/SelfPlay/RichScenario.php` の場面を注入する。
- `--budget`（秒、既定 60）と `--requests`（1 ゲームのリクエスト数の上限）で打ち切る。長い検査は種を変えて何回かに分ける。コンテナは 1 回の実行に 1 つ。
- `--auto 0.3`: その割合の手を、画面を押さずに乱数の打ち手（サーバー側）に進めさせる（終盤まで早く進む）。`--screens one`: 画面を 1 席だけにする（既定は全席）。
- `--patch 差し替え.json`: `[{"path": "/src/modules/js/…", "search": "…", "replace": "…"}]` を、ファイルを書き換えずに配るときに当てる。見つかった不具合をいったん塞いで先を調べるときや、検査が検出することをわざと壊して確かめるときに使う。
- `--out`（既定 `scripts/preview/out/bridge`）: `run-N.json`（実行ごと）、`total.json`（同じ出力先の通算）、問題の画面の撮影。
- 見つけるもの: `rejected`（画面が押させた手をサーバーが拒否）、`dead-end`（押すものが無い、60 回押しても要求にならない。後者は乱数の打ち手の偏りのこともあるので例を読む）、`diff-board` / `diff-bar`（通知を順に当てた画面と読み込み直した画面の違い。`diff-kept-board` は状態に入り直さなかった画面の盤面）、`page-error`、`bad-text`（`undefined`・`NaN` などの文字）、`covered`（押すものが別の要素に隠れている）、`server`。
- 比べないもの: 自己構成済みと獲得した目標の並び、bga-cards が内部で置くクラスと `data-empty`（山札・捨札は比べる）、状態に入り直していない画面の選択の印・タイトル・ボタン。ツールチップの本体は開かないので比べない。
- BGA の代わりをする部分: `tests/Support/Bridge/BridgeServer.php`（引数の型の変換、手番の確認、拒否のときの巻き戻し、`_private` の振り分け）、`fake-bga.js`、`bridge/bridge.js`（状態の切り替え）。`onUpdateActionButtons`、ログの描画、アニメーション、通知と `performAction` の返事の順の入れ替わりは試さない。

## 固定データ

`fixtures/*.json` は `{ preview, gamedatas }`。`gamedatas` は `getAllDatas` と同じ形、`preview` は自分の ID、入る状態（名前・args・自分がアクティブか）、`steps`（状態に入った後の操作。`{ click: セレクター }`）、`replay`（`setup` の後に呼ぶ `notif_*`）を持つ。`catalog.json` は全場面で共通の `gamedatas.catalog`。

**手書きではなく、本物のサーバーのコードから生成する。** `npm run preview:fixtures`（`scripts/preview/dump-fixtures.sh`）が Docker の PHP で `scripts/preview/dump-fixtures.php` を動かし、`tests/Support/PreviewRig.php`（SQLite 上に本物の `GameSetup` でゲームを作り、本番の `Game` と同じ組み立ての `PublicView`・`MovePhase`・`TurnKit` を持つ）の状態をリポジトリ経由で書き換えて場面を作る。`gamedatas` は `PublicView::allDatas`、状態の args は各状態クラスの `getArgs` と同じ関数（`MovePhase::planningData`、`ConstructPhase::args`、`ComposeAction::args`、`AnalysisAction::args`、`ChoiceFlow::args` など）の出力。サーバーの形を変えたら、再生成して差分を見る。

| 名前 | 内容 |
| --- | --- |
| `2p-setup` | 2 人、初期自我のドラフト（`SetupEgoPick`） |
| `2p-setup-place` | 2 人、人格の配置（`SetupMeeplePlace`） |
| `4p-early` | 4 人、1 ターン目の移動の開始（`Move`、手札 5 枚、経路なし） |
| `4p-move-plan` | 4 人、移動の計画中（`steps` で部屋 2・3・4 を順に選ぶ） |
| `4p-recall` | 4 人、想起中（`EffectChoice`。場札から選ぶ） |
| `4p-construct` | 4 人、自己構成フェイズ（`Construct`、トークンあり） |
| `4p-compose-pay` | 4 人、自己構成の支払い（`Compose`。`steps` で自己構成するカードと捨てる手札を 1 枚ずつ選ぶ） |
| `4p-analysis` | 4 人、精神分析（`Analysis`。第一階層の 2 択） |
| `4p-late` | 4 人、終盤（手札 8 枚、自己構成済み 11 枚、強化自我、目標を獲得済み） |
| `4p-late-hand9` | `4p-late` で手札 9 枚（`HandLimitDiscard`） |
| `3p-mid` | 3 人、中盤。自分は手番ではない（他の人の自己構成フェイズを待つ） |
| `4p-end` | 4 人、ゲーム終了（`GameEnd`。断片の結集） |
| `4p-end-deckout` | 4 人、ゲーム終了（山札切れで全員敗北。016 B-13） |
| `4p-move-token` | 4 人、移動の計画で心光と万能移動鍵を選んだ状態（個数の札。016 B-9） |
| `4p-under` | 4 人、床カードの下のカード（I04。部屋 1・2・5・10。部屋 2 は想起中の表向き、部屋 1 はミープル 4 つ） |
| `4p-analysis-convert` | 4 人、今は払えないが手札を心光に変えれば払える精神分析（016 A-12） |
| `4p-analysis-convert-one` | 同上で、進み先が 1 つ（第二階層）だけの場面。手札は知恵の鍵 3 枚・心光 2（016 B-15） |

### 効果の選択の場面（`dump-choices.php`。仕様書 016 §B）

効果の選択（71）・床アクションの選択（51）・自己構成（61）の見え方を、選択の種類ごとに確かめる場面。作り方は上の固定データと同じ（共通の部品は `fixture-helpers.php`）。`c14`〜`c16` は「もう一度」と、待つ人・選ぶ人の画面。

| 名前 | 内容 |
| --- | --- |
| `c01-confirm-m071` | 効果を使うかの確認（M071） |
| `c02-swapcards` / `c03-swapfloors` / `c04-warp` | ターン開始時の部屋の想い出カード・床カードの入れ替え、ワープ |
| `c05-entrepreneur` / `c06-order` | 起業家の入れ替え、同時に誘発した効果の順序 |
| `c07-ego` / `c08-spirit` | 強化自我の選択、効果で進む精神カード |
| `c09`〜`c13` | 想起効果（捨てて心光、手札と場札の交換、同じエネルギーの交換、次の部屋へ移動、場札を取る） |
| `c14-again` | 想起効果をもう一度使うか（M062） |
| `c15-other-waiting` / `c16-other-chooses` | 他の人の選択を待つ画面、手番でない人が選ぶ画面 |
| `c17-discard` | 床アクションの捨て札 |
| `c18`〜`c20` | 床アクションの選択（分岐・代替） |
| `c21`〜`c24` | 自己構成（建築家、追加の支払い、横向き、エネルギー不要） |

## 自動検査（`checks.mjs`。仕様書 011 §9.2）

撮影のたびにブラウザの中で実行し、警告として集計する（`--strict` で失敗にする。CI には入れない）。`window.__irMessages`（`bga.dialogs.showMessage` の代用が積む `{ message, type }`）は、検査 9 が使う。

| # | 検査 |
| --- | --- |
| 2 | `#ir-root` とパネル（`.ir-pp`）の中に `position: fixed` / `sticky` の要素がない |
| 3 | 押せる要素（`button`・`[role="button"]`・`.ir-can`・`.ir-token-pick`・パネルの移動ボタン）が 32 × 32px 以上 |
| 4 | `#ir-root` とパネルの中に `title` 属性がない |
| 5 | テキストを持つ要素の文字が 12px 以上（`#ir-root`・パネル・ツールチップ） |
| 6 | 実際にスクロールする入れ子の要素が `#ir-root` の中にない |
| 7 | 代表の対象（手札・自己構成済み・部屋の床・部屋の裏向き・場札・精神・目標・自我・強化自我の山・トークン・パネルの項目・山札の枚数・スコア・キューブ）にマウスを乗せる（幅 980px 以上）か、タップ・長押しする（980px 未満。CDP の `Input.dispatchTouchEvent`）。出たツールチップが画面内（端から 8px）・ステータスバーの下・対象を覆わない・画像が卓の同じカードの 1.25 倍以上。Esc で閉じる。最初のテーマだけで測る（`--no-tips` で省く。`--tip-shots` で出した状態を `<サイズ>-<テーマ>-tip-<対象>.png` に撮る） |
| 8 | 角丸 3px を超える要素（`::before` / `::after` を含む）は、許可した部品（トークン・心光・キューブ・コマの画像、手札のレールの BGA 標準のボタン。`checks.mjs` の定数）だけ |
| 9 | `ir-off`（今は選べない）の要素（部屋・カード・トークンの種類ごとに 1 つ）を押すと `window.__irMessages` が増える（無反応でない。同じ文は 2 秒以内に出さないので、増えないときは直前が同じ文のときだけ許す）。メッセージが出ている画面を `<サイズ>-<テーマ>-blocked.png` に撮る |
| 10 | 表示中の英語名（`.ir-caption`。Card captions が On のとき）が、他の表示中の文字の要素（レールのラベル・見出し・注記・他の英語名）やカードと交差しない（U-20）。自分のカードの中は除く |
| 11 | アイコン（鍵・錠前・床アクション・エネルギー・スコア・トークン・パネルの手札）の見かけの高さが 18px 以上（013 §3.1。切り詰めたスプライトは枠の 54/56、スコアは 60/64 を掛けて測る） |
| 12 | `.ir-pp-item` の中で、アイコンと値の矩形が交わらない（013 §3.1） |
| 13 | 部屋の扉が床カードの下半分（上端から 50% より下）を覆わない（013 §3.3） |
| 14 | 表のカードに面の層があり、裏向きのカードには無い。名前が 1 行に収まる（012 §10.2・015 §5.4） |
| 15 | ミープル（大＝左右 1 人ずつと、小＝4 人の組を仮に置いて測る。部屋の実際のミープルは一時的に外す）が、錠前のアイコン・表向きの想い出カード・床の名前と数字・ほかのミープルと重ならず、面積の 9 割以上が床の面の上にある。裏向きの想い出カードには重なってよい（018 §A） |
| 16 | 部屋の裏向きカードの錠前のアイコンが、印刷の錠前（カードの上から 58.7〜69.7%、レベル 2 はさらに 72.2〜83.2%）を 0.5px 以上の余裕で覆う。数がレベルと等しい。箱の上下に収まり、祖先に mask-image がない（015 §8.4） |
| 17 | 選んだ個数の札（押すと 1 つ戻す）の押せる範囲が、トークンの絵の上から 65% にかからない（016 B-18） |
| 18 | `xl`・`wide` で、手札が 6 枚以下（幅 1440 以上・見える高さ 770 以上の画面では 8 枚以下）のとき、手札のカードが全部、スクロールしない画面の高さに収まる（018 §D） |
| 19 | 盤面の上に高さ 100px の帯を置いて読み込み、帯を消すと手札の幅（`--ir-wh`）が帯なしと同じになる。帯をもう一度出しても変わらない。`4p-early` の 1440×900 の 1 場面だけで測る（両方が撮影の対象のときだけ。018 §C-4） |

## BGA の画面との違い

模している範囲: 上のトップバー（ダミー）、ステータスバー（`#page-title` の中に `#pagemaintitletext` と `#generalactions`。タイトルとボタン。青・赤・白枠・灰の 4 色。`statusBar.addActionButton` の `destination`・`title` に対応し、`HTMLButtonElement` を返す）、`bga.dialogs.showMessage` の代用（画面の上に白い箱を 3 秒出し、`window.__irMessages` に積む。`error` は赤）、BGA のフッター（`#pv-footer`、高さ 200px）、ゲーム領域（`#game_play_area`）、プレイヤーパネル（デスクトップは右に幅 260px の列、モバイルは 2 列の格子をゲーム領域の上）、標準のスコア欄 `#player_score_<id>`。`body` の `id="ebd-body"`、`desktop_version` / `mobile_version`、`touch-device` / `notouch-device`、`html[data-theme]`、`html` の木目風の背景。

違い・模していない点:

- モバイルの境目は `MOBILE_MAX_WIDTH = 980`（`preview.js` と `shoot.mjs` の定数）。BGA の実際の境目は未確認。
- トップバー・ステータスバーは画面の上に貼り付ける（sticky）。ただし BGA の実物がステータスバーを貼り付けるかは公式の文書に書かれておらず【未確認】、Studio で確かめる（011 §9.1）。`removeActionButtons()` は `destination` に置いたボタンを外さない（実物の挙動が未確認なので、悪い側に寄せている）。ボタンやパネルの寸法・フォント・色は目安で、BGA の実物と一致しない。`Wc` と `Hv`（ゲーム領域の実測値）は Studio で確かめる（010 §11.2）。
- パネルの中身は `Game.js` が入れた要素だけ（BGA のアバター、時計、ログ、ツールチップの実物などは無い。bga-jump-to は 011 で廃止したので読み込まない）。
- ステータスバーの `setTitle` は、`args` の値を HTML のまま文に差し込む（カード名の `span.ir-log-card`・鍵のアイコンを渡す。011 §3.2・§3.4）。BGA の実物が `args` の HTML をそのまま描くかは公式の文書に書かれておらず【未確認】なので、`ui/status-title.js` の `setTitleHtml` が、エスケープされていたら HTML に戻す保険を持つ。Studio で確かめる。
- 翻訳（`_()`）は原文をそのまま返す。ログ、通知、手番の進行、サーバー側の処理は無い。ステータスバーのタイトルは、状態クラスが `setTitle` した文だけ（BGA が状態の説明から出す初期の文は無い）。
- 画像・ライブラリは手元の `src/img/` と CDN の最新（1.x）を使う。
