// 016 B-14: 読み込み直した後（履歴のログ）でも同じ見た目になること。実行: npm run test:js
// BGA は履歴のログを送るとき、通知の args のうちログ文に出てこないものを落とし、`preserve` にあるものは残す。
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

/** @type {any} */ (globalThis)._ = (/** @type {string} */ text) => text;

const { buildCardTexts } = await import('../../src/modules/js/ui/texts.js');
const { formatLogArgs } = await import('../../src/modules/js/ui/log-format.js');

const read = (/** @type {string} */ path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const phpList = [...(/const LOG_ARGS = \[([^\]]*)\]/.exec(read('src/modules/php/Flow/Notice.php'))?.[1] ?? '').matchAll(/'(\w+)'/g)].map((m) => m[1]);

const ctx = { texts: buildCardTexts(), translate: (/** @type {string} */ s) => `T(${s})`, iconHtml: (/** @type {string} */ n) => `<i ${n}>` };

/** BGA の履歴のログの動きのまね（`i18n` は BGA の予約キーで残る） */
function asHistory(/** @type {string} */ log, /** @type {Record<string, any>} */ args) {
  const kept = new Set([...log.matchAll(/\$\{(\w+)\}/g)].map((m) => m[1]).concat(args.preserve ?? [], 'i18n'));
  return Object.fromEntries(Object.entries(args).filter(([key]) => kept.has(key)));
}

const render = (/** @type {string} */ log, /** @type {Record<string, any>} */ args) => {
  const out = formatLogArgs(log, args, ctx);
  return out.log.replace(/\$\{(\w+)\}/g, (_, key) => String(out.args[key]));
};

/** `Notice::sendArgs()` のまね: ログ文があるとき、args にある整形用の引数を `preserve` に並べる */
function sent(/** @type {string} */ log, /** @type {Record<string, any>} */ args) {
  const preserve = phpList.filter((key) => key in args);
  return log === '' || preserve.length === 0 ? args : { ...args, preserve };
}

/** `Flow/Notification.php` の引数の形 */
const EXAMPLES = /** @type {[string, string, Record<string, any>][]} */ ([
  ['トークン（tokensChanged）', '${player_name} gains ${amount} ${token_name}', {
    player_id: 1, player_name: 'A', delta: { light: 1 }, totals: { light: 1 }, reason: 'FLOOR', token_name: 'Psychic Light', amount: 1, i18n: ['token_name'],
  }],
  ['想い出カード（recallStarted）', '${player_name} recalls ${card_name} in ${room_name}', {
    player_name: 'A', pos: 1, room_name: 'DEMETER', card: { id: 9, type: 1 }, card_name: 'x', activators: [1], counts: { 1: 1 }, i18n: ['room_name', 'card_name'],
  }],
  ['自分で獲得した想い出（roomCardAcquired）', '${player_name} acquires ${card_name}', {
    player_name: 'A', card: { id: 9, type: 62 }, card_name: 'x', i18n: ['card_name'],
  }],
  ['強化自我（enhancedEgoObtained）', '${player_name} obtains the Enhanced Ego ${ego_name}', {
    player_name: 'A', ego_id: 'E02', ego_name: 'x', deck_count: 3, i18n: ['ego_name'],
  }],
  ['目標（objectiveClaimed）', '${player_name} claims ${objective_name}', {
    player_name: 'A', obj_id: 4, objective_name: 'x', points: 3, i18n: ['objective_name'],
  }],
  ['効果の出典（effectActivated）', '${player_name} activates ${source_name}', {
    player_name: 'A', source: 'I05', source_name: 'x', i18n: ['source_name'],
  }],
]);

for (const [name, log, args] of EXAMPLES) {
  test(`履歴でも同じ表示: ${name}`, () => {
    assert.equal(render(log, asHistory(log, sent(log, args))), render(log, args));
  });
}

test('PHP の LOG_ARGS は、log-format.js がログ文の外で読む引数と一致する', () => {
  const source = read('src/modules/js/ui/log-format.js');
  // 整形して置き換える引数（ログ文に出る）と、BGA の予約キー・整形済みの印を除く
  const inText = new Set(['card_name', 'ego_name', 'source_name', 'objective_name', 'room_name', 'room_a', 'room_b', 'token_name', 'i18n', 'ir_formatted']);
  const reads = new Set([...source.matchAll(/\b(?:args|out)\.(\w+)/g)].map((m) => m[1]).filter((key) => !inText.has(key)));
  assert.deepEqual([...phpList].sort(), [...reads].sort());
});
