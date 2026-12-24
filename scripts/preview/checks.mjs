// ブラウザの中で動く自動検査（仕様書 011 §9.2）。`shoot.mjs` が `page.evaluate` に渡す。
// `page.evaluate` は関数を文字列にして送るので、関数は外の変数を使わず、定数も中に書く（自己完結）。

/**
 * 検査 2・3・4・5・6・8 を実行し、警告の文を検査ごとに返す。
 * - 2: `#ir-root` とパネル（`.ir-pp`）の中に `position: fixed / sticky` の要素がない
 * - 3: 押せる要素（`button`・`[role="button"]`・`.ir-can`・`.ir-token-pick`）が 32 × 32px 以上
 * - 4: `#ir-root` とパネルの中に `title` 属性がない
 * - 5: テキストを持つ要素の文字が 12px 以上（`#ir-root`・パネル・ツールチップ）
 * - 6: 実際にスクロールする入れ子の要素がない
 * - 8: 角丸が 3px を超える要素は、許可した部品（トークン・心光・キューブ・コマの画像、BGA 標準のボタン）だけ
 * - 10: 表示中の英語名（`.ir-caption`。Card captions）が、他の表示中の文字の要素（レールのラベル・見出し・注記・他の英語名）やカードと交差しない（U-20）
 * - 11: アイコン（鍵・錠前・床アクション・エネルギー・スコア・トークン・パネルの手札）の見かけの高さが 18px 以上（013 §3.1。スプライトの絵の外接矩形で測る）
 * - 12: `.ir-pp-item` の中で、アイコンと値の矩形が交わらない（013 §3.1）
 * - 13: 部屋の扉（裏向きの想い出カード）が床カードの下半分（上端から 50% より下）を覆わない（013 §3.3）
 * - 15: ミープル（`.ir-meeple`。大＝左右 1 人ずつと、小＝4 人の組を仮に置いて測る）が、錠前のアイコン・表向きの想い出カード・床の名前と数字（`.ir-fl-name`・`.ir-fl-room`・`.ir-fl-n`）・ほかのミープルと重ならず、面積の 9 割以上が床の面の上にある（018 §A）。裏向きの想い出カードには重なってよい
 * - 16: 部屋の裏向きカードの錠前のアイコン（`.ir-room-lock-icon`。`data-count` が 1 以上のもの）が、印刷の錠前（カードの上から 58.7〜69.7%、レベル 2 はさらに 72.2〜83.2%。横は幅の 40.9〜58.7%）を 0.5px 以上の余裕で覆う。数がレベルと等しい。アイコンが想い出カードの箱の上下に収まり、祖先（`.ir-room` まで）に mask-image を持つ要素がない（015 §8.4）
 * - 17: 選んだ個数の札（`.ir-token-badge`。押すと 1 つ戻す）の押せる範囲が、トークンの絵の上から 65% にかからない（同じ場所を続けて押して足せる。016 B-18）
 * - 18: `xl`・`wide` で、手札が 6 枚以下（1440×900 以上の画面では 8 枚以下）のとき、手札のカードが全部、スクロールしない画面の高さに収まる（018 §D）
 * （検査 9 は `runBlockedClickCheck`。検査 7 は `locateTipTarget` / `measureTip`）
 * - 14: （名前が 1 行に収まることも見る。015 §5.4）表のカード（`[data-ir-key]` が `M001`・`F01`・`R1A`・`I01`・`E01`・`O001`・`Erev`）に面の層（`.ir-face-layer`。`data-ir-layer-key` がキーと同じ）が 1 つあり、裏向き（`Rev1B`・`Frev1`・不明）のカードには層も `data-ir-layer-key` も無い（012 §10.2）
 * @returns {{ 2: string[], 3: string[], 4: string[], 5: string[], 6: string[], 8: string[], 10: string[], 11: string[], 12: string[], 13: string[], 14: string[], 15: string[], 16: string[], 17: string[], 18: string[] }}
 */
export function runChecks() {
  /** 検査 8 で角丸を許す部品（物理的に丸い部品の画像の要素。仕様書 011 §1.1） */
  // 手札のレールの BGA 標準のボタン（`destination` に置く。BGA の見た目のままなので、こちらでは角丸を変えない。011 §8）も許す
  const ROUND_ALLOWED = ['.ir-token-icon', '.ir-light', '.ir-cube', '.ir-meeple', '.ir-player-meeple', '.ir-pp-icon', '.ir-rail-actions button'];
  const MIN_TAP = 32;
  const MIN_FONT = 12;
  const MAX_RADIUS = 3;
  const scope = '#ir-root, #ir-root *, .ir-pp, .ir-pp *';
  const scopeAndTips = `${scope}, .ir-tip, .ir-tip *`;
  const label = (/** @type {Element} */ e) => `${e.tagName.toLowerCase()}.${String(e.className).split(' ').filter((c) => c !== '').slice(0, 2).join('.')}`;
  const visible = (/** @type {Element} */ e) => {
    const r = e.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden';
  };
  const uniq = (/** @type {string[]} */ list) => [...new Set(list)];
  /** @type {{ 2: string[], 3: string[], 4: string[], 5: string[], 6: string[], 8: string[], 10: string[], 11: string[], 12: string[], 13: string[], 14: string[], 15: string[], 16: string[], 17: string[], 18: string[] }} */
  const out = { 2: [], 3: [], 4: [], 5: [], 6: [], 8: [], 10: [], 11: [], 12: [], 13: [], 14: [], 15: [], 16: [], 17: [], 18: [] };

  // 2: 浮いた要素
  for (const e of document.querySelectorAll(scope)) {
    const position = getComputedStyle(e).position;
    if (position === 'fixed' || position === 'sticky') {
      out[2].push(`${label(e)}（${position}）`);
    }
  }

  // 3: 押せる要素の大きさ
  for (const e of document.querySelectorAll('#ir-root button, #ir-root [role="button"], #ir-root .ir-can, #ir-root .ir-token-pick, .ir-pp button')) {
    const r = e.getBoundingClientRect();
    if (visible(e) && (r.width < MIN_TAP - 0.5 || r.height < MIN_TAP - 0.5)) {
      out[3].push(`${label(e)}（${Math.round(r.width)}×${Math.round(r.height)}）`);
    }
  }

  // 4: title 属性（ツールチップは Tips.js の data-ir-tip。011 §6.5）
  for (const e of document.querySelectorAll('#ir-root [title], .ir-pp [title]')) {
    out[4].push(`${label(e)}（title="${e.getAttribute('title')}"）`);
  }

  // 5: 文字の大きさ（テキストノードを直接持つ要素）
  for (const e of document.querySelectorAll(scopeAndTips)) {
    const hasText = [...e.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? '').trim() !== '');
    if (!hasText || !visible(e)) {
      continue;
    }
    // カードの面の上の層の文字（名前・エネルギー・スコア・No.・I/II・Tier・COST/BONUS など）は、紙のカードと同じ縮尺で幅に比例するので除外する
    // （全文はツールチップで 12px 以上）。床の数字（.ir-fl-n）は除外しない（012 §5.3。12px の下限を CSS で守る）
    if (e.closest('.ir-face-layer') !== null && !e.classList.contains('ir-fl-n') && !e.classList.contains('ir-fl-times')) {
      continue;
    }
    const size = parseFloat(getComputedStyle(e).fontSize);
    if (size < MIN_FONT - 0.01) {
      out[5].push(`${label(e)}（${size}px）`);
    }
  }

  // 6: 入れ子のスクロール（タッチで開いたツールチップの内側は #ir-root の外なので対象外）
  for (const e of document.querySelectorAll('#ir-root *')) {
    const cs = getComputedStyle(e);
    const scrollY = cs.overflowY === 'auto' || cs.overflowY === 'scroll';
    const scrollX = cs.overflowX === 'auto' || cs.overflowX === 'scroll';
    if ((scrollY && e.scrollHeight > e.clientHeight + 1) || (scrollX && e.scrollWidth > e.clientWidth + 1)) {
      out[6].push(label(e));
    }
  }

  // 8: 角丸（要素と、content を持つ ::before / ::after）
  const radiusOf = (/** @type {CSSStyleDeclaration} */ cs) => {
    let max = 0;
    for (const corner of ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomLeftRadius', 'borderBottomRightRadius']) {
      const value = cs[/** @type {'borderTopLeftRadius'} */ (corner)];
      if (value.endsWith('%')) {
        max = Math.max(max, parseFloat(value) > 0 ? 9999 : 0);
      } else {
        max = Math.max(max, parseFloat(value) || 0);
      }
    }
    return max;
  };
  for (const e of document.querySelectorAll(scopeAndTips)) {
    if (!visible(e) || ROUND_ALLOWED.some((selector) => e.matches(selector))) {
      continue;
    }
    const own = radiusOf(getComputedStyle(e));
    if (own > MAX_RADIUS) {
      out[8].push(`${label(e)}（${own === 9999 ? '50%' : `${own}px`}）`);
    }
    for (const pseudo of ['::before', '::after']) {
      const cs = getComputedStyle(e, pseudo);
      if (cs.content !== 'none' && cs.content !== 'normal' && radiusOf(cs) > MAX_RADIUS) {
        out[8].push(`${label(e)}${pseudo}（角丸）`);
      }
    }
  }

  // 10: 英語名（Card captions）が他の文字・カードと重ならない（枠の 1px 内側で測る。英語名は幅いっぱいの要素なので、実際の文字より広めに見る）
  const rectOf = (/** @type {Element} */ e) => e.getBoundingClientRect();
  const crosses = (/** @type {DOMRect} */ a, /** @type {DOMRect} */ b) =>
    Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
  const captions = [...document.querySelectorAll('#ir-root .ir-caption')].filter((e) => visible(e));
  if (captions.length > 0) {
    const texts = [...document.querySelectorAll('#ir-root *')].filter((e) =>
      visible(e) && !e.classList.contains('ir-caption') && !e.closest('.ir-caption')
      && [...e.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? '').trim() !== ''));
    const cards = [...document.querySelectorAll('#ir-root .ir-card')].filter((e) => visible(e));
    for (const caption of captions) {
      const own = caption.closest('.ir-card');
      const box = rectOf(caption);
      const name = (caption.textContent ?? '').trim();
      for (const other of [...texts, ...cards, ...captions.filter((c) => c !== caption)]) {
        if (other === caption || other === own || (own !== null && own.contains(other)) || other.contains(caption)) {
          continue;
        }
        if (crosses(box, rectOf(other))) {
          out[10].push(`「${name}」が ${label(other)} と重なる`);
        }
      }
    }
  }

  // 11: アイコンの見かけの高さ（枠の高さ × 絵が枠に占める割合。鍵・錠前は 013 で切り詰め済みで 54/56、スコアは 60/64、ほかは枠いっぱい）
  const MIN_ICON = 18;
  const artRatio = (/** @type {string} */ key) => (key.startsWith('key_') || key.startsWith('lock_') ? 54 / 56 : (key === 'icon_score' ? 60 / 64 : 1));
  for (const e of document.querySelectorAll('#ir-root [data-ir-ui], .ir-pp [data-ir-ui], .ir-tip [data-ir-ui]')) {
    const key = /** @type {HTMLElement} */ (e).dataset.irUi ?? '';
    // 面の層の中のアイコンは、一覧のプレビュー（faces.js）で幅ごとに測る（紙のカードと同じ縮尺。床の幅 81〜89px は許容。012 §5.3）
    if (!/^(key_|lock_|icon_|token_)/.test(key) || !visible(e) || e.classList.contains('ir-light') || e.closest('.ir-face-layer') !== null) {
      continue;
    }
    const seen = rectOf(e).height * artRatio(key);
    if (seen < MIN_ICON - 0.3) {
      out[11].push(`${label(e)} ${key}（見かけ ${seen.toFixed(1)}px）`);
    }
  }
  for (const e of document.querySelectorAll('.ir-pp-icon.ir-sym')) {
    if (visible(e) && rectOf(e).height < MIN_ICON) {
      out[11].push(`${label(e)}（${rectOf(e).height}px）`);
    }
  }

  // 12: パネルの項目の中でアイコンと値が重ならない
  for (const item of document.querySelectorAll('.ir-pp-item')) {
    const icon = item.querySelector('.ir-pp-icon');
    const value = item.querySelector('.ir-pp-value');
    if (icon !== null && value !== null && visible(icon) && visible(value) && crosses(rectOf(icon), rectOf(value))) {
      out[12].push(`${item.getAttribute('data-item') ?? ''}: アイコンと値が重なる`);
    }
  }

  // 13: 扉が床カードの下半分を覆わない（床の上端から 50% より下に、扉の下端が来ない）
  for (const room of document.querySelectorAll('#ir-root .ir-room')) {
    const floor = room.querySelector('.ir-room-floor-box');
    const door = room.querySelector('.ir-room-card-box');
    if (floor === null || door === null || !visible(floor) || !visible(door)) {
      continue;
    }
    const f = rectOf(floor);
    const d = rectOf(door);
    const limit = f.top + f.height * 0.5;
    if (d.bottom > limit + 0.6) {
      out[13].push(`部屋 ${room.getAttribute('data-pos') ?? ''}: 扉の下端が床の ${Math.round(((d.bottom - f.top) / f.height) * 1000) / 10}% まで届く`);
    }
  }

  // 14: 面の層（表のカードに有る・裏向きに無い）
  const FRONT = /^(M\d{3}|F\d{2}|R[1-5][ABC]?|[IE]\d{2}|O\d{3}|Erev)$/;
  for (const e of document.querySelectorAll('[data-ir-key]')) {
    const key = /** @type {HTMLElement} */ (e).dataset.irKey ?? '';
    const layers = [...e.children].filter((c) => c.classList.contains('ir-face-layer'));
    if (FRONT.test(key)) {
      if (layers.length !== 1 || layers[0].getAttribute('data-ir-layer-key') !== key) {
        out[14].push(`${label(e)} ${key}: 層が ${layers.length} 個（${layers.map((l) => l.getAttribute('data-ir-layer-key')).join(',')}）`);
      }
      // 名前は 1 行に収まる（015 §5.4。書体の読み込み後に測り直した結果。2 行に落ちたものは dataset.irFit = '2'）
      for (const n of e.querySelectorAll('.ir-fl-name, .ir-fl-room, .ir-fl-ego-name')) {
        if (/** @type {HTMLElement} */ (n).dataset.irFit === '2') {
          out[14].push(`${label(e)} ${key}: 名前が 2 行（${n.textContent}）`);
        }
      }
    } else if (layers.length > 0 || e.querySelector('[data-ir-layer-key]') !== null || /** @type {HTMLElement} */ (e).dataset.irLayerKey !== undefined) {
      out[14].push(`${label(e)} ${key}: 裏向きなのに層がある`);
    }
  }

  // 15: ミープルの置き方（018 §A）。部屋の実際のミープルをいったん外し、大（1 人・左右 1 人ずつ）と小（4 人）の組を仮に置いて測る。
  // 裏向きの想い出カードには重なってよいが、錠前のアイコン・表向きの想い出カード・床の名前と数字・ほかのミープルには重ならず、面積の 9 割以上が床の面の上にある
  const PROBE_SETS = [[0, 1], [2, 3], [0, 1, 2, 3]];
  const hit = (/** @type {DOMRect} */ a, /** @type {DOMRect} */ b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
  for (const room of document.querySelectorAll('#ir-root .ir-room')) {
    const holder = room.querySelector('.ir-room-meeples');
    const door = room.querySelector('.ir-room-card-box');
    const floorBox = room.querySelector('.ir-room-floor-box');
    if (holder === null || door === null || floorBox === null || !visible(floorBox)) {
      continue;
    }
    const pos = room.getAttribute('data-pos') ?? '';
    const real = [...holder.children];
    real.forEach((m) => m.remove());
    for (const slots of PROBE_SETS) {
      const probes = slots.map((slot) => {
        const m = document.createElement('div');
        m.className = 'ir-meeple';
        m.dataset.slot = String(slot);
        m.style.visibility = 'hidden';
        holder.append(m);
        return m;
      });
      const faceUp = door.querySelector('[data-ir-key^="M"]') !== null;
      const floor = floorBox.getBoundingClientRect();
      const blocked = [
        ...[...room.querySelectorAll('.ir-room-lock-icon')].filter(visible).map((e) => ({ name: '錠前のアイコン', rect: e.getBoundingClientRect() })),
        ...(faceUp ? [{ name: '表向きの想い出カード', rect: door.getBoundingClientRect() }] : []),
        ...[...room.querySelectorAll('.ir-room-floor-box .ir-fl-name, .ir-room-floor-box .ir-fl-room, .ir-room-floor-box .ir-fl-n')].filter(visible).map((e) => ({ name: '床の名前・数字', rect: e.getBoundingClientRect() })),
      ];
      const rects = probes.map((m) => m.getBoundingClientRect());
      const who = (/** @type {number} */ i) => `部屋 ${pos}（${slots.length} 人）: スロット ${slots[i]} のミープル`;
      rects.forEach((r, i) => {
        if (r.width <= 0 || r.height <= 0) {
          out[15].push(`${who(i)}の大きさが 0`);
          return;
        }
        for (const b of blocked) {
          if (hit(r, b.rect)) {
            out[15].push(`${who(i)}が${b.name}に重なる`);
          }
        }
        const inside = Math.max(0, Math.min(r.right, floor.right) - Math.max(r.left, floor.left)) * Math.max(0, Math.min(r.bottom, floor.bottom) - Math.max(r.top, floor.top));
        if (inside < 0.9 * r.width * r.height) {
          out[15].push(`${who(i)}の床の面の上の面積が ${Math.round((inside / (r.width * r.height)) * 100)}%`);
        }
        for (let j = i + 1; j < rects.length; j++) {
          if (hit(r, rects[j])) {
            out[15].push(`${who(i)}がスロット ${slots[j]} のミープルに重なる`);
          }
        }
      });
      probes.forEach((m) => m.remove());
    }
    holder.append(...real);
  }

  // 18: xl・wide では、手札が 6 枚以下（1440×900 以上の画面では 8 枚以下）なら、手札のカードが全部、スクロールしない画面の高さに収まる（018 §D）
  const layout = document.getElementById('ir-root')?.dataset.layout;
  if (layout === 'xl' || layout === 'wide') {
    const cards = [...document.querySelectorAll('#ir-root .ir-hand .ir-card')].filter(visible);
    // プレビューの画面の高さは、ブラウザの上部の約 130px を引いた値（900 - 130 = 770）
    const limit = window.innerWidth >= 1440 && window.innerHeight >= 770 ? 8 : 6;
    if (cards.length > 0 && cards.length <= limit) {
      const bottom = Math.max(...cards.map((c) => c.getBoundingClientRect().bottom + window.scrollY));
      if (bottom > window.innerHeight + 0.5) {
        out[18].push(`手札 ${cards.length} 枚の下端 ${Math.round(bottom)} が画面の高さ ${window.innerHeight} を超える（${layout}）`);
      }
    }
  }

  // 16: 部屋の裏向きカードの錠前のアイコンが、印刷の錠前を覆う（015 §8.4）
  for (const room of document.querySelectorAll('#ir-root .ir-room')) {
    const holder = room.querySelector('.ir-room-lock');
    const card = room.querySelector('.ir-slot-room-card');
    const box = room.querySelector('.ir-room-card-box');
    if (holder === null || card === null || box === null || Number(/** @type {HTMLElement} */ (holder).dataset.count ?? '0') < 1) {
      continue;
    }
    const pos = room.getAttribute('data-pos') ?? '';
    const level = Number(/** @type {HTMLElement} */ (room).dataset.level ?? '1');
    const icons = [...holder.querySelectorAll('.ir-room-lock-icon')];
    if (icons.length !== level) {
      out[16].push(`部屋 ${pos}: 錠前のアイコンが ${icons.length} 個（レベル ${level}）`);
    }
    const c = card.getBoundingClientRect();
    const boxRect = box.getBoundingClientRect();
    // 印刷の錠前の上下（カードの高さに対する、上端からの割合）と横（幅に対する割合）
    const bands = level === 2 ? [[0.588, 0.697], [0.722, 0.832]] : [[0.587, 0.697]];
    const left = c.left + c.width * 0.409;
    const right = c.left + c.width * 0.587;
    icons.forEach((icon, i) => {
      const r = icon.getBoundingClientRect();
      const band = bands[i];
      if (band === undefined) {
        return;
      }
      const top = c.top + c.height * band[0];
      const bottom = c.top + c.height * band[1];
      const margin = 0.5;
      if (r.top > top - margin || r.bottom < bottom + margin || r.left > left - margin || r.right < right + margin) {
        out[16].push(`部屋 ${pos}: ${i + 1} つ目のアイコン（上 ${(r.top - c.top).toFixed(1)} 下 ${(r.bottom - c.top).toFixed(1)}）が印刷の錠前（上 ${(top - c.top).toFixed(1)} 下 ${(bottom - c.top).toFixed(1)}）を覆わない`);
      }
      if (r.top < boxRect.top - 0.5 || r.bottom > boxRect.bottom + 0.5) {
        out[16].push(`部屋 ${pos}: ${i + 1} つ目のアイコンが想い出カードの箱の外にはみ出す`);
      }
    });
    for (let e = holder; e !== null && e !== room; e = e.parentElement) {
      const mask = getComputedStyle(e).maskImage;
      if (mask !== '' && mask !== 'none') {
        out[16].push(`部屋 ${pos}: 錠前の祖先 ${label(e)} に mask-image がある`);
      }
    }
  }

  for (const key of /** @type {const} */ ([2, 3, 4, 5, 6, 8, 10, 11, 12, 13, 14, 15, 16, 18])) {
    out[key] = uniq(out[key]);
  }
  // 17: 個数の札の押せる範囲が、トークンの絵を覆わない（016 B-18）
  for (const badge of document.querySelectorAll('#ir-root .ir-token-badge')) {
    const icon = badge.closest('.ir-token')?.querySelector('.ir-token-icon');
    if (icon === null || icon === undefined || !visible(badge)) {
      continue;
    }
    const b = badge.getBoundingClientRect();
    const i = icon.getBoundingClientRect();
    if (b.right > i.left && b.left < i.right && b.top < i.top + i.height * 0.65) {
      out[17].push(`${label(badge)}（絵の上から ${Math.round(((b.top - i.top) / i.height) * 100)}% から下を覆う）`);
    }
  }

  return out;
}

/**
 * 検査 9: `ir-off`（今は選べない）の要素を押すと、理由のメッセージが出る（`window.__irMessages` が増える。無反応にしない。011 §5.7）。
 * `ir-off` がない場面では何もしない。押した要素を `ir-off` の種類（部屋・カード・トークン）ごとに 1 つずつ試す。
 * メッセージは 2 秒以内に同じ文を繰り返さない仕様なので、押すたびに文が変わるものだけを数える（同じ文のときは「増えない」を警告にしない）。
 * `page.evaluate` に渡す関数は自己完結（外の変数を使わない）。
 * @returns {{ tried: number, warnings: string[] }}
 */
export function runBlockedClickCheck() {
  const label = (/** @type {Element} */ e) => `${e.tagName.toLowerCase()}.${String(e.className).split(' ').filter((c) => c !== '').slice(0, 2).join('.')}`;
  /** @type {{ message: string, type: string }[]} */
  const messages = /** @type {any} */ (window).__irMessages ?? [];
  /** @type {string[]} */
  const warnings = [];
  const seen = new Set();
  let tried = 0;
  for (const e of document.querySelectorAll('#ir-root .ir-off')) {
    const r = e.getBoundingClientRect();
    const kind = e.classList.contains('ir-room') ? 'room' : (e.classList.contains('ir-token') ? 'token' : 'card');
    if (r.width < 4 || r.height < 4 || seen.has(kind)) {
      continue;
    }
    seen.add(kind);
    tried += 1;
    const before = messages.length;
    const lastMessage = messages.length > 0 ? messages[messages.length - 1].message : null;
    /** @type {HTMLElement} */ (e).click();
    const after = messages.length;
    const message = after > before ? messages[after - 1].message : null;
    if (after === before) {
      // 同じ文を 2 秒以内に出さないための間引きなら、直前の文が同じ理由のはず
      const why = e.getAttribute('data-ir-why');
      if (lastMessage === null || (why !== null && why !== lastMessage)) {
        warnings.push(`${label(e)} を押してもメッセージが出ない`);
      }
    } else if (message === null || message.trim() === '') {
      warnings.push(`${label(e)} を押したメッセージが空`);
    }
  }
  return { tried, warnings };
}

/**
 * 検査 7 のための、ページの中の部品。ツールチップの対象（代表）を探し、出ているツールチップを測る。
 * `page.evaluate` に渡す関数は自己完結（外の変数を使わない）。
 */

/**
 * 代表の対象を探して、画面の中央にスクロールし、位置を返す（見つからなければ null）。
 * @param {{ name: string, selector: string }} kind
 * @returns {{ name: string, x: number, y: number, selectable: boolean, width: number } | null}
 */
export function locateTipTarget({ name, selector }) {
  const SELECTABLE = '.ir-can, .ir-picked, .ir-off, .ir-token-pick';
  for (const e of document.querySelectorAll(selector)) {
    if (!(e instanceof HTMLElement)) {
      continue;
    }
    e.scrollIntoView({ block: 'center', inline: 'center' });
    const bar = document.getElementById('page-title');
    const barBottom = bar === null ? 0 : bar.getBoundingClientRect().bottom;
    const r = e.getBoundingClientRect();
    if (r.width < 4 || r.height < 4 || r.left < 0 || r.right > window.innerWidth || r.top < barBottom || r.bottom > window.innerHeight) {
      continue;
    }
    // 中心が別の部品（部屋の想い出カードなど）に隠れているときは、下側・上側の点でも試す。
    // 床カードの中心（50%）は扉の下端とほぼ一致する（013 §3.3）ので、扉に当たらない下半分の点（75%）を先に試す
    const points = [[0.5, 0.75], [0.5, 0.5], [0.5, 0.92], [0.5, 0.08], [0.1, 0.5], [0.9, 0.5]];
    const found = points
      .map(([fx, fy]) => ({ x: r.left + r.width * fx, y: r.top + r.height * fy }))
      .find((p) => {
        const hit = document.elementFromPoint(p.x, p.y);
        return hit !== null && e.contains(hit);
      });
    if (found === undefined) {
      continue;
    }
    const { x, y } = found;
    return { name, x, y, selectable: e.closest(SELECTABLE) !== null, width: r.width };
  }
  return null;
}

/**
 * 出ているツールチップを、座標 (x, y) の対象に対して測り、警告の文を返す。
 * - 画面内（端から 8px）・ステータスバーの下・対象を覆わない・画像が卓の同じカードの 1.25 倍以上
 * @param {{ x: number, y: number }} point 対象の中心
 * @returns {string[]}
 */
export function measureTip(point) {
  const warnings = [];
  const tip = document.querySelector('.ir-tip');
  if (!(tip instanceof HTMLElement)) {
    return ['ツールチップが出ない'];
  }
  const hit = document.elementFromPoint(point.x, point.y);
  const tipRect = tip.getBoundingClientRect();
  const bar = document.getElementById('page-title');
  const barBottom = bar === null ? 0 : Math.max(0, bar.getBoundingClientRect().bottom);
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const tol = 0.5;
  if (tipRect.left < 8 - tol || tipRect.right > vw - 8 + tol || tipRect.top < 8 - tol || tipRect.bottom > vh - 8 + tol) {
    warnings.push(`画面の端から 8px 以内（${Math.round(tipRect.left)},${Math.round(tipRect.top)}-${Math.round(tipRect.right)},${Math.round(tipRect.bottom)} / ${vw}×${vh}）`);
  }
  if (tipRect.top < barBottom - tol) {
    warnings.push(`ステータスバー（下端 ${Math.round(barBottom)}）にかかる（top ${Math.round(tipRect.top)}）`);
  }
  // 対象: 中心の下の要素から、ツールチップの対象（data-ir-tip・data-ir-zoom-key・.ir-card）を探す
  const target = hit === null ? null : (hit.closest('[data-ir-tip]') ?? hit.closest('[data-ir-zoom-key]') ?? hit.closest('.ir-card'));
  if (target !== null) {
    const r = target.getBoundingClientRect();
    if (tipRect.left < r.right - tol && tipRect.right > r.left + tol && tipRect.top < r.bottom - tol && tipRect.bottom > r.top + tol) {
      warnings.push('対象を覆っている');
    }
    const image = tip.querySelector('.ir-tip-image');
    if (image instanceof HTMLElement && target.classList.contains('ir-card')) {
      const w = image.getBoundingClientRect().width;
      if (w < r.width * 1.25 - 1) {
        warnings.push(`画像（幅 ${Math.round(w)}）が卓の同じカード（幅 ${Math.round(r.width)}）の 1.25 倍未満`);
      }
    }
  }
  return warnings;
}
