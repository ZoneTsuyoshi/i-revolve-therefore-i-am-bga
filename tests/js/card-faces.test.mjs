// 面の上の層（仕様書 012 §10、014 §6）: 全カードに層がある・裏向きに無い・使い回しで古い層が残らない・数字がカタログと一致・部品の縦横比がスプライトと合う
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { installFakeDom, FakeElement } from './fake-dom.mjs';

installFakeDom();
const { buildCardTexts } = await import('../../src/modules/js/ui/texts.js');
const { setFaceContext } = await import('../../src/modules/js/cards/face-context.js');
const { paintCardFace } = await import('../../src/modules/js/cards/card-face.js');
const { buildFaceLayer, floorAlwaysColumn, floorGroups, hasFaceLayer, solveColumnU, tierArea } = await import('../../src/modules/js/cards/card-face-layer.js');
const { CARD_REGIONS } = await import('../../src/modules/js/cards/card-regions.js');
const { fitFormula, ICON_SPEC, iconBox } = await import('../../src/modules/js/ui/effect-formula.js');
const { UI } = await import('../../src/modules/js/ui/sprites.js');
const { EGO_FORMULAS, FLOOR_FORMULAS } = await import('../../src/modules/js/ui/effect-formulas.js');

const catalog = JSON.parse(readFileSync(fileURLToPath(new URL('../../scripts/preview/fixtures/catalog.json', import.meta.url)), 'utf8'));
const texts = buildCardTexts();
setFaceContext({ texts, catalog });
const imgUrl = (/** @type {string} */ file) => `/img/${file}`;

/** @param {FakeElement} root @returns {FakeElement[]} */
function all(root) {
  return root.children.flatMap((c) => [c, ...all(c)]);
}
const find = (/** @type {FakeElement} */ root, /** @type {string} */ cls) => all(root).filter((e) => e.hasClass(cls));

const FRONT_KEYS = Object.keys(CARD_REGIONS.cards);
const BACK_KEYS = ['Rev1B', 'Rev1F', 'Rev1H', 'Rev2B', 'Rev2F', 'Rev2H', 'Frev1', 'Frev2', 'Irev', 'Orev', 'Rrev1', '', 'X999'];

test('表のキー 145 枚（想い出 99・床 12・自我 13・目標 7・精神 9・Erev）すべてに層ができる', () => {
  assert.equal(FRONT_KEYS.length, 99 + 12 + 13 + 7 + 9 + 1);
  for (const key of FRONT_KEYS) {
    const layer = buildFaceLayer(key, imgUrl);
    assert.ok(layer !== null && layer.getAttribute('data-ir-layer-key') === key, key);
    assert.ok(layer.hasClass('ir-face-layer'));
  }
});

test('裏面・不明なキーには層も data 属性も作らない', () => {
  for (const key of BACK_KEYS) {
    assert.equal(hasFaceLayer(key), false, key);
    assert.equal(buildFaceLayer(key, imgUrl), null, key);
    const div = /** @type {any} */ (new FakeElement('div'));
    paintCardFace(div, key, imgUrl);
    assert.equal(div.children.length, 0, key);
    assert.equal(div.dataset.irLayerKey, undefined, key);
  }
});

test('使い回し: キーを替えると古い層が残らない。同じキーは作り直さない。裏向きにすると消える', () => {
  const div = /** @type {any} */ (new FakeElement('div'));
  paintCardFace(div, 'M001', imgUrl);
  const first = div.children[0];
  paintCardFace(div, 'M001', imgUrl);
  assert.equal(div.children[0], first, '同じキーなら層を残す');
  paintCardFace(div, 'M052', imgUrl);
  assert.equal(div.children.length, 1);
  assert.equal(div.children[0].getAttribute('data-ir-layer-key'), 'M052');
  assert.equal(find(div, 'ir-fl-name')[0].textContent, 'Choice & Future');
  paintCardFace(div, 'Rev1B', imgUrl);
  assert.equal(div.children.length, 0);
  assert.equal(div.dataset.irLayerKey, undefined);
  paintCardFace(div, 'F01', imgUrl);
  paintCardFace(div, 'O001', imgUrl);
  assert.equal(div.children.length, 1);
  assert.equal(div.children[0].getAttribute('data-ir-layer-key'), 'O001');
});

test('想い出: 名前・エネルギー・スコア・レベル・No. がカタログと texts のとおり', () => {
  for (const def of catalog.memory) {
    const layer = /** @type {any} */ (buildFaceLayer(def.id, imgUrl));
    assert.equal(find(layer, 'ir-fl-name')[0].textContent, texts.cards[def.id].name, def.id);
    assert.equal(find(layer, 'ir-fl-energy')[0].textContent, String(def.energy), def.id);
    assert.equal(find(layer, 'ir-fl-score')[0].textContent, String(def.score), def.id);
    assert.equal(find(layer, 'ir-fl-level')[0].textContent, def.level === 2 ? 'II' : 'I', def.id);
    assert.equal(find(layer, 'ir-fl-no')[0].textContent, `No.${Number(def.id.slice(1))}`, def.id);
    // 効果の式があるのは 42 枚。想起効果の欄は全部にある（ベージュ）
    assert.equal(find(layer, 'ir-fl-recall').length, 1, def.id);
    assert.equal(find(layer, 'ir-fl-effect').length, def.effectKind === 'NONE' ? 0 : 1, def.id);
  }
});

test('床: 部屋名・床アクション・周遊ボーナス（レベル 2 だけ）がカタログと一致', () => {
  const tokens = { ANALYSIS_TOKEN: 'token_analysis', LIGHT: 'token_light', WILD_MOVE_KEY: 'token_wildkey', COMPOSE_TOKEN: 'token_compose' };
  for (const def of catalog.floor) {
    const layer = /** @type {any} */ (buildFaceLayer(def.code, imgUrl));
    assert.equal(find(layer, 'ir-fl-room')[0].textContent, def.roomName);
    assert.equal(find(layer, 'ir-fl-act-box').length, 1);
    const bonus = find(layer, 'ir-fl-bonus');
    assert.equal(bonus.length, def.level === 2 ? 1 : 0, def.code);
    if (def.level === 2) {
      const token = find(layer, 'ir-fl-token')[0];
      assert.equal(token.dataset.irBonus, def.bonus);
      assert.ok(Object.hasOwn(tokens, def.bonus));
    }
  }
});

test('床アクション: 組の分け方と、縦並びをいつも使う床（HESTIA・HEPHAESTUS）', () => {
  assert.deepEqual(floorGroups('{draw} +3 {discard} -1').groups, [{ icons: ['draw'], text: '+3' }, { icons: ['discard'], text: '−1' }]);
  assert.deepEqual(floorGroups('{construct} {energy} -1 {or} {draw} +2').groups.map((g) => g.icons), [['construct', 'energy'], ['or'], ['draw']]);
  const always = Object.entries(FLOOR_FORMULAS).filter(([, src]) => floorAlwaysColumn(floorGroups(src))).map(([id]) => id);
  assert.deepEqual(always, ['F07', 'F12']);
  // 狭い幅でも縦並びが枠に収まる解がある（u > 0）
  for (const src of Object.values(FLOOR_FORMULAS)) {
    assert.ok(solveColumnU(floorGroups(src), { w: 0.7, h: 0.3 }, 0.2, 0.146) > 0.05);
  }
});

test('精神: 錠前の数と ×N がカタログのコストと一致。Tier N・COST・BONUS', () => {
  for (const def of catalog.spirit) {
    const layer = /** @type {any} */ (buildFaceLayer(def.id, imgUrl));
    assert.equal(find(layer, 'ir-fl-tier')[0].textContent, texts.cards[def.id].name);
    const kinds = Object.values(def.cost).filter((n) => Number(n) > 0).length;
    assert.equal(find(layer, 'ir-fl-lock').length, kinds, def.id);
    const times = find(layer, 'ir-fl-times').map((e) => e.textContent).sort();
    assert.deepEqual(times, Object.values(def.cost).filter((n) => Number(n) > 1).map((n) => `×${n}`).sort(), def.id);
    assert.equal(find(layer, 'ir-fl-head').map((e) => e.textContent).join(), 'Cost,Bonus');
  }
});

test('017 C-1: 階層の名前の欄は、日本語の「第1階層」（3.5 字分）が 0.06 W で入る幅があり、カードの外に出ない', () => {
  for (const def of catalog.spirit) {
    const title = /** @type {any} */ (CARD_REGIONS.cards)[def.id].regions.title;
    const area = tierArea(title);
    assert.ok(area.w >= 3.5 * 6, `${def.id}: 幅 ${area.w}`);
    assert.ok(area.x >= 3 && area.x + area.w <= 97, `${def.id}: ${area.x}〜${area.x + area.w}`);
    assert.equal(area.y, title.y);
  }
});

test('017 C-3: 初期自我・強化自我の式のアイコンは、画面での幅 137px のとき 16px 以上', () => {
  for (const [id, src] of Object.entries(EGO_FORMULAS)) {
    const r = /** @type {any} */ (CARD_REGIONS.cards)[id].regions;
    const h = ((r.figure.y + r.figure.h - r.text.y) / 100) * (723 / 1007);
    const { u } = fitFormula(src, { w: (r.text.w / 100) * 0.94, h: h * 0.92, u0: 0.3, minU: 0, maxLines: 4 });
    assert.ok(u * 137 >= 16, `${id}: ${(u * 137).toFixed(1)}px`);
  }
});

test('自我・目標・Erev: 名前・式・文字が出る', () => {
  for (const def of catalog.ego) {
    const layer = /** @type {any} */ (buildFaceLayer(def.id, imgUrl));
    assert.equal(find(layer, 'ir-fl-ego-name')[0].textContent, texts.cards[def.id].name);
    assert.equal(find(layer, 'ir-fl-ego-fx').length, 1);
  }
  for (const def of catalog.objective) {
    const layer = /** @type {any} */ (buildFaceLayer(def.code, imgUrl));
    assert.equal(find(layer, 'ir-fl-plate').length, 1);
    assert.equal(find(layer, 'ir-fl-x').length, 1);
    // 見出しは画像に焼かず、翻訳できる文字で重ねる（C.1）。大文字の見え方は CSS
    assert.equal(find(layer, 'ir-fl-ohead').map((e) => e.textContent).join(), 'Condition,Score');
  }
  assert.equal(find(/** @type {any} */ (buildFaceLayer('Erev', imgUrl)), 'ir-fl-erev')[0].textContent, 'Enhanced Ego');
});

test('部品の縦横比が UI スプライトの絵と 3% 以内で合う（実物の差し替え後。014 §1）', () => {
  for (const [key, spec] of Object.entries(ICON_SPEC)) {
    if (spec.sprite === undefined) {
      continue;
    }
    const rect = /** @type {Record<string, { w: number, h: number }>} */ (UI)[spec.sprite];
    assert.ok(rect !== undefined, `${key}: UI スプライト ${spec.sprite} が無い`);
    const real = rect.w / rect.h;
    assert.ok(Math.abs(spec.aspect / real - 1) < 0.03, `${key}: 縦横比 ${spec.aspect.toFixed(3)} / 実物 ${real.toFixed(3)}`);
  }
  assert.ok(iconBox('alt') !== undefined);
});

test('層を作る途中で例外が起きても、paintCardFace は例外を出さず、層の無い面になる（盤面の描画を止めない）', () => {
  const original = console.error;
  const logged = [];
  console.error = (...args) => logged.push(args);
  try {
    // 効果のある想い出カードの文字・数値の表が壊れている（texts のカードが getter で例外を出す）
    const broken = { ...texts, cards: new Proxy({}, { get() { throw new Error('broken'); } }) };
    setFaceContext({ texts: broken, catalog });
    const div = new FakeElement('div');
    assert.doesNotThrow(() => paintCardFace(div, 'M052', (file) => file));
    assert.equal(div.children.filter((child) => child.classList.contains('ir-face-layer')).length, 0);
    assert.equal(logged.length, 1);
  } finally {
    console.error = original;
    setFaceContext({ texts, catalog });
  }
});
