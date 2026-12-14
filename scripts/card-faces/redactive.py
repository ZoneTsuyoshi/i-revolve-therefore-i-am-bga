"""日本語の文字と図の場所を、原稿の redaction で無地にする面（自我・強化自我・目標・精神・強化自我の裏。仕様書 012 §6〜§9）。

消すのは「矩形に完全に覆われた図形・文字」だけ（地・枠・パネルは残る）。絵・図案は描き変えない。
"""
import json
import os

from compose import LAND_SIZE, finish, PPP, SS
from pdfio import CENTER, Source, data_dir, redacted_doc, trim_clip
import residue

HERE = os.path.dirname(os.path.abspath(__file__))


def layout():
    with open(os.path.join(HERE, 'data', 'layout.json'), encoding='utf-8') as f:
        return json.load(f)


def rects_for(kind, key, lay):
    """カードごとに、消す矩形（出力の px）のリスト。"""
    L = lay[kind]
    if kind == 'ego':
        return [L['erase']['name'], L['erase']['body']]
    if kind == 'enhanced':
        return [L['erase']['name'], L['erase']['body']]
    if kind == 'objective':
        return [L['erase']['condition'], L['erase']['score']]
    if kind == 'erev':
        return [L['erase']]
    if kind == 'spirit':
        n = key[1]
        title = L['titleErase']['left' if n in '45' else 'center']
        rs = [title]
        if n in '245':
            rs.append(L['bonusErase'])
        if n == '3':
            rs.append(L['tile'])
        return rs
    raise ValueError(kind)


def ground_do(src, rot, ppp=0.4):
    """地（カード全面を覆う最初の Do）の範囲。redaction で消し切れない残りかす（画像・影・ぼかしの組）を、
    その範囲だけ地に戻すために使う（仕様書 012 §1: 単色・原稿の地の塗り直し。絵は描き変えない）。"""
    import numpy as np
    clip = trim_clip(*CENTER)
    for st, en, n in src.dos:
        d = src.doc_with(stream=src.range_stream(st, en))
        im = src.render(clip, ppp, doc=d, rot=rot, alpha=True)
        d.close()
        if (np.asarray(im.getchannel('A')) > 200).mean() > 0.95:
            return st, en
    return None


def restore_ground(im, src, rot, rects, size):
    """矩形の範囲を、地だけを描いた画像で置き換える。"""
    g = ground_do(src, rot)
    if g is None:
        return im
    clip = trim_clip(*CENTER)
    ground = src.render(clip, PPP * SS, doc=src.doc_with(stream=src.range_stream(*g)), rot=rot, alpha=True)
    k = im.width / size[0]
    for x0, y0, x1, y1 in rects:
        box = (int(x0 * k), int(y0 * k), int(x1 * k), int(y1 * k))
        im.paste(ground.crop(box), box[:2])
    return im


def flatten(im, rects, size, is_ground):
    """矩形の中で、地（単色に近い面）でない画素を、その矩形の地の中央値の色で塗り直す（残りかす用。
    redaction で消せない影つきの画像・グラデーションが残ったときの最後の手段。単色の地の塗り直しだけ）。"""
    import numpy as np
    from PIL import Image, ImageFilter
    k = im.width / size[0]
    a = np.array(im)
    for x0, y0, x1, y1 in rects:
        bx0, by0, bx1, by1 = int(x0 * k), int(y0 * k), int(x1 * k), int(y1 * k)
        sub = a[by0:by1, bx0:bx1, :3].astype(int)
        g = is_ground(sub)
        if g.sum() == 0:
            continue
        color = np.median(sub[g], axis=0)
        bad = Image.fromarray(((~g) * 255).astype('uint8')).filter(ImageFilter.MaxFilter(2 * int(3 * k) + 1))
        bad = np.asarray(bad) > 0
        sub2 = a[by0:by1, bx0:bx1, :3]
        sub2[bad] = color
    return Image.fromarray(a)


def _ground_black(px):
    return px.sum(-1) < 3 * 95


def _ground_yellow(px):
    r, g, b = px[..., 0], px[..., 1], px[..., 2]
    return (r > 205) & (g > 205) & (b > 90) & (b < 215) & (abs(r - g) < 30)


def build(kind, key, entry, lay, data=None, grade=None):
    data = data or data_dir()
    src = Source(os.path.join(data, 'illustrator', entry['ai']))
    rects = rects_for(kind, key, lay)
    d = redacted_doc(src, rects, LAND_SIZE, entry['rot'])
    ppp = PPP * SS
    im = src.render(trim_clip(*CENTER), ppp, doc=d, rot=entry['rot'], alpha=True)
    if kind in ('ego', 'enhanced'):
        im = restore_ground(im, src, entry['rot'], rects[1:], LAND_SIZE)
    info = dict(liveText=residue.live_text_residue(d))
    if kind == 'objective':
        e = lay['objective']['erase']
        im = flatten(im, [e['condition']], LAND_SIZE, _ground_black)
        im = flatten(im, [e['score']], LAND_SIZE, _ground_yellow)
    out = finish(im, LAND_SIZE, grade)
    n, found = residue.glyph_like_components(out, rects)
    info['glyphLike'] = n
    info['glyphAt'] = found[:4]
    return out, info
