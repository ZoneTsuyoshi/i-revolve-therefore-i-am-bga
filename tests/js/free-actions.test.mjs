// 手札のレールの「Discard 2 for Psychic Light」は、手札を全部捨てても心光を得られないとき灰色にする（消さない）。実行: npm run test:js
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FakeElement, installFakeDom } from './fake-dom.mjs';
import { FreeActionsUi } from '../../src/modules/js/states/FreeActionsUi.js';

installFakeDom();

/** 手札のレベルを渡して `add()` し、足されたボタンの params を返す */
function addedButton(levels) {
  const added = [];
  const handData = new Map(levels.map((level, i) => [i + 1, { id: i + 1, level }]));
  const ui = new FreeActionsUi(/** @type {any} */ ({
    bga: {
      statusBar: {
        addActionButton: (label, _onClick, params) => {
          added.push({ label, params });
          return new FakeElement('button');
        },
      },
    },
    getDeps: () => ({
      me: 1,
      common: null,
      texts: null,
      playerAreas: { handActionsElement: () => new FakeElement('div'), handData, handLevel: (id) => handData.get(id).level },
    }),
    turnPlayer: () => 1,
    button: () => {},
    send: async () => true,
    render: () => {},
  }));
  ui.add();
  assert.equal(added.length, 1, 'ボタンは常に出す');
  return added[0].params;
}

test('手札が空・2 枚分に足りないときは灰色', () => {
  assert.equal(addedButton([]).disabled, true);
  assert.equal(addedButton([1]).disabled, true);
});

test('2 枚分あれば押せる（レベル 2 は 1 枚で 2 枚分）', () => {
  assert.equal(addedButton([1, 1]).disabled, false);
  assert.equal(addedButton([2]).disabled, false);
});
