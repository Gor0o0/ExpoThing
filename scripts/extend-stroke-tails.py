"""Render connected normal attack tails from the original v65 synthesis.
Usage: generate the four dry WAVs with the two generate-* scripts first,
then python extend-stroke-tails.py input_dir output_dir.
These are natural post-release trails, not predicted attacks.
"""
from pathlib import Path
import sys
import numpy as np
from scipy import signal
from scipy.io import wavfile

src, dest=map(Path,sys.argv[1:]);dest.mkdir(parents=True,exist_ok=True)
durations=[.86,.72,1.53,1.34]
# Each layer is a continuously evolving, low-pressure resonant air trace.
# A finished attack can decay naturally even if no subsequent one happens.
for i,dur in enumerate(durations,1):
    fs,original=wavfile.read(src/f'slash-{i}.wav')
    original=original.astype(np.float64)/32768
    t=np.arange(round(dur*fs))/fs
    rng=np.random.default_rng(116903+i)
    out=np.zeros((len(t),2),dtype=np.float64)
    out[:len(original)]=original
    def smooth(a,b):
        x=np.clip((t-a)/(b-a),0,1);return x*x*(3-2*x)
    def noise(lo,hi):
        r=signal.sosfilt(signal.butter(2,[lo,hi],btype='bandpass',fs=fs,output='sos'),rng.normal(size=len(t)))
        return r/max(np.std(r),1e-8)
    if i==1:
        env=smooth(.12,.25)*(1-smooth(.34,.858))
        amt=.051;pan=.50-.95*smooth(.25,.78)
    elif i==2:
        env=smooth(.17,.30)*(1-smooth(.39,.718))
        amt=.051;pan=-.50+.95*smooth(.29,.64)
    elif i==3:
        # Connect aperture phases without replacing the tile contacts.
        # The final released geometry leaves an inertial pressure wake
        # through the interval where the next prism may begin.
        env=smooth(.088,.17)*(1-smooth(.96,1.528))
        amt=.052;pan=.50*np.sin(2*np.pi*t*1.1)
    else:
        # The next attack's preparation starts smoothly and immediately,
        # not another sudden transient: arrival of the descending prism.
        env=smooth(0,.044)*(1-smooth(.84,1.338))
        amt=.037;pan=.23*np.sin(2*np.pi*t*.8)
    # Short, coarse overlapping slip grains and slow low-mid movement.
    # No bright continuous hiss or tone resembling fabric / music.
    phase=2*np.pi*np.cumsum(34+9*np.sin(t*7)+3*np.sin(t*19))/fs
    grains=.73+.27*(.5+.5*np.cos(phase))**2
    body=noise(95,430)*.65 + noise(270,1100)*.44 + noise(720,2200)*(.15+.20*np.sin(t*9)**2)
    soft=amt*env*body*grains
    out[:,0]+=soft*np.sqrt((1-pan)*.5)
    out[:,1]+=soft*np.sqrt((1+pan)*.5)
    # Last few ms always reach exactly zero before the player stops.
    out*=(1-smooth(dur-.009,dur-.001))[:,None]
    peak=float(np.max(abs(out)))
    assert peak<.97,peak
    print(i,len(t)/fs,round(peak,3),round(np.sqrt(np.mean(out**2)),3))
    wavfile.write(dest/f'slash-{i}.wav',fs,np.int16(out*32767))
