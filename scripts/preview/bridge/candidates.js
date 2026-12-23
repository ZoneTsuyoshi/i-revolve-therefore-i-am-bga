// 画面で押せるもの（選べるカード・部屋・トークン、有効なボタン）を集めて押す。

const SELECTOR = [
  '#generalactions button',
  '#ir-root button',
  '#ir-root [role="button"]',
  '#ir-root .ir-can',
  '#ir-root .ir-picked',
  '#ir-root .ir-undo',
  '#ir-root .ir-off',
].join(', ');

/** @type {HTMLElement[]} */
let found = [];

/** @param {HTMLElement} element */
function visible(element) {
  const rect = element.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0 && getComputedStyle(element).visibility !== 'hidden';
}

/** @param {HTMLElement} element */
function kindOf(element) {
  if (element.closest('#generalactions') !== null) {
    if (element.classList.contains('pv-button-primary')) {
      return 'primary';
    }
    return element.classList.contains('pv-button-alert') ? 'alert' : 'secondary';
  }
  if (element.classList.contains('ir-token-badge')) {
    return 'badge';
  }
  if (element.closest('.ir-rail-actions') !== null) {
    return 'discard';
  }
  if (element.classList.contains('ir-off')) {
    return 'off';
  }
  if (element.classList.contains('ir-room')) {
    return 'room';
  }
  if (element.classList.contains('ir-token')) {
    return 'token';
  }
  return element.classList.contains('ir-card') ? 'card' : 'other';
}

/** @returns {{ kind: string, label: string, picked: boolean }[]} 今押せるもの（`press` に渡す番号はこの並び） */
export function candidates() {
  found = /** @type {HTMLElement[]} */ ([...document.querySelectorAll(SELECTOR)]).filter(
    (e) => visible(e) && !(e instanceof HTMLButtonElement && e.disabled),
  );
  return found.map((e) => {
    const where = e.parentElement?.closest('[class*="ir-"]')?.className.split(' ').find((c) => c.startsWith('ir-')) ?? '';
    const id = e.dataset.irCardId ?? e.dataset.pos ?? e.dataset.kind ?? '';
    const text = e.tagName === 'BUTTON' ? (e.textContent ?? '').trim() || (e.getAttribute('aria-label') ?? '') : (e.getAttribute('aria-label') ?? '');
    return { kind: kindOf(e), label: `${where} ${id} ${text}`.trim(), picked: e.classList.contains('ir-picked') };
  });
}

/**
 * 番号のものを押す。画面の中央が別の要素に隠れていたら、その要素を返す。
 * @param {number} index
 * @returns {{ covered: string | null }}
 */
export function press(index) {
  const element = found[index];
  element.scrollIntoView({ block: 'center', inline: 'center' });
  const rect = element.getBoundingClientRect();
  const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
  const covered = hit === null || element.contains(hit) || hit.contains(element) ? null : `${hit.tagName}.${hit.className}`;
  element.click();
  return { covered };
}
