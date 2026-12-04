"""Renderar en matchrapport-video (1080x1920, ~14,5 s, 30 fps) från en cfg.json.
Användning: python render.py cfg.json ut.mp4 <mapp med lagloggor> [--frames 0,3,6,9,15]
Kräver: playwright (Chrome), ffmpeg, numpy, @fontsource/oswald (node_modules delas med player-focus)."""
import json, os, shutil, subprocess, sys, tempfile
from playwright.sync_api import sync_playwright
here = os.path.dirname(os.path.abspath(__file__))
pf = os.path.join(here, "..", "player-focus")
cfg_path, out, logos = sys.argv[1], sys.argv[2], sys.argv[3]
only = [float(x) for x in sys.argv[5].split(",")] if len(sys.argv) > 5 and sys.argv[4] == "--frames" else None
cfg = json.load(open(cfg_path)); DUR = cfg.get("duration", 15.5)
cfg["model"] = json.load(open(os.path.join(here, "xg_logreg.json")))
work = tempfile.mkdtemp()
shutil.copy(os.path.join(here, "template.html"), work); shutil.copy(os.path.join(pf, "common.css"), work)
os.symlink(os.path.abspath(os.path.join(pf, "node_modules")), os.path.join(work, "node_modules"))
for f in {cfg["home"]["logo"], cfg["away"]["logo"], *[g["logo"] for g in cfg["goalies"]]}:
    shutil.copy(os.path.join(logos, f), work)
open(os.path.join(work, "cfg.js"), "w").write("window.CFG=" + json.dumps(cfg, ensure_ascii=False) + ";")
frames = os.path.join(work, "f"); os.mkdir(frames)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome")
    pg = b.new_page(viewport={"width": 1080, "height": 1920})
    pg.goto("file://" + os.path.join(work, "template.html")); pg.wait_for_timeout(800)
    if only:
        for t in only:
            pg.evaluate(f"draw({t})"); pg.screenshot(path=f"{out}_{t}.png")
        sys.exit(0)
    for i in range(int(DUR * 30)):
        pg.evaluate(f"draw({cfg.get('cover', 1.8) if i == 0 else i/30})"); pg.screenshot(path=f"{frames}/f{i:04d}.jpg", type="jpeg", quality=92)
    b.close()
bed = os.path.join(work, "bed.wav")
subprocess.run([sys.executable, os.path.join(pf, "synth.py"), bed], check=True)
tmp = out + ".part.mp4"
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", "30", "-i", f"{frames}/f%04d.jpg", "-i", bed,
                "-filter:a", f"volume=0.3,afade=t=out:st={DUR-0.6}:d=0.6", "-c:v", "libx264", "-crf", "18", "-preset", "veryfast",
                "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-t", str(DUR), "-movflags", "+faststart", tmp], check=True)
os.replace(tmp, out)
print("klar:", out)
