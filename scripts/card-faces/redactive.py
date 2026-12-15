"""日本語の文字と図の場所を、原稿の redaction で無地にする面（自我・強化自我・目標・精神・強化自我の裏。仕様書 012 §6〜§9）。

消すのは「矩形に完全に覆われた図形・文字」だけ（地・枠・パネルは残る）。絵・図案は描き変えない。
"""
import json
from PIL import Image
import os

from compose import LAND_SIZE, finish, PPP, SS
import pymupdf
from pdfio import CENTER, Source, card_rect_to_page, data_dir, redacted_doc, trim_clip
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
        return [L['erase']['condition'], L['erase']['score'], L['erase']['conditionHeading'], L['erase']['scoreHeading']]
    if kind == 'erev':
        return [L['erase']]
    if kind == 'spirit':
        n = key[1]
        title = L['titleErase']['left' if n in '45' else 'center']
        return [title, L['panels']['cost'], L['panels']['bonus']]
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


def restore_ground(im, src, rot, rects, size, ring=24):
    """矩形の範囲を、地だけを描いた画像で置き換える。さらに矩形のすぐ外の輪（ring px）で、矩形の縁に接している
    小さな「地と違う塊」（矩形をまたいでいた影・縁の消し残り）も地に戻す。輪の外の縁に接する大きな塊（シルエットなど）は残す。"""
    import numpy as np
    from PIL import ImageFilter
    from icons import label
    g = ground_do(src, rot)
    if g is None:
        return im, 0
    clip = trim_clip(*CENTER)
    ground = src.render(clip, PPP * SS, doc=src.doc_with(stream=src.range_stream(*g)), rot=rot, alpha=True)
    k = im.width / size[0]
    cleaned = 0
    for x0, y0, x1, y1 in rects:
        box = (int(x0 * k), int(y0 * k), int(x1 * k), int(y1 * k))
        im.paste(ground.crop(box), box[:2])
        r = int(ring * k)
        ob = (max(0, box[0] - r), max(0, box[1] - r), min(im.width, box[2] + r), min(im.height, box[3] + r))
        a = np.asarray(im.crop(ob).convert('RGB'), int)
        b = np.asarray(ground.crop(ob).convert('RGB'), int)
        diff = np.abs(a - b).sum(-1) > 40
        inner = np.zeros_like(diff)
        inner[box[1] - ob[1]:box[3] - ob[1], box[0] - ob[0]:box[2] - ob[0]] = True
        ringmask = diff & ~inner
        lab, n = label(ringmask, join=False)
        h, w = ringmask.shape
        for i in range(1, n + 1):
            ys, xs = np.nonzero(lab == i)
            touches_outer = (xs.min() == 0 and ob[0] > 0) or (ys.min() == 0 and ob[1] > 0) \
                or (xs.max() == w - 1 and ob[2] < im.width) or (ys.max() == h - 1 and ob[3] < im.height)
            gx, gy = xs + ob[0], ys + ob[1]
            touches_inner = bool(((gx >= box[0] - 3) & (gx <= box[2] + 3) & (gy >= box[1] - 3) & (gy <= box[3] + 3)).any())
            if touches_inner and not touches_outer and len(xs) < 3000 * k * k:
                mi = Image.fromarray(((lab == i) * 255).astype('uint8')).filter(ImageFilter.MaxFilter(2 * int(2 * k) + 1))
                cur = im.crop(ob)
                cur.paste(ground.crop(ob), (0, 0), mi)
                im.paste(cur, ob[:2])
                cleaned += 1
    return im, cleaned


def _mode_of(ims):
    """7 枚の描画の、画素ごとの最頻値（7 枚で同じ値が最も多いもの。全部違う画素は中央値）。"""
    import numpy as np
    st = np.stack(ims)  # (7, H, W, 4)
    # 画素ごとの最頻値: 地・宝石は 7 枚で同じ値、図は枚ごとに違う値。図が重なる画素でも、7 枚のうち同じ値が最も多いものを選ぶ
    packed = (st[..., 0].astype(np.uint32) << 24) | (st[..., 1].astype(np.uint32) << 16) | (st[..., 2].astype(np.uint32) << 8) | st[..., 3]
    counts = np.stack([(packed == packed[i]).sum(0) for i in range(len(ims))])  # (7, H, W)
    best = counts.argmax(0)
    mode = np.take_along_axis(st, best[None, ..., None], axis=0)[0]
    med = np.median(st, axis=0).astype('uint8')
    # 同じ値が 2 枚以上無い画素（全部違う）は中央値
    return np.where((counts.max(0) >= 2)[..., None], mode, med).astype('uint8')


def _frame_free(mode, ims_frame_free, rect, size, gem):
    """得点の側の飾りの枠・得点表（黒い線・色つきの結晶）を、地から消す（仕様書 015 §4.2）。
    7 枚で共通の枠・表は最頻値の地に残るので、枠を redaction で消した描画（宝石の小さな面も一緒に欠ける）を別に作る。
    宝石の右半分（多角形 gem の内側）は、地（淡い黄・宝石の面）でない画素（黒い線）だけを、その描画の画素で置き換える。ただしその描画で欠けた小さな面（両隣のどちらとも色が違う画素）は、同じ行の近い隣の地の画素で埋める。
    宝石の外側は、枠を消した描画をそのまま使う（結晶の淡い輪郭・影など、地と見分けにくい残りも消える）。"""
    import numpy as np
    from PIL import ImageFilter
    free = _mode_of(ims_frame_free)
    k = mode.shape[1] / size[0]
    x0, y0, x1, y1 = [int(v * k) for v in rect]
    sub = mode[y0:y1, x0:x1]
    r, g, b = sub[..., 0].astype(int), sub[..., 1].astype(int), sub[..., 2].astype(int)
    ground_like = (r > 170) & (g > 170) & (b < r - 20) & (abs(r - g) < 40)
    bad = (~ground_like) & (sub[..., 3] > 0)
    grown = Image.fromarray((bad * 255).astype('uint8')).filter(ImageFilter.MaxFilter(2 * int(k) + 1))
    m = np.asarray(grown) > 0
    # 宝石の内側（多角形）: 枠の線（縦の細い帯）は、同じ行の両隣の地の画素で埋める（枠を消した描画には宝石の小さな面が無いので使えない）。
    # 外側: 枠を消した描画をそのまま使う
    from PIL import ImageDraw
    poly = Image.new('L', (mode.shape[1], mode.shape[0]), 0)
    ImageDraw.Draw(poly).polygon([(px * k, py * k) for px, py in gem], fill=255)
    inside = np.asarray(poly)[y0:y1, x0:x1] > 0
    out = mode.copy()
    region = out[y0:y1, x0:x1]
    keep = sub.copy()
    free_sub = free[y0:y1, x0:x1]
    outside_m = ~inside
    region[outside_m] = free_sub[outside_m]
    fill = m & inside
    for yy in range(fill.shape[0]):
        row = fill[yy]
        if not row.any():
            continue
        xs = np.nonzero(row)[0]
        # 連続する区間ごとに、左右の隣（区間の外）の近いほうで埋める
        start = 0
        while start < len(xs):
            end = start
            while end + 1 < len(xs) and xs[end + 1] == xs[end] + 1:
                end += 1
            a, b = xs[start], xs[end]
            left = keep[yy, a - 1] if a > 0 else None
            right = keep[yy, b + 1] if b + 1 < keep.shape[1] else None
            for xx in range(a, b + 1):
                near = left if (left is not None and (right is None or xx - a < b - xx)) else (right if right is not None else left)
                cand = free_sub[yy, xx]
                # 枠を消した描画の画素が、どちらかの隣と同じ色味なら（面の境の上の線）それを使う。どちらとも違えば（その描画では欠けた小さな面）近い隣で埋める
                same = any(n is not None and int(abs(cand[:3].astype(int) - n[:3].astype(int)).sum()) < 30 for n in (left, right))
                region[yy, xx] = cand if same else near
            start = end + 1
    return out


def objective_ground(data, table, lay, path):
    """目標カード 7 枚で地（黒と淡い黄、背景の宝石）は共通なので、文と図を redaction で消した描画を 7 枚ぶん作り、
    画素ごとの最頻値で、カードごとに違う残り（トークン・影など）の無い地を復元する（補完・生成ではなく、7 枚の描画の中央値）。"""
    import numpy as np
    e = lay['objective']['erase']
    rects = [e['condition'], e['score']]
    heads = [e['conditionHeading'], e['scoreHeading']]
    ims = []
    for key, ent in sorted(table['objective'].items()):
        src = Source(os.path.join(data, 'illustrator', ent['ai']))
        # 図形は消さず（宝石の面は矩形に完全に入る小さな多角形で、消すと欠ける）、生きた文字だけを消す。
        # 図は 7 枚で位置が違うので、画素ごとの中央値で消える
        d = redacted_doc(src, rects, LAND_SIZE, ent['rot'], drop_enclosed=False, graphics=0)
        # 見出し（CONDITION・SCORE）の字は、7 枚で同じ位置に同じ形で残るので中央値では消えない。矩形に覆われた図形（字の輪郭）として消す
        # （飾りの枠は矩形の外まで続く線なので消えない）
        p = d[0]
        for pr in heads:
            p.add_redact_annot(pymupdf.Rect(*card_rect_to_page(pr, LAND_SIZE, ent['rot'])), fill=False)
        p.apply_redactions(images=0, graphics=1, text=0)
        ims.append(np.asarray(src.render(trim_clip(*CENTER), PPP * SS, doc=d, rot=ent['rot'], alpha=True)))
    mode = _mode_of(ims)
    # 得点の側の枠・得点表（7 枚で共通）を消す（015 §4.2）。枠は黒い小さな図形の集まりで、矩形に完全に覆われたものを redaction で消せる
    ims2 = []
    for key, ent in sorted(table['objective'].items()):
        src = Source(os.path.join(data, 'illustrator', ent['ai']))
        d = redacted_doc(src, [e['score']], LAND_SIZE, ent['rot'], drop_enclosed=True, graphics=1)
        ims2.append(np.asarray(src.render(trim_clip(*CENTER), PPP * SS, doc=d, rot=ent['rot'], alpha=True)))
    mode = _frame_free(mode, ims2, e['score'], LAND_SIZE, e['gemKeep'])
    Image.fromarray(mode, 'RGBA').save(path)
    return path


def paste_median(im, ground_path, rects, size):
    g = Image.open(ground_path).convert('RGBA')
    k = im.width / size[0]
    for x0, y0, x1, y1 in rects:
        box = (int(x0 * k), int(y0 * k), int(x1 * k), int(y1 * k))
        im.paste(g.crop(box), box[:2])
    return im


def draw_panels(im, lay, size):
    """精神カードの COST・BONUS の欄を、原稿と同じ様式（白い面・細い線・見出しの下の線）で大きく描き直す。"""
    from PIL import ImageDraw
    S = lay['spirit']
    st = S['panelStyle']
    k = im.width / size[0]
    sc = 4
    for name in ('cost', 'bonus'):
        x0, y0, x1, y1 = [round(v * k) for v in S['panels'][name]]
        w, h = x1 - x0, y1 - y0
        m = Image.new('L', (w * sc, h * sc), 0)
        rad = round(st['radius'] * k * sc)
        ImageDraw.Draw(m).rounded_rectangle((0, 0, w * sc - 1, h * sc - 1), rad, fill=int(255 * st['alpha']))
        fill = Image.new('RGBA', (w * sc, h * sc), tuple(st['fill']) + (255,))
        fill.putalpha(m)
        lw = max(1, round(st['lineWidth'] * k * sc))
        line = tuple(st['line']) + (255,)
        ov = Image.new('RGBA', (w * sc, h * sc), (0, 0, 0, 0))
        od = ImageDraw.Draw(ov)
        od.rounded_rectangle((0, 0, w * sc - 1, h * sc - 1), rad, outline=line, width=lw)
        hy = round(h * sc * st['headingFraction'])
        od.line((0, hy, w * sc - 1, hy), fill=line, width=lw)
        fill.alpha_composite(ov)
        fill = fill.resize((w, h), Image.LANCZOS)
        im.alpha_composite(fill, dest=(x0, y0))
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
    # 黒の地。宝石の半透明の面（灰色）は残し、色のついた残り（緑・青の小さなアイコンの影など）だけを地でないとみなす
    return (px.sum(-1) < 3 * 100) & ((px.max(-1) - px.min(-1)) < 30)


def _ground_yellow(px):
    # 淡い黄の地（宝石の面の明暗を含む）。青み・赤みの強い残りだけを地でないとみなす
    r, g, b = px[..., 0], px[..., 1], px[..., 2]
    return (r > 170) & (g > 170) & (b < r - 20) & (abs(r - g) < 40)


def build(kind, key, entry, lay, data=None, grade=None, objective_ground_path=None):
    data = data or data_dir()
    src = Source(os.path.join(data, 'illustrator', entry['ai']))
    rects = rects_for(kind, key, lay)
    d = redacted_doc(src, rects, LAND_SIZE, entry['rot'])
    ppp = PPP * SS
    im = src.render(trim_clip(*CENTER), ppp, doc=d, rot=entry['rot'], alpha=True)
    info = dict(liveText=residue.live_text_residue(d))
    if kind in ('ego', 'enhanced'):
        im, info['ringCleaned'] = restore_ground(im, src, entry['rot'], rects[1:], LAND_SIZE)
    if kind == 'objective':
        e = lay['objective']['erase']
        im = paste_median(im, objective_ground_path, [e['condition'], e['score'], e['conditionHeading'], e['scoreHeading']], LAND_SIZE)
        # 7 枚で共通に残る小さな色つきの残り（地でない画素）を、その矩形の地の色で塗り直す
        im = flatten(im, [e['condition']], LAND_SIZE, _ground_black)
        im = flatten(im, [e['score']], LAND_SIZE, _ground_yellow)
    if kind == 'spirit':
        im = draw_panels(im, lay, LAND_SIZE)
    out = finish(im, LAND_SIZE, grade)
    # 字のような塊の検査。精神は欄を描き直すので、欄の中の道の絵は検査から除く（欄は白い面）
    n, found = residue.glyph_like_components(out, rects)
    info['glyphLike'] = n
    info['glyphAt'] = found[:4]
    return out, info
