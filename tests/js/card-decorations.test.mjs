// 016 C-6: 別の置き場へ移ったカードに、移る前の飾り（使用済み・下の枚数・エネルギー・目標の注記・選択の印）が残らない。
// bga-cards はカードの要素を作り直さずに移すので、偽の Stock も要素を使い回す。実行: npm run test:js
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FakeBgaAnimations, FakeBgaCards, FakeElement, FakeStock, installFakeDom } from './fake-dom.mjs';
import { buildBoard } from '../../src/modules/js/board/Board.js';
import { CommonArea } from '../../src/modules/js/board/CommonArea.js';
import { PlayerAreas } from '../../src/modules/js/board/PlayerAreas.js';
import { createCardManagers } from '../../src/modules/js/cards/managers.js';
import { SelectionController } from '../../src/modules/js/cards/selection.js';
import { CommonNotifications } from '../../src/modules/js/notifications.js';
import { PlayerNotifications } from '../../src/modules/js/player-notifications.js';

installFakeDom();

const P1 = 1001;
const P2 = 1002;

/** 飾りが何も付いていない */
function assertClean(element, label) {
  assert.ok(element !== undefined, `${label}: 要素がない`);
  for (const name of ['ir-tapped', 'ir-can', 'ir-picked', 'ir-off', 'ir-subject']) {
    assert.equal(element.hasClass(name), false, `${label}: ${name} が残る`);
  }
  for (const name of ['ir-used-band', 'ir-under-badge', 'ir-energy-badge', 'ir-goal-badge', 'ir-goal-points']) {
    assert.equal(element.querySelector(`.${name}`), null, `${label}: .${name} が残る`);
  }
}

async function setup() {
  FakeStock.owners.clear();
  FakeStock.log.length = 0;
  const players = { [P1]: { name: 'Alice', color: 'b3202a' }, [P2]: { name: 'Bob', color: '2a4fa0' } };
  const host = new FakeElement('div');
  const board = buildBoard(/** @type {any} */ (host), { me: P1, players, playerOrder: [P1, P2] });
  const cards = createCardManagers({ BgaCards: FakeBgaCards, BgaAnimations: FakeBgaAnimations, imgUrl: (f) => f, animationsActive: () => false });
  const areas = new PlayerAreas({ refs: board, cards, BgaCards: FakeBgaCards, imgUrl: (f) => f, animationsActive: () => false, me: P1, players });
  const common = new CommonArea({ refs: board, cards, BgaCards: FakeBgaCards, imgUrl: (f) => f, animationsActive: () => false, players, playerAreas: areas });
  const pn = new PlayerNotifications(areas);
  const cn = new CommonNotifications(common, pn);
  const data = {
    catalog: { memory: [{ type: 1, level: 1, energy: 3 }, { type: 2, level: 1, energy: 1 }, { type: 7, level: 1, energy: 2 }] },
    rooms: [{ pos: 2, floor: 2, level: 1, card: { id: 101, back: '1B', faceUp: false }, under: [] }],
    open: [{ slot: 0, id: 200, type: 1 }],
    objectives: [{ id: 1, owner: null }],
    playerData: {
      [P1]: { persona: 1, composed: [{ id: 50, type: 7, tapped: true, underCount: 1 }], initialEgo: 'I08' },
      [P2]: { persona: 4, composed: [] },
    },
    myHand: [{ id: 30, type: 2, energy: 0 }, { id: 31, type: 1, energy: 1 }],
  };
  common.setup(data);
  areas.setup(data);
  await areas.ready;
  await common.ready;
  const stocks = () => areas.stocks.get(P1);
  return { board, areas, common, pn, cn, stocks };
}

const elementIn = (stock, id) => stock.getCardElement({ id });

test('自己構成済み（使用済み・下の枚数）→ 手札', async () => {
  const { cn, stocks } = await setup();
  assert.equal(elementIn(stocks().composed, 50).hasClass('ir-tapped'), true);
  await cn.notif_cardsExchanged({ player_id: P1, kind: 'TABLEAU_HAND', pairs: [{ out: { id: 31, type: 1 }, in: { id: 50, type: 7 } }] });
  assertClean(elementIn(stocks().hand, 50), '手札へ移った 50');
  // 手札から自己構成済みへ移った 31 は、横向きを引き継ぐ。エネルギーの札は残らない
  const moved = elementIn(stocks().composed, 31);
  assert.equal(moved.hasClass('ir-tapped'), true);
  assert.equal(moved.querySelector('.ir-energy-badge'), null);
});

test('手札（エネルギーの札）→ 自己構成済み・捨札', async () => {
  const { areas, common, pn, cn, stocks } = await setup();
  areas.setEnergies([{ card_id: 30, energy: 0 }, { card_id: 31, energy: 0 }]);
  const a = elementIn(stocks().hand, 30);
  assert.equal(a.querySelector('.ir-energy-badge')?.textContent, 'E0');
  await pn.notif_cardComposed({ player_id: P1, card: { id: 30, type: 2 }, hand_count: 1 });
  assertClean(elementIn(stocks().composed, 30), '自己構成した 30');
  const b = elementIn(stocks().hand, 31);
  await cn.notif_cardsDiscarded({ player_id: P1, cards: [{ id: 31, type: 1 }], pile_counts: { 1: 1, 2: 0 }, hand_count: 0 });
  assert.equal(elementIn(common.discards[1], 31), b, '捨札へは要素ごと移る');
  assertClean(b, '捨てた 31');
});

test('自己構成済み（使用済み）→ 捨札（I03）', async () => {
  const { common, cn, stocks } = await setup();
  const node = elementIn(stocks().composed, 50);
  await cn.notif_cardsDiscarded({ player_id: P1, cards: [{ id: 50, type: 7 }], from_tableau: true, pile_counts: { 1: 1, 2: 0 } });
  assert.equal(elementIn(common.discards[1], 50), node);
  assertClean(node, '捨札の 50');
});

test('手札 → 場札・部屋、場札 → 手札（選択中の印）', async () => {
  const { areas, common, cn, stocks } = await setup();
  areas.setEnergies([{ card_id: 31, energy: 0 }]);
  const open = elementIn(common.openStocks[0], 200);
  open.classList.add('ir-picked');
  const mine = elementIn(stocks().hand, 31);
  mine.classList.add('ir-picked');
  await cn.notif_cardsExchanged({ player_id: P1, kind: 'HAND_OPEN', pairs: [{ out: { id: 31, type: 1 }, in: { id: 200, type: 1 }, slot: 0 }] });
  assertClean(elementIn(stocks().hand, 200), '手札へ来た 200');
  assertClean(elementIn(common.openStocks[0], 31), '場札へ出た 31');

  areas.setEnergies([{ card_id: 30, energy: 0 }]);
  elementIn(stocks().hand, 30).classList.add('ir-picked');
  await cn.notif_roomCardSwappedWithHand({ player_id: P1, pos: 2, room_card_id: 101, hand_card_id: 30, back: '1F', _private: { room_card: { id: 101, type: 2 } } });
  assertClean(elementIn(common.roomStocks.get(2), 30), '部屋へ出た 30');
});

test('共通の場の目標（現在値の注記）→ 獲得者の領域', async () => {
  const { common, cn, stocks } = await setup();
  common.setObjectiveStatus(new Map([['O001', { x: 1, points: 2, claimable: true }]]));
  assert.ok(elementIn(common.goalStock, 'O001').querySelector('.ir-goal-badge') !== null);
  await cn.notif_objectiveClaimed({ player_id: P1, obj_id: 1, points: 2 });
  const owned = elementIn(stocks().owned, 'O001');
  assert.equal(owned.querySelector('.ir-goal-badge'), null, '注記は残らない');
  assert.equal(owned.querySelector('.ir-goal-points')?.textContent, '+2');
});

test('床の下の札（016 C-5）: 再読み込み・置く・取る・床の入れ替え', async () => {
  const { board, common, cn } = await setup();
  const chip = (pos) => board.rooms.get(pos).querySelector('.ir-under-floor');
  assert.equal(chip(2), null, '0 枚なら出さない');
  // 再読み込み: 持ち主は論理学者（I04）のプレイヤー
  const data = {
    rooms: [{ pos: 3, floor: 3, level: 1, card: null, under: [{ id: 90, type: 7 }] }],
    playerData: { [P1]: {}, [P2]: { initialEgo: 'I04' } },
  };
  common.setupUnderFloor(/** @type {any} */ ([{ pos: 3, under: [{ id: 90, type: 7 }] }]), data.playerData);
  assert.equal(chip(3).querySelector('.ir-under-floor-n').textContent, '1');
  assert.equal(chip(3).dataset.color, 'blue');
  assert.equal(chip(3).getAttribute('data-ir-tip-text'), 'Under this floor card, for Bob: M007');
  // 置く（1 枚ずつ届く）
  await cn.notif_cardsPlacedUnderFloor({ player_id: P2, pos: 2, cards: [{ id: 91, type: 2 }], hand_count: 3 });
  await cn.notif_cardsPlacedUnderFloor({ player_id: P2, pos: 2, cards: [{ id: 92, type: 1 }], hand_count: 2 });
  assert.equal(chip(2).querySelector('.ir-under-floor-n').textContent, '2');
  assert.equal(board.rooms.get(2).querySelectorAll('.ir-under-floor').length, 1, '札は 1 つ');
  // 床の入れ替え: 位置に残る（Q-64）
  await cn.notif_roomsSwapped({ kind: 'FLOOR', rooms: [{ pos: 2, floor: 3 }, { pos: 3, floor: 2 }] });
  assert.equal(chip(2).querySelector('.ir-under-floor-n').textContent, '2');
  // 取る
  await cn.notif_cardsGained({ player_id: P2, source: 'UNDER_FLOOR', pos: 2, cards: [{ id: 91, type: 2 }, { id: 92, type: 1 }], hand_count: 4 });
  assert.equal(chip(2), null);
});

/** 手札の 2 枚を選べるようにして、手札と捨札の偽の Stock を返す（016 C-6: 印を付けた側が、移った先のカードからも外す） */
async function selectionSetup() {
  FakeStock.owners.clear();
  const hand = new FakeStock(null, new FakeElement('div'));
  const discard = new FakeStock(null, new FakeElement('div'));
  await hand.addCard({ id: 30, key: 'M001' });
  await hand.addCard({ id: 31, key: 'M002' });
  const selection = new SelectionController();
  selection.start(hand, { ids: [30, 31], selected: [30] });
  const picked = elementIn(hand, 30);
  const can = elementIn(hand, 31);
  assert.equal(picked.hasClass('ir-picked'), true);
  assert.equal(can.hasClass('ir-can'), true);
  return { hand, discard, selection, picked, can };
}

test('選択の印: 移ったカードは clear() で印が消える', async () => {
  const { discard, selection, picked, can } = await selectionSetup();
  await discard.addCard({ id: 30, key: 'M001' });
  await discard.addCard({ id: 31, key: 'M002' });
  selection.clear();
  assertClean(picked, '捨てた 30');
  assertClean(can, '捨てた 31');
});

test('選択の印: 移ったカードは refresh() で印が消える。残ったカードの印と ir-subject はそのまま', async () => {
  const { hand, discard, selection, picked, can } = await selectionSetup();
  picked.classList.add('ir-subject');
  await discard.addCard({ id: 30, key: 'M001' });
  selection.refresh();
  assert.equal(picked.hasClass('ir-picked'), false);
  assert.equal(picked.hasClass('ir-can'), false);
  assert.equal(picked.hasClass('ir-subject'), true, 'ir-subject には触らない');
  assert.equal(can.hasClass('ir-can'), true);
  assert.equal(elementIn(hand, 31), can);
});

test('選択の印: 同じ Stock の設定を置き換えても、移ったカードの印を取りこぼさない', async () => {
  const { hand, discard, selection, can } = await selectionSetup();
  await discard.addCard({ id: 31, key: 'M002' });
  selection.start(hand, { ids: [30] });
  assertClean(can, '置き換え後の 31');
  selection.start(hand, { ids: [30] });
  await discard.addCard({ id: 30, key: 'M001' });
  selection.start(hand, { ids: [] });
  selection.clear();
  assertClean(elementIn(discard, 30), '置き換え後に移った 30');
});

test('選択の印: 移った先の Stock を別の設定が選べるようにしているなら、その印は残る', async () => {
  for (const order of ['移った先を後に設定', '移った先を先に設定']) {
    const { hand, discard, selection, can } = await selectionSetup();
    if (order === '移った先を先に設定') {
      selection.start(discard, { ids: null });
      await discard.addCard({ id: 31, key: 'M002' });
      selection.refresh();
    } else {
      await discard.addCard({ id: 31, key: 'M002' });
      selection.start(discard, { ids: null });
    }
    assert.equal(can.hasClass('ir-can'), true, order);
    selection.refresh();
    selection.start(hand, { ids: [30] });
    assert.equal(can.hasClass('ir-can'), true, `${order}: 手札の描き直しの後`);
    selection.clear();
    assertClean(can, order);
  }
});

// 支払いで選んだカードが Stock から外れると、bga-cards が onSelectionChange を呼んで塗り直す（画面は作り直されない）
test('選択の印: onSelectionChange の塗り直しが移る前に走っても、次の clear() で印が消える', async () => {
  const { hand, discard, selection, picked, can } = await selectionSetup();
  hand.unselectCard({ id: 30 });
  await discard.addCard({ id: 30, key: 'M001' });
  await discard.addCard({ id: 31, key: 'M002' });
  selection.clear();
  assertClean(picked, '捨てた 30');
  assertClean(can, '捨てた 31');
});

test('選択の印: 移った後の onSelectionChange の塗り直しで、移ったカードの印が消える', async () => {
  const { hand, discard, selection, picked, can } = await selectionSetup();
  await discard.addCard({ id: 30, key: 'M001' });
  hand.onSelectionChange?.(hand.getSelection(), { id: 30 });
  assertClean(picked, '捨てた 30');
  assert.equal(can.hasClass('ir-can'), true, '手札に残る 31');
  selection.clear();
  assertClean(can, '31');
});
