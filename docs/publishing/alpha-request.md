# BGA への Public Alpha の審査の依頼（最初の依頼）

BGA の Public Alpha の審査を、作者が BGA の審査担当へ依頼するときの英語の文面の案と、その日本語訳、送る前の確認事項。

- このゲームは**まだ審査を受けていない**ので、「再審査」ではなく最初の依頼になる。姉妹 PROJECT EDGEWORTH（2026-11-27 の審査で UI を全面的に差し戻された）が受けた 7 つの指摘に、**審査の前に対応した**ことを、事実だけで簡潔に書く。
- 手順は [Pre-release checklist](https://en.doc.boardgamearena.com/Pre-release_checklist) の「Finally move to Alpha」のとおり: プロジェクト名の確認、「manage game」ページでリリースをビルドしてログを確認、**Request ALPHA status** を押す、届く確認メールに返信する（最終的なゲーム名、本番サーバーのユーザー名、ライセンスの承認のメール、例外があればその説明を書く）。下の文面は、その返信（または審査担当への最初のメッセージ）に貼る本文の案。
- 作者名は `<author name>` に置いてある。送る前に本名に直す（公開リポジトリなので、この記録には書かない）。
- **実機（Studio）で確かめていないことは書いていない。** 確認が済んだら、末尾の「Studio での確認（任意の追記）」を事実どおりに足す。

## 英語の文面（案）

```text
Hello,

I would like to request Public Alpha status for "I Revolve, Therefore I Am" (BGA Studio project "irevolvethereforeiam"), a 2-4 player engine-building game by Danjiri Concerto. I am the designer and publisher. [license approval: attach BGA's license confirmation or paste its reference here]

This is our first request. Because PROJECT EDGEWORTH (our other project, also from Danjiri Concerto) received detailed UI feedback in its review, I applied the same guidelines to this game in advance. What I did for each of the seven points:

1. Overall structure (A.1, C.4): The play area is a dark table with the cloister, supply and player zones placed directly on it. No rounded containers, shadows or pill badges; zones are separated by thin rules and small labels. The layout is centered and fluid.

2. Tooltips (B.1): One tooltip component is used everywhere. It opens on mouse hover, and on touch by a long press (a normal tap acts on the element). It stays inside the viewport below the status bar and does not cover its target. There are no title attributes.

3. Top area (A.1, A.2): There is no custom navigation or instruction panel. Instructions are one line in the status bar, and action buttons use the standard BGA buttons in the order primary, secondary, cancel.

4. Player areas (A.3): The standard player panels show only the score, the hand size and the keys. Your own area comes first; each panel has a button that jumps to that player's area. The floating jump-to widget is not used.

5. Readability and visual consistency (A.5, E.1): Cards, pieces and controls share one visual style. On desktop, the main information on the cards and the board (energy, score, keys, locks, floor actions) is drawn with numbers of at least 12 px and icons of at least 18 px, and cards in hand are 176-190 px wide. On phones some parts are smaller (some floor action icons, the score table of goal cards, the wide cards), and a long press opens an enlarged card with the full text. Interface text is at least 12 px with at least 4.5:1 contrast on the table, and states never rely on color alone.

6. Floating controls and responsiveness (C.4, E.3): The play area has no fixed or sticky elements and no nested scrolling. Interactive elements are at least 32x32 px. The layout adapts from 360 px to 2560 px wide.

7. Gameplay interactions (C.2): One highlight style marks selectable, selected, unavailable and target elements. Pressing an unavailable element shows the reason.

Card images and localization: the original cards print Japanese text, so I replaced the card faces.
- The card images are made from the original artwork files with the Japanese text removed. I also rearranged the layouts for readability: the paintings are cropped at the top and bottom, and numbers, keys and icons are enlarged. No words are baked into any image; what remains in the images are numbers, symbols and card numbers only (for example X, 2-3, I / II, O01).
- Card names, the headings of goal cards (Condition, Score) and the "Used" label on spent tokens are overlaid as translatable text. Card effects are shown as language-independent icon formulas; the full effect text is in the tooltip and is translatable. The icons are cut from the author's original artwork; about 20 icons that did not exist in the original (for example card, floor and room symbols and connectors) are simple geometric shapes.
- All other game text is marked for translation (JS _() and PHP clienttranslate()). Game options, preferences and statistics use the standard options files.

I checked points 2, 5 and 6 with a script in a local preview (not on BGA Studio), at 390, 768, 1366 and 1920 px wide, in all 12 game states in the dark theme and in 2 game states in the light theme: overflow, fixed/sticky elements, target size, title attributes, text size, nested scrolling, tooltip position, icon size, and the room doors not covering floor cards. It reports no warnings. I have not yet checked these on BGA Studio itself; I will fix anything the review finds.

Best regards,
<author name>
Danjiri Concerto (designer and publisher)
```

## 日本語訳（作者が内容を確認する用。送らない）

こんにちは。

『我廻る、故に我あり』（BGA Studio のプロジェクト名 `irevolvethereforeiam`。だんじり協奏曲の 2〜4 人用のエンジン構築ゲーム）の Public Alpha を申請します。私はデザイナー兼出版社で、[ライセンスの承認: BGA のライセンス確認の添付、またはその参照をここに差し込む]。

最初の依頼です。姉妹プロジェクト PROJECT EDGEWORTH（同じだんじり協奏曲）が審査で UI の詳しい指摘を受けたので、同じガイドラインをこのゲームに先に当てはめました。7 つの指摘ごとにしたこと:

1. 全体の構造: 暗い卓の上に、回廊・共通の場・プレイヤーの領域を直接置いた。角丸の箱・影・丸い札はなく、区切りは細い線と小さなラベル。中央寄せで可変の幅。
2. ツールチップ: すべて 1 つの部品。マウスはホバー、タッチは長押し（ふつうのタップは操作）。画面内・ステータスバーの下に出て、対象を覆わない。`title` 属性は無い。
3. 上部: 独自の案内パネルは無い。案内はステータスバーの 1 行。ボタンは BGA 標準で、主 → 副 → 取り消しの順。
4. プレイヤーの領域: 標準のパネルには得点・手札の枚数・鍵だけ。自分の領域が先で、各パネルにその人の領域へ移るボタンがある。浮いたジャンプのボタンは使わない。
5. 読みやすさ・一貫性: カード・コマ・操作が 1 つの見た目。PC では、カードと盤面の主な情報（エネルギー・スコア・鍵・錠前・床アクション）を、数字 12px 以上・アイコン 18px 以上で描き、手札は幅 176〜190px。スマホでは一部（床アクションの一部のアイコン、目標の得点表、横長のカード）が小さく、長押しの拡大で全文が読める。画面の文字は 12px 以上、卓の上の文字は 4.5:1 以上のコントラスト。状態を色だけで伝えない。
6. 浮いた操作・レスポンシブ: ゲーム領域に fixed / sticky と入れ子のスクロールは無い。押せる要素は 32×32px 以上。幅 360〜2560px に対応。
7. 操作の分かりやすさ: 選べる・選択中・選べない・対象を 1 つの強調で示す。選べないものを押すと理由を出す。

カード画像と翻訳: 元のカードは日本語の文字が印刷されているので、カードの面を差し替えた。

- 画像は、原稿の元データから日本語の文字を消したもの。読みやすさのために配置も組み直した（絵の上下を切り、数字・鍵・アイコンを大きくした）。画像に言葉は焼き込んでいない。画像に残るのは数字・記号・カード番号だけ（X、2-3、I / II、O01 など）。
- カード名、目標カードの見出し（Condition・Score）、使用済みトークンの `Used` は翻訳できる文字で重ねる。効果は言語に依存しないアイコンの式で表し、全文はツールチップ（翻訳できる）に出す。アイコンは作者の原稿から切り出したもので、原稿に無かった約 20 個（カード・床・部屋の記号やつなぎなど）は単純な図形。
- その他の文字はすべて翻訳の対象（JS の `_()`、PHP の `clienttranslate()`）。ゲームオプション・設定・統計は標準のファイルを使う。

2・5・6 の指摘は、手元のプレビュー（BGA Studio ではない）で、幅 390・768・1366・1920px で、ダークは全 12 場面、ライトは 2 場面について、スクリプトで確かめた（はみ出し、fixed / sticky、押せる大きさ、`title` 属性、文字の大きさ、入れ子のスクロール、ツールチップの位置、アイコンの大きさ、部屋の扉が床カードを覆わないこと）。警告は 0 件だった。BGA Studio 自体ではまだ確かめていない。審査で見つかった点は直す。

敬具
`<author name>` / だんじり協奏曲（デザイナー兼出版社）

## 送る前の確認事項

1. **Studio での確認**（作者）: [alpha-studio-check.md](alpha-studio-check.md) の A〜D を済ませ、直す点があれば直す（約 30 分）。
2. **翻訳**: 日本語訳は Beta 後の翻訳者の作業になる見込みで、Alpha の前に必須ではない（公式文書で入力の手順は確認できていない。[translations-ja.md](translations-ja.md)）。英語の原文は、`npm run build:translations-ja` の CSV で一覧できる。作者が英語の文（特にカードの効果文・ログ・エラー文）を最後に読む。
3. **英語の文面**: 上の文面の「実機で確かめていない」の段落は、Studio での確認が済んだら事実どおりに書き換える。
4. **ライセンス**: 文面の冒頭の `[license approval: …]` は、まだ済んでいない作者の作業の差し込み。BGA からの承認のメール（[bga-license.md](bga-license.md)）が届いたら、その添付または参照に置き換える。X の投稿・申請フォームも作者の作業。
5. **メタ画像**: Box・Icon を Game Metadata Manager に登録（Alpha まで必須。Title・Banner は Beta まで、Display は Release まで。手順は [meta-images.md](meta-images.md)）。
6. **ゲームリリースのビルド**: 「manage game」ページでビルドし、ログを確認する。

### Pre-release checklist の対応表（2026-12-15 に公式文書で確認した項目の現状）

「済」は、このリポジトリのコード・検査・文書で確かめたもの。「未確認」は、Studio や BGA の画面でしか確かめられないもの。

| # | 項目（公式の Move from Dev to Alpha） | 現状 |
| --- | --- | --- |
| 1 | BGA のライセンス | 作者の作業（告知は公開済み。X の投稿・フォームは作者。[bga-license.md](bga-license.md)） |
| 2 | メタ情報が正確 | 済（`gameinfos.jsonc`。BGG_ID 481968 設定済み）。最終確認は作者 |
| 3〜4 | 3D の箱の画像・出版社のアイコン、メタ画像のアップロード | 画像は生成済み。**登録は未**（作者が管理画面から。[meta-images.md](meta-images.md)）。出版社アイコンは任意で未用意 |
| 5 | 使っていない画像を `img/` から消す | 済（`src/img/` は 8 ファイルのスプライトだけ。`npm run lint:assets`） |
| 6 | 小さい画像をスプライトにまとめる | 済（カード・UI を 8 枚のスプライトに） |
| 7〜8 | 画像 1 枚 4MB 未満、総量 15MB 未満 | 済（総量約 4.3MB。`npm run lint:assets` で上限を検査） |
| 9〜10 | フリーのフォント・音 | フォントは **EB Garamond**（SIL Open Font License 1.1。Google Fonts の `EBGaramond[wght].ttf` から、英字だけ・太さ 400/700/800 の woff2 を `scripts/fonts` で生成して `src/fonts/` に同梱。ライセンスは `src/fonts/OFL.txt`）。BGA の `fonts` ディレクトリの規則（woff2・空白のないファイル名・ライセンスの .txt）に沿う（仕様書 [015](../specs/015-card-face-finish.md) §5）。日本語は書体を同梱せず、明朝系の端末の書体に落とす。音ファイルは無い。効果の式の数字は標準のゴシック |
| 11 | `giveExtraTime()` | 済（`States/NextTurn.php`）。動作は Studio で未確認 |
| 12 | `getGameProgression()` | 済（`Game.php`）。値の妥当性は Studio で未確認 |
| 13 | zombie の処理 | 済（`States/` の各状態に `zombie()`）。Studio で未確認 |
| 14 | 意味のある統計 | 済（`stats.jsonc`。テーブル 3・プレイヤー 20 前後） |
| 15 | 通知の整理 | 済（ログの文は仕様書 007）。ログの量は Studio で未確認 |
| 16 | 同点の処理（`player_score_aux`・`tie_breaker_description`） | **不要**（001 §15 と `States/GameEnd.php` のとおり、勝者だけ 1 点・他は 0 点で、同率になるのは全員敗北のときだけ。意図どおり。`tie_breaker_description` は空のまま） |
| 17〜18 | DB の扱い（トランザクション・スキーマ変更をしない。終局と拡張に耐える） | 済（`dbmodel.sql` のみで、プレイ中にスキーマ変更・TRUNCATE はしない）。Studio で未確認 |
| 19 | `bgaPerformAction` は本当のプレイヤーの操作だけ | `bga.actions.performAction` を呼ぶのは状態クラス（`ActionState`・`MoveState`）の操作だけ。タイムアウトの空操作は使っていない。全箇所の見直しは未 |
| 20 | BGA の UI ガイドライン | 先回りで対応（011・013）。審査で確認 |
| 21 | 英語の文の校正（句読点・大文字・現在形・性別に中立） | **作者の最終確認**（`docs/publishing/card-texts-review.md`、`npm run build:translations-ja` の CSV。`check-terms` で用語は検査済み） |
| 22 | 横に埋まらない場合の中央寄せ | 済（プレビューの検査で左右の余白 8px 以上）。Studio で未確認 |
| 23 | 拡大でぼやけたら `background-size` と高解像度の画像 | 済（スプライトは表示の 2 倍以上の解像度。ベクターのアイコン）。Studio で未確認 |
| 24 | 自明でない図にツールチップ | 済（`ui/Tips.js`） |
| 25 | 文字を翻訳できるようにし、翻訳を試す | 翻訳できる形は済。**`&dummyTranslations` での確認は未**（[alpha-studio-check.md](alpha-studio-check.md) の D） |
| 26 | CSS のクラス名に接頭辞 | 済（`ir-`） |
| 27 | デザインの意見・第三者のテストを開発者フォーラムで募る | **未**（作者の判断で、Alpha の後でもよい） |
| 28 | ダークモードで読める | プレビューで確認済み。**Studio のライト / ダークは未確認**（A・C） |
| 29 | minified JS / CSS で動く | **未確認**（003 の未確定事項 No.3。`modules/js/` の相対 `import` が minify 後も動くかは、Studio の「Use minified JS」で確かめる） |
| 30 | 観戦者で、非公開情報が出ない | プレビューの `--spectator`（4p-late・4p-recall・2p-setup × 1920x1080・390x844）で、エラー 0・自動検査の警告 0。DOM に手札のカードは 0 枚、部屋の裏向きカードは想い出カードのキーを持たない（想起中に公開された部屋のカードを除く）。サーバー側の観戦者の出力は `tests/Unit/Data/PublicViewTest.php`（`testSpectatorSeesNoHands`・`testFaceDownRoomCardsShowOnlyIdAndBack`）が検査する（今回は未実行）。プレビューの固定データはプレイヤー視点で作るので、**Studio の観戦者は未確認** |
| 31〜32 | ログからのリプレイ、終局後のリプレイ | **未確認**（Studio で、リプレイでエラーが出ないこと） |
| 33 | Chrome・Firefox（Edge・Safari は推奨） | プレビューの検査は Chrome のみ。**Firefox・Safari は未確認** |
| 34 | スマホまたは小さな画面 | プレビューで 360〜430px を確認済み。**実機は未確認**（B） |
| 35 | リアルタイムと追加の時間 | **未確認**（Studio で） |
| 36 | 待機画面との互換 | **未確認** |
| 37 | 不要な `console.log` の除去 | 済（`src/modules/js` に `console.log` は無い。`console.error` は描画の保護（`states/render-guard.js`）とカードの面の失敗（`cards/card-face.js`）の 3 か所。意図的なので残す） |
| 38 | PHP の不要なデバッグ出力の除去 | 済（本番に不要な出力は無いが、全体の目視は Studio の前に作者が一度） |
| 39 | 著作権のヘッダーに名前 | 済（`© だんじり協奏曲 (Danjiri Concerto)` を各ファイルに） |
| 40 | 不要なルートのファイルを misc へ | 該当なし（`src/` に不要なファイルは置いていない） |
| 41 | TypeScript・SCSS のソースは src へ | 該当なし（どちらも使っていない） |
| 42〜43 | 「Dry run build」と「Check project」 | **未**（作者が管理画面から。Dry run の「Scan translations」で、翻訳キーの一覧も確かめられる） |
| 44〜48 | プロジェクト名、リリースのビルド、Request ALPHA status、確認メールへの返信、待つ | 作者の作業（プロジェクト名は `irevolvethereforeiam`。正式名の変更が要るかは 44 で確認） |

## Studio での確認（任意の追記）

Studio での確認が済んだら、上の英語の文面の最後から 2 番目の段落を、確認した事実だけで書き換える。例: 「I also checked the tables on BGA Studio in Chrome at desktop and phone sizes, in both light and dark themes.」確認していないことは書かない。
