"""Temporary original sound effects for committed combat events.
No external recording is used. Durations sync to stroke-audio.ts.
"""
from pathlib import Path
import sys
import numpy as np
from scipy import signal
from scipy.io import wavfile
from ceramic_plate import tile, weight, soften
from sliding_edge import sliding_edge
from pressure_arc import pressure_arc

fs=48000
outdir=Path(sys.argv[1]);outdir.mkdir(parents=True,exist_ok=True)
specs=[('seal-gather',.68),('seal-impact',1.04),('plunge-dive',.78),('plunge-impact',.92),('recall-impact',.86),('counter-gather',.46),('counter-release',.88),('dodge-perfect',.36)]
for i,(name,d) in enumerate(specs):
    t=np.arange(round(fs*d))/fs
    rng=np.random.default_rng(69279+i*1063)
    out=np.zeros((len(t),2))
    def smooth(a,b):
        u=np.clip((t-a)/(b-a),0,1);return u*u*(3-2*u)
    def env(a,b,c,e):return smooth(a,b)*(1-smooth(c,e))
    def noise(lo,hi):
        n=signal.sosfilt(signal.butter(3,[lo,hi],btype='bandpass',fs=fs,output='sos'),rng.normal(size=len(t)))
        return n/max(np.std(n),1e-8)
    def osc(freq):return np.sin(2*np.pi*np.cumsum(np.broadcast_to(freq,t.shape))/fs)
    def add(x,pan=0):
        p=np.clip(pan,-.95,.95);out[:,0]+=x*np.sqrt((1-p)*.5);out[:,1]+=x*np.sqrt((1+p)*.5)
    def touch(at,amp,mass=1.2,side=0,length=.16):
        add(amp*tile(t,fs,at,1783+i*37+int(at*1000),mass,length,.75),side)
    def thump(at,amp,mass=1.24,span=.36):
        add(amp*weight(t,fs,at,1979+i*53,span,mass))
    def scrape(at,span,amp,side):
        v,p=sliding_edge(t,fs,at,span,503+i*47+int(at*100),side);add(v*amp,p)
    def gust(at,span,amp,pan=0):
        add(amp*pressure_arc(t,fs,at,697+i*47+int(at*100),span,.95,.50),pan)
    if name=='seal-gather':
        e=env(.022,.25,.49,.665);rot=osc(9+22*smooth(.05,.53));
        add(e*(.052*noise(100,420)+.038*noise(380,1600)*(.74+.26*rot)),.55*osc(1.7+2*t))
        for at,side,amp in [(.09,-.45,.065),(.23,.36,.078),(.39,-.24,.093)]:touch(at,amp,1.3,side,.135)
        scrape(.33,.31,.043,1)
    elif name=='seal-impact':
        thump(.012,.22,1.42,.43);touch(.008,.22,1.40,0,.24);gust(.015,1.55,1.05)
        for at,side in [(.12,-.55),(.19,.52),(.29,-.25)]:touch(at,.088,1.3,side,.19)
        scrape(.047,.55,.073,-1);e=env(.07,.18,.35,.99);add(e*(.078*noise(78,240)+.028*noise(240,1100)),.48*osc(2.4+2*t))
    elif name=='plunge-dive':
        # A downward-moving rotor-like pressure build. It may stop early
        # on the actual landing, so there is no embedded ground impact.
        e=env(.02,.15,.46,.77);rot=osc(10+37*smooth(.04,.62));
        add(e*(.084*noise(95,340)+.052*noise(270,1350)*(.70+.30*rot)),.48*osc(2+4*t))
        add(e*(.024*noise(900,2800)*(.65+.35*rot)+.028*osc(175-70*smooth(.12,.67))),-.38*rot)
        scrape(.10,.52,.034,1)
    elif name=='plunge-impact':
        # Not a cloth swish: thick pressure, rounded ceramic blow, two
        # outward-moving air sheets and a low sliding tail.
        thump(.008,.29,1.44,.40);touch(.012,.21,1.35,0,.20)
        gust(.004,1.40,1.13,-.25);gust(.067,1.14,.77,.45)
        touch(.072,.11,1.28,-.45,.18);touch(.105,.09,1.32,.44,.17)
        scrape(.035,.48,.082,1);e=env(.05,.17,.32,.90);add(e*(.090*noise(65,235)+.022*noise(270,1050)),.42*osc(2.4+3*t))
    elif name=='recall-impact':
        # One grouped layer for any number of returning swords, rather
        # than stacking three identical loud samples at the same instant.
        for j,at in enumerate([.055,.15,.26]):
            side=(-1)**j*.57;touch(at,.093-.015*j,1.24,side,.14);gust(at,.88,.44,side);scrape(at,.32,.026,-1 if j%2 else 1)
        thump(.23,.09,1.5,.36);e=env(.015,.07,.27,.85);add(.048*e*noise(100,620),.59*osc(4.5-2*t))
    elif name=='counter-gather':
        e=env(.009,.10,.32,.455);rot=osc(12+28*smooth(.02,.32));
        add(e*(.08*noise(100,400)+.040*noise(500,1800)*(.76+.24*rot)),.60*osc(3+2*t));touch(.19,.087,1.19,-.4,.15);scrape(.085,.29,.037,1)
    elif name=='counter-release':
        thump(.012,.19,1.22,.33);touch(.008,.18,1.22,-.20,.20);gust(.003,1.18,1.04,-.40);gust(.064,1.1,.64,.50)
        scrape(.031,.48,.07,-1);e=env(.035,.14,.38,.87);add(e*(.068*noise(72,260)+.028*noise(250,1100)),.62*osc(2.3+2*t))
    else:
        # A short, quiet ring of wind for an actually successful dodge.
        e=env(.004,.045,.095,.35);add(e*(.063*noise(190,950)+.018*noise(1200,3200)),.74*osc(3.2+3*t));touch(.032,.050,1.28,0,.13);gust(.01,.78,.26)
    out=soften(out,fs)
    out*= (1-smooth(d-.055,d-.001))[:,None]
    out=np.tanh(out*2.0)*.79
    peak=np.max(abs(out));rms=np.sqrt(np.mean(out*out));assert peak<.79 and rms>.012
    print(name,'duration',d,'peak',round(float(peak),3),'RMS',round(float(rms),3))
    wavfile.write(outdir/(name+'.wav'),fs,np.int16(out*32767))
