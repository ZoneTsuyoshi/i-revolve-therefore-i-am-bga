// 文字なしの面に、画面で文字・アイコンを重ねる領域の計算（仕様書 012 §4〜§8、§13.4）。純関数。
// 入力: scripts/card-faces/data/layout.json（配置の定数）と measured.json（生成の道具が測った値）。
// 出力: card-regions.js の中身。build-card-regions.mjs が書き、check-card-regions.mjs が再計算して一致を検査する。
// 領域は {x, y, w, h}（カードの幅・高さに対する %。CSS の left・top・width・height にそのまま使える）。

const r2 = (v) => Math.round(v * 100) / 100;
const pad = (n, w) => String(n).padStart(w, '0');
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

export const KEYS = {
  memory: range(1, 99).map((n) => `M${pad(n, 3)}`),
  floor: range(1, 12).map((n) => `F${pad(n, 2)}`),
  ego: range(1, 8).map((n) => `I${pad(n, 2)}`),
  enhanced: range(1, 5).map((n) => `E${pad(n, 2)}`),
  objective: range(1, 7).map((n) => `O${pad(n, 3)}`),
  spirit: ['R1A', 'R1B', 'R1C', 'R2', 'R3A', 'R3B', 'R3C', 'R4', 'R5'],
  erev: ['Erev'],
};

// 画素の矩形 [x0, y0, x1, y1] または {x, y, w, h}（px）→ % の領域
function pct(size, x, y, w, h) {
  const [W, H] = size;
  return { x: r2((x / W) * 100), y: r2((y / H) * 100), w: r2((w / W) * 100), h: r2((h / H) * 100) };
}
const fromBox = (size, [x0, y0, x1, y1]) => pct(size, x0, y0, x1 - x0, y1 - y0);

// ---- 想い出カード ----
export function memoryGeometry(L, hasEffect) {
  const [W, H] = L.sizes.memory;
  const P = L.memory[L.memory.variant];
  const f = P.frame;
  const fw = (hasEffect ? f.widthEffect : f.widthNone) * W;
  const fh = (hasEffect ? f.heightEffect : f.heightNone) * W;
  const fx = (f.left + (f.column - (hasEffect ? f.widthEffect : f.widthNone)) / 2) * W;
  const fy = f.top * W;
  const p = P.paper;
  const px = p.left * W;
  const pw = p.width * W;
  const py = (hasEffect ? p.topEffect : p.topNone) * W;
  const pb = H - p.bottom * W;
  return { W, H, P, frame: [fx, fy, fw, fh], paper: [px, py, pw, pb - py] };
}

/** 領域（%）の箱の中の比 [fx, fy] を中心にした、数字の箱（幅は箱と同じ、高さは 6 割）。 */
function numberBox(rect, c) {
  const h = rect.h * 0.6;
  return { x: r2(rect.x + c[0] * rect.w - rect.w / 2), y: r2(rect.y + c[1] * rect.h - h / 2), w: rect.w, h: r2(h) };
}

export function memoryRegions(L, key, m) {
  const g = memoryGeometry(L, m.effect);
  const { W, H, P } = g;
  const size = L.sizes.memory;
  const R = L.memory.regions;
  const [px, py, pw, ph] = g.paper;
  const nameH = R.nameHeight * W;
  const recH = m.effect ? R.recallHeight * W : ph - nameH - R.recallBottom * W;
  const recTop = py + ph - R.recallBottom * W - recH;
  const out = {
    frame: pct(size, ...g.frame),
    art: pct(size, ...m.hole),
    paper: pct(size, ...g.paper),
    name: pct(size, px, py, pw, nameH),
    recall: pct(size, px, recTop, pw, recH),
    energy: pct(size, P.energy.left * W, P.energy.top * W, m.blob[0], m.blob[1]),
    score: pct(size, W - P.score.right * W - m.crystal[0], P.score.top * W, m.crystal[0], m.crystal[1]),
    keys: [],
    level: pct(size, W - R.edge * W - R.levelW * W, H - R.edge * W - R.noH * W - R.levelH * W, R.levelW * W, R.levelH * W),
    no: pct(size, W - R.edge * W - R.noW * W, H - R.edge * W - R.noH * W, R.noW * W, R.noH * W),
  };
  // 数字の箱（仕様書 015 §3）: 結晶・塊の「本体の重心」（measured の crystalC・blobC。画像の箱に対する比）を中心にする。幅は箱と同じ、高さは 6 割
  out.energyNum = numberBox(out.energy, m.blobC);
  out.scoreNum = numberBox(out.score, m.crystalC);
  if (m.effect) {
    const top = py + nameH;
    out.text = pct(size, px + R.textPad * W, top, pw - 2 * R.textPad * W, recTop - top);
  }
  const K = P.keys;
  for (let i = 0; i < m.keys; i++) {
    out.keys.push(pct(size, W - K.right * W - K.width * W, (K.top + i * (K.height + K.gap)) * W, K.width * W, K.height * W));
  }
  return out;
}

// ---- 床カード ----
export function floorGeometry(L, key) {
  const [W, H] = L.sizes.land;
  const F = L.floor;
  const P = F.panel;
  const lv2 = F.lv2Keys.includes(key);
  const px0 = P.left * W;
  const px1 = W - P.right * W;
  const ph = P.height * W;
  const py1 = H - P.bottom * W;
  const bodyRight = lv2 ? W - F.lv2BodyRight * W : px1;
  return { W, H, lv2, panel: [px0, py1 - ph, bodyRight - px0, ph], column: lv2 ? [bodyRight, py1 - ph, px1 - bodyRight, ph] : null };
}

export function floorRegions(L, key) {
  const g = floorGeometry(L, key);
  const size = L.sizes.land;
  const N = L.floor.regions.name;
  const [x, y, w, h] = g.panel;
  const nameH = N.height * g.W;
  const out = {
    panel: pct(size, x, y, w, h),
    name: pct(size, x, y + N.top * g.W, w, nameH),
    actions: pct(size, x, y + N.top * g.W + nameH, w, h - N.top * g.W - nameH),
  };
  if (g.column) out.bonus = pct(size, ...g.column);
  return out;
}

// ---- 自我・強化自我・目標・精神・強化自我の裏 ----
export function egoRegions(L, key) {
  const size = L.sizes.land;
  const E = L.ego;
  const R = E.regions;
  const bottom = E.textBottom[key];
  return {
    name: fromBox(size, R.name),
    text: fromBox(size, [R.textLeft, R.textTop, R.textRight, bottom]),
    figure: fromBox(size, [R.textLeft, bottom + E.figureGap, R.textRight, R.figureBottom]),
  };
}

export function enhancedRegions(L) {
  const size = L.sizes.land;
  const R = L.enhanced.regions;
  return { name: fromBox(size, R.name), text: fromBox(size, R.text), figure: fromBox(size, R.figure) };
}

export function objectiveRegions(L) {
  const size = L.sizes.land;
  const R = L.objective.regions;
  return {
    conditionTitle: fromBox(size, R.conditionTitle),
    condition: fromBox(size, R.condition),
    conditionFigure: fromBox(size, R.conditionFigure),
    scoreTitle: fromBox(size, R.scoreTitle),
    x: fromBox(size, R.x),
    thresholds: fromBox(size, R.thresholds),
    crystals: fromBox(size, R.crystals),
  };
}

export function spiritRegions(L, key) {
  const size = L.sizes.land;
  const S = L.spirit;
  const n = key[1];
  const out = { title: fromBox(size, S.titleRegions[n === '4' || n === '5' ? 'left' : 'center']) };
  // COST・BONUS の欄は、見出しの行と中身の行に分ける（見出し・錠前・×N・ボーナスの絵は面に焼かず、画面で重ねる）
  for (const name of ['cost', 'bonus']) {
    const [x0, y0, x1, y1] = S.panels[name];
    const headH = (y1 - y0) * S.panelStyle.headingFraction;
    out[`${name}Title`] = fromBox(size, [x0, y0, x1, y0 + headH]);
    out[`${name}Body`] = fromBox(size, [x0, y0 + headH, x1, y1]);
  }
  return out;
}

export function erevRegions(L) {
  return { name: fromBox(L.sizes.land, L.erev.region) };
}

export function buildRegions(layout, measured) {
  const cards = {};
  for (const key of KEYS.memory) {
    const m = measured[key];
    if (!m) throw new Error(`measured.json に ${key} が無い（npm run build:card-faces -- --only memory で作り直す）`);
    cards[key] = { kind: 'memory', level: m.level, effect: m.effect, regions: memoryRegions(layout, key, m) };
  }
  for (const key of KEYS.floor) cards[key] = { kind: 'floor', level: layout.floor.lv2Keys.includes(key) ? 2 : 1, regions: floorRegions(layout, key) };
  for (const key of KEYS.ego) cards[key] = { kind: 'ego', regions: egoRegions(layout, key) };
  for (const key of KEYS.enhanced) cards[key] = { kind: 'enhanced', regions: enhancedRegions(layout) };
  for (const key of KEYS.objective) cards[key] = { kind: 'objective', regions: objectiveRegions(layout) };
  for (const key of KEYS.spirit) cards[key] = { kind: 'spirit', regions: spiritRegions(layout, key) };
  cards.Erev = { kind: 'erev', regions: erevRegions(layout) };
  // UI スプライトの結晶（score）・塊（energy）の本体の中心（スプライトの切り詰めた箱に対する比。目標の得点表などで数字を重ねる）
  return { version: 1, memoryVariant: layout.memory.variant, iconCenters: measured._icons, floorSlot: measured._slot, cards };
}

export function renderModule(data) {
  const body = JSON.stringify(data, null, 1)
    .replace(/"([A-Za-z_][A-Za-z0-9_]*)":/g, '$1:')
    .replace(/"/g, "'")
    // 領域（x, y, w, h）は 1 行にまとめる
    .replace(/\{\s+x: ([-\d.]+),\s+y: ([-\d.]+),\s+w: ([-\d.]+),\s+h: ([-\d.]+)\s+\}/g, '{ x: $1, y: $2, w: $3, h: $4 }');
  return `// 文字なしの面に、画面で文字・アイコンを重ねる領域（仕様書 012 §13.4）。
// 生成物: \`npm run build:card-faces\`（scripts/build-card-regions.mjs）が scripts/card-faces/data/ の定数から書く。手で編集しない。
// 領域は {x, y, w, h}（カードの幅・高さに対する %。CSS の left・top・width・height にそのまま使える）。
// floorSlot: 部屋の想い出カードの置き場（床の面に印刷された扉の台座。床の幅 W に対する比 left・width・bottom。bottom は床の上端から台座の下端まで。015 §1）。iconCenters: 結晶・塊の本体の重心（015 §3）。
// memory: frame 額 / art 絵の窓 / paper 紙の面（無地）/ name 名前 / text 効果文（効果のあるカードだけ）/ recall 想起効果の列 /
//   energy・score 塊・結晶 / energyNum・scoreNum その本体の重心を中心にした数字の箱（015 §3）/ keys 鍵の置き場（鍵の本数だけ）/ level（I・II）/ no（No.N）。
// floor: panel 下のパネル / name 部屋名 / actions アイコンと数字の列 / bonus 周遊ボーナスの欄（レベル 2 のみ）。
// ego・enhanced: name / text / figure。objective: conditionTitle・scoreTitle（見出し CONDITION・SCORE の位置。字は面に焼かず画面で重ねる）/ condition / conditionFigure / x（X の式）/ thresholds（しきい値の行）/ crystals（結晶の行）。
// spirit: title（Tier N）/ costTitle・costBody / bonusTitle・bonusBody（欄の見出しの行と中身の行。第三の強化自我の札は icons の tile_enhanced_ego）。erev: name。
export const CARD_REGIONS = ${body};
`;
}
