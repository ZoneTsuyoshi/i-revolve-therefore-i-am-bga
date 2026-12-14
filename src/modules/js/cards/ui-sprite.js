/**
 * UI スプライト（トークン・ミープル・鍵・アイコン）の描画（仕様書 009 §10）。`card-face.js`（カードの面とその上の層）と、式の DOM（`ui/effect-formula-dom.js`）が使う。
 * 循環した読み込みを避けるため、カードの面（`card-face.js`）から分けてある。
 * © だんじり協奏曲 (Danjiri Concerto) https://x.com/danjiriconcerto
 */
import { SHEETS, UI } from '../ui/sprites.js';
import { rectStyle } from './sprite-css.js';

const SHEET_TABLE = /** @type {Record<string, { file: string, w: number, h: number, cols?: number, rows?: number }>} */ (/** @type {unknown} */ (SHEETS));
const UI_TABLE = /** @type {Record<string, { sheet: string, x: number, y: number, w: number, h: number }>} */ (/** @type {unknown} */ (UI));
/** @typedef {(file: string) => string} ImgUrl 画像ファイル名 → URL（BGA では `bga.images.getImgUrl`） */

/**
 * UI スプライトにキーがあるか（効果の式の部品が、スプライトに入ったかどうかの判定。014）。
 * @param {string} key
 * @returns {boolean}
 */
export function hasUiSprite(key) {
  return UI_TABLE[key] !== undefined && SHEET_TABLE[UI_TABLE[key].sheet] !== undefined;
}

/**
 * 要素の背景に UI スプライト（トークン・ミープル・キューブ・鍵・アイコン）を描く。要素の縦横比は矩形の w : h に合わせること。
 * @param {HTMLElement} div
 * @param {string} key `token_light`・`meeple_red`・`key_wisdom` など
 * @param {ImgUrl} imgUrl
 */
export function paintUiSprite(div, key, imgUrl) {
  const rect = UI_TABLE[key];
  const sheet = rect === undefined ? undefined : SHEET_TABLE[rect.sheet];
  div.dataset.irUi = key;
  div.classList.add('ir-ui-sprite');
  div.classList.toggle('ir-sprite-missing', rect === undefined || sheet === undefined);
  if (rect === undefined || sheet === undefined) {
    div.style.backgroundImage = '';
    return;
  }
  const bg = rectStyle(rect, sheet);
  div.style.backgroundImage = `url(${imgUrl(sheet.file)})`;
  div.style.backgroundSize = bg.size;
  div.style.backgroundPosition = bg.position;
  div.style.aspectRatio = `${rect.w} / ${rect.h}`;
}

