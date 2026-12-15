/**
 * カード 1 枚をスプライトから描画する（仕様書 009 §10）。配置表 `ui/sprites.js`（生成物）を引く。
 * 見つからないキーでも例外を出さず、`ir-sprite-missing` を付けて空の面にする。
 * © だんじり協奏曲 (Danjiri Concerto) https://x.com/danjiriconcerto
 */
import { CARDS, SHEETS, ZOOM } from '../ui/sprites.js';
import { buildFaceLayer, onFaceFontsReady } from './card-face-layer.js';
import { gridCellStyle, isPortraitKey } from './sprite-css.js';
import { hasUiSprite, paintUiSprite } from './ui-sprite.js';

/** @typedef {'base' | 'zoom'} Tier */

/** 直近の画像 URL の関数。書体の読み込みが終わったあとの層の作り直し（名前の測り直し）に使う */
/** @type {ImgUrl | null} */
let lastImgUrl = null;

// 書体（EB Garamond）の読み込みが終わったら、すでにある層を作り直して名前の幅を測り直す（015 §5.4。1 回だけ）
onFaceFontsReady(() => {
  if (lastImgUrl === null || typeof document === 'undefined') {
    return;
  }
  for (const div of document.querySelectorAll('[data-ir-layer-key]')) {
    if (div instanceof HTMLElement && div.dataset.irKey !== undefined) {
      delete div.dataset.irLayerKey;
      syncFaceLayer(div, div.dataset.irKey, lastImgUrl);
    }
  }
});
/** @typedef {{ sheet: string, col: number, row: number }} CardCell */
/** @typedef {{ file: string, w: number, h: number, cols?: number, rows?: number }} SheetInfo */

// 生成物の型は個別のキーのリテラルになるので、キーの文字列で引けるように型を広げる
const CARD_TABLE = /** @type {Record<string, CardCell>} */ (/** @type {unknown} */ (CARDS));
const ZOOM_TABLE = /** @type {Record<string, CardCell>} */ (/** @type {unknown} */ (ZOOM));
const SHEET_TABLE = /** @type {Record<string, SheetInfo>} */ (/** @type {unknown} */ (SHEETS));
/** @typedef {(file: string) => string} ImgUrl 画像ファイル名 → URL（BGA では `bga.images.getImgUrl`） */

/**
 * キーが配置表にあるか。
 * @param {string} key
 * @param {Tier} [tier]
 * @returns {boolean}
 */
export function hasCard(key, tier = 'base') {
  return (tier === 'zoom' ? ZOOM_TABLE : CARD_TABLE)[key] !== undefined;
}

/**
 * 要素の背景にカードの面を描く。大きさは要素（CSS）が決める。
 * ZOOM に無いキー（裏面）は base にフォールバックする。
 * @param {HTMLElement} div
 * @param {string} key `M001`・`Rev1B`・`F01`・`R1A`・`I01`・`E01`・`O001` など（仕様書 009 §10.3）
 * @param {ImgUrl} imgUrl
 * @param {Tier} [tier]
 */
export function paintCardFace(div, key, imgUrl, tier = 'base') {
  lastImgUrl = imgUrl;
  const cell = (tier === 'zoom' ? ZOOM_TABLE[key] : undefined) ?? CARD_TABLE[key];
  const sheet = cell === undefined ? undefined : SHEET_TABLE[cell.sheet];
  div.dataset.irKey = key;
  div.classList.add('ir-face');
  div.classList.toggle('ir-sprite-missing', cell === undefined || sheet === undefined);
  syncFaceLayer(div, key, imgUrl);
  if (cell === undefined || sheet === undefined || sheet.cols === undefined || sheet.rows === undefined) {
    div.style.backgroundImage = '';
    return;
  }
  const bg = gridCellStyle(cell, { cols: sheet.cols, rows: sheet.rows });
  div.style.backgroundImage = `url(${imgUrl(sheet.file)})`;
  div.style.backgroundSize = bg.size;
  div.style.backgroundPosition = bg.position;
}

/**
 * 面の上の層（名前・数字・効果の式。仕様書 012 §10・014）を、キーに合わせて 1 か所で作り直す（唯一の入口）。
 * 使い回し（bga-cards がカード要素のキーを替える）で古い層が残らないよう、キーが同じで層があるときだけ残し、それ以外は必ず消して作り直す。
 * 裏面・不明なキー（`Rev1B`・`Frev1`・空）には層を作らない（表の情報を DOM・data 属性に入れない）。
 * @param {HTMLElement} div
 * @param {string} key
 * @param {ImgUrl} imgUrl
 */
function syncFaceLayer(div, key, imgUrl) {
  const existing = Array.from(div.children).filter((child) => child.classList.contains('ir-face-layer'));
  if (existing.length === 1 && existing[0].getAttribute('data-ir-layer-key') === key && div.dataset.irLayerKey === key) {
    return;
  }
  for (const layer of existing) {
    layer.remove();
  }
  delete div.dataset.irLayerKey;
  /** @type {HTMLElement | null} */
  let layer = null;
  try {
    layer = buildFaceLayer(key, imgUrl);
  } catch (error) {
    // 層だけを諦める。1 枚の文字・数値の不備で、盤面全体の描画を止めない（013 §3.10 N-15 と同じ考え）
    console.error('[IR] face layer failed', key, error);
  }
  if (layer !== null) {
    div.append(layer);
    div.dataset.irLayerKey = key;
  }
}

export { hasUiSprite, isPortraitKey, paintUiSprite };
