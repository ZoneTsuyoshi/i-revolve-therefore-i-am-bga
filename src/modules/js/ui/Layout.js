/**
 * レイアウトの切り替え（仕様書 009 §2.1・§2.4）。`@media` ではなく、`#ir-root` の実際の幅を ResizeObserver で測り、
 * `data-layout`（xl / wide / medium / narrow。010 §3）を `#ir-root` に、サイズの CSS 変数を `:root` に入れる。
 * 幅 Wc は `#ir-root` の内容の幅（左右の余白 8px を除く）、見える高さ Hv は `window.innerHeight` から `#ir-root` の上端（ページの先頭からの位置）を引いた値。
 * 上端は、その窓の大きさで見たいちばん小さい値を使う（018 §C-4）。読み込み中だけ出る帯が消えたら大きくし、帯やステータスバーの折り返しで下がっても小さくしない。
 * `:root` に入れるのは、アニメーション中のカードが `body` 直下の animation-surface へ移されても大きさが変わらないようにするため（003 §6.2）。
 * © だんじり協奏曲 (Danjiri Concerto) https://x.com/danjiriconcerto
 */
import { resolveSizes } from './layout-math.js';

const DEBOUNCE_MS = 80;

export class Layout {
    /**
     * @param {HTMLElement} root `#ir-root`
     * @param {(layout: import('./layout-math.js').LayoutName) => void} [onLayoutChange] data-layout が変わったときに呼ぶ（DOM の置き場所の切り替え）
     * @param {import('./layout-math.js').SizeOptions} [options] 手札の枚数と観戦者かどうか
     */
    constructor(root, onLayoutChange, { handCount = 0, spectator = false } = {}) {
        this.handCount = handCount;
        this.spectator = spectator;
        this.root = root;
        this.onLayoutChange = onLayoutChange;
        /** @type {import('./layout-math.js').LayoutName | null} */
        this.layout = null;
        /** @type {number | null} */
        this.timer = null;
        this.lastWidth = 0;
        /** この窓の大きさになってから見た、`#ir-root` のいちばん小さい上端 */
        this.minTop = Infinity;
        this.viewport = '';
        if (typeof ResizeObserver !== 'undefined') {
            // body も見る: 盤面の上の帯が出入りしても `#ir-root` の大きさは変わらないが、body の高さは変わる
            const observer = new ResizeObserver(() => this.schedule());
            observer.observe(root);
            observer.observe(document.body);
        }
        window.addEventListener('resize', () => this.schedule());
        this.update();
    }

    /**
     * 手札の枚数を伝える（018 §C-4。xl・wide の手札の大きさは枚数で変わる）。大きさはすぐに変える（増えるカードを動かす前に呼ぶ）。
     * @param {number} count
     */
    setHandCount(count) {
        if (count === this.handCount) {
            return;
        }
        this.handCount = count;
        this.update();
    }

    schedule() {
        if (this.timer !== null) {
            clearTimeout(this.timer);
        }
        this.timer = window.setTimeout(() => {
            this.timer = null;
            this.update();
        }, DEBOUNCE_MS);
    }

    /** 幅を測り直して data-layout と CSS 変数を更新する。幅が 0（非表示中）のときは前回の値を保つ */
    update() {
        const rect = this.root.getBoundingClientRect();
        const cs = getComputedStyle(this.root);
        const padding = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
        const measured = Math.round((rect.width || this.root.clientWidth) - padding);
        const width = measured > 0 ? measured : this.lastWidth || window.innerWidth;
        this.lastWidth = width;
        // Hv: ページの先頭から #ir-root の上端まで（トップバー・ステータスバー）を、見える高さから引く
        const viewport = `${window.innerWidth}x${window.innerHeight}`;
        if (viewport !== this.viewport) {
            this.viewport = viewport;
            this.minTop = Infinity;
        }
        const currentTop = rect.top + window.scrollY;
        if (measured > 0) {
            this.minTop = Math.min(this.minTop, currentTop);
        }
        const top = Number.isFinite(this.minTop) ? this.minTop : currentTop;
        // 終局の理由の帯（016 B-13）が出ている間は、回廊がその下にずれるので、帯と間隔の分も引く。帯が出ると root の高さが変わり、もう一度ここに来る
        const banner = /** @type {HTMLElement | null} */ (this.root.querySelector('.ir-game-end'));
        const bannerHeight = banner !== null && banner.textContent !== '' ? banner.offsetHeight + (parseFloat(cs.rowGap) || 0) : 0;
        const height = Math.max(0, window.innerHeight - top - bannerHeight);
        const sizes = resolveSizes(width, height > 0 ? height : Infinity, this.layout, { handCount: this.handCount, spectator: this.spectator });
        const style = document.documentElement.style;
        style.setProperty('--ir-root-w', `${sizes.rootW}px`);
        style.setProperty('--ir-gap', `${sizes.gap}px`);
        style.setProperty('--ir-room-w', `${sizes.roomW}px`);
        style.setProperty('--ir-w', `${sizes.cardW}px`);
        // narrow の山札・捨札は環の中央に 2 × 2 で収まる 0.7 W。それ以外は標準カード幅
        style.setProperty('--ir-wd', `${sizes.layout === 'narrow' ? Math.floor(0.7 * sizes.roomW) : sizes.cardW}px`);
        style.setProperty('--ir-wp', `${sizes.playerCardW}px`);
        style.setProperty('--ir-c', `${sizes.landW}px`);
        style.setProperty('--ir-cs', `${sizes.spiritW}px`);
        style.setProperty('--ir-cm', `${sizes.myLandW}px`);
        style.setProperty('--ir-cp', `${sizes.otherLandW}px`);
        style.setProperty('--ir-wh', `${sizes.handCardW}px`);
        style.setProperty('--ir-pm', `${sizes.mineW}px`);
        style.setProperty('--ir-room-card-w', `${sizes.roomCardW}px`);
        style.setProperty('--ir-room-card-vis', `${sizes.roomCardVis}px`);
        style.setProperty('--ir-room-card-left', `${sizes.roomCardLeft}px`);
        this.root.dataset.layout = sizes.layout;
        // 山札・捨札の札 `Lv1 Discard 15` が 1 行に収まらない幅（カード幅 104 未満）では、短い形 `Lv1 15` にする（V-2）
        if (sizes.cardW < 104) {
            this.root.dataset.pileShort = '1';
        } else {
            delete this.root.dataset.pileShort;
        }
        if (this.layout !== sizes.layout) {
            this.layout = sizes.layout;
            this.onLayoutChange?.(sizes.layout);
        }
    }
}
