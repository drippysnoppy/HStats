"""Snabb TikTok: xG för/emot + spridningsdiagram + spindel (15,5 s, 1080x1920).
python render.py cfg.json ut.mp4 <loggor> [frames]"""
import json, os, shutil, subprocess, sys, tempfile
from playwright.sync_api import sync_playwright
here = os.path.dirname(os.path.abspath(__file__)); pf = os.path.join(here, "..", "player-focus")
cfg_path, out, logos = sys.argv[1:4]; what = sys.argv[4] if len(sys.argv) > 4 else "video"
cfg = json.load(open(cfg_path)); work = tempfile.mkdtemp()
shutil.copy(os.path.join(here, "template.html"), work); shutil.copy(os.path.join(pf, "common.css"), work)
os.symlink(os.path.realpath(os.path.join(pf, "node_modules")), os.path.join(work, "node_modules"))
shutil.copy(os.path.join(logos, cfg["logo"]), work)
open(os.path.join(work, "cfg.js"), "w").write("window.CFG=" + json.dumps(cfg, ensure_ascii=False) + ";")
DUR = 15.5; N = int(DUR * 30)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome")
    pg = b.new_page(viewport={"width": 1080, "height": 1920})
    pg.goto("file://" + os.path.join(work, "template.html")); pg.wait_for_timeout(900)
    if what == "frames":
        from PIL import Image
        ts = [0, .2, 1.5, 3.4, 4.6, 6.2, 7.6, 8.6, 10.5, 12.2, 14.5, 15.2]; ims = []
        for t in ts:
            pg.evaluate(f"draw({t})"); pg.screenshot(path=work + "/x.png"); ims.append(Image.open(work + "/x.png").convert("RGB").resize((360, 640)))
        c = Image.new("RGB", (360 * 6, 640 * 2))
        for i, im in enumerate(ims): c.paste(im, (360 * (i % 6), 640 * (i // 6)))
        c.save(out); b.close(); sys.exit()
    fr = os.path.join(work, "f"); os.mkdir(fr)
    for i in range(N):
        pg.evaluate(f"draw({2.0 if i==0 else i/30})"); pg.screenshot(path=f"{fr}/f{i:04d}.jpg", type="jpeg", quality=92)
    b.close()
bed = os.path.join(work, "bed.wav"); subprocess.run([sys.executable, os.path.join(pf, "synth.py"), bed], check=True)
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", "30", "-i", f"{fr}/f%04d.jpg", "-i", bed, "-filter:a", f"volume=0.3,afade=t=out:st={DUR-0.7}:d=0.7",
    "-c:v", "libx264", "-crf", "18", "-preset", "veryfast", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-t", str(DUR), "-movflags", "+faststart", out], check=True)
print("klar:", out)
