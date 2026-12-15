// 文字なしの面の位置のデータ（仕様書 012 §13.4）: 領域の計算・対応表・定数の整合
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  KEYS, buildRegions, egoRegions, floorGeometry, floorRegions, memoryGeometry, memoryRegions, renderModule, spiritRegions,
} from '../../scripts/lib/card-regions-spec.mjs';
import { checkCardRegions, validateRegions, validateSources } from '../../scripts/check-card-regions.mjs';
import { MEMORY_KEYS } from '../../scripts/lib/sprite-layout.mjs';

const DATA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../scripts/card-faces/data');
const readJson = async (f) => JSON.parse(await readFile(path.join(DATA, f), 'utf8'));
const layout = await readJson('layout.json');
const measured = await readJson('measured.json');
const sources = await readJson('card-sources.json');

test('キーが sprite-layout のキーと一致する', () => {
  assert.deepEqual(KEYS.memory, MEMORY_KEYS);
  assert.equal(Object.values(KEYS).flat().length, 99 + 12 + 8 + 5 + 7 + 9 + 1);
});

test('想い出: 効果のある 42 枚が layout の一覧と measured で一致する', () => {
  assert.equal(layout.memory.effectCards.length, 42);
  for (const key of KEYS.memory) {
    const no = Number(key.slice(1));
    assert.equal(measured[key].effect, layout.memory.effectCards.includes(no), key);
    assert.equal(measured[key].level, no <= 84 ? 1 : 2, key);
  }
});

test('想い出: 案 A の幾何（試作の値）', () => {
  const g = memoryGeometry(layout, true);
  assert.equal(g.W, 722);
  // 額 左 4 %・上 4 %・幅 72 %、高さ 0.56 W
  assert.deepEqual(g.frame.map((v) => Math.round(v * 10) / 10), [28.9, 28.9, 519.8, 404.3]);
  // 紙の面 上端 0.62 W、下端 0.03 W
  assert.equal(Math.round(g.paper[1]), Math.round(0.62 * 722));
  assert.equal(Math.round(g.paper[1] + g.paper[3]), Math.round(1006 - 0.03 * 722));
  const none = memoryGeometry(layout, false);
  // 効果なしも額縁・紙の面は効果ありと同じ大きさ（015 §2）
  assert.deepEqual(none.frame, g.frame);
  assert.deepEqual(none.paper, g.paper);
});

test('想い出: 数字の箱は結晶・塊の本体の重心が中心（015 §3）', () => {
  for (const key of ['M001', 'M052', 'M090']) {
    const m = measured[key];
    const r = memoryRegions(layout, key, m);
    for (const [box, num, c] of [[r.score, r.scoreNum, m.crystalC], [r.energy, r.energyNum, m.blobC]]) {
      assert.ok(Math.abs(num.x + num.w / 2 - (box.x + c[0] * box.w)) < 0.02, `${key} 横`);
      assert.ok(Math.abs(num.y + num.h / 2 - (box.y + c[1] * box.h)) < 0.02, `${key} 縦`);
    }
  }
});

test('想い出: 案 B に切り替えられ、領域が重ならない', () => {
  const b = structuredClone(layout);
  b.memory.variant = 'B';
  const data = buildRegions(b, measured);
  assert.equal(data.memoryVariant, 'B');
  assert.deepEqual(validateRegions(data), []);
  // 案 B の効果あり: 額は正方形（幅 = 高さ）
  const f = memoryGeometry(b, true).frame;
  assert.equal(Math.round(f[2]), Math.round(f[3]));
});

test('想い出: 名前・効果文・想起は縦に並び、鍵は紙の面に重ならない', () => {
  for (const key of ['M001', 'M052', 'M090']) {
    const r = memoryRegions(layout, key, measured[key]);
    assert.ok(r.name.y + r.name.h <= (r.text ? r.text.y : r.recall.y) + 0.01, key);
    if (r.text) assert.ok(r.text.y + r.text.h <= r.recall.y + 0.01, key);
    assert.equal(r.keys.length, measured[key].keys);
    for (const k of r.keys) assert.ok(k.x >= r.paper.x + r.paper.w, key);
  }
  // 効果の無いカードは想起の列が大きい
  assert.ok(memoryRegions(layout, 'M001', measured.M001).recall.h > memoryRegions(layout, 'M052', measured.M052).recall.h * 2);
});

test('床: レベル 2 の 4 枚だけ周遊ボーナスの欄があり、パネルが欄に右を譲る', () => {
  for (const key of KEYS.floor) {
    const lv2 = layout.floor.lv2Keys.includes(key);
    const r = floorRegions(layout, key);
    assert.equal(Boolean(r.bonus), lv2, key);
    if (lv2) assert.ok(r.panel.x + r.panel.w <= r.bonus.x + 0.01, key);
  }
  const g = floorGeometry(layout, 'F01');
  // パネルの高さ 0.352 W（床の高さの約 49 %）
  assert.equal(Math.round(g.panel[3]), Math.round(0.352 * 1007));
  // 欄の幅 0.218 W、右端は 1.2 %
  assert.equal(Math.round(g.column[2]), Math.round(0.218 * 1007));
});

test('自我: 文の下に図の領域があり、名前は上のパズルの中', () => {
  for (const key of KEYS.ego) {
    const r = egoRegions(layout, key);
    assert.ok(r.text.y + r.text.h < r.figure.y, key);
    assert.ok(r.name.y + r.name.h < r.text.y + 0.5, key);
  }
});

test('精神: COST・BONUS の欄は大きく、幅 118px で錠前 16〜18px・数字 12px が 3 つ並ぶ', () => {
  for (const key of KEYS.spirit) {
    const r = spiritRegions(layout, key);
    assert.ok(r.costBody.x >= 2 - 0.01 && r.costBody.x + r.costBody.w <= 52 + 0.1, key);
    assert.ok(r.bonusBody.x >= 54 - 0.1 && r.bonusBody.x + r.bonusBody.w <= 98 + 0.1, key);
    assert.ok(r.costTitle.y >= 48.9 && r.costBody.y + r.costBody.h <= 97.1, key);
    // 見出しの行と中身の行が縦に並ぶ。Tier N は欄と重ならない
    assert.ok(r.costTitle.y + r.costTitle.h <= r.costBody.y + 0.01, key);
    assert.ok(r.title.y + r.title.h < r.costTitle.y, key);
  }
  const r = spiritRegions(layout, 'R4');
  const W = 118;
  const cell = (r.costBody.w / 100) * W / 3; // 3 つ並べたときの 1 つぶんの幅（px）
  assert.ok(cell >= 18, `錠前 18px が入る幅 ${cell}`);
  const bodyH = (r.costBody.h / 100) * W * (723 / 1007);
  assert.ok(bodyH >= 18 + 12 + 2, `錠前の下に数字 12px が入る高さ ${bodyH}`);
});

test('生成した領域の検査（全キー・範囲・重なり）が通る', () => {
  assert.deepEqual(validateRegions(buildRegions(layout, measured)), []);
});

test('原稿との対応表: 重複・不足・曖昧がない', () => {
  assert.deepEqual(validateSources(sources), []);
  // 欠けたら検出する
  const broken = structuredClone(sources);
  delete broken.floor.F04;
  assert.ok(validateSources(broken).some((e) => e.includes('F04')));
  const dup = structuredClone(sources);
  dup.floor.F05.ai = dup.floor.F06.ai;
  assert.ok(validateSources(dup).some((e) => e.includes('重複')));
});

test('原稿との対応表: 床 F04 は lv2_v3 の 002（扉に II が入った版）、想い出 M090 は main2 の 006', () => {
  assert.equal(sources.floor.F04.ai, 'floor/lv2_v3/floor_lv2_base002000.ai');
  assert.equal(sources.memory.M090.ai, 'main/lv2/main2_card006000.ai');
  assert.ok(Object.values(sources.floor).filter((e) => e.ai.includes('/lv1')).every((e) => e.ai.includes('lv1_v2')));
});

test('絵を切る位置: 値は 0〜1', async () => {
  const crop = await readJson('art-crop.json');
  for (const [k, v] of Object.entries(crop)) {
    if (k.startsWith('_')) continue;
    assert.ok(v.cy > 0 && v.cy < 1, k);
    if (k !== 'default') assert.ok(KEYS.memory.includes(k), k);
  }
});

test('コミット済みの card-regions.js が定数からの再計算と一致する', async () => {
  assert.deepEqual(await checkCardRegions(), []);
});

test('モジュールの文字列は JS として読める', () => {
  const text = renderModule(buildRegions(layout, measured));
  assert.match(text, /export const CARD_REGIONS = \{/);
  assert.ok(text.length < 120000);
});
