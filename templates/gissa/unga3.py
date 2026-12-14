"""Håll koll på dessa v3 – Milan Sundström & Bosse Meijer, rörelsestil (~30 s)."""
import sys, json, subprocess
sys.path.insert(0, '/home/claude/jvmvid')
from motion import *

SUN = json.load(open('/home/claude/jvmvid/data/sundstrom_ha.json'))['metrics']   # HA-spindeln 14 dec
MEI = json.load(open('/home/claude/jvmvid/data/meijer_shl.json'))['metrics']      # SHL-spindeln 14 dec
# officiell statistik (sajtens speglade tabell, t.o.m. 13 dec)
SUN_S = dict(gp=24, g=4, a=17, pts=21); MEI_S = dict(gp=23, g=5, a=5, pts=10, toi='13:32')
S0 = 2.4; t = S0 + 4 * B; SEG = {}
for n, parts in (('sun', (4, 8, 9)), ('mei', (4, 7, 8))):
    SEG[n] = []
    for p in parts: SEG[n].append(t); t += p * B
    SEG[n].append(t)
Q = t; O = Q + 8 * B; TOTAL = O + 6 * B
HITS = [S0] + [x for n in ('sun', 'mei') for x in SEG[n][:-1]] + [Q, O]
shake = make_shake([(h, 22) for h in HITS])

def seg(n, t):
    s = SEG[n]
    for i in range(len(s) - 1):
        if s[i] <= t < s[i + 1]: return i, t - s[i]
    return None, None

def name_scene(cr, tt, num, first, last, sub):
    # stort tröjnummer i bakgrunden
    k = ease(tt / .4)
    cr.save(); cr.translate(W / 2, 760); s = 1.25 - .25 * k; cr.scale(s, s); cr.translate(-W / 2, -760)
    text(cr, num, W / 2, 900, 560, (0.16, 0.2, 0.27), anchor='c', alpha=k); cr.restore()
    slam(cr, first, W / 2, 900, 120, WHITE, tt / .18)
    slam(cr, last, W / 2, 1070, fit(cr, last, 190, W - 60), GOLD, (tt - B) / .18)
    text(cr, sub, W / 2, 1170, fit(cr, sub, 40, W - 80), WHITE, anchor='c', spacing=3, alpha=ease((tt - 2 * B) / .2))

def pills(cr, items, y, tt, t0):
    for j, s in enumerate(items):
        a = ease((tt - t0 - j * B * .5) / .15)
        x = 60 + j * 330; rrect(cr, x, y, 300, 120, 18); cr.set_source_rgba(.078, .094, .122, a); cr.fill_preserve(); cr.set_source_rgba(*GOLD, a); cr.set_line_width(3); cr.stroke()
        text(cr, s, x + 150, y + 82, fit(cr, s, 66, 260), WHITE, anchor='c', alpha=a)

def content(cr, t):
    background(cr, t)
    if t < S0:
        for s, t0, y, col, sz in (('INFÖR JVM', .15, 700, WHITE, 130), ('OCH NHL-DRAFTEN', .95, 880, WHITE, 110), ('2027', 1.55, 1080, GOLD, 220)):
            slam(cr, s, W / 2, y, fit(cr, s, sz, W - 60), col, (t - t0) / .18)
        text(cr, 'TVÅ SVENSKA TALANGER', W / 2, 300, 44, LIGHT, anchor='c', spacing=8, alpha=ease(t / .3))
    elif t < SEG['sun'][0]:
        tt = t - S0
        slam(cr, 'HÅLL KOLL PÅ', W / 2, 420, 140, WHITE, tt / .18)
        slam(cr, 'DESSA I JVM', W / 2, 580, 150, GOLD, (tt - B) / .18)
        for j, (num, n, club) in enumerate((('#14', 'MILAN SUNDSTRÖM', 'MODO · HOCKEYALLSVENSKAN'), ('#23', 'BOSSE MEIJER', 'FRÖLUNDA · SHL'))):
            k = back((tt - 2 * B - j * B * .5) / .3)
            if k <= 0: continue
            y = 720 + j * 220
            cr.save(); cr.translate((1 - min(1, k)) * -400, 0)
            rrect(cr, 60, y, W - 120, 190, 20); cr.set_source_rgba(.078, .094, .122, min(1, k)); cr.fill_preserve(); cr.set_source_rgba(*GOLD, min(1, k)); cr.set_line_width(3); cr.stroke()
            text(cr, num, 110, y + 125, 100, BLUE, alpha=min(1, k))
            text(cr, n, 300, y + 95, fit(cr, n, 70, W - 400), WHITE, alpha=min(1, k))
            text(cr, club, 300, y + 148, 34, GOLD, spacing=3, alpha=min(1, k))
            cr.restore()
        text(cr, 'BÅDA KAN DRAFTAS TILL NHL 2027', W / 2, 1210, fit(cr, 'BÅDA KAN DRAFTAS TILL NHL 2027', 44, W - 80), GOLD, anchor='c', spacing=3, alpha=ease((tt - 3.2 * B) / .2))
    elif t < SEG['mei'][0]:
        i, tt = seg('sun', t)
        if i == 0: name_scene(cr, tt, '14', 'MILAN', 'SUNDSTRÖM', '17 ÅR · MODO HOCKEY · NHL-DRAFTEN 2027')
        elif i == 1:
            slam(cr, 'REKORD', W / 2, 300, 150, RED, tt / .18)
            slam(cr, count(SUN_S['a'], tt / (3 * B)), W / 2, 740, 420, BLUE, (tt - .5 * B) / .15)
            text(cr, 'ASSIST I HOCKEYALLSVENSKAN', W / 2, 880, fit(cr, 'ASSIST I HOCKEYALLSVENSKAN', 62, W - 80), WHITE, anchor='c', spacing=3, alpha=ease((tt - B) / .2))
            a = ease((tt - 3 * B) / .2)
            rrect(cr, 40, 940, W - 80, 200, 20); cr.set_source_rgba(*RED, a); cr.fill()
            text(cr, 'FLEST ASSIST AV EN U18-SPELARE', W / 2, 1025, fit(cr, 'FLEST ASSIST AV EN U18-SPELARE', 60, W - 140), WHITE, anchor='c', alpha=a)
            text(cr, 'GICK FÖRBI DAVID PASTRNÁK', W / 2, 1100, fit(cr, 'GICK FÖRBI DAVID PASTRNÁK', 44, W - 140), WHITE, anchor='c', spacing=3, alpha=a)
            pills(cr, [f"{SUN_S['pts']} POÄNG", f"{SUN_S['g']} MÅL", f"{SUN_S['gp']} MATCHER"], 1190, tt, 4.5 * B)
            text(cr, 'T.O.M. 13 DECEMBER', W / 2, 1380, 30, WHITE, anchor='c', spacing=3, alpha=ease((tt - 6 * B) / .2))
        elif i == 2:
            slam(cr, 'SPINDELN', W / 2, 230, 120, WHITE, tt / .18)
            text(cr, 'SUNDSTRÖM · HOCKEYALLSVENSKAN 2026/27', W / 2, 300, fit(cr, 'SUNDSTRÖM · HOCKEYALLSVENSKAN 2026/27', 36, W - 80), GOLD, anchor='c', spacing=3, alpha=ease((tt - .1) / .2))
            spider(cr, SUN, W / 2, 700, 270, tt / (4 * B))
            for j, (lab, v) in enumerate((('FÖRSTA ASSIST', 98.7), ('xG FÖR LAGET', 83.8), ('GAMESCORE', 79.2))):
                bar(cr, lab, v, 1110 + j * 74, ease((tt - 4 * B - j * .5 * B) / .2), bx=520, bw=360)
            s = 'PERCENTILER MOT HA-FORWARDS · 5 MOT 5 PER 60 · T.O.M. 14 DEC'
            text(cr, s, W / 2, 1440, fit(cr, s, 26, W - 80), WHITE, font='Inter', bold=False, anchor='c', alpha=ease((tt - 5 * B) / .3))
    elif t < Q:
        i, tt = seg('mei', t)
        if i == 0: name_scene(cr, tt, '23', 'BOSSE', 'MEIJER', '18 ÅR · FRÖLUNDA HC · NHL-DRAFTEN 2027')
        elif i == 1:
            slam(cr, 'I SHL SOM 17-ÅRING', W / 2, 300, fit(cr, 'I SHL SOM 17-ÅRING', 110, W - 60), WHITE, tt / .18)
            slam(cr, count(MEI_S['pts'], tt / (2.5 * B)), W / 2, 740, 420, BLUE, (tt - .5 * B) / .15)
            text(cr, 'POÄNG I SHL', W / 2, 880, 70, WHITE, anchor='c', spacing=3, alpha=ease((tt - B) / .2))
            pills(cr, [f"{MEI_S['g']} MÅL", f"{MEI_S['a']} ASSIST", f"{MEI_S['gp']} MATCHER"], 960, tt, 2.5 * B)
            a = ease((tt - 4.5 * B) / .2)
            rrect(cr, 60, 1130, W - 120, 100, 14); cr.set_source_rgba(*RED, a); cr.fill()
            text(cr, f"{MEI_S['toi']} I ISTID PER MATCH", W / 2, 1198, fit(cr, f"{MEI_S['toi']} I ISTID PER MATCH", 54, W - 180), WHITE, anchor='c', alpha=a, spacing=2)
            text(cr, 'T.O.M. 13 DECEMBER', W / 2, 1330, 30, WHITE, anchor='c', spacing=3, alpha=ease((tt - 5 * B) / .2))
        elif i == 2:
            slam(cr, 'SPINDELN', W / 2, 230, 120, WHITE, tt / .18)
            text(cr, 'MEIJER · SHL 2026/27', W / 2, 300, 36, GOLD, anchor='c', spacing=3, alpha=ease((tt - .1) / .2))
            spider(cr, MEI, W / 2, 700, 270, tt / (4 * B))
            for j, (lab, v) in enumerate((('MÅL', 75.4), ('FÖRSTA ASSIST', 66.9), ('ANDRA ASSIST', 66.9))):
                bar(cr, lab, v, 1110 + j * 74, ease((tt - 4 * B - j * .5 * B) / .2), bx=520, bw=360)
            s = 'PERCENTILER MOT SHL-FORWARDS · 5 MOT 5 PER 60 · T.O.M. 14 DEC'
            text(cr, s, W / 2, 1440, fit(cr, s, 26, W - 80), WHITE, font='Inter', bold=False, anchor='c', alpha=ease((tt - 5 * B) / .3))
    elif t < O:
        tt = t - Q
        slam(cr, 'VEM IMPONERAR', W / 2, 800, fit(cr, 'VEM IMPONERAR', 150, W - 60), WHITE, tt / .2)
        slam(cr, 'MEST I JVM?', W / 2, 980, fit(cr, 'MEST I JVM?', 160, W - 60), GOLD, (tt - 2 * B) / .2)
        a = ease((tt - 4 * B) / .2)
        rrect(cr, 60, 1080, W - 120, 110, 14); cr.set_source_rgba(*RED, a); cr.fill()
        text(cr, 'SVERIGE–FINLAND · 26 DEC · 21.30', W / 2, 1156, fit(cr, 'SVERIGE–FINLAND · 26 DEC · 21.30', 56, W - 180), WHITE, anchor='c', alpha=a, spacing=2)
        text(cr, 'SKRIV I KOMMENTARERNA', W / 2, 1290, 44, WHITE, anchor='c', spacing=4, alpha=ease((tt - 5 * B) / .2))
    else:
        tt = t - O
        text(cr, 'FÖLJ JVM 2027 PÅ', W / 2, 820, 56, LIGHT, anchor='c', spacing=8, alpha=ease(tt / .3))
        slam(cr, 'ExpectedHockey.se', W / 2, 960, 120, WHITE, tt / .2)
        text(cr, 'Spelarkort, live-xG och matchrapporter', W / 2, 1060, 42, LIGHT, font='Inter', bold=False, anchor='c', alpha=ease((tt - .3) / .3))

def frame(t): return compose(content, t, shake, HITS, TOTAL)

if __name__ == '__main__':
    if sys.argv[1] == 'stills':
        for t in map(float, sys.argv[2:]): frame(t).write_to_png(f'/home/claude/jvmvid/u3_{t:.2f}.png')
    else:
        subprocess.run(['python3', '/home/claude/jvmvid/hype_long.py', str(TOTAL + .5), json.dumps([S0, SEG['sun'][0], SEG['mei'][0], Q, O]), '/home/claude/jvmvid/hype_u3.wav'], check=True)
        encode(frame, TOTAL, sys.argv[2], '/home/claude/jvmvid/hype_u3.wav', 0.0)
