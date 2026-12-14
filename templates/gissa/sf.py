"""Stenberg eller Frondell? – TikTok-säker layout (allt viktigt inom y 150–1470, kortet i full bredd).
Kör: python3 sf.py stills 1 4 12 17  |  python3 sf.py video ut.mp4"""
import json, math, subprocess, sys, os
from datetime import date
import cairocffi as cairo
from PIL import Image
sys.path.insert(0, '/home/claude/jvmvid')
from render import W, H, FPS, RED, BLUE, GOLD, WHITE, LIGHT, ease, back, text, fit, background
REPO = '/home/claude/shl-analytics-hub'
CORE = json.load(open(f'{REPO}/jvm-data/core.json')); CARDS = CORE['cards2026']; CFG = {'year': '2026'}
ROS = {r['name']: r for r in CORE['rosters']}
GN = {'Offence': 'OFFENCE', 'Defence': 'DEFENCE', 'Transition': 'TRANSITION', 'Puck Play': 'PUCK PLAY'}
GREY = (0.55, 0.6, 0.68)
_fl = Image.open('/home/claude/jvmvid/flag_SWE.png').convert('RGBA'); _flb = bytearray(_fl.tobytes('raw', 'BGRa'))
FLAG = cairo.ImageSurface.create_for_data(_flb, cairo.FORMAT_ARGB32, _fl.width, _fl.height)
BUFS = []
def load_img(r):
    fn = r['image'].rsplit('/', 1)[-1]
    im = Image.open(f'{REPO}/public/jvm-portraits/2026-wm20-37/{fn}').convert('RGBA').resize((400, 400), Image.LANCZOS)
    b = bytearray(im.tobytes('raw', 'BGRa')); BUFS.append(b)
    return cairo.ImageSurface.create_for_data(b, cairo.FORMAT_ARGB32, 400, 400)
PL = {}
for n in ('Ivar Stenberg', 'Anton Frondell'):
    r = ROS[n]; PL[n] = dict(r=r, img=load_img(r), card=CARDS['players'][r['team'] + str(r['no'])])
LABELS = CARDS['labels']; GROUPS = CARDS['groups']
P = R = IMG_S = IMG_B = None
def use(n):
    global P, R, IMG_S, IMG_B
    P = PL[n]['r']; R = PL[n]['card']; IMG_S = IMG_B = PL[n]['img']
def card_age():
    b = date.fromisoformat(P['dob']); t = date(2026, 1, 5)
    return t.year - b.year - ((t.month, t.day) < (b.month, b.day))
def rating_col(v):
    t = v / 10; a = (224, 54, 75); m = (154, 163, 178); b = (59, 140, 255)
    x, y, k = (a, m, t / .5) if t < .5 else (m, b, (t - .5) / .5)
    return tuple((x[i] + (y[i] - x[i]) * k) / 255 for i in range(3))

def rrect(cr, x, y, w, h, r):
    cr.new_path(); cr.arc(x + w - r, y + r, r, -math.pi / 2, 0); cr.arc(x + w - r, y + h - r, r, 0, math.pi / 2)
    cr.arc(x + r, y + h - r, r, math.pi / 2, math.pi); cr.arc(x + r, y + r, r, math.pi, 1.5 * math.pi); cr.close_path()

def flash(cr, t, d=0.12):
    if 0 <= t < d: cr.set_source_rgba(1, 1, 1, 1 - t / d); cr.paint()


CX0, CY0, CW, CH = 60, 450, 860, 935
CARD_S = 1040 / CW; CARD_X = 20
def card(cr, y, alpha=1):
    cr.save(); cr.push_group(); cr.translate(CARD_X, y); cr.scale(CARD_S, CARD_S); cr.translate(-CX0, -CY0)
    _card(cr, True); cr.pop_group_to_source(); cr.paint_with_alpha(alpha); cr.restore()

def _card(cr, revealed, dim=0):
    x0, y0 = CX0, CY0
    rrect(cr, x0, y0, CW, CH, 22); cr.set_source_rgb(0.078, 0.094, 0.122); cr.fill_preserve()
    cr.set_line_width(2); cr.set_source_rgb(0.2, 0.24, 0.31); cr.stroke()
    HH = 210  # huvudet: flagga till höger som på sajten (opacity .42, tonar in från vänster)
    fh = HH; fw = fh * 1.6
    cr.save(); rrect(cr, x0, y0, CW, HH + 20, 22); cr.clip()
    cr.push_group(); cr.translate(x0 + CW - fw, y0); cr.scale(fw / FLAG.get_width(), fh / FLAG.get_height()); cr.set_source_surface(FLAG, 0, 0); cr.paint()
    cr.pop_group_to_source()
    m = cairo.LinearGradient(x0 + CW - fw, 0, x0 + CW - fw * 0.55, 0); m.add_color_stop_rgba(0, 0, 0, 0, 0); m.add_color_stop_rgba(1, 0, 0, 0, 0.42)
    cr.mask(m)
    g = cairo.LinearGradient(0, y0 + HH * 0.4, 0, y0 + HH); g.add_color_stop_rgba(0, 0.078, 0.094, 0.122, 0); g.add_color_stop_rgba(1, 0.078, 0.094, 0.122, 0.85)
    cr.rectangle(x0, y0, CW, HH); cr.set_source(g); cr.fill(); cr.restore()
    ps = 150; px, py = x0 + 30, y0 + 30
    cr.save(); rrect(cr, px, py, ps, ps, 16); cr.clip(); cr.translate(px, py); cr.scale(ps / 400, ps / 400)
    cr.set_source_surface(IMG_S if revealed else IMG_B, 0, 0); cr.paint(); cr.restore()
    if revealed:
        tx = px + ps + 26
        text(cr, P['name'].upper(), tx, y0 + 82, fit(cr, P['name'].upper(), 58, CW - ps - 200), WHITE)
        pos = {'D': 'Defence', 'F': 'Forward', 'G': 'Goalie'}[P['pos']]
        text(cr, f"Sweden · {pos}", tx + 2, y0 + 122, 27, WHITE, font='Inter', bold=False)
        info = [f"Age {card_age()}"] + ([f"{round(P['height'] * 100)} cm"] if P.get('height') else []) + ([{'L': 'Left', 'R': 'Right'}[P['shoots']]] if P.get('shoots') in ('L', 'R') else [])
        text(cr, ' · '.join(info), tx + 2, y0 + 156, 27, WHITE, font='Inter', bold=False)
        d = P.get('draft') or {}
        if d.get('club') and d.get('year'):
            text(cr, f"Drafted {d['year']} · {d['club']}" + (f" · #{d['pick']}" if d.get('pick') else ''), tx + 2, y0 + 190, 27, WHITE, font='Inter', bold=False)
        text(cr, f"#{P['no']}", x0 + CW - 30, y0 + 170, 96, WHITE, anchor='r')
    else:
        text(cr, '?', px + ps / 2, py + ps / 2 + 40, 110, WHITE, anchor='c')
        text(cr, f"SPELARKORT · JVM {CFG['year']}", px + ps + 26, y0 + 118, 40, WHITE, spacing=3)
    L = LABELS; colw = (CW - 100) / 2
    for gi, (g, keys) in enumerate(GROUPS):
        cx = x0 + 30 + (gi % 2) * (colw + 40); cy = y0 + 256 + (gi // 2) * 330
        text(cr, GN[g], cx, cy, 32, WHITE, spacing=3)
        cr.set_source_rgb(0.2, 0.24, 0.31); cr.rectangle(cx, cy + 12, colw, 3); cr.fill()
        for j, kk in enumerate(keys):
            v = R.get(kk); ry = cy + 54 + j * 52
            text(cr, L[kk], cx, ry, 25, WHITE, font='Oswald', bold=False)
            sw = colw - 56
            for s in range(10):
                rrect(cr, cx + s * sw / 10, ry + 10, sw / 10 - 4, 13, 3)
                cr.set_source_rgb(*(rating_col(v) if v is not None and s < v else (0.17, 0.22, 0.33))); cr.fill()
            text(cr, '–' if v is None else str(v), cx + colw, ry + 24, 42, rating_col(v) if v is not None else LIGHT, anchor='r')
    text(cr, 'ExpectedHockey.se', x0 + CW - 30, y0 + CH - 26, 34, WHITE, anchor='r')
    text(cr, f'Betyg 0–10 · per 20 min · 5 mot 5', x0 + 30, y0 + CH - 28, 24, LIGHT, font='Inter', bold=False)
    if dim: cr.set_source_rgba(0.02, 0.03, 0.05, dim); rrect(cr, x0, y0, CW, CH, 22); cr.fill()


HOOK, CARD1, CARD2, CMP, OUT = 2.2, 4.2, 4.2, 6.0, 2.6
T1 = HOOK; T2 = T1 + CARD1; T3 = T2 + CARD2; T4 = T3 + CMP; TOTAL = T4 + OUT
DRAFT = {'Ivar Stenberg': '#2 I NHL-DRAFTEN 2026 · SAN JOSE', 'Anton Frondell': '#3 I NHL-DRAFTEN 2025 · CHICAGO'}

def per60(x, sec): return x / sec * 3600
def mmss(s): return f"{int(s // 60)}:{int(round(s % 60)):02d}"
S, F = PL['Ivar Stenberg']['r'], PL['Anton Frondell']['r']
ROWS = [  # (rubrik, värde S, värde F, text S, text F)
    ('POÄNG', S['stats']['pts'], F['stats']['pts'], str(S['stats']['pts']), str(F['stats']['pts'])),
    ('MÅL', S['stats']['g'], F['stats']['g'], str(S['stats']['g']), str(F['stats']['g'])),
    ('POÄNG / 60', per60(S['stats']['pts'], S['toiSeconds']), per60(F['stats']['pts'], F['toiSeconds']), None, None),
    ('ixG / 60', S['ixg60'], F['ixg60'], None, None),
    ('SKOTT / 60', per60(S['stats']['sog'], S['toiSeconds']), per60(F['stats']['sog'], F['toiSeconds']), None, None),
    ('ISTID / MATCH', S['avgToiSeconds'], F['avgToiSeconds'], mmss(S['avgToiSeconds']), mmss(F['avgToiSeconds'])),
]
def fmt(v): return f"{v:.2f}".replace('.', ',')

def photo(cr, im, cx, cy, s, a=1):
    cr.save(); rrect(cr, cx - s / 2, cy - s / 2, s, s, 18); cr.clip(); cr.translate(cx - s / 2, cy - s / 2); cr.scale(s / 400, s / 400)
    cr.set_source_surface(im, 0, 0); cr.paint_with_alpha(a); cr.restore()
    cr.set_line_width(4); cr.set_source_rgba(1, 1, 1, .9 * a); rrect(cr, cx - s / 2, cy - s / 2, s, s, 18); cr.stroke()

def frame(t):
    surf = cairo.ImageSurface(cairo.FORMAT_RGB24, W, H); cr = cairo.Context(surf)
    background(cr, t)
    if t < T1:
        text(cr, 'TVÅ TOPPSPELARE', W / 2, 420, 50, WHITE, anchor='c', spacing=8, alpha=ease(t / .3))
        text(cr, 'SOM MISSAR JVM 2027', W / 2, 495, 50, GOLD, anchor='c', spacing=8, alpha=ease((t - .1) / .3))
        for i, (s, y) in enumerate((('STENBERG', 760), ('FRONDELL', 1180))):
            k = back((t - .1 - i * .25) / .35)
            if k > 0:
                cr.save(); cr.translate((1 - k) * (-500 if i == 0 else 500), 0)
                text(cr, s, W / 2, y, fit(cr, s, 220, W - 60), WHITE, anchor='c', alpha=min(1, k * 1.5)); cr.restore()
        k = back((t - .5) / .3)
        if k > 0:
            cr.save(); cr.translate(W / 2, 930); cr.scale(k, k); cr.rotate(-.05)
            rrect(cr, -130, -95, 260, 150, 10); cr.set_source_rgb(*RED); cr.fill(); text(cr, 'VS', 0, 38, 130, WHITE, anchor='c'); cr.restore()
        flash(cr, t)
    elif t < T3:
        n = 'Ivar Stenberg' if t < T2 else 'Anton Frondell'; tt = t - (T1 if t < T2 else T2); use(n)
        text(cr, n.upper(), W / 2, 225, fit(cr, n.upper(), 104, W - 80), WHITE, anchor='c', alpha=ease(tt / .25))
        text(cr, DRAFT[n], W / 2, 295, fit(cr, DRAFT[n], 38, W - 80), GOLD, anchor='c', spacing=4, alpha=ease((tt - .15) / .3))
        k = ease(tt / .45); cr.save(); cr.translate(0, (1 - k) * 140); card(cr, 340, min(1, k * 1.3)); cr.restore()
        flash(cr, tt, .1)
    elif t < T4:
        tt = t - T3
        text(cr, 'JVM 2026 · 7 MATCHER VAR', W / 2, 215, 46, WHITE, anchor='c', spacing=6, alpha=ease(tt / .3))
        for i, (n, x) in enumerate((('Ivar Stenberg', 250), ('Anton Frondell', W - 250))):
            k = back((tt - .1 - i * .1) / .35)
            if k > 0:
                photo(cr, PL[n]['img'], x, 390, 240 * k, min(1, k))
                text(cr, n.split()[1].upper(), x, 585, 62, WHITE, anchor='c', alpha=min(1, k))
        k = back((tt - .3) / .3)
        if k > 0:
            cr.save(); cr.translate(W / 2, 390); cr.scale(k, k); rrect(cr, -80, -55, 160, 110, 8); cr.set_source_rgb(*RED); cr.fill()
            text(cr, 'VS', 0, 30, 80, WHITE, anchor='c'); cr.restore()
        for i, (lab, a, b, ta, tb) in enumerate(ROWS):
            k = ease((tt - .6 - i * .3) / .35)
            if k <= 0: continue
            y = 700 + i * 128; wa, wb = a > b, b > a
            text(cr, lab, W / 2, y - 22, 34, WHITE, anchor='c', spacing=4, alpha=k)
            for side, win, val in ((-1, wa, ta or fmt(a)), (1, wb, tb or fmt(b))):
                col = BLUE if win else (0.62, 0.66, 0.72)
                bw = 180 * k; bx = W / 2 + (side * 18 if side > 0 else -18 - bw)
                rrect(cr, bx, y + 2, bw, 16, 8); cr.set_source_rgba(*col, k); cr.fill()
                text(cr, val, 70 if side < 0 else W - 70, y + 34, 92 if win else 78, BLUE if win else WHITE, anchor='l' if side < 0 else 'r', alpha=k)
    else:
        tt = t - T4
        text(cr, 'VEM ÄR BÄST?', W / 2, 640, fit(cr, 'VEM ÄR BÄST?', 170, W - 80), WHITE, anchor='c', alpha=ease(tt / .3))
        text(cr, 'SKRIV I KOMMENTARERNA', W / 2, 770, 56, WHITE, anchor='c', spacing=8, alpha=ease((tt - .3) / .3))
        text(cr, 'MER KOMMER PÅ', W / 2, 980, 50, LIGHT, anchor='c', spacing=8, alpha=ease((tt - .6) / .3))
        text(cr, 'ExpectedHockey.se', W / 2, 1110, 118, WHITE, anchor='c', alpha=ease((tt - .6) / .3))
        if tt > OUT - .3: cr.set_source_rgba(0, 0, 0, (tt - (OUT - .3)) / .3); cr.paint()
        flash(cr, tt)
    return surf

if __name__ == '__main__':
    if sys.argv[1] == 'stills':
        for t in map(float, sys.argv[2:]): frame(t).write_to_png(f'/home/claude/jvmvid/sf_{t:.1f}.png')
    else:
        out = sys.argv[2]; tmp = out + '.part.mp4'
        p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgra', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
            '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', tmp], stdin=subprocess.PIPE)
        for i in range(int(TOTAL * FPS)): p.stdin.write(bytes(frame(i / FPS).get_data()))
        p.stdin.close()
        if p.wait() == 0: os.replace(tmp, out); print('ok', round(TOTAL, 1))
