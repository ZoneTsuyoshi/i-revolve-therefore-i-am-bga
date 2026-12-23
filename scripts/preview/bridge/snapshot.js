// 画面の要約。通知を順に当てた画面と、読み込み直した画面を比べるための、DOM の正規化した行の並び。

/** 見た目の違いにだけ使われる、比べないクラス */
const IGNORED_CLASS = /^(bga-cards|bga-animations|ir-lib-|pv-disabled)/;
/** 比べない属性 */
const IGNORED_ATTR = /^(style|class|id|tabindex|src|width|height|draggable|data-ir-card-id)$/;
/** 並びに意味がある置き場（子の番号を行に入れる） */
// 自己構成済み（ir-composed）と獲得した目標（ir-owned-goals）の並びは比べない（通知で末尾に足した順と、読み込み直しの順の違いは意味を持たない）
const ORDERED = ['ir-hand', 'ir-pp', 'ir-pile-slot', 'ir-under', 'ir-pick-cards', 'pv-buttons'];

/** @param {Element} e */
function classesOf(e) {
  return [...e.classList].filter((c) => !IGNORED_CLASS.test(c)).sort();
}

/** @param {Element} e */
function describe(e) {
  const parts = [e.tagName.toLowerCase(), ...classesOf(e).map((c) => `.${c}`)];
  if (e instanceof HTMLElement && e.dataset.irCardId !== undefined) {
    parts.push(`#card=${e.dataset.irCardId}`);
  }
  for (const attr of [...e.attributes].sort((a, b) => a.name.localeCompare(b.name))) {
    // data-empty は、ゲームの CSS が読む山札・捨札だけ比べる（ほかは bga-cards が内部で置くだけ）
    if (!IGNORED_ATTR.test(attr.name) && !(attr.name === 'data-empty' && !e.matches('.deck, .discard-deck'))) {
      parts.push(`[${attr.name}=${attr.value}]`);
    }
  }
  if (e instanceof HTMLElement) {
    const { backgroundImage, backgroundPosition } = e.style;
    if (backgroundImage !== '' || backgroundPosition !== '') {
      parts.push(`{${backgroundImage} ${backgroundPosition}}`);
    }
  }
  const text = [...e.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.textContent?.trim() ?? '').filter((t) => t !== '').join(' ');
  if (text !== '') {
    parts.push(`"${text}"`);
  }
  return parts.join('');
}

/**
 * @param {Element} e
 * @param {string} path
 * @param {string[]} out
 */
function walk(e, path, out) {
  if (e instanceof HTMLElement && (e.hidden || getComputedStyle(e).display === 'none')) {
    return;
  }
  const own = describe(e);
  const line = `${path} > ${own}`;
  // bga-cards が作る中身の無い器は比べない
  if (e.childElementCount > 0 || /["#[{]|\.ir-|\.pv-/.test(own)) {
    out.push(line);
  }
  const classes = classesOf(e);
  const ordered = ORDERED.some((c) => classes.includes(c));
  const key = classes.filter((c) => c.startsWith('ir-') && !/^ir-(can|picked|off|subject|undo)$/.test(c))[0] ?? e.tagName.toLowerCase();
  const data = e instanceof HTMLElement ? [e.dataset.player, e.dataset.pos, e.dataset.tier, e.dataset.slot, e.dataset.kind, e.dataset.level, e.dataset.irCardId].filter((v) => v !== undefined).join(',') : '';
  const next = `${path}/${key}${data === '' ? '' : `(${data})`}`;
  let index = 0;
  for (const child of e.children) {
    walk(child, ordered ? `${next}[${index++}]` : next, out);
  }
}

/** @returns {{ board: string[], bar: string[], bad: string[] }} board: 盤面とパネル、bar: タイトルとボタン、bad: 文字として出た undefined などの場所 */
export function snapshot() {
  /** @type {string[]} */
  const board = [];
  /** @type {string[]} */
  const bar = [];
  for (const [selector, out] of /** @type {[string, string[]][]} */ ([['#ir-root', board], ['#pv-panels', board], ['#page-title', bar]])) {
    const e = document.querySelector(selector);
    if (e !== null) {
      walk(e, '', out);
    }
  }
  /** @type {string[]} */
  const bad = [];
  const pattern = /undefined|\bNaN\b|\$\{|\[object |\bnull\b/;
  for (const root of document.querySelectorAll('#ir-root, #pv-panels, #page-title, .pv-message, .ir-tip')) {
    for (const e of [root, ...root.querySelectorAll('*')]) {
      const values = [...e.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.textContent ?? '');
      values.push(...['aria-label', 'title', 'data-ir-tip', 'data-ir-why', 'class'].map((a) => e.getAttribute(a) ?? ''));
      for (const value of values) {
        if (pattern.test(value)) {
          bad.push(`${describe(e)} :: ${value}`);
        }
      }
    }
  }
  return { board, bar, bad };
}
