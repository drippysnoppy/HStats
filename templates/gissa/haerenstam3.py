"""Härenstam v3 – rörelse: beat-synkade klipp, skottkarta som byggs upp skott för skott, kamerazoom i kortet, siffror som smäller in."""
import sys, json, math, subprocess
sys.path.insert(0, '/home/claude/jvmvid')
from hypecommon import *

N = 'Love Härenstam'; add(N)
r = PL[N]['r']; gk = r['goalkeeping']; img = PL[N]['img']
CARD = png('/home/claude/jvmvid/assets/card_haerenstam.png')        # 1320 x 1536
RINK = png('/home/claude/jvmvid/assets/rink_haerenstam.png')        # 1350 x 1350
DOTS = json.load(open('/home/claude/jvmvid/assets/rink_haerenstam.json'))
B = 60 / 128
S1 = 2.4; S2 = S1 + 4 * B; S3 = S2 + 12 * B; S4 = S3 + 8 * B; S5 = S4 + 10 * B; S6 = S5 + 8 * B; S7 = S6 + 8 * B; TOTAL = S7 + 6 * B
MAPX, MAPY, MAPW = 40, 380, W - 80; MK = MAPW / 1350
D0, D1 = S2 + .3, S2 + 8 * B                      # skotten tänds mellan D0 och D1
def dot_t(i): return D0 + (D1 - D0) * i / len(DOTS)
GOAL_T = [dot_t(i) for i, d in enumerate(DOTS) if d['goal']]
SLAMS = [('5', 'VINSTER', 'FLEST I JVM 2026'), ('0', 'FÖRLUSTER', 'PÅ 6 MATCHER'), ('+2,68', 'RÄDDADE MÅL ÖVER FÖRVÄNTAN', 'TREDJE BÄST I TURNERINGEN'), ('2,43', 'INSLÄPPTA MÅL PER MATCH', 'JVM 2026')]
HITS = [S1, S2, S3, S4, S5 + 0 * 2 * B, S5 + 2 * B, S5 + 4 * B, S5 + 6 * B, S6, S7]
SHAKES = [(h, 22) for h in HITS] + [(g, 7) for g in GOAL_T]

def shake(t):
    dx = dy = 0; z = 1
    for h, a in SHAKES:
        if 0 <= t - h < .35:
            e = math.exp(-(t - h) * 11) * a
            dx += e * math.sin((t - h) * 90 + h); dy += e * math.cos((t - h) * 77 + h); z += e * .0025
    return dx, dy, z
def slam(cr, s, x, y, size, col, k, **kw):
    """Text som smäller in: stor -> rätt storlek."""
    if k <= 0: return
    sc = 1 + 1.6 * (1 - min(1, k)) ** 2
    cr.save(); cr.translate(x, y); cr.scale(sc, sc); cr.translate(-x, -y)
    text(cr, s, x, y, size, col, anchor='c', alpha=min(1, k * 2), **kw); cr.restore()
def rink(cr, upto_t, dim_outside=0):
    blit(cr, RINK, MAPX, MAPY, MAPW, 1, radius=26)
    for i, d in enumerate(DOTS):
        ti = dot_t(i)
        if upto_t < ti: break
        k = min(1, (upto_t - ti) / .12)
        x, y = MAPX + d['x'] * MK, MAPY + d['y'] * MK
        if d['goal']:
            p = upto_t - ti
            if p < .5:   # puls
                cr.arc(x, y, 14 + p * 120, 0, 6.2832); cr.set_source_rgba(224 / 255, 54 / 255, 75 / 255, .7 * (1 - p / .5)); cr.set_line_width(6); cr.stroke()
            rr, col = 11 * (1 + .6 * max(0, 1 - p / .2)), (224 / 255, 54 / 255, 75 / 255)
        else: rr, col = 7.5 * k, (59 / 255, 140 / 255, 1)
        cr.arc(x, y, rr, 0, 6.2832); cr.set_source_rgba(*col, .9); cr.fill_preserve(); cr.set_source_rgba(.04, .07, .13, .9); cr.set_line_width(2); cr.stroke()

def content(cr, t):
    background(cr, t)
    if t < S1:   # build-up: ord på klappar
        k = t / S1
        cr.save(); cr.translate(W / 2, 760); cr.scale(.8 + .25 * k, .8 + .25 * k); cr.translate(-W / 2, -760)
        photo(cr, img, W / 2, 760, 520, .18 + .25 * k, (0.3, 0.3, 0.3)); cr.restore()
        for i, (s, t0, y) in enumerate((('HAN STOD I MÅL', .15, 1180), ('NÄR SVERIGE', .95, 1290), ('TOG GULD', 1.55, 1400))):
            slam(cr, s, W / 2, y, 96 if i < 2 else 120, WHITE if i < 2 else GOLD, (t - t0) / .18)
        text(cr, 'JVM 2026', W / 2, 260, 44, LIGHT, anchor='c', spacing=10, alpha=ease(t / .3))
    elif t < S2:
        tt = t - S1
        photo(cr, img, W / 2, 680, 600 * (1 + .04 * tt), 1, GOLD)
        slam(cr, 'LOVE', W / 2, 1110, 110, WHITE, tt / .2)
        slam(cr, 'HÄRENSTAM', W / 2, 1260, 170, GOLD, (tt - 2 * B) / .2)
        text(cr, 'GULDMÅLVAKTEN ÄR TILLBAKA I JVM 2027', W / 2, 1380, fit(cr, 'GULDMÅLVAKTEN ÄR TILLBAKA I JVM 2027', 40, W - 100), WHITE, anchor='c', spacing=3, alpha=ease((tt - 4 * B) / .2))
    elif t < S3:
        tt = t - S2
        slam(cr, 'VARJE SKOTT HAN MÖTTE', W / 2, 220, fit(cr, 'VARJE SKOTT HAN MÖTTE', 92, W - 80), WHITE, tt / .2)
        text(cr, 'SKOTT PÅ MÅL MOT HÄRENSTAM · JVM 2026', W / 2, 282, fit(cr, 'SKOTT PÅ MÅL MOT HÄRENSTAM · JVM 2026', 34, W - 80), GOLD, anchor='c', spacing=3, alpha=ease((tt - .2) / .3))
        rink(cr, t)
        prog = max(0, min(1, (t - D0) / (D1 - D0)))
        saves = round(gk['saves'] * prog); goals = sum(g <= t for g in GOAL_T)
        y = MAPY + MAPW + 80
        text(cr, str(saves), 290, y, 110, BLUE, anchor='c'); text(cr, 'RÄDDNINGAR', 290, y + 50, 34, WHITE, anchor='c', spacing=3)
        text(cr, str(goals), 790, y, 110, RED, anchor='c'); text(cr, 'INSLÄPPTA', 790, y + 50, 34, WHITE, anchor='c', spacing=3)
    elif t < S4:   # zoom in i slottet
        tt = t - S3; e = ease(tt / .7); z = 1 + 1.0 * e
        fx, fy = MAPX + 675 * MK, MAPY + 330 * MK          # slottet framför mål
        tx, ty = fx + (W / 2 - fx) * e, fy + (760 - fy) * e
        cr.save(); cr.rectangle(0, 340, W, 860); cr.clip()
        cr.translate(tx, ty); cr.scale(z, z); cr.translate(-fx, -fy); rink(cr, D1 + 9); cr.restore()
        slam(cr, 'NÄRA MÅL', W / 2, 250, 120, WHITE, (tt - .2) / .2)
        slam(cr, '83,3 %', W / 2, 1370, 200, GOLD, (tt - 2 * B) / .2)
        text(cr, 'RÄDDADE AV HD-SKOTTEN', W / 2, 1445, 44, WHITE, anchor='c', spacing=4, alpha=ease((tt - 3 * B) / .2))
    elif t < S5:   # kortet: börjar inzoomat på 10/10, drar ut
        tt = t - S4
        cw = 900; k = cw / 1320; cx0, cy0 = (W - cw) / 2, 370
        e = ease((tt - 3 * B) / .9); zf = 2.4 + (1 - 2.4) * e
        f0 = (cx0 + 260 * k, cy0 + 565 * k); f1 = (W / 2, cy0 + 1536 * k / 2)
        foc = (f0[0] + (f1[0] - f0[0]) * e, f0[1] + (f1[1] - f0[1]) * e)
        cr.save(); cr.rectangle(0, 345, W, 1120); cr.clip()
        cr.translate(W / 2, f1[1]); cr.scale(zf, zf); cr.translate(-foc[0], -foc[1]); blit(cr, CARD, cx0, cy0, cw, 1, radius=24); cr.restore()
        slam(cr, 'TOPPBETYG', W / 2, 230, 120, WHITE, tt / .2)
        text(cr, 'EXPECTEDHOCKEYS MÅLVAKTSKORT · JVM 2026', W / 2, 300, fit(cr, 'EXPECTEDHOCKEYS MÅLVAKTSKORT · JVM 2026', 34, W - 80), GOLD, anchor='c', spacing=3, alpha=ease((tt - .2) / .3))
    elif t < S6:   # siffror som smäller in, en per två slag
        i = min(3, int((t - S5) / (2 * B))); tt = t - S5 - i * 2 * B; big, lab, sub = SLAMS[i]
        text(cr, 'GULDTURNERINGEN', W / 2, 330, 48, LIGHT, anchor='c', spacing=8)
        slam(cr, big, W / 2, 900, 420 if len(big) < 3 else 300, BLUE if i != 1 else GOLD, tt / .16)
        text(cr, lab, W / 2, 1070, fit(cr, lab, 64, W - 80), WHITE, anchor='c', spacing=3, alpha=ease((tt - .08) / .12))
        text(cr, sub, W / 2, 1150, fit(cr, sub, 40, W - 80), GOLD, anchor='c', spacing=3, alpha=ease((tt - .15) / .12))
    elif t < S7:
        tt = t - S6
        photo(cr, img, W / 2, 560, 380 * (1 + .03 * tt), 1, GOLD)
        slam(cr, 'KAN HAN', W / 2, 920, 150, WHITE, tt / .2)
        slam(cr, 'GÖRA OM DET?', W / 2, 1080, 150, GOLD, (tt - 2 * B) / .2)
        a = ease((tt - 4 * B) / .2)
        rrect(cr, 60, 1170, W - 120, 110, 14); cr.set_source_rgba(*RED, a); cr.fill()
        text(cr, 'SVERIGE–FINLAND · 26 DEC · 21.30', W / 2, 1246, fit(cr, 'SVERIGE–FINLAND · 26 DEC · 21.30', 56, W - 180), WHITE, anchor='c', alpha=a, spacing=2)
    else:
        tt = t - S7
        text(cr, 'FÖLJ JVM 2027 PÅ', W / 2, 820, 56, LIGHT, anchor='c', spacing=8, alpha=ease(tt / .3))
        slam(cr, 'ExpectedHockey.se', W / 2, 960, 120, WHITE, tt / .2)
        text(cr, 'Spelarkort, live-xG och matchrapporter', W / 2, 1060, 42, LIGHT, font='Inter', bold=False, anchor='c', alpha=ease((tt - .3) / .3))

def frame(t):
    a = cairo.ImageSurface(cairo.FORMAT_RGB24, W, H); c = cairo.Context(a); content(c, t)
    surf = cairo.ImageSurface(cairo.FORMAT_RGB24, W, H); cr = cairo.Context(surf)
    dx, dy, z = shake(t)
    cr.set_source_rgb(0, 0, 0); cr.paint()
    cr.translate(W / 2 + dx, H / 2 + dy); cr.scale(z, z); cr.translate(-W / 2, -H / 2); cr.set_source_surface(a, 0, 0); cr.paint()
    cr.identity_matrix()
    for h in HITS: flash(cr, t - h, .1)
    if t > TOTAL - .3: cr.set_source_rgba(0, 0, 0, (t - (TOTAL - .3)) / .3); cr.paint()
    return surf

if __name__ == '__main__':
    if sys.argv[1] == 'stills':
        for t in map(float, sys.argv[2:]): frame(t).write_to_png(f'/home/claude/jvmvid/h3_{t:.2f}.png')
    else:
        subprocess.run(['python3', '/home/claude/jvmvid/hype_long.py', str(TOTAL + .5), json.dumps(HITS[:4] + [S6, S7]), '/home/claude/jvmvid/hype_h3.wav'], check=True)
        encode(frame, TOTAL, sys.argv[2], '/home/claude/jvmvid/hype_h3.wav', 0.0)
