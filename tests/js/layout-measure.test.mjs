// Layout が測る見える高さ Hv（018 §C-4）。BGA の読み込み中の帯や、ステータスバーの折り返しで手札の大きさが残ったり変わったりしないこと。
// 実行: npm run test:js
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Layout } from '../../src/modules/js/ui/Layout.js';

/**
 * window・document・getComputedStyle・ResizeObserver の最小の偽物を置いて、Layout を作る。
 * 幅 1134・高さ 670 は、上端 126 と 171・240 で手札の幅が変わる大きさ。
 * @param {import('node:test').TestContext} t
 * @param {number} top `#ir-root` の上端
 */
function setup(t, top) {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    /** @type {Record<string, string>} */
    const vars = {};
    /** @type {Array<() => void>} */
    const resizeListeners = [];
    /** @type {Map<unknown, () => void>} */
    const observed = new Map();
    const body = {};
    const view = { top, width: 1134 };
    const root = {
        dataset: {},
        clientWidth: 0,
        getBoundingClientRect: () => ({ top: view.top, width: view.width }),
        querySelector: () => null,
    };
    const window = {
        innerWidth: 1440,
        innerHeight: 670,
        scrollY: 0,
        setTimeout: (/** @type {() => void} */ f, /** @type {number} */ ms) => setTimeout(f, ms),
        addEventListener: (/** @type {string} */ type, /** @type {() => void} */ f) => {
            if (type === 'resize') {
                resizeListeners.push(f);
            }
        },
    };
    class ResizeObserver {
        /** @param {() => void} callback */
        constructor(callback) {
            this.callback = callback;
        }

        /** @param {unknown} target */
        observe(target) {
            observed.set(target, this.callback);
        }
    }
    const globals = {
        window,
        ResizeObserver,
        document: { body, documentElement: { style: { setProperty: (/** @type {string} */ k, /** @type {string} */ v) => { vars[k] = v; } } } },
        getComputedStyle: () => ({ paddingLeft: '0px', paddingRight: '0px', rowGap: '8px' }),
    };
    for (const [name, value] of Object.entries(globals)) {
        const before = Object.getOwnPropertyDescriptor(globalThis, name);
        Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
        t.after(() => {
            if (before === undefined) {
                delete (/** @type {any} */ (globalThis))[name];
            } else {
                Object.defineProperty(globalThis, name, before);
            }
        });
    }
    new Layout(/** @type {any} */ (root), undefined, { handCount: 6 });
    return {
        view,
        window,
        hand: () => vars['--ir-wh'],
        /** `#ir-root` の上端を動かし、body の大きさが変わったことを知らせる */
        moveTop(/** @type {number} */ next) {
            view.top = next;
            const callback = observed.get(body);
            assert.ok(callback, 'body を ResizeObserver で見ている');
            callback();
            t.mock.timers.tick(100);
        },
        resize() {
            resizeListeners.forEach((f) => f());
            t.mock.timers.tick(100);
        },
    };
}

/** 上端 top で最初から作ったときの手札の幅 */
async function freshHand(/** @type {import('node:test').TestContext} */ t, /** @type {number} */ top) {
    let value = '';
    await t.test(`上端 ${top} で作る`, (sub) => {
        value = setup(sub, top).hand();
    });
    return value;
}

test('読み込み中の帯が消えて上端が上がると、手札の大きさを測り直す', async (t) => {
    const expected = await freshHand(t, 126);
    const s = setup(t, 240);
    assert.notEqual(s.hand(), expected);
    s.moveTop(126);
    assert.equal(s.hand(), expected);
});

test('上端が下がっても（帯・ステータスバーの折り返し）、手札の大きさは変えない', async (t) => {
    const at171 = await freshHand(t, 171);
    const s = setup(t, 126);
    const before = s.hand();
    assert.notEqual(before, at171);
    s.moveTop(171);
    assert.equal(s.hand(), before);
});

test('非表示（幅 0）の間の上端は、いちばん小さい上端に数えない', async (t) => {
    const expected = await freshHand(t, 126);
    const s = setup(t, 126);
    s.view.width = 0;
    s.moveTop(0);
    assert.equal(s.hand(), expected);
    s.view.width = 1134;
    s.moveTop(126);
    assert.equal(s.hand(), expected);
});

test('窓の大きさが変わった後は、新しい上端で測り直す。大きさが同じ resize では変えない', async (t) => {
    const at171 = await freshHand(t, 171);
    const s = setup(t, 126);
    const before = s.hand();
    s.view.top = 171;
    s.resize();
    assert.equal(s.hand(), before);
    s.window.innerWidth = 1441;
    s.resize();
    assert.equal(s.hand(), at171);
});
