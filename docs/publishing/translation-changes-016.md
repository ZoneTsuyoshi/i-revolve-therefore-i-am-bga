# 016 B-14 で原文が変わった文字列（日本語訳の入れ直し）

> 2026-12-24: 入力はエージェントが行う（作者の指示）。下の新しい原文は、新しい版を本番に上げるまで翻訳画面に出ない。状況は [translations-ja.md](translations-ja.md) の「入力の記録」。

仕様書 016 B-14 でログの文を直し、翻訳の原文（PHP の `clienttranslate()`）が変わった。BGA の翻訳は英語の原文をキーにするので、下の「新」の文字列に作者が Studio の翻訳ツールで日本語訳を付ける（案は `scripts/data/translations-ja.json`）。

## 旧（消えた原文）

- `${player_name} reduces Construction energy`
- `${player_name} may perform another action instead of a floor action`

## 新（日本語訳が必要）

- `${player_name} reduces Construction energy by ${amount} for this turn`
- `${player_name} reduces the Construction energy of their next Construction by ${amount}`
- `${player_name} may perform a Psychoanalysis instead of the floor action`
- `${player_name} may perform a Construction instead of the floor action`
- `${player_name} may perform a Construction or a Psychoanalysis instead of the floor action`
- `${player_name} performs ${room_name}`（`${player_name} performs ${action_name}` は床アクションの代替だけに残る）
