"""想い出カード 99 枚の文字なしの面（仕様書 012 §4。案 A / 案 B を layout.json の memory.variant で切り替える）。

原稿の型（main1_base / main2_base。文字・絵の無い地）から、大理石・額・エネルギーの塊・スコアの結晶を、
カードごとの原稿から、絵（Im0）と鍵を、それぞれ別々に描いて組み直す。
紙の面は無地（名前・文・想起効果・No.・I/II は画面で重ねる）。エネルギー・スコアの数字は HTML。
絵・図案は切り出し・拡大縮小・移動だけ（生成・補完をしない）。
"""
import json
import os

import numpy as np
from PIL import Image, ImageDraw

import bodies
from compose import MEM_SIZE, PPP, SS, alpha_bbox, finish, over, trim
from pdfio import (CENTER, Source, data_dir, probe_bbox, range_doc, render_box, trim_clip)

HERE = os.path.dirname(os.path.abspath(__file__))
W, H = MEM_SIZE


def art_crop():
    with open(os.path.join(HERE, 'data', 'art-crop.json'), encoding='utf-8') as f:
        return json.load(f)


class Base:
    """レベルごとの型から、組み直しに使う部品を 1 回だけ描く。"""

    def __init__(self, lvl, lay, data):
        self.lvl = lvl
        self.lay = lay
        name = 'main1_base.ai' if lvl == 1 else 'main2_base.ai'
        self.src = Source(os.path.join(data, 'illustrator', 'main', name))
        self.clip = trim_clip(*CENTER)
        self._pieces = {}

    def marble(self):
        s = self.src
        clip = self.clip
        ppp = PPP * SS
        return s.render(clip, ppp, doc=range_doc(s, 'Fm0'), alpha=True)

    def piece(self, name, first, last, box, target_w=None, target_h=None, thr=8):
        key = (name, target_w, target_h)
        if key not in self._pieces:
            doc = range_doc(self.src, first, last)
            bb = probe_bbox(self.src, doc, box, thr=thr)
            self._pieces[key] = (render_box(self.src, doc, bb, target_w, target_h), bb)
        return self._pieces[key]


def frame_9slice(fr, target_w, target_h, corner):
    """原稿の額（影つき）を 9 分割で伸ばして target の大きさにする（角と辺の質感を残す。中央は透明のまま）。"""
    w0, h0 = fr.size
    c = corner
    out = Image.new('RGBA', (target_w, target_h), (0, 0, 0, 0))
    xs0 = [0, c, w0 - c, w0]
    ys0 = [0, c, h0 - c, h0]
    xs1 = [0, c, target_w - c, target_w]
    ys1 = [0, c, target_h - c, target_h]
    for j in range(3):
        for i in range(3):
            if i == 1 and j == 1:
                continue
            tile = fr.crop((xs0[i], ys0[j], xs0[i + 1], ys0[j + 1]))
            tw, th = xs1[i + 1] - xs1[i], ys1[j + 1] - ys1[j]
            if tw <= 0 or th <= 0:
                continue
            if tile.size != (tw, th):
                tile = tile.resize((tw, th), Image.LANCZOS)
            out.alpha_composite(tile, dest=(xs1[i], ys1[j]))
    return out


def hole_of(fr):
    """額の画像で、中央の透明な穴（台紙の内側）の外接を返す。"""
    a = np.asarray(fr.getchannel('A'))
    h, w = a.shape
    cy, cx = h // 2, w // 2
    x0 = cx
    while x0 > 0 and a[cy, x0 - 1] < 40:
        x0 -= 1
    x1 = cx
    while x1 < w - 1 and a[cy, x1 + 1] < 40:
        x1 += 1
    y0 = cy
    while y0 > 0 and a[y0 - 1, cx] < 40:
        y0 -= 1
    y1 = cy
    while y1 < h - 1 and a[y1 + 1, cx] < 40:
        y1 += 1
    return x0, y0, x1 + 1, y1 + 1


def dominant_rect(im, frac=0.6, thr=200):
    """画像の中で、ほぼ全面が不透明な長方形（絵そのもの）の外接。絵の外に描かれた細い線・印を除く。"""
    a = np.asarray(im.getchannel('A')) > thr
    cols = np.nonzero(a.mean(axis=0) >= frac)[0]
    rows = np.nonzero(a.mean(axis=1) >= frac)[0]
    if len(cols) == 0 or len(rows) == 0:
        return (0, 0, im.width, im.height)
    return (int(cols.min()), int(rows.min()), int(cols.max()) + 1, int(rows.max()) + 1)


def split_keys(im, min_gap=3, thr=100):
    """鍵の画像（縦に並ぶ）を、行ごとの空きで 1 本ずつの画像に分ける（影は薄いのでつながりを無視する）。"""
    a = np.asarray(im.getchannel('A')) > thr
    rows = a.any(axis=1)
    runs = []
    start = None
    for y, v in enumerate(rows):
        if v and start is None:
            start = y
        if not v and start is not None:
            runs.append([start, y])
            start = None
    if start is not None:
        runs.append([start, len(rows)])
    # 近い run（鍵の途中の細い空き）は 1 本にまとめる
    merged = []
    for r in runs:
        if merged and r[0] - merged[-1][1] < min_gap * 4:
            merged[-1][1] = r[1]
        else:
            merged.append(r)
    # 鍵の高さの 1/4 に満たない小さな塊（枠外の印など）は鍵ではない
    tallest = max(r[1] - r[0] for r in merged)
    merged = [r for r in merged if r[1] - r[0] >= tallest * 0.25]
    pad = int(tallest * 0.15)
    cuts = [max(0, merged[0][0] - pad)] + [(merged[i][1] + merged[i + 1][0]) // 2 for i in range(len(merged) - 1)] + [min(im.height, merged[-1][1] + pad)]
    return [trim(im.crop((0, cuts[i], im.width, cuts[i + 1])), thr=40) for i in range(len(merged))]


class MemoryBuilder:
    def __init__(self, lay, data=None):
        self.lay = lay
        self.data = data or data_dir()
        self.M = lay['memory']
        self.var = self.M['variant']
        self.P = self.M[self.var]
        self.bases = {}
        self.crop = art_crop()

    def base(self, lvl):
        if lvl not in self.bases:
            self.bases[lvl] = Base(lvl, self.lay, self.data)
        return self.bases[lvl]

    def geometry(self, has_effect):
        """案ごとの配置（出力の px）。"""
        P = self.P
        f = P['frame']
        fw = (f['widthEffect'] if has_effect else f['widthNone']) * W
        fh = (f['heightEffect'] if has_effect else f['heightNone']) * W
        col = f['column']
        fx = (f['left'] + (col - (f['widthEffect'] if has_effect else f['widthNone'])) / 2) * W
        fy = f['top'] * W
        p = P['paper']
        px = p['left'] * W
        pw = p['width'] * W
        py = (p['topEffect'] if has_effect else p['topNone']) * W
        pb = H - p['bottom'] * W
        return dict(frame=(fx, fy, fw, fh), paper=(px, py, pw, pb - py))

    def build(self, key, entry, grade=None):
        no = int(key[1:])
        has_effect = no in self.M['effectCards']
        lvl = 1 if no <= 84 else 2
        g = self.geometry(has_effect)
        b = self.base(lvl)
        s = SS
        out = Image.new('RGBA', (W * s, H * s), (255, 255, 255, 255))
        # 1. 大理石
        out.alpha_composite(b.marble().resize(out.size, Image.LANCZOS))
        # 2. 紙の面（無地）
        px, py, pw, ph = [v * s for v in g['paper']]
        sh = Image.new('RGBA', out.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(sh)
        off = 4 * s
        shadow = (58, 49, 40, 235) if lvl == 1 else (179, 138, 38, 255)
        d.rectangle((px + off, py + off, px + pw + off, py + ph + off), fill=shadow)
        d.rectangle((px, py, px + pw, py + ph), fill=(255, 255, 250, 255) if lvl == 1 else (255, 255, 255, 255))
        if lvl == 2:
            d.rectangle((px, py, px + pw, py + ph), outline=(179, 138, 38, 255), width=3 * s)
        out.alpha_composite(sh)
        # 3. 額（9 分割）と絵
        fx, fy, fw, fh = g['frame']
        self.paste_frame_and_art(out, b, entry, key, g, s)
        # 4. 塊（エネルギー）・結晶（スコア）
        E = self.P['energy']
        blob, _ = b.piece('blob', 'Fm8', 'Fm8', (0.0, 0.0, 0.16, 0.19), target_w=round(E['width'] * W * s))
        out.alpha_composite(blob, dest=(round(E['left'] * W * s), round(E['top'] * W * s)))
        Sc = self.P['score']
        cr, _ = b.piece('crystal', 'Fm1', 'Fm3', (0.78, 0.0, 0.99, 0.21), target_w=round(Sc['width'] * W * s))
        out.alpha_composite(cr, dest=(round(W * s - Sc['right'] * W * s - cr.width), round(Sc['top'] * W * s)))
        # 5. 鍵
        nkeys = self.paste_keys(out, entry, s)
        ox, oy, hw, hh = self.last_hole
        info = dict(effect=has_effect, level=lvl, keys=nkeys,
                    hole=[round((ox + 3 * s) / s, 1), round((oy + 3 * s) / s, 1), round((hw - 6 * s) / s, 1), round((hh - 6 * s) / s, 1)],
                    blob=[round(blob.width / s, 1), round(blob.height / s, 1)],
                    crystal=[round(cr.width / s, 1), round(cr.height / s, 1)],
                    blobC=bodies.body_center(blob, 'blob'), crystalC=bodies.body_center(cr, 'crystal'))
        return finish(out, MEM_SIZE, grade), info

    def paste_frame_and_art(self, out, b, entry, key, g, s):
        fx, fy, fw, fh = g['frame']
        # 額: 原稿の額のうち、輪の部分（影つき）を元の大きさで描いて、必要なら 9 分割
        doc = range_doc(b.src, 'Fm4', 'Fm8')
        bb0 = probe_bbox(b.src, doc, (0.168, 0.02, 0.858, 0.512), thr=8)
        native_w = (bb0[2] - bb0[0]) * PPP * s
        fr = render_box(b.src, doc, bb0, target_w=round(native_w))
        # 影を含む外接 → 不透明な外形の外接
        ob = alpha_bbox(fr, thr=200)
        mx, my = ob[0], ob[1]
        tw, th = round(fw * s) + 2 * mx, round(fh * s) + 2 * my
        h0 = hole_of(fr)
        # 角の大きさ: 穴の縁（台紙の内側）が角の中に入る大きさ
        corner = max(h0[0], h0[1], fr.width - h0[2], fr.height - h0[3]) + 4
        scaled = frame_9slice(fr, tw, th, corner) if (tw, th) != fr.size else fr
        hx0, hy0 = h0[0], h0[1]
        hx1 = tw - (fr.width - h0[2])
        hy1 = th - (fr.height - h0[3])
        # 絵
        art_doc = range_doc(src_card := Source(os.path.join(self.data, 'illustrator', entry['ai'])), 'Im0')
        ab = probe_bbox(src_card, art_doc, (0.2, 0.08, 0.8, 0.48), thr=8)
        art = render_box(src_card, art_doc, ab, target_w=round((ab[2] - ab[0]) * PPP * s * 1.6))
        art = art.crop(dominant_rect(art))
        hole_w, hole_h = hx1 - hx0 + 6 * s, hy1 - hy0 + 6 * s
        cy = self.crop.get(key, {}).get('cy', self.crop.get('default', {}).get('cy', 0.4))
        # 幅に合わせ（cover）、上下を切る
        ratio = hole_w / art.width
        new_h = round(art.height * ratio)
        art2 = art.resize((hole_w, new_h), Image.LANCZOS)
        if new_h > hole_h:
            y0 = round(min(max(cy * new_h - hole_h / 2, 0), new_h - hole_h))
            art2 = art2.crop((0, y0, hole_w, y0 + hole_h))
        else:
            ratio = hole_h / art.height
            art2 = art.resize((round(art.width * ratio), hole_h), Image.LANCZOS)
            x0 = (art2.width - hole_w) // 2
            art2 = art2.crop((x0, 0, x0 + hole_w, hole_h))
        ox = round(fx * s - mx + hx0 - 3 * s)
        oy = round(fy * s - my + hy0 - 3 * s)
        out.alpha_composite(art2, dest=(ox, oy))
        out.alpha_composite(scaled, dest=(round(fx * s - mx), round(fy * s - my)))
        self.last_hole = (ox, oy, hole_w, hole_h)

    def paste_keys(self, out, entry, s):
        K = self.P['keys']
        src = Source(os.path.join(self.data, 'illustrator', entry['ai']))
        i0 = src.names.index('Im0')
        a = src.dos[i0][1]
        doc = src.doc_with(stream=src.range_stream(a, len(src.content)))
        bb = probe_bbox(src, doc, (0.78, 0.17, 1.0, 0.64), thr=8)
        if bb is None:
            return 0
        full = render_box(src, doc, bb, target_h=round((bb[3] - bb[1]) * PPP * s * 4))
        keys = split_keys(full)
        for i, k in enumerate(keys):
            th = round(K['height'] * W * s)
            tw = round(k.width * th / k.height)
            kk = k.resize((tw, th), Image.LANCZOS)
            cx = W * s * (1 - K['right']) - K['width'] * W * s / 2
            top = (K['top'] + i * (K['height'] + K['gap'])) * W * s
            out.alpha_composite(kk, dest=(round(cx - tw / 2), round(top)))
        return len(keys)
