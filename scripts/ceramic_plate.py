"""Original glazed heavy-tile contact and low pressure body.
No sampled effects, no musical note pattern. Authoring only.
"""
import numpy as np
from scipy import signal

def tile(t,fs,at,seed,mass=1.,length=.14,rub=.6):
    rng=np.random.default_rng(seed)
    q=np.maximum(t-at,0)
    live=t>=at
    # Short rounded contact, damped inharmonic plate resonances, thick body.
    # No bright sustained partial and no single-sample ignition-like tick.
    attack=np.minimum(q/.0045,1)*live
    body=np.zeros_like(t)
    for f,a,decay in [(128,.76,.065),(244,.67,.057),(391,.55,.033),(668,.39,.027),(1037,.25,.016),(1680,.10,.011)]:
        fq=f/mass*(1+.045*np.exp(-q/.020))
        body+=a*np.sin(2*np.pi*np.cumsum(fq)/fs+rng.uniform(-.35,.35))*np.exp(-q/(decay*mass))
    body*=attack
    def noise(lo,hi):
        r=signal.sosfilt(signal.butter(2,[lo,hi],btype='bandpass',fs=fs,output='sos'),rng.normal(size=len(t)))
        return r/max(np.std(r),1e-8)
    # Uneven slip-stick contacts as a heavy slab rotates against its edge.
    pulses=np.zeros_like(t)
    for delay,amp in [(0,1),(.019,.54),(.037,.37),(.057,.24)]:
        s=np.maximum(q-delay,0)
        pulses+=amp*(q>=delay)*np.minimum(s/.0035,1)*np.exp(-s/.0105)*live
    grit=rub*pulses*(.44*noise(320,1250)+.20*noise(1250,3500))
    n=.40*body+grit
    z=np.clip((length-q)/.022,0,1)
    n*=z
    return n/max(np.max(abs(n)),1e-8)

def weight(t,fs,at,seed,span=.18,mass=1.):
    rng=np.random.default_rng(seed)
    q=np.maximum(t-at,0)
    x=np.clip(q/span,0,1)
    e=(t>=at)*np.minimum(q/.018,1)*np.exp(-q/(span*.34))*np.clip((span-q)/.029,0,1)
    f=(111-47*x)/mass
    phase=2*np.pi*np.cumsum(f)/fs
    r=signal.sosfilt(signal.butter(2,[80,300],btype='bandpass',fs=fs,output='sos'),rng.normal(size=len(t)))
    return e*(.65*np.sin(phase)+.20*np.sin(phase*1.89+.5)+.22*r/max(np.std(r),1e-8))

def soften(x,fs):
    """Gentle high shelf: keep attack definition, damp sharp upper grit."""
    low=signal.sosfilt(signal.butter(2,3400,fs=fs,output='sos'),x,axis=0)
    return .69*x+.31*low
