// BGA が画面に渡す API（`bga`）とグローバルの代わり。プレビュー（preview.js）と、サーバーにつなぐ画面（bridge/bridge.js）が使う。

/** @param {string} text */
export const escapeHtml = (text) => text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);

/** グローバル（`_` と `importEsmLib`） */
export function installGlobals() {
  Object.assign(window, {
    _: (/** @type {string} */ text) => text,
    importEsmLib: async (/** @type {string} */ name, /** @type {string} */ version) => {
      const lib = await import(/* @vite-ignore */ `https://x.boardgamearena.net/data/game-libs/${name}/${version}/dist/${name}.esm.js`);
      return lib;
    },
  });
}

/**
 * @param {object} deps
 * @param {() => number} deps.me 自分のプレイヤー ID
 * @param {boolean} deps.spectator
 * @param {() => Record<string, any>} deps.players `gamedatas.players`
 * @param {() => number} deps.actplayer 手番のプレイヤー
 * @param {HTMLElement} deps.titleEl
 * @param {HTMLElement} deps.buttonsEl
 * @param {HTMLElement} deps.gameArea
 * @param {boolean} deps.animations
 * @param {Record<string, any>} deps.registered 登録された状態クラス
 * @param {{ message: string, type: string }[]} deps.messages `showMessage` の控え
 * @param {(error: unknown) => void} deps.showError
 * @param {(name: string, args: unknown) => Promise<unknown>} deps.performAction
 */
export function createFakeBga(deps) {
  const { titleEl, buttonsEl, gameArea, registered, messages, showError } = deps;
  /** @type {{ handlers: any[] }} */
  const notifications = { handlers: [] };

  /** @param {number | string} id */
  function playerNameHtml(id) {
    const p = deps.players()[String(id)];
    return p === undefined ? String(id) : `<span class="pv-player-name" style="font-weight:bold;color:#${p.color}">${escapeHtml(p.name)}</span>`;
  }

  /**
   * ステータスバーのタイトル。`${you}`・`${actplayer}` と `args` を差し込む。
   * @param {string} text
   * @param {Record<string, unknown>} [args]
   */
  function setTitle(text, args = {}) {
    const you = `<span style="font-weight:bold;color:#${deps.players()[String(deps.me())]?.color ?? '000'}">You</span>`;
    let html = text.replaceAll('${you}', you).replaceAll('${actplayer}', playerNameHtml(deps.actplayer()));
    for (const [key, value] of Object.entries(args)) {
      html = html.replaceAll('${' + key + '}', String(value));
    }
    titleEl.innerHTML = html;
  }

  const bga = {
    states: {
      register(/** @type {string} */ name, /** @type {any} */ handler) {
        registered[name] = handler;
      },
    },
    gameArea: {
      getElement: () => gameArea,
    },
    players: {
      getCurrentPlayerId: () => (deps.spectator ? 9999999 : deps.me()),
      isCurrentPlayerSpectator: () => deps.spectator,
    },
    playerPanels: {
      getElement: (/** @type {number} */ id) => /** @type {HTMLElement} */ (document.getElementById(`pv-panel-body-${id}`)),
    },
    statusBar: {
      setTitle,
      addActionButton(
        /** @type {string} */ label,
        /** @type {(event: Event) => unknown} */ callback,
        /** @type {{ color?: string, disabled?: boolean, tooltip?: string, id?: string, destination?: HTMLElement | string, title?: string }} */ options = {},
      ) {
        // 本物の BGA は `classes` を split して、undefined で TypeError になる。同じ厳しさで例外を投げる（013 §3.10 N-14）
        for (const [key, value] of Object.entries(options)) {
          if (value === undefined) {
            throw new TypeError(`addActionButton: options.${key} is undefined (use definedParams)`);
          }
        }
        const color = options.color ?? 'primary';
        const button = document.createElement('button');
        button.type = 'button';
        button.className = `pv-button pv-button-${color}`;
        button.innerHTML = label;
        if (options.id !== undefined) {
          button.id = options.id;
        }
        if (options.tooltip !== undefined) {
          button.title = options.tooltip;
        }
        // BGA の `title` は、ラベルがアイコンのときの平文の説明（ボタンの title 属性になる）
        if (options.title !== undefined) {
          button.title = options.title;
        }
        if (options.disabled === true) {
          button.disabled = true;
          button.classList.add('pv-disabled');
        }
        button.addEventListener('click', (event) => {
          Promise.resolve()
            .then(() => callback(event))
            .catch(showError);
        });
        // `destination` を渡すと、ステータスバーではなくその要素に置く（BGA の文書: 「ボタンを足す DOM 要素」）
        const destination = typeof options.destination === 'string' ? document.getElementById(options.destination) : options.destination;
        (destination ?? buttonsEl).appendChild(button);
        return button;
      },
      // 文書は対象を書いていない【未確認】。悪い側に寄せ、`destination` に置いたボタンは外さない（実装が自分で remove() する。仕様書 011 §8・§9.1）
      removeActionButtons() {
        buttonsEl.replaceChildren();
      },
    },
    dialogs: {
      // 画面の上に 3 秒出る箱の代用。内容は messages に積む（検査 9）
      showMessage(/** @type {string} */ message, /** @type {string} */ type = 'info') {
        messages.push({ message, type });
        const box = document.createElement('div');
        box.className = `pv-message${type === 'error' ? ' pv-message-error' : ''}`;
        box.textContent = message;
        document.body.appendChild(box);
        setTimeout(() => box.remove(), 3000);
      },
    },
    actions: {
      performAction: (/** @type {string} */ name, /** @type {unknown} */ args = {}) => deps.performAction(name, args),
    },
    notifications: {
      setupPromiseNotifications(/** @type {{ handlers: any[] }} */ options) {
        notifications.handlers = options.handlers;
      },
    },
    images: {
      getImgUrl: (/** @type {string} */ file) => `/src/img/${file}`,
      dontPreloadImages() {},
    },
    gameui: {
      bgaAnimationsActive: () => deps.animations,
      // Game.hookLogFormat が差し替える。実物の GameGui にも同名のメソッドがある
      bgaFormatText: (/** @type {string} */ log, /** @type {any} */ args) => ({ log, args }),
    },
  };

  /** 通知 `name` を、登録された handlers の notif_<name> に渡す */
  async function dispatchNotification(/** @type {string} */ name, /** @type {any} */ args, ignoreUnknown = false) {
    for (const handler of notifications.handlers) {
      if (typeof handler[`notif_${name}`] === 'function') {
        await handler[`notif_${name}`](args);
        return;
      }
    }
    if (ignoreUnknown) {
      return;
    }
    throw new Error(`通知 ${name} を処理するハンドラーがありません`);
  }

  return { bga, playerNameHtml, dispatchNotification };
}
