"""一覧画像（種類ごとに全カードを 1 枚に並べる。仕様書 012 §14.1）。"""
import os

from PIL import Image, ImageDraw


def sheet(out_dir, keys, path, cols, tile_w, label=True, bg=(60, 60, 64)):
    ims = []
    for k in keys:
        f = os.path.join(out_dir, f'{k}.png')
        if os.path.exists(f):
            ims.append((k, Image.open(f).convert('RGBA')))
    if not ims:
        return None
    w0, h0 = ims[0][1].size
    tw = tile_w
    th = round(h0 * tw / w0)
    rows = (len(ims) + cols - 1) // cols
    pad = 6
    lab = 14 if label else 0
    sh = Image.new('RGB', (cols * (tw + pad) + pad, rows * (th + pad + lab) + pad), bg)
    d = ImageDraw.Draw(sh)
    for i, (k, im) in enumerate(ims):
        x = pad + (i % cols) * (tw + pad)
        y = pad + (i // cols) * (th + pad + lab)
        t = im.resize((tw, th), Image.LANCZOS)
        sh.paste(t, (x, y), t)
        if label:
            d.text((x + 2, y + th + 1), k, fill=(230, 230, 230))
    sh.save(path)
    return path


def all_sheets(out_dir, keysets):
    res = []
    for name, keys, cols, tile_w in keysets:
        p = sheet(out_dir, keys, os.path.join(out_dir, f'sheet-{name}.png'), cols, tile_w)
        if p:
            res.append(p)
    return res
