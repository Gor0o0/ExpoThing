"""Continuous hard-surface slip with accelerating micro-contact ripple.
Independently synthesized, no recorded sample or musical pitch.
"""
import numpy as np
from scipy import signal

def sliding_edge(t,fs,at,span,seed,direction=1.):
    rng=np.random.default_rng(seed)
    q=np.clip((t-at)/span,0,1)
    gate=(t>=at)&(t<at+span)
    def noise(lo,hi):
        r=signal.sosfilt(signal.butter(2,[lo,hi],btype='bandpass',fs=fs,output='sos'),rng.normal(size=len(t)))
        return r/max(np.std(r),1e-8)
    def smooth(u):
        u=np.clip(u,0,1);return u*u*(3-2*u)
    # The edge makes increasingly fine sliding contacts as it travels;
    # small timing variation prevents a fixed motor-like tremolo.
    rate=28+73*q**.85+4*np.sin(q*15.3)
    phase=2*np.pi*np.cumsum(rate)/fs
    grit=.60+.40*(.5+.5*np.cos(phase+.19*np.sin(q*27)))**2
    # Moving broadband resonance rather than a constant soft whoosh.
    f=smooth(q/.35)*(1-smooth((q-.54)/.46))
    mid=noise(550,2100)
    bright=noise(1600,5400)
    scratch=(.53+.47*(1-f))*mid+(.18+.82*f)*bright*.56
    tail=noise(240,830)*.38
    envelope=gate*smooth(q/.105)*(1-smooth((q-.55)/.45))
    coarse=grit*(scratch+tail)*envelope
    # Stereo sweep is continuous and never jumps between ears.
    pan=direction*(.72-1.44*smooth(q))
    return coarse,pan
