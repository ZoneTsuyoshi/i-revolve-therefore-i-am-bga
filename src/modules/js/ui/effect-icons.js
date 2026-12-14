/**
 * カード効果の式（014）で使う、新しく作る部品の SVG（014 §1「新しく作るもの」）。図形は定数のデータ（path・rect など）で持ち、DOM で組み立てる
 * （HTML の文字列にしない）。高さ 48 の座標。規則（014 §1）: 輪郭の線 3.2 以上、中の線 2.6 以上、1 つの部品に要素は 2〜3 個まで、
 * 薄い灰色の細い線を使わない、色は 1〜2 色のはっきりした面。色は固定（CSS 変数にしない）。自己構成済み（built・under）の破線の枠は作者が確定済み。
 * 作者が描き直した絵が届いたら、このデータを差し替える（式からはキーで引く）。
 * © だんじり協奏曲 (Danjiri Concerto) https://x.com/danjiriconcerto
 */

/** @typedef {string | number} AttrValue */
/** @typedef {[tag: string, attrs: Record<string, AttrValue>, children?: SvgNode[] | string]} SvgNode */
/** @typedef {{ w: number, nodes: SvgNode[] }} SvgIconDef 幅 `w` × 高さ 48 の座標 */

const NS = 'http://www.w3.org/2000/svg';
const INK = '#141010';
const BROWN = '#8a4f1d';
const GOLD = '#a97a10';
const SLATE = '#3b4246';
const GRAY = '#b9b9bf';
const LINE = { stroke: INK, 'stroke-width': 3.2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' };

/**
 * @param {number} x
 * @param {number} y
 * @param {number} w
 * @param {number} h
 * @param {string} fill
 * @param {Record<string, AttrValue>} [extra]
 * @returns {SvgNode}
 */
const rect = (x, y, w, h, fill, extra = {}) => ['rect', { x, y, width: w, height: h, fill, ...extra }];
/** 太い輪郭の札。 */
const card = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ w, /** @type {number} */ h, fill = '#fff') =>
    rect(x, y, w, h, fill, { rx: 3, ...LINE });
const path = (/** @type {string} */ d, /** @type {Record<string, AttrValue>} */ attrs = {}) => /** @type {SvgNode} */ (['path', { d, ...attrs }]);
const group = (/** @type {string} */ transform, /** @type {SvgNode[]} */ children) => /** @type {SvgNode} */ (['g', { transform }, children]);
const text = (/** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ s, /** @type {number} */ size) =>
    /** @type {SvgNode} */ (['text', { x, y, 'font-family': 'Arial, Helvetica, sans-serif', 'font-weight': 900, 'font-size': size, 'text-anchor': 'middle', fill: INK }, s]);

/** 矢じり（先端が (x, y)、角度 a 度）。 */
const arrowhead = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ a, s = 7) =>
    path(`M0 0L${-s * 1.25} ${-s * 0.72}L${-s * 1.25} ${s * 0.72}Z`, { fill: INK, transform: `translate(${x} ${y}) rotate(${a})` });
/** 人格の形（ミープル）。 */
const MEEPLE_D = 'M12 0c2.800 0 4.700 2 4.700 4.700 0 1.100-.3 2-.8 2.900 3.400.8 7.100 2.400 7.900 4 .6 1.200-.3 2.400-1.700 2.400-1.600 0-3.300-.2-4.700-.2.900 2.200 2.800 5 3.900 7.700.4.900-.2 1.800-1.200 1.800h-5.400c-.6 0-1.100-.3-1.400-.9L12 19.800l-1.300 2.600c-.3.600-.8.900-1.400.9H3.900c-1 0-1.600-.9-1.200-1.800 1.100-2.700 3-5.500 3.900-7.700-1.400 0-3.100.2-4.700.2-1.400 0-2.300-1.200-1.700-2.400.8-1.600 4.500-3.200 7.900-4-.5-.9-.8-1.800-.8-2.900C7.300 2 9.200 0 12 0z';
const meeple = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ s, fill = INK, stroke = 'none') =>
    path(MEEPLE_D, { transform: `translate(${x} ${y}) scale(${s})`, fill, stroke, 'stroke-width': 1.6 });
/** 太い矢印の線（曲線）と矢じり。 */
const curve = (/** @type {string} */ d, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ a, sw = 4.5) => /** @type {SvgNode[]} */ ([
    path(d, { fill: 'none', stroke: INK, 'stroke-width': sw, 'stroke-linecap': 'round' }),
    arrowhead(x, y, a),
]);

/**
 * ローマ数字（I・II）を線で描く（フォントに頼らない）。
 * @param {number} n 1 か 2
 * @param {number} cx 中心の x
 * @param {number} top
 * @param {number} bottom
 * @param {string} color
 * @param {number} [gap] 縦棒の間隔
 * @returns {SvgNode}
 */
function roman(n, cx, top, bottom, color, gap = 12) {
    let d = '';
    for (let i = 0; i < n; i++) {
        const x = cx + (i - (n - 1) / 2) * gap;
        d += `M${x - 4.5} ${top}h9M${x - 4.5} ${bottom}h9M${x} ${top}V${bottom}`;
    }
    return path(d, { fill: 'none', stroke: color, 'stroke-width': 4, 'stroke-linecap': 'butt' });
}

/** 想い出カードの絵（太い額の絵と線 1 本）。 */
const memArt = (/** @type {number} */ dx = 0, /** @type {number} */ dy = 0) => /** @type {SvgNode[]} */ ([
    rect(8.5 + dx, 8.5 + dy, 19, 19, '#ffc861', { stroke: BROWN, 'stroke-width': 5 }),
    path(`M${9 + dx} ${38 + dy}h18`, { stroke: INK, 'stroke-width': 4 }),
]);
/** 想い出カード（表）の部品。 */
const memFront = () => /** @type {SvgNode[]} */ ([card(2, 2, 32, 44), ...memArt()]);
/** 裏向き（太い輪郭の扉）。 */
const memBack = () => /** @type {SvgNode[]} */ ([
    card(2, 2, 32, 44, '#d9d9e0'),
    path('M9 41V13q9-9 18 0v28z', { fill: '#fff', stroke: INK, 'stroke-width': 2.8, 'stroke-linejoin': 'round' }),
    ['circle', { cx: 22.5, cy: 27, r: 2.2, fill: INK }],
]);
/**
 * 市松模様の灰色のマスを 1 つの path にする。
 * @param {number} x0
 * @param {number} y0
 * @param {number} cw マスの幅
 * @param {number} ch マスの高さ
 * @param {number} cols
 * @param {number} rows
 * @param {boolean} odd (i + j) が奇数のマスを塗る
 * @returns {SvgNode}
 */
function checkerPath(x0, y0, cw, ch, cols, rows, odd) {
    let d = '';
    for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
            if (((i + j) % 2 === 1) === odd) {
                d += `M${x0 + i * cw} ${y0 + j * ch}h${cw}v${ch}h${-cw}z`;
            }
        }
    }
    return path(d, { fill: '#8f8580' });
}
/** 床カード。 */
const floorBody = () => [card(2, 6, 56, 36), checkerPath(4.2, 8, 10.4, 10.8, 5, 3, true), rect(2, 6, 56, 36, 'none', { rx: 3, ...LINE })];
/** 家のような部屋（床 + 裏向きの札）。 */
const roomBody = (/** @type {number} */ lv) => {
    const gold = lv === 2;
    return [
        card(2, 26, 38, 20, gold ? '#ffe9a6' : '#fff'),
        card(8, 2, 26, 33, gold ? '#ffd45c' : '#fff'),
        roman(lv, 21, 10, 27, gold ? '#5d4100' : '#333'),
    ];
};
/** 精神カード（太い分かれ道）。 */
const spiritTrack = (/** @type {number} */ dx = 0) =>
    path(`M${16 + dx} 7q0 13 14 16 14-3 14-16M${30 + dx} 22v20`, { fill: 'none', stroke: SLATE, 'stroke-width': 7.5 });
/** 階段。 */
const stairs = () => path('M2 45V34H13V23H24V12H35V45Z', { fill: SLATE, ...LINE });

/** @type {Record<string, SvgIconDef>} */
export const EFFECT_ICONS = {
    // ---- 札 ----
    mem: { w: 36, nodes: memFront() },
    mem_back: { w: 36, nodes: memBack() },
    mem1: { w: 36, nodes: [card(2, 2, 32, 44), roman(1, 18, 14, 35, '#333')] },
    mem2: { w: 36, nodes: [card(2, 2, 32, 44), roman(2, 18, 14, 35, GOLD)] },
    floor: { w: 60, nodes: floorBody() },
    floor1: {
        w: 60,
        nodes: [card(2, 6, 56, 36), checkerPath(4.2, 30, 10.4, 10, 5, 1, true), roman(1, 30, 12, 28, '#333')],
    },
    spirit: { w: 60, nodes: [card(2, 6, 56, 36), spiritTrack()] },
    spirit_empty: {
        w: 66,
        nodes: [
            card(2, 10, 50, 32),
            path('M13 11.500q0 10 12 13 12-3 12-13M25 24v17', { fill: 'none', stroke: SLATE, 'stroke-width': 7 }),
            ['circle', { cx: 52, cy: 14, r: 10.5, fill: '#fff', stroke: INK, 'stroke-width': 3, 'stroke-dasharray': '5 3.500' }],
        ],
    },
    room1: { w: 42, nodes: roomBody(1) },
    room2: { w: 42, nodes: roomBody(2) },
    // ---- 想起効果（扉が開いて絵が出る） ----
    recall: {
        w: 62,
        nodes: [
            group('translate(26 0)', memFront()),
            path('M3 5h17v38H3z', { fill: '#d9d9e0', ...LINE }),
            ['circle', { cx: 15, cy: 25, r: 2.2, fill: INK }],
        ],
    },
    // ---- 人格 ----
    with_other: { w: 66, nodes: [meeple(0, 6, 1.55), meeple(28, 6, 1.55, GRAY, INK)] },
    pass_other: {
        w: 80,
        nodes: [
            meeple(22, 17, 1.25, GRAY, INK),
            path('M6 34Q10 4 38 6T66 26', { fill: 'none', stroke: INK, 'stroke-width': 4.5 }),
            arrowhead(69, 36, 75, 10),
        ],
    },
    meeple_go: { w: 64, nodes: [meeple(0, 5, 1.6), path('M41 24h10', { stroke: INK, 'stroke-width': 6 }), arrowhead(63, 24, 0, 12)] },
    warp: {
        w: 86,
        nodes: [
            meeple(0, 18, 1.25),
            path('M20 15Q36-4 54 9', { fill: 'none', stroke: INK, 'stroke-width': 4.5, 'stroke-dasharray': '7 5' }),
            arrowhead(60, 17, 50, 10),
            group('translate(48 18) scale(.64)', [
                card(2, 26, 38, 20),
                card(8, 2, 26, 33),
                text(21, 28, '?', 22),
            ]),
        ],
    },
    // ---- 数え方・条件 ----
    // 「ALT」の語と矢印（床の ALT。ふつうの床アクションの代わりに、という意味）。矢印は原稿の icon_alt と同じ向き・形（軸 + 二重の矢じり風）
    alt: { w: 60, nodes: [text(30, 19, 'ALT', 20), path('M3 37H50', { stroke: INK, 'stroke-width': 4.5, 'stroke-linecap': 'round' }), arrowhead(59, 37, 0, 8)] },
    first: { w: 48, nodes: [['circle', { cx: 24, cy: 24, r: 21, fill: '#fff', ...LINE }], text(24, 31, '1st', 19)] },
    tier_up: {
        w: 58,
        nodes: [stairs(), path('M48 44V16', { stroke: INK, 'stroke-width': 7 }), arrowhead(48, 2, -90, 14)],
    },
    tier: { w: 40, nodes: [stairs()] },
    tap: {
        w: 54,
        nodes: [
            group('translate(52 14) rotate(90)', [card(0, 0, 32, 44), ...memArt(-2, -2)]),
            ...curve('M6 22Q4 6 20 6', 24, 6, 0),
        ],
    },
    // 自己構成済みの破線の枠は、作者が確定済み（自我 I01・I08 の印刷と同じ）
    built: {
        w: 70,
        nodes: [
            rect(2, 2, 66, 44, 'none', { rx: 4, stroke: INK, 'stroke-width': 3, 'stroke-dasharray': '7 5' }),
            group('translate(8 6.5) scale(.75)', memFront()),
        ],
    },
    under: {
        w: 70,
        nodes: [
            rect(2, 2, 66, 44, 'none', { rx: 4, stroke: INK, 'stroke-width': 3, 'stroke-dasharray': '7 5' }),
            group('translate(30 7) scale(.74)', memBack()),
            group('translate(12 6) scale(.78)', memFront()),
        ],
    },
    per: { w: 26, nodes: [path('M20 4L6 44', { stroke: INK, 'stroke-width': 5.5, 'stroke-linecap': 'round' })] },
    // ---- 意味を持つ記号 ----
    ego: {
        w: 60,
        nodes: [
            rect(2, 6, 56, 36, '#dccfa6', { rx: 3, ...LINE }),
            group('', [
                path('M8 16h14v5a4 4 0 1 1 0 6v5H8z', { fill: '#f2bd5e', stroke: INK, 'stroke-width': 2.6, 'stroke-linejoin': 'round' }),
                path('M22 16h15v5a4 4 0 1 1 0 6v5H22v-5a4 4 0 1 0 0-6z', { fill: '#b98a1f', stroke: INK, 'stroke-width': 2.6, 'stroke-linejoin': 'round' }),
                path('M37 16h15v16H37v-5a4 4 0 1 0 0-6z', { fill: '#f2bd5e', stroke: INK, 'stroke-width': 2.6, 'stroke-linejoin': 'round' }),
            ]),
        ],
    },
    win: { w: 54, nodes: [path('M4 42L2 12l14 12L27 4l11 20 14-12-2 30z', { fill: '#f3c22b', ...LINE })] },
    hand: {
        w: 70,
        nodes: [0, 1, 2, 3].map((i) => group(`rotate(${-24 + i * 16} 35 64)`, [card(22, 10, 26, 36)])),
    },
    // 場札（札を 2 × 3 に並べた破線の枠。矢印なし）
    open_row: {
        w: 56,
        nodes: [
            rect(2, 3, 52, 42, 'none', { rx: 4, stroke: INK, 'stroke-width': 3, 'stroke-dasharray': '7 5' }),
            path(
                [0, 1, 2].flatMap((i) => [0, 1].map((j) => `M${8 + i * 15} ${8 + j * 18}h11v14h-11z`)).join(''),
                { fill: '#fff', stroke: INK, 'stroke-width': 2.6, 'stroke-linejoin': 'round' },
            ),
        ],
    },
    // 二重線の矢印（⇒）。フォントに頼らず線で描く
    arrow: {
        w: 36,
        nodes: [
            path('M3 17h15M3 31h15', { stroke: INK, 'stroke-width': 5, 'stroke-linecap': 'butt' }),
            path('M16 8L33 24 16 40z', { fill: INK, stroke: INK, 'stroke-width': 2, 'stroke-linejoin': 'round' }),
        ],
    },
};

/** 重ねる飾り（原稿の画像の上に重ねる。式のキー `wildkey_unused`・`turn_end` が使う）。座標は 0〜48 の正方形。 */
export const OVERLAYS = {
    cross: { w: 48, nodes: [path('M8 8L40 40M40 8L8 40', { stroke: '#fff', 'stroke-width': 11, 'stroke-linecap': 'round' }), path('M8 8L40 40M40 8L8 40', { stroke: INK, 'stroke-width': 6.5, 'stroke-linecap': 'round' })] },
    redline: { w: 48, nodes: [path('M5 45h38', { stroke: '#d8232a', 'stroke-width': 6, 'stroke-linecap': 'butt' })] },
};

/**
 * 図形のデータから SVG 要素を作る。
 * @param {SvgIconDef} def
 * @param {Document} [doc]
 * @returns {SVGSVGElement}
 */
export function buildSvgIcon(def, doc = document) {
    const svg = doc.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${def.w} 48`);
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    for (const node of def.nodes) {
        svg.append(buildNode(node, doc));
    }
    return svg;
}

/**
 * @param {SvgNode} node
 * @param {Document} doc
 * @returns {Element}
 */
function buildNode(node, doc) {
    const [tag, attrs, children] = node;
    const el = doc.createElementNS(NS, tag);
    for (const [name, value] of Object.entries(attrs)) {
        if (value !== '') {
            el.setAttribute(name, String(value));
        }
    }
    if (typeof children === 'string') {
        el.textContent = children;
    } else if (children !== undefined) {
        for (const child of children) {
            el.append(buildNode(child, doc));
        }
    }
    return el;
}

/**
 * 原稿から取り出したベクター（`icon-vectors.js`）を SVG の要素にする。線は、小さく表示しても消えないよう、絵の高さの 3% を下限に太くする（図案は変えない）。
 * @param {{ w: number, h: number, shapes: { d: string, f?: string, s?: string, w?: number, j?: 1, c?: 1, a?: string, e?: 1 }[] }} def
 * @returns {SVGSVGElement}
 */
export function buildVectorIcon(def) {
    const svg = /** @type {SVGSVGElement} */ (document.createElementNS(NS, 'svg'));
    svg.setAttribute('viewBox', `0 0 ${def.w} ${def.h}`);
    svg.setAttribute('aria-hidden', 'true');
    const minStroke = def.h * 0.03;
    for (const shape of def.shapes) {
        const p = document.createElementNS(NS, 'path');
        p.setAttribute('d', shape.d);
        p.setAttribute('fill', shape.f ?? 'none');
        if (shape.s !== undefined) {
            p.setAttribute('stroke', shape.s);
            p.setAttribute('stroke-width', String(Math.max(shape.w ?? 1, minStroke)));
            p.setAttribute('stroke-linejoin', shape.j === 1 ? 'round' : 'miter');
            if (shape.c === 1) {
                p.setAttribute('stroke-linecap', 'round');
            }
            if (shape.a !== undefined) {
                p.setAttribute('stroke-dasharray', shape.a);
            }
        }
        if (shape.e === 1) {
            p.setAttribute('fill-rule', 'evenodd');
        }
        // 黒の塗りの細い輪郭（歯車・砂時計の縁など）は、小さく表示すると消えるので、同じ黒の細い線を足して太らせる
        if (shape.s === undefined && shape.f !== undefined && /^#(0|1)[0-9a-f]{1}(0|1)[0-9a-f]{1}(0|1)[0-9a-f]{1}$/.test(shape.f)) {
            p.setAttribute('stroke', shape.f);
            p.setAttribute('stroke-width', String(round1(def.h * 0.022)));
            p.setAttribute('stroke-linejoin', 'round');
        }
        svg.append(p);
    }
    return svg;
}

/** @param {number} v */
function round1(v) {
    return Math.round(v * 10) / 10;
}
