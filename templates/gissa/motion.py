"""Rörelsemotor för hypevideorna: takt, skak, smäll-in-text, räknare, animerad spindel och skottkarta."""
import json, math, sys
sys.path.insert(0, '/home/claude/jvmvid')
from hypecommon import *
from shotmap import attack_dir

B = 60 / 128                                   # ett slag i hype-musiken
RINK = png('/home/claude/jvmvid/assets/rink_haerenstam.png')   # tom halvrink (1350 px, mål överst)
RED_ = (224 / 255, 54 / 255, 75 / 255); BLUE_ = (59 / 255, 140 / 255, 1)

def slam(cr, s, x, y, size, col, k, **kw):
    if k <= 0: return
    sc = 1 + 1.6 * (1 - min(1, k)) ** 2
    cr.save(); cr.translate(x, y); cr.scale(sc, sc); cr.translate(-x, -y)
    text(cr, s, x, y, size, col, anchor='c', alpha=min(1, k * 2), **kw); cr.restore()

def count(v, k, dec=0):
    x = v * max(0, min(1, k))
    return (f'{x:.{dec}f}'.replace('.', ',')) if dec else str(round(x))

def make_shake(hits):
    def shake(t):
        dx = dy = 0; z = 1
        for h, a in hits:
            if 0 <= t - h < .35:
                e = math.exp(-(t - h) * 11) * a
                dx += e * math.sin((t - h) * 90 + h); dy += e * math.cos((t - h) * 77 + h); z += e * .0025
        return dx, dy, z
    return shake

def compose(content, t, shake, flashes, total):
    a = cairo.ImageSurface(cairo.FORMAT_RGB24, W, H); c = cairo.Context(a); content(c, t)
    surf = cairo.ImageSurface(cairo.FORMAT_RGB24, W, H); cr = cairo.Context(surf)
    dx, dy, z = shake(t); cr.set_source_rgb(0, 0, 0); cr.paint()
    cr.translate(W / 2 + dx, H / 2 + dy); cr.scale(z, z); cr.translate(-W / 2, -H / 2); cr.set_source_surface(a, 0, 0); cr.paint(); cr.identity_matrix()
    for h in flashes: flash(cr, t - h, .1)
    if t > total - .3: cr.set_source_rgba(0, 0, 0, (t - (total - .3)) / .3); cr.paint()
    return surf

def bar(cr, lab, v, y, a, x0=60, bx=500, bw=380):
    col = rating_col(v / 10)
    text(cr, lab, x0, y + 40, 40, WHITE, alpha=a, spacing=2)
    rrect(cr, bx, y + 8, bw, 36, 18); cr.set_source_rgba(.2, .24, .31, a); cr.fill()
    rrect(cr, bx, y + 8, max(36, bw * v / 100 * min(1, a * 1.2)), 36, 18); cr.set_source_rgba(*col, a); cr.fill()
    text(cr, f'{round(v)}', W - 60, y + 42, 54, col, anchor='r', alpha=a)

def spider(cr, metrics, cx, cy, R, k, col=RED_, label_size=27):
    """Spindel som ritas upp: k 0→1 (varje ekers värde växer ut i tur och ordning)."""
    n = len(metrics)
    pt = lambda i, s: (cx + math.cos(2 * math.pi * i / n - math.pi / 2) * R * s, cy + math.sin(2 * math.pi * i / n - math.pi / 2) * R * s)
    a0 = min(1, k * 3)
    cr.set_source_rgba(0.06, 0.08, 0.11, .85 * a0); cr.arc(cx, cy, R + 8, 0, 6.2832); cr.fill()
    for s in (.2, .4, .6, .8, 1):
        cr.arc(cx, cy, R * s, 0, 6.2832); cr.set_source_rgba(.33, .38, .45, .8 * a0); cr.set_line_width(2.4 if s == 1 else 1.3); cr.stroke()
    for i in range(n):
        p = pt(i, 1); cr.move_to(cx, cy); cr.line_to(*p); cr.set_source_rgba(.33, .38, .45, .7 * a0); cr.set_line_width(1.3); cr.stroke()
    cr.set_dash([12, 9]); cr.set_line_width(3)
    for i in range(n + 1):
        p = pt(i % n, .5); (cr.move_to if i == 0 else cr.line_to)(*p)
    cr.set_source_rgba(.75, .79, .84, .9 * a0); cr.stroke(); cr.set_dash([])
    vals = [m[1] / 100 * max(0, min(1, (k - .15 - i * .045) / .3)) for i, m in enumerate(metrics)]
    for i in range(n): p = pt(i, max(vals[i], .005)); (cr.move_to if i == 0 else cr.line_to)(*p)
    cr.close_path(); cr.set_source_rgba(*col, .32); cr.fill_preserve(); cr.set_source_rgba(*col, 1); cr.set_line_width(4.5); cr.set_line_join(cairo.LINE_JOIN_ROUND); cr.stroke()
    for i in range(n):
        if vals[i] <= 0: continue
        p = pt(i, vals[i]); cr.arc(*p, 7, 0, 6.2832); cr.set_source_rgb(.05, .07, .1); cr.fill_preserve(); cr.set_source_rgb(*col); cr.set_line_width(3.5); cr.stroke()
    for i, (lab, v) in enumerate(metrics):
        ang = 2 * math.pi * i / n - math.pi / 2; c, s = math.cos(ang), math.sin(ang)
        lx, ly = cx + c * (R + 26), cy + s * (R + 30) + 9
        anc = 'c' if abs(c) < .05 else ('l' if c > 0 else 'r')
        words = lab.split(' ')
        lines = [' '.join(words[:len(words) // 2 or 1]), ' '.join(words[len(words) // 2 or 1:])] if len(words) > 1 and lab != 'Corsi %' else [lab]
        lines = [l for l in lines if l]
        for j, l in enumerate(lines):
            text(cr, l, lx, ly + (j - (len(lines) - 1) / 2) * (label_size + 4), label_size, WHITE, font='Inter', bold=False, anchor=anc, alpha=a0)

def player_shots(pid, team='SWE'):
    out = []
    for g in CORE['games']:
        if team not in (g['home'], g['away']): continue
        ev = [e for e in g['shotEvents'] if e.get('x') is not None]
        f = attack_dir(ev, g['home'])
        for e in ev:
            if e.get('playerId') != pid: continue
            h = f(e['period'])
            if h is None: continue
            right = h if team == g['home'] else not h
            x, y = (e['x'], e['y']) if right else (1 - e['x'], 1 - e['y'])
            X, Y = x * 900, y * 450
            out.append(dict(x=Y * 3, y=(900 - X) * 3, res=e['result']))
    return out

def shotmap(cr, dots, x0, y0, w, t, t0, t1, goal_col=RED_):
    """Halvrink med prickar som tänds mellan t0 och t1. Mål = röd + puls, på mål = blå, övrigt = grå."""
    blit(cr, RINK, x0, y0, w, 1, radius=26); mk = w / 1350
    for i, d in enumerate(dots):
        ti = t0 + (t1 - t0) * i / max(1, len(dots))
        if t < ti: break
        p = t - ti; x, y = x0 + d['x'] * mk, y0 + d['y'] * mk
        if d['res'] == 'goal':
            if p < .5:
                cr.arc(x, y, 16 + p * 140, 0, 6.2832); cr.set_source_rgba(*goal_col, .7 * (1 - p / .5)); cr.set_line_width(7); cr.stroke()
            r, col, a = 16 * (1 + .6 * max(0, 1 - p / .2)), goal_col, 1
        elif d['res'] == 'save': r, col, a = 11 * min(1, p / .12), BLUE_, .95
        else: r, col, a = 9 * min(1, p / .12), (.55, .6, .68), .8
        cr.arc(x, y, r, 0, 6.2832); cr.set_source_rgba(*col, a); cr.fill_preserve(); cr.set_source_rgba(.04, .07, .13, .9); cr.set_line_width(2.5); cr.stroke()

def legend(cr, y, a, items):
    """items: [(färg, text)] centrerat på en rad."""
    w = len(items) * 300; x = W / 2 - w / 2 + 40
    for col, s in items:
        cr.arc(x, y - 12, 13, 0, 6.2832); cr.set_source_rgba(*col, a); cr.fill(); text(cr, s, x + 26, y, 34, WHITE, alpha=a, spacing=2); x += 300

def card_zoom(cr, card, t, t_out, f0, x0=90, y0=380, cw=900, clip=(345, 1120), title=None):
    """Kortet börjar inzoomat på punkt f0 (kortkoordinater, px i bilden) och drar ut till hela kortet."""
    k = cw / card.get_width(); ch = card.get_height() * k
    e = ease((t - t_out) / .9); zf = 2.3 + (1 - 2.3) * e
    p0 = (x0 + f0[0] * k, y0 + f0[1] * k); p1 = (W / 2, y0 + ch / 2)
    foc = (p0[0] + (p1[0] - p0[0]) * e, p0[1] + (p1[1] - p0[1]) * e)
    cr.save(); cr.rectangle(0, clip[0], W, clip[1]); cr.clip()
    cr.translate(W / 2, p1[1]); cr.scale(zf, zf); cr.translate(-foc[0], -foc[1]); blit(cr, card, x0, y0, cw, 1, radius=24); cr.restore()
