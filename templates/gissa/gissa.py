"""Gissa spelaren (TikTok 1080x1920) – allt viktigt inom TikToks säkra yta (y 150–1430, höger kant fri för knapparna).
Kör: python3 gissa.py cfg.json stills 2 6 12 15   |   python3 gissa.py cfg.json video ut.mp4"""
import json, math, subprocess, sys, os
import cairocffi as cairo
from PIL import Image, ImageFilter
sys.path.insert(0, '/home/claude/jvmvid')
from render import W, H, FPS, RED, BLUE, GOLD, WHITE, LIGHT, ease, back, text, fit, background

CFG = json.load(open(sys.argv[1]))
REPO = '/home/claude/shl-analytics-hub'
ED = json.load(open(f"{REPO}/jvm-data/edition-{CFG['year']}.json"))
P = next(p for p in ED['rosters'] if p['name'] == CFG['name'])
CARDS = ED['cards']; R = CARDS['players'][P['team'] + str(P['no'])]
GN = {'Offence': 'OFFENCE', 'Defence': 'DEFENCE', 'Transition': 'TRANSITION', 'Puck Play': 'PUCK PLAY'}

def load(sharp):
    f = REPO + '/public/jvm-portraits/' + '/'.join(P['image'].split('/')[-3::2])
    im = Image.open(f).convert('RGBA').resize((400, 400), Image.LANCZOS)
    if not sharp: im = im.filter(ImageFilter.GaussianBlur(28))
    b = bytearray(im.tobytes('raw', 'BGRa'))
    return cairo.ImageSurface.create_for_data(b, cairo.FORMAT_ARGB32, 400, 400), b
IMG_S, _b1 = load(True); IMG_B, _b2 = load(False)
# Officiell flagga (Wikimedia Commons Flag_of_Sweden.svg, samma som sajten använder), 16:10
_fl = Image.open('/home/claude/jvmvid/flag_SWE.png').convert('RGBA'); _flb = bytearray(_fl.tobytes('raw', 'BGRa'))
FLAG = cairo.ImageSurface.create_for_data(_flb, cairo.FORMAT_ARGB32, _fl.width, _fl.height)
LABELS = dict(CARDS['labels'], **({'sc': 'On-Ice Shots For'} if P['pos'] == 'D' else {}))
def d_groups(groups):  # samma ordning som sajten för backar (dGroups i jvmApp.ts)
    out = []
    for t, keys in groups:
        if 'sc' in keys and 'shots' in keys and keys.index('sc') > keys.index('shots'):
            k = list(keys); k.remove('sc'); k.insert(keys.index('shots'), 'sc'); out.append((t, k))
        else: out.append((t, keys))
    return out
GROUPS = d_groups(CARDS['groups']) if P['pos'] == 'D' else CARDS['groups']
def card_age():
    from datetime import date
    b = date.fromisoformat(P['dob']); t = date(int(CFG['year']), 1, 5)
    return t.year - b.year - ((t.month, t.day) < (b.month, b.day))

HOOK, CLUE_END, COUNT, REVEAL, OUT = 1.8, 12.6, 3.0, 4.4, 2.0
CLUES = CFG['clues']; CT = (CLUE_END - HOOK) / len(CLUES)
T_COUNT = CLUE_END; T_REV = T_COUNT + COUNT; T_OUT = T_REV + REVEAL; TOTAL = T_OUT + OUT

def rating_col(v):
    t = v / 10; a = (224, 54, 75); m = (154, 163, 178); b = (59, 140, 255)
    x, y, k = (a, m, t / .5) if t < .5 else (m, b, (t - .5) / .5)
    return tuple((x[i] + (y[i] - x[i]) * k) / 255 for i in range(3))

def rrect(cr, x, y, w, h, r):
    cr.new_path(); cr.arc(x + w - r, y + r, r, -math.pi / 2, 0); cr.arc(x + w - r, y + h - r, r, 0, math.pi / 2)
    cr.arc(x + r, y + h - r, r, math.pi / 2, math.pi); cr.arc(x + r, y + r, r, math.pi, 1.5 * math.pi); cr.close_path()

def flash(cr, t, d=0.12):
    if 0 <= t < d: cr.set_source_rgba(1, 1, 1, 1 - t / d); cr.paint()

CX0, CY0, CW, CH = 60, 450, 860, 935   # kortet: x 60–920 (högerkanten fri för TikToks knappar), y 450–1410

CARD_S = 1040 / CW; CARD_X = 20; CARD_Y = 418   # större kort: x ~30–959, y 418–1428 (inom TikToks säkra yta)

def card(cr, revealed, dim=0):
    cr.save(); cr.translate(CARD_X, CARD_Y); cr.scale(CARD_S, CARD_S); cr.translate(-CX0, -CY0)
    _card(cr, revealed, dim); cr.restore()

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
        cx = x0 + 30 + (gi % 2) * (colw + 40); cy = y0 + 258 + (gi // 2) * 316
        text(cr, GN[g], cx, cy, 32, WHITE, spacing=3)
        cr.set_source_rgb(0.2, 0.24, 0.31); cr.rectangle(cx, cy + 12, colw, 3); cr.fill()
        for j, kk in enumerate(keys):
            v = R.get(kk); ry = cy + 56 + j * 53
            text(cr, L[kk], cx, ry, 25, WHITE, font='Oswald', bold=False)
            sw = colw - 56
            for s in range(10):
                rrect(cr, cx + s * sw / 10, ry + 10, sw / 10 - 4, 13, 3)
                cr.set_source_rgb(*(rating_col(v) if v is not None and s < v else (0.17, 0.22, 0.33))); cr.fill()
            text(cr, '–' if v is None else str(v), cx + colw, ry + 24, 42, rating_col(v) if v is not None else LIGHT, anchor='r')
    text(cr, 'ExpectedHockey.se', x0 + CW - 30, y0 + CH - 26, 34, WHITE, anchor='r')
    text(cr, f'Betyg 0–10 · per 20 min · 5 mot 5', x0 + 30, y0 + CH - 28, 24, LIGHT, font='Inter', bold=False)
    if dim: cr.set_source_rgba(0.02, 0.03, 0.05, dim); rrect(cr, x0, y0, CW, CH, 22); cr.fill()

def banner(cr, s, y, k, col=RED, size=58):
    """Ledtråd/namn som stor skylt överst (inom säker yta)."""
    if k <= 0: return
    w = min(fit(cr, s, size, W - 200), size)
    tw = text(cr, s, -9999, 0, w, spacing=2) + 70
    x = (W - tw) / 2 - (1 - k) * 120
    cr.save(); cr.push_group()
    rrect(cr, x, y - w - 10, tw, w + 44, 10); cr.set_source_rgb(*col); cr.fill()
    text(cr, s, W / 2 - (1 - k) * 120, y + 12, w, WHITE, anchor='c', spacing=2)
    cr.pop_group_to_source(); cr.paint_with_alpha(min(1, k * 1.5)); cr.restore()

def frame(t):
    surf = cairo.ImageSurface(cairo.FORMAT_RGB24, W, H); cr = cairo.Context(surf)
    background(cr, t)
    if t < HOOK:
        k1 = back(t / 0.35); k2 = back((t - 0.25) / 0.35)
        cr.save(); cr.translate(W / 2, 700); cr.scale(0.5 + 0.5 * max(0, k1), 0.5 + 0.5 * max(0, k1))
        text(cr, 'GISSA', 0, 0, 230, WHITE, anchor='c', alpha=min(1, t / 0.12)); cr.restore()
        if k2 > 0: banner(cr, 'SPELAREN', 860, k2, RED, 120)
        text(cr, f"SVERIGE · JVM {CFG['year']}", W / 2, 1060, 60, LIGHT, anchor='c', alpha=ease((t - 0.6) / 0.3), spacing=4)
        flash(cr, t)
    elif t < T_REV:
        text(cr, 'VEM ÄR DET?', W / 2, 228, 84, WHITE, anchor='c')
        i = min(len(CLUES) - 1, int((t - HOOK) // CT)); tc = t - HOOK - i * CT
        text(cr, f'LEDTRÅD {i + 1}/{len(CLUES)}', W / 2, 280, 30, GOLD, anchor='c', spacing=4)
        banner(cr, CLUES[i], 362, ease(tc / 0.3) if t < T_COUNT else 1)
        ck = ease((t - HOOK) / 0.4)
        cr.save(); cr.translate(0, (1 - ck) * 120); card(cr, False, dim=0.55 if t >= T_COUNT else 0); cr.restore()
        if t >= T_COUNT:
            n = 3 - int((t - T_COUNT) // 1); tn = (t - T_COUNT) % 1
            a = 1 - max(0, tn - 0.75) * 4
            cr.save(); cr.translate(CARD_X + CW * CARD_S / 2, CARD_Y + CH * CARD_S * 0.5); s = 1.4 - 0.4 * ease(tn / 0.25); cr.scale(s, s)
            cr.new_path(); cr.arc(0, 0, 230, 0, 2 * math.pi); cr.set_source_rgba(*RED, 0.95 * a); cr.fill()
            text(cr, str(n), 0, 125, 360, WHITE, anchor='c', alpha=a); cr.restore()
        if t < HOOK + 0.12: flash(cr, t - HOOK)
    elif t < T_OUT:
        tr = t - T_REV
        text(cr, 'RÄTT SVAR', W / 2, 228, 84, GOLD, anchor='c')
        text(cr, CFG['reveal_sub'], W / 2, 280, fit(cr, CFG["reveal_sub"], 30, W - 160), GOLD, anchor='c', alpha=ease((tr - 0.3) / 0.4), spacing=3)
        banner(cr, P['name'].upper(), 362, back(tr / 0.4), BLUE, 62)
        card(cr, True)
        flash(cr, tr)
    else:
        to = t - T_OUT
        text(cr, 'MER KOMMER PÅ', W / 2, 760, 50, LIGHT, anchor='c', spacing=8, alpha=ease(to / 0.3))
        text(cr, 'ExpectedHockey.se', W / 2, 900, 120, WHITE, anchor='c', alpha=ease(to / 0.3))
        if to > OUT - 0.3: cr.set_source_rgba(0, 0, 0, (to - (OUT - 0.3)) / 0.3); cr.paint()
    return surf

if __name__ == '__main__':
    if sys.argv[2] == 'stills':
        for t in map(float, sys.argv[3:]): frame(t).write_to_png(f'/home/claude/jvmvid/gissa_{t:.1f}.png')
    else:
        out = sys.argv[3]; tmp = out + '.part.mp4'
        p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgra', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                              '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', f'{TOTAL:.2f}', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18',
                              '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-movflags', '+faststart', tmp], stdin=subprocess.PIPE)
        for i in range(int(TOTAL * FPS)): p.stdin.write(bytes(frame(i / FPS).get_data()))
        p.stdin.close()
        if p.wait() == 0: os.replace(tmp, out); print('ok', round(TOTAL, 1))
