// card-regions.js の検査（仕様書 012 §13.4）。data/ なしで動く（lint に含む）。
// (1) コミット済みの card-regions.js が、定数（layout.json・measured.json）からの再計算と一致する
// (2) 全キーに領域があり、値が 0〜100 の範囲に収まる
// (3) 名前・効果文・想起効果の領域が重ならない、領域がカードの中に収まる（数字の箱 energyNum・scoreNum と、結晶・塊の本体の中心 iconCenters も）
// (4) 原稿との対応表（card-sources.json）がそろっている（重複・不足なし）
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { KEYS } from './lib/card-regions-spec.mjs';
import { DATA, OUT, renderRegions } from './build-card-regions.mjs';

const EPS = 0.05;

function* rects(regions) {
  for (const [name, v] of Object.entries(regions)) {
    if (Array.isArray(v)) {
      for (let i = 0; i < v.length; i++) yield [`${name}[${i}]`, v[i]];
    } else {
      yield [name, v];
    }
  }
}

const overlap = (a, b) => a.x < b.x + b.w - EPS && b.x < a.x + a.w - EPS && a.y < b.y + b.h - EPS && b.y < a.y + a.h - EPS;

// 重なってはいけない組（画面で文字を重ねる領域どうし）
const NO_OVERLAP = [
  ['name', 'text'], ['name', 'recall'], ['text', 'recall'],
  ['name', 'actions'], ['actions', 'bonus'],
  ['text', 'figure'], ['condition', 'conditionFigure'], ['x', 'thresholds'], ['thresholds', 'crystals'], ['x', 'crystals'], ['conditionTitle', 'condition'], ['scoreTitle', 'x'],
  ['energy', 'score'],
  ['title', 'costTitle'], ['title', 'bonusTitle'], ['costTitle', 'costBody'], ['bonusTitle', 'bonusBody'], ['costBody', 'bonusBody'],
  ['costBody', 'bonusTitle'], ['costTitle', 'bonusBody'], ['costTitle', 'bonusTitle'],
];

export function validateRegions(data) {
  const errors = [];
  const keys = Object.values(KEYS).flat();
  for (const key of keys) {
    const c = data.cards[key];
    if (!c) {
      errors.push(`領域が無い: ${key}`);
      continue;
    }
    for (const [name, r] of rects(c.regions)) {
      if (![r.x, r.y, r.w, r.h].every(Number.isFinite)) errors.push(`${key}.${name}: 数値でない`);
      else if (r.w <= 0 || r.h <= 0) errors.push(`${key}.${name}: 大きさが 0 以下`);
      else if (r.x < -EPS || r.y < -EPS || r.x + r.w > 100 + EPS || r.y + r.h > 100 + EPS) errors.push(`${key}.${name}: カードの外にはみ出す`);
    }
    for (const [a, b] of NO_OVERLAP) {
      const ra = c.regions[a];
      const rb = c.regions[b];
      if (ra && rb && !Array.isArray(ra) && !Array.isArray(rb) && overlap(ra, rb)) errors.push(`${key}: ${a} と ${b} が重なる`);
    }
    if (c.kind === 'memory') {
      for (const [i, k] of (c.regions.keys || []).entries()) {
        if (overlap(k, c.regions.paper)) errors.push(`${key}: keys[${i}] が紙の面に重なる`);
        if (overlap(k, c.regions.score)) errors.push(`${key}: keys[${i}] がスコアに重なる`);
      }
      if (c.effect !== Boolean(c.regions.text)) errors.push(`${key}: 効果の有無と text 領域が合わない`);
      if (!(c.regions.keys.length >= 1 && c.regions.keys.length <= 2)) errors.push(`${key}: 鍵が 1〜2 本でない`);
    }
  }
  for (const key of Object.keys(data.cards)) if (!keys.includes(key)) errors.push(`余分なキー: ${key}`);
  // 結晶・塊の本体の中心（015 §3）: 箱の中（0.25〜0.75）にある
  for (const name of ['score', 'energy']) {
    const c = data.iconCenters?.[name];
    if (!Array.isArray(c) || c.length !== 2 || !c.every((v) => Number.isFinite(v) && v > 0.25 && v < 0.75)) errors.push(`iconCenters.${name} が不正: ${JSON.stringify(c)}`);
  }
  // 部屋の想い出カードの置き場（015 §1）: 幅 0.6〜0.8、左右対称（中央が 0.5 ± 0.01）、下端は床の上半分（W に対して 0.2〜0.36）
  const slot = data.floorSlot;
  if (!slot || !(slot.width > 0.6 && slot.width < 0.8) || Math.abs(slot.left + slot.width / 2 - 0.5) > 0.01 || !(slot.bottom > 0.2 && slot.bottom < 0.36)) {
    errors.push(`floorSlot が不正: ${JSON.stringify(slot)}`);
  }
  return errors;
}

export function validateSources(table) {
  const errors = [];
  for (const [kind, keys] of Object.entries(KEYS)) {
    const t = table[kind];
    if (!t) {
      errors.push(`対応表に種類が無い: ${kind}`);
      continue;
    }
    const seen = new Map();
    for (const key of keys) {
      const e = t[key];
      if (!e) {
        errors.push(`対応表に ${key} が無い（不足）`);
        continue;
      }
      if (seen.has(e.ai)) errors.push(`対応表の重複: ${e.ai} が ${seen.get(e.ai)} と ${key}`);
      seen.set(e.ai, key);
      if (![0, 90, -90].includes(e.rot)) errors.push(`${key}: 回転が不正`);
      if (e.ratio < 1.15) errors.push(`${key}: 曖昧（比 ${e.ratio}）`);
    }
    for (const key of Object.keys(t)) if (!keys.includes(key)) errors.push(`対応表に余分なキー: ${key}`);
  }
  return errors;
}

export async function checkCardRegions() {
  const errors = [];
  const expected = await renderRegions();
  const actual = await readFile(OUT, 'utf8').catch(() => null);
  if (actual === null) errors.push(`${path.relative(process.cwd(), OUT)} が無い（npm run build:card-regions）`);
  else if (actual !== expected) errors.push('card-regions.js が定数（layout.json・measured.json）からの再計算と違う（npm run build:card-regions で書き直す）');
  if (actual !== null) {
    const mod = await import(`${pathToFileURL(OUT).href}?t=${Date.now()}`);
    errors.push(...validateRegions(mod.CARD_REGIONS));
  }
  const table = JSON.parse(await readFile(path.join(DATA, 'card-sources.json'), 'utf8'));
  errors.push(...validateSources(table));
  return errors;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const errors = await checkCardRegions();
  if (errors.length) {
    for (const e of errors) console.error(`エラー: ${e}`);
    process.exit(1);
  }
  console.log('card-regions: OK');
}
