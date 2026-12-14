"""アイコンの切り出し（icons.ai を第一の原稿にする。仕様書 012 §5.2・§10.4）。

- icons.ai はページの外にはみ出した絵があるので、ページの箱を広げ、ページ全面のクリップを外して描く。
- 文字（ライブテキスト）は redaction で消す。アウトラインの文字は札の地だけ矩形で消す（tile_*）。
- 高い解像度（長辺 TARGET px）・透明な背景・影はそのまま。
- 絵が切り抜きの枠の端に触れていたら失敗にする（切れた絵を作らない）。
座標は icons.ai を 1555 px 幅で描いた画像（build/design-notes/icons/icons_0.png と同じ）の画素。
"""
import os
import re

import numpy as np
import pymupdf
from PIL import Image, ImageDraw

from compose import trim

PAGE_PX = 1555
TARGET = 384  # 長辺の画素（256 以上）
SEL_THR = 60  # 絵を選ぶ不透明度（影の薄い部分でつながった隣の絵を分けるため高めにする）

# key: (x0, y0, x1, y1[, オプション])  オプション: erase=[矩形...]（札の文字をアウトラインごと消す。icons_0 の画素）、gray=True（灰色に塗る）
ICONS = {
    # 効果の種類
    'kind_activated': (850, 1247, 893, 1290),
    'kind_instant': (895, 1247, 922.5, 1290),
    'kind_turn_start': (923, 1247, 945.5, 1290),
    'kind_held': (945.8, 1247, 972, 1290),
    'kind_constant': (972, 1247, 1006, 1290),
    # 床アクション・移動
    'act_analysis': (570, 800, 668, 905),
    'act_construct': (690, 800, 802, 906),
    'move_phase': (808, 804, 908, 898),
    'icon_foot': (808, 808, 852, 894),
    # 山札・場札・捨てる・エネルギー
    'icon_draw': (1075, 684, 1138, 747.5),
    'icon_open': (1066, 578, 1166, 648),
    'icon_discard': (1455, 692, 1497, 750),
    'icon_energy': (1082, 474, 1146, 542),
    'icon_energy_free': (1495, 462, 1600, 552),
    'icon_swap': (1022, 1350, 1068, 1398),
    'icon_alt': (1246.6, 1586, 1302.4, 1622, 'crop'),
    # 人格
    'meeple_black': (128, 1250, 204, 1326),
    'meeple_gray': (128, 1250, 204, 1326, 'gray'),
    # トークン・結晶
    'token_analysis': (572, 935, 675, 1036),
    'token_compose': (686, 935, 790, 1036),
    'token_light': (800, 935, 905, 1036),
    'token_wildkey': (918, 935, 1025, 1036),
    'token_used': (928, 808, 1032, 912),
    'icon_score': (1075, 782, 1128, 858),
    # 鍵・錠前
    'key_fire': (572, 1500, 610, 1605),
    'key_book': (612, 1500, 660, 1605),
    'key_heart': (662, 1500, 708, 1605),
    'key_general': (712, 1500, 762, 1605),
    'lock_fire': (1100, 1770, 1216, 1872),
    'lock_book': (1230, 1770, 1346, 1872),
    'lock_heart': (1360, 1770, 1476, 1872),
    # 札の地（文字なし）
    'tile_memory_1': (243, 1456, 339, 1584, 'tile'),
    'tile_memory_2': (350, 1456, 447, 1584, 'tile'),
    'tile_floor_1': (176, 1612, 302, 1708, 'tile'),
    'tile_floor_2': (312, 1612, 439, 1708, 'tile'),
    'tile_spirit': (574, 1151, 697, 1243, 'tile'),
    'tile_puzzle_1': (575.8, 1258.5, 697, 1347.7, 'exact'),
    'tile_puzzle_2': (713, 1258.5, 833.5, 1347.7, 'exact'),
}


# 札の地の文字（アウトラインの文字。矩形に完全に覆われた図形だけ消す。icons_0 の画素）
ERASE = [
    (250, 1488, 332, 1518), (282, 1532, 298, 1556),  # 想い出 I
    (355, 1486, 440, 1520), (388, 1532, 411, 1556),  # 想い出 II
    (210, 1642, 270, 1680), (346, 1642, 408, 1680),  # 床 I / 床 II
    (1248, 1570, 1301, 1595),  # ALT
    (590, 1176, 684, 1218),  # 精神
    (590, 1282, 684, 1326), (726, 1282, 821, 1326),  # 初期 / 強化
    # 使用済みの万能移動鍵の「USED」（字は画面で重ねる）。1 字ずつの矩形にする（まとめて覆うと、字の間を通る鍵の軸の光の図形まで消える）
    (951.5, 850.5, 966.5, 870), (965.5, 850.5, 980.2, 870), (981.3, 850.5, 993, 870), (993, 850.5, 1009, 870),
]


class EdgeError(Exception):
    pass


def open_icons(data):
    """icons.ai を、ページの箱を広げ、ページ全面のクリップ（と端のクリップ）を外して開く。ライブテキストは消す。"""
    src = open(os.path.join(data, 'illustrator', 'icons', 'icons.ai'), 'rb').read()
    d = pymupdf.open(stream=src, filetype='pdf')
    p = d[0]
    xr = p.xref
    d.xref_set_key(xr, 'MediaBox', '[0 0 1000 900]')
    for k in ('CropBox', 'TrimBox', 'BleedBox', 'ArtBox'):
        d.xref_set_key(xr, k, 'null')
    c = p.read_contents()
    huge = b'-5000 5000 10000 -10000 re\nW n'
    c = re.sub(rb'(?<![\d.])0 841\.89 595\.276 -841\.89 re\nW n', huge, c)
    c = re.sub(rb'55\d\.\d+ \d+\.\d+ 4\d\.\d+ \d+\.\d+ re\nW n', huge, c)
    d.update_stream(p.get_contents()[0], c)
    d = pymupdf.open(stream=d.tobytes(), filetype='pdf')
    p = d[0]
    p.add_redact_annot(p.rect, fill=False)
    p.apply_redactions(images=0, graphics=0, text=0)
    f = 595.276 / PAGE_PX
    dy = p.rect.height - 841.89
    for x0, y0, x1, y1 in ERASE:
        p.add_redact_annot(pymupdf.Rect(x0 * f, y0 * f + dy, x1 * f, y1 * f + dy), fill=False)
    p.apply_redactions(images=0, graphics=1, text=1)
    return d


def label(mask, join=True):
    """8 近傍の連結成分のラベル（scipy を使わない）。1 画素分の空きは同じ成分とみなす（細い線のつなぎ目）。"""
    from collections import deque
    h, w = mask.shape
    m = mask.copy()
    # 1 画素の空きを埋める（膨張 → ラベル付け用）
    d = m.copy()
    if join:
        d[1:, :] |= m[:-1, :]
        d[:-1, :] |= m[1:, :]
        d[:, 1:] |= m[:, :-1]
        d[:, :-1] |= m[:, 1:]
    lab = np.zeros((h, w), np.int32)
    n = 0
    ys, xs = np.nonzero(d)
    for y0, x0 in zip(ys, xs):
        if lab[y0, x0]:
            continue
        n += 1
        lab[y0, x0] = n
        q = deque([(y0, x0)])
        while q:
            y, x = q.popleft()
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    yy, xx = y + dy, x + dx
                    if 0 <= yy < h and 0 <= xx < w and d[yy, xx] and not lab[yy, xx]:
                        lab[yy, xx] = n
                        q.append((yy, xx))
    lab[~mask] = 0
    return lab, n


class Cutter:
    def __init__(self, data):
        self.doc = open_icons(data)
        self.page = self.doc[0]
        self.f = 595.276 / PAGE_PX
        self.dy = self.page.rect.height - 841.89

    def rect(self, box, pad=0.0):
        x0, y0, x1, y1 = box[:4]
        f, dy = self.f, self.dy
        return pymupdf.Rect(x0 * f - pad, y0 * f + dy - pad, x1 * f + pad, y1 * f + dy + pad)

    def render(self, rect, dpi):
        pm = self.page.get_pixmap(dpi=dpi, clip=rect, alpha=True)
        return Image.frombytes('RGBA', (pm.width, pm.height), pm.samples)

    def select(self, im, rect, box, dpi, join=True):
        """box の中に中心がある連結成分だけを選ぶ（box は大まかでよい。隣の絵の中心を含まないこと）。"""
        a = np.asarray(im.getchannel('A')) > SEL_THR
        lab, n = label(a, join)
        s = dpi / 72
        x0 = rect.x0 + 0
        keep = np.zeros_like(a)
        bx0, by0, bx1, by1 = box[:4]
        for i in range(1, n + 1):
            ys, xs = np.nonzero(lab == i)
            cx = (rect.x0 + (xs.min() + xs.max()) / 2 / s) / self.f
            cy = ((rect.y0 + (ys.min() + ys.max()) / 2 / s) - self.dy) / self.f
            if bx0 <= cx <= bx1 and by0 <= cy <= by1:
                keep |= lab == i
        return keep

    def cut_exact(self, key, box):
        """札（背景に別の絵が重なっているもの）: 札の外形の矩形をそのまま描き、角丸で切る。"""
        r = self.rect(box)
        dpi = int(round(TARGET / max(r.width, r.height) * 72))
        im = self.render(r, dpi)
        rad = round(9 * self.f * dpi / 72)
        m = Image.new('L', im.size, 0)
        ImageDraw.Draw(m).rounded_rectangle((0, 0, im.width - 1, im.height - 1), rad, fill=255)
        a = np.asarray(im.getchannel('A')).astype(float) * (np.asarray(m) / 255)
        im.putalpha(Image.fromarray(a.astype('uint8')))
        return im

    def cut(self, key, box, opt=None):
        if opt == 'exact':
            return self.cut_exact(key, box)
        if opt == 'crop':
            # 矩形をそのまま描く（隣の絵と接している矢印など。矩形の端に絵が触れないこと）
            r = self.rect(box)
            dpi = int(round(TARGET / max(r.width, r.height) * 72))
            im = self.render(r, dpi)
            a = np.asarray(im.getchannel('A')) > 150  # 隣の絵の影の薄い部分は端の検査に数えない
            ys, xs = np.nonzero(a)
            if len(xs) == 0 or ys.min() == 0 or ys.max() == im.height - 1:
                raise EdgeError(f'{key}: 矩形の上下の端に絵が触れている')
            # 左端は、矢印の軸が札の縁から出ているところ（軸の端が平らに切れるのは自然）。右端は矢じりが切れてはいけない
            if xs.max() == im.width - 1:
                raise EdgeError(f'{key}: 矩形の右の端に絵が触れている（矢じりが切れている）')
            return trim(im)
        join = opt != 'nojoin'
        wide = 14  # 大まかな枠の外側まで見る（単位は icons_0 の画素）
        big = (box[0] - wide, box[1] - wide, box[2] + wide, box[3] + wide)
        r = self.rect(big)
        dpi = 200
        probe = self.render(r, dpi)
        keep = self.select(probe, r, box, dpi, join)
        ys, xs = np.nonzero(keep)
        if len(xs) == 0:
            raise EdgeError(f'{key}: 空（座標が違う）')
        h, w = keep.shape
        # 絵が見る範囲の端に触れていたら、切れているか隣とつながっている
        if xs.min() == 0 or ys.min() == 0 or xs.max() == w - 1 or ys.max() == h - 1:
            if opt != 'tile':
                raise EdgeError(f'{key}: 絵が切り抜きの枠の端に触れている')
        s = dpi / 72
        bb = (r.x0 + xs.min() / s, r.y0 + ys.min() / s, r.x0 + (xs.max() + 1) / s, r.y0 + (ys.max() + 1) / s)
        pad = 1.5
        rr = pymupdf.Rect(bb[0] - pad, bb[1] - pad, bb[2] + pad, bb[3] + pad)
        long_pt = max(rr.width, rr.height)
        dpi2 = int(round(TARGET / long_pt * 72))
        im = self.render(rr, dpi2)
        keep2 = self.select(im, rr, box, dpi2, join)
        # 選んだ成分（と、そのまわり 2 画素）以外の絵は消す（隣の絵の端が入らないように）
        from PIL import ImageFilter
        m = Image.fromarray((keep2 * 255).astype('uint8')).filter(ImageFilter.MaxFilter(9))
        a = np.asarray(im.getchannel('A')).astype(float) * (np.asarray(m) > 0)
        im.putalpha(Image.fromarray(a.astype('uint8')))
        ys, xs = np.nonzero(np.asarray(im.getchannel('A')) > 8)
        if len(xs) == 0 or (opt != 'tile' and (xs.min() == 0 or ys.min() == 0 or xs.max() == im.width - 1 or ys.max() == im.height - 1)):
            raise EdgeError(f'{key}: 描き直した絵が端に触れている')
        im = trim(im, thr=8)
        if opt == 'gray':
            im = gray(im)
        return im


def gray(im, color=(150, 150, 156)):
    """黒の人格を灰色にする（色だけ。形・輪郭はそのまま）。"""
    a = np.array(im)
    lum = a[..., :3].astype(float).mean(-1)
    # 暗い画素ほど灰色へ、明るい（縁取りの白など）画素はそのまま
    t = np.clip(1 - lum / 128, 0, 1)[..., None]
    a[..., :3] = (a[..., :3] * (1 - t) + np.array(color) * t).astype('uint8')
    return Image.fromarray(a)


def cut_all(data, out_dir, only=None):
    os.makedirs(out_dir, exist_ok=True)
    c = Cutter(data)
    problems = []
    done = {}
    for key, spec in ICONS.items():
        if only and key not in only:
            continue
        box = spec[:4]
        opt = spec[4] if len(spec) > 4 else None
        try:
            im = c.cut(key, box, opt)
        except EdgeError as e:
            problems.append(str(e))
            continue
        im.save(os.path.join(out_dir, f'{key}.png'), optimize=True)
        done[key] = im.size
    return done, problems


def icon_sheet(out_dir, path, cols=9, cell=150):
    files = sorted(f for f in os.listdir(out_dir) if f.endswith('.png'))
    ims = [(f[:-4], Image.open(os.path.join(out_dir, f)).convert('RGBA')) for f in files]
    rows = (len(ims) + cols - 1) // cols
    sh = Image.new('RGB', (cols * (cell + 8) + 8, rows * (cell + 22) + 8), (200, 200, 200))
    d = ImageDraw.Draw(sh)
    chk = Image.new('RGB', (cell, cell), (235, 235, 235))
    cd = ImageDraw.Draw(chk)
    for y in range(0, cell, 10):
        for x in range(0, cell, 10):
            if (x // 10 + y // 10) % 2:
                cd.rectangle((x, y, x + 9, y + 9), fill=(215, 215, 215))
    for i, (k, im) in enumerate(ims):
        x = 8 + (i % cols) * (cell + 8)
        y = 8 + (i // cols) * (cell + 22)
        sh.paste(chk, (x, y))
        s = min((cell - 8) / im.width, (cell - 8) / im.height)
        t = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
        sh.paste(t, (x + (cell - t.width) // 2, y + (cell - t.height) // 2), t)
        d.text((x, y + cell + 2), f'{k} {im.width}x{im.height}', fill=(20, 20, 20))
    sh.save(path)


def cut_enhanced_tile(data, out_dir, table, lay):
    """精神の BONUS（第三階層）の「強化自我」の札 `tile_enhanced_ego`: 強化自我の裏の、漢字を消した 4 ピースの列。
    地（全面の画像）を除いて、透明な背景に描く（作者の指示 2026-12-14。字は画面で重ねる）。"""
    from pdfio import CENTER, Source, redacted_doc, trim_clip
    from redactive import ground_do
    ent = table['erev']['Erev']
    src = Source(os.path.join(data, 'illustrator', ent['ai']))
    size = (1007, 723)
    g = ground_do(src, ent['rot'])
    keep = {n for st, en, n in src.dos if (st, en) != g}
    rects = [lay['erev']['erase']]
    d = redacted_doc(src, rects, size, ent['rot'], keep_stream=src.stream_with(keep), drop_enclosed=False)
    ppp = 8.0
    im = src.render(trim_clip(*CENTER), ppp, doc=d, rot=ent['rot'], alpha=True)
    im = trim(im, thr=8)
    if im.width < 256:
        raise EdgeError('tile_enhanced_ego: 小さすぎる')
    path = os.path.join(out_dir, 'tile_enhanced_ego.png')
    im.save(path, optimize=True)
    return im.size
