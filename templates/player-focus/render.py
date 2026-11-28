"""Renderar en spelarfokus-video (1080x1920, 24 s, 30 fps) från en cfg.json.
Användning: python render.py cfg.json ut.mp4 <mapp med lagloggor>
Kräver: playwright (Chrome på /usr/bin/google-chrome), ffmpeg, numpy, npm-paketet @fontsource/oswald i mallmappen."""
import json, os, shutil, subprocess, sys, tempfile
from playwright.sync_api import sync_playwright
here = os.path.dirname(os.path.abspath(__file__))
cfg_path, out, logos = sys.argv[1], sys.argv[2], sys.argv[3]
cfg = json.load(open(cfg_path))
work = tempfile.mkdtemp()
for f in ("template.html", "common.css"):
    shutil.copy(os.path.join(here, f), work)
if os.path.isdir(os.path.join(here, "node_modules")):
    os.symlink(os.path.join(here, "node_modules"), os.path.join(work, "node_modules"))
for f in {cfg["logo"], *[r[1] for r in cfg["top5"]]}:
    shutil.copy(os.path.join(logos, f), work)
open(os.path.join(work, "cfg.js"), "w").write("window.CFG=" + json.dumps(cfg, ensure_ascii=False) + ";")
frames = os.path.join(work, "f"); os.mkdir(frames)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome")
    pg = b.new_page(viewport={"width": 1080, "height": 1920})
    pg.goto("file://" + os.path.join(work, "template.html")); pg.wait_for_timeout(800)
    for i in range(720):
        # Bildruta 0 = omslag (kroken färdig), så TikTok/YouTube aldrig visar en svart miniatyr.
        pg.evaluate(f"draw({2.5 if i == 0 else i/30})"); pg.screenshot(path=f"{frames}/f{i:04d}.jpg", type="jpeg", quality=92)
    b.close()
bed = os.path.join(work, "bed.wav")
subprocess.run([sys.executable, os.path.join(here, "synth.py"), bed], check=True)
tmp = out + ".part.mp4"
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", "30", "-i", f"{frames}/f%04d.jpg", "-i", bed,
                "-filter:a", "volume=0.3", "-c:v", "libx264", "-crf", "18", "-preset", "veryfast", "-pix_fmt", "yuv420p",
                "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", tmp], check=True)
os.replace(tmp, out)
print("klar:", out)
