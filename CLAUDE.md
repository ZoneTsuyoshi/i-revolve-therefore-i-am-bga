# CLAUDE.md

自作ボードゲーム『我廻る、故に我あり』（I Revolve, Therefore I Am）を Board Game Arena（BGA）に実装するリポジトリ。
ユーザーとのやり取り、ドキュメント、コミットメッセージ、PR は日本語で書く。

姉妹プロジェクト [minimum-journey-bga](https://github.com/ZoneTsuyoshi/minimum-journey-bga)（MINIMUM JOURNEY の BGA 実装。ローカルでは `../minimum-journey-bga`）と同じ運用ルールで進める。作者への質問とサイト側 FAQ との連携は、`../project-edgeworth-bga`（PROJECT EDGEWORTH の BGA 実装）の運用に合わせる。仕様書・CI 設定・BGA 実装の書き方で迷ったら、まず姉妹プロジェクトの該当箇所を参考にする（ただし内容はこのゲーム用に読み替え、そのままコピーしない）。

## 絶対に守るルール

1. **main に直接コミットしない。** すべての変更はタスク用ブランチ → PR → マージで行う。
2. **タスクごとにワークツリーを `.worktrees/` 配下に作成して作業する。** リポジトリ直下の作業ツリーは常に `main` のままにする。
3. **仕様書が先。** 実装の前に `docs/specs/` に仕様書を作成し、PR でレビューしてマージする。仕様書のない実装はしない。
4. **各タスクはサブエージェント（sonnet）に委託する。** メインエージェントは分解・指示・レビュー・Git 操作の統括を担当する。
5. **PR マージ後は、該当のワークツリー・ローカルブランチ・リモートブランチを削除する。**
6. **`data/` は原本。編集・移動・削除しない。Git にも上げない（`.gitignore` 済み）。** 加工が必要なら `src/` 側に生成物を作り、生成物のほうをコミットする。
7. **認証情報をコミットしない。** BGA Studio の認証情報（SSH 秘密鍵とユーザー名）は GitHub Secrets のみに置く。ホスト・ポート・リモートパス・known_hosts のような公開情報は GitHub Variables に置いてよい。
8. **ルールの不明点は推測で埋めない。** ルールブック・FAQ で決められない点（効果の処理順、同時処理、アナログ特有の意思表示の BGA での表現など）は作者に質問して決める（[docs/development/rule-questions.md](docs/development/rule-questions.md)）。
9. **FAQ とカードデータの原本はサイト側。** 新しい裁定やカードデータの訂正は、このリポジトリではなく `../danjiri-concerto.github.io/i-revolve-therefore-i-am/data/` の `faq.csv` / `card.csv` に追加・改修し、BGA 実装を追従させる（[docs/development/faq-workflow.md](docs/development/faq-workflow.md)）。

## タスクの進め方（要約）

詳細は [docs/development/task-workflow.md](docs/development/task-workflow.md) と [docs/development/git-workflow.md](docs/development/git-workflow.md)。

```bash
# 1. ワークツリー作成（メインエージェントが実行）
git fetch origin
git worktree add .worktrees/<slug> -b <type>/<slug> origin/main

# 2. サブエージェント（sonnet）に委託 → コミット → push → PR 作成
git -C .worktrees/<slug> push -u origin <type>/<slug>
gh pr create --base main --head <type>/<slug>

# 3. マージ後の後始末
git worktree remove .worktrees/<slug>
git branch -D <type>/<slug>
git push origin --delete <type>/<slug>   # GitHub 側で自動削除済みなら不要
git fetch --prune && git pull --ff-only origin main
```

- ブランチ名: `<type>/<slug>`（`type` は `docs` / `feat` / `fix` / `ci` / `chore` / `refactor`）。ワークツリーのディレクトリ名は `<slug>`。
- コミットは Conventional Commits（例: `docs(specs): ゲームルール仕様を追加`）。
- 1 タスク = 1 ブランチ = 1 ワークツリー = 1 PR。仕様書 PR と実装 PR は分ける。
- PR は squash merge。**PR の作成・レビュー・マージはメインエージェントが判断して行う**（作者の方針、2026-10-20）。ルールの不明点は従来どおり作者に質問し（絶対ルール 8）、回答が出るまで該当部分はマージしない。

### サブエージェントへの委託

- Agent ツールを `model: "sonnet"` で起動する。
- Agent ツールの `isolation: "worktree"` は使わない（`.worktrees/` 配下にならないため）。メインエージェントが `git worktree add` で作成し、その**絶対パス**を指示に含める。
- 指示には、目的・作業ディレクトリ（絶対パス）・読むべき資料（ルールブック、関連仕様書）・成果物のパス・やらないこと・完了条件を明記する。
- サブエージェントの報告は鵜呑みにせず、メインエージェントが差分を確認してから PR を作成する。
- 互いに独立したタスクは、別々のワークツリーで並列に委託してよい。

## ドキュメント

- 開発用ドキュメントはすべて `docs/` で管理する。索引は [docs/README.md](docs/README.md)。
- 仕様書は `docs/specs/NNN-<slug>.md`（3 桁連番）。[docs/specs/_template.md](docs/specs/_template.md) から作成し、[docs/specs/README.md](docs/specs/README.md) の一覧に追記する。
- タスク一覧は [docs/tasks.md](docs/tasks.md)。タスクの着手・完了時に更新する。
- ルールの一次情報（上ほど優先）:
  1. 印刷物（ルールブック `data/rulebook/rulebook_web.pdf`、カード画像 `data/cards/`）
  2. FAQ: `../danjiri-concerto.github.io/i-revolve-therefore-i-am/data/faq.csv`（公開版 <https://danjiri-concerto.github.io/i-revolve-therefore-i-am/faq.html>）
  3. カードデータ: `../danjiri-concerto.github.io/i-revolve-therefore-i-am/data/card.csv`（全カードの枚数・レベル・鍵・コスト・スコア・効果文。印刷物と突き合わせて使う）
  4. 仕様書 `docs/specs/`
- 仕様書と印刷物・FAQ が食い違う場合は印刷物・FAQ を正とする。どれにも書かれていない点は推測で埋めず作者に確認する。
- 作者への質問と回答の記録は [docs/development/rule-questions.md](docs/development/rule-questions.md)。FAQ・カードデータの起票・改修の手順は [docs/development/faq-workflow.md](docs/development/faq-workflow.md)。
- ルールブック PDF は日本語フォントが CID のまま埋め込まれており、`pypdf` ではテキストが化ける。テキストを抽出するときは `pdfminer.six`（`pdf2txt.py`）を使う。それでも `(cid:13673)`（廻）、`(cid:20276)`（鍵）などが残るので、前後の文脈やページ画像で補う。PyMuPDF なら 廻・鍵 も含めて正しく読め、文字の位置も取れる（`npm run prepare:rulebook-en` が `build/rulebook-en/spans/pN.txt` に全ページの原文を位置つきで書き出す）。

## ゲームの用語

仕様書・コードでは以下の用語に統一する（英語識別子は仕様書 002 で確定させる）。

| 用語 | 意味 |
| --- | --- |
| 人格 | 各プレイヤーのミープル。回廊の部屋を時計回りに移動する |
| 回廊 | 12 の部屋が環状に並んだ共有の場 |
| 部屋 | 床カード 1 枚と、その上に裏向きで置かれた想い出カード 1 枚の組。四隅はレベル 2、それ以外はレベル 1 |
| 床カード | 部屋の土台。床アクションを持ち、レベル 2 の床は周遊ボーナスも持つ |
| 想い出カード | 手札にし、自己構成するカード。レベル 1 / 2。裏面に移動コスト（錠前）が描かれる |
| 想い出の山札 / 捨札 / 場札 | 想い出カードの山。単に「想い出の山札」と言えばレベル 1 の山札を指す。場札は表向き 6 枚 |
| 自己構成 | 自己構成エネルギーを支払い、手札の想い出カードを自己構成済みエリアに出すアクション（エンジン構築） |
| 自己構成済みカード | 自己構成した想い出カード。横向きにする（使用済み）と鍵を使える |
| 精神トラック / 精神カード | 第一〜第五階層の精神カードの並び。各プレイヤーのキューブで階層を示す |
| 精神分析 | 精神分析コストを支払い、精神トラックの階層を 1 つ上げるアクション |
| 鍵 | 移動コスト・精神分析コストの支払いに使う。知恵鍵（本）/ 意志鍵（炎）/ 感情鍵（ハート）/ 万能鍵（他 3 種の代わりになる） |
| 心光 | トークン。同じアクション・フェイズで X 回目に支払うときは X 個で 1 つ分になる（心光の行使） |
| 万能移動鍵トークン | 裏返して使用済みにし、任意の鍵 1 つ分の移動コストを払うトークン |
| 自己構成トークン / 精神分析トークン | 自己構成フェイズの前後に、追加の自己構成 / 精神分析アクションを行うトークン |
| 初期自我カード / 強化自我カード | プレイヤー固有の能力カード。強化自我は第三階層到達時に獲得する |
| 目標カード | 条件を満たすと 1 ターンに 1 枚獲得でき、自己構成スコアを加えるカード |
| 自己構成スコア | 想い出カードと目標カードのスコアの合計。勝利条件「断片の結集」に使う |
| 想起効果 | 想起フェイズで部屋の想い出カードを表向きにしたときに発動する効果 |
| 周遊ボーナス / 精神分析ボーナス | レベル 2 の部屋への入室・スキップ時 / 精神カードへ進んだときに得る即時ボーナス |
| フェイズ | 移動 / 想起 / 床アクション / 自己構成 / クリーンアップ |
| 勝利条件 | 刹那の追憶（1 ターンで全部屋に入室）/ 断片の結集（自己構成スコア 20 以上）/ 心理の極致（精神トラック第五階層）。想い出の山札切れ（レベル 1・2 のどちらでも）は全員敗北 |
| カード効果の種類 | ターン開始時 / 起動 / 常時 / 即時 / 保有時 |

## 画像ファイル名

`data/` の画像ファイル名と内容の対応（カード番号・枚数の確定は仕様書 002 で行う）。

`data/` は Git 管理外で、メインの作業ツリー（リポジトリ直下）にだけ置いてある。`.worktrees/` 配下のワークツリーや CI には存在しないため、次のように扱う。

- ワークツリーからは絶対パスで参照する。パスは `"$(git rev-parse --path-format=absolute --git-common-dir)/../data"` で求まる。サブエージェントへの指示には、この絶対パスを書く。
- ドキュメントから `data/` へはリンクを張らず、パスをコード表記で書く（リンク切れチェックで失敗するため）。
- CI は `data/` を使えない。スプライトなどの生成物はローカルで作って `src/` にコミットする。

| パス | 内容 |
| --- | --- |
| `cards/memory/1`〜`99` | 想い出カードの表（ルールブック上の No. に対応。全 144 枚のうち同一絵柄の重複があるため 99 種） |
| `cards/memory/Rev{1,2}{B,F,H}` | 想い出カードの裏（レベル 1 / 2 × 移動コストの錠前の種類 B=本=知恵 / F=炎=意志 / H=ハート=感情） |
| `cards/floor/F1`〜`F12`、`Frev1`、`Frev2` | 床カード（ID 1〜12 は DEMETER〜HEPHAESTUS の部屋）と裏面 |
| `cards/analysis/R1a`〜`R5`、`R*rev` | 精神カード（数字が階層。第一・第三階層は a〜c の 3 枚から 2 枚を使う）と裏面 |
| `cards/ability/I1`〜`I8`、`Irev` | 初期自我カードと裏面 |
| `cards/enhancement/E1`〜`E5`、`Erev` | 強化自我カードと裏面 |
| `cards/objective/O1`〜`O7`、`Orev` | 目標カードと裏面 |
| `tokens/tokenHR` | 心光トークン |
| `tokens/tokenM`、`tokenMrev` | 万能移動鍵トークン（表 / 使用済み） |
| `tokens/tokenC`、`tokenR` | 自己構成トークン / 精神分析トークン |
| `icons/key_*`、`lock_*` | 鍵・錠前のアイコン（`book` = 知恵、`fire` = 意志、`heart` = 感情、`general` = 万能。仕様書 002） |
| `icons/cost`、`draw`、`opendraw`、`score` | その他のアイコン |
| `piecies/meeple/meeple_{r,b,g,y}`、`piecies/cube/cube_*` | プレイヤー色のミープル（人格）とキューブ |
| `box/box@4x.png` | 箱絵 |
| `illustrator/{main,ability,objective,research,floor,icons}/` | カードとアイコンの原稿（.ai。PDF として読める）。文字なしの面とアイコンの生成に使う（仕様書 012 §3。`npm run build:card-faces`。生成は手元だけ） |

## BGA 実装の方針

- BGA Studio に同期するゲーム本体は `src/` 配下に置き、`src/` の中身が BGA 側プロジェクトフォルダと 1 対 1 に対応するようにする。`docs/` や `data/` は同期しない。
- BGA フレームワークの構成（ファイル構成、状態クラス、通知、PHP バージョンなど）は更新が速い。記憶に頼らず、仕様書作成時に [BGA Studio の公式ドキュメント](https://en.doc.boardgamearena.com/Studio) で最新を確認する。
- BGA Studio のプロジェクト名は **`irevolvethereforeiam`**（作成済み・変更不可。BGA のプロジェクト名には英字しか使えない。rule-questions Q-01）。PHP の名前空間は **`Bga\Games\IRevolveThereforeIAm`**（Studio の初期ファイルで確認。仕様書 003 §4.1）。
- カード画像は、原稿（Illustrator）から日本語の文字だけを消した「文字なしの面」に差し替え、カード名などの英語を BGA の翻訳できる HTML の文字として、カード効果・想起効果は文でなく**アイコンの式**として重ねる（2026-12-14 に変更。仕様書 012・014、rule-questions Q-16・Q-47）。画像に言葉を焼き込まない。画面上でホバーなしで読めるよう、床・想い出などの面の配置とアイコンの大きさは BGA 用に組み直す（作者の指示 2026-12-14）。絵と原稿にあるアイコンは描き変えない（切り出し・拡大・移動だけ。画像生成・編集の AI は使わない）。原稿に無いアイコンだけ、単純な図形の SVG で作る。効果の全文はツールチップに出す。
- UI 文言は英語を原文とし、BGA の翻訳機構で日本語化する（BGA の標準作法）。
- UI を変えるときの決まり（暗い卓に部品を直接置く、核となる情報はホバーなしで読める、使わないもの、確認の道具）は [docs/development/ui-conventions.md](docs/development/ui-conventions.md)。
- BGA のフレームワークのクラス（`Table`、`GameState` など）を継承するクラスに独自のメソッドを足すときは、名前に接頭辞 **`ir`** を付ける（例: `irSendNotifications`。仕様書 003 §4.3）。フレームワークに同名のメソッドがあると Studio で致命的エラーになり、開発用スタブ（`_ide_helper.php`）が古いため PHPStan では検出できない（姉妹プロジェクトで 2026-10-15 に `sendNotifications` で発生）。

## CI/CD

方針は [docs/development/cicd.md](docs/development/cicd.md)、仕様は 004（lint）と 005（同期）。lint は第 1〜3 段階（Markdown・リンク・gitleaks・リポジトリ規則・カードデータとスプライトの整合・PHP 構文と PHPCS・`strict_types`・`ir` 接頭辞・ESLint・Stylelint・PHPStan・`tsc --checkJs`・画像の上限・JS の単体テスト）と PHPUnit（別ワークフロー）、同期は段階 3（`main` へのマージで自動同期）まで導入済み。リポジトリは公開（2026-10-20 に作り直し。Actions の課金枠のため）。マージ前に `gh pr checks <番号>` で `Lint gate` が pass であることを確認する。

- CI: PR ごとに lint（PHP / JS / CSS / Markdown など）を実行し、通らない PR はマージしない。
- CD: `main` へのマージをトリガーに `src/` を BGA Studio へ SFTP で自動同期する。
