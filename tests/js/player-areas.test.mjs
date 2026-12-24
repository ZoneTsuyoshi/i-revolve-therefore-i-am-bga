// U-5: 偽の DOM・偽の bga-cards で、PublicView の形の gamedatas を PlayerAreas に通し、通知で表示が動くことと、選択の掃除を確認する
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FakeBgaAnimations, FakeBgaCards, FakeElement, FakeStock, installFakeDom } from './fake-dom.mjs';

installFakeDom();
const { buildBoard, placeFloating } = await import('../../src/modules/js/board/Board.js');
const { CommonArea } = await import('../../src/modules/js/board/CommonArea.js');
const { PlayerAreas } = await import('../../src/modules/js/board/PlayerAreas.js');
const { createCardManagers } = await import('../../src/modules/js/cards/managers.js');
const { CommonNotifications } = await import('../../src/modules/js/notifications.js');
const { PlayerNotifications } = await import('../../src/modules/js/player-notifications.js');

const P1 = 2310001;
const P2 = 2310002;
const players = { [P1]: { id: String(P1), name: 'Alice', color: 'b3202a' }, [P2]: { id: String(P2), name: 'Bob', color: '2a4fa0' } };

function gamedatas() {
  return {
    catalog: { memory: [{ type: 1, level: 1, energy: 3 }, { type: 2, level: 1, energy: 1 }, { type: 60, level: 2, energy: 0 }, { type: 7, level: 1, energy: 2 }] },
    playerorder: [P1, P2],
    turnPlayer: String(P1),
    rooms: [], open: [], decks: {}, discards: {}, spirit: [], enhDeckCount: 2,
    objectives: [{ id: 1, slot: 0, owner: null }, { id: 4, slot: 1, owner: String(P2), points: '2' }],
    playerData: {
      [P1]: {
        persona: 1, tokens: { light: 2, wildUp: 3, wildUsed: 1, compose: 1, analysis: 0 }, handCount: 3,
        composed: [{ id: 50, type: 7, tapped: true, underCount: 1 }, { id: 51, type: 2, tapped: false, underCount: 0 }],
        initialEgo: 'I02', enhancedEgo: 'E01', objectives: [],
      },
      [P2]: { persona: 4, tokens: { light: 0, wildUp: 2, wildUsed: 0, compose: 0, analysis: 1 }, handCount: '5', composed: [{ id: 60, type: 1, tapped: false, underCount: 0 }], initialEgo: 'I05', enhancedEgo: null },
    },
    myHand: [{ id: 30, type: 60, energy: 0 }, { id: 31, type: 1, energy: 3 }, { id: 32, type: 2, energy: 1 }],
    myUnder: [{ host: 50, cards: [{ id: 70, type: 1 }] }],
    myObjectiveStatus: [],
  };
}

function build(me = P1) {
  const host = new FakeElement('div');
  const board = buildBoard(/** @type {any} */ (host), { players, playerOrder: [P1, P2], me });
  const cards = createCardManagers({ BgaCards: FakeBgaCards, BgaAnimations: FakeBgaAnimations, imgUrl: (f) => `img/${f}`, animationsActive: () => true });
  const deps = { refs: board, cards, BgaCards: FakeBgaCards, imgUrl: (/** @type {string} */ f) => `img/${f}`, animationsActive: () => true };
  const areas = new PlayerAreas({ ...deps, me });
  const common = new CommonArea({ ...deps, playerAreas: areas, players });
  const pn = new PlayerNotifications(areas);
  const cn = new CommonNotifications(common, pn);
  return { board, areas, common, pn, cn };
}

const keysIn = (/** @type {FakeElement | null | undefined} */ el) => (el?.querySelectorAll('.ir-card') ?? []).map((c) => c.dataset.key);
const stockOf = (/** @type {any} */ areas, /** @type {number} */ id) => areas.stocks.get(id);

test('setup: 手札・自己構成済み・横向き・下のカード・自我・目標・トークン・他人の手札', async () => {
  const { board, areas, common } = build();
  common.setup(gamedatas());
  areas.setup(gamedatas());
  await areas.ready;
  const mine = /** @type {any} */ (board.playerAreas.get(P1));
  const theirs = /** @type {any} */ (board.playerAreas.get(P2));

  // 手札はレベル→エネルギー→番号の順（M002 e1, M001 e3, M060 L2）に stock へ入る
  assert.deepEqual(stockOf(areas, P1).hand.getCards().map((/** @type {any} */ c) => c.key), ['M002', 'M001', 'M060']);
  assert.equal(mine.handInfo.textContent, '', '上限以内ならタブに警告を出さない');
  assert.equal(mine.handInfo.hidden, true);
  assert.equal(mine.handInfo.hasClass('ir-over-limit'), false);

  // 自己構成済み: 横向きと Used 帯、I08 の下の枚数バッジ。下のカードの中身（本人）
  assert.deepEqual(keysIn(mine.composed), ['M007', 'M002']);
  const tapped = stockOf(areas, P1).composed.getCardElement({ id: 50 });
  assert.equal(tapped.hasClass('ir-tapped'), true);
  assert.equal(tapped.querySelector('.ir-used-band')?.textContent, 'Used');
  assert.equal(tapped.querySelector('.ir-under-badge')?.textContent, 'Under: 1');
  assert.equal(stockOf(areas, P1).composed.getCardElement({ id: 51 }).hasClass('ir-tapped'), false);
  assert.deepEqual(keysIn(mine.under), ['M001']);

  // 自我・目標（獲得済みは持ち主の領域）。手番は data-turn だけ（太い枠・札は廃止。011 §4.1）
  assert.deepEqual(keysIn(mine.ego), ['I02']);
  assert.deepEqual(keysIn(mine.enhEgo), ['E01']);
  assert.deepEqual(keysIn(theirs.ownedGoals), ['O004']);
  assert.equal(stockOf(areas, P2).owned.getCardElement({ id: 'O004' }).querySelector('.ir-goal-points')?.textContent, '+2', '読み込み直しても得点の札が出る（016 B-17）');
  assert.equal(mine.area.dataset.turn, '1');
  assert.equal(theirs.area.dataset.turn, undefined);
  assert.equal(mine.area.querySelector('.ir-turn-mark'), null, '「Your turn」の札は廃止');

  // トークン: 5 つを常に出し（万能移動鍵は表と使用済みの 2 つの画像）、0 は薄く（011 §1.3）
  assert.equal(mine.tokens.querySelectorAll('.ir-token').length, 5);
  assert.equal(mine.tokens.querySelector('.ir-token[data-kind="wildUp"]')?.querySelector('.ir-token-count')?.textContent, '3');
  assert.equal(mine.tokens.querySelector('.ir-token[data-kind="wildUsed"]')?.querySelector('.ir-token-count')?.textContent, '1');
  assert.equal(mine.tokens.querySelector('.ir-token[data-kind="wildUp"]')?.getAttribute('aria-label'), 'Omni-Move Key: 3');
  assert.equal(mine.tokens.querySelector('.ir-token[data-kind="wildUsed"]')?.getAttribute('aria-label'), 'Omni-Move Key (used): 1');
  assert.equal(mine.tokens.querySelector('.ir-token[data-kind="wildUsed"]')?.getAttribute('title'), null, '新しい要素に title は付けない');
  assert.equal(theirs.tokens.querySelector('.ir-token[data-kind="wildUsed"]')?.hasClass('ir-zero'), true);
  assert.equal(theirs.tokens.querySelector('.ir-token[data-kind="wildUp"]')?.hasClass('ir-zero'), false);
  assert.equal(mine.tokens.querySelector('.ir-token[data-kind="light"]')?.getAttribute('data-ir-tip-text'), 'Psychic Light: 2');
  assert.equal(theirs.tokens.querySelector('.ir-token[data-kind="light"]')?.hasClass('ir-zero'), true);
  assert.equal(theirs.tokens.querySelector('.ir-token[data-kind="light"]')?.getAttribute('aria-label'), 'Psychic Light: 0');

  // 名前の行: 「N / 20」。プレイヤー色は data-color（見出しの 3px の線・名前の文字色）
  assert.equal(mine.score.textContent, '0 / 20');
  assert.equal(mine.area.querySelector('.ir-player-header')?.dataset.color, 'red');
  assert.equal(theirs.area.querySelector('.ir-player-header')?.dataset.color, 'blue');

  // 他人は手札のマットも枚数チップも持たない（枚数はパネルだけ。010 §4）。手札のマットは自分だけ
  assert.equal(theirs.hand, null);
  assert.equal(theirs.handInfo, null);
  assert.equal(theirs.area.querySelector('.ir-zone-hand'), null);
  assert.equal(theirs.area.querySelector('.ir-hand-count'), null);
  assert.notEqual(mine.area.querySelector('.ir-zone-hand'), null);
  // 手札と自己構成済みはレール（上端の線 + 線の上のラベル）。丸いタブはない
  assert.equal(mine.area.querySelectorAll('.ir-zone-tab').length + theirs.area.querySelectorAll('.ir-zone-tab').length, 0, '丸いタブは廃止');
  assert.equal(mine.area.querySelector('.ir-zone-hand')?.hasClass('ir-rail'), true);
  assert.deepEqual(mine.area.querySelectorAll('.ir-rail-label').map((l) => l.textContent), ['Hand', 'Your constructed cards']);
  assert.deepEqual(theirs.area.querySelectorAll('.ir-rail-label').map((l) => l.textContent), ['Constructed'], '他プレイヤーは手札のレールを出さない');
  assert.equal(mine.area.querySelector('.ir-rail-label')?.getAttribute('title'), null, 'ラベルに title は付けない');
  assert.equal(mine.handWarn?.hidden, true, '上限以内なら警告の SVG も隠す');

  // 強化自我の枠・獲得した目標の欄は、持っているときだけ表示（持たなければ hidden）
  assert.equal(mine.enhEgo.hidden, false);
  assert.equal(theirs.enhEgo.hidden, true);
  assert.equal(mine.ownedGoals.hidden, true);
  assert.equal(theirs.ownedGoals.hidden, false);
  assert.equal(stockOf(areas, P2).hand, null);
  assert.equal(stockOf(areas, P2).under, null);
});

test('配置の付け替え（013 §3.5.1）: DOM は #ir-players > [自分の領域, .ir-mine-built, #ir-others]。xl だけ自分の自己構成済みが .ir-mine-built にあり、wide で戻る。要素は作り直さない', async () => {
  const { board, areas } = build();
  areas.setup(/** @type {any} */ (gamedatas()));
  await areas.ready;
  const mine = /** @type {any} */ (board.playerAreas.get(P1));
  const theirs = /** @type {any} */ (board.playerAreas.get(P2));
  assert.deepEqual(board.players.children.map((c) => c.id || c.className), [mine.area.id, 'ir-mine-built', 'ir-others']);
  assert.equal(theirs.area.parentElement, board.others, '他プレイヤーは #ir-others の中');
  assert.equal(mine.area.parentElement, board.players, '自分は #ir-players の直下');
  const zone = mine.composedZone;
  const composed = mine.composed;
  const cardEls = composed.querySelectorAll('.ir-card');
  assert.equal(zone.parentElement, mine.area, '初期（wide）は自分の領域の中');
  placeFloating(board, 'xl');
  assert.equal(zone.parentElement, board.mineBuilt, 'xl は全幅の行へ');
  assert.equal(composed.parentElement, zone, '中の Stock の要素は同じ親のまま');
  assert.equal(theirs.composedZone.parentElement, theirs.area, '他プレイヤーは動かさない');
  assert.deepEqual(composed.querySelectorAll('.ir-card'), cardEls, 'カードの要素は作り直さない');
  assert.equal(board.mineBuilt.dataset.color, 'red', '左端の線は名前の行と同じプレイヤー色');
  placeFloating(board, 'wide');
  assert.equal(zone.parentElement, mine.area, 'wide で領域の中へ戻る');
  assert.equal(mine.area.children[mine.area.children.length - 1], zone, '領域の末尾（手札のレールの後）');
  placeFloating(board, 'narrow');
  assert.equal(zone.parentElement, mine.area);
  assert.equal(board.mineBuilt.children.length, 0);
});

test('setup: 空・欠けた gamedatas、観戦者でも例外を出さない', async () => {
  for (const data of [{}, { playerData: null, myHand: 'x', myUnder: 5, objectives: 1, catalog: [] }, undefined]) {
    const { areas } = build();
    assert.doesNotThrow(() => areas.setup(/** @type {any} */ (data)));
    await areas.ready;
  }
  const { areas, board } = build(/** @type {any} */ (null));
  areas.setup(/** @type {any} */ (gamedatas()));
  await areas.ready;
  assert.equal(areas.isMine(P1), false);
  assert.equal(board.playerAreas.get(P1)?.handCount, undefined);
  assert.equal(board.playerAreas.get(P1)?.area.querySelector('.ir-zone-hand'), null, '観戦者は全員が他プレイヤーの形');
});

test('通知: 手札・自己構成・横向き・トークン・下のカード・捨札・クリーンアップ', async () => {
  const { board, areas, common, pn, cn } = build();
  common.setup(gamedatas());
  areas.setup(gamedatas());
  await areas.ready;
  const hand = () => stockOf(areas, P1).hand.getCards().map((/** @type {any} */ c) => c.id);

  // N12 引く: 本人は _private、他人は枚数
  await cn.notif_cardsDrawn({ player_id: P1, level: 1, decks: {}, _private: { cards: [{ id: 33, type: 7 }] } });
  assert.deepEqual(hand().includes(33), true);
  await cn.notif_cardsDrawn({ player_id: P2, level: 1, count: 2, hand_count: 7 });

  // 上限を超えると印と文言
  for (let i = 0; i < 5; i += 1) {
    await cn.notif_cardsDrawn({ player_id: P1, level: 1, cards: [{ id: 40 + i, type: 1 }] });
  }
  assert.equal(hand().length, 9);
  assert.equal(board.playerAreas.get(P1)?.handInfo?.textContent, '9 / 8 (over the limit)');
  assert.equal(board.playerAreas.get(P1)?.handInfo?.hasClass('ir-over-limit'), true);
  assert.equal(board.playerAreas.get(P1)?.handInfo?.hidden, false);
  assert.equal(board.playerAreas.get(P1)?.handWarn?.hidden, false);
  assert.equal(board.playerAreas.get(P1)?.handWarn?.querySelector('.ir-sym-warn') !== null, true, '警告の印は SVG（CSS の content の「!」ではない）');

  // N18 自己構成: 手札から自己構成済みへ
  await pn.notif_cardComposed({ player_id: P1, card: { id: 33, type: 7 }, hand_count: 8 });
  assert.equal(hand().includes(33), false);
  assert.equal(stockOf(areas, P1).composed.getCards().some((/** @type {any} */ c) => c.id === 33), true);
  await pn.notif_cardComposed({ player_id: P2, card: { id: 61, type: 2 }, hand_count: 6 });
  assert.deepEqual(keysIn(board.playerAreas.get(P2)?.composed), ['M001', 'M002']);

  // N17 横向き → クリーンアップで戻る（N29）
  await pn.notif_cardsTapped({ card_ids: [51, 61], tapped: true });
  assert.equal(stockOf(areas, P1).composed.getCardElement({ id: 51 }).hasClass('ir-tapped'), true);
  assert.equal(stockOf(areas, P2).composed.getCardElement({ id: 61 }).querySelector('.ir-used-band') !== null, true);
  await cn.notif_cleanup({ player_id: P1, untapped: [50, 51, 61], wild_restored: 1, decks: {}, rooms: [], open: [] });
  assert.equal(stockOf(areas, P1).composed.getCardElement({ id: 50 }).hasClass('ir-tapped'), false);
  assert.equal(stockOf(areas, P1).composed.getCardElement({ id: 50 }).querySelector('.ir-used-band'), null);
  assert.equal(areas.tokens.get(P1)?.wildUp, 4);
  assert.equal(areas.tokens.get(P1)?.wildUsed, 0);

  // N16 トークン
  await pn.notif_tokensChanged({ player_id: P1, delta: { light: 3 }, totals: { light: 5 } });
  assert.equal(areas.tokens.get(P1)?.light, 5);
  assert.equal(board.playerAreas.get(P1)?.tokens.querySelector('.ir-token[data-kind="light"]')?.querySelector('.ir-token-count')?.textContent, '5');

  // N19 I08: 本人は下のカードの中身、他人は枚数バッジ
  await pn.notif_cardsAttached({ player_id: P1, host_id: 50, count: 1, hand_count: 7, _private: { cards: [{ id: 41, type: 1 }] } });
  assert.deepEqual(keysIn(board.playerAreas.get(P1)?.under), ['M001', 'M001']);
  assert.equal(stockOf(areas, P1).composed.getCardElement({ id: 50 }).querySelector('.ir-under-badge')?.textContent, 'Under: 2');
  await pn.notif_cardsAttached({ player_id: P2, host_id: 60, count: 2, hand_count: 4 });
  assert.equal(stockOf(areas, P2).composed.getCardElement({ id: 60 }).querySelector('.ir-under-badge')?.textContent, 'Under: 2');

  // N15 捨てる: 手札から外れる。I08 の下のカードが捨札へ（UNDER_RELEASED）で枚数バッジが減る
  await cn.notif_cardsDiscarded({ player_id: P1, cards: [{ id: 31, type: 1 }], reason: 'HAND_LIMIT', pile_counts: { 1: 1, 2: 0 }, hand_count: 8 });
  assert.equal(hand().includes(31), false);
  await cn.notif_cardsDiscarded({ player_id: P1, cards: [{ id: 70, type: 1 }], reason: 'UNDER_RELEASED', pile_counts: { 1: 2, 2: 0 } });
  assert.equal(stockOf(areas, P1).composed.getCardElement({ id: 50 }).querySelector('.ir-under-badge')?.textContent, 'Under: 1');

  // N35 エネルギーのバッジ（印刷と違うときだけ）
  await pn.notif_handEnergyUpdated({ energies: [{ card_id: 32, energy: 0 }] });
  assert.equal(stockOf(areas, P1).hand.getCardElement({ id: 32 }).querySelector('.ir-energy-badge')?.textContent, 'E0');
  await pn.notif_handEnergyUpdated({ energies: [{ card_id: 32, energy: 1 }] });
  assert.equal(stockOf(areas, P1).hand.getCardElement({ id: 32 }).querySelector('.ir-energy-badge'), null);

  // N04 手番
  await pn.notif_turnStarted({ player_id: P2, turn_no: 2 });
  assert.equal(board.playerAreas.get(P2)?.area.dataset.turn, '1');
  assert.equal(board.playerAreas.get(P1)?.area.dataset.turn, undefined);
});

test('通知: 場札・部屋・交換・目標・自我が手札と領域に届く', async () => {
  const { board, areas, common, cn, pn } = build();
  const data = gamedatas();
  data.open = Array.from({ length: 6 }, (_u, i) => ({ slot: i, id: 200 + i, type: 1 }));
  data.rooms = [{ pos: 2, floor: 2, level: 1, card: { id: 101, back: '1B', faceUp: false }, under: [] }];
  common.setup(data);
  areas.setup(data);
  await areas.ready;
  const hand = () => stockOf(areas, P1).hand.getCards().map((/** @type {any} */ c) => c.id);

  // N13 場札を取る（本人）
  await cn.notif_cardsGained({ player_id: P1, source: 'OPEN', cards: [{ id: 200, type: 1 }], hand_count: 4 });
  assert.equal(hand().includes(200), true);
  assert.deepEqual(keysIn(board.openSlots[0]), []);

  // N14 想起の獲得（本人）
  await cn.notif_recallStarted?.({ pos: 2, card: { id: 101, type: 2 } });
  await cn.notif_roomCardAcquired({ player_id: P1, pos: 2, card: { id: 101, type: 2 }, hand_count: 5 });
  assert.equal(hand().includes(101), true);

  // N26 手札と場札の交換: 場札 201 が手札へ、手札 30 が場札スロット 1 へ
  await cn.notif_cardsExchanged({ player_id: P1, kind: 'HAND_OPEN', pairs: [{ out: { id: 30, type: 60 }, in: { id: 201, type: 1 }, slot: 1 }] });
  assert.equal(hand().includes(201), true);
  assert.equal(hand().includes(30), false);
  assert.deepEqual(keysIn(board.openSlots[1]), ['M060']);

  // N26 TABLEAU_HAND: 横向きを引き継ぐ（50 は横向き）
  await cn.notif_cardsExchanged({ player_id: P1, kind: 'TABLEAU_HAND', pairs: [{ out: { id: 32, type: 2 }, in: { id: 50, type: 7 } }] });
  assert.equal(hand().includes(50), true);
  assert.equal(stockOf(areas, P1).composed.getCardElement({ id: 32 }).hasClass('ir-tapped'), true);
  // `out` は手札から自己構成済みへ、`in` は自己構成済みから手札へ（HAND_OPEN と同じ向き）。元の場所には残らない
  assert.equal(stockOf(areas, P1).hand.getCards().some((/** @type {{ id: number }} */ c) => c.id === 32), false);
  assert.equal(stockOf(areas, P1).composed.getCards().some((/** @type {{ id: number }} */ c) => c.id === 50), false);
  assert.equal(stockOf(areas, P1).hand.getCards().filter((/** @type {{ id: number }} */ c) => c.id === 50).length, 1);
  assert.equal(stockOf(areas, P1).composed.getCards().filter((/** @type {{ id: number }} */ c) => c.id === 32).length, 1);

  // N27 I05: 部屋のカードが手札へ（本人は券面）、手札のカードが部屋へ
  await cn.notif_roomCardSwappedWithHand({ player_id: P1, pos: 2, room_card_id: 101, hand_card_id: 31, back: '1F', _private: { room_card: { id: 101, type: 2 } } });
  assert.equal(hand().includes(31), false);

  // N22 目標の獲得（得点バッジ）、N25 強化自我、N02 初期自我の一斉公開
  assert.equal(board.playerAreas.get(P1)?.ownedGoals.hidden, true, '獲得前は欄を出さない');
  await cn.notif_objectiveClaimed({ player_id: P1, obj_id: 1, points: 3 });
  assert.equal(board.playerAreas.get(P1)?.ownedGoals.hidden, false, '0 → 1 枚のとき、カードを加える前に表示する');
  assert.deepEqual(keysIn(board.playerAreas.get(P1)?.ownedGoals), ['O001']);
  assert.equal(stockOf(areas, P1).owned.getCardElement({ id: 'O001' }).querySelector('.ir-goal-points')?.textContent, '+3');
  // N21: 獲得した目標の得点は X に応じて変わる（Q-13）。札も続けて変わる（016 B-17）
  await pn.notif_scoreUpdated({ scores: { [P1]: { total: 1, memory: 0, objective: 1, goals: { 1: 1 } } } });
  assert.equal(stockOf(areas, P1).owned.getCardElement({ id: 'O001' }).querySelector('.ir-goal-points')?.textContent, '+1');
  assert.equal(stockOf(areas, P2).owned.getCardElement({ id: 'O004' }).querySelector('.ir-goal-points')?.textContent, '+2', '変わっていない人の札はそのまま');
  assert.equal(board.playerAreas.get(P2)?.enhEgo.hidden, true, '獲得前は枠を出さない');
  await cn.notif_enhancedEgoObtained({ player_id: P2, ego_id: 'E03', deck_count: 1 });
  assert.equal(board.playerAreas.get(P2)?.enhEgo.hidden, false);
  // N21 自己構成スコア（名前の行）
  await pn.notif_scoreUpdated({ scores: { [P1]: { total: 12 }, [P2]: { total: 3 } } });
  assert.equal(board.playerAreas.get(P1)?.score.textContent, '12 / 20');
  assert.equal(board.playerAreas.get(P2)?.score.textContent, '3 / 20');
  await cn.notif_turnStarted?.({ player_id: P2 });
  assert.deepEqual(keysIn(board.playerAreas.get(P2)?.enhEgo), ['E03']);
  await cn.notif_initialEgosRevealed({ egos: [{ player_id: P2, ego_id: 'I07' }] });
  assert.equal(keysIn(board.playerAreas.get(P2)?.ego).includes('I07'), true);

  // N20 I04: 手札から床の下へ
  await cn.notif_cardsPlacedUnderFloor({ player_id: P1, pos: 2, cards: [{ id: 33, type: 7 }], hand_count: 3 });
});

test('通知: args が欠けていても例外を出さない（プレイヤーの領域）', async () => {
  const { areas, common, pn, cn } = build();
  common.setup(gamedatas());
  areas.setup(gamedatas());
  await areas.ready;
  for (const obj of [pn, cn]) {
    for (const name of Object.getOwnPropertyNames(Object.getPrototypeOf(obj)).filter((n) => n.startsWith('notif_') || /^on[A-Z]/.test(n))) {
      await assert.doesNotReject(async () => (/** @type {any} */ (obj))[name]({}, undefined), name);
      await assert.doesNotReject(async () => (/** @type {any} */ (obj))[name](undefined, undefined), name);
    }
  }
});

test('選択の基盤: start で選べる印、onChange、上限、clear で全部掃除', async () => {
  const { areas, common } = build();
  common.setup(gamedatas());
  areas.setup(gamedatas());
  await areas.ready;
  const hand = stockOf(areas, P1).hand;
  const changes = [];
  areas.selectHand({ ids: [30, 31], mode: 'multiple', max: 1, onChange: (/** @type {any} */ ids) => changes.push(ids) });
  assert.equal(areas.selection.active, true);
  assert.equal(hand.getCardElement({ id: 30 }).hasClass('ir-can'), true);
  assert.equal(hand.getCardElement({ id: 32 }).hasClass('ir-can'), false);
  assert.equal(hand.getCardElement({ id: 32 }).hasClass('ir-off'), true, '選択モードの Stock の、選べないカードだけを暗くする');
  assert.equal(hand.getCardElement({ id: 32 }).getAttribute('data-ir-why'), null, '理由を渡さなければ属性は付けない（一般の文を出す）');

  hand.selectCard({ id: 32 });
  assert.deepEqual(changes, [], '選べないカードのクリックは無視');
  hand.selectCard({ id: 30 });
  assert.deepEqual(changes, [[30]]);
  assert.equal(hand.getCardElement({ id: 30 }).hasClass('ir-picked'), true);
  assert.equal(hand.getCardElement({ id: 30 }).hasClass('ir-can'), false);
  hand.selectCard({ id: 31 });
  assert.deepEqual(changes, [[30]], '上限を超える選択は取り消す');
  assert.deepEqual(areas.selection.getSelected(hand), [30]);

  // 自己構成済みも同時に選べる。状態を出るとき clear で全部掃除する
  areas.selectComposed(P1, { mode: 'single' });
  const composed = stockOf(areas, P1).composed;
  assert.equal(composed.getCardElement({ id: 51 }).hasClass('ir-can'), true);
  areas.clearSelection();
  assert.equal(areas.selection.active, false);
  for (const id of [30, 31, 32]) {
    const el = hand.getCardElement({ id });
    assert.equal(el.hasClass('ir-can') || el.hasClass('ir-picked') || el.hasClass('ir-off'), false, '状態を出たら ir-off も残らない');
  }
  assert.equal(composed.getCardElement({ id: 51 }).hasClass('ir-can'), false);
  assert.equal(hand.selectionMode, 'none');
  assert.deepEqual(hand.getSelection(), []);
  assert.equal(hand.onSelectionChange, undefined);
  FakeStock.log.length = 0;
});

test('buildBoard の直後に、ir-piles と ir-open が root の中にある（Stock の作成前に document へ付く）', () => {
  const { board } = build();
  const inRoot = (/** @type {any} */ node) => {
    for (let n = node; n; n = n.parentElement ?? n.parentNode) {
      if (n === board.root) return true;
    }
    return false;
  };
  assert.ok(inRoot(board.piles));
  assert.ok(inRoot(board.open));
  assert.equal(board.piles.parentElement ?? board.piles.parentNode, board.slotPilesTop);
  assert.equal(board.open.parentElement ?? board.open.parentNode, board.center);
});

test('017 B-4: 読み込み直しても、印刷と違う現在のエネルギーの札が手札に出る', async () => {
  const { areas, common } = build();
  const data = gamedatas();
  data.myHand[0].energy = 6;
  common.setup(data);
  areas.setup(data);
  await areas.ready;
  const badge = (/** @type {number} */ id) => stockOf(areas, P1).hand.getCardElement({ id }).querySelector('.ir-energy-badge');
  assert.equal(badge(30)?.textContent, 'E6');
  assert.equal(badge(31), null, '印刷どおりなら出さない');
});

test('017 B-5: 場札との交換で出したカードは、手札の控えからも消える', async () => {
  const { areas, common, cn } = build();
  common.setup(gamedatas());
  areas.setup(gamedatas());
  await areas.ready;
  await cn.notif_cardsExchanged({ player_id: P1, kind: 'HAND_OPEN', pairs: [{ slot: 1, out: { id: 30, type: 60 }, in: { id: 91, type: 7 } }] });
  assert.deepEqual([...areas.handData.keys()].sort(), [31, 32, 91]);
});

test('017 B-3: 起業家（I05）で部屋から取ったカードが、表向きで手札に出る。部屋には出した手札が裏向きで置かれる', async () => {
  const { areas, common, cn } = build();
  const data = { ...gamedatas(), rooms: [{ pos: 2, floor: 2, level: 1, card: { id: 101, back: '1B', faceUp: false }, under: [] }] };
  common.setup(data);
  areas.setup(data);
  await areas.ready;
  const face = common.roomStocks.get(2).getCardElement({ id: 101 });
  await cn.notif_roomCardSwappedWithHand({
    player_id: P1, pos: 2, room_card_id: 101, hand_card_id: 31, back: '1F', hand_count: 3, _private: { room_card: { id: 101, type: 2 }, hand_card: { id: 31, type: 1 } },
  });
  const hand = stockOf(areas, P1).hand;
  assert.deepEqual(hand.getCards().map((/** @type {{ id: number }} */ c) => c.id).sort(), [101, 30, 32]);
  assert.equal(hand.getCards().find((/** @type {{ id: number }} */ c) => c.id === 101)?.key, 'M002');
  assert.deepEqual([...areas.handData.keys()].sort(), [101, 30, 32]);
  assert.notEqual(hand.getCardElement({ id: 101 }), face, '裏向きの要素を使い回さない（裏面と読み上げの名前が残る）');
  assert.deepEqual(common.roomStocks.get(2).getCards().map((/** @type {any} */ c) => [c.id, c.key]), [[31, 'Rev1F']]);
  assert.equal(areas.handData.has(31), false);
});

test('018 §C-1: 自分の領域は 名前 → トークン → 手札 → 自我・目標 → 自己構成済み の DOM の順。他プレイヤーはトークンが自我の行の中。ボタンの置き場は手札のレールの見出しの中', () => {
  const { board } = build();
  const mine = /** @type {any} */ (board.playerAreas.get(P1));
  const theirs = /** @type {any} */ (board.playerAreas.get(P2));
  assert.equal(mine.area.children.length, 5);
  assert.equal(mine.area.children[0].hasClass('ir-player-header'), true);
  assert.equal(mine.area.children[1], mine.tokens);
  assert.equal(mine.area.children[3].hasClass('ir-player-top'), true);
  assert.equal(mine.area.children[2].hasClass('ir-zone-hand'), true);
  assert.equal(mine.area.children[4], mine.composedZone);
  assert.equal(mine.tokens.parentElement, mine.area);
  assert.equal(theirs.tokens.parentElement.hasClass('ir-player-top'), true);
  assert.equal(mine.handActions.parentElement.className, 'ir-rail-title');
});

test('018 §C-4: 手札の枚数は、増えるときはカードを動かす前に、減るときは動かし終わってから伝える', async () => {
  const host = new FakeElement('div');
  const board = buildBoard(/** @type {any} */ (host), { players, playerOrder: [P1, P2], me: P1 });
  const cards = createCardManagers({ BgaCards: FakeBgaCards, BgaAnimations: FakeBgaAnimations, imgUrl: (f) => `img/${f}`, animationsActive: () => true });
  /** @type {[number, number][]} 伝えた枚数と、そのときの Stock の枚数 */
  const calls = [];
  /** @type {any} */
  let areas = null;
  areas = new PlayerAreas({
    refs: board, cards, BgaCards: FakeBgaCards, imgUrl: (f) => `img/${f}`, animationsActive: () => true, me: P1,
    onHandCount: (count) => calls.push([count, stockOf(areas, P1).hand.getCards().length]),
  });
  areas.setup(/** @type {any} */ (gamedatas()));
  await areas.ready;
  calls.length = 0;
  await areas.addToHand([{ id: 33, type: 7 }]);
  assert.deepEqual(calls[0], [4, 3], '動かす前に、加えた後の枚数');
  calls.length = 0;
  await areas.removeFromHand([33]);
  assert.deepEqual(calls, [[3, 3]], '動かし終わってから');
});
