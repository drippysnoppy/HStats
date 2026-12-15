"""Lagfilm (1080x1920): scener enligt cfg.order. python render_lag.py cfg.json ut.mp4 <loggor> [frames]
Sparar också stillbilder 1080x1350 (ut-1.png ...) för karusell."""
import json, os, shutil, subprocess, sys, tempfile
from playwright.sync_api import sync_playwright
here = os.path.dirname(os.path.abspath(__file__)); pf = os.path.join(here, "..", "player-focus")
cfg_path, out, logos = sys.argv[1:4]; what = sys.argv[4] if len(sys.argv) > 4 else "video"
cfg = json.load(open(cfg_path)); work = tempfile.mkdtemp()
shutil.copy(os.path.join(here, "template-lag.html"), work); shutil.copy(os.path.join(pf, "common.css"), work)
os.symlink(os.path.realpath(os.path.join(pf, "node_modules")), os.path.join(work, "node_modules"))
[shutil.copy(os.path.join(logos, f), work) for f in os.listdir(logos) if f.endswith(".png")]
open(os.path.join(work, "cfg.js"), "w").write("window.CFG=" + json.dumps(cfg, ensure_ascii=False) + ";")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome")
    pg = b.new_page(viewport={"width": 1080, "height": 1920})
    pg.goto("file://" + os.path.join(work, "template-lag.html")); pg.wait_for_timeout(900)
    DUR = pg.evaluate("window.TOTAL"); stills = pg.evaluate("window.STILLS"); N = int(DUR * 30)
    if what == "frames":
        from PIL import Image
        ts = stills + [DUR - 3.2, DUR - .6]; ims = []
        for t in ts:
            pg.evaluate(f"draw({t})"); pg.screenshot(path=work + "/x.png"); ims.append(Image.open(work + "/x.png").convert("RGB").crop((0, 150, 1080, 1500)).resize((432, 540)))
        c = Image.new("RGB", (432 * 5, 540 * 2))
        for i, im in enumerate(ims[:10]): c.paste(im, (432 * (i % 5), 540 * (i // 5)))
        c.save(out); b.close(); sys.exit()
    base = out[:-4]
    for i, t in enumerate(stills):
        pg.evaluate(f"draw({t})"); pg.screenshot(path=f"{base}-{i+1}.png", clip={"x": 0, "y": 150, "width": 1080, "height": 1350})
    fr = os.path.join(work, "f"); os.mkdir(fr)
    for i in range(N):
        pg.evaluate(f"draw({2.5 if i==0 else i/30})"); pg.screenshot(path=f"{fr}/f{i:04d}.jpg", type="jpeg", quality=92)
    b.close()
bed = os.path.join(work, "bed.wav"); sy = os.path.join(work, "synth.py")
open(sy, "w").write(open(os.path.join(pf, "synth.py")).read().replace("DUR=24.0", f"DUR={DUR+1}"))
subprocess.run([sys.executable, sy, bed], check=True)
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", "30", "-i", f"{fr}/f%04d.jpg", "-i", bed, "-filter:a", f"volume=0.3,afade=t=out:st={DUR-0.7}:d=0.7",
    "-c:v", "libx264", "-crf", "18", "-preset", "veryfast", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-t", str(DUR), "-movflags", "+faststart", out], check=True)
print("klar:", out, DUR)
