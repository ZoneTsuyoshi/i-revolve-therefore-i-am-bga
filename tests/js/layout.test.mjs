// U-2: レイアウトの計算・スプライトの背景指定・プレイヤーの並び（生成物 sprites.js には依存しない）。実行: npm run test:js
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AREA_CHROME, computeSizes, handCardWidth, layoutOf, resolveSizes, RING_CELLS, RING_H_RATIO, ROOM_CARD_ASPECT, ROOM_CARD_RATIO, ROOM_CARD_VISIBLE, ROOM_OVERHANG, ROOM_SLOT, ROOM_W_MIN_BY_HEIGHT, XL_PLAYER_COL } from '../../src/modules/js/ui/layout-math.js';
import { gridCellStyle, isPortraitKey, rectStyle } from '../../src/modules/js/cards/sprite-css.js';
import { orderPlayers } from '../../src/modules/js/board/player-order.js';

test('layoutOf: wide の下限（Wc ≥ 958。W = 160 で右の列 P ≥ 286。018 §C-3）・xl の下限（Wc ≥ 1564。右の列 P_x = 556 と共通の列 2c + g を除いて W ≥ 160）・medium の下限（600）。高さでは決まらない（013 §3.5.3、V-2）', () => {
  assert.equal(layoutOf(957, Infinity), 'medium');
  assert.equal(layoutOf(958, Infinity), 'wide');
  assert.equal(layoutOf(600), 'medium');
  assert.equal(layoutOf(599), 'narrow');
  // xl: floor((Wc − P_x − 5g − 2g' − (2c + g)) / 4) ≥ 160（c = 160、P_x = 3 × 176 + 2g + 12 = 556）
  assert.equal(XL_PLAYER_COL, 556);
  assert.equal(layoutOf(1564, 810), 'xl');
  assert.equal(layoutOf(1563, 810), 'wide');
  // 高さを変えても配置は変わらない
  assert.equal(layoutOf(1564, 520), 'xl');
  assert.equal(layoutOf(1563, 1200), 'wide');
});

test('computeSizes: 高さを渡さないときは高さで抑えない（想い出カードの幅は実物どおり 0.716 W）', () => {
  const at = (/** @type {number} */ w) => computeSizes(w);
  // wide の環は、右の列が 460 に届くまで W = 160（018 §C-3）
  assert.deepEqual(pick(at(1100)), { layout: 'wide', roomW: 160, cardW: 96, landW: 160, playerCardW: 128 });
  assert.deepEqual(pick(at(1400)), { layout: 'wide', roomW: 213, cardW: 127, landW: 160, playerCardW: 120 });
  assert.deepEqual(pick(at(740)), { layout: 'medium', roomW: 179, cardW: 107, landW: 150, playerCardW: 107 });
  assert.deepEqual(pick(at(600)), { layout: 'medium', roomW: 144, cardW: 86, landW: 150, playerCardW: 104 });
  assert.deepEqual(pick(at(360)), { layout: 'narrow', roomW: 85, cardW: 85, landW: 160, playerCardW: 85 });
  assert.equal(at(390).roomW, 93);
  assert.equal(at(1400).roomCardW, 152.5);
});

test('computeSizes: wide の列幅 W・P は、右の列が 460 を超えてから環を高さに収まる範囲で大きくする（018 §C-3）', () => {
  const cols = (/** @type {number} */ w, /** @type {number} */ h) => {
    const s = computeSizes(w, h);
    return [s.layout, s.roomW, s.mineW];
  };
  assert.deepEqual(cols(958, 700), ['wide', 160, 286]);
  assert.deepEqual(cols(974, 530), ['wide', 160, 302]);
  assert.deepEqual(cols(1060, 498), ['wide', 160, 388]);
  assert.deepEqual(cols(1134, 630), ['wide', 160, 462]);
  assert.deepEqual(cols(1500, 1100), ['wide', 213, 616]);
  // 高さが低いと環は大きくならず、右の列が広がる
  assert.deepEqual(cols(1500, 500), ['wide', 160, 828]);
  assert.equal(computeSizes(1500, 900).roomW, Math.min(213, Math.floor((900 - 32) / RING_H_RATIO)));
});

test('computeSizes: 018 の代表的な画面（Wc、Hv）。手札 wh と列数・自我 cm・他の cp・自己構成済み wp', () => {
  const row = (/** @type {number} */ w, /** @type {number} */ h, handCount = 6, spectator = false) => {
    const s = computeSizes(w, h, undefined, { handCount, spectator });
    return [s.layout, s.mineW, s.handCardW, s.myLandW, s.otherLandW, s.playerCardW];
  };
  // 1920 × 1080: xl。6 枚まで 176 の 3 列、7〜8 枚は 130 の 4 列
  assert.deepEqual(row(1630, 810, 0), ['xl', 556, 176, 176, 160, 128]);
  assert.deepEqual(row(1630, 810, 6), ['xl', 556, 176, 176, 160, 128]);
  assert.deepEqual(row(1630, 810, 7), ['xl', 556, 130, 176, 160, 128]);
  assert.deepEqual(row(1630, 810, 8), ['xl', 556, 130, 176, 160, 128]);
  // 1440 × 900: wide。6 枚まで 144 の 3 列、7〜8 枚は 106 の 4 列
  assert.deepEqual(row(1134, 630, 6), ['wide', 462, 144, 148, 148, 106]);
  assert.deepEqual(row(1134, 630, 8), ['wide', 462, 106, 148, 148, 106]);
  // 1366 × 768: 120 の 3 列（7 枚目からはスクロール）。自我は 1 段 2 枚の 176
  assert.deepEqual(row(1060, 498, 6), ['wide', 388, 120, 176, 160, 120]);
  assert.deepEqual(row(1060, 498, 8), ['wide', 388, 120, 176, 160, 120]);
  // 1280 × 800: 91 の 3 列
  assert.deepEqual(row(974, 530, 6), ['wide', 302, 91, 147, 160, 91]);
  // 観戦者の wide は、他プレイヤーの領域の幅が P
  assert.deepEqual(row(974, 530, 0, true), ['wide', 302, 91, 147, 147, 91]);
  // 2560 × 1440
  assert.deepEqual(row(2270, 1170, 8), ['xl', 556, 176, 176, 176, 128]);
  // medium・narrow の手札は枚数に依らない
  assert.deepEqual(row(768, 700, 9), ['medium', 768, 176, 176, 145, 104]);
  assert.deepEqual(row(374, 844, 9), ['narrow', 374, 116, 184, 184, 89]);
});

test('handCardWidth: 収まらないときは幅 90 以上の最大の列数（3 列以上）。収まれば列数が増えても全部見える', () => {
  // 9 枚: 収まる列数が無ければスクロール
  assert.equal(handCardWidth(388, 498, 8, 9), 120);
  // 9 枚: 1920×1080 は 4 列の 3 段で収まる。13 枚は 4 列だと 4 段になるので 5 列の 102
  assert.equal(handCardWidth(556, 810, 8, 9), 130);
  assert.equal(handCardWidth(556, 810, 8, 13), 102);
  // 3 列でも 90 に届かない幅
  assert.equal(handCardWidth(286, 300, 8, 6), 86);
  // 高さに制限が無ければ上限の 176
  assert.equal(handCardWidth(556, Infinity, 8, 12), 176);
});

test('handCardWidth: P = 345（BGA の 1280×800）はトークンの行が 1 段。342 未満は 2 段の分を引く（018 §C-4）', () => {
  assert.equal(handCardWidth(345, 827, 8, 6), 162);
  assert.equal(handCardWidth(342, 827, 8, 6), 161);
  assert.equal(handCardWidth(341, 827, 8, 6), 104);
});

test('computeSizes: V-2 の代表的な画面（Wc、Hv）。W・精神 cs・目標 c・部屋の想い出カード', () => {
  const row = (/** @type {number} */ w, /** @type {number} */ h) => {
    const s = computeSizes(w, h);
    return [s.layout, s.roomW, s.spiritW, s.landW];
  };
  assert.deepEqual(row(1630, 810), ['xl', 169, 144, 160]);
  assert.equal(computeSizes(1630, 810).roomCardW, 121.0);
  assert.deepEqual(row(2270, 1170), ['xl', 213, 158, 176]);
  assert.deepEqual(row(1134, 630), ['wide', 160, 144, 160]);
  assert.equal(computeSizes(1060, 498).roomCardW, 114.6);
  assert.deepEqual(row(768, 700), ['medium', 160, 150, 150]);
  assert.deepEqual(row(374, 844), ['narrow', 89, 187, 160]);
  assert.equal(computeSizes(374, 844).roomCardW, 63.7);
  assert.deepEqual(row(344, 780), ['narrow', 81, 172, 160]);
  assert.equal(computeSizes(344, 780).roomCardW, 58.0);
});

test('computeSizes: 手札・目標が収まる（最低の列数 × wh + 隙間 + 余白 ≤ 自分の領域の幅、精神トラックと目標の格子が Wc に収まる）', () => {
  for (const [w, h] of [[1630, 810], [2270, 1170], [1180, 700], [1060, 498], [958, 520], [768, 700], [600, 800], [374, 844], [344, 780]]) {
    const s = computeSizes(w, h, undefined, { handCount: 8 });
    const cols = s.layout === 'medium' ? 4 : s.layout === 'narrow' ? 3 : 2;
    assert.ok(cols * s.handCardW + (cols - 1) * s.gap + AREA_CHROME <= s.mineW, `${w}: 手札 ${cols} 列`);
    assert.ok(2 * s.spiritW <= s.rootW, `${w}: 精神トラック`);
    assert.ok(2 * s.landW + s.gap <= s.rootW, `${w}: 目標の格子`);
    // 目標の格子のカードは、アイコンが 18px に届く幅 137px 以上（新しい面。014 §6）。xl・wide では 150px 以上
    assert.ok(s.landW >= 137, `${w}: c = ${s.landW}`);
    if (s.layout === 'xl' || s.layout === 'wide') {
      assert.ok(s.spiritW >= 140, `${w}: cs = ${s.spiritW}`);
      assert.ok(s.myLandW >= 137, `${w}: cm = ${s.myLandW}`);
    }
  }
});

test('部屋の寸法: 想い出カードは実物の大きさで床の台座に合わせ、見える部分は床の下半分を覆わず、1920×1080 の環が見える高さに収まる（013 §3.3・015 §1）', () => {
  assert.equal(ROOM_W_MIN_BY_HEIGHT, 160);
  assert.equal(RING_H_RATIO, 4.586);
  // 実物: 想い出カードは床と同じ大きさ（722×1006 と 1007×723 の長辺・短辺）。台座の幅は印刷から測った値（0.716 W）で、ほぼ実物のカード幅 722/1007
  assert.ok(Math.abs(ROOM_CARD_RATIO - 722 / 1007) < 0.005, `ROOM_CARD_RATIO = ${ROOM_CARD_RATIO}`);
  assert.equal(ROOM_CARD_RATIO, ROOM_SLOT.width);
  // 台座は左右対称（中央）。見える高さ = はみ出し + 台座の下端
  assert.ok(Math.abs(ROOM_SLOT.left + ROOM_SLOT.width / 2 - 0.5) < 0.005);
  assert.equal(ROOM_CARD_VISIBLE, ROOM_OVERHANG + ROOM_SLOT.bottom);
  // カードの高さ（幅 × 1006 / 722）は見える高さより高い（上を切る）。見える部分が床に重なる量 = 台座の下端が、床の高さ（0.7175 W）の 50% 以下
  for (const w of [160, 168, 213, 89, 81]) {
    assert.ok(w * ROOM_CARD_RATIO * ROOM_CARD_ASPECT > w * ROOM_CARD_VISIBLE);
    assert.ok(w * ROOM_SLOT.bottom <= 0.5 * w * (287 / 400) + 0.01, `W = ${w}`);
  }
  const s = computeSizes(1630, 810);
  assert.ok(RING_H_RATIO * s.roomW + 4 * s.gap <= 810);
  assert.equal(s.roomCardVis, Math.round(s.roomW * ROOM_CARD_VISIBLE * 10) / 10);
  assert.equal(s.roomCardLeft, Math.round(s.roomW * ROOM_SLOT.left * 10) / 10);
});

test('部屋の高さの係数は CSS（--ir-room-h）と layout-math.js で一致する', async () => {
  const { readFile } = await import('node:fs/promises');
  const css = await readFile(new URL('../../src/irevolvethereforeiam.css', import.meta.url), 'utf8');
  assert.match(css, new RegExp(`--ir-room-h: calc\\(var\\(--ir-room-w\\) \\* 287 / 400 \\+ var\\(--ir-room-w\\) \\* ${ROOM_OVERHANG}\\);`));
});

test('resolveSizes: 大きい配置へ変えるのは幅が 24px 狭くても同じ結果になるときだけ（ヒステリシス）', () => {
  // wide から: xl の境目は 1564。1564〜1587 は 24px 狭いと wide になるので wide のまま
  assert.equal(resolveSizes(1575, 810, 'wide').layout, 'wide');
  assert.equal(resolveSizes(1590, 810, 'wide').layout, 'xl');
  // 初回・xl のままなら素直に判定
  assert.equal(resolveSizes(1575, 810, null).layout, 'xl');
  assert.equal(resolveSizes(1575, 810, 'xl').layout, 'xl');
  // 小さい配置へはすぐ変える（xl から、境目の 1 px 下で wide）
  assert.equal(resolveSizes(1563, 810, 'xl').layout, 'wide');
  // medium から wide（958）、narrow から medium（600）も同様
  assert.equal(resolveSizes(960, 520, 'medium').layout, 'medium');
  assert.equal(resolveSizes(982, 520, 'medium').layout, 'wide');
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
