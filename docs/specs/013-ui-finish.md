# 013: UI の仕上げ（審査前の 2 回目の点検で見つかった点の修正）

| 項目 | 内容 |
| --- | --- |
| ステータス | Approved（実装済み。作者の Studio での確認待ち） |
| 対応タスク | T-013 |
| 作成日 | 2026-12-14 |
| 関連仕様書 | 011（UI の再設計。本書はその上に積む）、010（Public Alpha 審査に向けた UI の見直し。作者決定を維持する）、009（UI・アセット設計）、012（英語のカード面。別の仕様書。本書は参照だけ）、006（状態遷移）、004（lint）。姉妹 PROJECT EDGEWORTH の `docs/development/ui-conventions.md`・仕様書 014・`scripts/lint/check-studio.mjs` |

## 目的

姉妹 PROJECT EDGEWORTH は 2026-11-27 の BGA Public Alpha 審査で UI を全面的に差し戻された。審査は「個別の見た目の修正ではなく、ガイドラインを 1 つの UX の体系として当てはめ直す」ことを求めている。このゲームは 011（U-17〜U-20）で先回りして直し、自動検査（プレビューの `checks.mjs`）は 0 件になった。しかし 2026-12-14 に、審査者の目で `main`（`158f5d8`）の画面を撮り直して見ると、**自動検査に掛からない見た目の不具合と構造の問題**が残っていた（鍵のアイコンが点になっている、扉のカードが部屋名を隠す、1920 幅でページが 3700px になる、など）。本書はそれらを画像で確かめ、原因をコードで特定し、直し方を決める。

審査の 7 つの指摘と、011 の作者決定（010 の未確定事項 No.1〜10 を含む）は維持する。変えるときは理由を書く。

## スコープ

- 対象: 見た目の不具合（アイコン・枚数の札・部屋の扉・使用済み・ステータスバーの文）、用語の統一、描画の保護と Studio の検査、配置（xl・wide のプレイヤーの領域、手札の大きさ、中央の列）、自己構成済みカード・目標・自我の注記、画面の点検で見つけた点（L）、実装の分け方（V-1〜V-3）、ドキュメントの整備。
- 対象外:
  - ルール（001。ルールの不明点は出ていない）。サーバー（PHP）の変更は **文字列（用語。§3.9）だけ**。ルール・通信の形・通知の引数は変えない。
  - カードの面に英語の文字を重ねること、カード名のキャプションの既定、ツールチップの欄の中身は **012** で扱う。本書は参照するだけで、012 と食い違うときは 012 を正とする。
  - カード画像そのもの・メタ画像・背景（011 のまま）。ツールチップの仕組み（011 §6。本書はアイコンの大きさだけを直す）。
  - 009・010・011 の本文の書き換え。実装 PR の最後（V-3）で、変更した箇所に「（013 で変更: …）」を添える。

## 原則: 核となる情報はホバーなしで読める（作者の指示 2026-12-14）

作者の指示（床の「コスト -1」「+3 ドロー」などが見えづらい。ホバーせずに見やすい大きさにしてよい）を、本書の最初の原則にする。**核となる情報は、ツールチップ・長押し・拡大をしなくても読める大きさで見せる。** 核となる情報とは、床アクションのアイコンと数字、周遊ボーナス、移動コストの錠前、鍵、エネルギー、自己構成スコア、効果文を指す。

| 種類 | 見かけの下限（全配置） | 検査 |
| --- | --- | --- |
| 数字（コスト・エネルギー・スコア・枚数・床アクションの数値） | 高さ（フォントの大きさ）12px 以上。目標は 14px | `checks.mjs` 検査 5（12px 未満の文字）に、カードの面に重ねる数字（012）も含める |
| アイコン（鍵・錠前・床アクション・周遊ボーナス・エネルギー・スコア・トークン） | 見かけの高さ 18px 以上（絵そのものの高さ。枠の余白を含めない） | 新検査（§3.1）。スプライトの絵の外接矩形で見かけを測る |
| 効果文 | 012 が決める（カード幅の約 6% の文字）。013 は手札の幅を大きくして（§3.5）、読める大きさに近づける | 012 |

- 床カード・扉の面（012 が下半分に床アクションを大きく出す）に必要な場所を、013 が空ける: **扉が床カードの下半分（上端から 50% より下）を一切覆わない**（§3.3）。下半分の見かけの高さを配置ごとに数値化する（§3.3 の表）。
- 紙の印刷のままでは足りない場所（床のアクションの数字は印刷が小さい。W = 160 で床アクションのアイコン約 19px、「+3」の数字の高さ約 4px【計算】）は、012 が面に重ねる。013 は、**重ねる先の枠（下半分）の大きさ**と、環の大きさ W を保証する。
- narrow（390px）は W = 89 で下半分が 32px。アイコン 18px と数字 12px を横に並べて収める（012 の配置の条件。013 は 32px を渡す）。
- 受け入れ条件と自動検査に入れる（§3.1・受け入れ条件）。

## 記法と調査の前提

- **【確認】** は画像・コード・公式文書で確認した事実、**【実測】** は本タスクで測った値、**【計算】** は定数からの算術、**【提案】** は本書の提案（数値は実装時のプレビューで調整してよい基準値）、**【推定】** は実測できず推定した値、**【未確認】** は確認できなかった事項。コードの事実は `ファイル:行`（2026-12-14 の `main`、`158f5d8`。パスは `src/` からの相対）。
- 画像は `scripts/preview/out/<場面>/<WxH>-dark*.png`（Git 管理外。2026-12-14 に `158f5d8` で撮影）。以降は `4p-late/1920x1080-dark` のように「場面/大きさ」で書く。試作の画像は `build/design-notes/ui/`（Git 管理外。§10）。
- 見える高さ `Hv` と `Wc` は 010 §3.4 と同じ【推定】値を使う（1920×1080 は Wc = 1630、Hv = 810。BGA 実物は Studio で測り直す。【未確認】）。

## 審査の指摘（011 の R1〜R7）と本書の対応

| # | 指摘の要約 | 本書で足りないと見た点 | 本書の節 |
| --- | --- | --- | --- |
| R1 | 全体の構造。卓上のゲームに見えること | 中央の列が散らばる（H）、プレイヤーの領域がページを縦に伸ばす（D） | §3.7、§3.5 |
| R2 | ツールチップ（読める・画面内・部品を隠さない） | ツールチップの中の鍵・錠前のアイコンが点（A） | §3.1 |
| R3 | 上部の案内の重複を減らす | ステータスバーの文が分かりにくい（J） | §3.6 |
| R4 | プレイヤーの領域の階層。標準のパネルに収める | パネルの鍵・手札のアイコンが読めない（A）、xl の右の列に全員を積む（D） | §3.1、§3.5 |
| R5 | 見た目の一貫性と部品の読みやすさ（カードの文字が小さい） | 手札が小さい（E）、枚数の札・扉・使用済み（B・C・G）、用語の不統一（I） | §3.2〜§3.4、§3.6、§3.9 |
| R6 | 浮いた操作・レスポンシブ・入れ子のスクロールなし | 狭い画面の読みやすさ（L） | §3.5、§3.10 |
| R7 | 操作を強調と反応で伝える | 使用済みと選べないの区別（G） | §3.4 |

## 見つけた点の表

「画像」は根拠の画像、「原因」はコード上の原因、「指摘」は審査の指摘（R1〜R7）と BGA ガイドラインの節。

| ID | 点 | 画像 | 原因（`ファイル:行`） | 指摘 | 本書の節 |
| --- | --- | --- | --- | --- | --- |
| A | プレイヤーパネルの鍵のアイコンが幅 4px 程度の点。手札の枚数のアイコンが数字に重なる。ステータスバー（「Need: 2 [鍵]」）とツールチップ（Keys・Energy・Tour bonus・Move cost）の鍵・錠前も極小 | `4p-late/390x844-dark`、`4p-late/1920x1080-dark`（右上のパネル）、`4p-move-plan/1920x1080-dark`（ステータスバー）、`4p-late/1920x1080-dark-tip-room-floor` | スプライトの鍵・錠前の枠は余白が大きい。`key_wisdom` の枠 51×64px のうち鍵の絵は 14×27px（高さの 42%）で、パネルは枠の高さを 14px にする（`irevolvethereforeiam.css:1208-1212`）ので、鍵の絵は高さ 6px・幅 3px になる。`ui/sprites.js:330-336` の枠が、画像の余白ごと切り出している。英語本文のアイコン `.ir-i`（`css:1275-1280`、高さ 1.6em ≒ 22px）も同じ枠なので、鍵は高さ 9px。手札のアイコン `.ir-hand-icon`（`css:605-613`、`:1214-1217`）は幅 10px だが、重ねの線（`box-shadow: 3px -3px 0 0`）が右へ 3px はみ出して数字に被る | R4・R5、A.3、A.5、E.1 | §3.1 |
| B | 山札・捨札の枚数の札がカードの下端からはみ出し、すぐ下の部屋のカードに被る。半透明で読みにくい。空の捨札が灰色の板。レベル・山札/捨札の区別が分からない | `4p-late/1920x1080-dark`、`4p-late/1366x768-dark`、`4p-compose-pay/1366x768-dark`（空の捨札 2 つ） | bga-cards の Deck の counter を `position: 'bottom'`（`board/CommonArea.js:23`）で付けるため、札がカードの外の下に出る。札の背景 `--ir-tag-bg` は黒 55%（`css:1156-1164`）。空の Deck の灰色の面は bga-cards の既定の見た目【未確認。実装時に要素を調べる】。山札と捨札は `labelPile` のアクセシブルな名前だけ（`board/CommonArea.js:180-204`）で、見た目の区別がない | R5、A.5 | §3.2 |
| C | 部屋の裏向きカード（扉）が床カードの部屋名（DEMETER など）に被り、読めない | `4p-late/1920x1080-dark`、`4p-late/1366x768-dark`（DEMETER・POSEIDON の上端） | 扉の幅は 0.5 W、はみ出しは 0.3 W（`ui/layout-math.js:139`、`ui/Layout.js:55`、`css:266-274`）、高さは 0.696 W。部屋の高さは床 0.7175 W + 0.3 W なので、扉は床の上 55%（0.396 W）に重なる。床カードの部屋名の字の上端は床の高さの 55.3%（原画 723px 中 400px。`data/cards/floor/F1.png` で測った）で、扉の下端と接する。扉の影（`css:1234-1239` の `.ir-card` の `box-shadow`）が文字の上端を暗くする | R5、A.5 | §3.3 |
| D | xl（1920 幅）で右の列に全員の領域を縦に積むため、ページが 3700px になり、環の下の左側が大きな空白。wide（1366 幅）では自分と他プレイヤーが半分ずつで階層がない | `4p-late/1920x1080-dark-full`（高さ 3766px、左下に約 1000×2800px の空白）、`4p-late/1366x768-dark-full`（自分と Ren が同じ大きさで横並び） | xl は `.ir-players` を右の列に縦に積む（`css:159-165`、`:411-423`）。wide は全員が同じ内容の幅 P_w（`css:436-439`）で `flex-wrap`（`:411-423`）。自分の領域だけを広くする規則がない | R1・R4、A.1、C.4 | §3.5 |
| E | 手札のカードが小さい（104〜128px）。012 で英語の文字を面に重ねると、文字はカード幅の約 6%（128px で約 8px、176px で約 10.6px） | `4p-late/1920x1080-dark`（手札は 128px）、`4p-late/1366x768-dark-full`（104px） | 手札・自己構成済み・自己構成済みの下のカードが同じ `--ir-wp`（`css:912-930` の `.ir-stock-mp`。`ui/layout-math.js:128-133`）。手札だけを大きくする経路がない | R5、A.5 | §3.5 |
| F | 英語名のキャプションが「No.41 End of B…」と切れる。目標カードの下の名前と「Now: X = 3 → 3 pts」が切れる・意味が分かりにくい | `4p-late/1920x1080-dark`（場札・目標の下） | `.ir-caption` は 1 行・`text-overflow: ellipsis`（`css:978-994`）。目標の注記 `.ir-goal-badge`（`css:1167-1178`）は「Now: X = 3 → 3 pts」で、X が何か分からない。「Level 2 Compos…」は 1 行に収まらない | R5 | §3.8（キャプションの既定は 012） |
| G | 使用済みの自己構成済みカードが黒く塗られ、「Used」の帯が面の中央を隠して、何のカードか読めない | `4p-late/1920x1080-dark-full`、`4p-late/1366x768-dark-full` | `.ir-card.ir-tapped` は `grayscale(1) brightness(0.7)` と `opacity: 0.6`（`css:753-758`）で、暗い卓の上で絵も文字も沈む。`.ir-used-band`（`css:760-772`）は `bottom: 40%` で面の中央にかかる | R5・R7、C.2、E.1 | §3.4 |
| H | 中央の列（精神トラック・強化自我の山・目標）が散らばる。強化自我の山だけが離れた右上、目標が 3＋2 で段違い、獲得済みの空き枠の破線、トラックの段の間の隙間 | `4p-late/1920x1080-dark`、`4p-late/1366x768-dark`、`4p-analysis/1366x768-dark` | `.ir-common-spirit` は `flex` の横並びで、強化自我の山は `align-items: flex-start`（上端）（`css:359-364`）。トラックの段は `gap: var(--ir-gap)`（`:377-388`）で上下に 8px の隙間。目標は `flex-wrap`（`:390-398`）で幅 `3c + 2g` に折り返す（`:366-369`） | R1、A.1 | §3.7 |
| I | 用語がばらばら（compose / composed / composition、analyze / analysis、spirit card、corridor、goal / objective、inner light、wild move key、persona / personality、`card(s)`） | `4p-late/1920x1080-dark`（"may compose or analyze"、"Level 2 Compose…Goal"）、`4p-recall/390x844-dark`（"1 open card(s)"） | client・server の文字列。一覧は §3.9 | R5、D.1 | §3.9 |
| J | ステータスバーの文が分かりにくい（「Locks: 0 / 4. Need: 2 2」） | `4p-move-plan/1920x1080-dark` | `states/payment-ui.js:66-79` の `statusText` が `Locks: ${paid} / ${total}. Need: ${keys}` をつなぐ。「Need」の鍵は A のとおり極小の絵なので「2 ↑ 2 ↑」に見える。何の錠前か・何をすればよいかが 1 文で分からない | R3・R7、A.2 | §3.6 |
| K | 本物の BGA でだけ起きる不具合の型の予防。(N-14) `addActionButton` の params に値 `undefined` のキーを渡すと TypeError で描画が止まる。(N-15) 描画の途中の例外で画面が止まる。(studio lint) Studio のコード検査が文字列照合で拾う語 | — | (N-14) **該当あり**: `tooltip: cond ? undefined : …` が 14 か所（`states/TurnStates.js:23,34,41`、`ComposeState.js:221`、`AnalysisState.js:106,193`、`ChoiceState.js:91,220,231,341`、`SetupStates.js:46,87`）。`classes` を渡す箇所はない。プレビューの `addActionButton`（`scripts/preview/preview.js:111-`）は undefined を許す。(N-15) `ActionState.render`（`states/ActionState.js:122-137`）は例外の保護がない。`MoveState` も独立の描画。(studio lint) 現在の違反は 2 件: `php/States/GameEnd.php:26`（コメントの `player_score`）、`irevolvethereforeiam.css:14`（コメントの `@import`）。検査（`scripts/lint/`）にこの規則がない | R6（描画が止まる）| §3.10 |
| L | 審査者が指摘しそうな、ほかの点 | §3.11 の表 | | | §3.11 |

## 仕様

節の番号は本書の中だけのもの。

### 3.1 アイコンの大きさ（A）

**原因の確認【実測】**（`ir_ui.webp` の各枠のアルファの外接矩形。`threshold` 0）:

| アイコン | 枠（px） | 絵の外接矩形（px） | 絵が枠の高さに占める割合 |
| --- | --- | --- | --- |
| `key_wisdom` / `key_emotion` | 51×64 | 14×27（x 18〜32、y 18〜45） | 42% |
| `key_will` | 48×64 | 12×27 | 42% |
| `key_wild` | 53×64 | 15×26 | 41% |
| `lock_wisdom` / `lock_will` / `lock_emotion` | 66〜67×64 | 30〜31×28 | 44% |
| `icon_score` | 46×64 | 43×60 | 94% |
| `icon_draw` / `icon_open` / `icon_energy` / `token_*` | — | 枠いっぱい | 100% |

つまり鍵と錠前だけが、周りに約 18px の透明な余白を持つ。011 §7.2 の錠前のアイコン（42×41 で描いて 16×15 の枠で切り出す）も、同じ余白への対処だった。

**直し方【提案】**: スプライトの生成で、鍵・錠前の枠を絵の外接矩形（アルファ 16 超。上下左右に 1px の余白）に**切り詰める**。

- `scripts/build-sprites.mjs` の UI シートの配置で、`key_*`・`lock_*` だけ外接矩形で切り出して詰め込む（`icon_*`・`token_*`・`meeple_*`・`cube_*` は変えない）。生成物 `src/img/ir_ui.webp` と `ui/sprites.js` をコミットする（CLAUDE.md の方針）。`paintUiSprite`（`cards/card-face.js:60-75`）は変えない（枠の比 `aspect-ratio` が自然に細長くなる）。`scripts/check-sprites.mjs` の上限を通す。
- 切り詰めた鍵は 16×29px 程度（縦長）。**表示は高さ基準**にする: 本文の中のアイコン `.ir-i` は鍵・錠前だけ `height: 1.4em`（本文 14px で約 20px。幅は約 11px）、`margin` は 0 に近づける。パネルの鍵 `.ir-pp-icon` は高さ **18px**（幅 約 10px）。錠前（横長）は高さ 18px（幅 約 19px）。
- 手札のアイコン `.ir-hand-icon` は CSS で描くのをやめ、`createSymbol`（`ui/icons.js`）の SVG（`cards`。重ねたカード 2 枚。`viewBox 0 0 16 16`、`currentColor`）にして、`.ir-pp-icon` と同じ 18px 高さ、数字との間 `gap: 4px` を取る。重ねの線がはみ出さないよう、SVG の中に収める。
- パネルの 2 行目は鍵 4 つ（アイコン 10px + 数字 12px + 間 6px で 1 つ約 36px、4 つで約 168px）。パネルの幅 150〜200px では 2 行目が折り返すことがあるが、パネル全体は 2 行（アイコンが 18px なので行の高さ 20px）に保つ。折り返す場合は、鍵 4 つを 2×2 ではなく**スコア・手札を 1 行目、鍵を 2 行目**のまま、文字を詰める（アイコン 18px は保ち、数字を 12px に詰める）。
- **検査【提案】**（プレビューの `checks.mjs` に足す）:
  1. **アイコンの見かけの最小の大きさ**: `[data-ir-ui^="key_"]`・`[data-ir-ui^="lock_"]`・`.ir-i`・`.ir-pp-icon` を測り、スプライトの絵の外接矩形（上の表の値を `checks.mjs` に持つ）を枠の大きさに掛けた**見かけの大きさ**が、鍵・錠前は見かけの高さ 18px 以上（原則の下限）であること。
  2. **数字との重なり**: `.ir-pp-item` の中で、アイコンの矩形と値の矩形が交わらないこと（`getBoundingClientRect` で、`box-shadow` などの装飾は見ない。装飾のはみ出しは `overflow: hidden` か SVG に収めて防ぐ）。
- ステータスバーの鍵（§3.6）・ツールチップの Keys / Energy / Move cost の鍵・錠前も、上の `.ir-i` の規則で大きくなる。ログ（`.ir-log-token .ir-i`、`css:1306`）も同じ。
- 012 が面に重ねる鍵のアイコンがあれば、012 の大きさに従う（013 は触れない）。
- （V-1 で調整: 切り詰めたスプライトの絵の高さは、DPR 2 でぼやけないよう 54px（表示 18px の 3 倍）で書き出した（鍵 20〜28×56、錠前 62〜63×56。枠は絵の外接矩形 + 上下左右 1px）。本文・パネルのアイコンの高さは、絵が枠の 96%（スコアは 94%）なので、見かけ 18px 以上になるよう下限を 20px にした（`.ir-i` は `max(1.6em, 20px)`、鍵・錠前は `max(1.4em, 20px)`、パネルは 20px、部屋の錠前は 19px）。手札のアイコンは `createSymbol('cards')`（重ねた 2 枚の SVG）。検査は 11（見かけの高さ）・12（アイコンと値の重なり）・13（扉が床の下半分を覆わない）。）

### 3.2 山札・捨札の札（B）

- 枚数の札を **カードの内側の下端**（`bottom: 4px`、水平中央）に置く。bga-cards の counter の位置指定（`position: 'bottom'`）を CSS で上書きする: `.ir-pile-slot .ir-count { position: absolute; top: auto; bottom: 4px; left: 50%; transform: translateX(-50%); }`。詳細度で bga-cards の規則に勝つ。**数字は 14px の太字**、背景は黒 78%（`--ir-tag-bg` を使う札はこの札だけ濃くする）、角丸 2px のまま。
- 札を 2 行にして区別を付ける【提案】: 1 行目に小さな文字（12px）で `Lv1 Deck` / `Lv1 Discard` / `Lv2 Deck` / `Lv2 Discard`（`_('Level ${level}')` と `_('Deck')`・`_('Discard')`。翻訳対象）、2 行目に枚数（14px 太字）。札の高さは約 34px で、カード 1 枚の高さ（xl で 130px）に収まる。`Lv` の文字は `Level 1` ではなく短い `Lv1` にし、幅 94px のカードに収める（`Lv1 Discard` は 12px で約 72px【推定】）。アクセシブルな名前（`labelPile`）は今のまま。
- **空の山**（0 枚）は灰色の面をやめ、**薄い破線の枠だけ**（`.ir-slot` と同じ、`outline: 1px dashed var(--ir-line-strong)`、背景は透明）にする。札は残す（`Lv1 Discard` / `0`）ので、空でもどの山か分かる。bga-cards の空の Deck の面は CSS で打ち消す（`.ir-pile-slot .bga-cards_deck` 周りの要素名は実装時に調べる【未確認】）。
- 山札の上の面は裏向き、捨札の上の面は表向き（現状どおり）。レベル 2 の山の裏は紙のカードの裏面（`Rev2*`）なので、色と模様でも区別できる。
- narrow（環の中央に 2×2）でも同じ。札の幅が 0.7 W（`--ir-wd`）に収まるよう、文字は `Lv1 Deck`（12px）が約 58px に収まる。
- （V-1 で調整: 山札・捨札の札は、裏面の錠前を隠さないよう**カードの上端**（top 4px）に置き、1 行 `Lv1 Deck 41`（`width: max-content`。収まらない幅だけ名前と枚数が 2 行に折り返す）。narrow（山の幅 0.7 W = 57・52px）は `Lv1 41` の 1 行（`data-ir-short`。山札 / 捨札の区別は絵とツールチップ・aria-label）。強化自我の山は名前を書かず枚数だけを下端に置く（カード自体に名前がある）。名前は `data-ir-label` に JS が入れ、CSS の `::before` が描く。）

### 3.3 部屋の扉と床カードの重ね方・環の大きさ（C）

**紙の寸法【実測】**（`data/cards/floor/F1.png`、1007×723）: 床カードは横長で、**上の 49%（0〜355px）が想い出カード用の「扉」の印刷**（幅 71%、上端は切れている）、**下の 51% に部屋名と床アクションのアイコン**がある。部屋名の字の上端は 55.3%（400px）、床アクションのアイコンは 71〜88%（高さ約 120px = 床の高さの 16.6%）、周遊ボーナスの枠は右下の 53〜88%。つまり**紙では想い出カードが上の 49% を覆い、上へはみ出す**。このゲームは扉を 0.5 W に縮めてはみ出しを 0.3 W に抑えているが、重なりが 55% で部屋名の上端に接している。

**条件【提案】**: 扉が床カードの**下半分（上端から 50% より下）を一切覆わない**。012 が床カードの下半分に、床アクションのアイコンと数字を大きく組み直すため。

**考え方**: 扉の幅 `d`（高さ 1.393 d）と、扉が部屋の上にはみ出す量 `o`（部屋の高さ = 床 0.7175 W + o）を決める。重なり = 1.393 d − o ≤ 0.359 W（床の高さ 0.7175 W の 50%）。**`o` を減らすと環の高さが縮み、同じ見える高さで W を上げられる**。環の高さ `Hb = 4 (0.7175 W + o) + 山札の行 0.836 W + 4g`。

| 案 | o | d（重なりが 50% ちょうど） | `Hb` の係数 | 1920×1080（Hv 810）の W_h | 錠前（印刷）の見かけ |
| --- | --- | --- | --- | --- | --- |
| 現状 | 0.30 W | 0.5 W（重なり 55%） | 4.906 | 158 | 扉 79px の 17.7% = 14.0px |
| 前版の案 | 0.30 W | 0.46 W（47.5%） | 4.906 | 158 | 12.9px |
| **採用** | **0.22 W** | **0.415 W（重なり 49.9%）** | **4.586** | **169** | 扉 0.415 W の 17.7% = 0.0735 W（W = 160 で 11.8px）→ **印刷は使わず錠前のアイコンを常に重ねる（下）** |
| さらに | 0.16 W | 0.373 W | 4.346 | 179 | 同上 |

- **採用: `o` = 0.22 W、扉の幅 `d` = 0.415 W（高さ 0.578 W）**。`o` をこれ以上減らしても、1920×1080 の xl は**横幅**（右の列 `P_x` と共通の列を除いた幅）で W が頭打ち（166）になるので、W は上がらない（§3.5.3）。扉が小さいほど錠前のアイコンの置き場が狭くなるので、`o` = 0.22 W で止める。
- **錠前のアイコンを全配置で常に重ねる（011 §7.2 を変更）**: 印刷の錠前は扉の幅の 17.7%（W = 160 で 11.8px）で、「アイコンは見かけ 18px 以上」の原則（上）を満たせない。011 は狭い画面（扉 68px 未満）だけアイコンを重ねたが、**扉が見かけ 18px の錠前（高さ 18px・幅 約 19px。レベル 2 は縦に 2 つで約 38px）を収められる限り、全配置で重ねる**。印刷の錠前は覆い隠す（アイコンが印刷より大きいので、位置は印刷の錠前の中心に合わせる）。`LOCK_OVERLAY_BELOW`・`needsLockOverlay`（`ui/layout-math.js:176-185`）と `#ir-root` の `data-lock-overlay` を廃止し、CSS の `.ir-room-lock`（`css:1015-1030`）を常時有効にする。扉の幅が最も狭い narrow（W = 81 で扉 33.6px）でも幅 19px のアイコンが収まる。錠前のアイコンの大きさはスプライトの切り詰め（§3.1）で見かけ 18px にする。
- **扉と床カードの重なり**【計算】: 扉の高さ 0.578 W − o 0.22 W = 0.358 W = 床の 49.9%。扉の下端は、部屋名の字の上端（床の 55.3%）より 5.4% = 0.039 W（W = 160 で 6.2px）上。扉の影（`0 2px 5px`）は文字に少し届くが、文字の読みには影響しない大きさ【試作で確認。`proto-xl2-door415.png`・`proto-xl2-crop.png` の DEMETER・HERMES・ATHENA・POSEIDON・HEPHAESTUS・ARES は部屋名も床アクションも全部見える】。
- **環の大きさ W を上げる余地**（上の表の 4.586）: `RING_H_RATIO` を 4.906 → 4.586 にし、`W_h = floor((Hv − 4g) / 4.586)`。同時に、**W の下限 `ROOM_W_MIN_BY_HEIGHT` を 150 → 160 に上げる**（010 No.1 の変更。理由: 床カードの下半分を読めるように、W を小さくしない。1366×768 の wide でも W = 160）。環が見える高さに収まらない画面（1366×768 など）は、今までどおり縦にスクロールする（C.4 に反する点は未確定事項 No.5）。`xl` の判定も変える（§3.5.3）。
- **下半分の見かけの大きさ**【計算。012 が床アクションを重ねる枠】:

| 画面 | W | 下半分の高さ（0.359 W） | 下半分の幅（W） | 印刷の床アクションのアイコン（0.119 W） | 12px の数字 + 18px のアイコンを 1 行で収められるか |
| --- | --- | --- | --- | --- | --- |
| 1920×1080（xl） | 166 | 59.6px | 166px | 19.8px | 収まる（余り 41px） |
| 2560×1440（xl） | 213 | 76.5px | 213px | 25.3px | 収まる |
| 1440×900・1366×768（wide） | 160 | 57.4px | 160px | 19.0px | 収まる（余り 39px） |
| 1024×768・768×1024（medium） | 160 | 57.4px | 160px | 19.0px | 収まる |
| 390×844（narrow） | 89 | 32.0px | 89px | 10.6px | 収まるが余り 14px（アイコン 18px・数字 12px を横に並べる。縦に積めない） |
| 360×780（narrow） | 81 | 29.1px | 81px | 9.6px | 余り 11px。最小の画面。部屋名の字（床の 55〜67%）と床アクションの行（71〜88%）が下半分の中で縦に並ぶので、**012 は部屋名を小さくするか、床アクションを 1 行に収める** |

- 実装: `ROOM_CARD_RATIO = 0.415`、`ROOM_OVERHANG = 0.22` を `layout-math.js` に定数として足す。
- （V-1 で調整: xl の判定と W は、V-2 で手札を 176 の 3 列にするまで現在の右の列の幅 `P_x` = 548 を使う。1920×1080 は W = 168（高さ 169・幅 168）、xl の境目は Wc = 1580（§3.5.3 の 166・1588 は V-2 で 556 にしたときの値）。`layoutOf` は幅だけで決める。錠前のアイコンは、レベル 1 は印刷の錠前の中心（扉の縦 64%）、レベル 2 は 2 つを縦に並べて下端を扉の下端から 6% に置く（narrow の低い扉からはみ出さない）。扉の下端が床の 49.9% なので、検査 7 の対象の点は床の中心（50%）でなく下半分の点（75%）を先に試す。）`roomCardW: Math.round(roomW * 5) / 10`（`:139`）を `Math.round(roomW * ROOM_CARD_RATIO * 10) / 10` に、部屋の高さ（`css:41` の `--ir-room-h` = `W × 287/400 + W × 0.3`）を `+ W × 0.22` に、`RING_H_RATIO`（`:25`）を 4.586 に。`LayoutSizes` の説明（`:110`）、`Layout.js:55`、`tests/js/layout.test.mjs`（§3.5.3 の表の 8 画面）を更新する。`css:266-274` の `.ir-room-card-box`（水平中央・上端）は変えない。ミープルの位置（`css:1106-1110`）は部屋の幅基準なので影響なし（部屋の高さが縮むので、ミープルの上端の位置は実装時に確認【未確認】）。
- 013 では床カードの面の文字（英語）・床アクションの再配置は触れない（012）。扉の面（012 が文字を重ねる）は 0.415 W の幅に合わせる。**床カードと想い出カードの面は 012 で組み直す**（作者に配置の案の画像を見せて確認中。案は `build/design-notes/mock/card-layout-proposal.png` と `gen.py`）。013 が 012 に保証するのは、床の下半分の枠の高さ 0.359 W（上の表）で、012 はこれを満たす前提で面を設計してよい。

### 3.4 使用済みの自己構成済みカード（G）

紙では使用済みのカードを**横向きにする**。このゲームは「大きさを変えない」作者の指示（010 §5・009 §4.2）なので、横向きにはしない。代わりに、**面を読める明るさのまま使用済みと分かる**見せ方にする。

- 面の加工を弱める: `grayscale(1) brightness(0.7)` と `opacity: 0.6`（`css:753-758`）をやめ、**`saturate(0.45) brightness(0.88)`**（`opacity: 1`）にする。絵は色が薄くなり、文字・効果のアイコンは黒のまま読める【試作で確認。`proto-xl-1920-full.png` の Used のカード】。選べない（`ir-off`、`css:832-835` の `brightness(0.6) saturate(0.7)`）より明るいので、「使用済み」と「今は選べない」は明るさでも区別できる（R7）。
- 「Used」の帯をやめ、**カードの上端の中央に小さな札**（12px の太字、高さ 16px、背景 黒 78%、角丸 2px、左右 6px）を重ねる: `.ir-used-band { top: 0; left: 50%; transform: translateX(-50%); bottom: auto; right: auto; width: auto; }`（`css:760-772` の `bottom: 40%` と全幅をやめる）。カードの上端は枠の余白で、絵・効果文・鍵（右）・エネルギー（左上）と重ならない【試作で確認】。色だけに頼らない（E.1）ので、札の文字は残す。
- 使用済みへの切り替えのアニメーション（`transition: filter 0.4s, opacity 0.4s`）は維持する。
- （V-1 で調整: 不透明度の変更をやめたので、`transition` は `filter 0.4s` だけ。）
- 012 が面に重ねる文字・アイコンは、フィルタの対象（`.ir-card.ir-tapped [class*="card-sides"]`・`[data-ir-key]`）に入るので、彩度を落とすだけで読める。012 が別の要素に文字を重ねるときは、その要素もフィルタに含める（012 に伝える）。

### 3.5 プレイヤーの領域の配置と手札の大きさ（D・E）

> （018 で変更: `wide` は自分の領域を右の列に置く。下限は Wc 958。手札の幅は枚数と高さで決め、自我・獲得した目標の幅は手札と分ける。[018](018-board-visibility.md) §C。）

010 §3 の配置（xl・wide・medium・narrow）と 011 §4 を、次のとおり変える。**010 の未確定事項 No.2（xl で自分の手札が環と同時に見える）と No.8（他プレイヤーの自己構成済みを自分より小さくしない）は維持する。**

#### 3.5.1 構造

- `Board.js` で、他プレイヤーの領域を **`#ir-others`（`.ir-others`）の中**に入れる（自分の領域 `.ir-mine` は `#ir-players` の直下。DOM は `#ir-players > [.ir-mine, #ir-others]`）。`placeFloating` と Stock は領域の要素を付け替えないので壊れない（`board/Board.js:145-152`）。narrow の並べ替え（`css:1411-1421` の `order`。`.ir-players` が `display: contents`）に合わせ、narrow では `.ir-others` も `display: contents` にして今の並びを保つ。
- **xl（案 B 採用。2026-12-14 メインエージェント決定）**: 自分の領域を 2 か所に分ける。ルートの grid を `"main common me" / "built built built" / "others others others"`（列は環・共通の列・`P_x`。行は auto）にする。
  - **右の列（`me`）= 自分の名前の行・自我・獲得した目標・トークン・手札**。
  - **環・共通の列・右の列の下の全幅（`built`）= 自分の自己構成済み**（1 行に入るだけ並べる。1630px で `floor((1630 + 8 − 12) / (128 + 8))` = 11 枚）。レールのラベルは **`Your constructed cards`**（旧 `Constructed`。他プレイヤーは `Constructed` のまま）にして、自分の領域が 2 か所に分かれても同じ持ち主の部品だと分かるようにする。名前の行の色の線（プレイヤー色の 3px）を `built` のレールの左端にも付ける。
  - その下に `others`（他プレイヤーを 2〜3 列）。
  - 理由: 1920×1080 の試作で、右の列に自分の全部を置くと、後半は環の下・左に約 1000×700px の空白が残った（`proto-xl-1920-full.png`）。案 B では、右の列（手札 3 行）が環より約 300px 長いだけで、空白は約 1000×230px になる（`proto-xlB-1920-full.png`）。審査の指摘 1・4（構造・階層）に当たる大きな空白をなくす。
  - **DOM**: 自分の `.ir-player-area` から自己構成済みのレール（`.ir-zone-composed`）を、`#ir-players` の直下の `.ir-mine-built`（新設。`#ir-others` の前）へ付け替える。`placeFloating` と同じく**配置が変わるときに親だけを付け替える**（作り直さない。bga-cards の `LineStock` は要素を保ったまま親が変わるので、中のカードの要素・Stock の参照・移動アニメーションは壊れない。ただし Stock が DOM に付いていない間に例外を出すので、付け替えは `append` 1 回で行い、途中で外さない。011 の `placeFloating` と同じ注意）。wide・medium・narrow では自己構成済みを自分の領域の中に戻す。付け替えは `onLayoutChange`（`Layout.js`）から呼び、`tests/js/` に「xl で自己構成済みが `.ir-mine-built` にあり、wide で戻る」構造のテストを足す。
  - **パネルの移動ボタン**（`PlayerPanels.js:218` の `scrollIntoView` で `#ir-player-area-<id>`）: 自分のボタンは右の列の名前の行へ移る（手札が見える側）。`.ir-mine-built` は移動先にしない。**ツールチップ**: Tips は要素に付くので DOM の親が変わっても有効。自己構成済みのカードのツールチップの位置（`placeTip`）は、`built` が全幅になるので右端に近いカードは左に出る（既に画面内に収める処理がある）。**カードの選択・操作の見た目**（`ir-can` など。`cards/selection.js`）は要素に付くので影響なし。`PlayerAreas` が領域の中の位置（`composed` の Stock など）を参照している箇所は、`refs.composed`（要素の参照）で持つので親の変更に影響されない【実装時に確認。未確認】。
- **wide**: 自分の領域を**全幅**（`width: min(Wc, 1240px)`、中央寄せ）で先に置き、その下に `#ir-others`（内容の幅 `P_o`。`wp` = 104 で 452px。2〜3 列）を並べる。自分と他プレイヤーを同じ大きさで横並びにしない（階層）。（案 B は xl だけ。wide は自分の領域の中で手札 → 自己構成済みの順に全幅で並べ、自己構成済みは分けない）
- **medium**: 自分を全幅、他プレイヤーを `P_o` の列で折り返す。**narrow**: 今のまま（自分が共通の領域より先、他プレイヤーは最後）。
- （V-2 で実装: `#ir-players` の直下に `.ir-mine`・`.ir-mine-built`・`#ir-others`。xl は `#ir-players` を `display: contents` にして 3 つが grid の領域（`me`・`built`・`others`）に入る。`placeMineBuilt`（`board/Board.js`。`placeFloating` から呼ぶ）が、xl で自分の自己構成済みのレール（`composedZone`）を `.ir-mine-built` へ、ほかの配置で自分の領域の末尾へ `append` 1 回で付け替える。自分のレールのラベルは常に `Your constructed cards`（領域の中でも外でも同じ。他プレイヤーは `Constructed`）。`.ir-mine-built` は左端に名前の行と同じ色の 3px の線を持ち、空（xl 以外・観戦者）なら出さない。観戦者の xl は `#ir-others` を右の列（`me`）に縦に積む。構造のテストは `tests/js/player-areas.test.mjs`。）

#### 3.5.2 手札のカード幅 `wh` と、右の列の幅

手札だけを `--ir-wh` にする（新しい変数と、`.ir-stock-mh`・`.ir-hand` のクラス。bga-cards の寸法変数を `!important` で上書きする既存の流儀、`css:912-930`）。自己構成済み・場札・他プレイヤーのカードは今のまま（`wp`・`w`）。

| 配置 | 手札の列数 | `wh`（式） | `wp`（自己構成済み。変更なし） | 自分の領域の幅 |
| --- | --- | --- | --- | --- |
| xl | 3 | 176 | 128 | `P_x = 3 × 176 + 2g + 12 = 556`（旧 548） |
| wide | 5 | `min(190, floor((Wc − 12 − 4g) / 5))` | `min(128, max(floor(0.6 W), 104))` | `min(Wc, 1240)` |
| medium | 4 | `min(176, floor((Wc − 12 − 3g) / 4))` | 同上 | `Wc` |
| narrow | 3 | `floor((Wc − 12 − 2g) / 3)` | 89（旧と同じ。`playerCardW = cardW`） | `Wc` |

- **配置の判定を変える**（§3.3 の W の下限 160 と、手札の列 `P_x` による）: `xl` ⇔ `floor((Wc − 7g − P_x) / 6.1) ≥ 160`（右の列を除いた幅で、環と共通の列が W ≥ 160 で収まる。つまり `Wc ≥ 6.1 × 160 + 7g + P_x = 1588`。旧は高さ `W_h` を含めた式で境目 1568）。`wide` ⇔ `floor((Wc − 5g − 16) / 6.1) ≥ 160`（`Wc ≥ 1032`）、`medium` ⇔ `Wc ≥ 600`、それ以外は `narrow`。1920×1080（Wc = 1630）は xl、1366×768 は wide、1024×768（Wc = 1010）は **medium になる**（旧は wide）。xl の `W = min(213, floor((Wc − 7g − P_x) / 6.1), max(W_h, 160))`（1920×1080 は min(213, 166, 169) = **166**。旧 158）。`playerColumnWidth` は手札の列数で別式にする。
- 紙のカードの読みやすさの基準: 012 の面の文字がカード幅の約 6% のとき、`wh = 176` で約 10.6px、`190` で約 11.4px、`116`（narrow）で約 7px。narrow の 7px は 012 の側でタップ時の拡大などを検討する（013 は手札だけを `floor((Wc − 12 − 2g)/3)` に上げる。旧は 4 列・89px）。
- 手札が 8〜9 枚のとき: xl は 3 行（9 枚でも 3 行。高さ 3 × 245 + 2g = 751px）。wide は 2 行（5 + 3〜4）、medium は 2〜3 行、narrow は 3 行。行数が増えるだけで破綻しない（`LineStock` の折り返し）。手札が 9 枚（`HandLimitDiscard`）のときの検査を追加する（§3.10）。
- 1920×1080（Hv = 810）の xl で、自分の領域は名前の行 約 26 + 上の行 約 108 + トークン 約 54 + レールのラベル 14 で、手札の 1 行目が y ≈ 210 から始まり、2 行目の下端が約 708 < 810【計算】。**手札 6 枚（2 行）が環と同時に見える**（No.2 の維持。試作 `proto-xl-1920.png` で確認。プレビューは Hv = 950 なのでもう少し見える）。

#### 3.5.3 幅の式と値の表

記号は 010 §3.3 と同じ（`g` = 8、narrow は 6。`W` = 部屋の幅、`w` = 場札・山札、`wp` = 自己構成済み、`wh` = 手札、`c` = 横長カード（精神・目標・自我）、`P_o` = 他プレイヤーの 1 領域の幅 = `4 wp + 3g + 12`）。`W` の求め方は 010 §3.3 のまま、ただし **`RING_H_RATIO` = 4.586、下限 160**（§3.3）。

【計算】（`Wc`・`Hv` は 010 §3.4 の【推定】値。768・390・360 は `Wc` を画面幅 − 16 にした）:

| 画面 | Wc / Hv | 配置 | W | w | wp | wh（列数） | c / cs | 扉の幅（0.415 W） | 下半分の高さ（0.359 W） | 環の高さ Hb | P_o | 他の列数 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1920×1080 | 1630 / 810 | xl | 166 | 99 | 128 | 176（3） | 118 / 118 | 68.9 | 59.6 | 793 | 548 | 2 |
| 2560×1440 | 2270 / 1170 | xl | 213 | 127 | 128 | 176（3） | 160 / 160 | 88.4 | 76.5 | 1009 | 548 | 3 |
| 1440×900 | 1180 / 700 | wide | 160 | 96 | 104 | 190（5） | 137 / 137 | 66.4 | 57.4 | 766 | 452 | 2 |
| 1366×768 | 1080 / 520 | wide | 160 | 96 | 104 | 190（5） | 130 / 130 | 66.4 | 57.4 | 766 | 452 | 2 |
| 1024×768 | 1010 / 520 | **medium** | 160 | 96 | 104 | 176（4） | 150 / 190 | 66.4 | 57.4 | 766 | 452 | 折り返し |
| 768×1024 | 768 / 700 | medium | 160 | 96 | 104 | 176（4） | 150 / 190 | 66.4 | 57.4 | 766 | 452 | 折り返し |
| 390×844 | 374 / 844 | narrow | 89 | 89 | 89 | 116（3） | 120 / 184 | 36.9 | 32.0 | 432 | 386 | 1（縦） |
| 360×780 | 344 / 780 | narrow | 81 | 81 | 81 | 106（3） | 110 / 169 | 33.6 | 29.1 | 395 | 354 | 1（縦） |

- （V-2 で調整: 新しい面（012・014）では、横長カード（精神・目標・自我）はアイコンが 18px に届くのに幅 137px 以上、できれば 150〜176px が要る。上の表の `c` = 118・130 では足りないので、**共通の列を c の式から決め直した**。W の幅の式は、右の列 `P_x` = 556 と共通の列（目標と強化自我の山の 2 列の格子。幅 `2c + g`）を除いて環が収まる値: xl `W_w = floor((Wc − 556 − 5g − 2c − g) / 4)`、wide `floor((Wc − 16 − 4g − (2c + g)) / 4)`、medium・narrow は従来どおり。xl は c = 160（Wc ≥ 2000 は 176）、wide は c = 160 とするので、xl の境目は **Wc ≥ 1564**、wide は **Wc ≥ 1016**（旧 1032。1024×768 の Wc = 1010 は medium のまま）。1920×1080 は W = min(176, 169) = 169。決めた数値（V-2）:

| 画面 | Wc / Hv | 配置 | W | 手札 wh（列数） | 精神 cs | 目標・山 c | 自分の自我・目標 cm | 他の cp | 自分の領域の幅 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1920×1080 | 1630 / 810 | xl | 169 | 176（3） | 144 | 160 | 176 | 160 | 556 |
| 2560×1440 | 2270 / 1170 | xl | 213 | 176（3） | 158 | 176 | 176 | 176 | 556 |
| 1440×900 | 1180 / 700 | wide | 160 | 190（5） | 144 | 160 | 190 | 145 | 1180 |
| 1366×768 | 1080 / 520 | wide | 160 | 190（5） | 144 | 160 | 190 | 145 | 1080 |
| 1024×768 | 1010 / 520 | medium | 160 | 176（4） | 150 | 150 | 176 | 145 | 1010 |
| 768×1024 | 768 / 700 | medium | 160 | 176（4） | 150 | 150 | 176 | 145 | 768 |
| 390×844 | 374 / 844 | narrow | 89 | 116（3） | 187 | 160 | 116 | 116 | 374 |
| 360×780 | 344 / 780 | narrow | 81 | 106（3） | 172 | 160 | 106 | 106 | 344 |

  `cs` は精神トラック 1 枚の幅（隙間 0 なので 2 cs = トラックの幅）、`c` は目標カードと強化自我の山の幅、`cm` は自分の自我・獲得した目標（手札と同じ幅）、`cp` は他プレイヤーの自我・獲得した目標（`min(c, floor((P_o − 2g) / 3))`。narrow は手札と同じ）。`tests/js/layout.test.mjs` に 8 画面の期待値がある。共通の列の高さ（xl 1920 で約 900〜950px）は環（793px）より長く、右の列（手札 3 行。約 1000px）と同じくらいになる。）

- 「他の列数」は `min(他プレイヤーの人数, floor((Wc + 16) / (P_o + 16)))`。1920×1080 は 2 列（3 人なら 2 + 1 で中央寄せ）。3 列には Wc 1660 以上が要る（`3 × 548 + 2 × 16`）。4 人プレイで他が 3 人のとき、3 列にするため `wp` を縮めることはしない（No.8）。
- `c` は §3.7 の式。medium は旧 `0.7 W` から上げた。narrow の精神トラックは別の幅 `cs`（§3.7）。
- 1024×768 は Wc = 1010 で `floor((1010 − 56) / 6.1) = 156 < 160` なので medium になる（旧は wide で W = 150）。環（4 × 160 + 24 = 664px）は中央寄せで、共通の列が環の下に来る。タブレットの横向きで 1 列のプレイヤーの領域が増えるが、自分の領域は全幅で手札 4 列（176px）。
- **xl の空白**（試作 `proto-xlB-1920-full.png`、4p-late。手札 8 枚・自己構成済み 11 枚）: 右の列（自分の名前〜手札 3 行）が環より約 300px 長いので、環の下・左に約 1000×230px の空白が残る。許容する（旧案 A の約 1000×700px より小さい）。手札 9 枚（`HandLimitDiscard`）でも 3 行で、同じ。序盤（手札 5 枚前後）は右の列が約 700px で環（793px）より短く、空白は出ない。自己構成済みが 0 枚のときは `built` の行は レールのラベルだけ（高さ 約 30px）。他プレイヤーは `built` の下で 2 列（Wc 1630）。

#### 3.5.4 レイアウト関数

`layout-math.js` の `computeSizes` に `handCardW`（`wh`）、`spiritW`（`cs`）、`landW`（`c`。式を変える）を足し、`LayoutSizes` と `Layout.js` が `--ir-wh`・`--ir-cs`・`--ir-c` を書く。`resolveSizes` のヒステリシスは今のまま（`HYSTERESIS` 24）。`tests/js/layout.test.mjs` に上の表の 8 画面の期待値を入れる。

### 3.6 ステータスバーの文（J）

- 移動・自己構成・精神分析の支払いの文を、**何をすればよいか**が 1 行で分かる形にする。`statusText`（`states/payment-ui.js:66-79`）の組み立てをやめ、状態ごとに文を持つ（翻訳は `_()` の 1 文ごと。変数は `${…}`）。
  - 移動（支払い中）: `${you} must pay ${remaining} more lock(s): ${keys}` ではなく、複数形を避けて **`Pay the locks: ${paid} of ${total} paid. Still needed: ${keys}`**。`${keys}` は「2 {wisdom} + 2 {emotion}」のように、**数 + 鍵のアイコン（§3.1 で高さ 20px）を `+` でつなぐ**。払い終えたら **`All ${total} locks are paid`** と Confirm を促す。
  - 自己構成の支払い: `Construct ${card}: energy ${paid} / ${need}`（今のまま。`ComposeState.js:156-157`）。余りがあるときだけ `Unused: ${items}` を足す（今のまま）。「Compose」→「Construct」は §3.9。
  - 精神分析の支払い: `Psychoanalyze to Tier ${tier}: pay ${keys}`。今は `keys ${paid} / ${total}`（`payment-ui.js:71`）。
  - 手番でない・待ちの文は変えない。
- ステータスバーに置く鍵は `.ir-i` の鍵（§3.1）で、数字と鍵の間に半角スペース 1 つ。鍵 1 つの見かけが高さ 20px 以上になること（検査 1）。
- `tests/js/status-title.test.mjs` と `payment-plan` 系の単体テストに、新しい文を足す。
- （V-1 で調整: `All ${total} locks are paid` は 1 個のとき `All 1 locks` になるので、数を括弧に出す `All locks are paid (${total})` にした。精神分析は見出しを `Psychoanalyze to Tier ${tier}${branch}: ${status}` とし、文は `Pay the keys: ${keys}`・払い終えたら `All keys are paid`（`${paid}` の数は鍵が数で見えるので出さない）。余り `Unused: …` は足す。`${keys}` の区切りは ` + `（`neededText`）。テストは `tests/js/status-title.test.mjs`）

### 3.7 中央の列（精神トラック・強化自我の山・目標）（H）

紙の卓のように、精神トラックを**上下左右に隙間なくつながる 1 本の木**として置く。

**カードの絵がつながることの確認**: 第五〜第一階層の画像（`data/cards/analysis/R5`・`R4`・`R3a`・`R3b`・`R2`・`R1a`・`R1b`）を、隙間なしで 5 段（5 / 4 / 3a 3b / 2 / 1a 1b）に並べて見た（`build/design-notes/ui/spirit-tree-nogap.png`）。第五→第四→第三のつながり（太い道が分かれて 3a・3b へ）、第三→第二→第一のつながりが、**隙間 0 で道がつながる**。いまの 8px の隙間（`css:377-388`）が、道を切っていた。

- トラック: `.ir-spirit-track` と `.ir-spirit-tier` の `gap` を **0** にする（行の間も横の間も）。第五・第四・第二階層は 1 枚で中央（`.ir-spirit-tier { justify-content: center }`）、第三・第一階層は 2 枚。カードの黒い枠と `box-shadow` でカード同士の境目は見える。キューブ・心光の位置（`css:1100-1150`）は変えない。
- **強化自我の山**は、トラックの**第三階層の行の右隣**に置く（第三階層に到達すると強化自我を得るので近くに置く。ルール 001 §10）: `.ir-common-spirit` を `display: grid`（列 `トラック | 山`）にし、山に `align-self: start; margin-top: 2 × 0.7175 c`（第三階層の行の上端。`c` は精神トラックのカード幅）。いまの上端寄せ（`align-items: flex-start`、`css:359-364`）をやめる。山の下の `Enhanced ego deck` の札（枚数）はカードの内側（§3.2 と同じ置き方）。
- **目標**は 1 つのまとまり: トラックの下に、幅 `3c + 2g` の中で**3 枚ずつの行**（2 人プレイは 3 枚で 1 行）。「3＋2」の段違いをなくすため、最後の行は**左詰め**（`justify-content: flex-start`）にする。空き枠は出さない（獲得すると枠が空くのは、`ir-slot-l` の破線 `css:96-110` が残るため。獲得済みの目標の位置は詰め、`display: none` にする。010 No.9 の「獲得するまで出さない」と同じ考え方）。目標の注記は §3.8。
- **カード幅 `c`**（精神・目標・自我）と、環の高さに収まる条件【提案】:
  - 縦の条件: 共通の列の高さ（トラック 5 段 `5 × 0.7175 c` + 階層 0 の帯 `0.16 c + g` + 目標 2 行 `2 × (0.7175 c + 30) + g` + 隙間）が `Hb = 4.586 W + 4g` 以下。`c ≤ (Hb + g − 60) / 5.1825`。
  - 横の条件（xl）: `c ≤ (Cw − 2g) / 3`、`Cw = Wc − (4W + 3g) − 2g − P_x`（共通の列に使える幅）。wide は `Cw = Wc − (4W + 3g) − g`。
  - `c = clamp(min(横の条件, 縦の条件, 160), 0.7 W, …)`（下限は今の値）。
  - **1920×1080（xl）**: 横 `(370 − 16) / 3 = 118`（`Cw = 1630 − (4 × 166 + 24) − 16 − 556 = 370`）、縦 `(793 + 8 − 60) / 5.1825 = 143` → **c = 118**（旧 110。+7%）。W を 158 → 166 に上げた（§3.3。床の下半分を大きくする）ぶん、共通の列が 28px 狭くなる。トラックの高さ 5 × 84.7 = 423、目標 2 行 約 245、合計 約 690 < 793【計算】。W と c は取り合いで、W を優先した（未確定事項 No.2）。
  - **1366×768（wide、W = 160）**: 横 `(408 − 16) / 3 = 130`、縦 137 → **c = 130**（旧 105。+24%）。**1440×900（wide）**: 横 164、縦 137 → 137。**2560×1440（xl）**: 横 `(822 − 16) / 3 = 268`、縦 190、上限 160 → 160（旧 149）。1024×768・768×1024（medium）は `c` = 150・`cs` = 190。
  - カードの文字は紙の印刷のまま（日本語）。英語のツールチップ・012 の面の文字は、c の大きさに従う（012）。
- 実装: `ui/layout-math.js` に `spiritW`（`cs`）を足し、`--ir-cs` を `Layout.js` が書く。`.ir-spirit-slot` の幅を `--ir-cs` にし、強化自我・目標・自我は `--ir-c` のまま。共通の列の幅の式（`css:366-369`）を更新する。

（V-2 で調整: 新しい面で決め直した。①精神トラックは隙間 0 の木。幅 `cs` は xl・wide で `0.9 c`（144・158）、medium で 150、narrow で `floor(Wc / 2)`（最大 190）。②**目標カードと強化自我の山を 1 つの 2 列の格子**にした（`.ir-common-lower`。`.ir-goals` は `display: contents` で、目標のスロットが格子の項目になり、山は最後の項目。4 人なら目標 5 枚 + 山で 2 × 3）。獲得されて空いたスロットは `display: none` で詰め、枠は出さない（散らばらない）。強化自我の山は第三階層の右隣ではなく、この格子の最後に置く（格子にまとめるため。013 の旧案から変更）。③目標の幅 `c` は xl 160（大きい xl は 176）・wide 160・medium 150・narrow 160（2 列）。④共通の列は環の高さぴったりでなく、右の列（手札 3 行）と同じくらいまで長くてよい（xl 1920 で約 900〜950px）。⑤自分の自我・獲得した目標は手札と同じ幅 `cm`、他プレイヤーは `cp`（上の表）。⑥目標カードは獲得できない間もずっと選べない（`ir-off`）ので、011 §5 の「選べないものは暗くする」の**例外**として、共通の目標カードは暗くせず（`filter: none`）、獲得できるもの（`ir-can`・`ir-picked`）を強調するだけにした。暗くすると条件が読めないため。押すと理由が出る動きは残る。）

### 3.8 カード名のキャプションと目標・自我の注記（F）

- 英語名のキャプション（`.ir-caption`）の既定の On/Off と、面に出す名前は **012**。013 では、キャプションを出すとき（On のとき）の**切れ方**だけ直す: 1 行 `text-overflow: ellipsis` をやめ、**最大 2 行**（`display: -webkit-box; -webkit-line-clamp: 2`。`line-height: 1.2`、12px。行の余白を 1 行ぶん増やす: `css:995-1002` の `18px` → `32px`）にして、`No.41 End of Boundless…` のような切れを減らす。それでも切れるときは、ツールチップに全文がある（011 §6）。
- **目標カードの注記**（`.ir-goal-badge`。`css:1167-1182`）: 「Now: X = 3 → 3 pts」を、**意味が分かる短い 1 文**にする。`Now` は「現在」、`X` は条件の数値で、目標ごとに意味が違う。**`3 now → 3 pts`**（X の説明はツールチップ）に、さらに獲得できるときは `Claimable: +3 pts`（青系でなく、色だけに頼らず文字で）。複数行にしない（カードの幅 `c` = 128px に収まる 12px で約 20 文字）。X の意味（`x:` の文。`ui/texts.js:336-365`）は目標カードのツールチップに既にある。
- **目標カード・自我カードの名前**（012 が面に出すかによる）: 面に出ない場合のキャプションは 2 行まで。目標の名前の改名（用語、§3.9）で `Level 2 Constructed Goal` のように長くなるので、2 行にする。
- 自我カード（初期自我・強化自我）のキャプションは、名前（`Adventurer` など）だけ（今のまま）。強化自我の山のカード（山札）は札 1 つ。

（V-2 で調整: 目標の注記は `${x} now → ${points} pts`（獲得できるときは `Claimable: +${points} pts`）の 1 行。キャプション On のときは共通の目標の格子の行の間を広げて（`.ir-captions-on .ir-common-lower`）、注記を英語名の下へ送る。目標の名前は 012 で面に出るので注記には含めない。）

### 3.9 用語の統一（I）

**用語表**（英語版ルールブック `docs/publishing/rulebook-en.md`・`scripts/rulebook-en/pages`・`docs/publishing/game-description.md` に合わせる）。コードの識別子（`compose`・`analysis`・`composed` などの変数名・クラス名・通知名）は変えない（サーバーの通信の形・DB は変えない）。

| 日本語 | 英語（これに統一） | 使わない |
| --- | --- | --- |
| 自己構成する（動詞） | Construct | compose |
| 自己構成済み（カード） | constructed card | composed card |
| 自己構成（名詞）・自己構成フェイズ・エネルギー・スコア・トークン | Construction（Construction phase / energy / Score / token） | composition、Compose token、Construct token |
| 精神分析する / 精神分析 | Psychoanalyze / Psychoanalysis（Psychoanalysis token） | analyze、analysis（Analysis token） |
| 心光 | Psychic Light | inner light |
| 万能移動鍵トークン | Omni-Move Key token | Wild Move Key |
| 万能鍵（鍵の種類） | Wild key | （そのまま。トークンと別物） |
| 精神トラック / 精神カード | Mind Track / Mind Track card | spirit track、spirit card |
| 階層 | tier（`Tier 1`） | level（階層の意味で） |
| 想い出カード | Memory card | memory card（小文字）、memory deck → Memory deck |
| 場札 | open cards | open memory cards、`open card(s)` |
| 初期自我 / 強化自我 | Initial Ego / Enhanced Ego | initial ego、enhanced ego、ego card（小文字） |
| 目標カード | Goal card | objective、objective cards |
| 回廊（盤面全体） | the Cloister | corridor |
| 人格 | personality | persona |
| 床アクション | floor action | （そのまま） |
| 周遊ボーナス | Tour bonus | （そのまま） |

- **動詞は小文字**（V-1 で追記）: 文の途中の動詞は `construct` / `constructs` / `constructed` / `psychoanalyze`（英語版ルールブックの本文と同じ）。文頭とボタン・見出しだけ大文字始まり（`Construct a card`・`Psychoanalyze to Tier 2`）。名詞の用語は大文字のまま（`Construction phase`・`Construction token`・`Psychoanalysis`・`Psychic Light`・`Mind Track`・`Goal card`）。`${you} may Construct or Psychoanalyze` → `${you} may construct or psychoanalyze`、`You already Constructed in the Construction phase` → `You already constructed in the Construction phase`、`${player_name} Constructs …` → `${player_name} constructs …`。`check-terms.mjs` が文の途中の大文字の動詞を拾う。
- **数に応じた語尾 `(s)` をやめる**: `open card(s)`・`card(s)`・`memory card(s)` は、数を文の外に出す。`${you} must take ${count} open card(s)` → **`Open cards to take: ${count}`**（ステータスバー: `Recall ${card}: open cards to take: ${count}` ではなく `Recall ${card}: take ${count} open cards` でもよいが、1 枚のとき `1 open cards` になるので使わない）。捨てる: **`Cards to discard: ${count}`**。通知（ログ）: `${player_name} draws ${count} Memory cards` は 1 枚でも `1 Memory cards` になるので、**`${player_name} draws Memory cards (${count})`** のように数を括弧に出す。
- **名前の改名**（目標カードの英語名。`ui/texts.js:336-365` と `php/Flow/Notification.php:640-646` の両方を同時に変える。**カード名のずれはログのリンクを壊す**ので、テストで両者の一致を見る）:

| 現在 | 新 |
| --- | --- |
| Wild Move Key Goal | Omni-Move Key Goal |
| Level 2 Composed Goal | Level 2 Constructed Goal |
| Single Engine Goal | Single-Engine Goal |
| Hand Goal | Hand Goal（変えない） |
| Light Goal | Psychic Light Goal |
| Analysis Floor Goal | Psychoanalysis Floor Goal |
| Multi Engine Goal | Multi-Engine Goal |

  カードデータの原本はサイト側（CLAUDE.md の絶対ルール 9）。英語名の原本が `card.csv` にあるときは、サイト側にも同じ改名を起票し、`docs/specs/002-card-data.md`・`docs/publishing/card-texts-review.md` の対応する名前も更新する（V-1 の PR で）。

**直す文字列の一覧**（`ファイル:行`。2026-12-14 の `main`。**漏れは lint で防ぐ。§3.10**）:

| 場所 | 現在 → 新 |
| --- | --- |
| `states/TurnStates.js:20` | `${you} may compose or analyze` → `${you} may Construct or Psychoanalyze` |
| `states/TurnStates.js:21` | `Construct a card`（そのまま） |
| `states/TurnStates.js:23` | `You already composed in the compose phase` → `You already Constructed in the Construction phase` |
| `states/TurnStates.js:26` | `You have no construct token` → `You have no Construction token`；`There is no card you can compose` → `There is no card you can Construct` |
| `states/TurnStates.js:27` | `You have no Psychoanalysis token`・`You cannot pay for any Psychoanalysis now`（そのまま） |
| `states/TurnStates.js:31,47` | `Use construct token (${count})`・`Use a construct token` → `Use Construction token (${count})`・`Use a Construction token`。**ステータスバーが 4 行に折り返す（§3.11 L-2）ので、ラベルは `Construction token (${count})`・`Psychoanalysis token (${count})` に短くする**（ボタンの色と位置で「使う」は分かる。ツールチップが説明） |
| `states/TurnStates.js:128` | `must discard ${count} card(s) down to the hand limit` → `must discard down to the hand limit (cards to discard: ${count})` |
| `states/ComposeState.js:118,138,156,157,209,247` | `compose` → `Construct`、`Compose ${card}: …` → `Construct ${card}: …`、`Instead of composing, swap…` → `Instead of Constructing, swap…`、`under the composed card` → `under the constructed card` |
| `states/ChoiceState.js:163,170,176,181,253,279,298,314` | `open card(s)`・`card(s)`・`Memory cards`（小文字化）・`persona` → 上の表。`spirit card` → `Mind Track card` |
| `states/AnalysisState.js:72,74,100,133` | `spirit card` → `Mind Track card`、`Tier ${tier} ${branch}`（そのまま） |
| `states/SetupStates.js:41,78` | `initial ego card` → `Initial Ego card`、`persona` → `personality` |
| `states/FreeActionsUi.js:68,107,140` | `Memory cards`（そのまま）、`Claim goal: …` → `Claim Goal: …`（Goal card の語に合わせる） |
| `states/payment-ui.js:66-79` | §3.6 の文に置き換え |
| `board/Board.js:115,129,134,184,195,196` | `Open memory cards` → `Open cards`、`Spirit track` → `Mind Track`、`Objective cards` → `Goal cards`、`Claimed objective cards` → `Claimed Goal cards`、`Cards under a composed card` → `Cards under a constructed card`、`Composed cards` → `Constructed cards` |
| `board/PlayerAreas.js:72,73,448` | `Construct token` → `Construction token`、`Current composition energy` → `Current Construction energy` |
| `board/PlayerPanels.js:41,198` | `Wild keys`（そのまま）、`Construction score` の大文字（`Construction Score`）に統一（`:198` と `Board.js` の `score` の名前） |
| `board/CommonArea.js:264,292,647` | `Enhanced ego deck` → `Enhanced Ego deck` |
| `ui/card-info-model.js:235,337,369,425,461` | `Construction token`（そのまま）、`Face-down memory card` → `Face-down Memory card`、`Goal card`（そのまま） |
| `ui/icons.js:26-37` | `Mind Track card`・`Construction token`・`Psychoanalysis token`（そのまま）、`Construction Score` |
| `ui/texts.js:336-365` | 上の目標カードの改名 |
| `php/Flow/Notification.php:215,262,288,340,404,433,456-458,526-527,621,640-646,695,720,725,737,756,775,804,834` | `an analysis instead of…` → `a Psychoanalysis instead of the floor action`、`a composition instead of…` → `a Construction instead of the floor action`、`composes` → `Constructs`、`memory card(s)` → 数を括弧に出す形（`Memory cards (${count})`）、`composition energy` → `Construction energy`、`inner light` → `Psychic Light`、`compose token`・`analysis token` → `Construction token`・`Psychoanalysis token`、`memory deck` → `Memory deck`、`Compose`（`:720`）→ `Construct`、`persona` → `personality`（`:54,:725`）、目標の改名 |
| `php/Flow/*.php`・`php/Effects/**`・`php/States/*.php` の例外メッセージ | `compose`・`analysis`・`inner light`・`wild move keys`・`spirit card`・`enhanced ego` → 用語表。主なもの: `Flow/ComposeAction.php:137,140,210,213,216,221`、`Flow/ComposePlanner.php:117,124,130,152`、`Flow/ConstructPhase.php:64,77,80,93,96`、`Flow/AnalysisAction.php:98`、`Flow/AnalysisPlanner.php:144,216`、`Flow/FreeActionService.php:74`、`Flow/ObjectiveService.php:46-56`（`goal card`→`Goal card`）、`Flow/ChoiceFlow.php:187`、`Effects/Query/LightScheduleQuery.php:68`、`Effects/Query/MovePaymentQuery.php:112`、`Effects/EffectEngine.php:137,218,228`、`Effects/Ops/Spirit/AdvanceTier.php:53`、`Effects/Ops/Spirit/GainEnhancedEgo.php:50`、`Effects/Ops/Hand/SwapComposedHand.php:51`、`States/Move.php:133` |
| `gameoptions.jsonc:9,14` | `corridor` → `the Cloister` |
| `stats.jsonc:12,20,21,24,27,28,29` | `Composition score` → `Construction Score`、`Memory cards composed` → `Memory cards constructed`、`Analyses performed` → `Psychoanalyses performed`、`Cards discarded for inner light` → `Cards discarded for Psychic Light`、`Compose tokens used` → `Construction tokens used`、`Analysis tokens used` → `Psychoanalysis tokens used` |
| `gameinfos.jsonc` | 用語の該当なし（確認済み）。説明文（`description`）に新しい用語との食い違いがあれば揃える（V-1 で grep） |
| `php/Material/TranslatableNames.php:118` | `Map of the Infinite Cloister`（カード名。そのまま） |

- ここに挙げた行は代表。**実装の PR は「用語の検査」（§3.10）を先に入れて、検査が 0 件になるまで直す**。翻訳の抽出（`_()` と `clienttranslate()`）の対象は全部で約 770 か所（重複を除いて約 570 種）。
- 翻訳済みの日本語（BGA の翻訳機構）は英語の原文をキーにするので、原文を変えると日本語訳が外れる。**日本語訳は作者が Studio の翻訳ツールで改める**（V-1 の PR で、変えた原文の一覧を `docs/publishing/` に出す。作者の作業として報告する）。

### 3.10 描画の保護と Studio の検査（K）

#### (N-14) `addActionButton` の params に undefined を渡さない

- 姉妹の `ui/buttons.js` の `definedParams()`（値が `undefined` のキーを落とす。`classes`・`title`・`tooltip` を対象）と同じものを、`ui/buttons.js` として足す。**入口は 1 つ**: `ActionState.button` と `flushButtons`（`states/ActionState.js:153-168`）、`MoveState.button`・`flushButtons`（`states/MoveState.js:84-100`）、`FreeActionsUi.js:63` の `addActionButton` の呼び出しはすべて、この関数を通す。
- 該当箇所の洗い出し: `tooltip: cond ? undefined : _('…')` が上表の 14 か所。**本物の BGA が `tooltip` の undefined で落ちるかは【未確認】**（姉妹で落ちたのは `classes`。`title`・`tooltip` は念のため落とすと姉妹も決めた）。
- **プレビューの代用品を厳しくする**: `scripts/preview/preview.js` の `addActionButton`（`:111-`）で、`options` に値 `undefined` のキーがあれば**例外を投げる**（本物の BGA が `classes` を `split` して落ちるのと同じに）。プレビューの全場面（`npm run preview:shots`）が例外なしで通ること。
- 単体テスト（`tests/js/action-bar.test.mjs`）: `definedParams` が undefined のキーを落とす。構造のテスト（`tests/js/` に新設）: `src/modules/js/states/` で `addActionButton(` を直接呼ぶのは `buttons.js`・`ActionState.js`・`MoveState.js`・`FreeActionsUi.js` の入口だけ。

#### (N-15) 描画の途中の例外で画面が止まらない

- `ActionState.render`（`:122-137`）と `MoveState` の描画（`render` に相当するメソッド）を、姉妹の `runGuarded` と同じ形で保護する: `try { … } catch (e) { console.error(e); this.bga.statusBar.setTitle(_('${you} cannot continue because of an error. Please reload the page'), …); }` ではなく、**状態を保ったままステータスバーに理由を出し、[Reset] 相当（今の状態の入り直し）のボタンを 1 つ出す**。ただし本ゲームは 010 で Reset を廃止した（010 §2.3）ので、ボタンは **`Reload the screen`（`this.onEnteringState` を再実行）** にする。例外は `console.error` に残す。
- 状態クラスが `render` を上書きすることを禁じる構造のテスト（`draw()` を上書きする。姉妹の `tests/js/render-guard.test.mjs` に相当）。派生クラスが `refresh`・`render` を定義していないこと。
- **プレビューの検査**: 全場面で `console.error` と `pageerror` が 0 件（今の `shoot.mjs` の検査を維持）。保護が働いた画面（`data-error`）は撮影で失敗にする。
- （V-1 で調整: 入口は `ui/buttons.js` の `addButton`（`definedParams` を通して `addActionButton` を呼ぶ）の 1 つにした。`ActionState`・`MoveState`・`FreeActionsUi` はこれを呼ぶ。保護は `states/render-guard.js` の `runGuarded`・`showRenderError`。`ActionState.render` / `MoveState.render` が `renderAll` を包み、例外時は理由 `This step could not be displayed` と `Reload the screen`（状態へ入り直す）を出し、`<html>` に `data-ir-render-error` を付ける。保護は例外を `console.error` に出すので、`shoot.mjs` の既存の検査で失敗になる。構造のテストは `tests/js/render-guard.test.mjs`。用語の検査の単体テストは `scripts/lint/check-terms.test.mjs`（`npm run test:lint`）に置いた）

#### (studio lint) Studio のコード検査の移植

- 姉妹の `scripts/lint/check-studio.mjs`（PHP の禁止関数 `exec` 等・非推奨の `_()`・`player_score`、CSS の `@import`）を、このリポジトリへ移植する（`scripts/lint/check-studio.mjs` と `.test.mjs`。`npm run lint:repo` から呼ぶ。004 の「Studio の検査」の項に追記）。対象は `git ls-files src` の `*.php`・`*.css`（コメント・文字列も含む。Studio の検査が生のテキストを見るため）。
- **現在の違反 2 件をこの PR で直す**: `src/modules/php/States/GameEnd.php:26`（コメントの `player_score` → 「BGA の得点」と言い換える）、`src/irevolvethereforeiam.css:14`（コメントの `@import` → 「`@` で始まる取り込みの規則は使えない」などと言い換える）。SQL・コード中の `` `player_score` ``（バッククォート）は許す（姉妹と同じ）。
- **用語の検査**（§3.9。新設）: `scripts/lint/check-terms.mjs`。`_()`・`clienttranslate()` の引数の文字列と、`gameoptions.jsonc`・`stats.jsonc`・`gameinfos.jsonc` の英語の文字列から、禁止語（`compose`・`composition`・`analyze`・`analysis`（`Psychoanalysis` は許す）・`spirit`・`corridor`・`objective`・`inner light`・`wild move`・`persona`（`personality` は許す）・`card(s)`・`(s)`）を見つけたらエラー。例外の表（コード中の識別子には掛けない。カード名 `Map of the Infinite Cloister` のように用語表と無関係な語は個別に許す）。`tests/js/` に単体テスト。

### 3.11 ほかに見つけた点（L）

画像を審査者の目で見て、7 つの指摘とガイドライン（A.1・A.2・A.3・A.5・B.1・C.2・C.4・E.1・E.3）に照らして挙げる。重要度は【高】【中】【低】。

| ID | 点 | 根拠の画像 | 原因・直し方 | 指摘 | 重要度 |
| --- | --- | --- | --- | --- | --- |
| L-1 | **1366×768 で環が縦に切れる**（4 行のうち約 3 行しか見えない）。環の下端が見える高さ（638px）を約 130px 超える。010 No.1 の「下限」の帰結で、審査者は「盤面全体を一度に見せる」（C.4）に反すると見うる | `4p-late/1366x768-dark`（下端の HEPHAESTUS の行が途中で切れる） | 013 は W の下限を 150 → 160 に**上げる**（§3.3。床の下半分を読めるようにするため）ので、切れ方は少し増える（`Hb` 766 に対し見える高さ 638 前後）。ただし扉の張り出しを減らした（`RING_H_RATIO` 4.906 → 4.586）ので、同じ W なら環は 6.5% 低い。**環が収まらないことは許す**（未確定事項 No.5）。ステータスバーを 1 行にする（L-2）と約 40px 戻る。審査の依頼文で説明する（V-3） | C.4 | 中 |
| L-2 | **390px のステータスバーが 4 行・約 190px**（ボタン 4 個が 3 行に折り返し、タイトルと合わせて画面の約 1/4）。自己構成フェイズのボタンのラベルが長い（`Use psychoanalysis token (1)`） | `4p-late/390x844-dark`、`4p-recall/390x844-dark`（`Confirm` が灰で横に離れる） | §3.9 の表のとおりボタンのラベルを短くする（`Construction token (1)`・`Psychoanalysis token (1)`・`End Construction phase`）。ツールチップで補う。ボタンは BGA 標準のまま | A.2、C.4 | 高 |
| L-3 | **ツールチップが、説明する対象の隣の項目を隠す**。390px でパネルの「Construction score」のツールチップが、パネルの 2 行目（鍵の数）を覆う | `4p-late/390x844-dark-tip-panel-item` | `tip-placement.js` は「対象を覆わない」を守るが、**同じ行の兄弟の項目を覆う**ことは見ていない。パネルの項目は対象の下に出すとき 2 行目の鍵を隠す。直し方: パネルの項目のツールチップは**パネルの外側（パネルの下端より下）**に出す（`placeTip` に「避ける矩形」〔対象の親のパネル〕を渡す）。011 §6 の検査 7 に「兄弟の項目を隠さない」を足す（任意） | B.1 | 低 |
| L-4 | ツールチップの中の鍵・錠前・Tour bonus のアイコンが点（A）。同じ原因 | `4p-late/1920x1080-dark-tip-room-floor` | §3.1 で直る | B.1 | 高 |
| L-5 | 空の山（灰色の板）が盤面の中で一番目立つ（B）。審査者は「何の部品か分からない面」と見る | `4p-compose-pay/1366x768-dark` | §3.2 で直る | R5 | 高 |
| L-6 | **自分の領域の上の行（初期自我・強化自我・目標・トークン）が 2 段**（自我カードの下の名前の行とトークンの行が離れる）で、手札までに約 200px の前置きがある。xl で手札の最初の行が見える範囲を狭める | `4p-late/1920x1080-dark` | 自我カードの下のキャプション（012 の既定で Off になると約 16px 減る）。トークンは自我カードと同じ行に出す余地がある（幅 556 に 自我 3 枚 `3 × 128 = 384` + トークン 5 個 `5 × 56` が入らない）ので、**トークンを手札のレールの右（ラベルの行）に移す**案（未確定事項 No.3）。013 では行わない | A.1、R4 | 低 |
| L-7 | **narrow で手札が 4 列（89px）**で、012 の面の文字（約 5px）は読めない | `4p-late/390x844-dark-full` | §3.5.2 で 3 列（116px）にする。それでも文字は約 7px で、012 でタップ拡大などを扱う | A.5、E.1 | 中 |
| L-8 | narrow の精神トラックが小さい（`c` = 120）。コスト・ボーナスの文字が約 8px | `4p-analysis/390x844-dark` | §3.7 の `cs` = 184 | A.5 | 中 |
| L-9 | **手札の枚数のアイコン・数字がパネルの値と離れて見え、「8」がアイコンに被る**（A の一部） | `4p-late/390x844-dark` | §3.1 | A.3 | 高 |
| L-10 | 色だけで区別する箇所の点検: パネルの鍵 4 種（色 + 絵柄。A で絵が見えるようになる）、プレイヤー名の色（ミープルの形つき）、精神トラックのキューブ（色。縁の絵柄はない）。キューブは階層に載るだけで、持ち主はミープルの形でなく色 | `4p-analysis/1366x768-dark`（トラックの下のキューブ列） | キューブの持ち主はツールチップ（`ui/tip-content.js`）で名前が分かる。色覚の配慮として、キューブの上にプレイヤーの頭文字 1 文字を小さく（12px）載せる案を未確定事項 No.4 に挙げる | E.1 | 低 |
| L-11 | 周遊ボーナスのアイコン（レベル 2 の床の右下の絵）と床アクションのアイコンは**紙の印刷のまま**で、1920 で 22px 前後。英語の説明はツールチップだけ | `4p-late/1920x1080-dark` | 012 で床カードの面に英語の説明を重ねるかを決める（013 は触れない） | A.5 | 中 |
| L-12 | ステータスバーに `Hand` の `Discard 2 for Psychic Light` ボタンが**手札のレールの右端に浮いて**見える（BGA 標準のボタンだが、手札の外・上の行にある） | `4p-late/1920x1080-dark` | 011 §8 の決定（`destination` でレールに置く）。手札のレールの中なので「浮いた操作」ではない。ボタンの上下の余白だけ詰める（上の行と 4px 以内） | R6 | 低 |

- （L-3 は V-1 で実装: パネルの項目のツールチップは、対象の矩形をパネル全体まで広げて `placeTip` に渡すので、パネルの兄弟の項目を覆わない。）
- （L-12 は V-2 で調整: 手札のレールの右端のボタンの下の余白を 6px → 4px に詰めた。手札のレールのラベルの行とボタンの行は別なので、ボタンは上の行（トークン）に 4px 以内にはならないが、手札の上の行を取りすぎない高さに収めた。）
- （山札・捨札の札 `Lv1 Discard 15` が 1 行に収まらない幅（カード幅 104px 未満。wide・medium の 96px）では、`#ir-root` の `data-pile-short` を `Layout.js` が付け、narrow と同じ短い形 `Lv1 15` にする（V-2）。精神 Tier 2・4 の BONUS や M089 の `energy_free`（×つきのエネルギー）は、スプライトの細い × をやめ、エネルギーの塊の上に SVG の太い × を重ねる（`ui/effect-formula.js`。V-2）。）

### 3.12 実装の分け方（CSS が 1 ファイルなので順番に。1 PR 1 タスク）

| ID | 内容 | 含む点 | 依存 |
| --- | --- | --- | --- |
| V-1 | 見た目の不具合・用語・保護・lint | A（スプライトの切り詰めとアイコン）、B（札）、C（扉 0.415 W・張り出し 0.22 W・錠前アイコンの常時表示・W の下限 160・`RING_H_RATIO` 4.586・xl/wide/medium の判定）、G（使用済み）、I（用語。文字列の変更と `check-terms.mjs`）、J（ステータスバーの文）、K（`definedParams`・プレビューの代用品・`runGuarded`・`check-studio.mjs` と現在の違反 2 件）、L-2・L-3・L-4・L-5・L-9 | T-013（本書の承認）。012 とは独立（ただし文字列の変更が 012 の面の文字と重なる場合は 012 に合わせる） |
| V-2 | 配置 | D（`#ir-others`・xl の案 B〔右の列 = 自分の手札まで、全幅 = 自分の自己構成済み → 他〕・wide の領域・自己構成済みの付け替えと構造のテスト）、E（`--ir-wh`・手札の大きさ）、F（キャプションの 2 行・目標の注記）、H（精神トラックの木・強化自我の山・目標・`cs`/`c`）、L-7・L-8 | V-1、**012 の L-2（面の差し替え）の後**（手札の大きさと面の文字を一緒に確かめるため） |
| V-3 | 仕上げ | `docs/development/ui-conventions.md`（このゲーム版。姉妹のものを手本に 1 ページ。`CLAUDE.md` からリンク）、`docs/publishing/alpha-studio-check.md` の更新、審査の依頼文の英語の案 `docs/publishing/alpha-request.md`、009・010・011 への「（013 で変更: …）」の反映、受け入れ条件の確認、作者の Studio での確認の依頼 | V-2 |

各 PR は、プレビューの撮り直し（`npm run preview:shots`。dark の 4p-late・4p-early・4p-compose-pay・4p-analysis・4p-recall・2p-setup・3p-mid・4p-end の 390 / 1366 / 1920）を添付し、`npm run lint` と `Lint gate` が通ること。

## 10. 試作（Git 管理外）

`build/design-notes/ui/` に残した（再現は `proto.mjs`。既存の CSS をプレビュー上で上書きし、DOM を `#ir-others` に付け替える使い捨てのスクリプト）:

| ファイル | 内容 |
| --- | --- |
| `proto-xl-1920.png`、`proto-xl-1920-full.png` | 1920×1080（見える高さ 950）の `4p-late`。扉 0.46 W（旧案。新案の 0.415 W は下の `proto-xl2-*`）、枚数の札をカードの内側へ、鍵のアイコン、手札 176px × 3 列、`c` = 128、精神トラックの隙間 0、強化自我の山を第三階層の右隣、使用済みの新しい見せ方 |
| `proto-xlB-1920.png`、`proto-xlB-1920-full.png` | 案 B（xl で自己構成済みを全幅の行に）の 1920×1080 の `4p-late`。ページ全体 3249px で、環の下・左の空白は約 230px |
| `proto-xl2-door415.png`、`proto-xl2-crop.png` | 採用案（扉 0.415 W、張り出し 0.22 W）の 1920×1080。W は旧式のまま 158 で、床カードの下半分（部屋名・床アクション）が扉に覆われないこと、扉が部屋名の字の約 6px 上で止まることを確認 |
| `proto-wide-1366.png`、`proto-wide-1366-full.png` | 1366×768 の `4p-late`。自分の領域を全幅、手札 190px × 5 列、`c` = 138 |
| `spirit-tree-nogap.png` | 精神カード（R5・R4・R3a・R3b・R2・R1a・R1b）の画像を隙間 0 で並べたもの（絵の道がつながる確認） |

試作で確かめたこと: (1) 扉 0.415 W（張り出し 0.22 W）で部屋名・床アクションが全部見える（`proto-xl2-crop.png`）、(2) 鍵が高さ 18px 前後で読める、(3) 手札 176px で効果文の外形が読める（012 の面の文字は別）、(4) 枚数の札が下の部屋に被らない、(5) 使用済みのカードの絵・枠が読める、(6) 精神トラックが隙間 0 でつながる。**試作で確かめられなかったこと**: (a) 実装の `#ir-others` の DOM での Stock の動き（アニメーション）、(b) xl の後半で環の下が空くこと（案 A の欠点。案 B で約 230px に減ったことを `proto-xlB-1920-full.png` で確認）、(c) wide の `c` = 138 の縦の収まり（試作は 136 で近似）。

## エッジケース

| 状況 | 挙動 |
| --- | --- |
| 他プレイヤーが 1〜2 人（2・3 人プレイ） | xl・wide の `#ir-others` は 1〜2 領域。中央寄せ。目標は 3 枚（2 人）で 1 行。精神トラックは同じ |
| 手札 9 枚（`HandLimitDiscard`）、自己構成済み 10 枚以上 | 折り返して縦に伸びる（縮小しない。009 §3.11）。xl の手札は 3 行、警告のタブは今のまま |
| 観戦者・リプレイ | 自分の領域がない。`#ir-others` に全員（xl・wide でも自分の列なし。`me` と `built` を出さず、環・共通の列を中央寄せ） |
| xl で自己構成済みが 0 枚 | `built` はレールのラベル（`Your constructed cards`）だけの細い行（約 30px）。カードを加えるアニメーションの行き先は行の左端 |
| xl で手札が 9 枚以上で右の列が環より長い | 空白は約 1000×300px まで（手札 3 行が上限。9 枚でも 3 行）。それ以上は伸びない。10 枚以上（獲得の途中）は行が増え、空白が増えるが一時的 |
| xl と wide の境目で配置が切り替わる | 自己構成済みのレールの親を付け替える（作り直さない）。`Layout.js` の `onLayoutChange` で 1 回。カードの移動アニメーション中に切り替わっても、アニメーションは `body` 直下の animation-surface 上（003 §6.2）なので壊れない |
| 強化自我がまだ出ていない | 山は第三階層の右隣に置く（山札があるので空ではない）。強化自我の山が空になったら破線の枠 |
| 目標が 0〜2 枚獲得済み | 獲得した目標は詰めて表示（空き枠は出さない）。最後の行は左詰め |
| `Wc` が境目（xl・wide の境目付近）で行き来 | ヒステリシス 24px（`resolveSizes`）。`P_x` の変更で境目は 8px 動くだけ |
| 扉が最も狭い narrow（W = 81 で扉 33.6px） | 錠前のアイコン（幅約 19px。レベル 2 は縦に 2 つ約 38px）が収まる。扉の高さ 0.578 W = 47px |
| 山札が空（0 枚。レベル 1・2 のどちらでも） | 枠だけ + 札 `Lv1 Deck 0`（山札切れは全員敗北。001） |
| 使用済みのカードが選べる（`ir-can`）・選択中 | 使用済みの彩度を落とす見せ方の上に、操作の見た目（011 §5.1）が重なる。札 `Used` と選択の印は別の位置（上端中央と右上） |
| 英語以外の言語（BGA の翻訳） | 用語表の原文を変えるので、日本語訳は作者が改める（§3.9）。札の `Lv1`・`Deck`・`Discard` も翻訳対象 |
| `definedParams` を通らない呼び出し | 構造のテストで検出（§3.10）。プレビューの代用品が例外にする |

## 未確定事項

ルールの不明点はない（UI の好みと技術の確認だけ）。作者への質問は不要で、メインエージェントが決めてよい点を挙げる。

| No. | 質問 | 暫定案 | 回答 |
| --- | --- | --- | --- |
| 1 | xl の後半で環の下・左に約 1000×700px の空白が残る。案 B（右の列 = 自分の名前・自我・目標・トークン・手札、環・共通の列・右の列の下の全幅 = 自分の自己構成済み → 他プレイヤー）にするか | 案 B にする（§3.5.1）。理由: 試作で案 A は環の下に約 1000×700px の空白が残り、審査の指摘 1・4 に当たる | 確定（メインエージェント、2026-12-14）。案 B を採用 |
| 2 | 床の下半分を読めるように、(a) 扉の幅を 0.415 W・張り出しを 0.22 W に縮め（紙は扉 0.71 W・張り出し 0.64 W）、(b) 錠前を印刷でなくアイコンで常に重ね、(c) W の下限を 150 → 160 に上げ、xl の W を 158 → 166 に上げる（その代わり精神・目標のカード幅 c は 128 → 118）。許すか | 許す（§3.3）。c を優先して W を戻す案もある（W = 158・c = 128）が、作者の指示（核となる情報はホバーなしで読める）を優先する | 確定（メインエージェント、2026-12-14）。許す |
| 3 | 自分の領域の「トークン」を手札のレール（ラベルの行の右）へ移すか（xl で手札の最初の行を約 54px 上げる） | 013 では行わない（手札のタブのボタン `Discard 2 for Psychic Light` と同じ行になり、込み合う） | 確定（メインエージェント、2026-12-14）。行わない |
| 4 | 精神トラックのキューブに、プレイヤーの頭文字を載せるか（色覚の配慮） | 載せない（ツールチップで名前が分かる）。審査で指摘されたら足す | 確定（メインエージェント、2026-12-14）。今回は載せない。ただし V-3 で、プレイヤー設定による印（プレイヤー番号をキューブの上に出す）を検討する項目として残す |
| 5 | 1366×768 で環が縦に切れること（W の下限 160）を許すか | 許す（C.4 に反するが、見える高さ 520 に 4 行は収まらない）。下限を下げると床の下半分（57px → 53px 以下）が読めなくなる | 確定（メインエージェント、2026-12-14）。許す |
| 6 | 目標カードの改名（`Wild Move Key Goal` → `Omni-Move Key Goal` など）を、サイト側のカードデータの原本（`card.csv`）にも起票するか | 起票する（絶対ルール 9。V-1 の PR で、サイトの英語名の有無を確認してから） | 確定（メインエージェント、2026-12-14）。起票は不要。サイト側 `card.csv` のヘッダーは `card_id,lv2_id,card_name,id_name,n_card,original_id,level,engine,e1,e2,cost,r,otype,score,condition,effect` で、目標カードの英語名の列がない（列があれば起票する）。`faq.csv` に英語名の記述があるかは V-1 の PR で確認する |
| 7 | 本物の BGA が `addActionButton` の `tooltip: undefined` で落ちるか | 【未確認】。`definedParams` で落とすので結果は同じ | 確定（メインエージェント、2026-12-14）。`definedParams` で対応 |

## 受け入れ条件

- [ ] **原則**: 全配置（360〜2560）で、核となる情報の数字が高さ 12px 以上、アイコンが見かけの高さ 18px 以上（`checks.mjs` の新検査。床アクションの重ね（012）・錠前のアイコン・パネルの鍵と手札・ステータスバーの鍵・トークン・エネルギーとスコアのアイコン）。床カードの下半分が扉に覆われず、§3.3 の表の高さ（390 幅で 32px 以上、1920 幅で 59px 以上）で 012 が床アクションを重ねられる
- [x] **A**（V-3 で確認: preview:shots 全場面 × 4 サイズ〔ダーク〕と 4p-late・4p-move-plan のライトで自動検査の警告 0、画像を目視。実機は未確認）: パネル・ステータスバー・ツールチップ・ログの鍵が見かけの高さ 18px 以上（錠前も同じ）に見える（検査 1。`checks.mjs`）。手札のアイコンが数字に重ならない（検査 2）。`scripts/check-sprites.mjs` が通る
- [x] **B**（V-3 で確認: preview:shots 全場面 × 4 サイズ〔ダーク〕と 4p-late・4p-move-plan のライトで自動検査の警告 0、画像を目視。実機は未確認）: 山札・捨札の枚数の札がカードの内側に収まり、下の部屋に被らない。空の山は枠だけ。レベル・山札/捨札の区別が札で分かる（390・1366・1920）
- [x] **C**（V-3 で確認: preview:shots 全場面 × 4 サイズ〔ダーク〕と 4p-late・4p-move-plan のライトで自動検査の警告 0、画像を目視。実機は未確認）: 全配置で、扉が床カードの下半分（上端から 50% より下）を覆わず（重なりが 49.9% 以下）、全 12 部屋の部屋名と床アクションが見える。錠前のアイコンが全配置で見かけ 18px 以上。`RING_H_RATIO` 4.586・W の下限 160 で、1920×1080 の環が見える高さに収まる（Hb 793 ≤ 810）。1366×768 は収まらないが W = 160（未確定事項 No.5）
- [x] **D**（V-2 で調整: 右の列 = 自分の名前・自我・目標・トークン・手札。全幅 = `Your constructed cards` → 他。空白は環の下の約 170px。数値は §3.5.3 の V-2 の表）: 1920×1080（4 人・後半）で、右の列が自分の名前・自我・目標・トークン・手札だけで、環・共通の列・右の列の下の全幅に、自分の自己構成済み（レールのラベル `Your constructed cards`、1 行に入るだけ）→ 他プレイヤー（2〜3 列）が並ぶ。環の下の空白が約 300px 以下。ページの高さが旧（3766px）より短い（試作 3249px）。自己構成済みの付け替えでカードの移動アニメーションが壊れない。wide で自分が全幅・他が下。010 No.2・No.8 が保たれる。350〜2560 の全幅で横スクロールなし・盤面の左右 8px 以上
- [x] **E**（V-2 で調整: wide の手札は `min(190, floor((Wc − 12 − 4g) / 5))`、medium は `min(176, …)`。narrow は 3 列）: 手札が xl 176px（3 列）・wide 190px（5 列）・medium 176px・narrow 3 列。8〜9 枚でも破綻しない。自己構成済み・場札の大きさは変わらない（`tests/js/layout.test.mjs` に §3.5.3 の表の 8 画面）
- [x] **F**（V-2 で調整: 目標の注記 `${x} now → ${points} pts` / `Claimable: +${points} pts`）: キャプションが 2 行まで。目標の注記が 1 行の短い文。切れて意味が不明な表示がない
- [x] **G**（V-3 で確認: preview:shots 全場面 × 4 サイズ〔ダーク〕と 4p-late・4p-move-plan のライトで自動検査の警告 0、画像を目視。実機は未確認）: 使用済みのカードの絵・文字が読める。札 `Used` が面の中央を隠さない。大きさは変わらない
- [x] **H**（V-2 で調整: 強化自我の山は目標と 1 つの 2 列の格子。`c`・`cs` は新しい面の幅 137px 以上。§3.7 の注記）: 精神トラックが隙間 0 でつながる（画像で確認）。強化自我の山が第三階層の隣、目標が 1 つのまとまり（最後の行は左詰め）。`c` / `cs` が §3.7 の式で、環の高さに収まる
- [ ] **I**: 用語検査（`check-terms.mjs`）が 0 件。画面・ログ・エラー文・ステータスバー・stats・gameoptions に旧語がない。目標の名前が client と server で一致する
- [x] **J**（V-3 で確認: preview:shots 全場面 × 4 サイズ〔ダーク〕と 4p-late・4p-move-plan のライトで自動検査の警告 0、画像を目視。実機は未確認）: 支払いのステータスバーの文が §3.6 のとおり。鍵が読める大きさ
- [x] **K**（V-3 で確認: preview:shots 全場面 × 4 サイズ〔ダーク〕と 4p-late・4p-move-plan のライトで自動検査の警告 0、画像を目視。実機は未確認）: `definedParams` を通る。プレビューの代用品が undefined で例外にする。`ActionState`・`MoveState` の描画が保護されている。`check-studio.mjs` が通り、現在の違反 2 件が直っている
- [ ] **L**: L-2・L-3・L-4・L-5・L-9 が直っている。未対応（L-1・L-6・L-10〜L-12）は理由を V-3 の PR に書いた
- [ ] V-3: `docs/development/ui-conventions.md`・`docs/publishing/alpha-studio-check.md`・`docs/publishing/alpha-request.md` が整い、009・010・011 に「（013 で変更: …）」を反映した。`npm run lint` と `Lint gate` が通る。作者が Studio で確認した
