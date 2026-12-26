"""
Generates transparent-PNG saree illustrations into server/public/seed/.
Transparent background = the CSS colour-blend mask only tints the saree, not the background.
Run: python3 scripts/generate_seed_images.py   (needs: pip install pillow)
"""
from PIL import Image, ImageDraw
import math, os

W, H = 600, 800
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'seed')
os.makedirs(OUT, exist_ok=True)

def shade(rgb, f):
    return tuple(max(0, min(255, int(c * f))) for c in rgb)

def saree(name, base, motif):
    S = 2  # draw at 2x then downsample for smooth edges
    img = Image.new('RGBA', (W*S, H*S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    gold = (212, 175, 55, 255)
    # Drape silhouette: a long cloth with a gentle S-curve
    pts_l, pts_r = [], []
    for i in range(0, 101):
        t = i / 100
        y = (60 + t * 680) * S
        sway = math.sin(t * math.pi * 1.6) * 26
        pts_l.append(((120 + sway - t * 20) * S, y))
        pts_r.append(((480 + sway + t * 20) * S, y))
    poly = pts_l + pts_r[::-1]
    mask = Image.new('L', img.size, 0)
    ImageDraw.Draw(mask).polygon(poly, fill=255)

    cloth = Image.new('RGBA', img.size, base + (255,))
    cd = ImageDraw.Draw(cloth)
    # Pleats: vertical bands alternating light/dark give the luminance detail the blend mode keeps
    for x in range(0, W*S, 14*S):
        k = 0.88 + 0.16 * (math.sin(x / (14*S) * 1.3) * 0.5 + 0.5)
        cd.rectangle([x, 0, x + 14*S, H*S], fill=shade(base, k) + (255,))
    # Pallu: top 30% richer with motifs
    cd.rectangle([0, 0, W*S, int(H*S*0.30)], fill=shade(base, 0.78) + (255,))
    for row in range(3):
        for col in range(6):
            cx, cy = (185 + col * 46) * S, (95 + row * 55) * S
            r = 9 * S
            if motif == 'dots':
                cd.ellipse([cx-r, cy-r, cx+r, cy+r], fill=gold)
            elif motif == 'diamond':
                cd.polygon([(cx, cy-r*1.3), (cx+r, cy), (cx, cy+r*1.3), (cx-r, cy)], fill=gold)
            else:
                cd.ellipse([cx-r, cy-r, cx+r, cy+r], outline=gold, width=3*S)
                cd.ellipse([cx-r//3, cy-r//3, cx+r//3, cy+r//3], fill=gold)
    # Zari borders FOLLOW the drape curve (polygons built from the same edge points as the silhouette)
    def band(edge, inset_a, inset_b, fill):
        a = [(x + inset_a * S, y) for x, y in edge]
        b = [(x + inset_b * S, y) for x, y in edge]
        cd.polygon(a + b[::-1], fill=fill)
    dark = shade(base, 0.55) + (255,)
    band(pts_l, 0, 34, dark);   band(pts_l, 34, 40, gold)
    band(pts_r, -34, 0, dark);  band(pts_r, -40, -34, gold)
    cd.rectangle([0, int(H*S*0.92), W*S, H*S], fill=dark)
    cd.rectangle([0, int(H*S*0.915), W*S, int(H*S*0.92)], fill=gold)

    img.paste(cloth, (0, 0), mask)
    img = img.resize((W, H), Image.LANCZOS)
    img.save(os.path.join(OUT, name), optimize=True)
    print('wrote', name)

DESIGNS = [
    ('saree1.png', (150, 28, 48),  'dots'),     # maroon
    ('saree2.png', (24, 110, 82),  'diamond'),  # emerald
    ('saree3.png', (38, 58, 120),  'flower'),   # indigo
    ('saree4.png', (200, 140, 30), 'dots'),     # mustard
    ('saree5.png', (196, 90, 120), 'flower'),   # rose
    ('saree6.png', (20, 120, 128), 'diamond'),  # teal
]
for n, c, m in DESIGNS:
    saree(n, c, m)
