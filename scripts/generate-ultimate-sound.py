"""Original procedural cinematic sound. No external samples."""
import numpy as np
from scipy import signal
from scipy.io import wavfile
from pathlib import Path
import sys
from ceramic_contact import contact, rolling
fs=48000; dur=6.05
t=np.arange(round(fs*dur))/fs
rng=np.random.default_rng(358519)
out=np.zeros((len(t),2),dtype=np.float64)
def ease(a,b):
 x=np.clip((t-a)/(b-a),0,1);return x*x*(3-2*x)
def env(a,b,c,d):return ease(a,b)*(1-ease(c,d))
def tone(f,phase=0):
 f=np.asarray(f)
 return np.sin(2*np.pi*np.cumsum(np.broadcast_to(f,t.shape))/fs+phase)
def noise(lo,hi):
 sos=signal.butter(3,[lo,hi],btype='bandpass',fs=fs,output='sos')
 x=signal.sosfilt(sos,rng.normal(size=len(t)))
 return x/np.std(x)
def add(x,pan=0):
 out[:,0]+=x*np.sqrt((1-pan)*.5)
 out[:,1]+=x*np.sqrt((1+pan)*.5)
def hit(at,decay,f,amount,pan=0,mod=0):
 q=np.maximum(t-at,0)
 e=(t>=at)*np.exp(-q/decay)*np.minimum(q/.012,1)
 add(amount*e*tone(f+mod*np.exp(-q/.17),phase=.3),pan)
def wind(lo,hi,amount,shape,pan):
 add(noise(lo,hi)*amount*shape,pan)
# Seal: muted airy foundation and resonant, glassy intervals as the square opens.
build=env(.02,.38,1.10,1.48)
wind(180,1500,.038,build,-.25);wind(410,2900,.027,build,.35)
add((tone(72)+.42*tone(144,1.1))*build*.028)
add(.075*contact(t,fs,[(.11,1),(.25,.65),(.52,.72),(.61,.45)],220, .91),-.18)
# Raised sword: three independent inward rushing layers. Pitched pressure
# rises with the first white flash and resolves into a lower, scarlet growl.
p=env(.48,1.04,2.24,2.51)
wind(70,550,.060,p,-.55);wind(110,850,.048,p,.55)
wind(670,3300,.039,p*(.68+.32*np.sin(2*np.pi*(t*2.7+t*t*.58))),.15)
add(.055*tone(58+34*ease(1.34,2.4))*p)
for i in range(3):
 q=env(1.47+i*.12,1.64+i*.12,1.91+i*.10,2.27+i*.09)
 wind(300+i*180,2900+i*600,.075,q,[-.72,.70,.08][i])
 add(.018*tone(160+95*ease(1.48,2.4)+i*17)*q,[-.6,.6,0][i])
# Scarlet blade: brief restrained electric harmonics before abrupt vacuum.
scar=env(1.84,2.06,2.43,2.52)
add(.065*(tone(46)+.34*tone(92,1.1)+.15*tone(138,2.5))*scar)
wind(900,6200,.026,scar,-.18)
# Graphic slash: single short metallic/air stroke followed by real space.
cut=env(2.515,2.535,2.60,2.79)
wind(290,4200,.15,cut,.1)
hit(2.532,.095,125,.09,mod=85)
hit(2.536,.09,379,.019,.28,mod=42)
# Quiet held monochrome: thin suspended line, very low wind, not a wall of noise.
hold=env(3.43,3.54,4.14,4.22)
add(.032*(tone(91)+.42*tone(146,.6)+.25*tone(229,1.9))*hold*(.8+.2*np.sin(t*23)),-.15)
wind(140,650,.018,hold,.2)
# Impact synced precisely to ULT_IMPACT=4.25. Layered pressure and flying fragments.
impact=env(4.245,4.262,4.38,4.78)
wind(40,290,.18,impact,0)
wind(240,1900,.116,impact,-.15)
wind(1400,6000,.075,env(4.248,4.256,4.30,4.48),.17)
hit(4.25,.285,47,.23,mod=38)
hit(4.263,.19,73,.09,mod=53)
add(.09*contact(t,fs,[(4.25,1.1),(4.31,.45)],445,.73),-.1)
for i in range(13):
 at=4.28+i*.065+rng.uniform(0,.04)
 pan=rng.uniform(-.75,.75);f=rng.uniform(165,570)
 hit(at,rng.uniform(.035,.075),f,.012*(1-i*.045),pan,mod=rng.uniform(-40,50))
wind(100,950,.046,env(4.45,4.61,5.08,5.75),-.4)
wind(400,2950,.025,env(4.43,4.70,5.20,5.84),.5)
# The rotating air is chopped by a three-lobe moving pressure front.
# Integrate the blade-pass rate instead of multiplying frequency by time:
# 11 -> 44 pulses/s, so acceleration is smooth, not a motor pitch sweep.
rotor_u=np.clip((t-.75)/1.69,0,1)
blade_rate=11+33*rotor_u**1.32
blade_phase=2*np.pi*np.cumsum(blade_rate)/fs
rotor_amount=env(.75,.99,2.38,2.49)
def blade_pass(phase):
 return .16+1.86*(.5+.5*np.cos(phase))**2.25

# Three separate air vortices, not another constant layer of white noise.
# They cross the stereo field and climb/descend in pitch, with a pronounced
# Doppler-style bend on the close pass. Only the gathering phase changes.
def vortex(start,end,phase,amount,base,turns):
 u=np.clip((t-start)/(end-start),0,1)
 rise=ease(start,start+.075)
 fall=1-ease(end-.13,end)
 shape=rise*fall
 spin=phase+2*np.pi*(turns*u+.15*u*u)
 pan=.86*np.sin(spin)
 close=.37+.63*(.5+.5*np.cos(spin))**1.5
 doppler=np.exp(-((u-.56)/.17)**2)
 sweep=base*(.72+.70*doppler+.18*u)
 breath=noise(550,1250)*(1-doppler)+noise(1250,3500)*doppler
 # The original hiss and whistle themselves pass through the rotating
 # gate. Separate the stereo phase slightly rather than adding a motor buzz.
 wind_sample=amount*shape*close*breath
 whistle=amount*.41*shape*close*(tone(sweep,phase)+.29*tone(sweep*1.93,phase/2))
 gate_l=(1-rotor_amount)+rotor_amount*blade_pass(blade_phase+phase-.34)
 gate_r=(1-rotor_amount)+rotor_amount*blade_pass(blade_phase+phase+.34)
 out[:,0]+=wind_sample*gate_l*np.sqrt((1-pan)*.5)
 out[:,1]+=wind_sample*gate_r*np.sqrt((1+pan)*.5)
 out[:,0]+=whistle*(.28+.72*gate_l)*np.sqrt((1-pan*.78)*.5)
 out[:,1]+=whistle*(.28+.72*gate_r)*np.sqrt((1+pan*.78)*.5)
vortex(.63,1.43,.2,.043,815,1.15)
vortex(1.48,2.38,-1.7,.063,1050,1.6)
vortex(1.64,2.47,2.25,.046,660,1.35)
# Short, inharmonic metallic rings: material and contact without the sound
# of an actual recorded weapon or a persistent clanky rhythm.
def steel(at,amount,pan,sharp=False):
 q=np.maximum(t-at,0)
 gate=env(at,at+.016,at+.037,at+.17)
 add(noise(270,2100)*gate*amount*.65,pan)
 add(amount*contact(t,fs,[(at,1),(at+.036,.48)],int(at*10000),1.08 if sharp else .86),pan*.8)
 # Keep only a restrained scraping edge during the actual graphic cut.
 if sharp:
  add(noise(1100,3900)*gate*amount*.24,pan)
steel(.19,.035,-.33)
steel(.57,.059,.30)
steel(1.47,.049,-.27)
steel(2.532,.102,.10,True)
# A forward-facing breath makes the blade-pass rhythm readable on phone
# speakers as a short "wurr-wurr" flutter, not an engine. The angular rate
# is the same as the vortices, with a tiny stereo propagation skew.
rotor_breath=noise(270,980)*.62+noise(980,2750)*.38
rotor_air=env(.91,1.12,2.37,2.495)*(.48+.52*rotor_u)
for channel,shift in ((0,-.44),(1,.44)):
 gate=(.5+.5*np.cos(blade_phase+shift))**3.0
 # Add only the pulsed component; no continuous noise bed.
 out[:,channel]+=.073*rotor_breath*rotor_air*gate
# Ceramic-like rim rolling over rough concrete under the accepted rotor.
# Keep the latter audible, with a large, hollow, coarse pressure body.
roll=rolling(t,fs,.69,2.50,905,.86)
add(.31*roll*env(.69,.88,2.37,2.51),-.08)
wind(125,790,.060,env(.80,1.18,2.39,2.50)*(.38+.62*blade_pass(blade_phase)),.1)
# Tail is soft, and ends before control has returned.
fade=1-ease(5.71,6.035);out*=fade[:,None]
# Smooth, bounded dynamics; headroom retained for other effects.
out=np.tanh(out*2.15)*.80
p=np.max(np.abs(out));rms=np.sqrt(np.mean(out**2))
print('seconds',dur,'peak',round(p,4),'rms',round(rms,4))
wavfile.write(sys.argv[1],fs,np.int16(out*32767))
