# 014: カード効果のアイコン表記

| 項目 | 内容 |
| --- | --- |
| ステータス | Approved（実装済み。作者の Studio での確認待ち） |
| 対応タスク | T-014（実装は L-2） |
| 作成日 | 2026-12-14 |
| 関連仕様書 | 012（BGA 用カード面。本書は §4.3〜§4.5 の効果文・想起効果、§6〜§8 の文、§11 の面用の短い文、§12 のツールチップを変える）、002（カードデータ）、008（カード効果）、013（UI の仕上げ） |

## 目的

カードの面では、カード効果・想起効果・自我・精神のボーナス・目標の条件を、**文でなくアイコンだけ**で表す。全文はツールチップに出す。文を小さく重ねるより、ホバーなしで読める大きさにでき、言語にも依存しない（BGA の審査の指摘 5、ガイドライン C.1）。

## 作者の決定（2026-12-14）

| No. | 決定 |
| --- | --- |
| 1 | 想い出カードの英語名は意訳してよい。1 行に収める |
| 2 | 想起効果もカード効果も、アイコンで説明する方向。部品 20 種 × 3 案・全効果の組み合わせ・カードの見本の一覧を見せ、推しの案で進めてよいかを尋ねた返事が「icon は data/illustrator/icons/ にもある。ないアイコンは作っていいよ」（推しの案で進める了承と解釈した。メインエージェント） |
| 3 | アイコンの原稿は `data/illustrator/icons/icons.ai` を使う。無いアイコンは作ってよい |
| 4 | 想い出カードの配置は 012 の案 A（絵の上下を切る）。No.2 と同じ問いに含めて尋ね、異論が無かったので進める（案 B へは設定 1 か所で戻せる） |
| 5 | 一覧を見た作者の指摘「想い出カードの札とかそれで読めるのかなあ。波線の枠線はそれでいいかな」: 実際の表示の大きさで読めることを条件にし、部品を描き直す。自己構成済みの破線の枠は確定 |
| 6 | アイコンが途中で切れないようにする（見本の歯車が切れていた）。カード効果と想起効果は背景色を変えて見分けやすくする。想起効果はベージュ |

## スコープ

- 対象: アイコンの部品、効果ごとの式、面での並べ方、想い出カードの英語名、ツールチップの欄の変更、検査。
- 対象外: 効果の内容・ルール（変えない）。床カードの床アクション（012 §5）。

## 仕様

### 1. 部品

**原稿にあるもの**（L-1 で切り出す。数字は付けない）:

| 分類 | キー | 出典 |
| --- | --- | --- |
| 種類 | `turn_start` `activated` `constant` `instant` `held`（砂時計・歯車・∞・稲妻・手） | icons.ai |
| アクション | `construct`（筆） `analyze`（脳） `move`（足跡＋開いた扉） | icons.ai |
| カードを得る | `draw`（山札＋矢印） `open`（場札＋矢印） `open_row`（場札だけ） `discard`（白い札＋矢印） | icons.ai |
| 資源 | `light` `wildkey` `energy` `energy_free`（×つきのエネルギー） `score` `wisdom` `will` `emotion` `wild` | icons.ai |
| つなぎ | `swap` `alt`、`:`・`+1` などは文字 | icons.ai |
| 人格 | `meeple_go`（黒の人格＋矢印） | icons.ai の黒い人格に矢印を足す |

**新しく作るもの**（SVG。L-2）:

| キー | 意味 | 図 |
| --- | --- | --- |
| mem / mem_back | 想い出カードの札（表 / 裏） | 太い額の絵と線 1 本のカード / 太い輪郭の扉 |
| mem1 / mem2 | レベル指定の想い出カード | 白い札に大きく I / II |
| floor / floor1 | 床カードの札（レベル指定つき） | 市松模様の床 / 市松の床に I |
| spirit / spirit_empty | 精神カードの札 / 心光の無い精神カード | 太い分かれ道 / 右上に破線の丸 |
| room1 / room2 | 部屋（床＋裏向きのカード） | 床と裏向きカードの 2 枚に大きく I / II（レベル 2 は金色） |
| recall | 想起効果 | 扉が開いて絵が出る |
| with_other / pass_other | 他の人格がいる部屋 / 通り過ぎる | 黒と灰色の人格（部屋は描かない） / 灰色の人格を越える矢印 |
| first | そのターンで最初の | 白い丸に 1st |
| tier_up / tier | 階層を上げる / 階層 | 階段＋上矢印 / 階段 |
| ~~light_table~~ | 心光の行使の割引 | 部品にせず、式に `{light} 1·1·2·2·3` と書く（記号の文字。何回目かの番号と 6 回目以降はツールチップ）。（L-2 で調整） |
| open_row | 場札だけ（矢印なし） | 破線の枠に札 2 × 3。icons.ai に単独の絵が無いので SVG で描いた。（L-2 で追加） |
| arrow / or | `=>`（⇒）/ 「どちらか」の斜線（床アクション） | 二重線の矢印を線で描く（フォントの ⇒ に頼らない）/ `per` と同じ斜線。（L-2 で追加） |
| tap | カードを横向きにする | 横向きのカードと曲がった矢印（L-2 で調整: 幅 66 → 54。矢印を札の左上に重ねて、式を 1 行に収める） |
| built / under | 自己構成済みカード / その下に重ねる | 破線の枠に 1 枚（自我 I01・I08 の印刷と同じ） |
| per | 1 つにつき | 斜線 |
| warp | 好きな部屋へワープ | 人格から ? の部屋へ飛ぶ破線の矢印 |
| lock_any | 移動コスト・精神分析コスト | 灰色の錠前（原稿の錠前を灰色に） |
| wildkey_unused | 万能移動鍵を使わない | 原稿のトークンに× |
| ego | 強化自我を得る | パズルの札 |
| win | 勝利 | 王冠 |
| turn_end | ターン終了時 | 砂時計＋赤い線 |
| hand | 手札 | 扇形の札 4 枚 |

- 新しい部品は、原稿の様式（黒の太い線、白い面、大理石の地、破線の枠）に合わせた**単純な図形**にし、SVG をコードとして手で書く。画像生成の AI は使わない。作者が描き直した絵が届いたら差し替えられるよう、キーで引く。
- 試作: `build/design-notes/mock/`（Git 管理外）の `icon-parts.png`・`icon-effects.png`・`icon-cards-and-names.png`・`icons.py`。試作の「移動フェイズ」（人格＋矢印）と「エネルギー 0」は、原稿にある**足跡＋扉**と**×つきのエネルギー**に替えた。
- **新しい部品は、高さ 18 px・22 px・30 px の等倍（DPR 1）で見て読めるものだけを採る**（拡大した絵だけで決めない）。規則: 高さ 48 の座標で、輪郭の線は 3.2 以上、中の線は 2.6 以上、1 つの部品に要素は 2〜3 個まで、薄い灰色の細い線を使わない、色は 1〜2 色のはっきりした面で付ける。最初の案（細い線の札、裏と表を 2 枚並べた想起効果など）は 18 px でつぶれたので取り下げた。実寸の見本: `build/design-notes/mock/icon-real-size.png`、図形は `final.py`（Git 管理外。L-2 で SVG としてリポジトリに入れる）。
- 文字を含む部品は `1st` と `?`（warp）だけ。`≥4`・`+1`・`-X`・`LV` は記号として扱い、翻訳しない。ローマ数字（mem1・mem2・floor1・room1・room2）は、フォントに頼らず線で描いた（L-2 で調整）。
- 実装（L-2a）: 図形は `src/modules/js/ui/effect-icons.js`、部品の仕様（原稿の絵と SVG の対応・高さの比）は `ui/effect-formula.js` の `ICON_SPEC`、式のデータは `ui/effect-formulas.js`、DOM は `ui/effect-formula-dom.js`。原稿の絵は UI スプライトのキー（`kind_*`・`act_*`・`move_phase`・`icon_*`・`key_*`・`lock_*`・`token_*`）で引く。`ICON_SPEC` の `h`（高さの比）は試作の見かけに合わせた値で、スプライトが入ったら見て直す。

### 2. 式の書き方

- 式は 1 つの文字列で持つ。`{key}` はアイコン、それ以外は太字の記号、` / ` は改行（面では最大 2 行）、`=>` は ⇒。翻訳の対象にしない（`_()` を通さない）。
- 読み方の型: `種類 : きっかけ / => 結果`。種類の印は印刷と同じ（砂時計 = ターン開始時、歯車 = 起動、∞ = 常時、稲妻 = 即時、手 = 保有時）。
- 床アクションの「どちらか」は `{or}`（斜線のアイコン）で書く。` / `（空白つきの斜線）は改行だけを表す。
- 「してもよい」「この効果では第五階層に…」などの細かい条件は、式に入れずツールチップの全文に任せる。ただし、式だけを読んで**得になる方向に誤解する**場合は、記号を足す（例: M088 の `(≤ IV)`）。

### 3. 想い出カードの効果（42 枚）

| カード | 意味 | 式 |
| --- | --- | --- |
| M052–M054 | 同レベルの想い出カード 2 枚を入れ替え | `{turn_start} : {mem_back} {swap} {mem_back}` |
| M055–M057 | レベル 1 の床 2 枚を入れ替え | `{turn_start} : {floor1} {swap} {floor1}` |
| M058 | 心光の無い精神カードを精神分析 → 心光 +1 | `{activated} : {analyze} {spirit_empty} / => {light} +1` |
| M059 | 精神分析で心光の行使が割引 | `{constant} : {analyze} / {light} 1·1·2·2·3` |
| M060 | レベル 2 を自己構成するとき エネルギー −1 | `{constant} : {construct} {mem2} / => {energy} -1` |
| M061 | 移動で 3 種類の鍵を全部使ったら 山札 +1 | `{activated} : {move} {wisdom} {will} {emotion} / => {draw} +1` |
| M062 | 他の人格がいる部屋で移動を終えたら 想起効果を 2 回 | `{activated} : {with_other} / => {recall} ×2` |
| M063 | 移動フェイズで心光の行使が割引 | `{constant} : {move} / {light} 1·1·2·2·3` |
| M064–M066 | ターンで最初に入るレベル 2 の部屋の移動コスト −1 | `{activated} : {first} {room2} / => {lock_any} -1` |
| M067 | 4 部屋以上移動したら 心光 +1 | `{activated} : {move} ≥4 / => {light} +1` |
| M068 | 4 部屋以上移動したら 最初の自己構成のエネルギー −1 | `{activated} : {move} ≥4 / => {first}{construct} {energy}-1`（L-2 で調整: 2 行目が 0.69 W に入らなかったので、{first} と {construct}、{energy} と -1 の間をあけない） |
| M069 | 4 部屋以上移動したら 場札 +1 | `{activated} : {move} ≥4 / => {open} +1` |
| M070 | 自己構成で心光の行使が割引 | `{constant} : {construct} / {light} 1·1·2·2·3` |
| M071 | 自己構成したカードの想起効果を使ってよい | `{activated} : {construct} {mem} / => {recall}` |
| M072 | 好きな部屋へワープ | `{turn_start} : {warp}` |
| M073・M074・M075 | その鍵を持つカードを自己構成するたび 山札 +1 | `{activated} : {construct} {wisdom} / => {draw} +1（M074 は {emotion}、M075 は {will}）` |
| M076 | 知恵鍵のカードを自己構成するたび 心光 +1 | `{activated} : {construct} {wisdom} / => {light} +1` |
| M077 | 感情鍵のカードを自己構成するとき エネルギー −1 | `{constant} : {construct} {emotion} / => {energy} -1` |
| M078 | 意志鍵のカードを自己構成するたび 場札 +1 | `{activated} : {construct} {will} / => {open} +1` |
| M079 | 階層を上げたとき 心光 +1 | `{activated} : {tier_up} / => {light} +1` |
| M080 | 階層を上げたとき 次の自己構成のエネルギー −1 | `{activated} : {tier_up} / => {construct} {energy} -1` |
| M081 | 階層を上げたとき 場札 +1 | `{activated} : {tier_up} / => {open} +1` |
| M085 | 床の効果で心光を得たら さらに 心光 +1 | `{activated} : {floor} {light} / => {light} +1` |
| M086 | 床の効果で山札から得たら さらに 山札 +1 | `{activated} : {floor} {draw} / => {draw} +1` |
| M087 | 床の効果で場札から得たら さらに 場札 +1 | `{activated} : {floor} {open} / => {open} +1` |
| M088 | 階層を 1 つ上げる（第五階層には上がれない） | `{instant} : {tier_up} (≤ IV)` |
| M089 | エネルギーを払わずにレベル 1 を 1 枚自己構成 | `{instant} : {construct} {mem1} {energy_free}` |
| M090 | 自己構成済み 3 枚につき 万能移動鍵 +1 | `{instant} : {wildkey} +1 / {per} {built} ×3` |
| M094 | 精神分析時、知恵鍵を万能鍵として使える | `{constant} : {analyze} / {wisdom} = {wild}` |
| M095 | 自己構成時、感情鍵のカードを X 枚横向きにして エネルギー −X | `{constant} : {construct} {emotion}{tap} / ×X => {energy} -X`（L-2 で調整: 1 行目が入らなかったので ×X を 2 行目へ） |
| M096 | 移動フェイズ中、意志鍵を万能鍵として使える | `{constant} : {move} / {will} = {wild}` |
| M097 | 自己構成済みの知恵鍵 1 つにつき 心光 +1 | `{instant} : {light} +1 / {per} {built} {wisdom}`（016 で変更） |
| M098 | 保有時、感情鍵 1 つにつき このカードのエネルギー −1 | `{held} : {energy} -1 / {per} {built} {emotion}`（016 で変更） |
| M099 | 自己構成済みの意志鍵 1 つにつき 場札 +1 | `{instant} : {open} +1 / {per} {built} {will}`（016 で変更） |

### 4. 想起効果（13 種）

| 識別子 | 式 |
| --- | --- |
| DRAW_1 | `{draw} +1` |
| OPEN_DRAW_1 | `{open} +1` |
| LIGHT_1 | `{light} +1` |
| NEXT_COMPOSE_DISCOUNT_1 | `{construct} {energy} -1（印刷は {energy} -1 だけ。床アクションなどと同じく「自己構成の」を補う）` |
| DISCARD_FOR_LIGHT | 効果の無いカード: `{mem} -X / => {light} +X`。効果のあるカード: `{mem} -X => {light} +X`（016 で変更） |
| SWAP_HAND_FIELD | 効果の無いカード: `{hand} {swap} / {open_row} ×X`。効果のあるカード: `{hand} {swap} {open_row} ×X`（L-2 で調整: 手札と場札の入れ替えと分かるよう、手札を足した。016 で変更: 効果の無いカードだけ 2 行にする） |
| SWAP_SAME_COST | 効果の無いカード: `{built} {swap} / {mem} ={energy}`。効果のあるカード: `{built} {swap} {mem} ={energy}`（L-2 で調整: 括弧を外して 1 行に収めた。016 で変更: 効果の無いカードだけ 2 行にする） |
| ALT_ANALYSIS / ALT_COMPOSE | 効果の無いカード: `{floor} {alt} / {analyze}`、`{floor} {alt} / {construct}`。効果のあるカード: `{floor} {alt} {analyze}`、`{floor} {alt} {construct}`（016 で変更: 効果の無いカードだけ 2 行にする） |
| ALT_…_DISCOUNT_1 | 効果の無いカード: `{floor} {alt} / {analyze} -1`、`{floor} {alt} / {construct} -1`。効果のあるカード: `{floor} {alt} {analyze} -1`、`{floor} {alt} {construct} -1`（L-2 で調整: 括弧を外して 1 行に収めた。016 で変更: 効果の無いカードだけ 2 行にする） |
| MOVE_NEXT_LV1 / LV2 | 効果の無いカード（3 行の大きな欄。016 で変更）: `{meeple_go} {room1} / => {open} +1 / => {floor}`（LV2 は `{room2}`）。効果のあるカード（1 行の欄）: `{meeple_go}{room1} {open} +1`（LV2 は `{room2}`。L-2 で調整: ⇒ と床アクションを省いて 1 行に収めた。`RECALL_COMPACT_FORMULAS`） |

### 5. 自我・精神・目標

| カード | 式 |
| --- | --- |
| I01 巨匠 | `{built} / 1/3/5/7/9 / => {draw} +1`（横長カードの欄は幅が狭いので、I01・I02・I03・I06・I07・I08 は L-2 で行を分けた） |
| I02 領事 | `{spirit} {light} / => {light} +1` |
| I03 建築家 | `{construct} {alt} / {built} {discard} / {mem} {energy} ≤ +2 / => {construct} {energy_free}` |
| I04 論理学者 | `{analyze} {mem} / => {floor} / {meeple_go} {floor} / => {mem}`（017 C-3 で 4 行に） |
| I05 起業家 | `{turn_start} : {no_meeple}{mem_back} / {swap} {mem}`（017 C-3 で 2 行に。人格のいない部屋。印刷の回廊の図を使ってよい） |
| I06 擁護者 | `{move} {wildkey_unused} / => {draw} +1` |
| I07 冒険家 | `{first} {pass_other} / => {draw} +1` |
| I08 主人公 | `{construct} {mem} ×0–2 / => {under} / {score} +1 {per} {mem_back}` |
| E01 / E02 | E01: `{construct} : {energy} -1`、E02: `{analyze} : {lock_any} -1`（別々のカード） |
| E03 / E04 / E05 | `{turn_start} : {draw} +1 / {light} +1 / {wildkey} +1` |
| R1a〜c | `{draw} +1（印刷のまま）` |
| R2 / R4 | `{construct} {mem1} {energy_free} / {construct} {mem} {energy_free}` |
| R3 / R5 | `{ego} +1 / {win}` |
| O001 | 条件 `{move} ≥6`、X `X = {wildkey}` |
| O002 | 条件 `{built} {mem2} / ≥2`、X `X = {built} {mem2}`（L-2 で調整: 条件に `{built}` を足した。`{mem2}` だけだと手札のレベル 2 と読めて、条件が易しく見える） |
| O003 | 条件 `{will}{wisdom}{emotion} / MAX ≥4`、X `X = MAX`（L-2 で調整: 欄の幅に入れるため） |
| O004 | 条件 `{turn_end} {hand} / ≥6`、X `X = {hand}` |
| O005 | 条件 `+{light} ≥4`（L-2 で調整: 1 ターンに獲得する意味で `+` を付けた）、X `X = {light}` |
| O006 | 条件 `{analyze} ≥2`、X `X = {tier}` |
| O007 | 条件 `{will}{wisdom}{emotion}{wild}`、X `X = ({will},{wisdom},{emotion})` |

- 自我・目標の印刷の図（回廊の図、MAX の式、得点表など）は、読める大きさなら原稿の図を使ってよい。見出し（CONDITION / SCORE）・得点表は印刷のまま。
- 名前（自我のパズルの名前、`Tier N`、`Enhanced Ego`）は文字のまま（012）。

### 6. 面での並べ方

- 想い出カード（012 §4 の案 A の紙の面）: 上から、名前（1 行、高さ 0.135 W）→ 効果の式（中央揃え、最大 2 行）→ 細い線 → 想起効果の式（1 行、高さ 0.185 W）。効果の無い 57 枚は、想起効果の式を 0.44 W の高さに大きく出す（長い式は 2 行）。右下に I / II と No.。
- 大きさ: 式は枠に収まる最大の大きさにする（式ごとに 1 回だけ測る。012 §10.3 の収め方）。**下限はアイコンの高さ 0.14 W（幅 128 px で 18 px）、数字 0.095 W（12 px）**。枠に入らない式は全体を縮め、下限に届かなければ、行の分け方か部品の省略で直す。
- **想起効果の欄は背景色を変える**（作者の決定 2026-12-14）。効果の欄は紙の白、想起効果の欄は**ベージュ `#f0dfbd`**（青灰色・ベージュ・青灰色＋想起の印の 3 案から作者が選択）。色は CSS 変数 1 つで持つ。効果の無い 57 枚も、下の大きな欄を同じ色にする。ツールチップの想起効果の行にも同じ色の印を付ける。レベル 2 の金色の縁・大理石と並んでも欄の境目が分かるよう、欄の上に細い線を引く。
- 読み上げ: 式の要素は `aria-hidden` にし、カードの `aria-label` に名前を出す（今のまま）。全文はツールチップ。

### 7. 想い出カードの英語名

- 1 行に収める。名前の最大は 0.084 W、下限は 0.0775 W（太字の Arial で測って、紙の面の内側の幅 0.69 W に入る長さ）。
- 次の 44 枚を変える（L-2b で M081 を足した）。残りの 55 枚は今の名前で入る。`ui/texts.js`・`MemoryCards.php`・対照表・テストを一緒に変える。

| カード | 日本語 | 今 | 新しい名前 |
| --- | --- | --- | --- |
| M004 | 解かれぬ構造 | Unsolved Structure | **Unsolved Form** |
| M007 | 色褪せた写真 | Faded Photograph | **Faded Photo** |
| M009 | 届かなかった想い | Unreached Feelings | **Unsent Feelings** |
| M012 | 虚ろな情報 | Hollow Information | **Hollow Data** |
| M015 | 意識の縁 | Edge of Consciousness | **Edge of Mind** |
| M016 | 想い出の忘却 | Forgetting Memories | **Fading Memories** |
| M019 | 理解の限界 | Limit of Understanding | **Limits of Insight** |
| M021 | 自己の数式 | Formula of the Self | **Self Equation** |
| M022 | 理性の自壊 | Collapse of Reason | **Reason Undone** |
| M026 | 忘れられた約束 | Forgotten Promise | **Lost Promise** |
| M029 | 古代の美学 | Ancient Aesthetics | **Ancient Beauty** |
| M030 | 矛盾を抱いた決断 | Contradictory Decision | **Torn Decision** |
| M036 | 反復する日常 | Repeating Routine | **Endless Routine** |
| M038 | 虚無の囁き | Whisper of the Void | **Whispering Void** |
| M044 | 嫉妬の茨 | Thorns of Jealousy | **Jealous Thorns** |
| M045 | 革新の予感 | Premonition of Innovation | **Hint of Change** |
| M046 | 迷宮の起点 | Origin of the Labyrinth | **Maze's Origin** |
| M052 | 選択と未来 | Choice and Future | **Choice & Future** |
| M053 | 主観と客観 | Subjective and Objective | **Subject & Object** |
| M055 | 記憶の目録 | Catalog of Memories | **Memory Catalog** |
| M056 | 正義の境界線 | Boundary of Justice | **Line of Justice** |
| M058 | 観測前夜 | Eve of Observation | **Observation Eve** |
| M059 | 矛盾した公理 | Contradictory Axiom | **Flawed Axiom** |
| M060 | あの日の残像 | Afterimage of That Day | **That Day's Trace** |
| M061 | 没頭する刻 | Moment of Immersion | **Deep Immersion** |
| M064 | 瞬間の保存 | Preserved Moment | **Frozen Moment** |
| M065 | 思惟の渦中 | Amid Contemplation | **Deep in Thought** |
| M067 | 偉人のひらめき | Great Mind's Inspiration | **Flash of Genius** |
| M068 | 夏至の午後 | Summer Solstice Afternoon | **Midsummer Day** |
| M070 | 終端の構造 | Structure of the Terminus | **Final Structure** |
| M073 | 断絶した思考の輪 | Severed Ring of Thought | **Severed Thought** |
| M075 | 友情の証 | Proof of Friendship | **True Friendship** |
| M080 | 赦しの言葉 | Words of Forgiveness | **Forgiving Words** |
| M081 | 無名の憧れ | Nameless Longing | **Nameless Desire** |
| M082 | 有限と無限の間 | Between Finite and Infinite | **Finite & Infinite** |
| M084 | 走り続けた脚 | Legs That Kept Running | **Tireless Legs** |
| M085 | 照らすもの | That Which Illuminates | **Illuminator** |
| M087 | 勇気の残り香 | Lingering Scent of Courage | **Scent of Courage** |
| M091 | 無限回廊の地図 | Map of the Infinite Cloister | **Map of Infinity** |
| M094 | 知識の迷宮 | Labyrinth of Knowledge | **Knowledge Maze** |
| M096 | 存在の多面性 | Many Facets of Existence | **Facets of Being** |
| M097 | 文字の恩恵 | Blessing of Letters | **Gift of Letters** |
| M098 | 母の手の温もり | Warmth of Mother's Hand | **Mother's Warmth** |
| M099 | 繋いできた願い | Wishes Passed Down | **Inherited Wishes** |

- 翻訳後の名前が長い言語では、下限まで縮めたうえで、枠で切らずに 2 行目へ折り返す（疑似翻訳で確かめる）。

### 8. ツールチップ

- 面に文が無いので、欄には**効果の全文と想起効果の全文を必ず出す**（012 §12 の「短縮したカードだけ全文」をやめる）。文の頭に、式の主なアイコンではなく効果の種類の語（Turn start など）を出す。
- `face`（面用の短い文）・`labels`（`Floor`・`Memory`）は作らない（012 §11.1・§4.5 の取り下げ）。翻訳が要る文字は名前と全文だけになる。
- 自我・精神・目標も、条件・ボーナスの全文を欄に出す。

### 9. 検査

- アイコンの切り出しで、絵が切り抜きの枠の端に触れていないこと（途中で切れていないこと）を、生成のときに全アイコンで検査し、触れていたら失敗にする。
- 全カードの一覧のプレビュー（012 §14.1）を**等倍（DPR 1）でも撮って目で見る**。式のはみ出し・アイコンと数字の見かけの下限（§6）を、幅 99・128・176 px で測る。
- 単体テスト: 効果のある全カードに式がある、式のキーがすべて部品にある、`EffectKind` と式の先頭の種類が一致する、名前が幅の規則に入る、client と server の英語名が一致する。

### 10. 実装メモ（L-2a。部品・式・一覧・名前）

- 床アクションの式（012 §5。`FLOOR_FORMULAS`）: F01 `{draw} +3`、F02・F06 `{analyze}`、F03・F08 `{draw} +3 {discard} -1`、F04 `{construct} {energy} -1`、F05・F11 `{open} +1 {light} +1`、F07 `{open} +1 {draw} +1 {light} +1`、F09 `{open} +2 {or} {light} +2`、F10 `{analyze} {light} +1`、F12 `{construct} {energy} -1 {or} {draw} +2`。面の数字は 012 §5.2 のとおり HTML の文字で別に置く（式は読み合わせ・検査用）。
- 大きさ: 1 行の高さ u（アイコンの高さ）を親の `font-size` に決めさせる（em。呼び出し側が `cqw` で与える）。記号の文字は 0.7 u。隙間は 0.14 u、行間は 0.08 u。枠への収め方は、式の自然な大きさを部品の縦横比と文字幅の表（太字の Arial）から**計算で**求め、(式, 領域) ごとに 1 回だけ縮小率を出して使い回す（`fitFormula`。言語と無関係なので DOM を測らない）。想い出カードの領域は `FACE_REGIONS`（効果 0.69 × 0.42 W・最大 0.17 W、想起 0.69 × 0.185 W・最大 0.15 W、効果なしの想起 0.69 × 0.44 W・最大 0.30 W。下限はアイコン 0.14 W）、横長・床は `LANDSCAPE_REGIONS`。
- 想い出カード 99 枚（効果 42・想起 99）は、幅 99・128・176 px のすべてで、はみ出し 0・アイコン 0.14 W 以上・数字 0.095 W 以上に収まった（`npm run preview:faces`。等倍と 2 倍で撮影）。想起効果は効果のあるカードで 1 行・効果の無いカードで 2 行まで。
- 横長カード（幅 118・160 px）は、印刷の文・図があった範囲（012 §6〜§8 の実測。`LANDSCAPE_REGIONS`）に式だけを置いた場合の測定。160 px では自我 13・精神 9・目標の条件 7 がほぼ 18 px に収まるが、**118 px ではどれも 18 px に届かない**（欄の幅が 0.31〜0.51 W で、3〜4 個のアイコンしか横に並ばない）。目標の X（`X = {built} {mem2}` など）と精神の BONUS の枠は、160 px でも狭い。欄の取り方（式を置く範囲を広げる・図の位置を動かす）は、面の組み込み（L-2b）で決める。
- 目標の CONDITION は黒地の上に置かれる。式の色は紙の上の黒に固定しているので、面では薄い地の板を敷く（試作の一覧は薄い地の上で測った）。

### 11. 実装メモ（L-2b。面の組み込み）

- 部品は実物の切り出しに差し替えた。`ICON_SPEC` の縦横比は UI スプライトの絵と 3 % 以内で合う（`card-faces.test.mjs` が検査）。`faces.js` の代用の仕組み（試作の画像）は外した。
- `{alt}`: ALT の語と矢印を 1 つの図形（`effect-icons.js` の `alt`）に直した。ほかの部品と中央が揃い、想起の欄で切れない。
- I05: 「人格のいない部屋」の条件を、灰色の人格に × を付けた部品（`no_meeple`）にして `{mem_back}` の前に置いた（`{turn_start} : {no_meeple}{mem_back} {swap} {mem}`）。得になる方向への誤解を避ける。
- R3 の BONUS は `{ego} / +1`。`{ego}` は切り出した `tile_enhanced_ego` の札（高さ 0.9 u）。
- 面での置き場は 012 §18。ツールチップの想起効果の行はベージュの印（面と同じ色。`--ir-recall-bg`）。

## エッジケース

- 部品の画像・SVG が読めないとき: キーの名前を出さず、空けておく（ツールチップの全文で読める）。
- 使用済みのカード（013 §3.4 のフィルター）は、式にも同じフィルターを掛ける。
- スマホ（幅 81〜99 px）では下限に届かない。タップのツールチップ（300 px の画像と全文）で補う。

## 未確定事項

| No. | 質問 | 暫定案 | 回答 |
| --- | --- | --- | --- |
| 1 | 新しい部品の絵柄を、作者が描き直すか | 描き直さなくても公開できる品質にする。届いたら差し替える | — |

## 受け入れ条件

- [ ] 想い出 42 枚の効果、想起効果 13 種、自我 13、精神 9、目標 7 が、面でアイコンだけで表され、全文がツールチップに出る。
- [ ] 原稿にある部品は `icons.ai` から切り出したものを使っている。
- [ ] 幅 128 px で、アイコンの高さ 18 px・数字 12 px 以上。はみ出し 0。
- [ ] 想い出カードの英語名が 99 枚とも 1 行。client と server で一致。
- [ ] 作者が一覧のプレビューと Studio で確認した。
