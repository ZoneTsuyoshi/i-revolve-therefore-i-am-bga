/**
 * 面の上の層（`card-face-layer.js`）が引く文字とカードの数値の受け渡し口。Game.js が setup で 1 回だけ入れる。
 * 入れる前（テスト・プレビューの途中）は空で、名前・数字を出さずに式だけを出す。
 * © だんじり協奏曲 (Danjiri Concerto) https://x.com/danjiriconcerto
 */
import { indexCatalog } from '../ui/card-info-model.js';

/** @type {{ texts: import('../ui/texts.js').CardTexts | null, catalog: import('../ui/card-info-model.js').CatalogIndex | null }} */
const context = { texts: null, catalog: null };

/**
 * @param {{ texts: import('../ui/texts.js').CardTexts, catalog: import('../ui/card-info-model.js').Catalog | null | undefined }} next
 */
export function setFaceContext(next) {
  context.texts = next.texts;
  context.catalog = indexCatalog(next.catalog);
}

export function getFaceContext() {
  return context;
}
