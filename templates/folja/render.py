"""3 spelare att följa ikväll: 14 s video 1080x1920. python render.py cfg.json ut.mp4 <loggor> [frames]"""
import json, os, shutil, subprocess, sys, tempfile
from playwright.sync_api import sync_playwright
here=os.path.dirname(os.path.abspath(__file__)); pf=os.path.join(here,"..","player-focus"); pa=os.path.join(here,"..","post-a")
cfg_path,out,logos=sys.argv[1:4]; what=sys.argv[4] if len(sys.argv)>4 else "video"
cfg=json.load(open(cfg_path)); work=tempfile.mkdtemp()
shutil.copy(os.path.join(here,"template.html"),work); shutil.copy(os.path.join(pf,"common.css"),work)
os.symlink(os.path.realpath(os.path.join(pf,"node_modules")),os.path.join(work,"node_modules"))
for p in cfg["players"]: shutil.copy(os.path.join(logos,p["logo"]),work)
open(os.path.join(work,"cfg.js"),"w").write("window.CFG="+json.dumps(cfg,ensure_ascii=False)+";")
N=420
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome")
    pg=b.new_page(viewport={"width":1080,"height":1920}); pg.goto("file://"+os.path.join(work,"template.html")); pg.wait_for_timeout(800)
    if what=="frames":
        from PIL import Image
        ts=[0,0.1,0.3,2,3.7,5,7.2,9,10.6,12,13.5,13.9]; ims=[]
        for t in ts:
            pg.evaluate(f"draw({t})"); pg.screenshot(path=work+"/x.png"); ims.append(Image.open(work+"/x.png").convert("RGB").resize((324,576)))
        c=Image.new("RGB",(324*6,576*2))
        for i,im in enumerate(ims): c.paste(im,(324*(i%6),576*(i//6)))
        c.save(out); b.close(); sys.exit()
    fr=os.path.join(work,"f"); os.mkdir(fr)
    for i in range(N):
        pg.evaluate(f"draw({1.5 if i==0 else i/30})"); pg.screenshot(path=f"{fr}/f{i:04d}.jpg",type="jpeg",quality=92)
    b.close()
bed=os.path.join(work,"bed.wav"); subprocess.run([sys.executable,os.path.join(pa,"synth14.py"),bed],check=True)
subprocess.run(["ffmpeg","-y","-loglevel","error","-framerate","30","-i",f"{fr}/f%04d.jpg","-i",bed,"-filter:a","volume=0.3,afade=t=out:st=13.3:d=0.7",
  "-c:v","libx264","-crf","18","-preset","veryfast","-pix_fmt","yuv420p","-c:a","aac","-b:a","160k","-t","14","-movflags","+faststart",out],check=True)
print("klar:",out)
