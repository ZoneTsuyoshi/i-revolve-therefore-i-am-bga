"""単純な絵のベクター取り出し（icons.ai のパスをそのままインライン SVG のデータにする。仕様書 012 §13.2、014 §1）。

高さ 18〜22 px に縮める小さいアイコンは、ラスターのスプライトを背景で縮めると線が欠けてギザギザになる。単純な絵（歯車・稲妻・砂時計・手・∞・交換の矢印・山札・
場札・捨て札・足跡＋扉・人格）は平らな塗りと線だけでできているので、icons.ai の描画命令（PyMuPDF の get_drawings）から塗り・線・パスを取り出し、そのまま JS のデータにする。
図案は変えない（座標は原稿のまま。数値は 1 pt = 4 単位、小数 1 桁に丸める）。出力: `src/modules/js/ui/icon-vectors.js`（コミットする生成物）。
"""
import re

import pymupdf

from icons import ICONS, Cutter

# 取り出すキー（絵の矩形は icons.ICONS）。値: 灰色に塗り替える（meeple_gray は黒の人格の塗りだけ灰色にする）など
KEYS = [
    'kind_activated', 'kind_instant', 'kind_turn_start', 'kind_held', 'kind_constant',
    'move_phase', 'icon_foot', 'icon_draw', 'icon_open', 'icon_discard', 'icon_swap',
    'meeple_black',
]
SCALE = 4.0  # 1 pt = 4 単位
GRAY = (150 / 255, 150 / 255, 156 / 255)  # 印刷の灰色の人格（meeple_gray のスプライトの色）


def hexcolor(c):
    return '#%02x%02x%02x' % tuple(max(0, min(255, round(v * 255))) for v in c)


def fmt(v):
    s = ('%.1f' % v).rstrip('0').rstrip('.')
    return '0' if s in ('-0', '') else s


class Pen:
    def __init__(self, ox, oy):
        self.ox, self.oy = ox, oy
        self.cmds = []
        self.last = None

    def pt(self, p):
        return fmt((p.x - self.ox) * SCALE) + ' ' + fmt((p.y - self.oy) * SCALE)

    def move(self, p):
        if self.last is None or abs(self.last.x - p.x) > 1e-3 or abs(self.last.y - p.y) > 1e-3:
            self.cmds.append('M' + self.pt(p))

    def line(self, a, b):
        self.move(a)
        self.cmds.append('L' + self.pt(b))
        self.last = b

    def curve(self, a, c1, c2, b):
        self.move(a)
        self.cmds.append('C' + self.pt(c1) + ' ' + self.pt(c2) + ' ' + self.pt(b))
        self.last = b

    def close(self):
        self.cmds.append('Z')
        self.last = None


def drawing_path(d, ox, oy):
    pen = Pen(ox, oy)
    for it in d['items']:
        op = it[0]
        if op == 'l':
            pen.line(it[1], it[2])
        elif op == 'c':
            pen.curve(it[1], it[2], it[3], it[4])
        elif op == 're':
            r = it[1]
            pen.move(r.tl)
            pen.cmds.append('M%s L%s L%s L%s Z' % (pen.pt(r.tl), pen.pt(r.tr), pen.pt(r.br), pen.pt(r.bl)))
            pen.last = None
        elif op == 'qu':
            q = it[1]
            pen.cmds.append('M%s L%s L%s L%s Z' % (pen.pt(q.ul), pen.pt(q.ur), pen.pt(q.lr), pen.pt(q.ll)))
            pen.last = None
    if d.get('closePath'):
        pen.close()
    return ''.join(pen.cmds)


def extract(cutter, key, gray=False):
    box = ICONS[key]
    r = cutter.rect(box, pad=0.5)
    shapes = []
    for d in cutter.drawings:
        if not r.contains(d['rect']):
            continue
        if d['type'] in ('f', 'fs') and d.get('fill_opacity') not in (None, 1.0):
            continue  # 影などの半透明は使わない
        shapes.append(d)
    if not shapes:
        raise SystemExit(f'{key}: 描画が無い')
    x0 = min(d['rect'].x0 - (d['width'] or 0) / 2 * (d['type'] != 'f') for d in shapes)
    y0 = min(d['rect'].y0 - (d['width'] or 0) / 2 * (d['type'] != 'f') for d in shapes)
    x1 = max(d['rect'].x1 + (d['width'] or 0) / 2 * (d['type'] != 'f') for d in shapes)
    y1 = max(d['rect'].y1 + (d['width'] or 0) / 2 * (d['type'] != 'f') for d in shapes)
    out = []
    for d in shapes:
        path = drawing_path(d, x0, y0)
        if not path:
            continue
        fill = hexcolor(d['fill']) if d['type'] in ('f', 'fs') and d['fill'] else None
        stroke = hexcolor(d['color']) if d['type'] in ('s', 'fs') and d['color'] else None
        if gray and fill == '#000000':
            fill = hexcolor(GRAY)
        item = {'d': path}
        if fill:
            item['f'] = fill
        if stroke:
            item['s'] = stroke
            item['w'] = float(fmt((d['width'] or 1) * SCALE))
            if d.get('lineJoin') == 1:
                item['j'] = 1
            if d.get('lineCap') and d['lineCap'][0] == 1:
                item['c'] = 1
            dashes = d.get('dashes')
            if dashes and dashes.strip() not in ('[] 0', ''):
                m = re.match(r'\[\s*([\d.\s]+)\]', dashes)
                if m:
                    item['a'] = ' '.join(fmt(float(v) * SCALE) for v in m.group(1).split())
        if d.get('even_odd'):
            item['e'] = 1
        out.append(item)
    return {'w': float(fmt((x1 - x0) * SCALE)), 'h': float(fmt((y1 - y0) * SCALE)), 'shapes': out}


def write(data, js_path):
    c = Cutter(data)
    c.drawings = c.page.get_drawings()
    table = {}
    for key in KEYS:
        table[key] = extract(c, key)
    table['meeple_gray'] = extract(c, 'meeple_black', gray=True)
    lines = [
        '// 自動生成。`npm run build:card-faces -- --vectors-js src/modules/js/ui/icon-vectors.js` が icons.ai の描画命令（scripts/card-faces/vectors.py）から書く。手で編集しない。',
        '// 単純な絵（歯車・稲妻・砂時計・手・∞・交換の矢印・山札・場札・捨て札・足跡＋扉・人格）のベクター。座標は原稿のまま（1 pt = 4 単位）。',
        '// 形: { w, h, shapes: [{ d: パス, f: 塗り, s: 線の色, w: 線の太さ, j: 丸い継ぎ目, c: 丸い端, a: 破線, e: 偶奇 }] }',
        '/** @type {Record<string, { w: number, h: number, shapes: { d: string, f?: string, s?: string, w?: number, j?: 1, c?: 1, a?: string, e?: 1 }[] }>} */',
        'export const ICON_VECTORS = {',
    ]
    import json
    for key, v in table.items():
        lines.append(f'    {key}: {json.dumps(v, ensure_ascii=False, separators=(",", ":"))},')
    lines.append('};')
    lines.append('')
    open(js_path, 'w').write('\n'.join(lines))
    return {k: (len(v['shapes']), len(json.dumps(v))) for k, v in table.items()}
