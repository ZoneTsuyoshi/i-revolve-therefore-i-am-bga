/**
 * UI スプライト（トークン・ミープル・鍵・アイコン）の描画（仕様書 009 §10）。`card-face.js`（カードの面とその上の層）と、式の DOM（`ui/effect-formula-dom.js`）が使う。
 * 循環した読み込みを避けるため、カードの面（`card-face.js`）から分けてある。
 * © だんじり協奏曲 (Danjiri Concerto) https://x.com/danjiriconcerto
 */
import { buildVectorIcon } from '../ui/effect-icons.js';
import { ICON_VECTORS } from '../ui/icon-vectors.js';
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
  // 単純な絵（歯車・山札・場札・足跡など）は、原稿のベクターをインライン SVG にする（縮めてもギザギザにならない）
  const vec = /** @type {Record<string, { w: number, h: number, shapes: any[] }>} */ (ICON_VECTORS)[key];
  if (vec !== undefined) {
    div.dataset.irUi = key;
    div.classList.add('ir-ui-sprite', 'ir-ui-vec');
    div.classList.remove('ir-sprite-missing', 'ir-ui-dual');
    div.style.backgroundImage = '';
    for (const child of Array.from(div.children)) {
      child.remove();
    }
    div.append(buildVectorIcon(vec));
    div.style.aspectRatio = `${vec.w} / ${vec.h}`;
    return;
  }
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
  div.style.aspectRatio = `${rect.w} / ${rect.h}`;
  // 小さい版（キーそのまま）と大きい版（キー + `_l`）を持つ絵は、どちらも変数に持ち、CSS が表示の大きさ × devicePixelRatio に近いほうを選ぶ
  const large = UI_TABLE[`${key}_l`];
  if (large !== undefined && large.sheet === rect.sheet) {
    const lbg = rectStyle(large, sheet);
    div.classList.add('ir-ui-dual');
    div.style.setProperty('--ir-sp-size', bg.size);
    div.style.setProperty('--ir-sp-pos', bg.position);
    div.style.setProperty('--ir-sp-size-l', lbg.size);
    div.style.setProperty('--ir-sp-pos-l', lbg.position);
    div.style.backgroundSize = '';
    div.style.backgroundPosition = '';
    return;
  }
  div.classList.remove('ir-ui-dual');
  div.style.backgroundSize = bg.size;
  div.style.backgroundPosition = bg.position;
}

