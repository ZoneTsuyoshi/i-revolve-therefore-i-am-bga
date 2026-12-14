# 014 想い出カードの英語名の意訳で原文が変わった文字列（日本語訳の入れ直し）

仕様書 014 §7 で、想い出カード 44 枚の英語名（L-2b で M081 を足した。`Nameless Longing` が 1 行の下限を切ったため）を 1 行に収まる名前に変えた（L-2a）。名前は JS の `_()`（`ui/texts.js`）と PHP の `clienttranslate()`（`php/Material/TranslatableNames.php`。ログの `i18n` 引数）の両方にあり、同じ文字列で変えた。BGA の翻訳は英語の原文をキーにするので、**下の「旧」の名前に付いていた日本語訳は外れる**。作者が Studio の翻訳ツールで「新」の名前に日本語訳を付け直す（作者の作業。日本語は印刷のカード名と同じ）。

- 旧（消えた原文）: 44 件
- 新（増えた原文）: 44 件
- 名前の ID（`name_id`）・カード番号・日本語名は変えていない。

| カード | 日本語（印刷） | 旧 | 新 |
| --- | --- | --- | --- |
| M004 | 解かれぬ構造 | Unsolved Structure | Unsolved Form |
| M007 | 色褪せた写真 | Faded Photograph | Faded Photo |
| M009 | 届かなかった想い | Unreached Feelings | Unsent Feelings |
| M012 | 虚ろな情報 | Hollow Information | Hollow Data |
| M015 | 意識の縁 | Edge of Consciousness | Edge of Mind |
| M016 | 想い出の忘却 | Forgetting Memories | Fading Memories |
| M019 | 理解の限界 | Limit of Understanding | Limits of Insight |
| M021 | 自己の数式 | Formula of the Self | Self Equation |
| M022 | 理性の自壊 | Collapse of Reason | Reason Undone |
| M026 | 忘れられた約束 | Forgotten Promise | Lost Promise |
| M029 | 古代の美学 | Ancient Aesthetics | Ancient Beauty |
| M030 | 矛盾を抱いた決断 | Contradictory Decision | Torn Decision |
| M036 | 反復する日常 | Repeating Routine | Endless Routine |
| M038 | 虚無の囁き | Whisper of the Void | Whispering Void |
| M044 | 嫉妬の茨 | Thorns of Jealousy | Jealous Thorns |
| M045 | 革新の予感 | Premonition of Innovation | Hint of Change |
| M046 | 迷宮の起点 | Origin of the Labyrinth | Maze's Origin |
| M052 | 選択と未来 | Choice and Future | Choice & Future |
| M053 | 主観と客観 | Subjective and Objective | Subject & Object |
| M055 | 記憶の目録 | Catalog of Memories | Memory Catalog |
| M056 | 正義の境界線 | Boundary of Justice | Line of Justice |
| M058 | 観測前夜 | Eve of Observation | Observation Eve |
| M059 | 矛盾した公理 | Contradictory Axiom | Flawed Axiom |
| M060 | あの日の残像 | Afterimage of That Day | That Day's Trace |
| M061 | 没頭する刻 | Moment of Immersion | Deep Immersion |
| M064 | 瞬間の保存 | Preserved Moment | Frozen Moment |
| M065 | 思惟の渦中 | Amid Contemplation | Deep in Thought |
| M067 | 偉人のひらめき | Great Mind's Inspiration | Flash of Genius |
| M068 | 夏至の午後 | Summer Solstice Afternoon | Midsummer Day |
| M070 | 終端の構造 | Structure of the Terminus | Final Structure |
| M073 | 断絶した思考の輪 | Severed Ring of Thought | Severed Thought |
| M075 | 友情の証 | Proof of Friendship | True Friendship |
| M080 | 赦しの言葉 | Words of Forgiveness | Forgiving Words |
| M081 | 無名の憧れ | Nameless Longing | Nameless Desire |
| M082 | 有限と無限の間 | Between Finite and Infinite | Finite & Infinite |
| M084 | 走り続けた脚 | Legs That Kept Running | Tireless Legs |
| M085 | 照らすもの | That Which Illuminates | Illuminator |
| M087 | 勇気の残り香 | Lingering Scent of Courage | Scent of Courage |
| M091 | 無限回廊の地図 | Map of the Infinite Cloister | Map of Infinity |
| M094 | 知識の迷宮 | Labyrinth of Knowledge | Knowledge Maze |
| M096 | 存在の多面性 | Many Facets of Existence | Facets of Being |
| M097 | 文字の恩恵 | Blessing of Letters | Gift of Letters |
| M098 | 母の手の温もり | Warmth of Mother's Hand | Mother's Warmth |
| M099 | 繋いできた願い | Wishes Passed Down | Inherited Wishes |
