#!/usr/bin/env python3
"""Banery promocji portfela (dist/assets/promocje/<motyw>.png) dla Discorda i aktualności.

Każde wydarzenie ma swój klimat: śnieg (Zima), śnieg i bombki (Święta), procenty (Black Friday), cyfrowe % (Cyber
Monday), nietoperze (Halloween), pisanki (Wielkanoc), słońce (Lato), konfetti (Nowy Rok). Bez gwiazdek. Losowość
z ustalonym ziarnem, więc obraz jest za każdym razem taki sam.
Uruchom: python3 scripts/promo_banners.py
"""
import math
import random
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont

OUT = Path(__file__).resolve().parents[1] / 'dist/assets/promocje'
W, H = 1200, 400
FONT = '/usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf'
FONT_LIGHT = '/usr/share/fonts/truetype/google-fonts/Poppins-Medium.ttf'

THEMES = {
    'zima': ('ZIMA', 0xC5ECFF, 0x9DA8FF, 'snow', 'Za oknem mróz, a portfel się grzeje'),
    'swieta': ('ŚWIĘTA', 0xFFB38D, 0x89E5B0, 'xmas', 'Pod choinką większy portfel'),
    'black-friday': ('BLACK FRIDAY', 0xFF777C, 0xFFBC61, 'percent', 'Ceny stoją, a portfel rośnie'),
    'cyber-monday': ('CYBER MONDAY', 0x9CF2FF, 0xE0B5FF, 'cyber', 'Promocja z prędkością światła'),
    'halloween': ('HALLOWEEN', 0xFFC272, 0xD598FF, 'bats', 'Cukierek? Większy portfel!'),
    'wielkanoc': ('WIELKANOC', 0xFFF094, 0xEEB4FF, 'eggs', 'Jajko z niespodzianką'),
    'lato': ('LATO', 0xFFE98B, 0x89E5B0, 'sun', 'Słońce, plaża i większy portfel'),
    'nowy-rok': ('NOWY ROK', 0xFFF08C, 0xFFA94D, 'confetti', 'Zacznij rok z hukiem'),
    'walentynki': ('WALENTYNKI', 0xFF8FB1, 0xFF5D8F, 'hearts', 'Portfel też dostaje serduszko'),
    'majowka': ('MAJÓWKA', 0xFFE1E1, 0xFF5D5D, 'majowka', 'Grill, słońce i większy portfel'),
    'dzien-dziecka': ('DZIEŃ DZIECKA', 0xFFD36B, 0x7FD6FF, 'balloons', 'Dziś każdy dostaje więcej'),
    'powrot-do-szkoly': ('POWRÓT DO SZKOŁY', 0x9CF2FF, 0xFFD36B, 'school', 'Portfel wraca silniejszy'),
    'mikolajki': ('MIKOŁAJKI', 0xFF6B6B, 0xFFF4D6, 'gifts', 'Mikołaj zajrzał do portfela'),
}


def rgb(c, a=255):
    return ((c >> 16) & 255, (c >> 8) & 255, c & 255, a)


def mix(a, b, t):
    return tuple(round(a[i] * (1 - t) + b[i] * t) for i in range(4))


def snowflake(d, x, y, s, color, width):
    for i in range(6):
        a = i * math.pi / 3
        d.line((x, y, x + math.cos(a) * s, y + math.sin(a) * s), fill=color, width=width)
        bx, by = x + math.cos(a) * s * .6, y + math.sin(a) * s * .6
        for side in (-.8, .8):
            d.line((bx, by, bx + math.cos(a + side) * s * .3, by + math.sin(a + side) * s * .3), fill=color, width=width)


def percent(d, x, y, s, color, font_path):
    font = ImageFont.truetype(font_path, int(s))
    d.text((x, y), '%', font=font, fill=color, anchor='mm')


def bat(d, x, y, s, color):
    pts = [(0, .1), (-.25, -.3), (-.6, -.1), (-.42, .05), (-.36, .2), (-.2, .08), (0, .28), (.2, .08), (.36, .2), (.42, .05), (.6, -.1), (.25, -.3)]
    d.polygon([(x + px * s, y + py * s) for px, py in pts], fill=color)


def egg(d, x, y, s, color):
    d.ellipse((x - s * .36, y - s * .48, x + s * .36, y + s * .48), fill=color)
    pts = [(x - s * .34 + i * s * .136, y - (0 if i % 2 else s * .09)) for i in range(6)]
    d.line(pts, fill=(255, 255, 255, 200), width=max(2, int(s / 10)))


def layer(theme, rnd, a, b):
    img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    kind = THEMES[theme][3]
    for _ in range(70):
        x, y = rnd.uniform(0, W), rnd.uniform(0, H)
        far = x < W * .55  # keep the title side calmer
        alpha = rnd.randint(50, 120) if far else rnd.randint(110, 220)
        color = mix(a, b, rnd.random())[:3] + (alpha,)
        s = rnd.uniform(8, 26) * (0.7 if far else 1.2)
        if kind in ('snow', 'xmas'):
            if kind == 'xmas' and rnd.random() < .25:
                c = rnd.choice([(255, 107, 107), (95, 217, 139), (255, 212, 94)]) + (alpha,)
                d.ellipse((x - s * .4, y - s * .4, x + s * .4, y + s * .4), fill=c)
            else:
                snowflake(d, x, y, s, (235, 246, 255, alpha), max(2, int(s / 9)))
        elif kind == 'percent':
            percent(d, x, y, s * 1.6, color, FONT)
        elif kind == 'cyber':
            percent(d, x, y, s * 1.3, color, FONT) if rnd.random() < .4 else d.text((x, y), rnd.choice('01'), font=ImageFont.truetype(FONT, int(s * 1.2)), fill=color, anchor='mm')
        elif kind == 'bats':
            bat(d, x, y, s * 2.2, (24, 12, 34, min(255, alpha + 40))) if rnd.random() < .5 else d.ellipse((x - 3, y - 3, x + 3, y + 3), fill=(255, 154, 60, alpha))
        elif kind == 'eggs':
            egg(d, x, y, s * 1.6, color) if rnd.random() < .5 else d.ellipse((x - s * .18, y - s * .38, x + s * .18, y + s * .38), fill=(255, 179, 199, alpha))
        elif kind == 'sun':
            r = s * 1.4
            d.ellipse((x - r, y - r, x + r, y + r), fill=color[:3] + (alpha // 3,))
        elif kind == 'hearts':
            k = s * .9
            c = rnd.choice([(255, 143, 177), (255, 93, 143), (255, 194, 212)]) + (alpha,)
            d.ellipse((x - k, y - k * .6, x, y + k * .2), fill=c); d.ellipse((x, y - k * .6, x + k, y + k * .2), fill=c)
            d.polygon([(x - k * .95, y - k * .05), (x + k * .95, y - k * .05), (x, y + k)], fill=c)
        elif kind == 'majowka':
            ang = rnd.uniform(0, math.pi); w, h = s * .7, s * .28
            c = rnd.choice([(255, 255, 255), (255, 75, 75)]) + (alpha,)
            d.polygon([(x + px * math.cos(ang) - py * math.sin(ang), y + px * math.sin(ang) + py * math.cos(ang)) for px, py in [(-w, -h), (w, -h), (w, h), (-w, h)]], fill=c)
        elif kind == 'balloons':
            r = s * .9
            c = rnd.choice([(255, 211, 107), (127, 214, 255), (255, 143, 177), (137, 229, 176), (201, 167, 255)]) + (alpha,)
            d.line((x, y + r * 1.2, x + 4, y + r * 2.6), fill=(230, 236, 245, alpha // 2), width=2)
            d.ellipse((x - r * .8, y - r, x + r * .8, y + r * 1.2), fill=c)
        elif kind == 'school':
            d.text((x, y), rnd.choice('ABC123+=?'), font=ImageFont.truetype(FONT, int(s * 1.4)), fill=color, anchor='mm')
        elif kind == 'gifts':
            if rnd.random() < .35:
                g = s * .8
                d.rectangle((x - g, y - g * .7, x + g, y + g * .8), fill=(255, 107, 107, alpha))
                d.rectangle((x - g * .15, y - g * .7, x + g * .15, y + g * .8), fill=(255, 212, 94, alpha))
            else:
                snowflake(d, x, y, s, (235, 246, 255, alpha), max(2, int(s / 9)))
        elif kind == 'confetti':
            ang = rnd.uniform(0, math.pi)
            w, h = s * .7, s * .28
            pts = [(-w, -h), (w, -h), (w, h), (-w, h)]
            c = rnd.choice([(255, 240, 140), (255, 169, 77), (255, 107, 154), (156, 242, 255), (137, 229, 176)]) + (alpha,)
            d.polygon([(x + px * math.cos(ang) - py * math.sin(ang), y + px * math.sin(ang) + py * math.cos(ang)) for px, py in pts], fill=c)
    if kind == 'sun':
        cx, cy = W - 170, 120
        for i in range(16):
            ang = i * math.pi / 8
            d.line((cx + math.cos(ang) * 95, cy + math.sin(ang) * 95, cx + math.cos(ang) * 150, cy + math.sin(ang) * 150), fill=a[:3] + (150,), width=10)
        d.ellipse((cx - 75, cy - 75, cx + 75, cy + 75), fill=a[:3] + (230,))
    return img


def banner(theme):
    title, c1, c2, _, tagline = THEMES[theme]
    a, b = rgb(c1), rgb(c2)
    rnd = random.Random(theme)
    img = Image.new('RGBA', (W, H), (12, 14, 20, 255))
    # dark base with the event colours glowing from the right
    glow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    g = ImageDraw.Draw(glow)
    g.ellipse((W * .45, -H * .6, W * 1.3, H * 1.6), fill=a[:3] + (90,))
    g.ellipse((W * .7, H * .1, W * 1.25, H * 1.4), fill=b[:3] + (80,))
    img.alpha_composite(glow.filter(ImageFilter.GaussianBlur(90)))
    img.alpha_composite(layer(theme, rnd, a, b))
    d = ImageDraw.Draw(img)
    # title in a left-to-right gradient
    font = ImageFont.truetype(FONT, 104 if len(title) < 10 else 84 if len(title) < 14 else 70)
    text = Image.new('L', (W, H), 0)
    ImageDraw.Draw(text).text((70, 205), title, font=font, fill=255, anchor='ls')
    grad = Image.new('RGBA', (W, H))
    gd = ImageDraw.Draw(grad)
    for x in range(W):
        gd.line((x, 0, x, H), fill=mix(a, b, min(1, x / 820)))
    shadow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    shadow.putalpha(text.filter(ImageFilter.GaussianBlur(10)).point(lambda v: v * .7))
    img.alpha_composite(shadow)
    img.paste(grad, (0, 0), text)
    small = ImageFont.truetype(FONT_LIGHT, 30)
    d.text((72, 92), 'PROMOCJA PORTFELA', font=small, fill=(233, 220, 174, 255), anchor='ls')
    d.text((72, 262), tagline, font=ImageFont.truetype(FONT_LIGHT, 34), fill=(232, 238, 246, 255), anchor='ls')
    d.rounded_rectangle((70, 300, 360, 352), radius=26, fill=a[:3] + (255,))
    d.text((215, 327), 'rawcraft.pl/sklep', font=ImageFont.truetype(FONT, 24), fill=(22, 15, 5, 255), anchor='mm')
    return img.convert('RGB')


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    for name in THEMES:
        banner(name).save(OUT / (name + '.png'), optimize=True)
        print(name)
