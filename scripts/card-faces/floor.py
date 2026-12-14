"""床カード 12 枚の文字なしの面（仕様書 012 §5）。

上半分（扉の絵と I / II）は原稿の描画のまま。下半分は、原稿の大理石の上にパネルを作り直す
（アイコン・数字・部屋名は画面で重ねる。印刷の下半分の絵は使わない）。
Lv2 の 4 枚は右端に周遊ボーナスの欄の地を足す。
"""
import os

from PIL import Image, ImageDraw

from compose import LAND_SIZE, PPP, SS, finish, over, white_overlay
from pdfio import CENTER, Source, data_dir, trim_clip
from redactive import layout


def build(key, entry, lay, data=None, grade=None):
    data = data or data_dir()
    F = lay['floor']
    W, H = LAND_SIZE
    src = Source(os.path.join(data, 'illustrator', entry['ai']))
    clip = trim_clip(*CENTER)
    ppp = PPP * SS
    k = SS * W / (W * 1.0)  # 作業の倍率（出力に対する）
    s = (round(ppp * 249.45) / W)  # 作業画像の幅 / 出力の幅
    final = src.render(clip, ppp, rot=entry['rot'], alpha=True)
    w2, h2 = final.size
    s = w2 / W
    # 下半分の大理石（最初の Do = 地）
    st, en = src.dos[0][0], src.dos[0][1]
    marble = src.render(clip, ppp, doc=src.doc_with(stream=src.range_stream(0, en)), rot=entry['rot'], alpha=True)
    y0 = int(F['splitY'] * s)
    out = final.copy()
    out.paste(marble.crop((0, y0, w2, h2)), (0, y0))
    # パネル
    P = F['panel']
    lv2 = key in F['lv2Keys']
    px0 = round(P['left'] * W * s)
    px1 = w2 - round(P['right'] * W * s)
    ph = round(P['height'] * W * s)
    py1 = h2 - round(P['bottom'] * W * s)
    py0 = py1 - ph
    r = P['radius'] * W * s
    body_right = px1 if not lv2 else w2 - round(F['lv2BodyRight'] * W * s)
    body = white_overlay((body_right - px0, ph), P['white'], radii=(0, 0, 0 if lv2 else r, r))
    over(out, body, (px0, py0))
    if lv2:
        C = F['column']
        cw = px1 - body_right
        col = Image.new('RGBA', (cw, ph), tuple(C['color']) + (255,))
        d = ImageDraw.Draw(col)
        lw = max(1, round(C['lineWidth'] * W * s))
        d.rectangle((0, 0, lw - 1, ph), fill=tuple(C['line']) + (255,))
        mask = white_overlay((cw, ph), 1.0, radii=(0, 0, r, 0)).getchannel('A')
        col.putalpha(mask)
        over(out, col, (body_right, py0))
    return finish(out, LAND_SIZE, grade)
