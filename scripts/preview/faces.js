// 全カードの面（文字なしの画像 + 面の上の層。012・014）の一覧のプレビュー。実物の `paintCardFace` で全カードを並べ、はみ出し・アイコンと数字の大きさ・名前の収まりを測る。
// 開き方: npm run preview で起動し、/scripts/preview/faces.html を開く。引数: `w`（想い出カードの幅 px。カンマ区切り。既定 99,128,176）、`lw`（横長の幅。既定 118,137,176）、
// `fw`（床の幅。既定 166,160,89,81）、`zoom`（1 でツールチップの拡大の大きさも並べる。既定 1）、`only`（mem / ego / enhanced / goal / spirit / floor / zoom）、
// `from`・`count`（想い出カードの範囲）、`pseudo=1`（名前を約 40% 長くする疑似翻訳）。警告は `window.__facesReport` と画面の上に出す。
import { paintCardFace } from '/src/modules/js/cards/card-face.js';
import { faceFontsLoaded } from '/src/modules/js/cards/card-face-layer.js';
import { setFaceContext } from '/src/modules/js/cards/face-context.js';
import { buildCardTexts } from '/src/modules/js/ui/texts.js';

const params = new URLSearchParams(location.search);
const list = (/** @type {string} */ name, /** @type {number[]} */ fallback) =>
  params.has(name) ? /** @type {string} */ (params.get(name)).split(',').map(Number) : fallback;
const MEM_WIDTHS = list('w', [99, 128, 176]);
const LAND_WIDTHS = list('lw', [118, 137, 176]);
const FLOOR_WIDTHS = list('fw', [166, 160, 89, 81]);
const only = params.get('only');
const show = (/** @type {string} */ part) => only === null || only === part;
const pseudo = params.get('pseudo') === '1';

const MEM_RATIO = 1006 / 722;
const LAND_RATIO = 723 / 1007;
/** 下限: 想い出は幅 128 px で 18 px = 0.14 W（アイコンの高さ）・数字 0.095 W。横長・床は 18 px・12 px */
const MIN = { memIcon: 0.14, memText: 0.095, iconPx: 18, textPx: 12 };

const imgUrl = (/** @type {string} */ file) => `/src/img/${file}`;
const catalog = await (await fetch('/scripts/preview/fixtures/catalog.json')).json();
const texts = buildCardTexts();
if (pseudo) {
  // 疑似翻訳: 名前を約 40% 長くする（末尾に先頭の文字列を足す）
  for (const t of Object.values(texts.cards)) {
    if (typeof t.name === 'string' && !/^[A-Z]+$/.test(t.name) && !/^Tier/.test(t.name)) {
      t.name = `${t.name} ${t.name.slice(0, Math.ceil(t.name.length * 0.4))}`;
    }
  }
}
setFaceContext({ texts, catalog });

const root = /** @type {HTMLElement} */ (document.getElementById('faces-root'));
/** @type {string[]} */
const warnings = [];
let measured = 0;

/**
 * @param {string} tag
 * @param {string} [cls]
 * @param {string} [text]
 * @returns {HTMLElement}
 */
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls !== undefined) {
    e.className = cls;
  }
  if (text !== undefined) {
    e.textContent = text;
  }
  return e;
}

/**
 * カード 1 枚を並べる。
 * @param {HTMLElement} grid
 * @param {string} key
 * @param {number} W
 * @param {number} ratio
 * @param {'base' | 'zoom'} tier
 */
function addCard(grid, key, W, ratio, tier = 'base') {
  const item = el('div', 'faces-item');
  const cell = el('div', 'faces-card');
  cell.style.width = `${W}px`;
  cell.style.height = `${Math.round(W * ratio)}px`;
  cell.dataset.irW = String(W);
  const face = el('div', 'ir-card');
  face.style.cssText = 'width:100%;height:100%;position:relative';
  paintCardFace(face, key, imgUrl, tier);
  cell.append(face);
  item.append(cell, el('div', 'faces-cap', key));
  grid.append(item);
}

/** 描画後に全部の層を測る */
function audit() {
  for (const c of root.querySelectorAll('.faces-card')) {
    const cell = /** @type {HTMLElement} */ (c);
    const W = Number(cell.dataset.irW);
    const layer = /** @type {HTMLElement | null} */ (cell.querySelector('.ir-face-layer'));
    const key = /** @type {HTMLElement} */ (cell.querySelector('[data-ir-key]')).dataset.irKey ?? '';
    const memory = /^M/.test(key);
    const floor = /^F/.test(key);
    if (layer === null) {
      warnings.push(`${key} W=${W}: 層が無い`);
      continue;
    }
    measured += 1;
    const problems = [];
    for (const b of layer.querySelectorAll('.ir-fl-box')) {
      const box = /** @type {HTMLElement} */ (b);
      if (getComputedStyle(box).display === 'none') {
        continue;
      }
      const br = box.getBoundingClientRect();
      // 中身（式・床アクション・錠前の列・文字）が箱からはみ出さないか
      for (const inner of box.querySelectorAll('.ir-fx, .ir-fl-act, .ir-fl-lock, .ir-fl-token, .ir-fl-foot')) {
        const fr = inner.getBoundingClientRect();
        if (fr.width > br.width + 0.8 || fr.height > br.height + 0.8) {
          problems.push(`はみ出し ${box.className.replace('ir-fl-box ', '')}（${fr.width.toFixed(1)}×${fr.height.toFixed(1)} / 枠 ${br.width.toFixed(1)}×${br.height.toFixed(1)}）`);
          box.classList.add('faces-over');
        }
      }
      if (box.firstChild !== null && box.firstChild.nodeType === Node.TEXT_NODE) {
        const range = document.createRange();
        range.selectNodeContents(box);
        const rr = range.getBoundingClientRect();
        if (rr.width > br.width + 0.8 || (getComputedStyle(box).whiteSpace !== 'nowrap' && rr.height > br.height + 0.8)) {
          problems.push(`文字のはみ出し ${box.className.replace('ir-fl-box ', '')} "${box.textContent}"（${rr.width.toFixed(1)}×${rr.height.toFixed(1)} / 枠 ${br.width.toFixed(1)}×${br.height.toFixed(1)}）`);
          box.classList.add('faces-over');
        }
      }
      // 式の大きさ（1 行の高さ u。アイコンの見かけの下限と数字 0.7 u の下限）
      const fx = /** @type {HTMLElement | null} */ (box.querySelector('.ir-fx, .ir-fl-act'));
      if (fx !== null && !box.classList.contains('ir-fl-bonus')) {
        const u = parseFloat(getComputedStyle(fx).fontSize);
        const minIcon = memory ? MIN.memIcon * W : MIN.iconPx;
        const minText = memory ? MIN.memText * W : MIN.textPx;
        const hasNumber = fx.querySelector('.ir-fx-t') !== null;
        const numPx = hasNumber ? parseFloat(getComputedStyle(/** @type {Element} */ (fx.querySelector('.ir-fx-t'))).fontSize) : u;
        if (u < minIcon - 0.05) {
          problems.push(`アイコン ${u.toFixed(1)}px < ${minIcon.toFixed(1)}px（${box.className.replace('ir-fl-box ', '')} ${fx.dataset.irFx ?? ''}）`);
        }
        if (hasNumber && numPx < minText - 0.05) {
          problems.push(`数字 ${numPx.toFixed(1)}px < ${minText.toFixed(1)}px（${box.className.replace('ir-fl-box ', '')}）`);
        }
      }
    }
    // 名前（1 行に収めた幅 W に対する比）
    for (const n of layer.querySelectorAll('.ir-fl-name, .ir-fl-room, .ir-fl-ego-name')) {
      const name = /** @type {HTMLElement} */ (n);
      if (name.dataset.irFit === '2') {
        problems.push(`名前が 2 行（${name.textContent}）`);
      }
    }
    // 目標の得点表は、カードの縁・黄色の地の左端から 0.04 W 以上内側（角の丸み・枠に掛からない。015 §4）
    for (const t of layer.querySelectorAll('.ir-fl-score-table')) {
      const lr = layer.getBoundingClientRect();
      const m = 0.04 * lr.width;
      for (const cellNode of t.querySelectorAll('.ir-fl-th, .ir-fl-cell')) {
        const cr = cellNode.getBoundingClientRect();
        if (cr.right > lr.right - m + 0.5 || cr.left < lr.left + lr.width * 0.5 + m - 0.5) {
          problems.push(`得点表が縁の余白に掛かる（${cellNode.textContent}: 右 ${(lr.right - cr.right).toFixed(1)}px・左 ${(cr.left - lr.left - lr.width / 2).toFixed(1)}px。必要 ${m.toFixed(1)}px）`);
          break;
        }
      }
    }
    if (floor) {
      const num = layer.querySelector('.ir-fl-n');
      if (num !== null && parseFloat(getComputedStyle(num).fontSize) < MIN.textPx - 0.05) {
        problems.push(`床の数字 ${parseFloat(getComputedStyle(num).fontSize).toFixed(1)}px < 12px`);
      }
    }
    if (problems.length > 0) {
      cell.classList.add('faces-bad');
      warnings.push(`${key} W=${W}: ${problems.join(' / ')}`);
    }
  }
}

/**
 * @param {string} title
 * @param {string[]} keys
 * @param {number[]} widths
 * @param {number} ratio
 * @param {'base' | 'zoom'} [tier]
 */
function section(title, keys, widths, ratio, tier = 'base') {
  for (const W of widths) {
    root.append(el('h2', undefined, `${title}（幅 ${W}px）`));
    const grid = el('div', 'faces-grid');
    for (const key of keys) {
      addCard(grid, key, W, ratio, tier);
    }
    root.append(grid);
  }
}

const memoryKeys = catalog.memory.map((/** @type {{ id: string }} */ m) => m.id);
const from = Number(params.get('from') ?? 1);
const count = Number(params.get('count') ?? 99);
const mem = memoryKeys.filter((/** @type {string} */ k) => Number(k.slice(1)) >= from && Number(k.slice(1)) < from + count);
const ids = (/** @type {{ id?: string, code?: string }[]} */ defs) => defs.map((d) => d.code ?? d.id ?? '');
const egoIds = ids(catalog.ego);

if (show('mem')) {
  section('想い出カード', mem, MEM_WIDTHS, MEM_RATIO);
}
if (show('ego')) {
  section('初期自我', egoIds.filter((k) => k.startsWith('I')), LAND_WIDTHS, LAND_RATIO);
}
if (show('enhanced')) {
  section('強化自我（と裏）', [...egoIds.filter((k) => k.startsWith('E')), 'Erev'], LAND_WIDTHS, LAND_RATIO);
}
if (show('goal')) {
  section('目標', ids(catalog.objective), LAND_WIDTHS, LAND_RATIO);
}
if (show('spirit')) {
  section('精神', ids(catalog.spirit), LAND_WIDTHS, LAND_RATIO);
}
if (show('floor')) {
  section('床', ids(catalog.floor), FLOOR_WIDTHS, LAND_RATIO);
}
if (show('zoom') && params.get('zoom') !== '0') {
  section('ツールチップの拡大（縦長）', ['M001', 'M052', 'M095', 'M090'], [300], MEM_RATIO, 'zoom');
  section('ツールチップの拡大（横長）', ['F01', 'F07', 'F12', 'I03', 'E02', 'O003', 'R2', 'R3A', 'R5'], [360], LAND_RATIO, 'zoom');
}

await faceFontsLoaded();
await document.fonts.ready;
await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
audit();

const summary = /** @type {HTMLElement} */ (document.getElementById('faces-summary'));
summary.textContent = `カード ${measured} 枚を測定。警告 ${warnings.length} 件（想い出は幅 ${MEM_WIDTHS.join('・')}px、横長は ${LAND_WIDTHS.join('・')}px、床は ${FLOOR_WIDTHS.join('・')}px。デバイスピクセル比 ${window.devicePixelRatio}${pseudo ? '。疑似翻訳' : ''}）`;
summary.classList.toggle('bad', warnings.length > 0);
for (const w of warnings) {
  root.before(el('div', 'faces-warn', w));
}
/** @type {any} */ (window).__facesReport = { measured, warnings };
document.documentElement.dataset.ready = '1';
