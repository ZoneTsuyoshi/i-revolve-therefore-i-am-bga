"""原稿（.ai）とカードの対応を、描画と印刷版 PNG の照合で決める（仕様書 012 §3.3）。

推測しない: 曖昧（2 番目の差が最小の 1.15 倍未満）・重複・不足はエラー。
"""
import json
import os

import numpy as np
from PIL import Image

from pdfio import Source, data_dir, trim_clip

HERE = os.path.dirname(os.path.abspath(__file__))
MAP_PATH = os.path.join(HERE, 'data', 'card-sources.json')
CENTER = (297.6, 421.0)  # 原稿ページの中でカードの仕上がりの中心（照合で確かめた値）
AMBIGUOUS_RATIO = 1.15


def _pad(n, w):
    return str(n).zfill(w)


def kinds():
    """種類ごとの {key: 印刷版のパス} と、原稿の候補 [(相対パス, 版の名前)]。"""
    mem_png = {f'M{_pad(n, 3)}': f'cards/memory/{n}.png' for n in range(1, 100)}
    mem_ai = [f'main/lv1/main1_card{_pad(n, 3)}000.ai' for n in range(1, 85)] + \
             [f'main/lv2/main2_card{_pad(n, 3)}000.ai' for n in range(1, 16)]
    spirit = ['R1A', 'R1B', 'R1C', 'R2', 'R3A', 'R3B', 'R3C', 'R4', 'R5']
    spirit_png = {k: f'cards/analysis/R{k[1]}{k[2:].lower()}.png' for k in spirit}
    spirit_ai = ['research/research1a.ai', 'research/research1b.ai', 'research/research1c.ai', 'research/research2.ai',
                 'research/research3a.ai', 'research/research3b.ai', 'research/research3c.ai',
                 'research/research4.ai', 'research/research5.ai']
    floor_png = {f'F{_pad(n, 2)}': f'cards/floor/F{n}.png' for n in range(1, 13)}
    floor_ai = [f'floor/lv1/floor_lv1_base{_pad(n, 3)}000.ai' for n in range(1, 9)] + \
               [f'floor/lv1_v2/floor_lv1_base{_pad(n, 3)}000.ai' for n in range(1, 9)] + \
               [f'floor/lv2_v3/floor_lv2_base{_pad(n, 3)}000.ai' for n in range(1, 5)]
    return {
        'memory': dict(png=mem_png, ai=mem_ai, landscape=False),
        'floor': dict(png=floor_png, ai=floor_ai, landscape=True),
        'ego': dict(png={f'I{_pad(n, 2)}': f'cards/ability/I{n}.png' for n in range(1, 9)},
                    ai=[f'ability/ability0_base{_pad(n, 3)}000.ai' for n in range(1, 9)], landscape=True),
        'enhanced': dict(png={f'E{_pad(n, 2)}': f'cards/enhancement/E{n}.png' for n in range(1, 6)},
                         ai=[f'ability/ability3_base{_pad(n, 3)}000.ai' for n in range(1, 6)], landscape=True),
        'objective': dict(png={f'O{_pad(n, 3)}': f'cards/objective/O{n}.png' for n in range(1, 8)},
                          ai=[f'objective/objective_base{_pad(n, 3)}000.ai' for n in range(1, 8)], landscape=True),
        'spirit': dict(png=spirit_png, ai=spirit_ai, landscape=True),
        'erev': dict(png={'Erev': 'cards/enhancement/Erev.png'}, ai=['ability/ability3_rev.ai'], landscape=True),
    }


def printed_thumb(path, size):
    im = Image.open(path).convert('RGBA')
    bg = Image.new('RGBA', im.size, (255, 255, 255, 255))
    bg.alpha_composite(im)
    return np.asarray(bg.convert('RGB').resize(size, Image.BILINEAR), float)


def fit_resid(a, b):
    """チャンネルごとのゲイン・下駄を最小二乗で合わせたあとの残差。
    平均絶対残差に、残差の大きい上位 2 % の平均を足す（小さな差の違いも拾うため）。"""
    res = []
    # 細かい縞の折り返しの差を除くため、4 画素ずつの平均に落とす
    h4, w4 = a.shape[0] // 4 * 4, a.shape[1] // 4 * 4
    a = a[:h4, :w4].reshape(h4 // 4, 4, w4 // 4, 4, 3).mean((1, 3))
    b = b[:h4, :w4].reshape(h4 // 4, 4, w4 // 4, 4, 3).mean((1, 3))
    h, w = a.shape[:2]
    my, mx = int(h * 0.08), int(w * 0.08)  # 角（丸みと塗り足し）は除く
    a = a[my:h - my, mx:w - mx]
    b = b[my:h - my, mx:w - mx]
    for c in range(3):
        x = a[:, :, c].ravel()
        y = b[:, :, c].ravel()
        A = np.vstack([x, np.ones_like(x)]).T
        g, o = np.linalg.lstsq(A, y, rcond=None)[0]
        res.append(np.abs(g * x + o - y))
    r = np.mean(res, axis=0)
    k = max(1, int(len(r) * 0.02))
    tail = float(np.partition(r, -k)[-k:].mean())
    return float(r.mean()) + tail, None


def render_card(src, landscape, rot, ppp, center=CENTER, alpha=False):
    clip = trim_clip(center[0], center[1], landscape)
    return src.render(clip, ppp, keep=None, rot=rot, alpha=alpha)


def _blur4(a):
    h4, w4 = a.shape[0] // 4 * 4, a.shape[1] // 4 * 4
    return a[:h4, :w4].reshape(h4 // 4, 4, w4 // 4, 4, 3).mean((1, 3))


def refine_close(fine, ims, printed):
    """上位が拮抗している（1.15 倍未満）ときは、拮抗する印刷版どうしで「差の大きい画素」だけを選び、
    その画素で描画との差を比べ直す（小さな違い。錠前の色など）。"""
    if len(fine) < 2:
        return fine
    best = fine[0][0]
    close = [f for f in fine if f[0] < best * 1.15]
    if len({k for _, k, _ in close}) < 2:
        return fine
    rot = close[0][2]
    r = _blur4(np.asarray(ims[rot].convert('RGB'), float))
    pr = {k: _blur4(printed(k, ims[rot].size)) for _, k, ro in close if ro == rot}
    keys = list(pr)
    if len(keys) < 2:
        return fine
    stack = np.stack([pr[k] for k in keys])
    spread = stack.max(0).mean(-1) - stack.min(0).mean(-1)
    mask = spread >= np.partition(spread.ravel(), -max(1, int(spread.size * 0.01)))[-max(1, int(spread.size * 0.01))]
    out = []
    for k in keys:
        # 全体で合わせたゲイン・下駄を使う（そのキーの印刷版に最も合うように）
        cost = 0.0
        for c in range(3):
            x = r[:, :, c].ravel()
            y = pr[k][:, :, c].ravel()
            g, o = np.linalg.lstsq(np.vstack([x, np.ones_like(x)]).T, y, rcond=None)[0]
            cost += np.abs(g * r[:, :, c][mask] + o - pr[k][:, :, c][mask]).mean() / 3
        out.append((float(cost), k, rot))
    out.sort()
    rest = [f for f in fine if f[1] not in keys]
    return out + rest


def match_kind(name, spec, data, verbose=True):
    """2 段階: 低い解像度で候補を 4 つまで絞り、高い解像度で順位を決める。"""
    pngs = spec['png']
    keys = list(pngs)
    rots = [90, -90] if spec['landscape'] else [0]
    results = {}
    cache = {}

    def printed(key, size):
        k = (key, size)
        if k not in cache:
            cache[k] = printed_thumb(os.path.join(data, pngs[key]), size)
        return cache[k]

    for ai in spec['ai']:
        src = Source(os.path.join(data, 'illustrator', ai))
        coarse = []
        for rot in rots:
            im = render_card(src, spec['landscape'], rot, 0.6)
            a = np.asarray(im.convert('RGB'), float)
            for key in keys:
                coarse.append((fit_resid(a, printed(key, im.size))[0], key, rot))
        coarse.sort()
        cands = []
        for _, key, rot in coarse:
            if (key, rot) not in cands:
                cands.append((key, rot))
            if len(cands) >= 5:
                break
        fine = []
        ims = {}
        for key, rot in cands:
            if rot not in ims:
                ims[rot] = render_card(src, spec['landscape'], rot, 2.0)
            a = np.asarray(ims[rot].convert('RGB'), float)
            fine.append((fit_resid(a, printed(key, ims[rot].size))[0], key, rot))
        fine.sort()
        fine = refine_close(fine, ims, printed)
        results[ai] = fine
        if verbose:
            print(f'  {ai}: {fine[0][1]} {fine[0][0]:.2f} / 次 {fine[1][1] if len(fine) > 1 else "-"} {fine[1][0]:.2f}' if len(fine) > 1 else f'  {ai}: {fine[0][1]} {fine[0][0]:.2f}')
    return results


def decide(name, results, spec):
    """各原稿の最小差のキーを選び、曖昧・重複・不足を検査する。返り値: {key: {ai, rot, err}}、問題のリスト。"""
    problems = []
    chosen = {}
    for ai, best in results.items():
        e0, k0, r0 = best[0]
        # 2 番目は別のキーのうち最小
        e1 = next((e for e, k, r in best[1:] if k != k0), None)
        ratio = (e1 / e0) if e1 and e0 > 0 else 99
        chosen[ai] = (k0, r0, e0, ratio)
    by_key = {}
    for ai, (k, r, e, ratio) in chosen.items():
        by_key.setdefault(k, []).append((e, ai, r, ratio))
    versions = {}
    if name == 'floor':
        # レベル 1 は lv1 / lv1_v2 の 2 つの版が同じキーに当たる。版は 8 枚まとめて、誤差の合計が小さいほうに決める
        for k, lst in by_key.items():
            for e, ai, r, ratio in lst:
                v = ai.split('/')[1]
                versions.setdefault(v, []).append(e)
        lv1 = {v: sum(es) for v, es in versions.items() if v.startswith('lv1')}
        win = min(lv1, key=lv1.get) if lv1 else None
        if win:
            print(f'  床レベル 1 の版: {win}（誤差の合計 {lv1}）')
            for k in list(by_key):
                by_key[k] = [t for t in by_key[k] if not (t[1].split('/')[1].startswith('lv1') and t[1].split('/')[1] != win)]
    out = {}
    for k, lst in by_key.items():
        lst.sort()
        if len(lst) > 1:
            problems.append(f'{name}: 重複 {k} に {[a for _, a, _, _ in lst]}')
        if not lst:
            continue
        e, ai, r, ratio = lst[0]
        if ratio < AMBIGUOUS_RATIO:
            problems.append(f'{name}: 曖昧 {ai} -> {k}（比 {ratio:.2f}）')
        out[k] = dict(ai=ai, rot=r, err=round(e, 2), ratio=round(min(ratio, 99), 2))
    for k in spec['png']:
        if k not in out:
            problems.append(f'{name}: 不足 {k}')
    return out, problems


def pick_floor_version(out, problems):
    """床カードのレベル 1 は lv1 と lv1_v2 の 2 つの版がある。キーごとに誤差の小さい版を選ぶ（扉に I がある版が印刷版）。"""
    return out, problems


def build_map(data, only=None):
    table = {}
    allproblems = []
    for name, spec in kinds().items():
        if only and name not in only:
            continue
        print(f'照合: {name}（原稿 {len(spec["ai"])}）')
        res = match_kind(name, spec, data)
        out, problems = decide(name, res, spec)
        table[name] = out
        allproblems += problems
    return table, allproblems


def load_map():
    with open(MAP_PATH, encoding='utf-8') as f:
        return json.load(f)


def save_map(table):
    os.makedirs(os.path.dirname(MAP_PATH), exist_ok=True)
    with open(MAP_PATH, 'w', encoding='utf-8') as f:
        json.dump(table, f, ensure_ascii=False, indent=1, sort_keys=True)
        f.write('\n')


if __name__ == '__main__':
    import sys
    t, p = build_map(data_dir(), only=sys.argv[1:] or None)
    for x in p:
        print('問題:', x)
    save_map(t)
