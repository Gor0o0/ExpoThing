"""Original contact synthesis: rough floor friction and damped thick-wall modes.
No recording of a cup, no pitched sample, no motor. Authoring only.
"""
import numpy as np
from scipy import signal

def contact(t,fs,impacts,seed,body=1.0):
    """Finite rough impulses excite a hollow, heavily damped inharmonic body."""
    rng=np.random.default_rng(seed)
    force=np.zeros_like(t)
    for at,amp in impacts:
        n=int(at*fs); length=min(len(t)-n,int(fs*rng.uniform(.016,.043)))
        if n<0 or length<=0: continue
        u=np.arange(length)/fs
        envelope=np.minimum(u/.006,1)*np.exp(-u/.011)
        force[n:n+length]+=amp*envelope*(.55+.45*rng.uniform(-1,1,length))
    # Coarse granular rubbing (not the single click of a thin metal rim).
    r=signal.sosfilt(signal.butter(2,[190,1850],btype='bandpass',fs=fs,output='sos'),rng.normal(size=len(t)))
    r/=np.std(r)
    texture=force*r*.32
    # Short decays and lower, uneven mode spacing keep the surface thick.
    response=np.arange(int(fs*.19))/fs
    ir=sum(w*np.sin(2*np.pi*f*body*response+ph)*np.exp(-response/d)
           for f,w,d,ph in [(118,1,.062,.1),(223,.65,.039,.2),(371,.48,.033,.6),(607,.27,.021,1.1),(916,.12,.016,2)])
    # Excitation by contact impulses, not continuous melodic tones.
    excite=np.diff(force,prepend=0)
    resonant=signal.fftconvolve(excite,ir,mode='full')[:len(t)]
    return .39*resonant+texture

def rolling(t,fs,start,end,seed,body=1.0):
    """Increasing, imperfect rim contact rate with changing wobble strength."""
    rng=np.random.default_rng(seed)
    events=[]; at=start
    while at<end-.035:
        u=(at-start)/(end-start)
        taper=min(1.,u*9,(1-u)*7)
        rate=7+32*u**1.45
        events.append((at,taper*rng.uniform(.52,1.10)*(1+.18*np.sin(2*np.pi*u*4))))
        at+=rng.uniform(.83,1.16)/rate
    return contact(t,fs,events,seed+1,body)
