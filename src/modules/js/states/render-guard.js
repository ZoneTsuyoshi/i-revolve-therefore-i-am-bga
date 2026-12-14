/**
 * 描画の途中の例外から画面を守る（仕様書 013 §3.10 N-15）。例外は握りつぶさず `console.error` に残し、回復の処理を 1 度だけ呼ぶ。
 * 回復の中の例外も外へ出さない（画面が止まらないことが目的）。
 * © だんじり協奏曲 (Danjiri Concerto) https://x.com/danjiriconcerto
 */

/**
 * @param {() => void} render 描画の本体
 * @param {(error: unknown) => void} recover 例外のときの回復（理由の表示・ボタン）
 */
export function runGuarded(render, recover) {
  try {
    render();
  } catch (error) {
    console.error('[IR] render failed', error);
    try {
      recover(error);
    } catch (second) {
      console.error('[IR] recovery failed', second);
    }
  }
}

/**
 * 回復の画面を作る。状態を保ったまま、ステータスバーに理由を出し、状態へ入り直す [Reload the screen] を 1 つ出す。
 * @param {Bga} bga
 * @param {() => void} clear 描きかけの部品（ボタン・選択・印）を外す
 * @param {() => void} reload 状態へ入り直す（`onEnteringState` の再実行）
 * @param {(bga: Bga, label: string, onClick: () => void, params?: Record<string, any>) => unknown} addButton
 */
export function showRenderError(bga, clear, reload, addButton) {
  clear();
  document.documentElement.dataset.irRenderError = '1';
  bga.statusBar.setTitle(_('This step could not be displayed'));
  addButton(bga, _('Reload the screen'), () => {
    delete document.documentElement.dataset.irRenderError;
    reload();
  }, { color: 'alert' });
}
