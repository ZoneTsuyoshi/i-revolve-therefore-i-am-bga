// 013 §3.10: ボタンの params の入口（N-14）と描画の例外の保護（N-15）。実行: npm run test:js
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { installFakeDom } from './fake-dom.mjs';

installFakeDom();
globalThis._ = (/** @type {string} */ s) => s;
/** @type {any} */ (globalThis.document).documentElement = { dataset: {} };

const states = new URL('../../src/modules/js/states/', import.meta.url);
const { addButton, definedParams } = await import('../../src/modules/js/ui/buttons.js');
const { runGuarded, showRenderError } = await import(new URL('render-guard.js', states));
const { ActionState } = await import(new URL('ActionState.js', states));

test('definedParams: 値が undefined のキーを落とす（false・0・空文字は残す）', () => {
  assert.deepEqual(definedParams({ color: 'alert', tooltip: undefined, classes: undefined, disabled: false, n: 0 }), { color: 'alert', disabled: false, n: 0 });
});

test('addButton: BGA へ渡す params に undefined を含めない', () => {
  const calls = /** @type {any[]} */ ([]);
  const bga = /** @type {any} */ ({ statusBar: { addActionButton: (/** @type {any[]} */ ...a) => calls.push(a) } });
  addButton(bga, 'OK', () => {}, { color: 'secondary', tooltip: undefined });
  assert.deepEqual(calls[0][2], { color: 'secondary' });
});

test('構造: src/modules/js で addActionButton( を直接呼ぶのは ui/buttons.js だけ', () => {
  const root = new URL('../../src/modules/js/', import.meta.url);
  /** @type {string[]} */
  const hits = [];
  const walk = (/** @type {URL} */ dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const url = new URL(entry.name + (entry.isDirectory() ? '/' : ''), dir);
      if (entry.isDirectory()) {
        walk(url);
      } else if (entry.name.endsWith('.js')) {
        const code = fs.readFileSync(url, 'utf8').split('\n').filter((l) => !/^\s*(\*|\/\/)/.test(l)).join('\n');
        if (/\.addActionButton\(/.test(code)) {
          hits.push(url.pathname.split('/modules/js/')[1]);
        }
      }
    }
  };
  walk(root);
  assert.deepEqual(hits, ['ui/buttons.js']);
});

test('構造: ActionState の派生クラスは render() を上書きしない（上書きすると保護が効かない）', async () => {
  const found = /** @type {string[]} */ ([]);
  for (const file of fs.readdirSync(states).filter((f) => f.endsWith('.js'))) {
    const mod = await import(new URL(file, states));
    for (const Cls of Object.values(mod)) {
      if (typeof Cls === 'function' && Cls.prototype instanceof ActionState) {
        found.push(Cls.name);
        for (const name of ['render', 'renderAll', 'recoverFromRenderError']) {
          assert.equal(Object.hasOwn(Cls.prototype, name), false, `${Cls.name} が ${name}() を上書きしている`);
        }
      }
    }
  }
  assert.ok(found.includes('ComposeState') && found.includes('ChoiceState'));
});

test('runGuarded: 例外は console.error に残し、回復を呼ぶ。回復の例外も外へ出さない', (t) => {
  const errors = t.mock.method(console, 'error', () => {});
  let recovered = 0;
  assert.doesNotThrow(() => runGuarded(() => { throw new Error('boom'); }, () => { recovered += 1; }));
  assert.equal(recovered, 1);
  assert.doesNotThrow(() => runGuarded(() => { throw new Error('a'); }, () => { throw new Error('b'); }));
  assert.equal(errors.mock.callCount(), 3);
});

test('ActionState.render: draw が例外でも画面は止まらず、理由と [Reload the screen] が出る', (t) => {
  t.mock.method(console, 'error', () => {});
  const titles = /** @type {string[]} */ ([]);
  const buttons = /** @type {Array<{ label: string, params: any }>} */ ([]);
  const bga = /** @type {any} */ ({
    statusBar: {
      setTitle: (/** @type {string} */ title) => titles.push(title),
      removeActionButtons: () => {},
      addActionButton: (/** @type {string} */ label, /** @type {() => void} */ _fn, /** @type {any} */ params) => buttons.push({ label, params }),
    },
  });
  const state = new ActionState(bga, () => ({ playerAreas: null, common: null, refs: null, me: null, texts: null, cards: null }));
  state.active = true;
  state.draw = () => { throw new Error('draw boom'); };
  assert.doesNotThrow(() => state.render());
  assert.equal(titles.at(-1), 'This step could not be displayed');
  assert.deepEqual(buttons.map((b) => b.label), ['Reload the screen']);
  assert.equal(buttons[0].params.color, 'alert');
});

test('showRenderError: 回復の画面を作る', () => {
  const calls = /** @type {string[]} */ ([]);
  const bga = /** @type {any} */ ({ statusBar: { setTitle: (/** @type {string} */ t) => calls.push(t) } });
  showRenderError(bga, () => calls.push('clear'), () => calls.push('reload'), (/** @type {any} */ _b, /** @type {string} */ label, /** @type {() => void} */ fn) => { calls.push(label); fn(); });
  assert.deepEqual(calls, ['clear', 'This step could not be displayed', 'Reload the screen', 'reload']);
});
