"""EB Garamond（SIL OFL 1.1）の可変書体から、静的な太さ・英字だけの woff2 を作って src/fonts/ に書く（仕様書 015 §5.3）。

入力: Google Fonts の EBGaramond[wght].ttf と OFL.txt（Git 管理外。build/fonts/dl-ebgaramond/）。
出力: src/fonts/eb-garamond.woff2（400）、eb-garamond-bold.woff2（700）、eb-garamond-heavy.woff2（800。床の名前用）、OFL.txt。
BGA の決まり: ファイル名に空白・特殊文字を使わない。font-family は拡張子を除き - を空白にした名前（'eb garamond'）、-bold は font-weight: bold。
heavy は別の family 名（'eb garamond heavy'）で、太さ 800 を焼き込んである（font-weight は normal のまま使う）。
"""
import argparse
import os
import shutil

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

# 英字（Basic Latin・Latin-1）と、面で使う記号（− × ≥ ≤ ’ – — … ·）
UNICODES = list(range(0x20, 0x7F)) + list(range(0xA0, 0x100)) + [0x2212, 0xD7, 0x2265, 0x2264, 0x2019, 0x2013, 0x2014, 0x2026, 0xB7]
FEATURES = ['kern', 'liga', 'lnum', 'tnum', 'onum', 'pnum', 'case']
OUTPUTS = [('eb-garamond.woff2', 400), ('eb-garamond-bold.woff2', 700), ('eb-garamond-heavy.woff2', 800)]


def make(src, weight, out):
    font = TTFont(src)
    inst = instancer.instantiateVariableFont(font, {'wght': weight})
    opts = subset.Options()
    opts.layout_features = FEATURES
    opts.flavor = 'woff2'
    opts.name_IDs = [1, 2, 3, 4, 6, 13, 14]
    opts.notdef_outline = True
    sub = subset.Subsetter(opts)
    sub.populate(unicodes=UNICODES)
    sub.subset(inst)
    inst.flavor = 'woff2'
    inst.save(out)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--src', required=True, help='EBGaramond-wght.ttf と OFL.txt のあるフォルダ')
    ap.add_argument('--out', required=True, help='出力先（src/fonts）')
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    ttf = os.path.join(a.src, 'EBGaramond-wght.ttf')
    for name, weight in OUTPUTS:
        path = os.path.join(a.out, name)
        make(ttf, weight, path)
        print(f'{name}: {os.path.getsize(path)} バイト（太さ {weight}）')
    shutil.copyfile(os.path.join(a.src, 'OFL.txt'), os.path.join(a.out, 'OFL.txt'))
    print('OFL.txt を添えた')


if __name__ == '__main__':
    main()
