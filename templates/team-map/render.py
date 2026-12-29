"""Lagkarta (30 s, 1080x1920): lagen rör sig match för match i ett rutnät. Data = rader ur league_team_match_stats.
python render.py data.json <HA|SHL> <mal|xg|special> ut.mp4 <loggor> <SHL-5v5-video för ljudet> [frames]"""
import json,sys,os,shutil,subprocess,tempfile
from playwright.sync_api import sync_playwright
data,L,kind,out,logos,aud=sys.argv[1:7]; fr=len(sys.argv)>7; here=os.path.dirname(os.path.abspath(__file__))
N={"AIK":("AIK","AIK"),"Almtuna IS":("Almtuna","Almtuna_IS"),"BIK Karlskoga":("Karlskoga","BIK_Karlskoga"),"IK Oskarshamn":("Oskarshamn","IK_Oskarshamn"),"Kalmar HC":("Kalmar","Kalmar_HC"),
"Leksands IF":("Leksand","Leksands_IF"),"MoDo Hockey":("Modo","MoDo_Hockey"),"Mora IK":("Mora","Mora_IK"),"Nybro Vikings":("Nybro","Nybro_Vikings"),"Östersunds IK":("Östersund","Ostersunds_IK"),
"Södertälje SK":("Södertälje","Sodertalje_SK"),"Vimmerby Hockey":("Vimmerby","Vimmerby_Hockey"),"Visby/Roma HK":("Visby/Roma","Visby_Roma_HC"),"Västerås IK":("Västerås","Vasteras_IK"),
"Björklöven":("Björklöven","Bjorkloven"),"Brynäs IF":("Brynäs","Brynas_IF"),"Djurgårdens IF":("Djurgården","Djurgardens_IF"),"Färjestad BK":("Färjestad","Farjestad_BK"),"Frölunda HC":("Frölunda","Frolunda_HC"),
"HV71":("HV71","HV71"),"Linköping HC":("Linköping","Linkoping_HC"),"Luleå Hockey":("Luleå","Lulea_Hockey"),"Malmö Redhawks":("Malmö","Malmo_Redhawks"),"Örebro Hockey":("Örebro","Orebro_Hockey"),
"Rögle BK":("Rögle","Rogle_BK"),"Skellefteå AIK":("Skellefteå","Skelleftea_AIK"),"Timrå IK":("Timrå","Timra_IK"),"Växjö Lakers":("Växjö","Vaxjo_Lakers")}
rows=[r for r in json.load(open(data))["rows"] if r["l"]==L]
K={"mal":("f","a"),"xg":("xf","xa"),"special":("pg","po","kg","ko")}[kind]
rows=[r for r in rows if all(r[k] is not None for k in K)]
teams=sorted({r["t"] for r in rows}); mon="januari februari mars april maj juni juli augusti september oktober november december".split()
c={t:[0.0]*(len(K)+1) for t in teams}; snaps=[]; lg="SHL" if L=="SHL" else "HockeyAllsvenskan"
sv=lambda x,d=1:f"{x:.{d}f}".replace(".",",")
for d in sorted({r["d"] for r in rows}):
    for r in rows:
        if r["d"]==d:
            c[r["t"]][0]+=1
            for i,k in enumerate(K): c[r["t"]][i+1]+=float(r[k])
    if min(v[0] for v in c.values())<5: continue
    if kind=="special":
        p=[[100*c[t][1]/c[t][2],100-100*c[t][3]/c[t][4]] for t in teams]; s=[sum(c[t][i] for t in teams) for i in (1,2,3,4)]; m=[100*s[0]/s[1],100-100*s[2]/s[3]]
        val=[a+b for a,b in p]; txt=lambda v:sv(v)
    else:
        p=[[c[t][1]/c[t][0],c[t][2]/c[t][0]] for t in teams]; m=[sum(x[0] for x in p)/len(p),sum(x[1] for x in p)/len(p)]
        val=[c[t][1]-c[t][2] for t in teams]; txt=(lambda v:f"{v:+.0f}") if kind=="mal" else (lambda v:("+" if v>0 else "–")+sv(abs(v)))
    o=sorted(range(len(teams)),key=lambda j:-val[j]); y,mo,da=d.split("-")
    snaps.append(dict(d=f"{int(da)} {mon[int(mo)-1]}",p=p,m=m,top=[[j,txt(val[j])] for j in o[:4]]))
b,w=o[0],o[-1]; q=lambda j:c[teams[j]]
base=dict(teams=[dict(name=N[t][0],logo=N[t][1]+".png") for t in teams],snaps=snaps,best=b,worst=w)
if kind=="mal": base.update(title="5v5 mål för vs emot",sub=lg+" · per match",chipTitle="Bäst målskillnad 5v5",q=["ANFALL","FÖRSVAR"],xl="5V5-MÅL FRAMÅT",yl="5V5-MÅL BAKÅT",yInv=True,dec=1,step=[.5,.5],
    bestT=f"{q(b)[1]:.0f} mål framåt · {q(b)[2]:.0f} bakåt",worstT=f"{q(w)[1]:.0f} mål framåt · {q(w)[2]:.0f} bakåt")
if kind=="xg": base.update(title="5v5 xG för vs emot".replace("xG",'<span style="text-transform:none">xG</span>'),sub=lg+" · per match",chipTitle='Bäst <span style="text-transform:none">xG</span>-skillnad 5v5',q=["ANFALL","FÖRSVAR"],xl="5V5-xG FRAMÅT",yl="5V5-xG BAKÅT",yInv=True,dec=1,step=[.5,.5],
    bestT=f"{sv(q(b)[1])} framåt · {sv(q(b)[2])} bakåt",worstT=f"{sv(q(w)[1])} framåt · {sv(q(w)[2])} bakåt")
if kind=="special": base.update(title="Powerplay vs boxplay",titleSize=94,sub=lg+" · procent",chipTitle="Bäst PP % + BP %",q=["POWERPLAY","BOXPLAY"],xl="POWERPLAY %",yl="BOXPLAY %",yInv=False,dec=0,step=[5,5],
    bestT=f"PP {sv(p[b][0])} % · BP {sv(p[b][1])} %",worstT=f"PP {sv(p[w][0])} % · BP {sv(p[w][1])} %")
print(teams[b],base["bestT"],"|",teams[w],base["worstT"],"|",snaps[0]["d"],snaps[-1]["d"],[(teams[j],v) for j,v in snaps[-1]["top"]])
W=tempfile.mkdtemp(); shutil.copy(here+"/template.html",W); os.symlink(os.path.realpath(here+"/../player-focus/node_modules"),W+"/node_modules")
for t in teams: shutil.copy(f"{logos}/{N[t][1]}.png",W)
open(W+"/cfg.js","w").write("window.CFG="+json.dumps(base,ensure_ascii=False))
with sync_playwright() as pw:
    br=pw.chromium.launch(executable_path="/usr/bin/google-chrome"); pg=br.new_page(viewport=dict(width=1080,height=1920)); pg.on("pageerror",lambda e:print("FEL",e)); pg.goto(f"file://{W}/template.html"); pg.wait_for_timeout(900)
    if fr:
        from PIL import Image
        im=Image.new("RGB",(1620,1920))
        for i,t in enumerate([1.2,6,13,22,24.5,29]): pg.evaluate(f"draw({t})"); pg.screenshot(path=W+"/x.png"); im.paste(Image.open(W+"/x.png").convert("RGB").resize((540,960)),(540*(i%3),960*(i//3)))
        im.save(out); sys.exit()
    for i in range(908): pg.evaluate(f"draw({29 if i==0 else i/30})"); pg.screenshot(path=f"{W}/f{i:04d}.jpg",type="jpeg",quality=93); 
subprocess.run(["ffmpeg","-y","-loglevel","error","-framerate","30","-i",W+"/f%04d.jpg","-i",aud,"-map","0:v","-map","1:a","-c:v","libx264","-crf","18","-preset","veryfast","-pix_fmt","yuv420p","-c:a","copy","-t","30.266","-movflags","+faststart",out],check=True); print("klar",out)
