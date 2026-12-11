"""Match an in-game pause-map screenshot to the GTADB base map (#60).

Finds where a guide's 1920x1080 map screenshot sits on the GTADB tiles by
comparing land/water masks (multi-scale template matching), then reports the
leonida-m position of the screen centre, which is where the game's map cursor
is. Positions computed this way are recorded in tools/screenshot-matches.mjs
as approximate (`area`); the screenshots themselves are never committed.

Needs the tiles (`node scripts/fetch-map-tiles.mjs`), numpy and opencv-python.

  python3 tools/map-register.py SHOT.jpg [SHOT.jpg ...]
  python3 tools/map-register.py --overlay OUT.jpg SHOT.jpg   # draw GTADB edges on the shot to check

Score is the normalised correlation of the land masks (0-1). Matches below
about 0.75 were rejected; every accepted match was checked by eye with
--overlay and against nearby GTADB landmark names.
"""
import argparse, os, numpy as np, cv2

TILES = os.path.join(os.path.dirname(__file__), '..', '.cache', 'tiles', 'gtadb-day-12a297d7', '3')
Z3 = 8  # zoom 3: pixel = 8 * (x / 32 + 512), 4 m per pixel

def mosaic():
    n = 32 * 256
    img = np.zeros((n, n, 3), np.uint8)
    for f in os.listdir(TILES):
        _, ty, tx = f[:-4].split(',')
        img[int(ty) * 256:int(ty) * 256 + 256, int(tx) * 256:int(tx) * 256 + 256] = cv2.imread(os.path.join(TILES, f))
    return img

def landmask(bgr):
    b, g, r = [bgr[..., i].astype(int) for i in range(3)]
    water = (b > r + 35) & (g > r + 20) & (b >= g - 10)
    return (~water).astype(np.float32)

def valid(h, w):
    """Ignore the game's menus, money, prompts, label box and the guide's watermark."""
    v = np.ones((h, w), np.float32)
    v[:100, :] = 0; v[:640, :105] = 0; v[:210, 1620:] = 0; v[790:, 1600:] = 0
    v[970:1075, 700:1220] = 0; v[490:590, 1010:1720] = 0; v[1040:, :] = 0
    return v

def match(world, M, V, scales, mpp):
    f = 4.0 / mpp
    W = cv2.resize(world, None, fx=f, fy=f, interpolation=cv2.INTER_AREA)
    best = None
    for s in scales:
        g = s / mpp
        t = cv2.resize(M, None, fx=g, fy=g, interpolation=cv2.INTER_AREA)
        vm = (cv2.resize(V, None, fx=g, fy=g, interpolation=cv2.INTER_AREA) > 0.99).astype(np.float32)
        if t.shape[0] >= W.shape[0] or t.shape[1] >= W.shape[1]: continue
        r = cv2.matchTemplate(W, t, cv2.TM_CCOEFF_NORMED, mask=vm)
        r[~np.isfinite(r)] = -1
        _, mx, _, loc = cv2.minMaxLoc(r)
        if best is None or mx > best[0]: best = (mx, s, loc)
    mx, s, loc = best
    return mx, s, ((loc[0] + 960 * s / mpp) * mpp / 4, (loc[1] + 540 * s / mpp) * mpp / 4)  # centre in z3 px

def register(world, path):
    S = cv2.resize(cv2.imread(path), (1920, 1080))
    M, V = landmask(S), valid(1080, 1920)
    # Coarse: whole map at 48 m/px. PowerPyx's overview shots are all at about 5.6 m/px.
    _, s0, (cx, cy) = match(world, M, V, [5.3, 5.45, 5.6, 5.75], 48.0)
    # Fine: a window around the coarse hit at 6 m/px.
    half = int(1000 + 960 * s0 / 4 * 1.2)
    x0, y0 = max(int(cx - half), 0), max(int(cy - half), 0)
    crop = world[y0:int(cy + half), x0:int(cx + half)]
    mx, s, (fx, fy) = match(crop, M, V, np.geomspace(s0 * 0.96, s0 * 1.04, 5), max(6.0, s0))
    px, py = fx + x0, fy + y0
    return dict(score=round(float(mx), 3), mpp=round(float(s), 2), x=round((px / Z3 - 512) * 32), y=round(-(py / Z3 - 512) * 32))

def overlay(color, path, r, out):
    S = cv2.resize(cv2.imread(path), (1920, 1080))
    cx, cy = Z3 * (r['x'] / 32 + 512), Z3 * (-r['y'] / 32 + 512)
    k = r['mpp'] / 4
    A = np.float32([[k, 0, cx - 960 * k], [0, k, cy - 540 * k]])
    warped = cv2.warpAffine(color, A, (1920, 1080), flags=cv2.WARP_INVERSE_MAP | cv2.INTER_LINEAR)
    e = cv2.Canny(cv2.cvtColor(warped, cv2.COLOR_BGR2GRAY), 40, 120)
    S[e > 0] = (0, 0, 255)
    cv2.circle(S, (960, 540), 10, (0, 255, 255), 2)
    cv2.imwrite(out, cv2.resize(S, (960, 540)))

if __name__ == '__main__':
    a = argparse.ArgumentParser()
    a.add_argument('shots', nargs='+'); a.add_argument('--overlay')
    o = a.parse_args()
    color = mosaic()
    world = landmask(color); world[color.sum(2) == 0] = 0
    for p in o.shots:
        r = register(world, p)
        print(p, r, flush=True)
        if o.overlay: overlay(color, p, r, o.overlay)
