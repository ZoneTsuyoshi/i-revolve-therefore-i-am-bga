/**
 * カード効果の式（014）の DOM。式の文字列（`effect-formula.js` の `parseFormula`）を、アイコン・記号・改行の要素にする。
 * 大きさは親の `font-size`（= 1 行の高さ u）に比例する（em）。呼び出し側が `font-size` を `cqw`（カードの幅に比例）で決める。
 * 要素はすべて `aria-hidden`（意味はカードの `aria-label` とツールチップの全文が持つ）。
 * 画像の部品（原稿から切り出して UI スプライトに入れたもの）が読めないときは、空けておく（キーの名前は出さない。014 エッジケース）。
 * © だんじり協奏曲 (Danjiri Concerto) https://x.com/danjiriconcerto
 */
import { hasUiSprite, paintUiSprite } from '../cards/card-face.js';
import { buildSvgIcon, EFFECT_ICONS, OVERLAYS } from './effect-icons.js';
import { ICON_SPEC, parseFormula } from './effect-formula.js';

/**
 * @typedef {object} FormulaContext
 * @property {import('../cards/card-face.js').ImgUrl} imgUrl 画像ファイル名 → URL（BGA では `bga.images.getImgUrl`）
 * @property {(spriteKey: string) => HTMLElement | undefined} [placeholder] 部品の代用（プレビューが、UI スプライトにまだ無い・差し替え前の原稿の絵に、試作の画像を当てる。渡して要素が返れば UI スプライトより優先する。本番では渡さない）
 */

/**
 * 画像の部品 1 つ。UI スプライトにあればスプライト、無ければ代用（あれば）、どちらも無ければ空の枠。
 * @param {Extract<import('./effect-formula.js').IconSpec, { sprite: string }>} spec
 * @param {FormulaContext} ctx
 * @returns {HTMLElement}
 */
function createRasterIcon(spec, ctx) {
    const box = document.createElement('span');
    box.className = 'ir-fx-ic ir-fx-raster';
    box.style.setProperty('--ir-fx-h', String(spec.h));
    if (spec.filter !== undefined) {
        box.style.filter = spec.filter;
    }
    const inner = document.createElement('span');
    inner.className = 'ir-fx-img';
    const stand = ctx.placeholder?.(spec.sprite);
    if (stand !== undefined) {
        inner.style.aspectRatio = String(spec.aspect);
        inner.append(stand);
    } else if (hasUiSprite(spec.sprite)) {
        paintUiSprite(inner, spec.sprite, ctx.imgUrl);
    } else {
        inner.style.aspectRatio = String(spec.aspect);
        inner.classList.add('ir-fx-empty');
    }
    box.append(inner);
    if (spec.overlay !== undefined) {
        const overlay = buildSvgIcon(OVERLAYS[spec.overlay]);
        overlay.setAttribute('class', `ir-fx-overlay ir-fx-overlay-${spec.overlay}`);
        overlay.setAttribute('preserveAspectRatio', spec.overlay === 'redline' ? 'none' : 'xMidYMid meet');
        box.append(overlay);
    }
    return box;
}

/**
 * 式の部品（アイコン）1 つの要素。キーが部品に無ければ undefined。
 * @param {string} key `ICON_SPEC` のキー
 * @param {FormulaContext} ctx
 * @returns {HTMLElement | SVGSVGElement | undefined}
 */
export function createFormulaIcon(key, ctx) {
    const spec = ICON_SPEC[key];
    if (spec === undefined) {
        return undefined;
    }
    if (spec.svg !== undefined) {
        const def = EFFECT_ICONS[spec.svg];
        if (def === undefined) {
            return undefined;
        }
        const svg = buildSvgIcon(def);
        svg.setAttribute('class', `ir-fx-ic ir-fx-svg ir-fx-svg-${spec.svg}`);
        svg.style.setProperty('--ir-fx-ar', `${def.w} / 48`);
        return svg;
    }
    return createRasterIcon(spec, ctx);
}

/**
 * 式の要素を作る。1 行ずつ `.ir-fx-line`、部品は `.ir-fx-t`（記号）と `.ir-fx-ic`（アイコン）。
 * 空白のあるところだけ `.ir-fx-sp`（左に隙間）を付ける。
 * @param {string} src 式（014 §2）
 * @param {FormulaContext} ctx
 * @returns {HTMLElement}
 */
export function createFormula(src, ctx) {
    const root = document.createElement('span');
    root.className = 'ir-fx';
    root.setAttribute('aria-hidden', 'true');
    root.dataset.irFx = src;
    for (const parts of parseFormula(src)) {
        const line = document.createElement('span');
        line.className = 'ir-fx-line';
        for (const part of parts) {
            const el = part.k === 'text' ? createText(part.text) : createFormulaIcon(part.key, ctx);
            if (el === undefined) {
                continue;
            }
            if (part.sp) {
                el.classList.add('ir-fx-sp');
            }
            line.append(el);
        }
        root.append(line);
    }
    return root;
}

/**
 * @param {string} text
 * @returns {HTMLElement}
 */
function createText(text) {
    const el = document.createElement('b');
    el.className = 'ir-fx-t';
    el.textContent = text;
    return el;
}
