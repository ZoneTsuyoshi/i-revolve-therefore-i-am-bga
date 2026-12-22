// 016 A-12: 手札を心光に変えれば移動できる場合の、31 の題と計算し直し。実行: npm run test:js
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { installFakeDom } from './fake-dom.mjs';

installFakeDom();
/** @type {any} */ (globalThis.document).documentElement = { dataset: {} };

const states = new URL('../../src/modules/js/states/', import.meta.url);
const { MoveState } = await import(new URL('MoveState.js', states));
const { afterDiscard, boardFromArgs, canMoveAfterConversion, reachableRooms } = await import(new URL('move-plan.js', states));

const card = (/** @type {number} */ id, /** @type {number} */ level, /** @type {string[]} */ ...keys) => ({ id, type: id, level, keys, tapped: false });
/** 部屋 1〜12。四隅（1・4・7・10）はレベル 2。位置 3 から出るので、次は 4（レベル 2）、スキップ先は 5 */
const rooms = (/** @type {Record<number, { lock?: string, bonus?: string }>} */ over = {}) => Array.from({ length: 12 }, (_, i) => ({
  pos: i + 1, level: [1, 4, 7, 10].includes(i + 1) ? 2 : 1, lock: 'WISDOM', bonus: 'NONE', ...over[i + 1],
}));
const args = (/** @type {any} */ { hand = [], light = 0, wildUp = 0, over = {}, canMove = false, lockReduction = 0, keyServes } = {}) => ({
  turnPlayer: 1, position: 3, rooms: rooms(over), maxRooms: 24, tableau: [],
  resources: { light, wildUp, lightCosts: [1, 2, 3, 4, 5, 6, 7, 8], lockReduction },
  keyServes: keyServes ?? { WISDOM: ['WISDOM'], WILL: ['WILL'], EMOTION: ['EMOTION'], WILD: ['WISDOM', 'WILL', 'EMOTION'] },
  _private: { 1: { hand, canMove } },
});
const can = (/** @type {any} */ options) => canMoveAfterConversion(boardFromArgs(args(options)));

// 鍵の合わないカード（感情）
const other = (/** @type {number} */ id, level = 1) => card(id, level, 'EMOTION');
const lock1 = { 4: { lock: 'WISDOM' }, 5: { lock: 'WILL' } };

test('A-12: 変えれば次の部屋に入れる／変えても入れない', () => {
  // 次の部屋 4 はレベル 2（錠前 2）。5 は塞いでスキップできなくする。心光だけなら 1 + 2 = 3 個（6 枚分）が要る
  const over = { 4: { lock: 'WISDOM' }, 5: { lock: null } };
  assert.equal(can({ hand: [other(1, 2), other(2, 2), other(3, 2)], over }), true);
  assert.equal(can({ hand: [other(1, 2), other(2, 2), other(3)], over }), false);
  // 錠前 2 のうち 1 つは知恵鍵、残り 1 つは心光 1
  assert.equal(can({ hand: [card(1, 1, 'WISDOM'), other(2), other(3)], over }), true);
  assert.equal(can({ hand: [card(1, 1, 'WISDOM'), other(2)], over }), false);
});

test('A-12: 四隅を飛ばした次の次の部屋なら入れる。周遊ボーナス、錠前の軽減も数える', () => {
  // 5 はレベル 1 の意志の錠前: 心光 1（2 枚変える）で入れる。4 には入れない
  assert.equal(can({ hand: [other(1), other(2)], over: lock1 }), true);
  assert.equal(can({ hand: [other(1)], over: lock1 }), false);
  // スキップで得る心光があれば、変えるものが要らなくても入れる（今も移動できる）
  assert.equal(can({ hand: [], over: { ...lock1, 4: { bonus: 'LIGHT' } } }), true);
  // 次の次を塞ぎ、レベル 2 の錠前を 1 つ減らす効果があれば、2 枚で入れる
  const blocked = { 4: { lock: 'WISDOM' }, 5: { lock: null } };
  assert.equal(can({ hand: [other(1), other(2)], over: blocked }), false);
  assert.equal(can({ hand: [other(1), other(2)], over: blocked, lockReduction: 1 }), true);
});

test('A-12: canMoveAfterConversion は、手札の部分集合を捨てて心光に変える総当たりと一致する', () => {
  let seed = 7;
  const random = (/** @type {number} */ n) => {
    seed = (seed * 48271) % 2147483647;
    return seed % n;
  };
  const kinds = ['WISDOM', 'WILL', 'EMOTION', 'WILD'];
  let only = 0;
  let no = 0;
  for (let i = 0; i < 600; i++) {
    const main = kinds[random(3)];
    const hand = Array.from({ length: random(6) }, (_, n) => card(n + 1, 1 + random(2), ...Array.from({ length: random(3) }, () => (random(4) === 0 ? kinds[random(4)] : main))));
    const room = () => ({ lock: kinds[random(3)], bonus: ['NONE', 'NONE', 'NONE', 'NONE', 'NONE', 'LIGHT', 'WILD_MOVE_KEY'][random(7)] });
    const raw = args({
      hand, light: random(5) === 0 ? 1 : 0, wildUp: random(6) === 0 ? 1 : 0, over: { 4: room(), 5: room() }, lockReduction: random(4) === 0 ? random(3) : 0,
      keyServes: random(4) === 0 ? { WISDOM: ['WISDOM'], WILL: ['WISDOM', 'WILL', 'EMOTION'], EMOTION: ['EMOTION'], WILD: ['WISDOM', 'WILL', 'EMOTION'] } : undefined,
    });
    const board = boardFromArgs(raw);
    let expected = false;
    for (let mask = 0; mask < 1 << hand.length && !expected; mask++) {
      const gone = hand.filter((_, n) => (mask >> n) & 1);
      const gain = Math.floor(gone.reduce((sum, c) => sum + c.level, 0) / 2);
      expected = afterDiscard(board, gone.map((c) => c.id), gain).canMove;
    }
    assert.equal(canMoveAfterConversion(board), expected, `case ${i}: ${JSON.stringify(raw)}`);
    only += expected && reachableRooms(board, []).length === 0 ? 1 : 0;
    no += expected ? 0 : 1;
  }
  assert.ok(only > 30, `only=${only}`);
  assert.ok(no > 30, `no=${no}`);
});

function screen() {
  const out = { title: '', labels: /** @type {string[]} */ ([]) };
  const bga = /** @type {any} */ ({
    statusBar: {
      setTitle: (/** @type {string} */ title) => { out.title = title; },
      addActionButton: (/** @type {string} */ label) => out.labels.push(label),
      removeActionButtons: () => { out.labels = []; },
    },
    actions: { performAction: () => Promise.resolve() },
    images: { getImgUrl: (/** @type {string} */ file) => file },
  });
  const deps = { playerAreas: null, common: null, refs: null, me: 1, texts: null };
  return { state: new MoveState(bga, () => deps), out };
}

test('A-12: 31 の題。変えれば移動できるときは知らせ、Stay は残る。変えた後は部屋を選ぶ題に戻る', () => {
  const s = screen();
  s.state.onEnteringState(args({ hand: [other(1), other(2)], over: lock1 }), true);
  assert.equal(s.out.title, '${you} may discard cards for Psychic Light to move, or stay');
  assert.ok(s.out.labels.includes('Stay'));

  s.state.applyDiscard([1, 2], 1);
  s.state.render();
  assert.equal(s.out.title, '${you} must choose the next room');
  assert.deepEqual(reachableRooms(s.state.board, []), [5]);

  s.state.onEnteringState(args({ hand: [other(1)], over: lock1 }), true);
  assert.equal(s.out.title, '${you} cannot afford to move');
});
