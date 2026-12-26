"""Record frozen Expo 254 in Chromium, with the supplied clock/camera capture adapter."""
import os,json,time,sys
from playwright.sync_api import sync_playwright
from pathlib import Path
dest=Path('captures/expo')
dest.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':844,'height':390},has_touch=True,is_mobile=True)
 page.on('pageerror',lambda e:print('ERR',str(e)[:240],flush=True))
 page.goto('http://127.0.0.1:37643/?capture=1&menu=1',wait_until='domcontentloaded',timeout=90000)
 page.get_by_test_id('main-home').wait_for(timeout=40000)
 page.screenshot(path=str(dest/'menu.png'))
 for name in ['main-solo','solo-slot-play-1']:page.get_by_test_id(name).tap()
 page.wait_for_function('window.__postDebug && window.__windDemo')
 def run(s):
  return page.evaluate('''()=>{const g=window.__windDemo.game,step=window.__windDemo.step;
   const advance=(n)=>{for(let i=0;i<n-1;i++)g.update(1/60);step();};
   '''+s+''';return [g.x,g.y,g.z,g.time,g.hero,g.rite.phase,window.__postDebug.error,window.__postDebug.camera,window.__postDebug.active]}''')
 log={}
 def snap(name,s='step()'):
  data=run(s);assert data[6]==0,data
  page.wait_for_timeout(60)
  page.screenshot(path=str(dest/(name+'.png')))
  log[name]=data
  print(name, data[:7],data[-1],flush=True)
  (dest/'expo.json').write_text(json.dumps(log))
 snap('village','advance(12)')
 sample=page.evaluate('''()=>{let res=[];const c=document.querySelector("canvas"),gl=c.getContext("webgl2")||c.getContext("webgl");for(let i=0;i<18;i++){const start=performance.now();window.__windDemo.step();gl.finish();res.push(performance.now()-start)}return {res,width:c.width,height:c.height,renderer:gl.getParameter(gl.RENDERER)}}''')
 print(sample,flush=True);(dest/'sample.json').write_text(json.dumps(sample))
 def position(x,z,a):
  return f'g.clear();g.x={x};g.z={z};g.y=g.supportY=g.surfaceAt(g.x,g.z,0);g.yaw={a};g.pitch=.128;g.face=Math.PI-g.yaw;g.vy=0;g.air=false;g.enemies=[];advance(12)'
 snap('coast',position(-5,44,3.08))
 snap('forest',position(-23,20,.8))
 snap('town',position(-2,27,-.36))
 run(position(0,20,0))
 snap('lash','g.attack();advance(18)')
 run('advance(52);g.charge=3;g.ultimate()')
 prev=0
 for tick,name in [(27,'close'),(110,'sky'),(172,'ink'),(220,'rupture'),(258,'strike'),(291,'rift'),(390,'return')]:
  snap(name,'advance('+str(tick-prev)+')');prev=tick
 run('g.switchHero();g.charge=3;advance(15)')
 snap('beam','g.attack();advance(9)')
 run('advance(28);g.ultimate()')
 snap('domain','advance(13)')
 for i in [0,1,2]:run('g.riteSkill('+str(i)+');advance(24)')
 snap('oath','advance(23)')
 snap('light','advance(28)')
 snap('restore','advance(105)')
 b.close()
