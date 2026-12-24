// 翻訳の一覧（012 §15）: 原文の抜け・使われなくなった案・変数の食い違いを検査する。
import assert from 'node:assert/strict';
import test from 'node:test';
import { buildRows, iconize, placeholdersOf, staleDraftKeys } from '../../scripts/lib/translations-ja.mjs';
import { collectJsoncStrings, extractCalls, parseJsonc } from '../../scripts/lib/translation-sources.mjs';

const rowsPromise = buildRows();

test('extractCalls: エスケープ・コメントの例・連結の断片の扱い', () => {
  const source = [
    "const a = _('Don\\'t stop');",
    "// _('commented out')",
    ' * `_(\'in doc\')`',
    "const b = _('first' + x);",
    "const c = clienttranslate('${you} may \"go\"');",
  ].join('\n');
  assert.deepEqual(extractCalls(source, /(?<![\w$.])_\(\s*/g).map((c) => c.text), ["Don't stop"]);
  assert.deepEqual(extractCalls(source, /(?<![\w$])clienttranslate\(\s*/g).map((c) => c.text), ['${you} may "go"']);
});

test('parseJsonc: コメントと末尾のカンマを許す。文字列の中の // は壊さない', () => {
  assert.deepEqual(parseJsonc('{ // c\n "a": "http://x", /* b */ "b": [1,], }'), { a: 'http://x', b: [1] });
});

test('iconize: 002 のアイコンの記法を波括弧にする。未知の記法は失敗', () => {
  assert.equal(iconize('[山札]+3 と [心光]'), '{draw}+3 と {light}');
  assert.throws(() => iconize('[未知]'));
});

test('stats の value_labels も一覧に入る', async () => {
  const labels = collectJsoncStrings().filter((s) => s.path.startsWith('value_labels.'));
  assert.deepEqual(labels.map((s) => [s.path, s.en]), [
    ['value_labels.11.0', '-'],
    ['value_labels.11.1', 'Gathered Fragments'],
    ['value_labels.11.2', 'Fleeting Recollection'],
    ['value_labels.11.3', 'Pinnacle of the Mind'],
    ['value_labels.11.4', 'Deck ran out'],
  ]);
  const rows = await rowsPromise;
  for (const { en } of labels) assert.ok(rows.some((r) => r.en === en && r.ja !== ''), `一覧にない: ${en}`);
});

test('原文が集まり、すべてに日本語の案がある（抜けなし）', async () => {
  const rows = await rowsPromise;
  assert.ok(rows.length > 500, `原文が少なすぎます: ${rows.length}`);
  assert.deepEqual(rows.filter((r) => r.ja === '').map((r) => r.en), []);
});

test('scripts/data/translations-ja.json に、使われなくなった原文の案が残っていない', async () => {
  assert.deepEqual(staleDraftKeys(await rowsPromise), []);
});

test('案の日本語は、原文と同じ変数（${...}・{icon}）を持つ。印刷どおりの日本語は ${...} だけ比べる', async () => {
  const rows = await rowsPromise;
  const bad = [];
  for (const r of rows) {
    const keep = r.status === 'draft' ? placeholdersOf : (t) => placeholdersOf(t).filter((p) => p.startsWith('${'));
    if (keep(r.en).join() !== keep(r.ja).join()) bad.push(`${r.en} => ${r.ja}`);
  }
  assert.deepEqual(bad, []);
});

test('カード名・効果の日本語が 002 の印刷どおりで入っている', async () => {
  const rows = await rowsPromise;
  const row = rows.find((r) => r.en === 'Memory Catalog');
  assert.equal(row?.status, 'print');
  assert.ok(row.ja !== '');
  assert.equal(rows.find((r) => r.en === 'Turn start')?.ja, 'ターン開始時');
});

test('原文の末尾に句点が無いときは、日本語の末尾の「。」を付けない（BGA の翻訳画面の決まり）', async () => {
  const rows = await buildRows();
  const wrong = rows.filter((r) => r.ja.endsWith('。') !== /[.]$/.test(r.en)).map((r) => `${r.en} => ${r.ja}`);
  assert.deepEqual(wrong, []);
});
