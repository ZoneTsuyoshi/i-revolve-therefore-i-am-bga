"""消したはずの日本語の残りかすの検査（仕様書 012 §3.2、§14.4）。

(1) 原稿の redaction 後に、カードの範囲のライブテキストに日本語（ひらがな・カタカナ・漢字）が残っていないこと
(2) 出来上がった面の、消した範囲に「字のような暗い塊」が残っていないこと（地・枠・パネルの線は字の大きさの塊でない）
面の消し方（redaction・地の復元・単色の塗り直し）が効いているかを、毎回測る。違反があれば面を作った時点で失敗にする。
"""
import re
from collections import deque

import numpy as np
from PIL import Image

from pdfio import trim_clip, CENTER

CJK = re.compile(r'[぀-ヿ㐀-鿿]')


def live_text_residue(doc):
    """redaction 後のドキュメントで、カードの範囲に残る日本語のライブテキスト。"""
    clip = trim_clip(*CENTER)
    t = doc[0].get_text('text', clip=clip)
    return sorted(set(CJK.findall(t)))


def glyph_like_components(im, rects, scale=1.0, dark=70, min_area=80, size=(12, 90), fill=0.25):
    """矩形（出力の px）の中の、字のような暗い塊の数。im は RGBA（出力の大きさ）。"""
    a = np.asarray(im.convert('RGBA'))
    lum = a[..., :3].astype(float).mean(-1)
    dark_mask = (lum < dark) & (a[..., 3] > 128)
    count = 0
    found = []
    for x0, y0, x1, y1 in rects:
        m = 4  # 縁は地・枠の線と接するので除く
        sub = dark_mask[int(y0) + m:int(y1) - m, int(x0) + m:int(x1) - m]
        h, w = sub.shape
        seen = np.zeros_like(sub, bool)
        for y in range(h):
            for x in range(w):
                if sub[y, x] and not seen[y, x]:
                    q = deque([(y, x)])
                    seen[y, x] = True
                    ys, xs = [y], [x]
                    while q:
                        cy, cx = q.popleft()
                        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                            ny, nx = cy + dy, cx + dx
                            if 0 <= ny < h and 0 <= nx < w and sub[ny, nx] and not seen[ny, nx]:
                                seen[ny, nx] = True
                                q.append((ny, nx))
                                ys.append(ny)
                                xs.append(nx)
                    bw, bh = max(xs) - min(xs) + 1, max(ys) - min(ys) + 1
                    area = len(xs)
                    if area >= min_area and size[0] <= bw <= size[1] and size[0] <= bh <= size[1] and area / (bw * bh) >= fill:
                        count += 1
                        found.append((int(x0) + m + min(xs), int(y0) + m + min(ys), bw, bh))
    return count, found
