"""Hard, non-metallic pressure transients for normal attacks only.

A short cluster of asperity collisions has a sharp onset and spatially
moving coarse texture, followed by heavily damped thick-body modes. This is
not the ongoing ultimate's soft rolling synth; it has no sustained whistle.
"""
import numpy as np
from scipy import signal

def hard_contact(t,fs,at,seed,body=1.,length=.12):
    rng=np.random.default_rng(seed)
    n=round(at*fs)
    count=max(1,min(round(length*fs),len(t)-n))
    if n<0 or n>=len(t): return np.zeros_like(t)
    q=np.arange(count)/fs
    impulses=np.zeros(count)
    # First contact transfers maximum energy. As the edge turns, the small
    # collisions arrive closer together, with uneven amplitude, then die out.
    hit=0.
    while hit<length*.78:
        a=(1-hit/(length*.80))**.8
        j=round(hit*fs)
        m=min(count-j,round(rng.uniform(.0018,.0055)*fs))
        if m>1:
            u=np.arange(m)/fs
            impulses[j:j+m]+=a*rng.uniform(.67,1.05)*np.sin(np.pi*u/(m/fs))**1.5
        hit+=rng.uniform(.010,.019)*(1-.55*hit/length)
    r=signal.sosfilt(signal.butter(2,[370,3100],btype='bandpass',fs=fs,output='sos'),rng.normal(size=count))
    r/=max(np.std(r),1e-8)
    rub=impulses*r
    # Single collision excites irregular, short-lived body resonances; very
    # little energy in the upper ringing modes, no music-like clean sine.
    kernel_q=np.arange(round(.07*fs))/fs
    kernel=sum(a*np.sin(2*np.pi*f*body*kernel_q)*np.exp(-kernel_q/d) for f,a,d in
               [(148,.8,.025),(291,.7,.018),(517,.52,.011),(832,.29,.008),(1291,.16,.005)])
    kernel/=max(np.max(np.abs(kernel)),1e-8)
    # Separate impulse excitation from granular scrape (avoid thin-metal
    # click caused by differentiating random noise at audio sample rate).
    rising=np.maximum(np.diff(impulses,prepend=0),0)
    modal=signal.fftconvolve(rising,kernel,mode='full')[:count]
    a=.62*modal+.49*rub
    # A compact sharp edge and a low body that dies faster than the wind.
    a*=np.minimum(q/.0017,1)*np.clip((length-q)/.012,0,1)
    peak=max(np.max(abs(a)),1e-8)
    out=np.zeros_like(t)
    out[n:n+count]=a/peak
    return out
