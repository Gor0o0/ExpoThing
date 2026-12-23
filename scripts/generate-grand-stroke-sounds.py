"""Original stereo sound for the two geometric normal attacks."""
import numpy as np
from scipy import signal
from scipy.io import wavfile
from pathlib import Path
import sys
from hard_contact import hard_contact
from pressure_arc import pressure_arc
from sliding_edge import sliding_edge
from ceramic_plate import tile, weight, soften
fs=48000;outdir=Path(sys.argv[1]);outdir.mkdir(parents=True,exist_ok=True)
for k,duration in ((3,1.05),(4,1.18)):
 t=np.arange(round(fs*duration))/fs
 rng=np.random.default_rng(7440+k)
 out=np.zeros((len(t),2),dtype=np.float64)
 def smooth(a,b):
  u=np.clip((t-a)/(b-a),0,1);return u*u*(3-2*u)
 def env(a,b,c,d):return smooth(a,b)*(1-smooth(c,d))
 def noise(lo,hi):
  a=signal.sosfilt(signal.butter(3,[lo,hi],btype='bandpass',fs=fs,output='sos'),rng.normal(size=len(t)))
  return a/np.std(a)
 def add(x,pan):
  out[:,0]+=x*np.sqrt((1-pan)*.5)
  out[:,1]+=x*np.sqrt((1+pan)*.5)
 def sine(f,ph=0):return np.sin(2*np.pi*np.cumsum(np.broadcast_to(f,t.shape))/fs+ph)
 def flash(at,color,amp,pan,decay=.115):
  # Preserve phase start, tighten the contact with granular asperities.
  q=np.maximum(t-at,0);a=(t>=at)*np.minimum(q/.003,1)*np.exp(-q/(decay*.42))
  add(amp*1.6*hard_contact(t,fs,at,int(at*10000)+k,color/760*.82,min(.14,decay+.026)),pan*.8)
  add(amp*13.0*pressure_arc(t,fs,at,int(at*10000)+100+k,.83 if k==3 else 1.18,1.22 if k==4 else .94,.45 if k==3 else .55),pan*.82)
  slide,slidePan=sliding_edge(t,fs,at+.023,.16 if k==3 else .25,int(at*10000)+9040+k,1 if pan>=0 else -1)
  add(amp*.78*slide,.55*slidePan+.38*pan)
  add(amp*1.16*weight(t,fs,at+.035,int(at*10000)+3300+k,.19,1.06 if k==3 else 1.18),pan*.32)
  add(amp*.25*a*noise(190,1500),pan)
  add(amp*.42*a*sine(96+color*.07+46*np.exp(-q/.023)),pan*.55)
 def gust(a,b,c,d,amp,pan):
  v=env(a,b,c,d);add(amp*.48*v*noise(175,1450),pan)
  add(amp*.16*v*sine(115+105*smooth(a,b)-75*smooth(c,d)),pan*.8)
 if k==3:
  # Choreography in duel.ts::gateBeat:
  # .115–.285 hinges open, .14 left flare, .235 bridge,
  # .24–.52 rotate, .504 contact, .49–.69 turn back,
  # .67 opposite flash, .762–.922 collapse, .902 closure.
  # Each physical movement is a separate layer with distinct position,
  # impact weight, damped tile thickness and short travelling scrape.
  gust(.02,.10,.15,.28,.044,-.55)
  gust(.19,.28,.44,.53,.032,.8*np.sin(np.pi*t*2.5))
  flash(.14,735,.060,-.75,.12)
  flash(.235,1063,.025,-.25,.075)
  gust(.47,.52,.62,.71,.043,.55)
  flash(.504,873,.038,.02,.08)
  flash(.67,814,.063,.75,.115)
  gust(.66,.73,.85,.98,.038,-.32)
  flash(.902,519,.068,0,.115)
  contacts=[
      (.116,-.78,.108,1.13,.13,.61),  # left gate starts unfolding
      (.173,.74,.088,1.03,.12,.58),  # right edge opens separately
      (.235,-.36,.096,.93,.12,.73),  # bridge locks
      (.302,-.72,.079,1.19,.11,.73), # left rotational hinge
      (.362,.76,.082,1.06,.11,.68),  # right rotational hinge
      (.445,-.48,.088,1.10,.14,.78), # width reaches extended position
      (.504,.02,.115,1.17,.145,.70), # central contact
      (.558,.64,.082,.97,.105,.70),  # reverse rotation
      (.624,-.63,.081,1.12,.10,.65), # opposite reverse edge
      (.67,.78,.115,1.05,.13,.66),   # right flare
      (.766,.46,.082,1.14,.11,.75),  # begin collapse
      (.824,-.44,.102,1.19,.12,.78), # approaching center
      (.902,0,.149,1.28,.14,.64)]    # both plates close as one heavy lock
  for i,(at,pan,amp,mass,length,rub) in enumerate(contacts):
   add(amp*tile(t,fs,at,6500+i,mass,length,rub),pan)
  # Independent travelling scrape along each rotating plate, never a
  # duplicated identical sample; strong low pressure at the final lock.
  slide,p=sliding_edge(t,fs,.25,.25,6411,1)
  add(.047*slide,p*.32-.48)
  slide,p=sliding_edge(t,fs,.48,.23,6417,-1)
  add(.047*slide,p*.32+.48)
  slide,p=sliding_edge(t,fs,.767,.15,6423,1)
  add(.045*slide,p*.48)
  add(.082*weight(t,fs,.908,6508,.14,1.27),0)
 else:
  # Descending prism: falling pitch/air during approach, sharp contact
  # at .356, then a different rising glassy resonance at .48.
  fall=env(.03,.095,.34,.40)
  add(fall*.044*(.7*noise(160,850)+.45*noise(850,3200)),.12)
  add(fall*.028*sine(270-170*smooth(.06,.355)),.03)
  hit=env(.35,.362,.40,.65)
  add(.074*noise(55,480)*hit,0)
  add(.068*hit*sine(64+85*np.exp(-np.maximum(t-.356,0)/.055)),0)
  add(.105*tile(t,fs,.095,6671,1.10,.15,.65),-.42)
  add(.086*tile(t,fs,.22,6672,1.20,.12,.63),.38)
  flash(.356,1097,.081,-.10,.11)
  add(.15*tile(t,fs,.356,6673,1.30,.16,.68),0)
  add(.104*weight(t,fs,.389,6674,.24,1.2),0)
  flash(.48,783,.045,.3,.22)
  for i,at in enumerate([.445,.517,.593,.672]):
   add(.072*tile(t,fs,at,6690+i,1.08+.05*i,.13,.62),(-1)**i*.58)
  rise=env(.43,.58,.82,1.12)
  add(rise*.023*noise(200,1500),.33*np.sin(t*7))
  add(rise*.020*sine(118+64*smooth(.43,.91)),.20)
  add(.067*hard_contact(t,fs,.54,991,.79,.22),-.18)
  add(.052*hard_contact(t,fs,.76,992,.89,.16),.25)
  slide,p=sliding_edge(t,fs,.56,.42,9529,-1)
  add(.038*slide,p*.50)
 out=soften(out,fs)
 out*= (1-smooth(duration-.09,duration-.002))[:,None]
 out=np.tanh(out*2.55)*.80
 print(k,len(t)/fs,round(np.max(abs(out)),3),round(np.sqrt(np.mean(out**2)),3))
 wavfile.write(outdir/f'slash-{k}.wav',fs,np.int16(out*32767))
