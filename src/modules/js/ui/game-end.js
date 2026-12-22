/**
 * 終局の理由の文（盤面の一番上の帯。016 B-13）。サーバーの通知 `gameEnded`（Flow/Notification::gameEnded）と同じ英語にする。
 * `_()` は setup 以降に呼ぶこと（翻訳の抽出のため、リテラルで書く）。
 * © だんじり協奏曲 (Danjiri Concerto) https://x.com/danjiriconcerto
 */

/**
 * @param {unknown} reason 終局の理由（`DECK_OUT` / `FRAGMENTS` / `INSTANT_MEMORY` / `APEX_OF_PSYCHE`）。無ければ空
 * @param {number | null} winnerId 勝者（全員敗北なら null）
 * @param {string | null} winnerName
 * @returns {string}
 */
export function gameEndText(reason, winnerId, winnerName) {
    if (typeof reason !== 'string' || reason === '') {
        return '';
    }
    if (winnerId === null || winnerName === null) {
        return reason === 'DECK_OUT' ? _('The Memory deck ran out. Everyone loses') : _('The game ends. Everyone loses');
    }
    let template;
    switch (reason) {
        case 'FRAGMENTS': template = _('${player_name} wins by gathering fragments'); break;
        case 'INSTANT_MEMORY': template = _('${player_name} wins by a fleeting recollection'); break;
        case 'APEX_OF_PSYCHE': template = _('${player_name} wins by reaching the apex of the psyche'); break;
        default: template = _('${player_name} wins');
    }
    // 置き換えは関数で（名前の中の `$&` などを展開しない）
    return template.replace('${player_name}', () => winnerName);
}
