// 016 A-12: 手札を心光に変えれば精神分析を払える場合の、62 の題と計算し直し。実行: npm run test:js
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { installFakeDom } from './fake-dom.mjs';

installFakeDom();
/** @type {any} */ (globalThis.document).documentElement = { dataset: {} };

const states = new URL('../../src/modules/js/states/', import.meta.url);
const { AnalysisState } = await import(new URL('AnalysisState.js', states));
const { analysisAfterDiscard, analysisFromArgs, canPayAfterConversion } = await import(new URL('analysis-plan.js', states));

const card = (/** @type {number} */ id, /** @type {number} */ level, /** @type {string[]} */ ...keys) => ({ id, type: id, level, keys, tapped: false });
const args = (/** @type {any} */ { hand = [], light = 0, canAnalyze = false, ...extra } = {}) => ({
  turnPlayer: 1, context: 'FLOOR', destinations: [{ id: 'R1A', tier: 1, cost: { WISDOM: 2 } }, { id: 'R1B', tier: 1, cost: { WILL: 2 } }],
  tableau: [], light, lightTotals: [1, 3, 6, 10, 15, 21, 28, 36], maxLightUses: light >= 3 ? 2 : light >= 1 ? 1 : 0, _private: { 1: { hand, canAnalyze } }, ...extra,
});

function screen() {
  const out = { title: '', labels: /** @type {string[]} */ ([]), params: /** @type {any[]} */ ([]) };
  const bga = /** @type {any} */ ({
    statusBar: {
      setTitle: (/** @type {string} */ title) => { out.title = title; },
      addActionButton: (/** @type {string} */ label, /** @type {unknown} */ _onClick, /** @type {any} */ params = {}) => {
        out.labels.push(label.replace(/<[^>]*>/g, ''));
        out.params.push(params);
      },
      removeActionButtons: () => { out.labels = []; out.params = []; },
    },
    actions: { performAction: () => Promise.resolve() },
    images: { getImgUrl: (/** @type {string} */ file) => file },
  });
  const deps = { playerAreas: null, common: null, refs: null, me: 1, cards: null, BgaCards: undefined, texts: null, catalog: null };
  const state = new AnalysisState(bga, () => deps);
  state.freeActions = false;
  return { state, out };
}

// 知恵鍵 1 枚と、鍵の合わないカード 2 枚（変えると心光 1）
const convertible = [card(1, 1, 'WISDOM'), card(2, 1, 'EMOTION'), card(3, 1, 'EMOTION')];

test('A-12: 変換すれば払えるときの題。取り消せるかどうかで文が変わる', () => {
  for (const [cancelReturns, title] of /** @type {const} */ ([
    [false, '${you} may discard cards for Psychic Light to pay, or skip'],
    [true, '${you} may discard cards for Psychic Light to pay, or cancel'],
  ])) {
    const s = screen();
    s.state.onEnteringState(args({ hand: convertible, cancelReturns }), true);
    assert.equal(s.out.title, title);
  }
  const s = screen();
  s.state.onEnteringState(args({ hand: convertible.slice(0, 2), cancelReturns: false }), true);
  assert.equal(s.out.title, '${you} cannot pay for any Psychoanalysis now');
});

test('A-12: 変換の後は払えるかを計算し直し、進み先が選べるようになる', () => {
  const s = screen();
  s.state.onEnteringState(args({ hand: convertible, cancelReturns: false }), true);
  s.state.onDiscardedForLight([2, 3], 1);
  s.state.render();
  assert.equal(s.state.board?.canAnalyze, true);
  assert.equal(s.out.title, '${you} may choose a Mind Track card to advance to');
});

test('B-15: 今は払えないときも、進み先と必要な鍵を押せないボタンで見せる（進み先が 1 つでも）', () => {
  const tier2 = [{ id: 'R2', tier: 2, cost: { WISDOM: 1, WILL: 1, EMOTION: 1 } }];
  const s = screen();
  s.state.onEnteringState(args({ hand: [card(1, 1, 'WISDOM'), card(2, 1, 'WISDOM'), card(3, 1, 'WISDOM')], light: 2, destinations: tier2, cancelReturns: true }), true);
  assert.equal(s.out.title, '${you} may discard cards for Psychic Light to pay, or cancel');
  assert.equal(s.out.labels.length, 2);
  assert.equal(s.out.labels[0].replace(/\s+/g, ' ').trim(), 'Tier 2: 1 + 1 + 1');
  assert.equal(s.out.params[0].disabled, true);
  assert.match(s.out.params[0].tooltip, /Discard cards for Psychic Light to pay for this/);
  assert.equal(s.out.labels[1], 'Cancel');

  s.state.onDiscardedForLight([2, 3], 1);
  s.state.render();
  assert.equal(s.state.destination, 'R2', '払えるようになったら、行き先が 1 つなら支払いへ進む');
});

test('A-12: canPayAfterConversion は、手札の部分集合を捨てて心光に変える総当たりと一致する', () => {
  let seed = 1;
  const random = (/** @type {number} */ n) => {
    seed = (seed * 48271) % 2147483647;
    return seed % n;
  };
  const kinds = ['WISDOM', 'WILL', 'EMOTION', 'WILD'];
  let only = 0;
  let no = 0;
  for (let i = 0; i < 600; i++) {
    const main = kinds[random(3)];
    const make = (/** @type {number} */ id) => card(id, 1 + random(2), ...Array.from({ length: random(3) }, () => (random(3) === 0 ? kinds[random(4)] : main)));
    const hand = Array.from({ length: random(9) }, (_, n) => make(n + 1));
    const tableau = Array.from({ length: random(3) }, (_, n) => ({ ...make(100 + n), tapped: random(4) === 0 }));
    const cost = () => Object.fromEntries(['WISDOM', 'WILL', 'EMOTION'].map((k) => [k, random(3)]).filter(([, n]) => Number(n) > 0));
    const raw = args({
      hand, tableau, light: random(4), reduction: random(4) === 0 ? 1 : 0,
      destinations: [{ id: 'R2', tier: 2, cost: cost() }, { id: 'R3A', tier: 3, cost: cost() }],
    });
    const board = analysisFromArgs(raw);
    let expected = false;
    for (let mask = 0; mask < 1 << hand.length && !expected; mask++) {
      const gone = hand.filter((_, n) => (mask >> n) & 1);
      const weight = gone.reduce((sum, c) => sum + c.level, 0);
      expected = analysisAfterDiscard(board, gone.map((c) => c.id), Math.floor(weight / 2)).canAnalyze;
    }
    const now = analysisAfterDiscard(board, [], 0).canAnalyze;
    assert.equal(canPayAfterConversion(board), expected, `case ${i}: ${JSON.stringify(raw)}`);
    only += expected && !now ? 1 : 0;
    no += expected ? 0 : 1;
  }
  assert.ok(only > 30, `only=${only}`);
  assert.ok(no > 30, `no=${no}`);
});

test('A-12: 進み先のボタンは、変換すれば払えるものと払えないものでツールチップの理由を分ける', () => {
  const s = screen();
  const tooltips = () => s.out.params.slice(0, 2).map((p) => [p.disabled, String(p.tooltip).replace(/^.*?\. /, '')]);
  // 知恵 2 は今払える。意志 2 は意志鍵 1 つ + 変換（心光 1）で払える
  s.state.onEnteringState(args({ canAnalyze: true, hand: [card(1, 1, 'WISDOM'), card(2, 1, 'WISDOM'), card(3, 1, 'WILL'), card(4, 2)] }), true);
  assert.deepEqual(tooltips(), [[false, String(s.out.params[0].tooltip)], [true, 'Discard cards for Psychic Light to pay for this']]);
  // 意志鍵が無く、変えても足りない
  s.state.onEnteringState(args({ canAnalyze: true, hand: [card(1, 1, 'WISDOM'), card(2, 1, 'WISDOM')] }), true);
  assert.equal(tooltips()[1][1], 'You cannot pay for this');
});
