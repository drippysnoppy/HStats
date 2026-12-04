import json, os, sys, subprocess, shutil, tempfile
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from posts import P
W=os.path.dirname(os.path.abspath(__file__)); OUT=sys.argv[1]; keys=sys.argv[2].split(","); what=sys.argv[3] if len(sys.argv)>3 else "all"
os.makedirs(OUT,exist_ok=True)
def page(b,cfg,mode,h):
    open(os.path.join(W,"cfg.js"),"w").write("window.CFG="+json.dumps(cfg,ensure_ascii=False)+";window.MODE='"+mode+"';")
    pg=b.new_page(viewport={"width":1080,"height":h}); pg.goto("file://"+W+"/post.html"); pg.wait_for_timeout(700); return pg
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome")
    for k in keys:
        c=P[k]
        for l in {c["logo"],*[r[1] for r in c["top5"]]}: shutil.copy(os.path.join(W,"logos",l),W)
        if what in("all","img"):
            for i in (1,2,3):
                pg=page(b,c,f"img{i}",1350); pg.screenshot(path=f"{OUT}/{k}-{i}.png"); pg.close()
        if what in("all","video","frames"):
            pg=page(b,c,"video",1920); fr=tempfile.mkdtemp()
            ts=[0,0.1,0.2,0.3,0.5,1.5,3,6.5,8,11] if what=="frames" else [2.0 if i==0 else i/30 for i in range(420)]
            for i,t in enumerate(ts):
                pg.evaluate(f"draw({t})"); pg.screenshot(path=f"{fr}/f{i:04d}.jpg",type="jpeg",quality=92)
            pg.close()
            if what=="frames":
                for i,t in enumerate(ts): shutil.copy(f"{fr}/f{i:04d}.jpg",f"{OUT}/{k}-t{t}.jpg")
                continue
            bed=os.path.join(W,"bed14.wav")
            if not os.path.exists(bed): subprocess.run([sys.executable,os.path.join(W,"synth14.py"),bed],check=True)
            out=f"{OUT}/{k}-short.mp4"
            subprocess.run(["ffmpeg","-y","-loglevel","error","-framerate","30","-i",f"{fr}/f%04d.jpg","-i",bed,"-filter:a","volume=0.3",
              "-c:v","libx264","-crf","18","-preset","veryfast","-pix_fmt","yuv420p","-c:a","aac","-b:a","160k","-shortest","-movflags","+faststart",out],check=True)
            print("klar",out)
    b.close()
