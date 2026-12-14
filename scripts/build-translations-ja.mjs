// 英語の原文（JS の `_()`、PHP の `clienttranslate()`、gameoptions・gamepreferences・stats の jsonc）を全部集め、
// 日本語の案を付けた CSV を build/translations-ja.csv（Git 管理外）に書き出す。BGA の翻訳画面に入れる作者の作業用（仕様書 012 §15）。
// 列: english（原文。翻訳画面の原文と一致する）, japanese, status（print / draft / missing）, where（出てくる場所）, note
// 日本語は、カード名・効果・想起・床・自我・目標が 002 の印刷どおり、それ以外が scripts/data/translations-ja.json の案。
// 実行: npm run build:translations-ja
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { buildRows, staleDraftKeys } from './lib/translations-ja.mjs';
import { ROOT } from './lib/translation-sources.mjs';

const OUT = path.join(ROOT, 'build/translations-ja.csv');
const csv = (/** @type {string} */ s) => (/[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s);

const rows = await buildRows();
const lines = [['english', 'japanese', 'status', 'where', 'note'], ...rows.map((r) => [r.en, r.ja, r.status, r.where, r.note])];
mkdirSync(path.dirname(OUT), { recursive: true });
writeFileSync(OUT, `${lines.map((l) => l.map(csv).join(',')).join('\n')}\n`);

const count = (/** @type {string} */ s) => rows.filter((r) => r.status === s).length;
console.log(`translations-ja: ${path.relative(ROOT, OUT)}（${rows.length} 件: 印刷どおり ${count('print')} / 案 ${count('draft')} / 日本語なし ${count('missing')}）`);
const stale = staleDraftKeys(rows);
if (stale.length > 0) console.log(`使われなくなった案が ${stale.length} 件あります（scripts/data/translations-ja.json から消してください）`);
for (const r of rows.filter((x) => x.status === 'missing')) console.log(`  日本語なし: ${r.en}  [${r.where}]`);
process.exitCode = count('missing') > 0 ? 1 : 0;
