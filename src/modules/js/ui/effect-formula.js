/**
 * カード効果の式（014 §2）の分割・大きさの見積り・枠への収め方。DOM にも生成物にも依存しない純粋なモジュール（単体テストから読み込める）。
 *
 * 式は 1 つの文字列。`{key}` はアイコン、` / ` は改行、`=>` は ⇒、それ以外は太字の記号（`+1`・`×3`・`≥4`・`:`・`(`・`X` など）。
 * 空白のあるところだけ部品の間をあける（`{will}{wisdom}`・`MAX({will},{wisdom})` はあけない）。翻訳の対象にしない（`_()` を通さない）。
 * 式のデータそのものは `effect-formulas.js`、DOM は `effect-formula-dom.js`、図形は `effect-icons.js`。
 * © だんじり協奏曲 (Danjiri Concerto) https://x.com/danjiriconcerto
 */
import { EFFECT_ICONS } from './effect-icons.js';
import { ICON_VECTORS } from './icon-vectors.js';

/**
 * @typedef {{ k: 'icon', key: string, sp: boolean } | { k: 'text', text: string, sp: boolean }} FormulaPart
 * 部品。`sp` は「手前に空白があるか」（あれば隙間をあける）。⇒ は `{ k: 'icon', key: 'arrow' }`。
 */

/**
 * 式の中の `{key}` から引く部品の仕様。
 * - `svg`: `effect-icons.js` の図形（高さ 48 の座標。幅は `EFFECT_ICONS[svg].w / 48`）
 * - `vec`: 原稿（icons.ai）のパスをそのまま取り出したベクター（`icon-vectors.js`。単純な絵。小さく表示してもギザギザにならない）。`aspect` は取り出した絵の幅 / 高さ
 * - `sprite`: UI スプライトのキー（原稿の `icons.ai` から切り出したもの。別の担当が `ir_ui` に足す）。`aspect` = 幅 / 高さ
 * - `h`: 部品の高さ（単位 u = 式の 1 行の高さ）。原稿の絵は縦横の釣り合いが違うので、見かけが揃うよう個別に決める（試作 `final2.py` の値）
 * - `overlay`: 原稿の絵に重ねる飾り（`cross` = 白縁の×、`redline` = 下の赤い線）
 * - `filter`: CSS の filter（灰色の錠前など）
 * @typedef {{ svg: string, sprite?: undefined, vec?: undefined } | { sprite: string, aspect: number, h: number, overlay?: 'cross' | 'redline', filter?: string, svg?: undefined, vec?: undefined } | { vec: string, aspect: number, h: number, overlay?: 'cross' | 'redline', filter?: string, svg?: undefined, sprite?: undefined }} IconSpec
 */

/** @type {(sprite: string, aspect: number, h?: number, extra?: { overlay?: 'cross' | 'redline', filter?: string }) => IconSpec} */
const raster = (sprite, aspect, h = 1, extra = {}) => ({ sprite, aspect, h, ...extra });
/** 原稿のベクター（`icon-vectors.js`）。縦横比は取り出した絵のとおり。 @type {(key: string, h?: number, extra?: { overlay?: 'cross' | 'redline', filter?: string }) => IconSpec} */
const ink = (key, h = 1, extra = {}) => ({ vec: key, aspect: ICON_VECTORS[key].w / ICON_VECTORS[key].h, h, ...extra });
/** @type {(svg: string) => IconSpec} */
const vector = (svg) => ({ svg });

/** @type {Record<string, IconSpec>} */
export const ICON_SPEC = {
    // 効果の種類（印刷と同じ。砂時計・歯車・∞・稲妻・手）
    turn_start: ink('kind_turn_start'),
    activated: ink('kind_activated', 0.86),
    constant: ink('kind_constant', 0.58),
    instant: ink('kind_instant', 0.86),
    held: ink('kind_held', 0.86),
    // アクション（筆・脳・足跡と扉）
    construct: raster('act_construct', 105 / 98),
    analyze: raster('act_analysis', 91 / 98),
    move: ink('move_phase'),
    foot: ink('icon_foot'),
    token_analysis: raster('token_analysis', 1),
    token_compose: raster('token_compose', 1),
    // カードを得る・捨てる
    draw: ink('icon_draw'),
    open: ink('icon_open', 0.95),
    open_row: vector('open_row'),
    discard: ink('icon_discard'),
    // 資源
    light: raster('token_light', 1),
    wildkey: raster('token_wildkey', 1),
    wildkey_unused: raster('token_wildkey', 1, 1, { overlay: 'cross' }),
    // 人格のいない部屋（灰色の人格に×。I05）
    no_meeple: ink('meeple_gray', 0.95, { overlay: 'cross' }),
    energy: raster('icon_energy', 93 / 98, 0.92),
    // 塊（エネルギー）に太い × を SVG で重ねる（16〜20px でも崩れない。V-2。スプライトの icon_energy_free は × が細く、小さいとつぶれる）
    energy_free: raster('icon_energy', 93 / 98, 0.92, { overlay: 'cross' }),
    score: raster('icon_score', 62 / 98),
    wisdom: raster('key_wisdom', 44 / 98),
    will: raster('key_will', 32 / 98),
    emotion: raster('key_emotion', 43 / 98),
    wild: raster('key_wild', 47 / 98),
    lock_any: raster('lock_wisdom', 109 / 98, 0.86, { filter: 'grayscale(1) brightness(1.05)' }),
    lock_wisdom: raster('lock_wisdom', 109 / 98, 0.9),
    lock_will: raster('lock_will', 112 / 98, 0.9),
    lock_emotion: raster('lock_emotion', 110 / 98, 0.9),
    // つなぎ
    swap: ink('icon_swap', 0.8),
    alt: vector('alt'),
    arrow: vector('arrow'),
    or: vector('per'),
    // 新しい部品（SVG）
    mem: vector('mem'),
    mem_back: vector('mem_back'),
    mem1: vector('mem1'),
    mem2: vector('mem2'),
    floor: vector('floor'),
    floor1: vector('floor1'),
    spirit: vector('spirit'),
    spirit_empty: vector('spirit_empty'),
    room1: vector('room1'),
    room2: vector('room2'),
    recall: vector('recall'),
    with_other: vector('with_other'),
    pass_other: vector('pass_other'),
    meeple_go: vector('meeple_go'),
    first: vector('first'),
    tier_up: vector('tier_up'),
    tier: vector('tier'),
    tap: vector('tap'),
    built: vector('built'),
    under: vector('under'),
    per: vector('per'),
    warp: vector('warp'),
    ego: raster('tile_enhanced_ego', 318 / 82, 0.9),
    win: vector('win'),
    hand: vector('hand'),
    turn_end: ink('kind_turn_start', 1, { overlay: 'redline' }),
};

/** 効果の種類の印（式の先頭）→ `EffectKind`（PHP の素材）。 */
export const KIND_KEYS = /** @type {const} */ ({
    turn_start: 'TURN_START',
    activated: 'ACTIVATED',
    constant: 'CONSTANT',
    instant: 'INSTANT',
    held: 'HELD',
});

/** 隙間（単位 u）。空白のある部品の間。 */
const GAP = 0.14;
/** 行と行の間（単位 u） */
const LINE_GAP = 0.08;
/** 記号の文字の大きさ（単位 u）。アイコンの高さの下限 0.14 W のとき数字は 0.098 W（下限 0.095 W を守る。014 §6） */
export const TEXT_SIZE = 0.7;

/** 太字の Arial の文字幅（em）。表に無い文字は `DEFAULT_ADVANCE`。 */
const ADVANCE = {
    0: 0.556, 1: 0.556, 2: 0.556, 3: 0.556, 4: 0.556, 5: 0.556, 6: 0.556, 7: 0.556, 8: 0.556, 9: 0.556,
    '+': 0.584, '−': 0.584, '×': 0.584, '≥': 0.549, '≤': 0.549, ':': 0.333, '=': 0.584, '(': 0.333, ')': 0.333, ',': 0.278,
    '·': 0.333, '.': 0.278, '/': 0.278, X: 0.667, M: 0.833, A: 0.722, V: 0.667, I: 0.278, L: 0.611, '…': 1, '?': 0.611,
};
const DEFAULT_ADVANCE = 0.667;

/**
 * 式を行と部品に分ける。
 * @param {string} src
 * @returns {FormulaPart[][]}
 */
export function parseFormula(src) {
    return src.split(/\s\/\s/).map((line) => {
        /** @type {FormulaPart[]} */
        const parts = [];
        let sp = false;
        for (const match of line.matchAll(/\{([a-z0-9_]+)\}|=>|\s+|[^\s{}]+/g)) {
            const token = match[0];
            if (/^\s+$/.test(token)) {
                sp = true;
                continue;
            }
            if (match[1] !== undefined) {
                parts.push({ k: 'icon', key: match[1], sp });
            } else if (token === '=>') {
                parts.push({ k: 'icon', key: 'arrow', sp });
            } else {
                parts.push({ k: 'text', text: token.replaceAll('-', '−'), sp });
            }
            sp = false;
        }
        return parts;
    });
}

/**
 * 式の中のアイコンのキー（重複を除く）。
 * @param {string} src
 * @returns {string[]}
 */
export function formulaKeys(src) {
    return [...new Set(parseFormula(src).flat().flatMap((p) => (p.k === 'icon' ? [p.key] : [])))];
}

/**
 * アイコン 1 つの見かけ（単位 u: 高さ `h`、幅 `w`）。キーが部品に無いとき undefined。
 * @param {string} key
 * @returns {{ w: number, h: number } | undefined}
 */
export function iconBox(key) {
    const spec = ICON_SPEC[key];
    if (spec === undefined) {
        return undefined;
    }
    if (spec.svg !== undefined) {
        const def = EFFECT_ICONS[spec.svg];
        return def === undefined ? undefined : { w: def.w / 48, h: 1 };
    }
    return { w: spec.aspect * spec.h, h: spec.h };
}

/**
 * 記号の文字列の幅（単位 u）。
 * @param {string} text
 * @returns {number}
 */
export function textWidth(text) {
    let em = 0;
    for (const ch of text) {
        em += /** @type {Record<string, number>} */ (ADVANCE)[ch] ?? DEFAULT_ADVANCE;
    }
    return em * TEXT_SIZE;
}

/**
 * 式の自然な大きさ（単位 u。1 行の高さ = 1）。
 * @param {string} src
 * @returns {{ w: number, h: number, lines: number[], minIcon: number }} `minIcon` は式の中で最も低いアイコンの高さ（u）
 */
export function measureFormula(src) {
    const lines = parseFormula(src).map((parts) => {
        let width = 0;
        parts.forEach((p, i) => {
            if (i > 0 && p.sp) {
                width += GAP;
            }
            width += p.k === 'text' ? textWidth(p.text) : (iconBox(p.key)?.w ?? 0);
        });
        return width;
    });
    const minIcon = Math.min(
        1,
        ...parseFormula(src).flat().flatMap((p) => (p.k === 'icon' && p.key !== 'arrow' ? [iconBox(p.key)?.h ?? 1] : [])),
    );
    return {
        w: Math.max(0, ...lines),
        h: lines.length + (lines.length - 1) * LINE_GAP,
        lines,
        minIcon,
    };
}

/**
 * 面の領域（カードの幅 W = 1 に対する比）。014 §6・012 §6.1 から。`u0` は最大の大きさ（1 行の高さ）。
 * @typedef {{ w: number, h: number, u0: number, minU: number, maxLines: number }} FaceRegion
 */

/** @type {Record<string, FaceRegion>} */
export const FACE_REGIONS = {
    // 想い出カード（案 A。紙の面の内側の幅 0.69 W）。下限はアイコン 0.14 W
    memEffect: { w: 0.69, h: 0.42, u0: 0.17, minU: 0.14, maxLines: 2 },
    memRecall: { w: 0.69, h: 0.185, u0: 0.15, minU: 0.14, maxLines: 1 },
    memRecallBig: { w: 0.69, h: 0.58, u0: 0.34, minU: 0.14, maxLines: 3 },
};

/**
 * 式を領域（W = 1 の比）に収める。縮小率は (式, 領域) ごとに 1 回だけ測る（言語と無関係なので定数）。
 * @typedef {{ u: number, scale: number, w: number, h: number, lines: number, belowMin: boolean }} FitResult
 *   `u` = 収めた 1 行の高さ（W に対する比）、`belowMin` = 下限（`minU`）を下回るか（下回るなら式の行の分け方か部品の省略で直す）
 */

/** @type {Map<string, FitResult>} */
const fitCache = new Map();

/**
 * @param {string} src
 * @param {FaceRegion} region
 * @returns {FitResult}
 */
export function fitFormula(src, region) {
    const cacheKey = `${region.w}|${region.h}|${region.u0}|${region.minU}|${src}`;
    const cached = fitCache.get(cacheKey);
    if (cached !== undefined) {
        return cached;
    }
    const size = measureFormula(src);
    const scale = Math.min(1, region.w / (size.w * region.u0), region.h / (size.h * region.u0));
    const u = region.u0 * scale;
    const result = {
        u,
        scale,
        w: size.w * u,
        h: size.h * u,
        lines: size.lines.length,
        belowMin: u < region.minU - 1e-9,
    };
    fitCache.set(cacheKey, result);
    return result;
}

/**
 * 式の先頭の効果の種類（`{turn_start} : …` の `turn_start`）。種類の印で始まらなければ undefined。
 * @param {string} src
 * @returns {keyof typeof KIND_KEYS | undefined}
 */
export function formulaKind(src) {
    const match = /^\{([a-z_]+)\} :/.exec(src);
    return match !== null && Object.hasOwn(KIND_KEYS, match[1]) ? /** @type {keyof typeof KIND_KEYS} */ (match[1]) : undefined;
}

/**
 * 横長カード・床の欄（W = カードの幅 = 1 に対する比。012 §5・§6・§7・§8 の実測から）。式を置ける範囲で、印刷の文・図があった範囲。
 * 下限は幅によって変わる（アイコン 18 px = 幅 118 px で 0.153 W、160 px で 0.113 W）ので `minU` は置かず、呼び出し側が `{ ...region, minU: 18 / 幅 }` で渡す。
 * `u0` は最大の大きさ。
 * @type {Record<string, FaceRegion>}
 */
export const LANDSCAPE_REGIONS = {
    // 初期自我: 効果文と、その下の図（x 45.2〜95.8 %、y 20.2〜95 %）
    ego: { w: 0.506, h: 0.537, u0: 0.2, minU: 0, maxLines: 3 },
    // 強化自我: 効果文と図（y 20.2〜54 %）
    egoEnhanced: { w: 0.506, h: 0.39, u0: 0.2, minU: 0, maxLines: 2 },
    // 精神の BONUS のパネル（x 58.1〜94.3 %、y 73〜92.4 %）
    spiritBonus: { w: 0.362, h: 0.14, u0: 0.2, minU: 0, maxLines: 1 },
    // 目標の CONDITION（左半分。x 9.1〜39.9 %、文と図の範囲）と X の定義（右半分の上）
    goalCondition: { w: 0.308, h: 0.39, u0: 0.2, minU: 0, maxLines: 2 },
    goalX: { w: 0.328, h: 0.17, u0: 0.2, minU: 0, maxLines: 1 },
    // 床カードの下半分のパネルの、部屋名の下（012 §5.1。Lv2 は右に周遊ボーナスの欄 0.22 W を譲る）
    floorAction: { w: 0.94, h: 0.3, u0: 0.24, minU: 0, maxLines: 1 },
    floorActionLv2: { w: 0.72, h: 0.3, u0: 0.24, minU: 0, maxLines: 1 },
};
