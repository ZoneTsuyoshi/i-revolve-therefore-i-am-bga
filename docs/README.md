# 開発用ドキュメント

『我廻る、故に我あり』の BGA 実装に関する開発用ドキュメントの索引です。

## 構成

| パス | 内容 |
| --- | --- |
| [tasks.md](tasks.md) | タスク一覧と進捗 |
| [specs/](specs/README.md) | 仕様書。実装の前に必ずここへ作成する |
| [development/git-workflow.md](development/git-workflow.md) | Git 運用ルール（ブランチ・ワークツリー・コミット・PR・後始末） |
| [development/task-workflow.md](development/task-workflow.md) | タスクの進め方とサブエージェントへの委託方法 |
| [development/cicd.md](development/cicd.md) | CI（lint）と BGA Studio への自動同期の方針 |
| [development/ui-conventions.md](development/ui-conventions.md) | UI を変えるときの決まり（方針・使わないもの・操作のクラス・カードの面の層・アイコン・ツールチップ・確認の道具） |
| [development/rule-questions.md](development/rule-questions.md) | 作者への質問と回答の記録 |
| [development/faq-workflow.md](development/faq-workflow.md) | FAQ・カードデータ（サイト側の `faq.csv` / `card.csv`）の起票・改修と同期の手順 |
| [publishing/game-description.md](publishing/game-description.md) | 英語のゲーム紹介文と BGG 登録の手順 |
| [publishing/bga-license.md](publishing/bga-license.md) | BGA のライセンス申請の手順とフォームへの記入例 |
| [publishing/card-texts-review.md](publishing/card-texts-review.md) | カードの英語テキストの対照表（日本語の原文と英語案。作者の確認用） |
| [publishing/translations-ja.md](publishing/translations-ja.md) | 日本語訳の一覧（`npm run build:translations-ja`）と、BGA の翻訳画面への入力の手順 |
| [publishing/alpha-request.md](publishing/alpha-request.md) | BGA の Public Alpha 審査の依頼文（英語の案と日本語訳）と、送る前の確認事項 |
| [publishing/translation-changes-013.md](publishing/translation-changes-013.md) | 013 の用語の統一で原文が変わった文字列の一覧（日本語訳の入れ直し用） |
| [publishing/translation-changes-014.md](publishing/translation-changes-014.md) | 014 の想い出カードの英語名の意訳で原文が変わった名前の一覧（日本語訳の入れ直し用） |
| [publishing/alpha-studio-check.md](publishing/alpha-studio-check.md) | Public Alpha 審査の前の、Studio での UI の確認の依頼（作者向けのチェックリスト） |
| [publishing/meta-images.md](publishing/meta-images.md) | ゲームページ用のメタ画像（Box・Icon・Title・Banner・Display）の生成と、管理画面への登録の手順 |
| [publishing/rulebook-en.md](publishing/rulebook-en.md) | 英語版ルールブック（PDF）の翻訳の方針・用語集・原本から変えた箇所・作者への確認事項（原稿とビルドは `scripts/rulebook-en/`） |

## 一次情報

- ルールブック: `data/rulebook/rulebook_web.pdf`
- カード画像: `data/cards/`
- FAQ: <https://danjiri-concerto.github.io/i-revolve-therefore-i-am/faq.html>（原本は `../danjiri-concerto.github.io/i-revolve-therefore-i-am/data/faq.csv`）
- カードデータ: `../danjiri-concerto.github.io/i-revolve-therefore-i-am/data/card.csv`
- 公式サイト: <https://danjiri-concerto.github.io/i-revolve-therefore-i-am/index.html>
- BGA Studio 公式ドキュメント: <https://en.doc.boardgamearena.com/Studio>

`data/` は Git 管理外で、メインの作業ツリーにだけあります。ワークツリーからの参照方法は [../CLAUDE.md](../CLAUDE.md) の「画像ファイル名」を参照してください。

## 参考

- 姉妹プロジェクト [minimum-journey-bga](https://github.com/ZoneTsuyoshi/minimum-journey-bga)（同じ運用で先行している BGA 実装。仕様書の書き方、CI/CD、BGA フレームワークの使い方の参考にする）

## ドキュメントを書くときのルール

- 日本語で書く。
- 仕様書と印刷物・FAQ が食い違う場合は印刷物・FAQ が正。どれにも記載のない点は「未確定事項」として明記し、作者に確認する（[development/rule-questions.md](development/rule-questions.md)）。
- BGA フレームワークに関する記述には、確認した公式ドキュメントの URL を添える。
