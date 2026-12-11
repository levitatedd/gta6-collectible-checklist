"""Render a crop of the GTADB base map with a leonida-m grid (#60).

Used to derive approximate positions from written directions: identify the
coastline, islands and roads a guide names, then read the coordinates off
the grid. Needs the tiles from `node scripts/fetch-map-tiles.mjs`.

  python3 tools/map-crop.py XMIN YMIN XMAX YMAX ZOOM OUT.png [--grid M] [--pins='x,y,label;...']
"""
import argparse, json, math, os
from PIL import Image, ImageDraw

TILES = os.path.join(os.path.dirname(__file__), '..', '.cache', 'tiles', 'gtadb-day-12a297d7')

def px(x, y, z):
    s = 2 ** z
    return s * (x / 32 + 512), s * (-y / 32 + 512)

def main():
    a = argparse.ArgumentParser()
    a.add_argument('xmin', type=float); a.add_argument('ymin', type=float)
    a.add_argument('xmax', type=float); a.add_argument('ymax', type=float)
    a.add_argument('zoom', type=int); a.add_argument('out')
    a.add_argument('--grid', type=float, default=500)
    a.add_argument('--pins', default='', help='x,y,label;x,y,label')
    o = a.parse_args()
    z = o.zoom
    x0, y0 = px(o.xmin, o.ymax, z); x1, y1 = px(o.xmax, o.ymin, z)
    img = Image.new('RGB', (int(x1 - x0), int(y1 - y0)), (40, 40, 60))
    for tx in range(int(x0 // 256), int(x1 // 256) + 1):
        for ty in range(int(y0 // 256), int(y1 // 256) + 1):
            p = os.path.join(TILES, str(z), f'{z},{ty},{tx}.jpg')
            if os.path.exists(p):
                img.paste(Image.open(p), (int(tx * 256 - x0), int(ty * 256 - y0)))
    d = ImageDraw.Draw(img)
    g = o.grid
    gx = math.ceil(o.xmin / g) * g
    while gx <= o.xmax:
        X = px(gx, 0, z)[0] - x0
        d.line([(X, 0), (X, img.height)], fill=(255, 0, 0), width=1)
        d.text((X + 2, 2), f'{gx:.0f}', fill=(255, 255, 0))
        gx += g
    gy = math.ceil(o.ymin / g) * g
    while gy <= o.ymax:
        Y = px(0, gy, z)[1] - y0
        d.line([(0, Y), (img.width, Y)], fill=(255, 0, 0), width=1)
        d.text((2, Y + 2), f'{gy:.0f}', fill=(255, 255, 0))
        gy += g
    for pin in filter(None, o.pins.split(';')):
        x, y, label = pin.split(',', 2)
        X, Y = px(float(x), float(y), z); X -= x0; Y -= y0
        d.ellipse([X - 4, Y - 4, X + 4, Y + 4], outline=(0, 255, 255), width=2)
        d.text((X + 6, Y - 6), label, fill=(0, 255, 255))
    img.save(o.out)
    print(o.out, img.size)

if __name__ == '__main__':
    main()
