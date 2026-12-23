// 翻訳の一覧（英語の原文 → 日本語の案）を作る。scripts/build-translations-ja.mjs（CSV）と tests/js/translations-ja.test.mjs が使う。
//
// 日本語の出どころ（status 列）:
//   print   = カード名・効果・想起・床・自我・目標・効果の種類。仕様書 002 の日本語（印刷どおり）を、アイコンの記法 `{...}` に直して当てる（012 §15）
//   draft   = 上以外。scripts/data/translations-ja.json に置いた案（用語は CLAUDE.md の用語表と日本語版ルールブックに合わせる。作者が直す）
//   missing = 日本語が無い（テストが失敗にする）
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { readCardSpec } from './card-spec.mjs';
import { collectCodeStrings, collectJsoncStrings, ROOT } from './translation-sources.mjs';

/** 002 の `[心光]` などを、アイコンの記法（009 §8.3）にする。 */
const ICON_OF = {
  心光: 'light',
  山札: 'draw',
  場札: 'open',
  エネルギー: 'energy',
  知恵鍵: 'wisdom',
  意志鍵: 'will',
  感情鍵: 'emotion',
  万能鍵: 'wild',
  万能移動鍵: 'wildkey',
  精神: 'spirit',
  床: 'floor',
  移動コスト: 'movecost',
};

/** @param {string} ja */
export function iconize(ja) {
  return ja.replace(/\[([^\]]+)\]/g, (m, name) => {
    if (!(name in ICON_OF)) throw new Error(`未知のアイコン記法です: ${m}`);
    return `{${ICON_OF[name]}}`;
  });
}

/** 原文の末尾に句点が無いとき、日本語の末尾の「。」を落とす（BGA の翻訳画面は、末尾の記号を原文に合わせるよう求める）。 */
export function matchEnding(en, ja) {
  return /[.]$/.test(en) ? ja : ja.replace(/。$/, '');
}

/** 文字列の中の `${...}` と `{...}` の一覧（並びを問わない比較用）。 */
export function placeholdersOf(text) {
  return [...text.matchAll(/\$\{[^}]+\}|\{[a-z_]+\}/g)].map((m) => m[0]).sort();
}

/** texts.js の英語表（`_()` を恒等にして組む）と 002 から、英語 → { ja, ids } を作る。 */
async function cardTable(root) {
  const spec = readCardSpec(path.join(root, 'docs/specs/002-card-data.md'));
  const previous = globalThis._;
  globalThis._ = (/** @type {string} */ s) => s;
  const { buildCardTexts } = await import(new URL(`file://${root}/src/modules/js/ui/texts.js`));
  const texts = buildCardTexts();
  globalThis._ = previous;

  /** @type {Map<string, { ja: string[], ids: string[], what: string[] }>} */
  const table = new Map();
  const add = (en, ja, id, what) => {
    if (en === undefined || ja === undefined) return;
    const e = table.get(en) ?? { ja: [], ids: [], what: [] };
    e.ja.push(iconize(ja));
    e.ids.push(id);
    if (!e.what.includes(what)) e.what.push(what);
    table.set(en, e);
  };
  const memory = new Map(spec.memory.map((m) => [m.id, m]));
  const floors = new Map(spec.floors.map((f) => [f.id, f]));
  const analysis = new Map(spec.analysis.map((a) => [a.id.toUpperCase(), a]));
  const ego = new Map(spec.ego.map((e) => [e.id, e]));
  const objectives = new Map(spec.objectives.map((o) => [o.id, o]));
  for (const [id, t] of Object.entries(texts.cards)) {
    if (memory.has(id)) {
      add(t.name, memory.get(id).nameJa, id, 'Memory card name');
      add(t.effect, memory.get(id).effectTextJa, id, 'Memory card effect');
    } else if (floors.has(id)) {
      add(t.action, floors.get(id).actionTextJa, id, 'Floor action');
    } else if (analysis.has(id)) {
      add(t.bonus, analysis.get(id).bonusTextJa, id, 'Mind Track bonus');
    } else if (ego.has(id)) {
      add(t.name, ego.get(id).nameJa, id, 'Ego card name');
      add(t.effect, ego.get(id).effectTextJa, id, 'Ego card effect');
    } else if (objectives.has(id)) {
      add(t.name, objectives.get(id).nameJa, id, 'Goal card name');
      add(t.condition, objectives.get(id).conditionTextJa, id, 'Goal card condition');
      add(t.x, objectives.get(id).xDefinitionJa, id, 'Goal card X');
    } else if (!floors.has(id)) {
      throw new Error(`texts.js のカード ${id} が 002 にありません`);
    }
  }
  for (const r of spec.recallEffects) add(texts.recall[r.id], r.meaning, r.id, 'Recall effect');
  for (const k of spec.effectKinds) add(texts.kinds[k.id], k.ja, k.id, 'Effect kind');
  return table;
}

/** 同じ英語に日本語が複数あるとき（精神カードの a・b・c の違いなど）、最も多いもの、同数なら短いものを選ぶ。 */
function pick(list) {
  const count = new Map();
  for (const ja of list) count.set(ja, (count.get(ja) ?? 0) + 1);
  return [...count.entries()].sort((a, b) => b[1] - a[1] || a[0].length - b[0].length)[0][0];
}

/**
 * @returns {Promise<{ en: string, ja: string, status: 'print' | 'draft' | 'missing', where: string, note: string }[]>}
 */
export async function buildRows(root = ROOT) {
  const cards = await cardTable(root);
  const draft = JSON.parse(readFileSync(path.join(root, 'scripts/data/translations-ja.json'), 'utf8'));
  /** @type {Map<string, { where: Set<string> }>} */
  const sources = new Map();
  const note = (en, where) => {
    const e = sources.get(en) ?? { where: new Set() };
    e.where.add(where);
    sources.set(en, e);
  };
  for (const s of collectCodeStrings(root)) note(s.en, `${s.file}:${s.line}`);
  for (const s of collectJsoncStrings(root)) note(s.en, `${s.file} ${s.path}`);

  const rows = [];
  for (const [en, e] of sources) {
    const where = [...e.where];
    const shown = where.length > 3 ? `${where.slice(0, 3).join(' ')} ほか ${where.length - 3} か所` : where.join(' ');
    const card = cards.get(en);
    if (card !== undefined) {
      const variants = [...new Set(card.ja)];
      rows.push({
        en,
        ja: matchEnding(en, pick(card.ja)),
        status: 'print',
        where: `${card.what.join(' / ')}（${[...new Set(card.ids)].join(' ')}）`,
        note: variants.length > 1 ? `カードごとに日本語が違う（${variants.length} 通り）。最頻のものを当てた。他: ${variants.filter((v) => v !== pick(card.ja)).join(' / ')}` : '',
      });
    } else if (typeof draft[en] === 'string' && draft[en] !== '') {
      rows.push({ en, ja: draft[en], status: 'draft', where: shown, note: '' });
    } else {
      rows.push({ en, ja: '', status: 'missing', where: shown, note: '' });
    }
  }
  return rows;
}

/** 日本語の案の中に、使われなくなった原文があるか。 */
export function staleDraftKeys(rows, root = ROOT) {
  const draft = JSON.parse(readFileSync(path.join(root, 'scripts/data/translations-ja.json'), 'utf8'));
  const live = new Set(rows.map((r) => r.en));
  return Object.keys(draft).filter((k) => !live.has(k));
}
