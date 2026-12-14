"""原稿（.ai = PDF 互換）の読み込み・描画・層の分離・文字の消去（仕様書 012 §3）。

画像生成・画像編集の AI は使わない。描画（PyMuPDF）・切り出し・拡大縮小・移動・redaction だけ。
"""
import os
import re

import numpy as np
import pymupdf
from PIL import Image

pymupdf.TOOLS.mupdf_display_errors(False)

PT_PER_MM = 72 / 25.4
CARD_W_PT = 63 * PT_PER_MM  # 178.58
CARD_H_PT = 88 * PT_PER_MM  # 249.45
PAINT_RE = re.compile(rb'(?<![^\s])(?:f\*?|F|S|s|B\*?|b\*?|sh)(?=\s|$)')
BT_RE = re.compile(rb'(?<![^\s])BT(?=\s|$)')
DO_RE = re.compile(rb'/((?:Fm|Im)\d+) Do')


def data_dir():
    """data/ の場所。環境変数 IR_DATA_DIR か、main の作業ツリーの data/。"""
    if os.environ.get('IR_DATA_DIR'):
        return os.environ['IR_DATA_DIR']
    here = os.path.dirname(os.path.abspath(__file__))
    root = os.environ.get('IR_ROOT') or os.path.abspath(os.path.join(here, '..', '..'))
    return os.path.join(root, 'data')


def open_ai(path):
    return pymupdf.open(path, filetype='pdf')


class Source:
    """1 つの原稿。内容ストリームを取り出し、Do の一部だけ残して描ける。"""

    def __init__(self, path):
        self.path = path
        self.doc = open_ai(path)
        self.page = self.doc[0]
        self.content = self.page.read_contents()
        self.dos = [(m.start(), m.end(), m.group(1).decode()) for m in DO_RE.finditer(self.content)]
        self.names = [n for _, _, n in self.dos]

    def stream_with(self, keep):
        """keep（名前の集合）以外の Do を取り除いた内容ストリーム。"""
        out = bytearray()
        pos = 0
        for s, e, n in self.dos:
            out += self.content[pos:s]
            if n in keep:
                out += self.content[s:e]
            pos = e
        out += self.content[pos:]
        return bytes(out)

    def range_stream(self, a, b):
        """内容ストリームのうち、位置 [a, b) の描画だけを残す（範囲の外は描画の命令を n に置き換える。
        グラフィックス状態（cm・クリップ・q/Q）はそのまま残るので、範囲内の図形は元の位置・形で描かれる）。"""
        def dis(chunk):
            chunk = PAINT_RE.sub(b'n', chunk)
            chunk = DO_RE.sub(b'', chunk)
            return BT_RE.sub(b'BT 3 Tr', chunk)
        return dis(self.content[:a]) + self.content[a:b].replace(b'\n', b'\n') + dis(self.content[b:])

    def doc_with(self, keep=None, stream=None):
        """keep の Do だけ残した別のドキュメント（元は変えない）。"""
        d = open_ai(self.path)
        p = d[0]
        xrefs = p.get_contents()
        data = stream if stream is not None else (self.content if keep is None else self.stream_with(keep))
        d.update_stream(xrefs[0], data)
        for x in xrefs[1:]:
            d.update_stream(x, b' ')
        return d

    def seg_bounds(self, first, last=None):
        """Do の名前 first の直前から、名前 last（省略時は first）の Do の終わりまで。"""
        names = self.names
        i = names.index(first)
        j = names.index(last or first)
        a = self.dos[i - 1][1] if i > 0 else 0
        return a, self.dos[j][1]

    def render(self, clip, ppp, keep=None, rot=0, alpha=True, doc=None):
        """clip（ページの pt）を ppp（画素/pt）で描く。rot は反時計回りの度数（PIL）。"""
        d = doc or self.doc_with(keep)
        pm = d[0].get_pixmap(matrix=pymupdf.Matrix(ppp, ppp), clip=pymupdf.Rect(*clip), alpha=alpha)
        im = Image.frombytes('RGBA' if alpha else 'RGB', (pm.width, pm.height), pm.samples)
        if rot:
            im = im.rotate(rot, expand=True)
        return im


def trim_clip(cx, cy, landscape=False):
    """仕上がりの範囲（ページの pt）。原稿のページでは、横長のカードも縦長に置かれている（回して描く）。"""
    w, h = CARD_W_PT, CARD_H_PT
    return (cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2)


CENTER = (297.6, 421.0)  # 原稿ページでのカードの仕上がりの中心（照合で確かめた値）


def card_rect_to_page(rect_px, size, rot, center=CENTER):
    """出力画像（size = (幅, 高さ) px）の矩形を、原稿ページの pt の矩形に直す。rot は描画の回転（0 / 90 / -90）。"""
    clip = trim_clip(*center)
    w_px, h_px = size
    x0, y0, x1, y1 = rect_px
    if rot == 0:
        k = CARD_W_PT / w_px
        return (clip[0] + x0 * k, clip[1] + y0 * k, clip[0] + x1 * k, clip[1] + y1 * k)
    k = CARD_H_PT / w_px  # 横長: 幅 px がカードの長辺（pt）
    if rot == 90:
        # カード x = ページ y、カード y = (ページ幅 - ページ x)
        return (clip[0] + CARD_W_PT - y1 * k, clip[1] + x0 * k, clip[0] + CARD_W_PT - y0 * k, clip[1] + x1 * k)
    # rot == -90: カード x = (ページ高さ - ページ y)、カード y = ページ x
    return (clip[0] + y0 * k, clip[1] + CARD_H_PT - x1 * k, clip[0] + y1 * k, clip[1] + CARD_H_PT - x0 * k)


def enclosed_dos(src, page_rects, margin=14.0, ppp=1.0):
    """矩形の中にだけ描かれる Do（フォームや画像）の名前。redaction で消せない（画像・影・ぼかしなど）残りかす用。
    1 つの Do だけを描いて、矩形の外（余白の輪）に描かれていなければ「矩形の中に収まる」とみなす。"""
    out = []
    for i, (st, en, n) in enumerate(src.dos):
        doc = src.doc_with(stream=src.range_stream(st, en))
        for pr in page_rects:
            big = pymupdf.Rect(pr) + (-margin, -margin, margin, margin)
            pm = doc[0].get_pixmap(matrix=pymupdf.Matrix(ppp, ppp), clip=big, alpha=True)
            a = np.frombuffer(pm.samples, np.uint8).reshape(pm.height, pm.width, 4)[:, :, 3] > 6
            if not a.any():
                continue
            m = int(margin * ppp)
            inner = np.zeros_like(a)
            inner[m:-m, m:-m] = True
            if not (a & ~inner).any():
                out.append(n)
                break
        doc.close()
    return out


def redacted_doc(src, rects_px, size, rot, covered_only=True, text=True, keep_stream=None, drop_enclosed=True, graphics=None):
    """カードの矩形（px）の範囲の文字・小さな図形を消した別のドキュメント（redaction。仕様書 012 §3.2）。
    covered_only=True は「矩形に完全に覆われた図形だけ」消す（枠・地・パネルは消えない）。
    drop_enclosed=True は、矩形の中にだけ描かれる Do（画像・フォーム）も取り除く。"""
    page_rects = [pymupdf.Rect(*card_rect_to_page(r, size, rot)) for r in rects_px]
    stream = keep_stream
    if drop_enclosed:
        drop = set(enclosed_dos(src, page_rects))
        stream = src.stream_with({n for n in src.names if n not in drop})
    d = src.doc_with(stream=stream) if stream is not None else src.doc_with(None)
    p = d[0]
    for pr in page_rects:
        p.add_redact_annot(pr, fill=False)
    p.apply_redactions(images=0, graphics=(graphics if graphics is not None else (1 if covered_only else 2)), text=0 if text else 1)  # 0 = 文字を消す、1 = 残す（PyMuPDF の定数）
    return d


def range_doc(src, first, last=None):
    """名前 first の Do の直前から last の Do の終わりまでの描画だけを残したドキュメント。"""
    a, b = src.seg_bounds(first, last)
    return src.doc_with(stream=src.range_stream(a, b))


def probe_bbox(src, doc, box_frac, ppp=4.0, thr=8):
    """カード全体に対する割合 box_frac=(x0,y0,x1,y1) の範囲で、描かれた範囲（alpha > thr）の外接をページの pt で返す。"""
    clip = trim_clip(*CENTER)
    cw, ch = clip[2] - clip[0], clip[3] - clip[1]
    sub = (clip[0] + box_frac[0] * cw, clip[1] + box_frac[1] * ch, clip[0] + box_frac[2] * cw, clip[1] + box_frac[3] * ch)
    pm = doc[0].get_pixmap(matrix=pymupdf.Matrix(ppp, ppp), clip=pymupdf.Rect(*sub), alpha=True)
    a = np.frombuffer(pm.samples, np.uint8).reshape(pm.height, pm.width, 4)[:, :, 3]
    ys, xs = np.nonzero(a > thr)
    if len(xs) == 0:
        return None
    return (sub[0] + xs.min() / ppp, sub[1] + ys.min() / ppp, sub[0] + (xs.max() + 1) / ppp, sub[1] + (ys.max() + 1) / ppp)


def render_box(src, doc, bbox_pt, target_w=None, target_h=None, thr=0):
    """ページの pt の矩形を、指定の画素の幅（または高さ）に収まるよう描く（ベクターは大きさに応じて描き直す）。"""
    w = bbox_pt[2] - bbox_pt[0]
    h = bbox_pt[3] - bbox_pt[1]
    ppp = (target_w / w) if target_w else (target_h / h)
    pm = doc[0].get_pixmap(matrix=pymupdf.Matrix(ppp, ppp), clip=pymupdf.Rect(*bbox_pt), alpha=True)
    return Image.frombytes('RGBA', (pm.width, pm.height), pm.samples)
