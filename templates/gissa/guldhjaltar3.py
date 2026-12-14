"""Guldhjältarna v3 – Genborg & Boumedienne, rörelsestil (~39 s)."""
import sys, json, subprocess
sys.path.insert(0, '/home/claude/jvmvid')
from motion import *
from sitecards import slug

GEN, BOU = 'Eddie Genborg', 'Sascha Boumedienne'
for n in (GEN, BOU): add(n)
CARD = {n: png(f'/home/claude/jvmvid/assets/card_{slug(n)}.png') for n in (GEN, BOU)}
SHOTS = {GEN: player_shots('3140446'), BOU: player_shots('3140056')}
GEN_SHL = json.load(open('/home/claude/jvmvid/data/genborg_shl.json'))['metrics']   # HA/SHL-spindeln 14 dec
P = {
    GEN: dict(num='#25 · FORWARD', draft='DRAFTAD AV DETROIT · #44', big=8, big_lab='POÄNG I JVM 2026',
              pills=['3 MÅL', '5 ASSIST', '+7'], pill_note='+7: DELAD TVÅA I SVERIGE',
              map_title='HANS SKOTT', map_note='3 MÅL PÅ 14 SKOTT PÅ MÅL'),
    BOU: dict(num='#5 · BACK', draft='DRAFTAD AV WINNIPEG · #28', big=21, big_lab='SKOTT PÅ MÅL',
              pills=['4 POÄNG', '2 MÅL', '+4'], pill_note='FLEST SKOTT AV SVERIGES BACKAR',
              map_title='HANS SKOTT', map_note='46 SKOTTFÖRSÖK · 2 MÅL'),
}
# tidslinje (i slag efter droppet vid 2.4 s)
S0 = 2.4; SEG = {}
t = S0 + 4 * B
for n, parts in ((GEN, (4, 6, 8, 8, 9)), (BOU, (4, 6, 8, 8))):
    SEG[n] = []
    for p in parts: SEG[n].append(t); t += p * B
    SEG[n].append(t)
Q = t; O = Q + 8 * B; TOTAL = O + 6 * B
HITS = [S0] + [x for n in (GEN, BOU) for x in SEG[n][:-1]] + [Q, O]
shake = make_shake([(h, 22) for h in HITS])

def seg(n, t):
    s = SEG[n]
    for i in range(len(s) - 1):
        if s[i] <= t < s[i + 1]: return i, t - s[i]
    return None, None

def player(cr, n, i, tt, t):
    d = P[n]; img = PL[n]['img']; last = n.split()[-1].upper()
    if i == 0:      # namn
        photo(cr, img, W / 2, 640, 560 * (1 + .04 * tt), 1, GOLD)
        slam(cr, n.split()[0].upper(), W / 2, 1050, 100, WHITE, tt / .18)
        slam(cr, last, W / 2, 1200, fit(cr, last, 170, W - 60), GOLD, (tt - B) / .18)
        text(cr, d['num'] + ' · ' + d['draft'], W / 2, 1300, fit(cr, d['num'] + ' · ' + d['draft'], 36, W - 80), WHITE, anchor='c', spacing=2, alpha=ease((tt - 2 * B) / .2))
    elif i == 1:    # siffror
        text(cr, last + ' I JVM 2026', W / 2, 300, 50, LIGHT, anchor='c', spacing=6, alpha=ease(tt / .2))
        slam(cr, count(d['big'], tt / (2.5 * B)), W / 2, 760, 420, BLUE, tt / .15)
        text(cr, d['big_lab'], W / 2, 900, fit(cr, d['big_lab'], 70, W - 80), WHITE, anchor='c', spacing=3, alpha=ease((tt - .1) / .2))
        for j, s in enumerate(d['pills']):
            a = ease((tt - 2.5 * B - j * B * .5) / .15)
            x = 60 + j * 330; rrect(cr, x, 990, 300, 120, 18); cr.set_source_rgba(.078, .094, .122, a); cr.fill_preserve(); cr.set_source_rgba(*GOLD, a); cr.set_line_width(3); cr.stroke()
            text(cr, s, x + 150, 1072, fit(cr, s, 70, 260), WHITE, anchor='c', alpha=a)
        a = ease((tt - 4.5 * B) / .2)
        rrect(cr, 60, 1180, W - 120, 100, 14); cr.set_source_rgba(*RED, a); cr.fill()
        text(cr, d['pill_note'], W / 2, 1248, fit(cr, d['pill_note'], 50, W - 180), WHITE, anchor='c', alpha=a, spacing=2)
    elif i == 2:    # skottkarta
        slam(cr, d['map_title'], W / 2, 230, 110, WHITE, tt / .18)
        text(cr, last + ' · JVM 2026', W / 2, 300, 38, GOLD, anchor='c', spacing=4, alpha=ease((tt - .1) / .2))
        shotmap(cr, SHOTS[n], 60, 345, W - 120, t, SEG[n][2] + .3, SEG[n][2] + 5 * B)
        a = ease((tt - 5 * B) / .2); y = 345 + (W - 120) + 60
        legend(cr, y, a, [(RED_, 'MÅL'), (BLUE_, 'RÄDDAT'), ((.55, .6, .68), 'MISS/BLOCK')])
        text(cr, d['map_note'], W / 2, y + 80, fit(cr, d['map_note'], 52, W - 80), GOLD, anchor='c', spacing=2, alpha=ease((tt - 5.5 * B) / .2))
    elif i == 3:    # kortet
        slam(cr, 'SPELARKORTET', W / 2, 230, 110, WHITE, tt / .18)
        text(cr, 'JVM 2026 · BETYG 0–10 · 5 MOT 5', W / 2, 300, 36, GOLD, anchor='c', spacing=3, alpha=ease((tt - .1) / .2))
        card_zoom(cr, CARD[n], tt, 2 * B, (360, 260), x0=90, y0=380, cw=900, clip=(340, 1125))
    elif i == 4:    # nu i SHL (Genborg)
        slam(cr, 'NU I SHL', W / 2, 230, 120, WHITE, tt / .18)
        text(cr, 'TIMRÅ IK · 17 POÄNG PÅ 22 MATCHER', W / 2, 300, fit(cr, 'TIMRÅ IK · 17 POÄNG PÅ 22 MATCHER', 38, W - 80), GOLD, anchor='c', spacing=3, alpha=ease((tt - .1) / .2))
        spider(cr, GEN_SHL, W / 2, 700, 270, tt / (4 * B))
        for j, (lab, v) in enumerate((('MÅL', 91.8), ('GAMESCORE', 89.7), ('TACKLINGAR', 88.1))):
            bar(cr, lab, v, 1110 + j * 74, ease((tt - 4 * B - j * .5 * B) / .2))
        text(cr, 'PERCENTILER MOT SHL-FORWARDS · 5 MOT 5 PER 60 · T.O.M. 13 DEC', W / 2, 1440, fit(cr, 'PERCENTILER MOT SHL-FORWARDS · 5 MOT 5 PER 60 · T.O.M. 13 DEC', 26, W - 80), WHITE, font='Inter', bold=False, anchor='c', alpha=ease((tt - 5 * B) / .3))

def content(cr, t):
    background(cr, t)
    if t < S0:
        k = t / S0
        for i, (s, t0, y, col, sz) in enumerate((('GULDET 2026', .15, 700, GOLD, 130), ('TVÅ AV HJÄLTARNA', .95, 880, WHITE, 100), ('ÄR TILLBAKA', 1.55, 1030, WHITE, 120))):
            slam(cr, s, W / 2, y, sz, col, (t - t0) / .18)
        text(cr, 'JVM 2027', W / 2, 300, 44, LIGHT, anchor='c', spacing=10, alpha=ease(t / .3))
    elif t < SEG[GEN][0]:
        tt = t - S0
        for j, n in enumerate((GEN, BOU)):
            k = back((tt - j * B * .5) / .3)
            if k > 0: photo(cr, PL[n]['img'], 280 + j * 520, 640, 440 * k, min(1, k), GOLD)
            slam(cr, n.split()[-1].upper(), 280 + j * 520, 940, fit(cr, n.split()[-1].upper(), 70, 480), WHITE, (tt - j * B * .5 - .1) / .2)
        slam(cr, 'GULDHJÄLTARNA', W / 2, 1150, 130, GOLD, (tt - 2 * B) / .2)
        text(cr, 'JVM 2027 · START 26 DECEMBER', W / 2, 1240, 40, WHITE, anchor='c', spacing=5, alpha=ease((tt - 3 * B) / .2))
    elif t < Q:
        for n in (GEN, BOU):
            i, tt = seg(n, t)
            if i is not None: player(cr, n, i, tt, t)
    elif t < O:
        tt = t - Q
        for j, n in enumerate((GEN, BOU)): photo(cr, PL[n]['img'], 300 + j * 480, 560, 360, ease((tt - j * .1) / .3), GOLD)
        slam(cr, 'KAN DE TA', W / 2, 920, 150, WHITE, (tt - B) / .2)
        slam(cr, 'GULD IGEN?', W / 2, 1080, 160, GOLD, (tt - 3 * B) / .2)
        a = ease((tt - 5 * B) / .2)
        rrect(cr, 60, 1170, W - 120, 110, 14); cr.set_source_rgba(*RED, a); cr.fill()
        text(cr, 'SVERIGE–FINLAND · 26 DEC · 21.30', W / 2, 1246, fit(cr, 'SVERIGE–FINLAND · 26 DEC · 21.30', 56, W - 180), WHITE, anchor='c', alpha=a, spacing=2)
    else:
        tt = t - O
        text(cr, 'FÖLJ JVM 2027 PÅ', W / 2, 820, 56, LIGHT, anchor='c', spacing=8, alpha=ease(tt / .3))
        slam(cr, 'ExpectedHockey.se', W / 2, 960, 120, WHITE, tt / .2)
        text(cr, 'Spelarkort, live-xG och matchrapporter', W / 2, 1060, 42, LIGHT, font='Inter', bold=False, anchor='c', alpha=ease((tt - .3) / .3))

def frame(t): return compose(content, t, shake, HITS, TOTAL)

if __name__ == '__main__':
    if sys.argv[1] == 'stills':
        for t in map(float, sys.argv[2:]): frame(t).write_to_png(f'/home/claude/jvmvid/g3_{t:.2f}.png')
    else:
        subprocess.run(['python3', '/home/claude/jvmvid/hype_long.py', str(TOTAL + .5), json.dumps([S0] + [SEG[n][0] for n in (GEN, BOU)] + [Q, O]), '/home/claude/jvmvid/hype_g3.wav'], check=True)
        encode(frame, TOTAL, sys.argv[2], '/home/claude/jvmvid/hype_g3.wav', 0.0)
