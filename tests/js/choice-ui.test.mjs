// 仕様書 016 §B: 選択の画面の文（タイトル・ボタン）と、捨てたあとの計算し直し。実行: npm run test:js
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { FakeElement, installFakeDom } from './fake-dom.mjs';

installFakeDom();
/** @type {any} */ (globalThis.document).documentElement = { dataset: {} };

const states = new URL('../../src/modules/js/states/', import.meta.url);
const { ChoiceState } = await import(new URL('ChoiceState.js', states));
const { ConstructState, FloorChooseState, HandLimitState, TurnEndState } = await import(new URL('TurnStates.js', states));
const { ComposeState } = await import(new URL('ComposeState.js', states));
const { AnalysisState } = await import(new URL('AnalysisState.js', states));
const { floorChoices, spiritSide } = await import(new URL('choice-model.js', states));
const { composeAfterDiscard, composeFromArgs } = await import(new URL('compose-plan.js', states));
const { analysisAfterDiscard, analysisFromArgs } = await import(new URL('analysis-plan.js', states));
const { afterDiscard, boardFromArgs, reachableRooms } = await import(new URL('move-plan.js', states));
const { MoveState } = await import(new URL('MoveState.js', states));
const { destinationLabel } = await import(new URL('payment-ui.js', states));
const { addButton } = await import('../../src/modules/js/ui/buttons.js');
const { chipFormula } = await import('../../src/modules/js/ui/effect-chip.js');
const { unescapeOwnTags } = await import('../../src/modules/js/ui/status-title.js');

const catalog = { memory: [{ id: 'M005', recall: 'DRAW_1' }, { id: 'M062', recall: 'OPEN_DRAW_1' }] };
const texts = {
  cards: { M005: { name: 'Five' }, M071: { name: 'Seventy One' }, M062: { name: 'Sixty Two' }, F03: { name: 'ATHENA' }, F01: { name: 'DEMETER', action: 'Draw' }, I05: { name: 'Entrepreneur' } },
  recall: { ALT_COMPOSE: 'You may construct instead', ALT_ANALYSIS_DISCOUNT_1: 'You may psychoanalyze instead' },
};

/**
 * ステータスバーに出たタイトル（`${card}` などを差し込んだもの）とボタンを記録する bga と、状態を作る。
 * @param {any} Cls
 * @param {Partial<{ common: any, catalog: any }>} [deps]
 */
function screen(Cls, deps = {}) {
  const out = { title: '', buttons: /** @type {Array<{ label: string, params: any }>} */ ([]) };
  const bga = /** @type {any} */ ({
    statusBar: {
      setTitle: (/** @type {string} */ template, /** @type {Record<string, unknown>} */ args = {}) => {
        out.title = template.replace(/\$\{(\w+)\}/g, (all, key) => (key in args ? String(args[key]).replace(/<span class="ir-fx-chip".*<\/span>$/, '[chip]').replace(/<[^>]*>/g, '').replace(/No\.\d+ /g, '') : all));
      },
      addActionButton: (/** @type {string} */ label, /** @type {unknown} */ _onClick, /** @type {any} */ params = {}) => out.buttons.push({ label: label.replace(/<[^>]*>/g, ''), params }),
      removeActionButtons: () => { out.buttons = []; },
    },
    actions: { performAction: () => Promise.resolve() },
    images: { getImgUrl: (/** @type {string} */ file) => file },
  });
  const all = { playerAreas: null, common: null, refs: null, me: 1, cards: null, BgaCards: undefined, texts, catalog, ...deps };
  const state = new Cls(bga, () => all, { freeActions: false });
  return { state, out, labels: () => out.buttons.map((b) => b.label) };
}

const choice = (kind, source, data = {}, extra = {}) => ({ turnPlayer: 1, chooser: 1, choiceKind: kind, source, spec: '', data, skippable: false, ...extra });

test('B-1: 選択の種類ごとのタイトルに、出典と個数が 1 つの文で出る（想起は Recall を付ける）', () => {
  const title = (/** @type {any} */ args) => {
    const s = screen(ChoiceState);
    s.state.onEnteringState(args, true);
    return s.out.title;
  };
  assert.equal(title(choice('PICK_DISCARD', 'F03', { count: 2 })), 'ATHENA: ${you} must discard Memory cards (count: 2)');
  assert.equal(title(choice('PICK_FIELD_CARD', 'M062', { count: 1 }, { spec: 'RC-M062' })), 'Recall Sixty Two: ${you} must take 1 open card');
  assert.equal(title(choice('WARP_ROOM', 'M071', {})), 'Seventy One: ${you} may warp to any room');
  assert.equal(title(choice('PICK_ENHANCED_EGO', 'M071')), 'Seventy One: ${you} must choose an Enhanced Ego card');
  assert.equal(title(choice(null, 'M071', { branches: 2 })), 'Seventy One: ${you} must choose one of the effects');
  assert.equal(title(choice('ORDER_EFFECTS', '', { candidates: [] })), '${you} must choose which effect to resolve first');
  assert.equal(title(choice('WARP_ROOM', '')), 'Effect: ${you} may warp to any room');
});

test('B-2: 式の札は効果の式を 1 行にする。M062 の 2 回目は想起効果の式で「もう一度」の文', () => {
  assert.equal(chipFormula({ source: 'M071' }), '{activated} : {construct} {mem} => {recall}');
  assert.equal(chipFormula({ source: 'M005', spec: 'RC-M005', catalog }), chipFormula({ source: 'M005', recall: true, catalog }));
  assert.ok(chipFormula({ source: 'M005', spec: 'RC-M005', catalog })?.includes('{'));
  assert.equal(chipFormula({ source: 'M999' }), undefined);
  assert.equal(chipFormula({ source: '' }), undefined);
  const s = screen(ChoiceState);
  s.state.onEnteringState(choice('CONFIRM_USE', 'M062', { source: 7, nth: 2, times: 2 }), true);
  assert.equal(s.out.title, 'Recall Sixty Two [chip]: ${you} may use the recall effect again');
  assert.deepEqual(s.labels(), ['Use', 'Do not use']);
});

test('B-2: M071 の確認は、使う想起効果のカードと式を出す', () => {
  const s = screen(ChoiceState);
  s.state.onEnteringState(choice('CONFIRM_USE', 'M071', { source: 'M071', spec: 'M071.1', recall: 'M005' }, { spec: 'M071.1' }), true);
  assert.equal(s.out.title, 'Seventy One: ${you} may use the recall effect of Five [chip]');
});

test('B-2: 札の svg の部品と記号の b はタグに戻し、他の b はそのまま', () => {
  assert.equal(unescapeOwnTags('&lt;svg viewBox=&quot;0 0 1 1&quot;&gt;&lt;/svg&gt;'), '<svg viewBox="0 0 1 1"></svg>');
  assert.equal(unescapeOwnTags('&lt;b class=&quot;ir-fx-t&quot;&gt;×2&lt;/b&gt; &lt;b&gt;x&lt;/b&gt;'), '<b class="ir-fx-t">×2</b> &lt;b&gt;x&lt;/b&gt;');
});

test('B-3: 行えない選択肢は無効（理由つき）。possible が無いものは行える。全部 false なら全部有効', () => {
  const some = floorChoices('F04', [{ kind: 'FLOOR' }, { kind: 'ALT_ANALYSIS' }], { FLOOR: false });
  assert.deepEqual(some.map((o) => [o.disabled, o.reason]), [[true, 'construct'], [false, null]]);
  const none = floorChoices('F12', [{ kind: 'FLOOR_A' }, { kind: 'FLOOR_B' }], { FLOOR_A: false, FLOOR_B: false });
  assert.deepEqual(none.map((o) => o.disabled), [false, false]);
});

test('B-3: 51 は部屋名をタイトルに、ボタンは短い文', () => {
  const s = screen(FloorChooseState);
  s.state.onEnteringState({ turnPlayer: 1, floor: 'F01', roomName: 'DEMETER', options: [{ kind: 'FLOOR' }, { kind: 'ALT_ANALYSIS', discount: 1 }], _private: { possible: { FLOOR: true, ALT_ANALYSIS: false } } }, true);
  assert.equal(s.out.title, 'DEMETER: ${you} must choose a floor action');
  assert.deepEqual(s.labels(), ['Draw', 'Psychoanalysis instead (cost -1)']);
  assert.equal(s.out.buttons[1].params.disabled, true);
  assert.equal(s.out.buttons[1].params.tooltip, 'You cannot pay for any Psychoanalysis now');
});

test('017 C-5: 床アクションのボタンは、文の中のアイコンを取り除かない（訳文ではアイコンが言葉の代わりをする）', () => {
  /** @type {string[]} */
  const raw = [];
  const translated = { cards: { F05: { name: 'ARES', action: '{open}+1、{light}+1' } }, recall: { ALT_ANALYSIS: '{floor} の代わり' } };
  const s = screen(FloorChooseState, /** @type {any} */ ({ texts: translated }));
  s.state.bga.statusBar.addActionButton = (/** @type {string} */ label, /** @type {unknown} */ _onClick, /** @type {any} */ params) => raw.push(label, params.tooltip ?? '');
  // 試験用の DOM には outerHTML が無いので、クラス名だけの形で補う
  Object.defineProperty(FakeElement.prototype, 'outerHTML', { configurable: true, get() { return `<i class="${this.className}"></i>`; } });
  try {
    s.state.onEnteringState({ turnPlayer: 1, floor: 'F05', roomName: 'ARES', options: [{ kind: 'FLOOR' }, { kind: 'ALT_ANALYSIS' }], _private: {} }, true);
  } finally {
    Reflect.deleteProperty(FakeElement.prototype, 'outerHTML');
  }
  assert.match(raw[0], /ir-i-open.*\+1、.*ir-i-light.*\+1/);
  assert.match(raw[3], /ir-i-floor.* の代わり/);
});

const composeArgs = (/** @type {Record<string, unknown>} */ extra = {}) => ({
  turnPlayer: 1, context: 'PHASE', light: 0, lightTotals: [1, 3, 6], maxLightUses: 0, _private: { canCompose: true, hand: [{ id: 5, type: 5, level: 1, need: 1, composable: true }] }, ...extra,
});
const analysisArgs = (/** @type {Record<string, unknown>} */ extra = {}) => ({
  turnPlayer: 1, context: 'FLOOR', destinations: [{ id: 'R1A', tier: 1, cost: { WISDOM: 1 } }, { id: 'R1B', tier: 1, cost: { WILL: 1 } }], tableau: [], light: 0, lightTotals: [1, 3, 6], _private: { canAnalyze: false }, ...extra,
});

test('B-4: cancelReturns が false のときだけ Skip（行動を失う）。無ければ Cancel', () => {
  for (const [Cls, args] of /** @type {any[]} */ ([[ComposeState, composeArgs], [AnalysisState, analysisArgs]])) {
    for (const [extra, label, color] of /** @type {any[]} */ ([[{}, 'Cancel', 'alert'], [{ cancelReturns: true }, 'Cancel', 'alert'], [{ cancelReturns: false }, 'Skip', 'secondary']])) {
      const s = screen(Cls);
      s.state.onEnteringState(args(extra), true);
      const last = s.out.buttons.at(-1);
      assert.equal(last?.label, label);
      assert.equal(last?.params.color, color);
    }
  }
});

test('B-5: 行き先のボタンは左右で示す。割引があれば付ける', () => {
  assert.equal(spiritSide('R1A', ['R1A', 'R1C', 'R2']), 'left');
  assert.equal(spiritSide('R1C', ['R1A', 'R1C', 'R2']), 'right');
  assert.equal(spiritSide('R2', ['R1A', 'R1C', 'R2']), null);
  const s = screen(AnalysisState);
  s.state.onEnteringState(analysisArgs({ reduction: 1, _private: { canAnalyze: true } }), true);
  assert.deepEqual(s.labels().slice(0, 2).map((l) => l.replace(/: .*\(/, ': (')), ['Tier 1, left card: (cost -1)', 'Tier 1, right card: (cost -1)']);
  const effect = screen(ChoiceState);
  effect.state.onEnteringState(choice('PICK_SPIRIT_BRANCH', 'M071', { candidates: ['R1A', 'R1B'] }), true);
  assert.deepEqual(effect.labels(), ['Tier 1, left card', 'Tier 1, right card']);
});

test('B-6: 捨てて心光が増えたら、心光の上限と払えるかを計算し直す', () => {
  const compose = composeAfterDiscard(composeFromArgs(composeArgs({ _private: { canCompose: false, hand: [{ id: 5, type: 5, level: 1, need: 1, composable: true }] } })), [], 3);
  assert.equal(compose.maxLightUses, 2);
  assert.equal(compose.canCompose, true);
  const analysis = analysisFromArgs(analysisArgs());
  assert.equal(analysis.canAnalyze, false);
  const after = analysisAfterDiscard(analysis, [], 1);
  assert.equal(after.maxLightUses, 1);
  assert.equal(after.canAnalyze, true);
  const rooms = Array.from({ length: 12 }, (_v, i) => ({ pos: i + 1, level: 1, lock: 'WISDOM', locks: 1, bonus: 'NONE' }));
  const move = boardFromArgs({ position: 1, rooms, maxRooms: 24, resources: { light: 0, wildUp: 0, lightCosts: [1, 2], lockReduction: 0 }, keyServes: { WISDOM: ['WISDOM'] }, tableau: [] });
  assert.deepEqual(reachableRooms(afterDiscard(move, [], 0), []), []);
  assert.deepEqual(reachableRooms(afterDiscard(move, [], 1), []), [2]);
});

test('B-6: 捨てたカードは、手札の上限と効果の選択の選びかけから外す', () => {
  const limit = screen(HandLimitState);
  limit.state.selected = [1, 2, 3];
  limit.state.onDiscardedForLight([2], 1);
  assert.deepEqual(limit.state.selected, [1, 3]);
  const effect = screen(ChoiceState);
  effect.state.hand = [4, 5];
  effect.state.onDiscardedForLight([5], 1);
  assert.deepEqual(effect.state.hand, [4]);
});

test('B-6: 同じ状態に入り直すと、新しい args で描き直し、選びかけは残らない', () => {
  const s = screen(HandLimitState);
  s.state.onEnteringState({ turnPlayer: 1, excess: 2 }, true);
  s.state.selected = [1];
  s.state.onLeavingState({}, true);
  s.state.onEnteringState({ turnPlayer: 1, excess: 1 }, true);
  assert.deepEqual(s.state.selected, []);
  assert.ok(s.out.title.includes('1'));
});

test('B-7: 支払いのタイトルは選んでいるものに合わせる。エネルギーが要らなければ切り替えのボタンを出さない', () => {
  const s = screen(ComposeState);
  s.state.onEnteringState(composeArgs({ extraMax: 2 }), true);
  s.state.payment = { ...s.state.payment, cardId: 5 };
  s.state.render();
  assert.match(s.out.title, /choose what to pay energy with \(0 \/ 1\)/);
  assert.ok(s.labels().includes('Choose extra cards'));
  s.state.editing = 'extra';
  s.state.render();
  assert.match(s.out.title, /choose extra cards to put under it/);
  assert.ok(s.labels().includes('Choose energy cards'));
  const free = screen(ComposeState);
  free.state.onEnteringState(composeArgs({ context: 'BONUS', extraMax: 0, cancelReturns: false }), true);
  free.state.payment = { ...free.state.payment, cardId: 5 };
  free.state.render();
  assert.match(free.out.title, /pay no energy/);
  assert.ok(!free.labels().some((l) => l.startsWith('Choose')));
});

test('B-8: 待つ人と観戦者には、手番の人の名前を主語にした文（公開の args だけ）', () => {
  const s = screen(ChoiceState);
  s.state.onEnteringState(choice('SELECT_DISCARD_FOR_LIGHT', 'M062', {}, { spec: 'RC-M062' }), false);
  assert.equal(s.out.title, '${actplayer} is resolving the recall effect of Sixty Two [chip]');
  assert.deepEqual(s.labels(), []);
  s.state.onEnteringState(choice('ENTREPRENEUR_SWAP', 'I05'), false);
  assert.equal(s.out.title, '${actplayer} is resolving Entrepreneur [chip]');
  s.state.onEnteringState(choice('ORDER_EFFECTS', ''), false);
  assert.equal(s.out.title, '${actplayer} is choosing the order of effects');
});

test('B-3: 60 の「Construct a card」は、行えないとき灰色にして理由を出す（本人の _private を読む）', () => {
  const button = (/** @type {boolean} */ used, /** @type {boolean} */ can) => {
    const s = screen(ConstructState);
    s.state.onEnteringState({
      turnPlayer: 1, phaseComposeUsed: used, composeTokens: 1, analysisTokens: 1,
      _private: { canPhaseCompose: can, canComposeToken: can, canAnalysisToken: can },
    }, true);
    const found = s.out.buttons.find((b) => b.label === 'Construct a card');
    return { disabled: found?.params.disabled, tooltip: found?.params.tooltip, token: s.out.buttons.find((b) => b.label.startsWith('Construction token'))?.params.disabled };
  };
  assert.deepEqual(button(false, true), { disabled: false, tooltip: undefined, token: false });
  assert.deepEqual(button(false, false), { disabled: true, tooltip: 'There is no card you can construct', token: true });
  assert.deepEqual(button(true, false), { disabled: true, tooltip: 'You already constructed in the Construction phase', token: true });
});

test('51: 可否は _private から読む。_private が無い他人・観戦者でも例外を出さず、全部有効', () => {
  const args = { turnPlayer: 1, floor: 'F01', roomName: 'DEMETER', options: [{ kind: 'FLOOR', possible: false }, { kind: 'ALT_ANALYSIS', discount: 1 }] };
  assert.doesNotThrow(() => screen(FloorChooseState).state.onEnteringState(args, false));
  const s = screen(FloorChooseState);
  s.state.onEnteringState(args, true);
  assert.deepEqual(floorChoices('F01', args.options).map((o) => o.disabled), [false, false]);
});

/** 選べるカードを記録する偽の PlayerAreas */
function areasSpy() {
  const seen = { hand: /** @type {any} */ (null), composed: /** @type {any} */ (null) };
  return {
    seen,
    areas: {
      stocks: new Map(), handData: new Map(), clearSelection: () => {}, pickTokens: () => {},
      handActionsElement: () => null, markHandSubject: () => {}, selectHand: (/** @type {any} */ o) => { seen.hand = o; }, selectComposed: (/** @type {number} */ _p, /** @type {any} */ o) => { seen.composed = o; },
    },
  };
}

test('016 B-10: 精神分析と移動で、払えない鍵のカードは選べるものに入れない（理由つき）', () => {
  const spy = areasSpy();
  const analysis = screen(AnalysisState, { playerAreas: spy.areas });
  const cards = [{ id: 5, keys: ['WILL'] }, { id: 6, keys: ['EMOTION'] }];
  analysis.state.onEnteringState(analysisArgs({
    destinations: [{ id: 'R1A', tier: 1, cost: { EMOTION: 2 } }], tableau: [{ id: 8, keys: ['WISDOM'], tapped: false }, { id: 9, keys: ['EMOTION'], tapped: false }],
    _private: { canAnalyze: true, hand: cards },
  }), true);
  assert.deepEqual(spy.seen.hand.ids, [6]);
  assert.deepEqual(spy.seen.composed.ids, [9]);
  assert.equal(spy.seen.hand.why, 'You cannot use this card to pay');

  const moveSpy = areasSpy();
  const move = screen(MoveState, {});
  const state = new MoveState(move.state.bga, () => /** @type {any} */ ({ playerAreas: moveSpy.areas, common: null, refs: null, me: 1, texts }));
  const rooms = Array.from({ length: 12 }, (_v, i) => ({ pos: i + 1, level: 1, lock: 'EMOTION', bonus: 'NONE' }));
  state.onEnteringState({ turnPlayer: 1, position: 1, rooms, maxRooms: 24, resources: { light: 0, wildUp: 0, lightCosts: [1], lockReduction: 0 }, keyServes: { WILL: ['WILL'], EMOTION: ['EMOTION'] }, tableau: [], _private: { hand: cards } }, true);
  state.route = [2];
  state.render();
  assert.deepEqual(moveSpy.seen.hand.ids, [6]);
  assert.equal(moveSpy.seen.hand.why, 'You cannot use this card to pay');
});

test('016 B-12: 進み先のボタンは鍵をアイコンで出し、名前は aria-label とツールチップに残す', () => {
  const iconHtml = (/** @type {string} */ name) => `<i ${name}></i>`;
  assert.deepEqual(destinationLabel({ name: 'Tier 1, left card', cost: { WILL: 2 }, reduction: 0, iconHtml }), {
    label: 'Tier 1, left card: <span class="ir-key-chip"><span class="ir-nowrap">2 <i will></i></span></span>',
    plain: 'Tier 1, left card: 2 × Will',
  });
  assert.deepEqual(destinationLabel({ name: 'Tier 2', cost: { WISDOM: 1, EMOTION: 1 }, reduction: 1, iconHtml }), {
    label: 'Tier 2: <span class="ir-key-chip"><span class="ir-nowrap">1 <i wisdom></i></span> + <span class="ir-nowrap">1 <i emotion></i></span></span> (cost -1)',
    plain: 'Tier 2: 1 × Wisdom, 1 × Emotion (cost -1)',
  });
  const s = screen(AnalysisState);
  s.state.onEnteringState(analysisArgs({ _private: { canAnalyze: true, hand: [{ id: 5, keys: ['WISDOM'] }] } }), true);
  const [left, right] = s.out.buttons;
  assert.equal(left.params.tooltip, 'Tier 1, left card: 1 × Wisdom');
  assert.equal(right.params.tooltip, 'Tier 1, right card: 1 × Will. You cannot pay for this');
  assert.equal('ariaLabel' in left.params, false);
});

test('016 B-12: addButton の ariaLabel は BGA に渡さず、返ったボタンの aria-label にする', () => {
  /** @type {Record<string, string>} */
  const attrs = {};
  /** @type {any} */
  let passed;
  const bga = /** @type {any} */ ({ statusBar: { addActionButton: (/** @type {any} */ _l, /** @type {any} */ _f, /** @type {any} */ params) => { passed = params; return { setAttribute: (/** @type {string} */ k, /** @type {string} */ v) => { attrs[k] = v; } }; } } });
  addButton(bga, 'x', () => {}, { ariaLabel: 'Tier 1', color: 'primary' });
  assert.deepEqual(passed, { color: 'primary' });
  assert.equal(attrs['aria-label'], 'Tier 1');
});

test('017 B-1: プレイヤーが操作する状態には、必ず画面（状態クラス）がある', async () => {
  const dir = new URL('../../src/modules/php/States/', import.meta.url);
  const playerStates = readdirSync(dir)
    .filter((file) => /type: StateType::(ACTIVE_PLAYER|MULTIPLE_ACTIVE_PLAYER)/.test(readFileSync(new URL(file, dir), 'utf8')))
    .map((file) => file.replace('.php', ''));
  assert.ok(playerStates.length >= 10);
  /** @type {Set<string>} */
  const registered = new Set();
  const { registerActionStates } = await import(new URL('register.js', states));
  registerActionStates(/** @type {any} */ ({ states: { register: (/** @type {string} */ name) => registered.add(name) } }), () => /** @type {any} */ ({}));
  // Move だけは Game.js が登録する
  const game = readFileSync(new URL('../../src/modules/js/Game.js', import.meta.url), 'utf8');
  for (const [, name] of game.matchAll(/states\.register\('(\w+)'/g)) {
    registered.add(name);
  }
  assert.deepEqual(playerStates.filter((name) => !registered.has(name)), []);
});

test('017 B-1: ターン終了時の窓は、ターンを終えるボタンを出す。獲得できる目標が無くなったら、文もそうなる', () => {
  const common = { objectiveStatus: new Map([['O004', { met: true, claimable: true }]]) };
  const s = screen(TurnEndState, { common });
  s.state.onEnteringState({ turnPlayer: 1 }, true);
  assert.equal(s.out.title, '${you} may claim a Goal card before the turn ends');
  assert.deepEqual(s.labels(), ['End turn']);
  common.objectiveStatus = new Map();
  s.state.render();
  assert.equal(s.out.title, '${you} may end the turn');
  assert.deepEqual(s.labels(), ['End turn']);
});
