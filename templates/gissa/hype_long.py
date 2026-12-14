import numpy as np, wave, sys
SR=44100; DUR=24.0; N=int(SR*DUR)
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

def render_hype(dur, hits, path):
    global N
    N=int(dur*SR); np.random.seed(1); L=np.zeros(N); b=60/128; beats=int(dur/b)+1
    for i in range(beats):
        at=i*b
        if at<2.4:
            for s in range(2 if at<1.2 else 4): place(L,clap(),at+s*b/(2 if at<1.2 else 4),0.35+0.3*at/2.4)
        elif at<dur-0.2:
            place(L,kick(),at,1.0); place(L,hat(),at+b/2,1)
            if i%2==1: place(L,clap(),at,0.7)
    horn=lambda: sum(lp(note(hz(m),1.4,'saw',.03,1.2,det=12),6) for m in (50,57,62))
    for h in [2.4]+hits: place(L,horn(),h,0.2 if h==2.4 else 0.14)
    riff=[62,65,69,67,65,62,60,62]
    t=3.9
    while t+8*b<dur-0.5:
        for k,m in enumerate(riff): place(L,lp(note(hz(m),b*0.9,'sq',.005,.3),4),t+k*b,0.12)
        t+=16*b
    fade=np.ones(N); fn=int(.8*SR); fade[-fn:]=np.linspace(1,0,fn)
    L=L*fade; L=np.tanh(1.6*L)/np.tanh(1.6); L=L/np.max(np.abs(L))*0.85
    with wave.open(path,'w') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((L*32767).astype(np.int16).tobytes())
import sys, json
if __name__=='__main__': render_hype(float(sys.argv[1]), json.loads(sys.argv[2]), sys.argv[3])
