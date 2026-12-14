"""Skottkarta: motståndarnas skott på mål mot en målvakt (JVM 2026), sajtens rinkmarkeringar, renderad via Playwright."""
import json, sys
from playwright.sync_api import sync_playwright
D = json.load(open('/home/claude/shl-analytics-hub/jvm-data/core.json'))
def attack_dir(points, home):
    votes = {}
    for p in points:
        if p['x'] == .5: continue
        side = 1 if p['x'] > .5 else -1; w = 3 if p['result'] == 'goal' else 1
        votes[p['period']] = votes.get(p['period'], 0) + (side if p['team'] == home else -side) * w
    known = [(k, v) for k, v in votes.items() if v != 0]
    def f(period):
        v = votes.get(period, 0)
        if v: return v > 0
        cur = 4 if period == 'OT' else int(period)
        ks = sorted([kv for kv in known if kv[0] != 'OT'], key=lambda kv: abs(int(kv[0]) - cur))
        if not ks: return None
        return (ks[0][1] > 0) != (abs(int(ks[0][0]) - cur) % 2 == 1)
    return f
def shots_against(team, keeper_id):
    out = []
    for g in D['games']:
        if team not in (g['home'], g['away']): continue
        ks = [k for k in (g.get('keepers') or {}).get(team, []) if k['code'] == 'GOL_KPR_IN']
        if {k['id'] for k in ks} != {keeper_id}: continue
        opp = g['away'] if g['home'] == team else g['home']
        ev = [e for e in g['shotEvents'] if e.get('x') is not None]
        f = attack_dir(ev, g['home'])
        for e in ev:
            if e['team'] != opp or e['result'] not in ('save', 'goal'): continue
            h = f(e['period'])
            if h is None: continue
            right = h if opp == g['home'] else not h
            x, y = (e['x'], e['y']) if right else (1 - e['x'], 1 - e['y'])
            out.append(dict(x=x * 900, y=y * 450, goal=e['result'] == 'goal', g=g['id']))
    return out
def rink():
    circ = lambda x, y, r: f'<circle cx="{x}" cy="{y}" r="{r}"/>'
    circles = [[150,120],[150,330],[750,120],[750,330]]; neutral = [[342.5,120],[342.5,330],[557.5,120],[557.5,330]]
    hs = ''.join(circ(x,y,67.5) + ''.join(f'<path d="M{x+dx} {y-66.285}v-9M{x+dx} {y+66.285}v9"/>' for dx in (-12.75,12.75)) for x,y in circles)
    nets = ''
    for x, d in ((60,-1),(840,1)):
        b = x + d*16.5
        nets += f'<path d="M{x} 211.3H{b-d*5}Q{b} 211.3 {b} 216.3V233.7Q{b} 238.7 {b-d*5} 238.7H{x}"/><path d="M{x+d*5.5} 212v26M{x+d*11} 212v26M{x} 220.4H{b}M{x} 229.6H{b}" stroke="#b9c4d2" stroke-width=".9" fill="none"/>'
    return ('<defs><clipPath id="bd"><rect width="900" height="450" rx="127.5"/></clipPath></defs><g clip-path="url(#bd)"><rect width="900" height="450" fill="#eaf4fb"/>'
      '<g fill="none" stroke="#5576a7" stroke-width="3"><path d="M320 0V450M580 0V450"/><path d="M450 0V450" stroke-dasharray="24 24"/>' + circ(450,225,67.5) + '</g>'
      '<g fill="none" stroke="#c75062" stroke-width="2"><path d="M60 0V450M840 0V450"/><path d="M60 197.55a27.45 27.45 0 0 1 0 54.9M840 197.55a27.45 27.45 0 0 0 0 54.9" fill="#bee1f4"/>' + hs + '</g>'
      '<g stroke="#c75062" stroke-width="2.2" fill="#ffffff">' + nets + '</g><g fill="#4a658d">' + circ(450,225,2.25) + ''.join(circ(x,y,4.5) for x,y in circles+neutral) + '</g></g>'
      '<rect x="2" y="2" width="896" height="446" rx="125.5" fill="none" stroke="#344c6b" stroke-width="4"/>')
if __name__ == '__main__':
    team, kid, out = sys.argv[1], sys.argv[2], sys.argv[3]
    S = shots_against(team, kid)
    print(len(S), sum(s['goal'] for s in S), sorted({s['g'] for s in S}))
    json.dump([dict(x=s['y'] * 3, y=(900 - s['x']) * 3, goal=s['goal'], g=s['g']) for s in S], open(out.replace('.png', '.json'), 'w'))
    if len(sys.argv) > 4 and sys.argv[4] == 'empty': S = []
    S.sort(key=lambda s: s['goal'])
    dots = ''.join(f'<circle cx="{s["x"]:.1f}" cy="{s["y"]:.1f}" r="{13 if s["goal"] else 9}" fill="{"#e0364b" if s["goal"] else "#3b8cff"}" fill-opacity="{1 if s["goal"] else .8}" stroke="#0b1220" stroke-width="2"/>' for s in S)
    # högra halvan (x 450–900), roterad så att målet ligger överst
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 450 450" width="1350" height="1350"><g transform="matrix(0,-1,1,0,0,900)">{rink()}{dots}</g></svg>'
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1350, 'height': 1350})
        pg.set_content(f'<html><body style="margin:0;background:transparent">{svg}</body></html>')
        pg.locator('svg').screenshot(path=out, omit_background=True); b.close()
