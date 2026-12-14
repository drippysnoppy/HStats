"""Egen bakgrundsmusik för Gissa spelaren (syntad här, inga rättigheter). Tidslinje matchar gissa.py:
krok 0–1.8 (uppbyggnad), ledtrådar 1.8–12.6 (spänd groove + svisch vid varje ny ledtråd),
nedräkning 12.6–15.6 (bom + pip varje sekund), avslöjande 15.6 (smäll + glad dur-groove), utklingning till 22 s."""
import numpy as np, wave, sys
SR = 44100; DUR = 22.0; N = int(SR * DUR)
rng = np.random.default_rng(7)

def env(n, a=0.005, d=0.2):
    t = np.arange(n) / SR; return np.minimum(1, t / a) * np.exp(-t / d)
def kick(g=1):
    n = int(.4 * SR); t = np.arange(n) / SR; f = 48 + 110 * np.exp(-t * 28)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, .002, .22) * g
def clap():
    n = int(.25 * SR); x = rng.standard_normal(n)
    x = np.convolve(x, np.ones(6) / 6, 'same') - np.convolve(x, np.ones(40) / 40, 'same'); return x * env(n, .001, .08)
def hat(d=.02):
    n = int(.07 * SR); x = rng.standard_normal(n); x = x - np.convolve(x, np.ones(4) / 4, 'same'); return x * env(n, .001, d) * .35
def tick():
    n = int(.03 * SR); t = np.arange(n) / SR; return np.sin(2 * np.pi * 2400 * t) * env(n, .0005, .008)
def note(freq, dur, kind='saw', a=.01, d=.4, det=0.0):
    n = int(dur * SR); t = np.arange(n) / SR; out = 0
    for k in ([0] if not det else [-det, 0, det]):
        f = freq * (2 ** (k / 1200)); ph = (f * t) % 1
        out = out + (2 * ph - 1 if kind == 'saw' else (np.sign(np.sin(2 * np.pi * f * t)) if kind == 'sq' else np.sin(2 * np.pi * f * t)))
    return out * env(n, a, d)
def lp(x, k=8): return np.convolve(x, np.ones(k) / k, 'same')
def hz(m): return 440 * 2 ** ((m - 69) / 12)
def place(buf, x, at, g=1.0):
    i = int(at * SR)
    if i >= len(buf): return
    j = min(len(buf), i + len(x)); buf[i:j] += x[:j - i] * g
def whoosh(dur=.6, up=True):
    n = int(dur * SR); x = rng.standard_normal(n); t = np.linspace(0, 1, n)
    dark = lp(x, 40); bright = lp(x, 3) - lp(x, 40); m = t if up else 1 - t
    return (dark * (1 - m) * 2 + bright * m) * np.sin(np.pi * t) ** 2

L = np.zeros(N)
# 0–1.8: uppbyggnad – snabbare klapp + svisch upp, smäll vid 1.8
for i in range(12):
    at = 1.8 * (1 - (1 - i / 12) ** 1.6)
    place(L, clap(), at, .25 + .5 * i / 12)
place(L, whoosh(1.7), 0.1, .5)
# 1.8–12.6: spänd moll-groove 100 bpm
b = 60 / 100; chords = [[45, 52, 57], [41, 48, 53], [48, 55, 60], [40, 47, 52]]  # Am F C E
t0 = 1.8
for i in range(int((12.6 - t0) / b)):
    at = t0 + i * b
    place(L, kick(.9), at); place(L, hat(), at + b / 2)
    if i % 2 == 1: place(L, clap(), at, .45)
    for s in range(2): place(L, tick(), at + s * b / 2, .25)
for c in range(int((12.6 - t0) / (4 * b)) + 1):
    ch = chords[c % 4]; at = t0 + c * 4 * b
    if at >= 12.6: break
    d = min(4 * b, 12.6 - at)
    for m in ch: place(L, lp(note(hz(m + 12), d, 'saw', .2, 2.5, det=12), 14), at, .05)
    place(L, lp(note(hz(ch[0] - 12), d, 'saw', .01, 1.0), 24), at, .25)
    for s in range(8):
        if at + s * b / 2 < 12.5: place(L, note(hz(ch[s % 3] + 24), b * .35, 'sine', .003, .1), at + s * b / 2, .06)
for at in (1.8, 5.4, 9.0): place(L, whoosh(.5, False), at - .05, .45); place(L, kick(1.1), at)
# 12.6–15.6: nedräkning – bom + stigande pip
for k, at in enumerate((12.6, 13.6, 14.6)):
    place(L, lp(note(hz(33), 1.0, 'sine', .002, .6), 2), at, .9); place(L, kick(1.1), at)
    place(L, note(hz(76 + 2 * k), .18, 'sq', .002, .08), at, .12)
    for s in range(4): place(L, tick(), at + s * .25, .35)
place(L, whoosh(.9), 14.7, .5)
# 15.6: avslöjande – smäll + dur-groove 124 bpm
place(L, lp(note(hz(33), 1.6, 'sine', .002, .9), 2), 15.6, 1.0); place(L, kick(1.3), 15.6)
place(L, sum(lp(note(hz(m), 1.8, 'saw', .01, 1.4, det=10), 6) for m in (57, 61, 64, 69)), 15.6, .14)  # A-dur
b2 = 60 / 124
for i in range(int((DUR - 15.6) / b2)):
    at = 15.6 + i * b2
    place(L, kick(.9), at); place(L, hat(), at + b2 / 2)
    if i % 2 == 1: place(L, clap(), at, .6)
for c, ch in enumerate([[57, 61, 64], [52, 56, 59], [54, 57, 61], [50, 54, 57]]):  # A E F#m D
    at = 15.6 + c * 2 * b2 * 2
    if at < DUR:
        place(L, lp(note(hz(ch[0] - 12), 4 * b2, 'saw', .01, .8), 20), at, .22)
        for s in range(8): place(L, note(hz(ch[s % 3] + 24), b2 * .4, 'sine', .003, .12), at + s * b2 / 2, .07)
fade = np.ones(N); fn = int(1.4 * SR); fade[-fn:] = np.linspace(1, 0, fn)
L = L * fade; L = np.tanh(1.5 * L) / np.tanh(1.5); L = L / np.max(np.abs(L)) * .8
with wave.open(sys.argv[1] if len(sys.argv) > 1 else 'gissa_music.wav', 'w') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((L * 32767).astype(np.int16).tobytes())
print('ok')
