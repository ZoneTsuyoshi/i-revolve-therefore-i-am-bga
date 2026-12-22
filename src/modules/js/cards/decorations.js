/**
 * カードの要素に置き場ごとに足す飾り（使用済み・下の枚数・エネルギー・目標の注記・操作の印）を外す（仕様書 016 C-6）。
 * bga-cards はカードを別の Stock へ移すとき要素を作り直さないので、移す前に外す。移った先の飾りは、移したあとに付け直す。
 * 面の層（`.ir-face-layer`）と英語名（`.ir-caption`）はカードそのものの部品なので残す。
 * © だんじり協奏曲 (Danjiri Concerto) https://x.com/danjiriconcerto
 */
import { setSubject, unmarkElement } from './selection.js';

/** 置き場ごとの飾りの子要素 */
const BADGES = ['ir-used-band', 'ir-under-badge', 'ir-energy-badge', 'ir-goal-badge', 'ir-goal-points'];

/**
 * @param {any} stock bga-cards の Stock（無ければ何もしない）
 * @param {number | string} id カードの ID
 */
export function stripDecorations(stock, id) {
    const card = stock?.getCards().find((/** @type {{ id: unknown }} */ c) => String(c.id) === String(id));
    const element = card === undefined ? undefined : stock.getCardElement(card);
    if (!(element instanceof HTMLElement)) {
        return;
    }
    element.classList.remove('ir-tapped');
    unmarkElement(element);
    setSubject(element, false);
    for (const name of BADGES) {
        element.querySelector(`.${name}`)?.remove();
    }
}
