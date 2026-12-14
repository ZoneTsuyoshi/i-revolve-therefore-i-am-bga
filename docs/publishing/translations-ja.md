# 日本語訳の一覧と、BGA の翻訳画面への入力

BGA の翻訳画面に日本語訳を入れるための、原文の一覧と手順（仕様書 [012](../specs/012-bga-card-faces.md) §15）。

## 一覧の作り方

```bash
npm run build:translations-ja
```

`build/translations-ja.csv`（Git 管理外）ができ、件数が出る。2026-12-15 時点で 603 件（印刷どおり 213 / 案 390 / 日本語なし 0）。

- 原文は、JS の `_()`（`src/modules/js/`）、PHP の `clienttranslate()`（`src/modules/php/`）、`gameoptions.jsonc`・`gamepreferences.jsonc`・`stats.jsonc` の英語を、ソースから静的に集める（`scripts/lib/translation-sources.mjs`）。BGA の翻訳の抽出もリテラルだけを拾うので、断片から組み立てた文は元から対象外。
- 列: `english`（翻訳画面の原文と一致）、`japanese`、`status`、`where`（出てくる場所）、`note`。
- `status` の意味:
  - `print`: カード名・効果・想起効果・床アクション・精神ボーナス・自我・目標・効果の種類。**仕様書 [002](../specs/002-card-data.md) の日本語（印刷どおり）**を、アイコンの記法（`[心光]` → `{light}` など）に直して当てた。印刷の日本語はアイコンを使う場所が英語と少し違うので、`{...}` の並びは英語と一致しないことがある（`${...}` の変数は一致する）。同じ英語に日本語が複数ある場合（精神カード R3a〜c の強化自我など）は最頻のものを当て、`note` に他を書いた。
  - `draft`: 上以外の UI の文・ログ・エラー文・設定・統計。**日本語は案**で、`scripts/data/translations-ja.json` にある（英語の原文をキーにした 1 つのファイル。直してコミットすればよい）。用語は [CLAUDE.md](../../CLAUDE.md) の用語表と日本語版ルールブックに合わせた。
  - `missing`: 日本語が無い。コマンドは失敗で終わる。
- `npm run test:js` の `tests/js/translations-ja.test.mjs` が、(1) `missing` が無い、(2) `translations-ja.json` に使われなくなった原文が残っていない、(3) 案の日本語が原文と同じ変数（`${player_name}`・`{light}` など）を持つ、を検査する。UI の英語を足す・変えたら、この検査が失敗するので、`translations-ja.json` を直す。

## 日本語の案を直すとき

- `scripts/data/translations-ja.json` の値を直す（キーの英語は変えない。英語を変えたときはキーも変える）。`${...}` と `{...}`（アイコン）は消さない。
- 自信のない訳（作者に見てほしいもの）は、報告のほか、次を優先して見る: `Lv1 Deck` などの山札の札、`Tour bonus`（周遊ボーナス）、`Construct`（フェイズ名は「自己構成」）、`Draw`（引く）、`Cost` / `Bonus`、`Swap with Architect`（建築家で交換）、ログの文（`${player_name} は ... しました` の調子）、エラー文（`cancelAction()` など開発者向けの文を含む）、統計・設定の名前、「第 N 階層」の書き方（カードの印刷は `第N階層` の表記か未確認）。

## BGA の翻訳画面への入力の手順

**未確認の点が多い。** 公式文書 [Translations](https://en.doc.boardgamearena.com/Translations)（2026-12-15 に確認）は、開発者側（文字列の印の付け方、`&dummyTranslations` で «» に囲まれた文字を見る確認、リリース後の `&lang=` での確認）だけを説明していて、**翻訳者の画面の操作、一括の取り込み（CSV など）、日本語への言及は無い**。

分かっていること（公式文書より）:

- 翻訳はゲームが **Beta に入ってから**、BGA のコミュニティの翻訳者が行う（開発者が入力する手順は書かれていない）。Studio の段階で日本語を入れる手順は書かれていない（**未確認**）。
- `gameoptions`・`gamepreferences`・`stats` の文字列は、ゲームの翻訳ファイルではなく**サイト全体の翻訳ファイル**に入る（モジュール名の接頭辞つき）。
- 変数を含む文（`${player_name}` など）は、文全体を 1 つの原文のまま訳し、変数の位置だけを日本語の語順に合わせる。

作者・エージェントが入力するときの暫定の手順（**公式文書に無いため、実際の画面で確かめながら進める**）:

1. Beta になった後（またはそれ以前に BGA から翻訳の画面を使えると案内されたとき）、BGA の翻訳画面（ゲームの翻訳の一覧）を日本語で開く。入口の URL・操作は**未確認**。
2. `build/translations-ja.csv` を開き、`english` が画面の原文と一致する行の `japanese` を入れる。1 件ずつの入力のみ可能で、一括の取り込みが無いなら、600 件は手作業になる（**未確認**）。優先順: (1) 画面に常に出る文（`status` が `draft` の UI の文とカード名）、(2) ログの文、(3) エラー文（実際には出ないものが多い）、(4) 設定・統計の名前（サイト全体の翻訳ファイル側）。
3. 入力後、`&lang=ja` の付いたテーブルで確認する（公式文書では、**リリース後**の確認の方法として書かれている。Studio で使えるかは**未確認**）。
4. 英語の原文を変えたら訳は失われる（原文が一致しなくなる）。変えた文は [translation-changes-013.md](translation-changes-013.md)・[translation-changes-014.md](translation-changes-014.md) と同じ形で一覧にして、入れ直す。
