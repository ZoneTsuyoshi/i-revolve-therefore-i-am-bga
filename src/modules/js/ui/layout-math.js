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
/** 手札のカード幅 wh（013 §3.5.2）: xl は 176 の 3 列、wide は最大 190 の 5 列、medium は最大 176 の 4 列、narrow は 3 列 */
export const HAND_W_XL = 176;
export const HAND_W_WIDE_MAX = 190;
export const HAND_W_MEDIUM_MAX = 176;
/** xl の右の列（自分の領域）の幅 P_x = 3 × 176 + 2g + AREA_CHROME（013 §3.5.3。旧 548） */
export const XL_PLAYER_COL = 3 * HAND_W_XL + 2 * 8 + 12;
/** wide の自分の領域の最大幅（px） */
export const WIDE_MINE_MAX = 1240;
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
 * 幅から求める W。xl は右の列（幅 P_x = 556）と共通の列（2c + g）を除いた幅に環（4 W + 3g）が収まる W、
 * wide は共通の列の左右に 16 の余白を取って収まる W、medium・narrow は 4 W + 3g（013 §3.5.3。V-2 で共通の列の幅を c から求める式に変えた）。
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
    const common = 2 * commonGoalWidth('wide', rootW) + gap;
    return Math.min(ROOM_W_MAX, Math.floor((rootW - 16 - 4 * gap - common) / 4));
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
  if (roomWidthByWidth('wide', w, 8) >= ROOM_W_MIN_BY_HEIGHT) {
    return 'wide';
  }
  return w >= MEDIUM_MIN ? 'medium' : 'narrow';
}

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
 * @property {number} myLandW 自分の自我・獲得した目標の幅 cm（narrow は 1 段 2 枚の幅。それ以外は手札の幅 wh と同じ）
 * @property {number} otherLandW 他プレイヤーの自我・獲得した目標の幅 cp
 * @property {number} handCardW 手札のカード幅 wh
 * @property {number} mineW 自分の領域の幅（xl は P_x、wide は min(Wc, 1240)、それ以外は Wc）
 * @property {number} roomCardW 部屋の裏向き想い出カードの幅（実物どおり。ROOM_CARD_RATIO × W）
 * @property {number} roomCardVis 部屋の想い出カードの箱の高さ（見える部分。ROOM_CARD_VISIBLE × W）
 * @property {number} roomCardLeft 箱の左端（部屋の左から。ROOM_SLOT.left × W）
 */

/**
 * 幅 Wc と見える高さ Hv から、配置とカードの大きさを求める（010 §3.3）。
 * @param {number} rootWidth `#ir-root` の幅（px）
 * @param {number} [viewHeight] 見える高さ Hv（px）。省略・非有限なら高さで抑えない
 * @param {LayoutName} [forceLayout] 配置を指定する（ヒステリシスで現在の配置を保つとき）
 * @returns {LayoutSizes}
 */
export function computeSizes(rootWidth, viewHeight = Infinity, forceLayout) {
  const rootW = Math.max(ROOT_WIDTH_FLOOR, Math.round(Number.isFinite(rootWidth) ? rootWidth : 0));
  const hv = Number.isFinite(viewHeight) && viewHeight > 0 ? viewHeight : Infinity;
  const layout = forceLayout ?? layoutOf(rootW, hv);
  const gap = layout === 'narrow' ? 6 : 8;
  let roomW = roomWidthByWidth(layout, rootW, gap);
  if (layout !== 'narrow') {
    roomW = Math.min(roomW, Math.max(roomWidthByHeight(hv, gap), ROOM_W_MIN_BY_HEIGHT));
  }
  const cardW = layout === 'narrow' ? Math.min(CARD_W_MAX, roomW) : Math.min(CARD_W_MAX, Math.floor(0.6 * roomW));
  let playerCardW;
  if (layout === 'xl') {
    playerCardW = CARD_W_MAX;
  } else if (layout === 'narrow') {
    playerCardW = cardW;
  } else {
    playerCardW = Math.min(CARD_W_MAX, Math.max(Math.floor(0.6 * roomW), PLAYER_CARD_W_MIN));
  }
  const mineW = layout === 'xl' ? XL_PLAYER_COL : layout === 'wide' ? Math.min(rootW, WIDE_MINE_MAX) : rootW;
  let handCardW;
  if (layout === 'xl') {
    handCardW = HAND_W_XL;
  } else if (layout === 'wide') {
    handCardW = Math.min(HAND_W_WIDE_MAX, Math.floor((mineW - AREA_CHROME - 4 * gap) / 5));
  } else if (layout === 'medium') {
    handCardW = Math.min(HAND_W_MEDIUM_MAX, Math.floor((mineW - AREA_CHROME - 3 * gap) / 4));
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
  const myLandW = layout === 'narrow' ? narrowEgoW : handCardW;
  const otherLandW = layout === 'narrow' ? narrowEgoW : Math.min(landW, Math.floor((playerColumnWidth(playerCardW, gap) - 2 * gap) / 3));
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
 * @returns {LayoutSizes}
 */
export function resolveSizes(rootWidth, viewHeight, previous) {
  const now = computeSizes(rootWidth, viewHeight);
  if (previous === null || LAYOUT_RANK[now.layout] <= LAYOUT_RANK[previous]) {
    return now;
  }
  const safe = computeSizes(rootWidth - HYSTERESIS, viewHeight);
  if (safe.layout === now.layout) {
    return now;
  }
  // 今の幅で大きい配置になっても、幅が狭いときは別の配置になる: 前回と安全な配置のうち大きい方を使う
  const keep = LAYOUT_RANK[safe.layout] > LAYOUT_RANK[previous] ? safe.layout : previous;
  return computeSizes(rootWidth, viewHeight, keep);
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
