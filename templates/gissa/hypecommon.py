"""Gemensamt för JVM-hypevideorna: spelarkort (som på sajten), porträtt, flagga, bakgrund."""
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
def add(n, team=None):
    r = next(x for x in CORE['rosters'] if x['name'] == n and (team is None or x['team'] == team))
    PL[n] = dict(r=r, img=load_img(r), card=CARDS['players'].get(r['team'] + str(r['no'])))
LABELS = CARDS['labels']; GROUPS = CARDS['groups']
P = R = IMG_S = IMG_B = None
def d_groups(groups):  # samma ordning som sajten för backar (dGroups i jvmApp.ts)
    out = []
    for t, keys in groups:
        if 'sc' in keys and 'shots' in keys and keys.index('sc') > keys.index('shots'):
            k = list(keys); k.remove('sc'); k.insert(keys.index('shots'), 'sc'); out.append((t, k))
        else: out.append((t, keys))
    return out
def use(n):
    global P, R, IMG_S, IMG_B, LABELS, GROUPS
    P = PL[n]['r']; R = PL[n]['card']; IMG_S = IMG_B = PL[n]['img']
    D = P['pos'] == 'D'
    LABELS = dict(CARDS['labels'], **({'sc': 'On-Ice Shots For'} if D else {}))
    GROUPS = d_groups(CARDS['groups']) if D else CARDS['groups']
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



def photo(cr, im, cx, cy, s, a=1, ring=(1, 1, 1)):
    cr.save(); rrect(cr, cx - s / 2, cy - s / 2, s, s, s * .08); cr.clip(); cr.translate(cx - s / 2, cy - s / 2); cr.scale(s / 400, s / 400)
    cr.set_source_surface(im, 0, 0); cr.paint_with_alpha(a); cr.restore()
    cr.set_line_width(4); cr.set_source_rgba(*ring, .9 * a); rrect(cr, cx - s / 2, cy - s / 2, s, s, s * .08); cr.stroke()

def encode(frame, total, out, music=None, music_offset=0.0, vol=0.55):
    tmp = out + '.part.mp4'
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgra', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
        '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', tmp], stdin=subprocess.PIPE)
    for i in range(int(total * FPS)): p.stdin.write(bytes(frame(i / FPS).get_data()))
    p.stdin.close(); assert p.wait() == 0
    if music:
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-i', music, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af',
            f'atrim={music_offset}:{music_offset + total},asetpts=PTS-STARTPTS,afade=t=out:st={total - 1.2:.2f}:d=1.2,volume={vol}',
            '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], check=True); os.remove(tmp)
    else: os.replace(tmp, out)
    print('ok', out, round(total, 1))

def png(path):
    s = cairo.ImageSurface.create_from_png(path); BUFS.append(s); return s
def blit(cr, s, x, y, w, a=1, radius=None, shadow=True):
    """Bild (PNG-yta) skalad till bredd w med övre vänstra hörnet i (x, y). Returnerar höjden."""
    k = w / s.get_width(); h = s.get_height() * k
    if shadow and a > 0:
        for i, sp in enumerate((26, 14, 6)):
            rrect(cr, x - sp / 2, y - sp / 2 + 10, w + sp, h + sp, (radius or 20) + sp / 2); cr.set_source_rgba(0, 0, 0, .12 * a); cr.fill()
    cr.save()
    if radius: rrect(cr, x, y, w, h, radius); cr.clip()
    cr.translate(x, y); cr.scale(k, k); cr.set_source_surface(s, 0, 0); cr.get_source().set_filter(cairo.FILTER_BEST); cr.paint_with_alpha(a); cr.restore()
    return h
def pop_in(cr, k, cx, cy):
    s = .85 + .15 * min(1, k); cr.translate(cx, cy); cr.scale(s, s); cr.translate(-cx, -cy)
def titles(cr, tt, title, sub1, sub2=None, y=215):
    text(cr, title, W / 2, y, fit(cr, title, 100, W - 80), WHITE, anchor='c', alpha=ease(tt / .25))
    text(cr, sub1, W / 2, y + 63, fit(cr, sub1, 38, W - 80), GOLD, anchor='c', spacing=3, alpha=ease((tt - .1) / .3))
    if sub2: text(cr, sub2, W / 2, y + 111, fit(cr, sub2, 30, W - 80), WHITE, anchor='c', spacing=3, alpha=ease((tt - .2) / .3))
