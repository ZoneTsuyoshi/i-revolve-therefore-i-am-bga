/**
 * ステータスバーに出す効果の式の小さな札（仕様書 016 B-2・B-8）。カードの面と同じベージュの地に、式（`effect-formulas.js`）を 1 行で置く。
 * 式の中身は面の層と同じ表から引き、改行（` / `）は空白に直す。翻訳の対象にしない（全文はカード名のツールチップ）。
 * © だんじり協奏曲 (Danjiri Concerto) https://x.com/danjiriconcerto
 */
import { keyKind } from './card-info-model.js';
import { createFormula } from './effect-formula-dom.js';
import { measureFormula } from './effect-formula.js';
import { EGO_FORMULAS, FLOOR_FORMULAS, MEMORY_EFFECT_FORMULAS, SPIRIT_FORMULAS, recallFormula } from './effect-formulas.js';

/** 札の 1 行の高さ（px）。18px のアイコン（いちばん低い部品は高さの 0.8 倍）と 12px の記号（0.7 倍）を下回らない大きさ */
const CHIP_U = 24;

/** 出典の種類（`keyKind`）→ 効果の式の表 */
const TABLES = /** @type {Record<string, Record<string, string>>} */ ({
    memory: MEMORY_EFFECT_FORMULAS,
    ego: EGO_FORMULAS,
    floor: FLOOR_FORMULAS,
    spirit: SPIRIT_FORMULAS,
});

/**
 * 出典の効果の式（1 行）。想起効果（`spec` が `RC-` で始まる、または 2 回目の確認）は、出典の想い出カードの想起効果の式。
 * @param {{ source: string, spec?: string, recall?: boolean, catalog?: any }} options `catalog` は `gamedatas.catalog`
 * @returns {string | undefined} 分からなければ undefined
 */
export function chipFormula({ source, spec = '', recall = false, catalog }) {
    let formula;
    if (recall || spec.startsWith('RC-')) {
        const id = Array.isArray(catalog?.memory) ? catalog.memory.find((/** @type {any} */ row) => row?.id === source)?.recall : undefined;
        formula = id === undefined ? undefined : recallFormula(id, false);
    } else {
        formula = TABLES[keyKind(source) ?? '']?.[source];
    }
    return formula?.replaceAll(' / ', ' ');
}

/**
 * 式の札の HTML。幅の狭い画面では、式の長さに合わせて縮む（画面の幅の 78% まで）。
 * @param {string | undefined} formula `chipFormula` の戻り値
 * @param {(file: string) => string} imgUrl
 * @returns {string} 式が無ければ空文字
 */
export function formulaChipHtml(formula, imgUrl) {
    if (formula === undefined) {
        return '';
    }
    const width = measureFormula(formula).w.toFixed(2);
    const svg = createFormula(formula, { imgUrl }).outerHTML ?? '';
    return `<span class="ir-fx-chip" style="font-size: min(${CHIP_U}px, calc(78vw / ${width}))">${svg}</span>`;
}
