"""目標 7 枚を印刷版と並べた画像 build/card-faces/sheet-objective-compare.png（宝石の欠けの確認用）。
使い方: <venv>/bin/python -I scripts/card-faces/compare-objective.py <data> <out>"""
import sys

from PIL import Image, ImageDraw

D = sys.argv[1].rstrip("/") + "/cards/objective/"
O = sys.argv[2].rstrip("/") + "/"
keys=['O001','O002','O003','O004','O005','O006','O007']
W=420;H=302
sh=Image.new('RGB',(2*W+12,len(keys)*(H+6)+6),(60,60,64))
for i,k in enumerate(keys):
    a=Image.open(D+f'O{i+1}.png').convert('RGBA');b=Image.open(O+k+'.png').convert('RGBA')
    for j,im in enumerate((a,b)):
        t=im.resize((W,H),Image.LANCZOS);sh.paste(t,(6+j*(W+0),6+i*(H+6)),t)
    ImageDraw.Draw(sh).text((10,10+i*(H+6)),k+' 印刷版(左) / 生成(右)',fill='yellow')
sh.save(O+'sheet-objective-compare.png');print(sh.size)
