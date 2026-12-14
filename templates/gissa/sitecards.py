"""Skärmdumpar av sajtens riktiga JVM 2026-spelarkort (medlemsvy) via lokal vite-harness (port 5199)."""
import sys, base64, json, re
from playwright.sync_api import sync_playwright
FLAGS = {'Sweden': '/home/claude/jvmvid/flag_SWE.svg'}
OSW = base64.b64encode(open('/root/.fonts/Oswald-700.ttf', 'rb').read()).decode()
CSS = "@font-face{font-family:'Oswald';font-weight:100 900;src:url(data:font/ttf;base64,%s)}" % OSW
def slug(n): return re.sub(r'[^a-z]+', '_', n.lower().replace('ä','a').replace('ö','o').replace('å','a').replace('é','e')).strip('_')
def flag_route(r):
    for k, f in FLAGS.items():
        if k in r.request.url: return r.fulfill(body=open(f).read(), content_type='image/svg+xml')
    r.abort()
def grab(names, team='SWE'):
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1200, 'height': 1400}, device_scale_factor=3)
        pg.route('**/upload.wikimedia.org/**', flag_route)
        pg.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body=CSS, content_type='text/css'))
        pg.route('https://assets.nhle.com/**', lambda r: r.abort())
        pg.goto('http://127.0.0.1:5199/harness.html'); pg.wait_for_function('window.__ready', timeout=60000); pg.wait_for_timeout(800)
        pg.click('nav >> text=Spelarkort'); pg.wait_for_timeout(1000)
        if team != 'SWE': pg.click(f'#panel button:has-text("{team}")'); pg.wait_for_timeout(1000)
        pg.wait_for_timeout(800)
        got = {}
        for a in pg.query_selector_all('article.rc'):
            t = a.inner_text().upper()
            for n in names:
                if n.upper() in t:
                    out = f'/home/claude/jvmvid/assets/card_{slug(n)}.png'; a.screenshot(path=out); got[n] = out
        b.close(); return got
if __name__ == '__main__':
    print(grab(json.loads(sys.argv[1]), sys.argv[2] if len(sys.argv) > 2 else 'SWE'))
