import numpy as np, wave, sys
SR=44100; DUR=float(__import__("os").environ.get("DUR","18")); N=int(SR*DUR)
t_all=np.arange(N)/SR
def env(n,a=0.005,d=0.2):
    t=np.arange(n)/SR; e=np.minimum(1,t/a)*np.exp(-t/d); return e
def kick(): n=int(.35*SR); t=np.arange(n)/SR; f=50+90*np.exp(-t*30); return np.sin(2*np.pi*np.cumsum(f)/SR)*env(n,.002,.18)
def clap():
    n=int(.25*SR); x=np.random.randn(n)
    x=np.convolve(x,np.ones(6)/6,'same')-np.convolve(x,np.ones(40)/40,'same')
    e=env(n,.001,.08); return x*e*0.9
def hat(): n=int(.06*SR); x=np.random.randn(n); x=x-np.convolve(x,np.ones(4)/4,'same'); return x*env(n,.001,.02)*0.35
def note(freq,dur,kind='saw',a=.01,d=.4,det=0.0):
    n=int(dur*SR); t=np.arange(n)/SR; out=0
    for k in ([0] if not det else [-det,0,det]):
        f=freq*(2**(k/1200)); ph=(f*t)%1
        out=out+ (2*ph-1 if kind=='saw' else (np.sign(np.sin(2*np.pi*f*t)) if kind=='sq' else np.sin(2*np.pi*f*t)))
    return out*env(n,a,d)
def place(buf,x,at,g=1.0):
    if int(at*SR)>=len(buf): return
    i=int(at*SR); j=min(len(buf),i+len(x)); buf[i:j]+=x[:j-i]*g
def lp(x,k=8): return np.convolve(x,np.ones(k)/k,'same')
def hz(m): return 440*2**((m-69)/12)
def render(style,path):
    np.random.seed(1); L=np.zeros(N)
    bpm={'arena':112,'pop':124,'hype':128}[style]; b=60/bpm
    beats=int(DUR/b)+1
    if style=='arena':
        # orgel-riff (eget) + stamp-klapp
        for i in range(beats):
            place(L,kick(),i*b,0.9)
            if i%2==1: place(L,clap(),i*b,0.8)
        riff=[67,67,71,74,72,71,69,67]  # G G B D C B A G
        for r in range(2):
            for k,m in enumerate(riff):
                at=0.4+r*8*b*0.5*2+k*b*0.5
                if at<DUR-0.3: place(L,lp(note(hz(m),b*0.45,'sq',.005,.25,det=6),3),at,0.18); place(L,lp(note(hz(m+12),b*0.45,'sine',.005,.25),2),at,0.08)
        place(L,lp(note(hz(55),1.6,'saw',.01,1.0,det=8),12),2.4,0.25)  # stöt när siffran landar
    if style=='pop':
        chords=[[57,60,64],[53,57,60],[48,52,55],[55,59,62]]  # Am F C G
        for i in range(beats):
            place(L,kick(),i*b,0.9); place(L,hat(),i*b+b/2,1)
            if i%2==1: place(L,clap(),i*b,0.6)
        for c in range(int(DUR/(4*b))+1):
            ch=chords[c%4]
            for m in ch: place(L,lp(note(hz(m+12),4*b,'saw',.05,1.6,det=10),10),c*4*b,0.06)
            place(L,lp(note(hz(ch[0]-12),4*b,'saw',.01,.8),20),c*4*b,0.22)
            for s in range(8): place(L,note(hz(ch[s%3]+24),b*0.4,'sine',.003,.12),c*4*b+s*b/2,0.07)
    if style=='hype':
        # build-up till 2.4 s, drop med "horn"
        for i in range(beats):
            at=i*b
            if at<2.4:
                for s in range(2 if at<1.2 else 4): place(L,clap(),at+s*b/(2 if at<1.2 else 4),0.35+0.3*at/2.4)
            else:
                place(L,kick(),at,1.0); place(L,hat(),at+b/2,1)
                if i%2==1: place(L,clap(),at,0.7)
        horn=sum(lp(note(hz(m),1.4,'saw',.03,1.2,det=12),6) for m in (50,57,62))
        place(L,horn,2.4,0.2)
        for k,m in enumerate([62,65,69,67,65,62,60,62]):
            place(L,lp(note(hz(m),b*0.9,'sq',.005,.3),4),2.4+1.5+k*b,0.12)
    fade=np.ones(N); fn=int(.6*SR); fade[-fn:]=np.linspace(1,0,fn)
    L=L*fade; L=np.tanh(1.6*L)/np.tanh(1.6); L=L/np.max(np.abs(L))*0.85
    with wave.open(path,'w') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((L*32767).astype(np.int16).tobytes())
import sys; render('pop', sys.argv[1] if len(sys.argv)>1 else 'bed.wav')
