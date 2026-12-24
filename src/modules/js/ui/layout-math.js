/**
 * レイアウトの計算（仕様書 009 §2.4）。DOM に触れない純粋関数。
 * © だんじり協奏曲 (Danjiri Concerto) https://x.com/danjiriconcerto
 */
import { CARD_REGIONS } from '../cards/card-regions.js';

/** medium の下限（px） */
export const MEDIUM_MIN = 600;
/**
 * 幅が測れないとき・極端に狭いときに使う下限。`game_interface_width.min`（360）から、左右の余白 16 と、プレビューの枠の余白を引いた値。
 * これより上げると、360px の画面で盤面が右へはみ出す（010 §8）。
 */
export const ROOT_WIDTH_FLOOR = 300;

/** 部屋の幅 W の上限（px） */
export const ROOM_W_MAX = 213;
/** 高さで縮めるときの W の下限（px。010 §3.3 の 150 を、013 §3.3 で 160 に上げた。床カードの下半分を読めるように W を小さくしない） */
export const ROOM_W_MIN_BY_HEIGHT = 160;
/** 標準カード幅 w の上限（px。スプライトの解像度が DPR 2 でぼやけない範囲。009 §2.4） */
export const CARD_W_MAX = 128;
/** プレイヤーの領域のカード幅 wp の下限（px。wide・medium） */
export const PLAYER_CARD_W_MIN = 104;
/** 手札のカード幅 wh の上限（px。全配置） */
export const HAND_W_MAX = 176;
/** xl・wide の手札: 高さに収める列を選ぶときの幅の下限（px。018 §C-4） */
export const HAND_W_MIN = 90;
/** xl・wide の手札の大きさを決める枚数の下限（これより少なくても、この枚数の大きさにする。018 §C-4） */
export const HAND_COUNT_MIN = 6;
/** xl・wide の右の列で、手札より上にあるもの（名前の行・トークンの行・レール）の高さ（px。プレビューで実測。018 §C-4） */
export const HAND_FIXED_H = 134;
/** 右の列の幅 P がこれ未満だと、トークンの行が 2 段に折り返す（px。実測した 1 段の幅は約 338 = 58.8 × 5 + 隙間 11 × 4。余裕を足す） */
export const TOKENS_WRAP_BELOW = 342;
/** トークンの行が折り返して増える 1 段の高さ（px。実測: トークン 40 + 行の隙間 4） */
export const TOKENS_ROW_H = 44;
/** xl の右の列（自分の領域）の幅 P_x = 3 × 176 + 2g + AREA_CHROME（013 §3.5.3。旧 548） */
export const XL_PLAYER_COL = 3 * HAND_W_MAX + 2 * 8 + 12;
/** wide の右の列の幅 P の下限（px）= 3 × 86 + 2g + 12。`wide` の下限（Wc ≥ 958）を決める（018 §C-3） */
export const WIDE_SIDE_MIN = 286;
/** wide の環は、右の列の幅 P がこれに届くまで W = 160 のまま（px。018 §C-3） */
export const WIDE_SIDE_TARGET = 460;
/** 横長のカードのアイコンが 18px に届く幅（px。014 §6） */
export const LAND_W_MIN = 137;
/** 目標カード・強化自我の山（共通の格子。2 列）の幅 c（V-2。新しい面でアイコンが 18px に届く幅 137px 以上） */
export const GOAL_W_XL = 160;
export const GOAL_W_XL_LARGE = 176;
export const GOAL_W_WIDE = 160;
export const GOAL_W_MEDIUM = 150;
export const GOAL_W_NARROW_MAX = 160;
/** narrow の自我・獲得した目標の幅の上限（px。016 C-3）。1 段 2 枚まで（narrow の幅 600px 未満で、これより 3 枚は入らない） */
export const EGO_W_NARROW_MAX = 200;
/** 精神トラック 1 枚の幅 cs の上限（px。medium・narrow） */
export const SPIRIT_W_MAX = 190;
/** この Wc 以上の xl は大きい c・cs を使う */
export const XL_LARGE_FROM = 2000;
/** 環と山札の行の高さ Hb(W) = 4.586 W + 4g の係数（013 §3.3。扉の張り出しを 0.3 W → 0.22 W にしたぶん、旧 4.906 から縮んだ） */
export const RING_H_RATIO = 4.586;
/**
 * 部屋の想い出カードの置き場（床の面に印刷された扉の台座。床の幅 W に対する比。仕様書 015 §1）。
 * 12 枚の床の面から測った値で、`cards/card-regions.js`（生成物）の `floorSlot`。`left`・`width` は台座の左端と幅、`bottom` は床の上端から台座の下端まで。
 */
export const ROOM_SLOT = CARD_REGIONS.floorSlot;
/** 部屋の裏向き想い出カードの幅 / W。実物どおりの大きさ（床と同じ大きさのカードを、台座の幅に合わせて置く。015 §1.2） */
export const ROOM_CARD_RATIO = ROOM_SLOT.width;
/** 想い出カード 1 枚の高さ / 幅（面の画像 722×1006） */
export const ROOM_CARD_ASPECT = 1006 / 722;
/** 扉が部屋の上へはみ出す量 / W（013 §3.3。旧 0.3）。CSS の `--ir-room-h` と一致させる */
export const ROOM_OVERHANG = 0.22;
/** 部屋の想い出カードの見える部分の高さ / W（はみ出し + 床の上端から台座の下端まで。カードはこの高さの箱の下端に合わせ、上を切る。015 §1.3） */
export const ROOM_CARD_VISIBLE = ROOM_OVERHANG + ROOM_SLOT.bottom;
/** 縦スクロールバーの出入りで配置が行き来しないための余裕（px。010 §3.3） */
export const HYSTERESIS = 24;

/** 想い出カードのセルの縦横比（高さ / 幅 = 390 / 280） */
export const MEM_RATIO = 390 / 280;
/** 横長カードのセルの縦横比（高さ / 幅 = 287 / 400） */
export const LAND_RATIO = 287 / 400;

/** @typedef {'xl' | 'wide' | 'medium' | 'narrow'} LayoutName */

/** 配置の大きさの順（大きいほど広い） */
export const LAYOUT_RANK = { narrow: 0, medium: 1, wide: 2, xl: 3 };

/**
 * プレイヤーの領域の内側の余白の合計。領域の箱はなく（011 §4.1）、手札・自己構成済みの薄いマットの余白 6px を両側で 12。
 * CSS の `--ir-area-chrome` と一致させる。仕様 010 §3.3 の 22（箱の枠と余白を含めた 28）から、011 で 12 に変更。
 */
export const AREA_CHROME = 12;

/**
 * プレイヤーの列の幅 P_w = 4 × wp + 3g + AREA_CHROME。
 * @param {number} wp
 * @param {number} gap
 * @returns {number}
 */
export function playerColumnWidth(wp, gap) {
  return 4 * wp + 3 * gap + AREA_CHROME;
}

/**
 * 共通の列（目標と強化自我の山の 2 列の格子。幅 2c + g）の c。xl は Wc が大きいとき 176、wide は 160（V-2）。
 * @param {'xl' | 'wide'} layout
 * @param {number} rootW
 * @returns {number}
 */
function commonGoalWidth(layout, rootW) {
  if (layout === 'xl') {
    return rootW >= XL_LARGE_FROM ? GOAL_W_XL_LARGE : GOAL_W_XL;
  }
  return GOAL_W_WIDE;
}

/**
 * 幅から求める W。xl は右の列（幅 P_x = 556）と共通の列（2c + g）を除いた幅に環（4 W + 3g）が収まる W（013 §3.5.3。V-2 で共通の列の幅を c から求める式に変えた）、
 * wide は右の列に 460 を残して環が収まる W（下限 160。018 §C-3）、medium・narrow は 4 W + 3g。
 * @param {LayoutName} layout
 * @param {number} rootW
 * @param {number} gap
 * @returns {number}
 */
function roomWidthByWidth(layout, rootW, gap) {
  if (layout === 'xl') {
    const common = 2 * commonGoalWidth('xl', rootW) + gap;
    return Math.min(ROOM_W_MAX, Math.floor((rootW - XL_PLAYER_COL - 2 * gap - 3 * gap - common) / 4));
  }
  if (layout === 'wide') {
    const w = Math.floor((rootW - gap - WIDE_SIDE_TARGET - 3 * gap) / 4);
    return Math.min(ROOM_W_MAX, Math.max(ROOM_W_MIN_BY_HEIGHT, w));
  }
  if (layout === 'medium') {
    return Math.min(ROOM_W_MAX, Math.floor((rootW - 3 * gap) / 4));
  }
  return Math.floor((rootW - 3 * gap) / 4);
}

/**
 * 高さから求める W（環と山札の行が見える高さ Hv に収まる最大の W）。
 * @param {number} viewHeight 見える高さ Hv。有限でなければ制限なし
 * @param {number} gap
 * @returns {number}
 */
function roomWidthByHeight(viewHeight, gap) {
  return Number.isFinite(viewHeight) ? Math.floor((viewHeight - 4 * gap) / RING_H_RATIO) : Infinity;
}

/**
 * 配置の判定（010 §3.3 を 013 §3.5.3 で変更）。上から順に、最初に満たしたもの。幅だけで決める（高さで W を縮めても下限 160 で止まるため、判定に高さは要らない）。
 * @param {number} rootW
 * @param {number} [_viewHeight] 互換のために受け取る（使わない）
 * @returns {LayoutName}
 */
export function layoutOf(rootW, _viewHeight = Infinity) {
  const w = Math.max(ROOT_WIDTH_FLOOR, Math.round(Number.isFinite(rootW) ? rootW : 0));
  if (roomWidthByWidth('xl', w, 8) >= ROOM_W_MIN_BY_HEIGHT) {
    return 'xl';
  }
  // wide: W = 160 の環（4 W + 3g）と隙間 g の右に、幅 286 以上の列が残る（Wc ≥ 958）
  if (w >= 4 * ROOM_W_MIN_BY_HEIGHT + 4 * 8 + WIDE_SIDE_MIN) {
    return 'wide';
  }
  return w >= MEDIUM_MIN ? 'medium' : 'narrow';
}

/**
 * xl・wide の手札のカード幅 wh（018 §C-4）。見える高さに収まる列数のうちカードが最も大きいもの（同じなら列数が多いほう）。
 * 収まる列数が無ければ、幅 90 以上の最大の列数（3 列以上）でスクロールする。
 * @param {number} areaW 自分の領域の幅 P
 * @param {number} viewHeight 見える高さ Hv
 * @param {number} gap
 * @param {number} count 手札の枚数
 * @returns {number}
 */
export function handCardWidth(areaW, viewHeight, gap, count) {
  const cards = Math.max(Number.isFinite(count) ? count : 0, HAND_COUNT_MIN);
  const usable = viewHeight - HAND_FIXED_H - (areaW < TOKENS_WRAP_BELOW ? TOKENS_ROW_H : 0);
  const widthOf = (/** @type {number} */ columns) => Math.min(HAND_W_MAX, Math.floor((areaW - AREA_CHROME - (columns - 1) * gap) / columns));
  let best = 0;
  let columns = 3;
  for (let n = 2; n === 2 || widthOf(n) >= HAND_W_MIN; n++) {
    const w = widthOf(n);
    if (w < HAND_W_MIN) {
      break;
    }
    columns = Math.max(columns, n);
    const rows = Math.ceil(cards / n);
    if (rows * w * MEM_RATIO + (rows - 1) * gap <= usable && w >= best) {
      best = w;
    }
  }
  return best > 0 ? best : widthOf(columns);
}

/**
 * wide の自己構成済みのカード幅 wp（018 §C-6）。幅 104 以上になる最大の列数（3 列以上）の幅。どれも届かなければ 3 列。上限 128。
 * @param {number} areaW 右の列の幅 P
 * @param {number} gap
 * @returns {number}
 */
function composedCardWidth(areaW, gap) {
  const widthOf = (/** @type {number} */ columns) => Math.floor((areaW - AREA_CHROME - (columns - 1) * gap) / columns);
  let columns = 3;
  while (widthOf(columns + 1) >= PLAYER_CARD_W_MIN) {
    columns++;
  }
  return Math.min(CARD_W_MAX, widthOf(columns));
}

/**
 * wide の自我・獲得した目標の幅（018 §C-5）。1 段 3 枚で 137 以上なら 3 枚、足りなければ 2 枚。
 * @param {number} areaW 領域の幅
 * @param {number} gap
 * @param {number} max 上限
 * @returns {number}
 */
function egoWidth(areaW, gap, max) {
  const three = Math.floor((areaW - 2 * gap) / 3);
  return Math.min(max, three >= LAND_W_MIN ? three : Math.floor((areaW - gap) / 2));
}

/**
 * @typedef {object} SizeOptions
 * @property {number} [handCount] 手札の枚数（xl・wide の手札の大きさに使う）
 * @property {boolean} [spectator] 観戦者（wide の他プレイヤーの領域が右の列に入る）
 */

/**
 * @typedef {object} LayoutSizes
 * @property {LayoutName} layout
 * @property {number} rootW 計算に使った幅 Wc（px）
 * @property {number} viewHeight 計算に使った見える高さ Hv（px。測れないときは Infinity）
 * @property {number} gap 隙間 g（px）
 * @property {number} roomW 部屋（床カード）の幅 W
 * @property {number} cardW 標準カード幅 w（環の中の場札・山札）
 * @property {number} playerCardW プレイヤーの領域のカード幅 wp（手札・自己構成済み）
 * @property {number} landW 横長カード幅 c（共通の列の目標と強化自我の山）
 * @property {number} spiritW 精神トラック 1 枚の幅 cs
 * @property {number} myLandW 自分の自我・獲得した目標の幅 cm（narrow は 1 段 2 枚の幅。wide は 018 §C-5、xl・medium は 176）
 * @property {number} otherLandW 他プレイヤーの自我・獲得した目標の幅 cp
 * @property {number} handCardW 手札のカード幅 wh
 * @property {number} mineW 自分の領域の幅（xl は P_x、wide は右の列の幅 P = Wc − (4W + 3g) − g、それ以外は Wc）
 * @property {number} roomCardW 部屋の裏向き想い出カードの幅（実物どおり。ROOM_CARD_RATIO × W）
 * @property {number} roomCardVis 部屋の想い出カードの箱の高さ（見える部分。ROOM_CARD_VISIBLE × W）
 * @property {number} roomCardLeft 箱の左端（部屋の左から。ROOM_SLOT.left × W）
 */

/**
 * 幅 Wc と見える高さ Hv から、配置とカードの大きさを求める（010 §3.3）。
 * @param {number} rootWidth `#ir-root` の幅（px）
 * @param {number} [viewHeight] 見える高さ Hv（px）。省略・非有限なら高さで抑えない
 * @param {LayoutName} [forceLayout] 配置を指定する（ヒステリシスで現在の配置を保つとき）
 * @param {SizeOptions} [options]
 * @returns {LayoutSizes}
 */
export function computeSizes(rootWidth, viewHeight = Infinity, forceLayout, { handCount = 0, spectator = false } = {}) {
  const rootW = Math.max(ROOT_WIDTH_FLOOR, Math.round(Number.isFinite(rootWidth) ? rootWidth : 0));
  const hv = Number.isFinite(viewHeight) && viewHeight > 0 ? viewHeight : Infinity;
  const layout = forceLayout ?? layoutOf(rootW, hv);
  const gap = layout === 'narrow' ? 6 : 8;
  let roomW = roomWidthByWidth(layout, rootW, gap);
  if (layout !== 'narrow') {
    roomW = Math.min(roomW, Math.max(roomWidthByHeight(hv, gap), ROOM_W_MIN_BY_HEIGHT));
  }
  const cardW = layout === 'narrow' ? Math.min(CARD_W_MAX, roomW) : Math.min(CARD_W_MAX, Math.floor(0.6 * roomW));
  const mineW = layout === 'xl' ? XL_PLAYER_COL : layout === 'wide' ? rootW - 4 * roomW - 4 * gap : rootW;
  let playerCardW;
  if (layout === 'xl') {
    playerCardW = CARD_W_MAX;
  } else if (layout === 'wide') {
    playerCardW = composedCardWidth(mineW, gap);
  } else if (layout === 'narrow') {
    playerCardW = cardW;
  } else {
    playerCardW = Math.min(CARD_W_MAX, Math.max(Math.floor(0.6 * roomW), PLAYER_CARD_W_MIN));
  }
  let handCardW;
  if (layout === 'xl' || layout === 'wide') {
    handCardW = handCardWidth(mineW, hv, gap, handCount);
  } else if (layout === 'medium') {
    handCardW = Math.min(HAND_W_MAX, Math.floor((mineW - AREA_CHROME - 3 * gap) / 4));
  } else {
    handCardW = Math.floor((mineW - AREA_CHROME - 2 * gap) / 3);
  }
  let landW;
  let spiritW;
  if (layout === 'xl' || layout === 'wide') {
    landW = commonGoalWidth(layout, rootW);
    spiritW = Math.round(0.9 * landW);
  } else if (layout === 'medium') {
    landW = GOAL_W_MEDIUM;
    spiritW = GOAL_W_MEDIUM;
  } else {
    landW = Math.min(GOAL_W_NARROW_MAX, Math.floor((rootW - gap) / 2));
    spiritW = Math.min(SPIRIT_W_MAX, Math.floor(rootW / 2));
  }
  // narrow の自我・獲得した目標は 1 段 2 枚（幅 390px で約 180px。016 C-3）。自分・他プレイヤーとも
  const narrowEgoW = Math.min(EGO_W_NARROW_MAX, Math.floor((rootW - gap) / 2));
  const myLandW = layout === 'narrow' ? narrowEgoW : layout === 'wide' ? egoWidth(mineW, gap, HAND_W_MAX) : HAND_W_MAX;
  let otherLandW;
  if (layout === 'narrow') {
    otherLandW = narrowEgoW;
  } else if (layout === 'wide') {
    otherLandW = egoWidth(spectator ? mineW : playerColumnWidth(playerCardW, gap), gap, landW);
  } else {
    otherLandW = Math.min(landW, Math.floor((playerColumnWidth(playerCardW, gap) - 2 * gap) / 3));
  }
  return {
    layout, rootW, viewHeight: hv, gap, roomW, cardW, playerCardW, landW, spiritW, myLandW, otherLandW, handCardW, mineW,
    roomCardW: Math.round(roomW * ROOM_CARD_RATIO * 10) / 10,
    roomCardVis: Math.round(roomW * ROOM_CARD_VISIBLE * 10) / 10,
    roomCardLeft: Math.round(roomW * ROOM_SLOT.left * 10) / 10,
  };
}

/**
 * 前回の配置を踏まえて配置を決める（ヒステリシス。010 §3.3）。大きい配置へ変えるのは、幅が 24px 狭くても同じ配置になるときだけ。
 * 小さい配置へはすぐ変える。縦スクロールバー（15〜20px）の出入りで、配置が行き来しないようにする。
 * @param {number} rootWidth
 * @param {number} viewHeight
 * @param {LayoutName | null} previous 前回の配置。初回は null
 * @param {SizeOptions} [options]
 * @returns {LayoutSizes}
 */
export function resolveSizes(rootWidth, viewHeight, previous, options) {
  const now = computeSizes(rootWidth, viewHeight, undefined, options);
  if (previous === null || LAYOUT_RANK[now.layout] <= LAYOUT_RANK[previous]) {
    return now;
  }
  const safe = computeSizes(rootWidth - HYSTERESIS, viewHeight, undefined, options);
  if (safe.layout === now.layout) {
    return now;
  }
  // 今の幅で大きい配置になっても、幅が狭いときは別の配置になる: 前回と安全な配置のうち大きい方を使う
  const keep = LAYOUT_RANK[safe.layout] > LAYOUT_RANK[previous] ? safe.layout : previous;
  return computeSizes(rootWidth, viewHeight, keep, options);
}

/**
 * 回廊の部屋の位置（巡り順 1〜12）→ 4 × 4 グリッドの [列, 行]（009 §2.4。左上から時計回り）。
 * @type {ReadonlyArray<readonly [number, number]>}
 */
export const RING_CELLS = [
  [1, 1], [2, 1], [3, 1], [4, 1],
  [4, 2], [4, 3], [4, 4],
  [3, 4], [2, 4], [1, 4],
  [1, 3], [1, 2],
];
