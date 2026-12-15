"""結晶（スコア）・塊（エネルギー）の「本体」の中心を測る（仕様書 015 §3）。

アイコンの画像には右下の影・台座・薄い縁が含まれ、箱の中心は絵の見かけの中心とずれる。数字は本体の中心に置きたいので、
本体の画素の重心を測り、画像の箱に対する比（0〜1）で返す。
- 結晶: 彩度のある画素（桃・黄・青緑のガラス）が本体。影（暗い灰色）と台座（銀色）は彩度が低く含まれない。
- 塊（エネルギー）: 不透明な紫の画素が本体（アルファ 128 超）。
重心を使うのは、外接矩形の中心だと、細い頂点（結晶の上の錐）の分だけ中心が上に寄らず、数字が下に見えるため。
"""
import numpy as np
from PIL import Image

SAT_MIN = 0.18
ALPHA_SOLID = 200
ALPHA_HALF = 128
TRIM_ALPHA = 16  # sprite-layout.mjs の TRIM_ALPHA と同じ
TRIM_MARGIN = 1  # 同 TRIM_MARGIN


def body_mask(im, kind):
    a = np.asarray(im.convert('RGBA')).astype(float)
    rgb, al = a[..., :3], a[..., 3]
    if kind == 'crystal':
        mx, mn = rgb.max(axis=2), rgb.min(axis=2)
        sat = (mx - mn) / np.maximum(mx, 1)
        return (al > ALPHA_SOLID) & (sat > SAT_MIN)
    return al > ALPHA_HALF


def body_center(im, kind):
    """本体の重心を、画像の箱の幅・高さに対する比 [fx, fy] で返す（小数 3 桁）。"""
    m = body_mask(im, kind)
    ys, xs = np.nonzero(m)
    if len(xs) == 0:
        raise ValueError('本体が見つからない')
    w, h = im.size
    return [round(float((xs.mean() + 0.5) / w), 3), round(float((ys.mean() + 0.5) / h), 3)]


def trimmed(im):
    """スプライトと同じ切り詰め（アルファ TRIM_ALPHA 超の外接 + 余白 TRIM_MARGIN px）。"""
    al = np.asarray(im.convert('RGBA'))[..., 3]
    ys, xs = np.nonzero(al > TRIM_ALPHA)
    x0, x1 = max(0, xs.min() - TRIM_MARGIN), min(im.width, xs.max() + 1 + TRIM_MARGIN)
    y0, y1 = max(0, ys.min() - TRIM_MARGIN), min(im.height, ys.max() + 1 + TRIM_MARGIN)
    return im.crop((x0, y0, x1, y1))


def icon_centers(icons_dir):
    """UI スプライトのアイコン（結晶・塊）の本体の中心。スプライトと同じ切り詰めの箱に対する比。"""
    import os
    out = {}
    for key, name, kind in (('score', 'icon_score.png', 'crystal'), ('energy', 'icon_energy.png', 'blob')):
        im = Image.open(os.path.join(icons_dir, name)).convert('RGBA')
        out[key] = body_center(trimmed(im), kind)
    return out
