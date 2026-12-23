"""Original pressure arc synthesis from observed reference timing/bands.
The reference recording is not used as synthesis input or distributed.
"""
import numpy as np
from scipy import signal

def pressure_arc(t,fs,at,seed,stretch=1.,weight=1.,edge=1.):
    rng=np.random.default_rng(seed)
    q=np.maximum(t-at,0)/stretch
    live=(t>=at)
    def noise(lo,hi):
        r=signal.sosfilt(signal.butter(2,[lo,hi],btype='bandpass',fs=fs,output='sos'),rng.normal(size=len(t)))
        return r/max(np.std(r),1e-8)
    def smooth(a,b):
        u=np.clip((q-a)/(b-a),0,1);return u*u*(3-2*u)
    def e(a,b,c,d):return live*smooth(a,b)*(1-smooth(c,d))
    # Reference: broadband edge precedes the low pressure maximum by ~50 ms.
    # No metal chime or discrete pitched note; a filtered descending gust.
    treble=e(0,.009,.033,.115)
    mid=e(.001,.012,.048,.155)
    attack=.057*noise(4500,11600)*treble
    attack+=.056*noise(1450,5200)*mid*(.78+.22*np.cos(2*np.pi*q*36))
    # The body begins late: a short deep pressure roll, audible even on
    # small speakers via irregular lower midrange partials, no pure melody.
    body=e(.015,.047,.084,.185)
    f=145-72*smooth(.018,.15)
    phase=2*np.pi*np.cumsum(f)/fs
    low=.099*body*(np.sin(phase)+.25*np.sin(phase*1.73+.8))
    low+=.050*body*noise(60,230)
    low+=.035*e(.026,.062,.105,.21)*noise(200,850)
    return (edge*attack+weight*low)
