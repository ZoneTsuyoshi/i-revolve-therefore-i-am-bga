// check-terms（用語の検査。013 §3.9）の単体テスト。実行: npm run test:lint
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkTerms, extractJsonStrings, extractTranslatable } from './check-terms.mjs';

test('extractTranslatable: JS の _() と PHP の clienttranslate() の文字列だけを取り出す', () => {
  const found = extractTranslatable("const compose = _('Hello ${you}');\nx(clienttranslate(\"It's\"));\nfoo_('no');\n// compose");
  assert.deepEqual(found.map((f) => f.text), ['Hello ${you}', "It's"]);
  assert.equal(found[1].line, 2);
});

test('extractJsonStrings: 値の文字列だけ（キーは除く）', () => {
  assert.deepEqual(extractJsonStrings('{ "compose": 1,\n "name": "Score" }').map((f) => f.text), ['Score']);
});

/** @param {string} code @param {string} [file] */
const run = (code, file = 'a.js') => checkTerms([{ path: file, code }]).errors;

test('禁止語: compose / composition / analysis / spirit / corridor / objective / inner light / persona / (s)', () => {
  for (const bad of ['You compose', 'Composition energy', 'An analysis', 'Analyze it', 'spirit card', 'the corridor', 'objective cards', 'inner light', 'Wild Move Key', 'your persona', 'open card(s)', 'Construct token', 'memory card', 'initial ego card', 'You may Construct', '${player_name} Constructs a card', 'When you Psychoanalyze']) {
    assert.equal(run(`_('${bad}')`).length, 1, bad);
  }
});

test('許す語: Psychoanalysis・personality・Construction・識別子の記法 {spirit}・個別の例外', () => {
  for (const ok of ['Psychoanalysis token', 'Psychoanalyze', 'your personality', 'Construction Score', 'Mind Track card {spirit}', 'Memory card', 'Initial Ego card', '${objective_name}', 'Subjective and Objective', 'You may construct', 'Construct a card', 'Level 2 Constructed Goal', 'Psychoanalyze to Tier 1: pay', '${you} constructs']) {
    assert.deepEqual(run(`_('${ok}')`), [], ok);
  }
});

test('コメント・識別子は見ない。jsonc の値は見る', () => {
  assert.deepEqual(run('// compose\nconst analysis = 1;'), []);
  assert.equal(run('{ "name": "Compose tokens" }', 'stats.jsonc').length, 1);
});
