/**
 * カードの面（文字なしの画像）の上に重ねる層（仕様書 012 §10、014 §6）。名前・数字・効果の式・床アクション・COST/BONUS などを、
 * 翻訳できる文字とアイコンの HTML で置く。`paintCardFace`（`card-face.js`）が唯一の入口で、表のキーにだけ層を作る（裏面には作らない）。
 *
 * - 層は面の要素の子 `div.ir-face-layer`。`container-type: inline-size` で、大きさはすべてカードの幅に比例（`cqw`）。位置はカードの幅・高さの %。
 * - 領域は `card-regions.js`（生成物。原稿から測った面の部品の位置）、文字・数値は `face-context.js`（`texts.js`・`catalog`）、式は `ui/effect-formulas.js`。
 * - 式は枠に収まる最大の大きさを計算で求める（`fitFormula`。DOM を測らない）。名前だけ、文字の幅をキャンバスで測って縮める。
 * © だんじり協奏曲 (Danjiri Concerto) https://x.com/danjiriconcerto
 */
import { createFormula, createFormulaIcon } from '../ui/effect-formula-dom.js';
import { FACE_REGIONS, fitFormula, iconBox, parseFormula, textWidth, TEXT_SIZE } from '../ui/effect-formula.js';
import { EGO_FORMULAS, FLOOR_FORMULAS, MEMORY_EFFECT_FORMULAS, OBJECTIVE_FORMULAS, SPIRIT_FORMULAS, recallFormula } from '../ui/effect-formulas.js';
import { scoreRangeLabel, scoreTableRows } from '../ui/card-info-model.js';
import { CARD_REGIONS } from './card-regions.js';
import { getFaceContext } from './face-context.js';

/** 想い出カードの高さ / 幅、横長カードの高さ / 幅（面の画像の寸法 722×1006、1007×723） */
export const MEM_RATIO = 1006 / 722;
export const LAND_RATIO = 723 / 1007;

/**
 * 面の層を作るキーか（表のキー。裏面 `Rev1B`・`Frev1` と不明なキーは作らない）。
 * @param {string} key
 * @returns {boolean}
 */
export function hasFaceLayer(key) {
  return Object.hasOwn(CARD_REGIONS.cards, key);
}

/**
 * @param {string} tag
 * @param {string} cls
 * @param {string} [text]
 * @returns {HTMLElement}
 */
function el(tag, cls, text) {
  const node = document.createElement(tag);
  node.className = cls;
  if (text !== undefined) {
    node.textContent = text;
  }
  return node;
}

/**
 * @typedef {{ x: number, y: number, w: number, h: number }} Rect カードの幅・高さに対する %
 */

/**
 * 絶対配置の箱。
 * @param {HTMLElement} parent
 * @param {string} cls
 * @param {Rect} rect
 * @returns {HTMLElement}
 */
function box(parent, cls, rect) {
  const node = el('div', `ir-fl-box ${cls}`);
  node.style.left = `${round(rect.x)}%`;
  node.style.top = `${round(rect.y)}%`;
  node.style.width = `${round(rect.w)}%`;
  node.style.height = `${round(rect.h)}%`;
  parent.append(node);
  return node;
}

/** @param {number} v */
function round(v) {
  return Math.round(v * 1000) / 1000;
}

/** 大きさ（W に対する比）→ CSS の長さ */
const cqw = (/** @type {number} */ size) => `${round(size * 100)}cqw`;

// ---- 文字の幅（名前を 1 行に収める） ----

/** @type {Map<string, number>} */
const emCache = new Map();
/** @type {any} */
let measureContext = null;

/**
 * 面の書体（015 §5）。BGA は `fonts/` の `eb-garamond.woff2`・`eb-garamond-bold.woff2`・`eb-garamond-heavy.woff2` を自動で読み込み、
 * font-family は拡張子を除いて - を空白にした名前（`eb garamond`・`eb garamond heavy`）で使える。日本語は EB Garamond に字が無いので明朝系に落とす（同梱しない）。
 */
const JA_SERIF = '"Hiragino Mincho ProN", "Yu Mincho", serif';
export const FACE_FONT = `"eb garamond", ${JA_SERIF}`;
export const FACE_FONT_HEAVY = `"eb garamond heavy", ${JA_SERIF}`;

/** 書体の読み込みの状態。idle = まだ、loading = 待っている、ready = 済み（失敗でも済み。代わりの書体で測る） */
let fontsState = 'idle';
/** @type {Set<() => void>} */
const fontListeners = new Set();

/**
 * 書体の読み込みが終わったとき（1 回）に呼ぶ関数を登録する。測りは読み込み前の代わりの書体の値なので、終わったら測り直す（015 §5.4）。
 * @param {() => void} listener
 */
export function onFaceFontsReady(listener) {
  fontListeners.add(listener);
}

/**
 * 面の書体の読み込みが終わる（失敗でも終わり）まで待つ Promise。プレビュー・検査が、測り直しのあとを撮るために使う。
 * @returns {Promise<void>}
 */
export function faceFontsLoaded() {
  return new Promise((resolve) => {
    if (loadFaceFonts()) {
      resolve();
    } else {
      onFaceFontsReady(resolve);
    }
  });
}

/**
 * 面の書体の読み込みを始める（何度呼んでもよい）。`document.fonts` が無い（テスト）ときはすぐ済みにする。終わったら測りの記憶を捨て、登録された関数を呼ぶ。
 * @returns {boolean} 済みか
 */
export function loadFaceFonts() {
  if (fontsState === 'ready') {
    return true;
  }
  if (fontsState === 'idle') {
    fontsState = 'loading';
    const fonts = typeof document === 'undefined' ? undefined : document.fonts;
    const done = () => {
      fontsState = 'ready';
      emCache.clear();
      for (const listener of fontListeners) {
        listener();
      }
    };
    if (fonts === undefined || typeof fonts.load !== 'function') {
      done();
      return true;
    }
    Promise.all([fonts.load('700 1em "eb garamond"'), fonts.load('400 1em "eb garamond heavy"')]).catch(() => undefined).then(done);
  }
  return false;
}

/**
 * 文字列の幅（1 em あたり）。キャンバスで測る。測れない（Node・テスト）ときは undefined。
 * @param {string} text
 * @param {string} font `700 100px "eb garamond", serif` の形
 * @returns {number | undefined}
 */
function measureEm(text, font) {
  loadFaceFonts();
  const cacheKey = `${font}|${text}`;
  const cached = emCache.get(cacheKey);
  if (cached !== undefined) {
    return cached;
  }
  if (measureContext === null) {
    measureContext = document.createElement('canvas').getContext?.('2d') ?? false;
  }
  if (measureContext === false) {
    return undefined;
  }
  measureContext.font = font;
  const em = measureContext.measureText(text).width / 100;
  emCache.set(cacheKey, em);
  return em;
}

/** 名前の書体（測る文字列用。CSS の `.ir-face-layer` と同じ） */
const SANS = `700 100px ${FACE_FONT}`;
/** 床の名前（太さ 800 を焼き込んだ書体。文字間 0.06em を足して測る） */
const SERIF = `400 100px ${FACE_FONT_HEAVY}`;
/** 床の名前の文字間（em。CSS の `.ir-fl-room` の letter-spacing と同じ） */
const ROOM_SPACING = 0.06;

/**
 * 1 行に収まる文字の大きさ（W に対する比）。下限に届かなければ 2 行にして `lines: 2`。
 * @param {string} text
 * @param {{ avail: number, max: number, min: number, font: string, boxH?: number, spacing?: number }} p `avail` は使える幅（W 比）、`boxH` は箱の高さ（W 比。2 行のときの大きさを決める）、`spacing` は文字間（em）
 * @returns {{ size: number, lines: 1 | 2 }}
 */
export function fitText(text, { avail, max, min, font, boxH, spacing = 0 }) {
  const measured = measureEm(text, font);
  if (measured === undefined) {
    return { size: max, lines: 1 };
  }
  const em = measured + spacing * [...text].length;
  const one = avail / em;
  if (one >= min) {
    return { size: Math.min(max, one), lines: 1 };
  }
  const two = boxH === undefined ? min : Math.min(min, boxH / 2.1);
  return { size: Math.min(two, max), lines: 2 };
}

/**
 * 文字の箱。
 * @param {HTMLElement} parent
 * @param {string} cls
 * @param {Rect} rect
 * @param {string} text
 * @param {number} size W に対する比
 * @returns {HTMLElement}
 */
function textBox(parent, cls, rect, text, size) {
  const node = box(parent, cls, rect);
  node.style.fontSize = cqw(size);
  node.textContent = text;
  return node;
}

/**
 * 式の箱（中央に式を置く）。
 * @param {HTMLElement} parent
 * @param {string} cls
 * @param {Rect} rect
 * @param {string} src 式
 * @param {import('../ui/effect-formula.js').FaceRegion} region 収める枠（W 比）
 * @param {import('./ui-sprite.js').ImgUrl} imgUrl
 * @returns {HTMLElement}
 */
function formulaBox(parent, cls, rect, src, region, imgUrl) {
  const node = box(parent, cls, rect);
  const fit = fitFormula(src, region);
  const fx = createFormula(src, { imgUrl });
  fx.style.fontSize = cqw(fit.u);
  node.append(fx);
  return node;
}

/**
 * 領域（%）→ 収める枠（W 比。余白の割合を引く）。
 * @param {Rect} rect
 * @param {number} ratio カードの高さ / 幅
 * @param {{ u0: number, maxLines?: number, padX?: number, padY?: number }} p
 * @returns {import('../ui/effect-formula.js').FaceRegion}
 */
function regionOf(rect, ratio, { u0, maxLines = 4, padX = 0.94, padY = 0.92 }) {
  return { w: (rect.w / 100) * padX, h: ((rect.h / 100) * ratio) * padY, u0, minU: 0, maxLines };
}

/**
 * 層を作る。表のキーでなければ null。
 * @param {string} key
 * @param {import('./ui-sprite.js').ImgUrl} imgUrl
 * @returns {HTMLElement | null}
 */
export function buildFaceLayer(key, imgUrl) {
  const card = /** @type {Record<string, any>} */ (CARD_REGIONS.cards)[key];
  if (card === undefined) {
    return null;
  }
  const layer = el('div', `ir-face-layer ir-fl-${card.kind}`);
  layer.setAttribute('data-ir-layer-key', key);
  switch (card.kind) {
    case 'memory': memoryLayer(layer, key, card, imgUrl); break;
    case 'floor': floorLayer(layer, key, card, imgUrl); break;
    case 'ego':
    case 'enhanced': egoLayer(layer, key, card, imgUrl); break;
    case 'objective': objectiveLayer(layer, key, card, imgUrl); break;
    case 'spirit': spiritLayer(layer, key, card, imgUrl); break;
    case 'erev': erevLayer(layer, card); break;
    default: return null;
  }
  return layer;
}

// ---- 想い出カード ----

/** 紙の面の中の高さ（W 比。014 §6）。名前 / 効果の枠 / 想起効果の枠 */
const MEM_NAME_H = 0.135;
const MEM_EFFECT_H = 0.42;
const MEM_RECALL_H = 0.185;
/** 効果なしのカードの想起効果の欄の下限の高さ。実際は紙の面の残り全部（015 §2。額縁が効果ありと同じ大きさなので、紙の面も同じ高さ） */
const MEM_RECALL_BIG_GAP = 0.01;
const MEM_PAPER_PAD = 1.5;

/**
 * @param {HTMLElement} layer
 * @param {string} key
 * @param {any} card
 * @param {import('./ui-sprite.js').ImgUrl} imgUrl
 */
function memoryLayer(layer, key, card, imgUrl) {
  const { texts, catalog } = getFaceContext();
  const r = card.regions;
  const def = catalog?.memory.get(key);
  const wy = (/** @type {number} */ v) => (v / MEM_RATIO) * 100;
  const px = r.paper.x;
  const pw = r.paper.w;
  const py = r.paper.y;
  const paperH = (r.paper.h / 100) * MEM_RATIO;
  const innerX = px + MEM_PAPER_PAD;
  const innerW = pw - MEM_PAPER_PAD * 2;
  // 名前（1 行。収まらないときだけ 2 行）
  const name = texts?.cards[key]?.name;
  if (name !== undefined) {
    const fit = fitText(name, { avail: innerW / 100 - 0.004, max: 0.084, min: 0.0775, font: SANS, boxH: MEM_NAME_H });
    const node = textBox(layer, 'ir-fl-name', { x: px, y: py, w: pw, h: wy(MEM_NAME_H) }, name, fit.size);
    node.classList.toggle('ir-fl-name-2', fit.lines === 2);
    node.dataset.irFit = fit.lines === 1 ? '1' : '2';
  }
  // 効果の欄（白）と、想起効果の欄（ベージュ）の境の線
  const effectSrc = /** @type {Record<string, string>} */ (MEMORY_EFFECT_FORMULAS)[key];
  const hasEffect = effectSrc !== undefined;
  box(layer, 'ir-fl-rule', { x: innerX, y: py + wy(MEM_NAME_H), w: innerW, h: 0 });
  if (hasEffect) {
    formulaBox(layer, 'ir-fl-effect', { x: innerX, y: py + wy(MEM_NAME_H) + 0.3, w: innerW, h: wy(MEM_EFFECT_H) }, effectSrc, FACE_REGIONS.memEffect, imgUrl);
  }
  const recallId = def?.recall;
  const recallH = hasEffect ? MEM_RECALL_H : paperH - MEM_NAME_H - MEM_RECALL_BIG_GAP;
  const recallRect = { x: innerX, y: py + wy(paperH - recallH - 0.004), w: innerW, h: wy(recallH) };
  const recallSrc = recallId === undefined ? undefined : recallFormula(recallId, hasEffect);
  if (recallSrc !== undefined) {
    formulaBox(layer, 'ir-fl-recall', recallRect, recallSrc, hasEffect ? FACE_REGIONS.memRecall : FACE_REGIONS.memRecallBig, imgUrl);
  } else {
    box(layer, 'ir-fl-recall', recallRect);
  }
  // 数字（エネルギー・スコア）、レベル、No.
  if (def !== undefined) {
    // 数字の箱は、結晶・塊の本体の重心が中心（015 §3。箱の中心ではない）。EB Garamond の数字は Arial より約 1 割小さいので 0.15 → 0.165 W
    textBox(layer, 'ir-fl-num ir-fl-energy', r.energyNum, String(def.energy ?? ''), 0.165);
    textBox(layer, 'ir-fl-num ir-fl-score', r.scoreNum, String(def.score ?? ''), 0.165);
  }
  textBox(layer, `ir-fl-level ir-fl-level-${card.level}`, r.level, card.level === 2 ? 'II' : 'I', 0.11);
  textBox(layer, 'ir-fl-no', r.no, `No.${Number(key.slice(1))}`, 0.062);
}

// ---- 床カード ----

/** 床の周遊ボーナスのトークン（UI スプライトの部品キー。式の `ICON_SPEC`）。カタログが無いときの代わり */
const FLOOR_BONUS_ICON = /** @type {Record<string, string>} */ ({ ANALYSIS_TOKEN: 'token_analysis', LIGHT: 'light', WILD_MOVE_KEY: 'wildkey', COMPOSE_TOKEN: 'token_compose' });
const FLOOR_BONUS_FALLBACK = /** @type {Record<string, string>} */ ({ F01: 'ANALYSIS_TOKEN', F04: 'LIGHT', F07: 'WILD_MOVE_KEY', F10: 'COMPOSE_TOKEN' });

/**
 * 床アクションの式を、アイコンの並び + 数字の組（グループ）に分ける。`{or}` は区切り。
 * @param {string} src
 * @returns {{ groups: { icons: string[], text?: string }[], hasOr: boolean }}
 */
export function floorGroups(src) {
  /** @type {{ icons: string[], text?: string }[]} */
  const groups = [];
  let current = /** @type {{ icons: string[], text?: string }} */ ({ icons: [] });
  let hasOr = false;
  const flush = () => {
    if (current.icons.length > 0 || current.text !== undefined) {
      groups.push(current);
    }
    current = { icons: [] };
  };
  for (const part of parseFormula(src).flat()) {
    if (part.k === 'icon' && part.key === 'or') {
      flush();
      hasOr = true;
      groups.push({ icons: ['or'] });
    } else if (part.k === 'icon') {
      if (current.text !== undefined) {
        flush();
      }
      current.icons.push(part.key);
    } else {
      current.text = part.text;
      flush();
    }
  }
  flush();
  return { groups, hasOr };
}

/**
 * 床アクションの縦並び（アイコンの下に数字）を、いつも使うか（3 つ以上の組、または「どちらか」で 1 組が 2 つ以上のアイコンを持つ。012 §5.1）。
 * @param {ReturnType<typeof floorGroups>} parsed
 * @returns {boolean}
 */
export function floorAlwaysColumn(parsed) {
  const real = parsed.groups.filter((g) => g.icons[0] !== 'or');
  return real.length >= 3 || (parsed.hasOr && real.some((g) => g.icons.length >= 2));
}

/**
 * 床アクションを縦並び（アイコンの下に数字）にしたときの大きさ（W 比）。1 行の高さ u のとき、数字の大きさは max(0.7 u, minNum)（12px の下限。minNum は W 比）。
 * @param {ReturnType<typeof floorGroups>} parsed
 * @param {number} u
 * @param {number} minNum
 * @returns {{ w: number, h: number }}
 */
export function floorColumnSizeAt(parsed, u, minNum) {
  const num = Math.max(TEXT_SIZE * u, minNum);
  let w = 0;
  let iconH = 1;
  let hasText = false;
  parsed.groups.forEach((g, i) => {
    if (i > 0) {
      w += 0.14 * u;
    }
    const iconsW = g.icons.reduce((sum, k, j) => sum + (iconBox(k)?.w ?? 0) * u + (j > 0 ? 0.08 * u : 0), 0);
    w += Math.max(iconsW, g.text === undefined ? 0 : (textWidth(g.text) / TEXT_SIZE) * num);
    hasText = hasText || g.text !== undefined;
    for (const k of g.icons) {
      iconH = Math.max(iconH, iconBox(k)?.h ?? 1);
    }
  });
  return { w, h: iconH * u + (hasText ? num + 0.06 * u : 0) };
}

/**
 * 縦並びの 1 行の高さ u（W 比）を、枠（W 比）に収まる最大に決める（二分探索）。
 * @param {ReturnType<typeof floorGroups>} parsed
 * @param {{ w: number, h: number }} region
 * @param {number} u0 最大
 * @param {number} minNum 数字の下限（W 比。12px ÷ 想定の幅）
 * @returns {number}
 */
export function solveColumnU(parsed, region, u0, minNum) {
  let lo = 0;
  let hi = u0;
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    const size = floorColumnSizeAt(parsed, mid, minNum);
    if (size.w <= region.w && size.h <= region.h) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return lo;
}

/**
 * @param {HTMLElement} layer
 * @param {string} key
 * @param {any} card
 * @param {import('./ui-sprite.js').ImgUrl} imgUrl
 */
function floorLayer(layer, key, card, imgUrl) {
  const { texts, catalog } = getFaceContext();
  const r = card.regions;
  const lv2 = card.level === 2;
  const name = texts?.cards[key]?.name;
  if (name !== undefined) {
    const fit = fitText(name, { avail: (r.name.w / 100) * 0.94, max: 0.085, min: 0.06, font: SERIF, spacing: ROOM_SPACING });
    const node = textBox(layer, `ir-fl-room ir-fl-room-${card.level}`, r.name, name, fit.size);
    node.dataset.irFit = String(fit.lines);
  }
  const src = /** @type {Record<string, string>} */ (FLOOR_FORMULAS)[key];
  if (src !== undefined) {
    const parsed = floorGroups(src);
    const always = floorAlwaysColumn(parsed);
    // 部屋の名前を出す幅（110px 以上）の枠と、名前を隠す狭い幅の枠（パネル全体。012 §5.3）
    const wide = r.actions;
    const narrow = { x: r.panel.x, y: r.panel.y, w: r.panel.w, h: r.panel.h };
    const area = (/** @type {Rect} */ rect, /** @type {number} */ u0) => ({ w: (rect.w / 100) * 0.96, h: (rect.h / 100) * LAND_RATIO * 0.94, u0, minU: 0, maxLines: 1 });
    const rowRegion = area(wide, 0.26);
    const rowU = fitFormula(src, rowRegion).u;
    const node = box(layer, `ir-fl-act-box${always ? ' ir-fl-col' : ''}`, wide);
    // 縦の位置・高さは幅によって変わる（CSS の container query）ので、インラインの値を外して変数で持つ
    node.style.top = '';
    node.style.height = '';
    node.style.setProperty('--ir-top', `${round(wide.y)}%`);
    node.style.setProperty('--ir-h', `${round(wide.h)}%`);
    node.style.setProperty('--ir-top-m', `${round(narrow.y)}%`);
    node.style.setProperty('--ir-h-m', `${round(narrow.h)}%`);
    node.style.setProperty('--ir-u-row', cqw(rowU));
    node.style.setProperty('--ir-u-col', cqw(solveColumnU(parsed, area(wide, 0.2), 0.2, 0)));
    node.style.setProperty('--ir-u-colm', cqw(solveColumnU(parsed, area(narrow, 0.2), 0.2, 0.146)));
    const root = el('span', 'ir-fl-act');
    root.setAttribute('aria-hidden', 'true');
    root.dataset.irFx = src;
    for (const g of parsed.groups) {
      if (g.icons[0] === 'or') {
        const sep = createFormulaIcon('or', { imgUrl });
        if (sep !== undefined) {
          sep.classList.add('ir-fl-or');
          root.append(sep);
        }
        continue;
      }
      const grp = el('span', 'ir-fl-grp');
      const icons = el('span', 'ir-fl-icons');
      for (const k of g.icons) {
        const ic = createFormulaIcon(k, { imgUrl });
        if (ic !== undefined) {
          icons.append(ic);
        }
      }
      grp.append(icons);
      if (g.text !== undefined) {
        grp.append(el('b', 'ir-fx-t ir-fl-n', g.text.replaceAll('-', '−')));
      }
      root.append(grp);
    }
    node.append(root);
  }
  if (lv2 && r.bonus !== undefined) {
    const bonusId = catalog?.floor.get(key)?.bonus ?? FLOOR_BONUS_FALLBACK[key];
    const iconKey = FLOOR_BONUS_ICON[bonusId ?? ''];
    const holder = box(layer, 'ir-fl-bonus', r.bonus);
    const foot = createFormulaIcon('foot', { imgUrl });
    if (foot !== undefined) {
      foot.classList.add('ir-fl-foot');
      holder.append(foot);
    }
    const token = iconKey === undefined ? undefined : createFormulaIcon(iconKey, { imgUrl });
    if (token !== undefined) {
      token.classList.add('ir-fl-token');
      token.dataset.irBonus = String(bonusId);
      holder.append(token);
    }
  }
}

// ---- 自我・強化自我 ----

/**
 * @param {HTMLElement} layer
 * @param {string} key
 * @param {any} card
 * @param {import('./ui-sprite.js').ImgUrl} imgUrl
 */
function egoLayer(layer, key, card, imgUrl) {
  const { texts } = getFaceContext();
  const r = card.regions;
  const name = texts?.cards[key]?.name;
  if (name !== undefined) {
    const fit = fitText(name, { avail: (r.name.w / 100) * 0.9, max: 0.068, min: 0.036, font: SANS });
    textBox(layer, 'ir-fl-ego-name', r.name, name, fit.size).dataset.irFit = String(fit.lines);
  }
  const src = /** @type {Record<string, string>} */ (EGO_FORMULAS)[key];
  if (src !== undefined) {
    // 文と図の領域を合わせた広い欄（横は右半分いっぱい、縦は名前以外の全部。強化自我は下のパズルの手前まで）
    const bottom = r.figure.y + r.figure.h;
    const area = { x: r.text.x, y: r.text.y, w: r.text.w, h: bottom - r.text.y };
    formulaBox(layer, 'ir-fl-ego-fx', area, src, regionOf(area, LAND_RATIO, { u0: 0.3 }), imgUrl);
  }
}

// ---- 目標 ----

/**
 * @param {HTMLElement} layer
 * @param {string} key
 * @param {any} card
 * @param {import('./ui-sprite.js').ImgUrl} imgUrl
 */
function objectiveLayer(layer, key, card, imgUrl) {
  const { catalog } = getFaceContext();
  const r = card.regions;
  const def = /** @type {Record<string, { condition: string, x: string }>} */ (OBJECTIVE_FORMULAS)[key];
  if (def === undefined) {
    return;
  }
  // 見出し（CONDITION・SCORE）。面には字を焼かず、翻訳できる文字で重ねる（左は淡い黄、右は黒。大文字は CSS）
  textBox(layer, 'ir-fl-ohead ir-fl-ohead-cond', r.conditionTitle, _('Condition'), 0.039);
  textBox(layer, 'ir-fl-ohead ir-fl-ohead-score', r.scoreTitle, _('Score'), 0.039);
  // 条件: 左は黒地なので、SCORE 側と同じ淡い黄の板を敷く
  const cond = { x: r.condition.x, y: r.condition.y, w: r.condition.w, h: r.conditionFigure.y + r.conditionFigure.h - r.condition.y };
  const plate = box(layer, 'ir-fl-plate', cond);
  const condFit = fitFormula(def.condition, regionOf(cond, LAND_RATIO, { u0: 0.3, padX: 0.9, padY: 0.9 }));
  const fx = createFormula(def.condition, { imgUrl });
  fx.style.fontSize = cqw(condFit.u);
  plate.append(fx);
  // X の定義（SCORE 側。淡い黄の地の上）。印刷の表と枠は面から消してある（015 §4）ので、幅いっぱいに重ねる
  formulaBox(layer, 'ir-fl-x', r.x, def.x, regionOf(r.x, LAND_RATIO, { u0: 0.3, padX: 0.96, padY: 0.9 }), imgUrl);
  scoreTable(layer, r, catalog?.objective.get(key)?.scoreTable, imgUrl);
}

/**
 * 得点表（015 §4）。1 行目は X のしきい値（`1`・`2-3`・`4-5`・`6+`）、2 行目は得点の数字入りの結晶。X は真上の「X = 式」の行で定義されるので、表に X の列は置かない。表はカードの縁から 0.04 W 以上離す（領域 `thresholds`・`crystals` が x 543〜967）。
 * 範囲の書き方は `scoreRangeLabel`（ツールチップと共通）。列の数は得点表の行数で、幅は文字の大きさで決まる（等分しない）。
 * 結晶の数字は、アイコンの本体の重心（`iconCenters.score`）に置く（015 §3）。
 * @param {HTMLElement} layer
 * @param {any} r 領域
 * @param {unknown} table 得点表 `[[下限, 得点], ...]`
 * @param {import('./ui-sprite.js').ImgUrl} imgUrl
 */
function scoreTable(layer, r, table, imgUrl) {
  const rows = scoreTableRows(table);
  if (rows.length === 0) {
    return;
  }
  const area = { x: r.thresholds.x, y: r.thresholds.y, w: r.thresholds.w, h: r.crystals.y + r.crystals.h - r.thresholds.y };
  const grid = box(layer, 'ir-fl-score-table', area);
  grid.style.gridTemplateColumns = `repeat(${rows.length}, auto)`;
  grid.style.gridTemplateRows = `${round((r.thresholds.h / area.h) * 100)}% 1fr`;
  const [cx, cy] = CARD_REGIONS.iconCenters.score;
  const cells = rows.map((row) => ({ label: scoreRangeLabel(row, '-'), points: row.points }));
  cells.forEach((cell, i) => {
    grid.append(el('b', `ir-fl-th${i > 0 ? ' ir-fl-sep' : ''}`, cell.label));
  });
  cells.forEach((cell, i) => {
    const cellEl = el('span', `ir-fl-cell${i > 0 ? ' ir-fl-sep' : ''}`);
    const holder = el('span', 'ir-fl-crystal');
    cellEl.append(holder);
    const icon = createFormulaIcon('score', { imgUrl });
    if (icon !== undefined) {
      holder.append(icon);
    }
    const digit = el('b', 'ir-fl-crystal-n', String(cell.points));
    digit.style.left = `${round(cx * 100)}%`;
    digit.style.top = `${round(cy * 100)}%`;
    holder.append(digit);
    grid.append(cellEl);
  });
  const rule = el('span', 'ir-fl-trule');
  rule.style.top = `${round((r.thresholds.h / area.h) * 100)}%`;
  grid.append(rule);
}

// ---- 精神 ----

/** 錠前の種類の順（`card-info-model.js` の `spiritCostIcons` と同じ） */
const LOCK_ORDER = /** @type {const} */ ([['WISDOM', 'lock_wisdom'], ['EMOTION', 'lock_emotion'], ['WILL', 'lock_will']]);

/** 階層の名前の欄の最小の幅（%）。どのカードでも、道の絵の間（または左の余白）に入る幅 */
const TIER_MIN_W = 22;

/**
 * 階層の名前を置く欄。印刷の欄は「第一階層」の字の幅ちょうどなので、中心を保って `TIER_MIN_W` まで広げる（左端は 3 % まで）。
 * @param {Rect} title 印刷の欄
 * @returns {Rect}
 */
export function tierArea(title) {
  const w = Math.max(title.w, TIER_MIN_W);
  return { x: Math.max(3, title.x + (title.w - w) / 2), y: title.y, w, h: title.h };
}

/**
 * @param {HTMLElement} layer
 * @param {string} key
 * @param {any} card
 * @param {import('./ui-sprite.js').ImgUrl} imgUrl
 */
function spiritLayer(layer, key, card, imgUrl) {
  const { texts, catalog } = getFaceContext();
  const r = card.regions;
  const name = texts?.cards[key]?.name;
  if (name !== undefined) {
    const area = tierArea(r.title);
    textBox(layer, 'ir-fl-tier', area, name, fitText(name, { avail: (area.w / 100) * 0.96, max: 0.06, min: 0.04, font: SANS }).size);
  }
  textBox(layer, 'ir-fl-head', r.costTitle, _('Cost'), 0.05);
  textBox(layer, 'ir-fl-head', r.bonusTitle, _('Bonus'), 0.05);
  // COST: 錠前 + ×N
  const cost = /** @type {Record<string, number> | undefined} */ (catalog?.spirit.get(key)?.cost);
  if (cost !== undefined && !Array.isArray(cost)) {
    const items = LOCK_ORDER.filter(([type]) => (cost[type] ?? 0) > 0).map(([type, icon]) => ({ icon, n: cost[type] }));
    const body = box(layer, 'ir-fl-cost', r.costBody);
    const n = items.length;
    const region = regionOf(r.costBody, LAND_RATIO, { u0: 0.2, padX: 0.92, padY: 0.9 });
    // 1 組 = 錠前（幅 約 1 u）と、その下の ×N（0.7 u）
    const u = Math.min(region.u0, region.w / (n * 1.1 + (n - 1) * 0.25), region.h / 1.75);
    body.style.fontSize = cqw(u);
    for (const item of items) {
      const col = el('span', 'ir-fl-lock');
      const ic = createFormulaIcon(item.icon, { imgUrl });
      if (ic !== undefined) {
        col.append(ic);
      }
      if (item.n > 1) {
        col.append(el('b', 'ir-fx-t ir-fl-times', `×${item.n}`));
      }
      body.append(col);
    }
  }
  // BONUS: 式
  const src = /** @type {Record<string, string>} */ (SPIRIT_FORMULAS)[key];
  if (src !== undefined) {
    formulaBox(layer, 'ir-fl-bonus-fx', r.bonusBody, src, regionOf(r.bonusBody, LAND_RATIO, { u0: 0.26, padX: 0.9, padY: 0.88 }), imgUrl);
  }
}

// ---- 強化自我の裏 ----

/**
 * @param {HTMLElement} layer
 * @param {any} card
 */
function erevLayer(layer, card) {
  const r = card.regions;
  const text = _('Enhanced Ego');
  // パズルの列（r.name）の上の余白に置く（カードの上端から列の手前まで。枚数の札は下端のまま）
  const area = { x: r.name.x, y: 9, w: r.name.w, h: r.name.y - 9 - 3 };
  const fit = fitText(text.toUpperCase(), { avail: (area.w / 100) * 0.9, max: 0.09, min: 0.06, font: SANS });
  textBox(layer, 'ir-fl-erev', area, text, fit.size);
}
