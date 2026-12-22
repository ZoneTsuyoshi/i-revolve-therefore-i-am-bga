/**
 * ステータスバーのボタンを足す入口（仕様書 013 §3.10 N-14）。BGA の `addActionButton` へ渡す params は、必ずここの `addButton`（または `definedParams`）を通す。
 * 本物の BGA は `classes` を split するので、`classes: undefined` だと TypeError で描画が止まる。値が undefined のキーは渡さない。
 * © だんじり協奏曲 (Danjiri Concerto) https://x.com/danjiriconcerto
 */

/**
 * 値が undefined のキーを落とした params（`addActionButton` の第 3 引数用）。`classes`・`title`・`tooltip` などが対象。
 * @template {Record<string, any>} T
 * @param {T} params
 * @returns {Partial<T>}
 */
export function definedParams(params) {
  return /** @type {Partial<T>} */ (Object.fromEntries(Object.entries(params).filter(([, value]) => value !== undefined)));
}

/**
 * ステータスバーにボタンを足す（params の undefined を落とす）。BGA の戻り値（ボタンの要素）をそのまま返す。
 * `ariaLabel` は BGA の params ではないので渡さず、返ったボタンの `aria-label` にする（ラベルがアイコン入りのとき。016 B-12）。
 * @param {Bga} bga
 * @param {string} label
 * @param {() => void} onClick
 * @param {Record<string, any>} [params]
 * @returns {unknown}
 */
export function addButton(bga, label, onClick, params = {}) {
  const { ariaLabel, ...rest } = params;
  const button = bga.statusBar.addActionButton(label, onClick, definedParams(rest));
  if (ariaLabel !== undefined) {
    /** @type {Partial<Element> | undefined} */ (button)?.setAttribute?.('aria-label', ariaLabel);
  }
  return button;
}
