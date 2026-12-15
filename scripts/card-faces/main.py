"""文字なしのカード面の生成（仕様書 012）。使い方は --help。"""
import argparse
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import mapping  # noqa: E402

import json  # noqa: E402
import time  # noqa: E402
from concurrent.futures import ProcessPoolExecutor  # noqa: E402

KINDS = ['memory', 'floor', 'ego', 'enhanced', 'objective', 'spirit', 'erev']


def parse():
    ap = argparse.ArgumentParser(description='原稿から文字なしのカード面を作る（仕様書 012）')
    ap.add_argument('--data', required=True)
    ap.add_argument('--out', required=True)
    ap.add_argument('--map', action='store_true', help='原稿とカードの対応表を作り直す（照合）')
    ap.add_argument('--only', help=f'種類で絞る（カンマ区切り: {",".join(KINDS)}、icons、sheet）')
    ap.add_argument('--verify', action='store_true', help='原稿とカードの対応表が、今の照合と一致するか検査する（全原稿を照合し直すので数分かかる）')
    ap.add_argument('--keys', help='カードのキーで絞る（カンマ区切り。例 M036,M090）')
    ap.add_argument('--sheet', action='store_true', help='一覧画像（文字なし）だけ作り直す')
    ap.add_argument('--vectors-js', help='単純なアイコンのベクター（icons.ai のパス）を、この JS に書く（ほかは作らない）')
    return ap.parse_args()


def build_one(args):
    """1 枚を作って out に書く。返り値: (key, 計測値 or None, 秒)。子プロセスで動く。"""
    kind, key, entry, data, out = args
    os.environ['IR_DATA_DIR'] = data
    t0 = time.time()
    import redactive
    lay = redactive.layout()
    info = None
    # 色の合わせ（仕様書 012 §3.5）: 描画と印刷版の平らな画素で、チャンネルごとのゲイン・下駄を最小二乗で求める
    import colors
    from pdfio import Source
    src = Source(os.path.join(data, 'illustrator', entry['ai']))
    size = (722, 1006) if kind == 'memory' else (1007, 723)
    exclude = []
    if kind in ('ego', 'enhanced', 'objective', 'spirit', 'erev'):
        exclude = redactive.rects_for(kind, key, lay)
    elif kind == 'floor':
        exclude = [(0, lay['floor']['splitY'], size[0], size[1])]
    g, o, resid, npx = colors.fit_for(src, entry['rot'], os.path.join(data, mapping.kinds()[kind]['png'][key]), size, exclude)
    grade = None if resid != resid else (g, o)
    color = dict(gain=[round(float(v), 3) for v in g], offset=[round(float(v), 1) for v in o], resid=None if resid != resid else round(resid, 2), pixels=npx)
    del src
    if kind == 'memory':
        import memory
        im, info = memory.MemoryBuilder(lay, data).build(key, entry, grade)
    elif kind == 'floor':
        import floor
        im = floor.build(key, entry, lay, data, grade)
    else:
        gpath = os.path.join(out, '_objective-ground.png') if kind == 'objective' else None
        im, info = redactive.build(kind, key, entry, lay, data, grade, gpath)
        limit = lay['residue']['glyphLikeMax'][kind]
        errs = []
        if info['liveText']:
            errs.append(f'日本語のライブテキストが残っている: {"".join(info["liveText"])}')
        if info['glyphLike'] > limit:
            errs.append(f'字のような暗い塊が {info["glyphLike"]} 個残っている（許容 {limit}）: {info["glyphAt"]}')
        if errs:
            raise RuntimeError(f'{key}: ' + ' / '.join(errs))
        info = None
    im.save(os.path.join(out, f'{key}.png'), optimize=True)
    if info is None:
        info = {}
    info = dict(info)
    info['_color'] = color
    return key, info, time.time() - t0


def generate(a, only, keys):
    table = mapping.load_map()
    kinds_ = [k for k in KINDS if (not only or k in only)]
    jobs = []
    for kind in kinds_:
        for key, entry in sorted(table[kind].items()):
            if keys and key not in keys:
                continue
            jobs.append((kind, key, entry, a.data, a.out))
    print(f'{len(jobs)} 枚を作る')
    if any(j[0] == 'objective' for j in jobs):
        import redactive
        redactive.objective_ground(a.data, table, redactive.layout(), os.path.join(a.out, '_objective-ground.png'))
        print('  目標の地（7 枚の最頻値）を作った')
    measured_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data', 'measured.json')
    measured = json.load(open(measured_path, encoding='utf-8')) if os.path.exists(measured_path) else {}
    with ProcessPoolExecutor() as ex:
        resid = {}
        for (kind, _k, _e, _d, _o), (key, info, sec) in zip(jobs, ex.map(build_one, jobs)):
            color = info.pop('_color')
            r = color['resid']
            resid.setdefault(kind, []).append((r, key, color))
            print(f'  {key} {sec:.1f}s 色の残差 {r}')
            if kind == 'memory':
                measured[key] = {k: v for k, v in info.items() if k in ('effect', 'level', 'keys', 'hole', 'blob', 'crystal', 'blobC', 'crystalC')}
    print('色の合わせの残差（平均絶対。/256。合格は 3 以下。仕様書 012 §3.5）:')
    for kind, lst in resid.items():
        vals = [r for r, _, _ in lst if r is not None]
        skipped = [k for r, k, _ in lst if r is None]
        worst = max(vals) if vals else None
        print(f'  {kind}: 最大 {worst} 平均 {round(sum(vals) / len(vals), 2) if vals else None}'
              + (f' / 色合わせなし（平らな画素が少ない）: {",".join(skipped)}' if skipped else ''))
    with open(measured_path, 'w', encoding='utf-8') as f:
        json.dump(measured, f, ensure_ascii=False, indent=1, sort_keys=True)
        f.write('\n')


def main():
    a = parse()
    if a.vectors_js:
        import vectors
        for k, (n, size) in vectors.write(a.data, a.vectors_js).items():
            print(f'{k}: 図形 {n}、{size} 文字')
        return
    os.environ['IR_DATA_DIR'] = a.data
    only = a.only.split(',') if a.only else None
    if a.sheet and not only:
        only = ['sheet']
    if a.verify:
        table, problems = mapping.build_map(a.data, only=only if only and 'sheet' not in only else None)
        old = mapping.load_map()
        diffs = []
        for kind, t in table.items():
            for key, e in t.items():
                o = old.get(kind, {}).get(key)
                if not o or (o['ai'], o['rot']) != (e['ai'], e['rot']):
                    diffs.append(f'{key}: 表 {o and (o["ai"], o["rot"])} / 照合 {(e["ai"], e["rot"])}')
        for x in problems + diffs:
            print('問題:', x)
        if problems or diffs:
            sys.exit(1)
        print('対応表は今の照合と一致した')
        return
    if a.map:
        table, problems = mapping.build_map(a.data, only=only)
        for p in problems:
            print('問題:', p)
        if problems:
            sys.exit(1)
        old = mapping.load_map() if os.path.exists(mapping.MAP_PATH) else {}
        old.update(table)
        mapping.save_map(old)
        print('対応表を書いた:', mapping.MAP_PATH)
        return
    keys = set(a.keys.split(',')) if a.keys else None
    os.makedirs(a.out, exist_ok=True)
    if not only or any(k in only for k in KINDS):
        generate(a, [k for k in only if k in KINDS] if only else None, keys)
    if not only or 'icons' in only:
        import icons
        done, problems = icons.cut_all(a.data, os.path.join(a.out, 'icons'))
        import redactive
        done['tile_enhanced_ego'] = icons.cut_enhanced_tile(a.data, os.path.join(a.out, 'icons'), mapping.load_map(), redactive.layout())
        print(f'アイコン {len(done)} 個を切り出した')
        for p in problems:
            print('問題:', p)
        if problems:
            sys.exit(1)
        icons.icon_sheet(os.path.join(a.out, 'icons'), os.path.join(a.out, 'sheet-icons.png'))
        # 結晶・塊のアイコンの本体の中心（仕様書 015 §3）。measured.json の _icons に書く
        import bodies
        mp = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data', 'measured.json')
        meas = json.load(open(mp, encoding='utf-8'))
        meas['_icons'] = bodies.icon_centers(os.path.join(a.out, 'icons'))
        # 床の面の想い出カードの置き場（扉の台座。015 §1.2）。12 枚から測る
        meas['_slot'] = bodies.measure_slot(a.out)
        with open(mp, 'w', encoding='utf-8') as f:
            json.dump(meas, f, ensure_ascii=False, indent=1, sort_keys=True)
            f.write('\n')
    if not only or 'sheet' in only or a.sheet:
        import sheets
        mem = [f'M{n:03d}' for n in range(1, 100)]
        sets = [(f'memory-{i + 1}', mem[i * 33:(i + 1) * 33], 11, 200) for i in range(3)]
        sets += [('floor', [f'F{n:02d}' for n in range(1, 13)], 4, 330),
                 ('ego', [f'I{n:02d}' for n in range(1, 9)] + [f'E{n:02d}' for n in range(1, 6)], 4, 330),
                 ('objective', [f'O{n:03d}' for n in range(1, 8)], 4, 330),
                 ('spirit', ['R1A', 'R1B', 'R1C', 'R2', 'R3A', 'R3B', 'R3C', 'R4', 'R5', 'Erev'], 4, 330)]
        for p in sheets.all_sheets(a.out, sets):
            print('一覧画像:', p)


if __name__ == '__main__':
    main()
