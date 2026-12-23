// 016 B-6・A-14: 手札を心光に変えたあとの計算し直しと、31 の題・ボタン。実行: npm run test:js
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { installFakeDom } from './fake-dom.mjs';

installFakeDom();
/** @type {any} */ (globalThis.document).documentElement = { dataset: {} };

const states = new URL('../../src/modules/js/states/', import.meta.url);
const { MoveState } = await import(new URL('MoveState.js', states));
const { afterDiscard, boardFromArgs, reachableRooms } = await import(new URL('move-plan.js', states));

const card = (/** @type {number} */ id, /** @type {number} */ level, /** @type {string[]} */ ...keys) => ({ id, type: id, level, keys, tapped: false });
/** 部屋 1〜12。四隅（1・4・7・10）はレベル 2。位置 3 から出るので、次は 4（レベル 2）、スキップ先は 5 */
const rooms = (/** @type {Record<number, { lock?: string, bonus?: string }>} */ over = {}) => Array.from({ length: 12 }, (_, i) => ({
  pos: i + 1, level: [1, 4, 7, 10].includes(i + 1) ? 2 : 1, lock: 'WISDOM', bonus: 'NONE', ...over[i + 1],
}));
const args = (/** @type {any} */ { hand = [], light = 0, wildUp = 0, over = {}, lockReduction = 0, keyServes } = {}) => ({
  turnPlayer: 1, position: 3, rooms: rooms(over), maxRooms: 24, tableau: [],
  resources: { light, wildUp, lightCosts: [1, 2, 3, 4, 5, 6, 7, 8], lockReduction },
  keyServes: keyServes ?? { WISDOM: ['WISDOM'], WILL: ['WILL'], EMOTION: ['EMOTION'], WILD: ['WISDOM', 'WILL', 'EMOTION'] },
  _private: { 1: { hand } },
});
/** 払いに残すカード以外を全部心光に変えたあとに入れる部屋 */
const roomsAfter = (/** @type {any} */ options, /** @type {number[]} */ keep = []) => {
  const board = boardFromArgs(args(options));
  const gone = [...board.hand.values()].filter((c) => !keep.includes(c.id));
  const gain = Math.floor(gone.reduce((sum, c) => sum + c.level, 0) / 2);
  return reachableRooms(afterDiscard(board, gone.map((c) => c.id), gain), []);
};

// 鍵の合わないカード（感情）
const other = (/** @type {number} */ id, level = 1) => card(id, level, 'EMOTION');
const lock1 = { 4: { lock: 'WISDOM' }, 5: { lock: 'WILL' } };

test('変えれば次の部屋に入れる／変えても入れない', () => {
  // 次の部屋 4 はレベル 2（錠前 2）。5 は塞いでスキップできなくする。心光だけなら 1 + 2 = 3 個（6 枚分）が要る
  const over = { 4: { lock: 'WISDOM' }, 5: { lock: null } };
  assert.deepEqual(roomsAfter({ hand: [other(1, 2), other(2, 2), other(3, 2)], over }), [4]);
  assert.deepEqual(roomsAfter({ hand: [other(1, 2), other(2, 2), other(3)], over }), []);
  // 錠前 2 のうち 1 つは知恵鍵、残り 1 つは心光 1
  assert.deepEqual(roomsAfter({ hand: [card(1, 1, 'WISDOM'), other(2), other(3)], over }, [1]), [4]);
  assert.deepEqual(roomsAfter({ hand: [card(1, 1, 'WISDOM'), other(2)], over }, [1]), []);
});

test('四隅を飛ばした次の次の部屋と、周遊ボーナス、錠前の軽減', () => {
  // 5 はレベル 1 の意志の錠前: 心光 1（2 枚変える）で入れる。4 には入れない
  assert.deepEqual(reachableRooms(boardFromArgs(args({ hand: [other(1), other(2)], over: lock1 })), []), []);
  assert.deepEqual(roomsAfter({ hand: [other(1), other(2)], over: lock1 }), [5]);
  assert.deepEqual(roomsAfter({ hand: [other(1)], over: lock1 }), []);
  // スキップで得る心光があれば、変えなくても入れる
  assert.deepEqual(reachableRooms(boardFromArgs(args({ over: { ...lock1, 4: { bonus: 'LIGHT' } } })), []), [5]);
  // 次の次を塞ぎ、レベル 2 の錠前を 1 つ減らす効果があれば、2 枚で入れる
  const blocked = { 4: { lock: 'WISDOM' }, 5: { lock: null } };
  assert.deepEqual(roomsAfter({ hand: [other(1), other(2)], over: blocked }), []);
  assert.deepEqual(roomsAfter({ hand: [other(1), other(2)], over: blocked, lockReduction: 1 }), [4]);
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

test('A-14: 31 の題は常に部屋を選ぶ文で、Stay は出ない', () => {
  const s = screen();
  for (const options of [{ hand: [other(1), other(2)], over: lock1 }, { hand: [other(1)], over: lock1 }, { wildUp: 1 }]) {
    s.state.onEnteringState(args(options), true);
    assert.equal(s.out.title, '${you} must choose the next room');
    assert.ok(!s.out.labels.includes('Stay'));
  }

  s.state.onEnteringState(args({ hand: [other(1), other(2)], over: lock1 }), true);
  s.state.applyDiscard([1, 2], 1);
  s.state.render();
  assert.equal(s.out.title, '${you} must choose the next room');
  assert.ok(!s.out.labels.includes('Stay'));
  assert.deepEqual(reachableRooms(s.state.board, []), [5]);
});
