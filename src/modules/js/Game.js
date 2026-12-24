/**
 *------
 * BGA framework: Gregory Isabelli & Emmanuel Colin & BoardGameArena
 * IRevolveThereforeIAm implementation : © だんじり協奏曲 (Danjiri Concerto) https://x.com/danjiriconcerto
 *
 * This code has been produced on the BGA studio platform for use on http://boardgamearena.com.
 * See http://en.boardgamearena.com/#!doc/Studio for more information.
 * -----
 *
 * クライアントの入口（仕様書 003 §6.1、009 §15）。Game.js は setup、状態クラスの登録、通知の購読だけを持つ。
 * 盤面の枠は board/、カード表示は cards/、レイアウトの計算は ui/ にある。
 */
import { buildBoard, placeFloating } from './board/Board.js';
import { CommonArea } from './board/CommonArea.js';
import { PlayerAreas } from './board/PlayerAreas.js';
import { PlayerPanels } from './board/PlayerPanels.js';
import { recallFromGamedatas } from './board/view-model.js';
import { setFaceContext } from './cards/face-context.js';
import { createCardManagers } from './cards/managers.js';
import { CommonNotifications } from './notifications.js';
import { PlayerNotifications } from './player-notifications.js';
import { MoveState } from './states/MoveState.js';
import { registerActionStates } from './states/register.js';
import { whyOf } from './cards/selection.js';
import { captionOf } from './ui/card-info-model.js';
import { createIcon } from './ui/icons.js';
import { Layout } from './ui/Layout.js';
import { Tips } from './ui/Tips.js';
import { formatLogArgs } from './ui/log-format.js';
import { shouldShow } from './ui/message-throttle.js';
import { buildCardTexts } from './ui/texts.js';
import { int } from './ui/dom.js';

const BgaAnimations = await importEsmLib('bga-animations', '1.x');
const BgaCards = await importEsmLib('bga-cards', '1.x');

export class Game {
    /**
     * @param {Bga} bga
     */
    constructor(bga) {
        this.bga = bga;
        /** @type {import('./board/Board.js').BoardRefs | null} */
        this.board = null;
        /** @type {import('./cards/managers.js').Managers | null} */
        this.cards = null;
        /** @type {Layout | null} */
        this.layout = null;
        /** @type {CommonArea | null} */
        this.common = null;
        /** @type {PlayerAreas | null} */
        this.playerAreas = null;
        /** @type {PlayerPanels | null} */
        this.panels = null;
        /** @type {import('./ui/texts.js').CardTexts | null} */
        this.texts = null;

        // 操作 UI の状態（21・24・60・51・61・62・71・72。U-10）。盤面は setup で作られるので、参照は使うときに取る
        registerActionStates(bga, () => ({
            playerAreas: this.playerAreas,
            common: this.common,
            refs: this.board,
            me: bga.players.isCurrentPlayerSpectator() ? null : int(bga.players.getCurrentPlayerId()),
            cards: this.cards,
            BgaCards,
            texts: this.texts,
            catalog: /** @type {any} */ (this.gamedatas)?.catalog,
        }));
        // 移動の計画（31。U-3）。盤面は setup で作られるので、参照は使うときに取る
        bga.states.register('Move', new MoveState(bga, () => ({
            playerAreas: this.playerAreas,
            common: this.common,
            refs: this.board,
            me: bga.players.isCurrentPlayerSpectator() ? null : int(bga.players.getCurrentPlayerId()),
            texts: this.texts,
        })));
    }

    /**
     * 画面を組み立てる。ページを開くたび（F5 を含む）に呼ばれる。gamedatas は getAllDatas の戻り値（仕様書 007 §8）。
     * 中身が無い（空の gamedatas）でも例外を出さない。
     *
     * @param {Gamedatas} gamedatas
     */
    setup(gamedatas) {
        this.gamedatas = gamedatas;
        // 拡大表示用のシートは使うまで読み込まない（009 §10.1）
        this.bga.images.dontPreloadImages([1, 2, 3].map((n) => `ir_mem_zoom_${n}.webp`).concat(['ir_land_zoom_1.webp', 'ir_land_zoom_2.webp']));

        // 英語のカード文（`_()` は setup 以降に呼ぶ。003 §7.1）。カードの下の英語名（Card captions）にも使う
        const texts = buildCardTexts();
        this.texts = texts;
        // カードの面の上の層（名前・数字・式。012）が引く文字とカタログ。カードを描く前に入れる
        setFaceContext({ texts, catalog: /** @type {any} */ (gamedatas)?.catalog });
        this.cards = createCardManagers({
            BgaCards,
            BgaAnimations,
            imgUrl: (file) => this.bga.images.getImgUrl(file),
            animationsActive: () => this.bga.gameui.bgaAnimationsActive(),
            captionOf: (key) => captionOf(key, texts),
        });

        const spectator = this.bga.players.isCurrentPlayerSpectator();
        const board = buildBoard(this.bga.gameArea.getElement(), {
            players: gamedatas?.players ?? {},
            playerOrder: gamedatas?.playerorder,
            me: spectator ? null : int(this.bga.players.getCurrentPlayerId()),
        });
        this.board = board;
        // プレイヤーの領域（手札・自己構成済み・自我・トークン・獲得した目標。U-5）。自我と目標は共通の領域の通知からも使う
        const playerAreas = new PlayerAreas({
            refs: board,
            cards: this.cards,
            BgaCards,
            imgUrl: (file) => this.bga.images.getImgUrl(file),
            animationsActive: () => this.bga.gameui.bgaAnimationsActive(),
            me: spectator ? null : int(this.bga.players.getCurrentPlayerId()),
            players: gamedatas?.players ?? {},
            // Layout はこの後で作る。setup の間の呼び出しは何もせず、作るときに枚数を渡す
            onHandCount: (count) => this.layout?.setHandCount(count),
        });
        this.playerAreas = playerAreas;
        // 共通の領域（回廊・場札・山札・精神トラック・強化自我・目標。U-4）。中身は gamedatas から描く
        this.common = new CommonArea({
            refs: board,
            cards: this.cards,
            BgaCards,
            imgUrl: (file) => this.bga.images.getImgUrl(file),
            animationsActive: () => this.bga.gameui.bgaAnimationsActive(),
            playerAreas,
            players: gamedatas?.players ?? {},
        });
        this.common.setup(gamedatas);
        playerAreas.setup(gamedatas);
        // プレイヤーパネルの 3 行（スコア・手札・トークン・階層・鍵。U-6）。BGA 標準の枠に足す
        this.panels = new PlayerPanels({
            getElement: (playerId) => this.bga.playerPanels.getElement(playerId),
            imgUrl: (file) => this.bga.images.getImgUrl(file),
            animationsActive: () => this.bga.gameui.bgaAnimationsActive(),
            playerName: (playerId) => String(gamedatas?.players?.[playerId]?.name ?? playerId),
        });
        this.panels.setup(gamedatas);
        // ツールチップの管理役（011 §6）。カードの要素から英語の名前と効果を引く。document で受けるので、ログ・パネルの項目も対象
        const catalog = /** @type {any} */ (gamedatas)?.catalog;
        const imgUrl = (/** @type {string} */ file) => this.bga.images.getImgUrl(file);
        new Tips({
            root: board.root,
            texts,
            catalog,
            imgUrl,
            objectiveStatus: () => this.common?.objectiveStatus,
            spiritHasLight: (id) => this.common?.lights.has(id),
        }).attach();
        // 想起中なら（再読み込み）、表向きの部屋のカードに「対象」の印を付ける（011 §3.1）
        const recall = recallFromGamedatas(gamedatas);
        if (recall !== null) {
            this.common.ready.then(() => this.common?.markRecallSubject(recall.pos));
        }
        // 選べないもの（ir-off）を押したら理由を出す（011 §5.7）
        this.watchBlockedClicks(board.root);
        // 幅を測って data-layout と CSS 変数を入れ、以後は ResizeObserver で追従する。layout が変わるたびに piles と open の置き場所を替える
        this.layout = new Layout(board.root, (layout) => placeFloating(board, layout), { handCount: playerAreas.handData.size, spectator });

        // ログの引数の整形（カード名・部屋名・トークン名。009 §9）。ログ・リプレイは setup の後に描かれる
        this.hookLogFormat();
        this.setupNotifications();
    }

    /**
     * 選べないもの（`ir-off`）を押したら、理由を `showMessage(…, 'info')` で出す（D.1。無反応にしない。011 §5.7）。同じ文は 2 秒以内に繰り返さない。
     * 理由は要素の `data-ir-why`（各状態が付ける）、無ければ一般の文。盤面の中のクリックを 1 か所で受ける（部屋・カード・トークンで共通）。
     * @param {HTMLElement} root `#ir-root`
     */
    watchBlockedClicks(root) {
        /** @type {Record<string, number>} */
        let history = {};
        root.addEventListener('click', (event) => {
            const target = event.target;
            if (!(target instanceof Element)) {
                return;
            }
            const off = target.closest('.ir-off');
            const active = target.closest('.ir-can, .ir-picked');
            if (off === null || (active !== null && off.contains(active))) {
                return;
            }
            const message = whyOf(off, _('You cannot choose this now'));
            const result = shouldShow(history, message, Date.now());
            history = result.history;
            if (result.show) {
                this.bga.dialogs.showMessage(message, 'info');
            }
        });
    }

    /**
     * ログ文の引数の整形（BGA が `format_string_recursive` の頭で呼ぶ）。texts が無い（setup の前）、
     * または整形に失敗したときは、何もせず元のまま返す。
     *
     * @param {string} log
     * @param {any} args
     * @returns {{ log: string, args: any }}
     */
    bgaFormatText(log, args) {
        if (this.texts === null) {
            return { log, args };
        }
        try {
            return formatLogArgs(log, args, {
                texts: this.texts,
                translate: (text) => _(text),
                iconHtml: (name) => createIcon(name, (file) => this.bga.images.getImgUrl(file)).outerHTML,
            });
        } catch {
            return { log, args };
        }
    }

    /**
     * 新しい Game クラスでも `bgaFormatText` が呼ばれるように、土台の GameGui の同名メソッドに橋渡しする
     * （二重に呼ばれても結果は同じ。Studio で確認: U-8）。
     */
    hookLogFormat() {
        const gui = /** @type {any} */ (this.bga.gameui);
        if (gui !== null && gui !== undefined && typeof gui.bgaFormatText === 'function') {
            gui.bgaFormatText = (/** @type {string} */ log, /** @type {any} */ args) => this.bgaFormatText(log, args);
        }
    }

    setupNotifications() {
        // notif_xxx という名前のメソッドを通知名に対応させて自動で購読する（共通の領域の通知は CommonNotifications）
        const players = this.playerAreas === null ? null : new PlayerNotifications(this.playerAreas, this.panels);
        const handlers = this.common === null ? [] : [new CommonNotifications(this.common, players), ...(players === null ? [] : [players])];
        // 通知の処理が終わったら、開いているツールチップを閉じる（盤面が変わるため。011 §6.8）
        for (const handler of handlers) {
            const proto = Object.getPrototypeOf(handler);
            for (const name of Object.getOwnPropertyNames(proto)) {
                if (name.startsWith('notif_') && typeof proto[name] === 'function') {
                    const original = proto[name];
                    /** @type {any} */ (handler)[name] = async (/** @type {any[]} */ ...args) => {
                        try {
                            return await original.apply(handler, args);
                        } finally {
                            Tips.dismiss();
                        }
                    };
                }
            }
        }
        this.bga.notifications.setupPromiseNotifications({ handlers });
    }
}
