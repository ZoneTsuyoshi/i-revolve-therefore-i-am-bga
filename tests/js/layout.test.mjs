// U-2: レイアウトの計算・スプライトの背景指定・プレイヤーの並び（生成物 sprites.js には依存しない）。実行: npm run test:js
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { computeSizes, layoutOf, resolveSizes, RING_CELLS, RING_H_RATIO, ROOM_CARD_RATIO, ROOM_OVERHANG, ROOM_W_MIN_BY_HEIGHT } from '../../src/modules/js/ui/layout-math.js';
import { gridCellStyle, isPortraitKey, rectStyle } from '../../src/modules/js/cards/sprite-css.js';
import { orderPlayers } from '../../src/modules/js/board/player-order.js';

test('layoutOf: wide の下限（Wc ≥ 1032。W ≥ 160）・xl の下限（Wc ≥ 1580。右の列 P_x = 548 を除いて W ≥ 160）・medium の下限（600）。高さでは決まらない（013 §3.5.3）', () => {
  assert.equal(layoutOf(1031, Infinity), 'medium');
  assert.equal(layoutOf(1032, Infinity), 'wide');
  assert.equal(layoutOf(600), 'medium');
  assert.equal(layoutOf(599), 'narrow');
  // xl: floor((Wc − 7g − P_x) / 6.1) ≥ 160。P_x = 4 × 128 + 3 × 8 + 12 = 548（V-2 で手札を 176 の 3 列にすると 556 で、境目は 1588）
  assert.equal(layoutOf(1580, 810), 'xl');
  assert.equal(layoutOf(1579, 810), 'wide');
  // 高さを変えても配置は変わらない
  assert.equal(layoutOf(1580, 520), 'xl');
  assert.equal(layoutOf(1579, 1200), 'wide');
});

test('computeSizes: 高さを渡さないときは高さで抑えない（009 §2.4 の計算例。扉の幅は 0.415 W）', () => {
  const at = (/** @type {number} */ w) => computeSizes(w);
  assert.deepEqual(pick(at(1100)), { layout: 'wide', roomW: 171, cardW: 102, landW: 119, playerCardW: 104 });
  assert.deepEqual(pick(at(1400)), { layout: 'wide', roomW: 213, cardW: 127, landW: 149, playerCardW: 127 });
  assert.deepEqual(pick(at(740)), { layout: 'medium', roomW: 179, cardW: 107, landW: 125, playerCardW: 107 });
  assert.deepEqual(pick(at(600)), { layout: 'medium', roomW: 144, cardW: 86, landW: 100, playerCardW: 104 });
  assert.deepEqual(pick(at(360)), { layout: 'narrow', roomW: 85, cardW: 85, landW: 116, playerCardW: 85 });
  assert.equal(at(390).roomW, 93);
  assert.equal(at(1100).roomCardW, 71);
});

test('computeSizes: 013 §3.5.3 の代表的な画面（Wc、Hv）の配置と W / w / wp / 扉の幅（W の下限 160）', () => {
  const at = (/** @type {number} */ w, /** @type {number} */ h) => computeSizes(w, h);
  // 1920 × 1080（1630、810）: W は高さ（169）と幅（168。P_x = 548）の小さい方。V-2 で P_x が 556 になると 166
  assert.deepEqual(pick(at(1630, 810)), { layout: 'xl', roomW: 168, cardW: 100, landW: 117, playerCardW: 128 });
  assert.equal(at(1630, 810).roomCardW, 69.7);
  // 2560 × 1440（2270、1170）: W は上限 213
  assert.deepEqual(pick(at(2270, 1170)), { layout: 'xl', roomW: 213, cardW: 127, landW: 149, playerCardW: 128 });
  // 1440 × 900（1180、700）: 高さで W = 160 に下限止め
  assert.deepEqual(pick(at(1180, 700)), { layout: 'wide', roomW: 160, cardW: 96, landW: 112, playerCardW: 104 });
  // 1366 × 768（1080、520）: wide の W = 160。扉は 66.4
  assert.deepEqual(pick(at(1080, 520)), { layout: 'wide', roomW: 160, cardW: 96, landW: 112, playerCardW: 104 });
  assert.equal(at(1080, 520).roomCardW, 66.4);
  // 1024 × 768（1010、520）: wide の幅（W = 156）が 160 に満たないので medium（旧は wide）
  assert.deepEqual(pick(at(1010, 520)), { layout: 'medium', roomW: 160, cardW: 96, landW: 112, playerCardW: 104 });
  // 768 × 1024（768、700）: medium。幅からは 186、高さで 160
  assert.deepEqual(pick(at(768, 700)), { layout: 'medium', roomW: 160, cardW: 96, landW: 112, playerCardW: 104 });
  // 390 × 844（Wc = 374）・360 × 780（Wc = 344）: narrow は高さで抑えない。W = 89・81、扉 36.9・33.6
  assert.deepEqual(pick(at(374, 844)), { layout: 'narrow', roomW: 89, cardW: 89, landW: 120, playerCardW: 89 });
  assert.equal(at(374, 844).roomCardW, 36.9);
  assert.deepEqual(pick(at(344, 780)), { layout: 'narrow', roomW: 81, cardW: 81, landW: 110, playerCardW: 81 });
  assert.equal(at(344, 780).roomCardW, 33.6);
  assert.deepEqual(pick(at(390, 844)), { layout: 'narrow', roomW: 93, cardW: 93, landW: 126, playerCardW: 93 });
  assert.deepEqual(pick(at(390, 300)), { layout: 'narrow', roomW: 93, cardW: 93, landW: 126, playerCardW: 93 });
});

test('部屋の寸法: 扉が床カードの下半分（上端から 50% より下）を覆わず、1920×1080 の環が見える高さに収まる（013 §3.3）', () => {
  assert.equal(ROOM_W_MIN_BY_HEIGHT, 160);
  assert.equal(RING_H_RATIO, 4.586);
  // 部屋の高さ = 床 0.7175 W + 張り出し o。扉の高さ = 扉の幅 × 390 / 280。重なり = 扉の高さ − o が、床の高さの 50% 以下
  for (const w of [160, 168, 213, 89, 81]) {
    const doorH = w * ROOM_CARD_RATIO * (390 / 280);
    const overlap = doorH - w * ROOM_OVERHANG;
    assert.ok(overlap <= 0.5 * w * (287 / 400) + 0.01, `W = ${w}: 重なり ${overlap.toFixed(1)}`);
  }
  const s = computeSizes(1630, 810);
  assert.ok(RING_H_RATIO * s.roomW + 4 * s.gap <= 810);
});

test('部屋の高さの係数は CSS（--ir-room-h）と layout-math.js で一致する', async () => {
  const { readFile } = await import('node:fs/promises');
  const css = await readFile(new URL('../../src/irevolvethereforeiam.css', import.meta.url), 'utf8');
  assert.match(css, new RegExp(`--ir-room-h: calc\\(var\\(--ir-room-w\\) \\* 287 / 400 \\+ var\\(--ir-room-w\\) \\* ${ROOM_OVERHANG}\\);`));
});

test('resolveSizes: 大きい配置へ変えるのは幅が 24px 狭くても同じ結果になるときだけ（ヒステリシス）', () => {
  // wide から: xl の境目は 1580。1580〜1603 は 24px 狭いと wide になるので wide のまま
  assert.equal(resolveSizes(1590, 810, 'wide').layout, 'wide');
  assert.equal(resolveSizes(1604, 810, 'wide').layout, 'xl');
  // 初回・xl のままなら素直に判定
  assert.equal(resolveSizes(1590, 810, null).layout, 'xl');
  assert.equal(resolveSizes(1590, 810, 'xl').layout, 'xl');
  // 小さい配置へはすぐ変える（xl から、境目の 1 px 下で wide）
  assert.equal(resolveSizes(1579, 810, 'xl').layout, 'wide');
  // medium から wide（1032）、narrow から medium（600）も同様
  assert.equal(resolveSizes(1040, 520, 'medium').layout, 'medium');
  assert.equal(resolveSizes(1060, 520, 'medium').layout, 'wide');
  assert.equal(resolveSizes(610, 800, 'narrow').layout, 'narrow');
  assert.equal(resolveSizes(624, 800, 'narrow').layout, 'medium');
});

/** @param {ReturnType<typeof computeSizes>} s */
function pick(s) {
  return { layout: s.layout, roomW: s.roomW, cardW: s.cardW, landW: s.landW, playerCardW: s.playerCardW };
}

test('computeSizes: 幅が 0・NaN でも下限で計算する', () => {
  assert.equal(computeSizes(0).rootW, 300);
  assert.equal(computeSizes(NaN).layout, 'narrow');
});

test('RING_CELLS: 12 部屋が 4 x 4 の外周を時計回りに 1 周する', () => {
  assert.equal(RING_CELLS.length, 12);
  assert.equal(new Set(RING_CELLS.map(([c, r]) => `${c},${r}`)).size, 12);
  assert.ok(RING_CELLS.every(([c, r]) => c === 1 || c === 4 || r === 1 || r === 4));
  assert.deepEqual(RING_CELLS[0], [1, 1]);
  assert.deepEqual(RING_CELLS[3], [4, 1]);
  assert.deepEqual(RING_CELLS[6], [4, 4]);
  assert.deepEqual(RING_CELLS[9], [1, 4]);
});

test('gridCellStyle: パーセントで指定する', () => {
  assert.deepEqual(gridCellStyle({ col: 0, row: 0 }, { cols: 12, rows: 9 }), { size: '1200% 900%', position: '0% 0%' });
  assert.deepEqual(gridCellStyle({ col: 11, row: 8 }, { cols: 12, rows: 9 }), { size: '1200% 900%', position: '100% 100%' });
  assert.equal(gridCellStyle({ col: 3, row: 0 }, { cols: 12, rows: 9 }).position, '27.273% 0%');
  // 1 列のシートでも 0 除算にならない
  assert.deepEqual(gridCellStyle({ col: 0, row: 0 }, { cols: 1, rows: 1 }), { size: '100% 100%', position: '0% 0%' });
});

test('rectStyle: シート内の矩形をパーセントで指定する', () => {
  const sheet = { w: 1024, h: 162 };
  assert.deepEqual(rectStyle({ x: 0, y: 0, w: 96, h: 96 }, sheet), { size: '1066.667% 168.75%', position: '0% 0%' });
  assert.equal(rectStyle({ x: 928, y: 66, w: 96, h: 96 }, sheet).position, '100% 100%');
});

test('isPortraitKey: 想い出（表・裏）だけ縦長', () => {
  for (const key of ['M001', 'M099', 'Rev1B', 'Rev2H']) {
    assert.equal(isPortraitKey(key), true, key);
  }
  for (const key of ['F01', 'Frev1', 'R1A', 'Rrev1', 'I01', 'Irev', 'E01', 'Erev', 'O001', 'Orev']) {
    assert.equal(isPortraitKey(key), false, key);
  }
});

test('orderPlayers: 自分を先頭に席順の時計回り。観戦者は席順のまま', () => {
  const players = { 10: {}, 20: {}, 30: {} };
  assert.deepEqual(orderPlayers(['10', '20', '30'], players, 20), [20, 30, 10]);
  assert.deepEqual(orderPlayers([10, 20, 30], players, null), [10, 20, 30]);
  assert.deepEqual(orderPlayers(undefined, players, 30), [30, 10, 20]);
  assert.deepEqual(orderPlayers([], {}, 5), []);
  assert.deepEqual(orderPlayers([10, 99], players, 99), [10, 20, 30]);
});
