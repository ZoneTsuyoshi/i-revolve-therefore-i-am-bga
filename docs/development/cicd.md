# CI/CD の方針

> ステータス: lint（T-004）は**第 1〜3 段階（2b を含む）を導入**（markdownlint、lychee、gitleaks、`check-repo`、PHP・JS・CSS・JSONC の lint、`ir` 接頭辞、PHPStan・`tsc`、`src/img/` の上限検査、`Lint gate`。第 4 段階の PHPUnit は別ワークフロー `Test`）。設計は [../specs/004-ci-lint.md](../specs/004-ci-lint.md) を参照。同期（T-005）は**段階 3 まで導入**（`main` へのマージで `src/**` などに変更があれば自動で `sync`。手動の `workflow_dispatch` でも `test` / `dry-run` / `sync` を選べる。`sync` は lint 成功後に転送し、`remote-delete.txt` を実行する）。設計は [../specs/005-bga-sync.md](../specs/005-bga-sync.md) を参照。
>
> 姉妹プロジェクト [minimum-journey-bga](https://github.com/ZoneTsuyoshi/minimum-journey-bga) で同じ構成の lint と同期が稼働しています（同プロジェクトの仕様書 004 / 005、`.github/workflows/lint.yml`・`bga-sync.yml`）。仕様書では、それを土台にこのリポジトリ向けの差分（プロジェクト名、パス、アセットの扱いなど）を決めます。

## 全体像

```text
PR 作成・更新 ──▶ CI: lint ──▶（通過 + レビュー）──▶ squash merge
                                                              │
main への push ──▶ CD: src/ を BGA Studio へ SFTP 同期 ◀──────┘
```

## CI: lint チェック

GitHub Actions のワークフロー `Lint`（`.github/workflows/lint.yml`）で PR ごと、および `main` への push 時に実行します。必須チェックは集約ジョブ `Lint gate` の 1 つです。`main` の保護は設定できない（非公開の Free プラン）ので、マージ前に `gh pr checks <PR 番号>` で `Lint gate` の成功を確認し、失敗・実行中の PR はマージしません。

動いているジョブ（すべて `Lint gate` の `needs`）:

| ジョブ（表示名） | 内容 |
| --- | --- |
| `Markdown` | markdownlint と lychee（内部リンク） |
| `Secrets` | gitleaks |
| `Repository rules` | `npm run lint:repo`、`npm run test:lint`（lint スクリプトの自己テスト）、`npm run check:cards`、`npm run check:sprites` |
| `PHP` | `composer lint`（`parallel-lint` と PHPCS。PSR-12・行長 140。対象は `src` と `tests`）。`src/` に PHP が無ければステップを省略 |
| `JS / CSS / JSONC` | ESLint（JS と JSONC）、`lint:strict`（`declare(strict_types=1)`。`src` と `tests`）、`lint:prefix`（`ir` 接頭辞）、Stylelint |
| `Static analysis (BGA stubs)` | Studio から SFTP でスタブ（`_ide_helper.php`、`bga-framework.d.ts`）を取得し、PHPStan（level 5）と `tsc --checkJs` を実行。Secrets / Variables（`BGA_SSH_PRIVATE_KEY`、`BGA_SFTP_USER`、`BGA_SFTP_HOST`、`BGA_SFTP_PORT`、`BGA_REMOTE_DIR`、`BGA_SSH_KNOWN_HOSTS`。同期と共通）が無いときは警告つきでスキップして成功する（**スキップ中は PHPStan と `tsc` が動いていない**ので、ステップサマリを見落とさない） |
| `Assets` | `npm run lint:assets`（`src/img/` の 1 ファイル 2,000,000 バイト・総量 15,000,000 バイト・4096 px・ファイル名。10,000,000 バイト超とファイル数 10 以上は警告） |

ローカルでは PR 作成前に `npm ci && npm run lint`（lychee は任意で `npm run lint:links`）を実行します。`npm run lint` は Markdown、リポジトリ規則、ESLint、`strict_types`、`ir` 接頭辞、Stylelint、`tsc`、`src/img/` の上限検査をまとめて実行します。`lint:types` は `tools/bga/bga-framework.d.ts` が無ければ警告してスキップします（Studio の初期ファイルから `tools/bga/` にコピーすると実行されます。`tools/bga/` は `.gitignore` 済みで、コミットしません）。

PHP を触ったら `composer lint`（構文と PHPCS）と `composer lint:stan`（PHPStan。`tools/bga/_ide_helper.php` が必要）も実行します。ローカルに PHP が無い場合は Docker で実行します。

```bash
docker build -q -t ir-test-php tests
docker run --rm -v "$PWD":/app -w /app ir-test-php sh -c 'composer install --no-interaction --no-progress && composer lint && composer lint:stan'
```

単体テスト（PHPUnit）は `npm run test:unit`（`Test` ワークフロー。`Lint gate` には含めない）です。

単体テストには自動対戦（`tests/Unit/Flow/SelfPlayTest.php`。本物の状態クラスを乱数の打ち手で終局まで回し、毎回の操作の後に盤面の不変条件・非公開情報・画面の表示との一致・カードの文面から計算した期待値〔`CardTextOracle`。仕様書 017 §D〕を調べる）が含まれ、既定では 3 ゲームだけを回します。状態遷移・効果・通知を変えたときは、数を増やして回します（人数ごとに `IR_SELFPLAY_GAMES` ゲーム。600 ゲームで十数分）。

```bash
docker run --rm -v "$PWD":/app -w /app -e IR_SELFPLAY_GAMES=200 ir-test-php vendor/bin/phpunit --filter SelfPlayTest
```

ほかの環境変数は `IR_SELFPLAY_FROM`（最初のシード）、`IR_SELFPLAY_MODE`（`plain` / `rich` / `rare`。`rich` は自己構成済みカードなどを、`rare` は出番の少ないカードを配ってから始める）、`IR_SELFPLAY_ZOMBIE`（打ち手の代わりに `zombie` を呼ぶ確率）、`IR_SELFPLAY_REPORT`（網羅と失敗を JSON で書くファイル）です。

想定しているチェック項目（採用するツールと設定は仕様書で決定）:

| 対象 | チェック内容の候補 |
| --- | --- |
| PHP（ゲームロジック） | 構文チェック（`php -l`）、コーディング規約、静的解析 |
| JavaScript / TypeScript（クライアント） | ESLint |
| CSS | Stylelint |
| Markdown（docs） | markdownlint、リンク切れチェック |
| JSON（ゲームオプション・統計など） | 構文チェック |
| 全体 | 認証情報の混入チェック |

- PHP のバージョンは BGA 本番環境に合わせる（仕様書作成時に公式ドキュメントで確認）。
- ローカルでも同じコマンドで実行できるようにする。

## CD: BGA Studio への自動同期

BGA Studio はゲームのソースを SFTP で受け取ります。`main` へのマージをトリガーに、`src/` 配下を BGA Studio のプロジェクトフォルダへ自動転送します。

- 同期対象は **`src/` のみ**。`docs/`、CI 設定などは転送しない（`data/` はそもそも Git 管理外）。
- 認証情報（秘密鍵・ユーザー名）は GitHub Secrets、ホスト・ポート・パス・known_hosts は Variables で管理し、リポジトリには置かない。
- 手動実行（`workflow_dispatch`）もできるようにする。
- **Studio のセキュリティ検査**: 転送したファイルを Studio が検査し、引っかかったファイルだけ前の版のまま動かす（同期のジョブは成功のまま）。結果は Studio の卓の下の赤い欄に `1 file was refused by the security scan` と出る。PHP を変えた同期の後は、卓を 1 つ開いてこの欄を見る。2026-12-22 に `FloorActionPhase.php` の 69 行目が `php-callback-exec` として断られた。その行を書き換えた版も同じ 69 行目で断られた。行の何が検査に触れたかは分かっていない（同じ形の行は他のファイルで通っている）ので、効果の定義を引き直すこの行自体を不要にする整理をした。断られたかどうかは、赤い欄に加えて、新しい版で足したデータが画面に届いているかでも分かる。規則は公式ドキュメントに見つからなかった。

仕様書で確定させる事項:

- BGA Studio の SFTP 接続情報（ホスト・ポート・認証方式）と GitHub Actions からの接続可否
- Secrets / Variables の名前と登録手順（姉妹プロジェクトと SSH 鍵を共用するか）
- 転送方式（差分転送 / ミラーリング、BGA 側にしかないファイルの扱い）
- 同期の単位（`main` のみか、動作確認用に PR ブランチからも手動同期できるようにするか）
- 同期後に BGA Studio 側で必要な操作（DB スキーマや状態定義を変更した場合の再読み込みなど）
- 失敗時の通知とリトライ

## ユーザー側で必要な準備

CD の導入前に、リポジトリオーナー側で以下が必要です。

1. ~~BGA Studio の開発者アカウントを取得する~~（済。姉妹プロジェクトと共通）
2. ~~BGA Studio でこのゲームのプロジェクトを作成する~~（済、2026-10-20。プロジェクト名: `irevolvethereforeiam`）
3. SSH 鍵を BGA Studio に登録し、Secrets / Variables を GitHub に登録する
