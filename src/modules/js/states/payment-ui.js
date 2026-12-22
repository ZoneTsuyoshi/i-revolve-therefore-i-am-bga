/**
 * 支払い UI（移動・自己構成・精神分析）の共通の補助。「払うものをまとめて選び、自動で割り当て、足りない・余りを見せる」の表示まわり。
 * `_()` は setup 以降に呼ぶこと（翻訳の抽出のため、リテラルで書く）。
 * © だんじり協奏曲 (Danjiri Concerto) https://x.com/danjiriconcerto
 */

import { memKey } from '../board/view-model.js';
import { escapeHtml } from '../ui/log-format.js';
import { textToHtml } from '../ui/status-title.js';
import { stepTokenCount, tokenQuantityView } from './action-bar-model.js';
import { costText, spiritParts, spiritSide } from './choice-model.js';

/** 支払いの src（HAND / TABLEAU） */
const HAND = 'HAND';

/**
 * 鍵の名前（翻訳済み）。
 * @param {string} type
 * @returns {string}
 */
export function keyName(type) {
  switch (type) {
    case 'WILL': return _('Will');
    case 'EMOTION': return _('Emotion');
    case 'WILD': return _('Wild');
    default: return _('Wisdom');
  }
}

/**
 * 精神カードの行き先の名前（`Tier 1, left card`。016 B-5）。画面のカードに分岐の文字は無いので、左右で示す。
 * @param {string} id
 * @param {string[]} shownIds 画面に並ぶ順の精神カード
 * @returns {string}
 */
export function spiritName(id, shownIds) {
  const side = spiritSide(id, shownIds);
  let template;
  if (side === 'left') {
    template = _('Tier ${tier}, left card');
  } else if (side === 'right') {
    template = _('Tier ${tier}, right card');
  } else {
    template = _('Tier ${tier}');
  }
  return template.replace('${tier}', String(spiritParts(id).tier));
}

/**
 * カードの表示名。分からなければ `#ID`。
 * @param {{ playerAreas: import('../board/PlayerAreas.js').PlayerAreas | null, me: number | null, texts?: import('../ui/texts.js').CardTexts | null }} deps
 * @param {string} src HAND / TABLEAU
 * @param {number} id
 * @returns {string}
 */
export function cardLabel(deps, src, id) {
  const areas = deps.playerAreas;
  /** @type {string | undefined} */
  let key;
  if (src === HAND) {
    const type = areas?.handData.get(id)?.type;
    key = type === undefined ? undefined : memKey(type);
  } else if (deps.me !== null) {
    key = areas?.stocks.get(deps.me)?.composed.getCards().find((/** @type {{ id: number }} */ c) => c.id === id)?.key;
  }
  return key === undefined ? `#${id}` : (deps.texts?.cards[key]?.name ?? key);
}

/** 鍵の種類 → アイコン名（`ui/icon-names.js` の `ICONS`） */
const KEY_ICONS = /** @type {Record<string, string>} */ ({ WISDOM: 'wisdom', WILL: 'will', EMOTION: 'emotion', WILD: 'wild' });

/**
 * 足りない鍵の文言（`2 {wisdom} + 2 {emotion}`。鍵はアイコンの記法で、`textToHtml` が画像にする。013 §3.6）。
 * @param {Record<string, number>} needed 鍵の種類 → 個数
 * @returns {string}
 */
export function neededText(needed) {
  return ['WISDOM', 'WILL', 'EMOTION', 'WILD']
    .filter((type) => (needed[type] ?? 0) > 0)
    .map((type) => `${needed[type]} {${KEY_ICONS[type]}}`)
    .join(' + ');
}

/**
 * `neededText` の記法を、ステータスバー用の HTML にする。「2 {wisdom}」の数と鍵は改行で離さない（390px で最後の鍵だけ次の行に落ちた。V-3）。
 * 組と組の間（「 + 」）では折り返してよい。
 * @param {string} needed
 * @param {(name: string) => string} iconHtml
 * @returns {string}
 */
export function keysHtml(needed, iconHtml) {
  return needed === '' ? '' : needed.split(' + ').map((pair) => `<span class="ir-nowrap">${textToHtml(pair, iconHtml)}</span>`).join(' + ');
}

/**
 * 支払いに使えないカード（合う鍵が無い・使用済み）を押したときの理由（016 B-10）。
 * @returns {string}
 */
export function cannotPayText() {
  return _('You cannot use this card to pay');
}

/**
 * 精神分析の進み先のボタン（016 B-12）。`label` は鍵をアイコンにした HTML、`plain` は鍵の名前で書いた平文（読み上げとツールチップ）。
 * @param {{ name: string, cost: Record<string, number>, reduction: number, iconHtml: (name: string) => string }} options name: 行き先の名前（翻訳済み）
 * @returns {{ label: string, plain: string }}
 */
export function destinationLabel({ name, cost, reduction, iconHtml }) {
  const template = reduction > 0 ? _('${destination}: ${cost} (cost -${discount})') : _('${destination}: ${cost}');
  const fill = (/** @type {string} */ destination, /** @type {string} */ keys) => template
    .replace('${destination}', () => destination)
    .replace('${cost}', () => keys)
    .replace('${discount}', String(reduction));
  return { label: fill(escapeHtml(name), `<span class="ir-key-chip">${keysHtml(neededText(cost), iconHtml)}</span>`), plain: fill(name, costText(cost, keyName)) };
}

/**
 * ステータスの文言を、状態ごとの 1 文にする（013 §3.6）。ステータスバーの HTML として渡す（鍵はアイコン、文字は特殊文字を避ける）。
 * 移動: `Pay the locks: 1 of 3 paid. Still needed: 2 {wisdom}`、払い終えたら `All locks are paid (3)`。
 * 精神分析（keys）: `Pay the keys: 2 {wisdom}`、払い終えたら `All keys are paid`。余りがあるときだけ `Unused: …` を足す。経路は盤面の順番の札で見えるので出さない。
 * @param {{ paid: number, total: number, needed: string, unused: string, keys?: boolean, iconHtml: (name: string) => string }} parts needed: `neededText` の記法。unused: 平文。keys: 精神分析のコストの鍵（既定は移動の錠前）
 * @returns {string}
 */
export function statusText({ paid, total, needed, unused, keys = false, iconHtml }) {
  const out = [];
  const html = keysHtml(needed, iconHtml);
  if (keys) {
    out.push(needed === '' ? _('All keys are paid') : _('Pay the keys: ${keys}').replace('${keys}', html));
  } else if (needed === '') {
    out.push(_('All locks are paid (${total})').replace('${total}', String(total)));
  } else {
    out.push(_('Pay the locks: ${paid} of ${total} paid. Still needed: ${keys}').replace('${paid}', String(paid)).replace('${total}', String(total)).replace('${keys}', html));
  }
  if (unused !== '') {
    out.push(_('Unused: ${items}').replace('${items}', escapeHtml(unused)));
  }
  return out.join('. ');
}

/**
 * 心光・万能移動鍵の数量を、領域のトークンを押して選ぶための設定（010 §2.4）。上限に達したら押せない。
 * 次のコスト（N 回目の行使は N 個で 1 つ分）は、押せるときだけツールチップと「+N」に出す。
 * @param {{ kind: 'light' | 'wildUp', count: number, max: number, cumulative?: (uses: number) => number, onChange: (count: number) => void }} options
 * @returns {import('../board/PlayerAreas.js').TokenPick}
 */
export function quantityTokenPick({ kind, count, max, cumulative, onChange }) {
  const view = tokenQuantityView({ count, max, cumulative });
  // 札に出すのは払う個数（心光の N 回目は N 個で 1 つ分なので、回数とは違う。016 B-16）
  const spent = cumulative === undefined ? count : cumulative(count);
  const selected = String(spent);
  let tooltip;
  if (!view.canAdd) {
    tooltip = max > 0 ? _('You have selected as many as you can use') : _('You cannot use this now');
  } else if (kind === 'light') {
    tooltip = _('Pay with Psychic Light. The next use costs ${cost}. Selected: ${count}').replace('${cost}', String(view.nextCost)).replace('${count}', selected);
  } else {
    tooltip = _('Pay 1 lock with an Omni-Move Key. Selected: ${count}').replace('${count}', selected);
  }
  return {
    canAdd: view.canAdd,
    count: spent,
    cost: kind === 'light' ? view.nextCost : null,
    tooltip,
    removeTooltip: _('Deselect one'),
    onAdd: () => onChange(stepTokenCount(count, 1, max)),
    onRemove: () => onChange(stepTokenCount(count, -1, max)),
  };
}
