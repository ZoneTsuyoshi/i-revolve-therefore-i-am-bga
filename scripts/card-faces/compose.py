"""合成の共通部品。画像生成・補完はしない（切り出し・拡大縮小・移動・単色/半透明の面と枠の描画だけ）。"""
import numpy as np
from PIL import Image, ImageDraw

PPP = 4.04  # 画素/pt（仕上がり 63 mm = 178.58 pt が 722 px）
SS = 2  # 作業の解像度の倍率（最後に縮める）
RADIUS = 37.5  # 角丸（印刷版 PNG の実測。対角で最初に不透明になる位置 11 px から）
BORDER = 6  # 黒い縁の太さ（印刷版 PNG の実測）
MEM_SIZE = (722, 1006)
LAND_SIZE = (1007, 723)


def rgba(w, h, color=(0, 0, 0, 0)):
    return Image.new('RGBA', (w, h), color)


def rounded_mask(w, h, r, scale=4):
    m = Image.new('L', (w * scale, h * scale), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, w * scale - 1, h * scale - 1), r * scale, fill=255)
    return m.resize((w, h), Image.LANCZOS)


def finish(im, size, grade=None):
    """最終の大きさに縮め、色を合わせ（grade = (ゲイン, 下駄)。仕様書 012 §3.5）、黒い縁と角丸を付ける（印刷版と同じ形。縁の黒は 0,0,0）。"""
    w, h = size
    im = im.resize(size, Image.LANCZOS) if im.size != size else im
    base = im.convert('RGBA')
    if grade is not None:
        from colors import apply
        base = apply(base, *grade)
    outer = rounded_mask(w, h, RADIUS)
    inner = Image.new('L', (w, h), 0)
    inner.paste(rounded_mask(w - 2 * BORDER, h - 2 * BORDER, RADIUS - BORDER), (BORDER, BORDER))
    black = Image.new('RGBA', (w, h), (0, 0, 0, 255))
    out = Image.composite(base, black, inner)
    a = np.asarray(out.getchannel('A'), float) * np.asarray(outer, float) / 255
    out.putalpha(Image.fromarray(a.astype('uint8')))
    return out


def over(dst, src, xy=(0, 0)):
    """src（RGBA）を dst（RGBA）の xy に重ねる。はみ出しは切る。"""
    dst.alpha_composite(src, dest=(int(round(xy[0])), int(round(xy[1]))), source=(0, 0)) if (
        xy[0] >= 0 and xy[1] >= 0 and xy[0] + src.width <= dst.width and xy[1] + src.height <= dst.height
    ) else _over_clipped(dst, src, xy)
    return dst


def _over_clipped(dst, src, xy):
    x, y = int(round(xy[0])), int(round(xy[1]))
    sx, sy = max(0, -x), max(0, -y)
    dx, dy = max(0, x), max(0, y)
    w = min(src.width - sx, dst.width - dx)
    h = min(src.height - sy, dst.height - dy)
    if w <= 0 or h <= 0:
        return
    dst.alpha_composite(src.crop((sx, sy, sx + w, sy + h)), dest=(dx, dy))


def alpha_bbox(im, thr=8):
    a = np.asarray(im.getchannel('A'))
    ys, xs = np.nonzero(a > thr)
    if len(xs) == 0:
        return None
    return (int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1)


def trim(im, thr=8, pad=0):
    bb = alpha_bbox(im, thr)
    if not bb:
        return im
    x0, y0, x1, y1 = bb
    return im.crop((max(0, x0 - pad), max(0, y0 - pad), min(im.width, x1 + pad), min(im.height, y1 + pad)))


def white_overlay(size, alpha, radii=(0, 0, 0, 0), color=(255, 255, 255)):
    """半透明の単色の面（角丸は左上・右上・右下・左下の順）。"""
    w, h = size
    s = 4
    m = Image.new('L', (w * s, h * s), 0)
    d = ImageDraw.Draw(m)
    d.rounded_rectangle((0, 0, w * s - 1, h * s - 1), 1, fill=int(255 * alpha))
    # 角ごとの半径
    tl, tr, br, bl = radii
    d.rectangle((0, 0, w * s, h * s), fill=int(255 * alpha))
    for (r, cx, cy, box) in [(tl, 0, 0, (0, 0)), (tr, 1, 0, (1, 0)), (br, 1, 1, (1, 1)), (bl, 0, 1, (0, 1))]:
        if r <= 0:
            continue
        rs = int(r * s)
        x0 = 0 if cx == 0 else w * s - rs
        y0 = 0 if cy == 0 else h * s - rs
        d.rectangle((x0, y0, x0 + rs, y0 + rs), fill=0)
        ex = x0 - (0 if cx == 0 else rs)
        ey = y0 - (0 if cy == 0 else rs)
        d.pieslice((ex if cx else x0, ey if cy else y0, ex + 2 * rs if cx else x0 + 2 * rs, ey + 2 * rs if cy else y0 + 2 * rs), 0, 360, fill=int(255 * alpha))
    m = m.resize((w, h), Image.LANCZOS)
    im = Image.new('RGBA', (w, h), color + (0,))
    im.putalpha(m)
    return im
