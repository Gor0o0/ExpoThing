"""Original pressure gathering and charged wind release, independent of samples."""
from pathlib import Path
import sys
import numpy as np
from scipy import signal
from scipy.io import wavfile
from ceramic_plate import tile, weight, soften
from sliding_edge import sliding_edge
from pressure_arc import pressure_arc

fs=48000
target=Path(sys.argv[1]); target.mkdir(parents=True,exist_ok=True)
for k,d in enumerate([.60,.98]):
    t=np.arange(round(fs*d))/fs
    rng=np.random.default_rng(41391+k)
    out=np.zeros((len(t),2))
    def smooth(a,b):
        u=np.clip((t-a)/(b-a),0,1); return u*u*(3-2*u)
    def noise(lo,hi):
        n=signal.sosfilt(signal.butter(3,[lo,hi],btype='bandpass',fs=fs,output='sos'),rng.normal(size=len(t)))
        return n/max(np.std(n),1e-8)
    def wave(freq): return np.sin(2*np.pi*np.cumsum(np.broadcast_to(freq,t.shape))/fs)
    def add(x,pan=0):
        out[:,0]+=x*np.sqrt((1-np.asarray(pan))*.5)
        out[:,1]+=x*np.sqrt((1+np.asarray(pan))*.5)
    if k==0:
        # A low rumbling pull with a rapidly increasing blade-pass rhythm,
        # not a motor pitch or bright magical chime.
        rise=smooth(.018,.39)*(1-smooth(.495,.599))
        rotor=wave(8+28*smooth(.045,.5))
        add(rise*(.105*noise(72,235)+.044*wave(79+26*smooth(.04,.44))),.13*rotor)
        add(rise*(.066+.032*rotor)*noise(230,1250),.66*wave(1.3+2.2*t))
        add(rise*(.018+.016*rotor)*noise(980,3250),-.35*rotor)
        for j,at in enumerate([.10,.236,.357,.439]):
            add((.055+.013*j)*tile(t,fs,at,3017+j,1.20,.135,.77),(-1)**j*.32)
        scrape,pan=sliding_edge(t,fs,.16,.41,7192,-1)
        add(.050*scrape,pan)
    else:
        # The real release is a dense low-frequency push, two overlapping
        # broad cut edges, and a long grainy ceramic/air tail.
        for j,at in enumerate([.008,.101]):
            q=np.maximum(t-at,0)
            env=smooth(at,at+.018)*(1-smooth(at+.17,at+.58))
            pan=(-1)**j*(.72-1.44*smooth(at,at+.36))
            add((.13 if j==0 else .085)*weight(t,fs,at+.018,3792+j,.37,1.25),pan*.24)
            add((.139 if j==0 else .101)*tile(t,fs,at+.016,8231+j,1.28,.19,.80),pan*.46)
            add((.096 if j==0 else .071)*env*noise(105,410),pan*.4)
            add((.042 if j==0 else .026)*env*noise(450,1850),pan)
            add(.033*env*wave(149-60*smooth(at,at+.40)),pan*.21)
            add(.60*pressure_arc(t,fs,at+.008,7130+j,1.22,.93,.58),pan)
            scrape,side=sliding_edge(t,fs,at+.045,.51,7121+j,(-1)**j)
            add(.064*scrape,side)
        tail=smooth(.18,.32)*(1-smooth(.39,.96))
        add(tail*(.057*noise(75,285)+.021*noise(290,1100)),.52*wave(2.1+3*t))
    out=soften(out,fs)
    out*= (1-smooth(d-.07,d-.001))[:,None]
    out=np.tanh(out*2.15)*.79
    print(k,'duration',d,'peak',round(float(np.max(abs(out))),3),'RMS',round(float(np.sqrt(np.mean(out*out))),3))
    wavfile.write(target/(['charged-gather.wav','charged-release.wav'][k]),fs,np.int16(out*32767))
