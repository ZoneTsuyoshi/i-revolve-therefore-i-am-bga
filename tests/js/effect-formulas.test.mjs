// 仕様書 014 §9: カード効果の式と想い出カードの 1 行の英語名の検査。実行: npm run test:js
// カード ID・効果の種類は PHP の素材（src/modules/php/Material/）から取る。生成物 sprites.js には依存させない（003 §6.1）。
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

/** `_()` は BGA が提供する。テストでは恒等関数 */
/** @type {any} */ (globalThis)._ = (/** @type {string} */ text) => text;

const { buildCardTexts } = await import('../../src/modules/js/ui/texts.js');
const { EFFECT_ICONS } = await import('../../src/modules/js/ui/effect-icons.js');
const {
  EGO_FORMULAS, FLOOR_FORMULAS, MEMORY_EFFECT_FORMULAS, OBJECTIVE_FORMULAS, RECALL_COMPACT_FORMULAS, RECALL_FORMULAS, SPIRIT_FORMULAS, recallFormula,
} = await import('../../src/modules/js/ui/effect-formulas.js');
const { FACE_REGIONS, ICON_SPEC, KIND_KEYS, fitFormula, formulaKeys, formulaKind, measureFormula, parseFormula } = await import('../../src/modules/js/ui/effect-formula.js');

const material = (/** @type {string} */ file) => readFileSync(fileURLToPath(new URL(`../../src/modules/php/Material/${file}`, import.meta.url)), 'utf8');
const texts = buildCardTexts();
const sorted = (/** @type {Iterable<string>} */ items) => [...items].sort();

/** PHP の素材: 想い出カードの ID・英語名・効果の種類・想起効果 */
const memory = [...material('MemoryCards.php').matchAll(/'(M\d{3})' => \[\s*'[^']*', '((?:[^'\\]|\\.)*)', '[^']*',(.*?)\n {8}\],/gs)].map((m) => ({
  id: m[1],
  name: m[2].replaceAll("\\'", "'"),
  kind: /EffectKind::(\w+)/.exec(m[3])?.[1] ?? '',
  recall: /RecallEffect::(\w+)/.exec(m[3])?.[1] ?? '',
}));
const ids = (/** @type {string} */ file, /** @type {RegExp} */ pattern) => [...material(file).matchAll(pattern)].map((m) => m[1]);
const egoIds = ids('EgoCards.php', /^ {8}'([IE]\d{2})' => \[/gm);
const objectiveIds = ids('ObjectiveCards.php', /^ {8}'(O\d{3})' => \[/gm);
const floorIds = ids('FloorCards.php', /^ {8}'(F\d{2})' => \[/gm);
const spiritIds = ids('AnalysisCards.php', /^ {8}'(R\d[ABC]?)' => \[/gm);
const recallIds = ids('RecallEffect.php', /case (\w+) = /g);
const kindOf = { turn_start: 'TURN_START', activated: 'ACTIVATED', constant: 'CONSTANT', instant: 'INSTANT', held: 'HELD' };

/** 太字の Arial の文字幅（em。名前の幅の規則用。014 §7） */
const BOLD = {
  a: 0.556, b: 0.611, c: 0.556, d: 0.611, e: 0.556, f: 0.333, g: 0.611, h: 0.611, i: 0.278, j: 0.278, k: 0.556, l: 0.278, m: 0.889,
  n: 0.611, o: 0.611, p: 0.611, q: 0.611, r: 0.389, s: 0.556, t: 0.333, u: 0.611, v: 0.556, w: 0.778, x: 0.556, y: 0.556, z: 0.5,
  A: 0.722, B: 0.722, C: 0.722, D: 0.722, E: 0.667, F: 0.611, G: 0.778, H: 0.722, I: 0.278, J: 0.556, K: 0.722, L: 0.611, M: 0.833,
  N: 0.722, O: 0.778, P: 0.667, Q: 0.778, R: 0.722, S: 0.667, T: 0.611, U: 0.722, V: 0.667, W: 0.944, X: 0.667, Y: 0.667, Z: 0.611,
  ' ': 0.278, '&': 0.722, "'": 0.238, '-': 0.333, '.': 0.278, ',': 0.278, ':': 0.333, '!': 0.333, '?': 0.611,
};
/** 名前の最大（W に対する比）と下限。紙の面の内側の幅は 0.69 W（014 §7） */
const NAME_MAX = 0.084;
const NAME_MIN = 0.0775;
const PAPER_WIDTH = 0.69;
const nameEm = (/** @type {string} */ name) => [...name].reduce((sum, ch) => sum + (/** @type {Record<string, number>} */ (BOLD)[ch] ?? NaN), 0);

test('素材の読み取り: 想い出 99・自我 13・精神 9・目標 7・床 12・想起効果 13', () => {
  assert.equal(memory.length, 99);
  assert.equal(egoIds.length, 13);
  assert.equal(spiritIds.length, 9);
  assert.equal(objectiveIds.length, 7);
  assert.equal(floorIds.length, 12);
  assert.equal(recallIds.length, 13);
});

test('式のデータ: 効果のある想い出 42 枚・想起効果 13・自我 13・精神 9・目標 7・床 12 のすべてに式がある', () => {
  const withEffect = memory.filter((m) => m.kind !== 'NONE').map((m) => m.id);
  assert.equal(withEffect.length, 42);
  assert.deepEqual(sorted(Object.keys(MEMORY_EFFECT_FORMULAS)), sorted(withEffect));
  assert.deepEqual(sorted(Object.keys(RECALL_FORMULAS)), sorted(recallIds));
  assert.deepEqual(sorted(Object.keys(EGO_FORMULAS)), sorted(egoIds));
  assert.deepEqual(sorted(Object.keys(SPIRIT_FORMULAS)), sorted(spiritIds));
  assert.deepEqual(sorted(Object.keys(OBJECTIVE_FORMULAS)), sorted(objectiveIds));
  assert.deepEqual(sorted(Object.keys(FLOOR_FORMULAS)), sorted(floorIds));
  for (const id of Object.keys(RECALL_COMPACT_FORMULAS)) {
    assert.ok(Object.hasOwn(RECALL_FORMULAS, id), `短縮版の元が無い: ${id}`);
  }
});

/** 全部の式（目標は条件と X に分ける） */
function allFormulas() {
  /** @type {[string, string][]} */
  const out = [];
  const add = (/** @type {string} */ group, /** @type {Record<string, string>} */ table) => {
    for (const [id, src] of Object.entries(table)) {
      out.push([`${group} ${id}`, src]);
    }
  };
  add('memory', MEMORY_EFFECT_FORMULAS);
  add('recall', RECALL_FORMULAS);
  add('recall compact', RECALL_COMPACT_FORMULAS);
  add('ego', EGO_FORMULAS);
  add('spirit', SPIRIT_FORMULAS);
  add('floor', FLOOR_FORMULAS);
  for (const [id, o] of Object.entries(OBJECTIVE_FORMULAS)) {
    out.push([`objective ${id} condition`, o.condition], [`objective ${id} x`, o.x]);
  }
  return out;
}

test('式のキー: すべて部品（ICON_SPEC）にあり、SVG の部品は図形（EFFECT_ICONS）にある', () => {
  for (const [label, src] of allFormulas()) {
    for (const key of formulaKeys(src)) {
      assert.ok(Object.hasOwn(ICON_SPEC, key), `${label}: 部品が無い {${key}}`);
    }
    assert.equal((src.match(/\{/g) ?? []).length, (src.match(/\}/g) ?? []).length, `${label}: 波括弧が閉じていない`);
  }
  for (const [key, spec] of Object.entries(ICON_SPEC)) {
    if (spec.svg !== undefined) {
      assert.ok(Object.hasOwn(EFFECT_ICONS, spec.svg), `${key}: 図形が無い ${spec.svg}`);
    }
  }
});

test('図形（014 §1）: 幅と要素の数。1 つの部品に要素は 3 個まで（複合の部品は例外を明示）', () => {
  /** 複合（原稿の様式の模写・合成）で 4 個以上を許す部品 */
  const MANY = new Set(['recall', 'warp', 'under', 'with_other', 'hand', 'meeple_go', 'pass_other', 'ego', 'tap', 'spirit_empty', 'tier_up', 'room1', 'room2']);
  for (const [key, def] of Object.entries(EFFECT_ICONS)) {
    assert.ok(def.w >= 20 && def.w <= 90, `${key}: 幅 ${def.w}`);
    if (!MANY.has(key)) {
      assert.ok(def.nodes.length <= 3, `${key}: 要素 ${def.nodes.length} 個`);
    }
  }
});

test('式の先頭の種類の印が EffectKind と一致する（想い出カード）。効果の無いカードに式は無い', () => {
  for (const m of memory) {
    const formula = /** @type {Record<string, string>} */ (MEMORY_EFFECT_FORMULAS)[m.id];
    if (m.kind === 'NONE') {
      assert.equal(formula, undefined, `${m.id}: 効果が無いのに式がある`);
      continue;
    }
    const kind = formulaKind(formula);
    assert.ok(kind !== undefined, `${m.id}: 式が種類の印で始まらない: ${formula}`);
    assert.equal(/** @type {Record<string, string>} */ (kindOf)[kind], m.kind, `${m.id}: 種類の印と EffectKind が違う`);
  }
  assert.deepEqual({ ...KIND_KEYS }, kindOf);
});

test('自我: 種類の印で始まるのはターン開始時（I05・E03〜E05）だけ。想起・精神・目標・床の式に種類の印は無い', () => {
  for (const [id, src] of Object.entries(EGO_FORMULAS)) {
    const kind = formulaKind(src);
    assert.equal(kind, ['I05', 'E03', 'E04', 'E05'].includes(id) ? 'turn_start' : undefined, id);
  }
  for (const [label, src] of allFormulas()) {
    if (/^(recall|spirit|floor|objective)/.test(label)) {
      assert.equal(formulaKind(src), undefined, label);
    }
  }
});

test('想起効果は、カードの欄に収まる（効果ありは 1 行・アイコン 0.14 W 以上、効果なしは 2 行まで）', () => {
  for (const m of memory) {
    const hasEffect = m.kind !== 'NONE';
    const src = recallFormula(m.recall, hasEffect);
    assert.ok(src !== undefined, `${m.id}: 想起効果の式が無い`);
    const region = hasEffect ? FACE_REGIONS.memRecall : FACE_REGIONS.memRecallBig;
    const fit = fitFormula(src, region);
    assert.ok(fit.lines <= region.maxLines, `${m.id} ${m.recall}: ${fit.lines} 行`);
    assert.ok(!fit.belowMin, `${m.id} ${m.recall}: アイコン ${fit.u.toFixed(3)} W（下限 ${region.minU} W）: ${src}`);
  }
});

test('想い出カードの効果は、最大 2 行・アイコン 0.14 W 以上で欄に収まる', () => {
  for (const [id, src] of Object.entries(MEMORY_EFFECT_FORMULAS)) {
    const fit = fitFormula(src, FACE_REGIONS.memEffect);
    assert.ok(fit.lines <= FACE_REGIONS.memEffect.maxLines, `${id}: ${fit.lines} 行`);
    assert.ok(!fit.belowMin, `${id}: アイコン ${fit.u.toFixed(3)} W: ${src}`);
  }
});

test('式の分割: アイコン・記号・改行・⇒。空白のあるところだけ隙間（sp）', () => {
  assert.deepEqual(parseFormula('{a} +1 / => {b}{c}'), [
    [{ k: 'icon', key: 'a', sp: false }, { k: 'text', text: '+1', sp: true }],
    [{ k: 'icon', key: 'arrow', sp: false }, { k: 'icon', key: 'b', sp: true }, { k: 'icon', key: 'c', sp: false }],
  ]);
  assert.deepEqual(parseFormula('MAX({will},{wisdom}) ≥4').map((line) => line.map((p) => (p.k === 'icon' ? p.key : p.text))), [
    ['MAX(', 'will', ',', 'wisdom', ')', '≥4'],
  ]);
  // マイナスは U+2212
  assert.deepEqual(parseFormula('{energy} -1'), [[{ k: 'icon', key: 'energy', sp: false }, { k: 'text', text: '−1', sp: true }]]);
  assert.deepEqual(parseFormula('{x} (≤ IV)')[0].map((p) => (p.k === 'text' ? p.text : p.key)), ['x', '(≤', 'IV)']);
  assert.deepEqual(formulaKeys('{a} {a} {b}'), ['a', 'b']);
  assert.equal(formulaKind('{held} : {energy} -1'), 'held');
  assert.equal(formulaKind('{draw} +1'), undefined);
});

test('大きさの見積り: 1 行の高さは 1、行を足すと 2 行分と行間。収まらない式は縮み、短い式は縮まない', () => {
  const one = measureFormula('{draw} +1');
  assert.equal(one.h, 1);
  assert.equal(measureFormula('{draw} +1 / {draw} +1').h, 2.08);
  const region = { w: 0.69, h: 0.185, u0: 0.15, minU: 0.14, maxLines: 1 };
  assert.equal(fitFormula('{draw} +1', region).scale, 1);
  const long = fitFormula('{floor} {alt} {analyze} {floor} {alt} {analyze}', region);
  assert.ok(long.scale < 1 && long.belowMin);
  assert.equal(fitFormula('{draw} +1', region), fitFormula('{draw} +1', region), '同じ式・領域は結果を使い回す');
});

test('英語名: 想い出カード 99 枚が 1 行に収まる（太字の Arial で、最大 0.084 W・下限 0.0775 W。014 §7）', () => {
  assert.equal(memory.length, 99);
  for (const m of memory) {
    const em = nameEm(m.name);
    assert.ok(Number.isFinite(em), `${m.id}: 幅の表に無い文字: ${m.name}`);
    const size = Math.min(NAME_MAX, PAPER_WIDTH / em);
    assert.ok(size >= NAME_MIN - 1e-9, `${m.id} ${m.name}: ${size.toFixed(4)} W（下限 ${NAME_MIN}）`);
    assert.doesNotMatch(m.name, /’/, `${m.id}: アポストロフィは ' を使う`);
  }
});

test('英語名: client（ui/texts.js）と server（MemoryCards.php・TranslatableNames.php）が一致する', () => {
  const names = material('TranslatableNames.php');
  for (const m of memory) {
    assert.equal(texts.cards[m.id].name, m.name, `${m.id}: client と server の名前が違う`);
    assert.ok(names.includes(`clienttranslate('${m.name.replaceAll("'", "\\'")}')`), `${m.id}: TranslatableNames.php に無い: ${m.name}`);
  }
  assert.equal(new Set(memory.map((m) => m.name)).size, 99, '英語名が重複している');
});
