"""描画（RGB）と印刷版 PNG の色の出方の違いを、チャンネルごとのゲイン・下駄の最小二乗で合わせる（仕様書 012 §3.5）。

文字・絵のように両者で違うところを避けるため、印刷版も描画も「変化の小さい（平らな）画素」だけで合わせ、
消した範囲は除く。外れ値は 1 回取り除いて合わせ直す。生成した面の全体に同じ変換を掛ける。
"""
import numpy as np
from PIL import Image

from pdfio import CENTER, trim_clip


MIN_PIXELS = 2000


def printed_rgb(path, size):
    im = Image.open(path).convert('RGBA')
    bg = Image.new('RGBA', im.size, (255, 255, 255, 255))
    bg.alpha_composite(im)
    return np.asarray(bg.convert('RGB').resize(size, Image.BILINEAR), float)


def _flat(a, thr=5.0):
    lum = a.mean(-1)
    gx = np.abs(np.diff(lum, axis=1, prepend=lum[:, :1]))
    gy = np.abs(np.diff(lum, axis=0, prepend=lum[:1, :]))
    # 周囲 1 画素まで平らなこと
    g = gx + gy
    m = g < thr
    m[1:, :] &= m[:-1, :]
    m[:, 1:] &= m[:, :-1]
    return m


def fit(render_rgb, printed, exclude_rects=(), size=None, margin=0.08):
    """returns gain[3], offset[3], 平均絶対残差（0〜255）、使った画素数。"""
    a = np.asarray(render_rgb, float)
    p = np.asarray(printed, float)
    h, w = a.shape[:2]
    mask = _flat(a) & _flat(p)
    my, mx = int(h * margin), int(w * margin)
    mask[:my] = False
    mask[h - my:] = False
    mask[:, :mx] = False
    mask[:, w - mx:] = False
    if size:
        k = w / size[0]
        for x0, y0, x1, y1 in exclude_rects:
            mask[int(y0 * k):int(y1 * k) + 1, int(x0 * k):int(x1 * k) + 1] = False
    g = np.ones(3)
    o = np.zeros(3)
    if mask.sum() < MIN_PIXELS:
        return g, o, float('nan'), int(mask.sum())  # 平らな画素が少ない（色合わせしない）
    for _ in range(2):
        for c in range(3):
            x = a[..., c][mask]
            y = p[..., c][mask]
            # 平らな画素は白に偏るので、(0, 0) と (255, 255) を重み付きで足して、恒等から大きく外れないようにする
            wt = max(1, len(x) // 100)
            x = np.concatenate([x, np.zeros(wt), np.full(wt, 255.0)])
            y = np.concatenate([y, np.zeros(wt), np.full(wt, 255.0)])
            A = np.vstack([x, np.ones_like(x)]).T
            g[c], o[c] = np.linalg.lstsq(A, y, rcond=None)[0]
        res = np.mean([np.abs(g[c] * a[..., c] + o[c] - p[..., c]) for c in range(3)], axis=0)
        r = res[mask]
        mask &= res < max(r.mean() + 2 * r.std(), 6)  # 外れ値を 1 回除く
    resid = float(res[mask].mean())
    return g, o, resid, int(mask.sum())


def apply(im, g, o):
    """RGBA の画像の RGB に、チャンネルごとの y = g x + o を掛ける（alpha はそのまま）。"""
    a = np.array(im.convert('RGBA'), float)
    for c in range(3):
        a[..., c] = np.clip(g[c] * a[..., c] + o[c], 0, 255)
    return Image.fromarray(a.astype('uint8'), 'RGBA')


def fit_for(src, rot, printed_path, size, exclude_rects=(), ppp=2.0):
    clip = trim_clip(*CENTER)
    im = src.render(clip, ppp, rot=rot, alpha=False)
    p = printed_rgb(printed_path, im.size)
    return fit(np.asarray(im.convert('RGB'), float), p, exclude_rects, size)
