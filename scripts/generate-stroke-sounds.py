"""Original stereo wind/blade effects for the first two attack release events."""
import numpy as np
from scipy import signal
from scipy.io import wavfile
from pathlib import Path
import sys
from hard_contact import hard_contact
from pressure_arc import pressure_arc
from sliding_edge import sliding_edge
from ceramic_plate import tile, weight, soften
fs=48000
outdir=Path(sys.argv[1]);outdir.mkdir(parents=True,exist_ok=True)
for k,duration in enumerate([.34,.40]):
 t=np.arange(round(fs*duration))/fs
 rng=np.random.default_rng(90731+k)
 out=np.zeros((len(t),2),dtype=np.float64)
 def smooth(a,b):
  u=np.clip((t-a)/(b-a),0,1);return u*u*(3-2*u)
 def noise(lo,hi):
  a=signal.sosfilt(signal.butter(3,[lo,hi],btype='bandpass',fs=fs,output='sos'),rng.normal(size=len(t)))
  return a/np.std(a)
 def add(x,pan):
  out[:,0]+=x*np.sqrt((1-pan)*.5)
  out[:,1]+=x*np.sqrt((1+pan)*.5)
 def sine(f,ph=0):return np.sin(2*np.pi*np.cumsum(np.broadcast_to(f,t.shape))/fs+ph)
 # Each physical slash starts with a hard textured attack. The short
 # sweep behind it is quieter, not a fully sustained cloth-like whoosh.
 for j,offset in enumerate([0] if k==0 else [0,.084]):
  u=np.clip((t-offset)/(.26 if k==0 else .30),0,1)
  env=smooth(offset,offset+.009)*(1-smooth(offset+.044,offset+.16))
  pan=((-1)**(j+k))*(.84-1.68*u)
  lift=np.sin(np.pi*u)**1.25
  breath=noise(225,980)*(1-lift*.5)+noise(650,2400)*lift*.33
  add(env*breath*(.040 if j==0 else .030),pan)
  # Small inharmonic rim contacts and low-mid body dominate the transient.
  add((.113 if j==0 else .10)*hard_contact(t,fs,offset+.008,972+k*10+j,.88+k*.07,.156 if j==0 else .125),pan*.66)
  add(pressure_arc(t,fs,offset+.006,1701+k*10+j,1.04 if k==0 else .91,1.14 if j==0 else .88,.68),pan*.72)
  slide,slidePan=sliding_edge(t,fs,offset+.028,.267 if k==0 else .229,9021+k*10+j,(-1)**(j+k))
  add((.064 if j==0 else .052)*slide,slidePan)
  add((.096 if j==0 else .079)*tile(t,fs,offset+.015,5580+k*10+j,1.08+k*.08,.14,.56),pan*.52)
  add((.079 if j==0 else .063)*weight(t,fs,offset+.039,3010+k*10+j,.19,1.+k*.12),pan*.2)
  q=np.maximum(t-offset-.008,0)
  thick=(t>=offset+.008)*np.minimum(q/.003,1)*np.exp(-q/.039)
  add(.027*thick*sine(111+71*np.exp(-q/.018)),pan*.30)
 out=soften(out,fs)
 out*= (1-smooth(duration-.04,duration-.003))[:,None]
 out=np.tanh(out*2.40)*.78
 print(k+1,len(t)/fs,round(np.max(abs(out)),3),round(np.sqrt(np.mean(out**2)),3))
 wavfile.write(outdir/f'slash-{k+1}.wav',fs,np.int16(out*32767))
