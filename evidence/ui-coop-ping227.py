"""Actual production Expo web client and independent guest: Real saved training host, temporary shared exploration pings, actual browser walking from main menu."""
import json,os,subprocess,time,socket,threading,re,tempfile,shutil,math
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from websockets.sync.client import connect
root=Path(__file__).resolve().parents[1]
env={**os.environ,'COOP_PORT':'18786','COOP_CODE':'724851','EXPO_OFFLINE':'1','CI':'1'}
# Build a valid checkpoint through the same desktop adapter, then open a fresh host.
# The separate real-socket suite creates this state from real guest damage.
save_dir=tempfile.mkdtemp(prefix='coop-ping227-ui-')
env['COOP_SAVE_DIR']=save_dir
subprocess.run(['node','-e',"const {desktopSave}=require('./scripts/coop/save.cjs');const s=desktopSave({dir:process.env.COOP_SAVE_DIR,slot:2,mode:'create'});if(!s.persist({foeHp:0,relayCompleted:true,survey:1}))throw Error(s.error());s.close();"],cwd=root,env=env,check=True)

host=subprocess.Popen(['node','-e',"require('./scripts/coop/host.cjs').startHost({port:18786,code:'724851',trainingAi:false,saveSession:require('./scripts/coop/save.cjs').desktopSave({dir:process.env.COOP_SAVE_DIR,slot:2,mode:'resume'})})"],cwd=root,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
web=subprocess.Popen(['./node_modules/.bin/expo','serve',os.environ.get('COOP_WEB_DIST','dist'),'--port','8220'],cwd=root,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
def ready(port):
 for _ in range(160):
  try:
   with socket.create_connection(('127.0.0.1',port),timeout=.1):return
  except OSError:time.sleep(.1)
 raise AssertionError('port not ready '+str(port))
def wait(messages,pred,after=0,timeout=20,pump=None):
 end=time.monotonic()+timeout
 while time.monotonic()<end:
  for m in messages[after:]:
   if pred(m):return m
  if pump:pump(40)
  else:time.sleep(.025)
 raise AssertionError('message not received '+str(messages[-8:]))
try:
 ready(18786);ready(8220)
 with connect('ws://127.0.0.1:18786',open_timeout=5) as peer:
  peer.send(json.dumps(dict(type='join',version=12,code='724851')))
  assert json.loads(peer.recv(timeout=5))['id']==0
  messages=[];running=threading.Event();running.set();pos=[-1.7,4.08,17]
  def drain():
   try:
    for raw in peer:messages.append(json.loads(raw))
   except Exception:pass
  def refresh():
   seq=0
   try:
    while running.is_set():
     x,y,z=pos
     seq+=1;peer.send(json.dumps(dict(type='pose',seq=seq,x=x,y=y,z=z,face=2.6,pace=0,menu=False,blocked=False)))
     time.sleep(.1)
   except Exception:pass
  threading.Thread(target=drain,daemon=True).start();threading.Thread(target=refresh,daemon=True).start()
  with sync_playwright() as p:
   b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
   page=b.new_page(viewport={'width':640,'height':320},has_touch=True,is_mobile=True,device_scale_factor=1)
   errors=[];snapshots=[];outgoing=[];page.on('pageerror',lambda e: errors.append(str(e)))
   def sock(ws):
    if '18786' in ws.url:
     ws.on('framereceived',lambda data:snapshots.append(json.loads(data)))
     ws.on('framesent',lambda data:outgoing.append(json.loads(data)))
   page.on('websocket',sock)
   page.goto('http://127.0.0.1:8220/',wait_until='domcontentloaded',timeout=90000)
   page.get_by_test_id('main-coop').wait_for(timeout=90000)
   solo_before=page.evaluate("Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('expothing-solo-v1-slot-')).map(k=>[k,localStorage.getItem(k)]))")
   page.get_by_test_id('main-coop').tap()
   page.get_by_test_id('coop-save-slot-1').wait_for(timeout=90000)
   assert page.locator('canvas').count()==0,'Save picker must not mount game GL'
   page.set_viewport_size(dict(width=844,height=390));page.wait_for_timeout(350)
   expect(page.get_by_test_id('coop-save-slot-1')).to_be_visible()
   page.get_by_test_id('coop-save-slot-2').tap()
   expect(page.get_by_test_id('coop-desktop-command')).to_contain_text('--slot 2 --create')
   page.get_by_test_id('coop-save-slot-3').focus();page.keyboard.press('Enter')
   expect(page.get_by_test_id('coop-desktop-command')).to_contain_text('--slot 3 --create')
   page.get_by_test_id('coop-save-slot-2').tap()
   expect(page.get_by_test_id('coop-desktop-command')).to_contain_text('--slot 2 --create')
   # This web host screen provides honest CLI instructions, not a fake local room.
   assert page.get_by_test_id('coop-host').count()==0
   assert not page.evaluate("Object.keys(localStorage).some(k=>k.startsWith('wind-island:coop:v1'))")
   
   page.get_by_test_id('coop-mode-join').tap()
   page.get_by_test_id('coop-address').fill('127.0.0.1:18786');page.get_by_test_id('coop-code').fill('724851')
   page.get_by_test_id('coop-join').tap();page.get_by_test_id('coop-own').wait_for(timeout=90000)
   expect(page.get_by_test_id('coop-own')).to_have_text('Ты • Юки',timeout=20000)
   expect(page.get_by_test_id('coop-peer-state')).to_have_text('Игрок 2 • Лисса',timeout=20000)
   expect(page.get_by_test_id('coop-foe-hp')).to_have_text('Дух побеждён!')
   page.locator('canvas').first.wait_for(timeout=90000)

   own=lambda m:next((p for p in m.get('players',[]) if p['id']==1),None)
   remote=lambda m:next((p for p in m.get('players',[]) if p['id']==0),None)
   def state():
    return next(m for m in reversed(messages) if m['type']=='state' and own(m) and remote(m))
   expect(page.get_by_test_id('coop-survey-state')).to_have_text('Дозор двух ветров · 1/2',timeout=20000)
   page.set_viewport_size(dict(width=640,height=320));page.wait_for_timeout(350)
   ping=page.get_by_test_id('coop-ping')
   expect(ping).to_have_text('Позвать • P',timeout=20000)
   box=ping.bounding_box()
   assert page.evaluate("([x,y])=>document.elementFromPoint(x,y)?.closest('[data-testid]')?.getAttribute('data-testid')",[box['x']+box['width']/2,box['y']+box['height']/2])=='coop-ping'
   after=len(messages);before_tx=len(outgoing);ping.tap()
   tx=wait(outgoing,lambda m:m.get('type')=='ping',before_tx,pump=page.wait_for_timeout)
   first=wait(messages,lambda m:m['type']=='state' and len(m.get('pings',[]))==1 and m['pings'][0]['actor']==1,after,pump=page.wait_for_timeout)
   mark=first['pings'][0];assert all(abs(mark[k]-own(first)[k])<1e-8 for k in ['x','y','z'])
   wait(snapshots,lambda m:m['type']=='state' and m['revision']==first['revision'],pump=page.wait_for_timeout)
   expect(ping).to_have_text('Снять метку • P',timeout=10000)
   print('Actual touch call placed at accepted owner point',tx,mark,first['revision'],flush=True)
   # Actual player motion does not drag the previously committed marker.
   after=len(messages);page.keyboard.down('KeyD');page.wait_for_timeout(450);page.keyboard.up('KeyD')
   moved=wait(messages,lambda m:m['type']=='state' and own(m) and abs(own(m)['x']-mark['x'])>.15 and any(p['actor']==1 for p in m.get('pings',[])),after,timeout=12,pump=page.wait_for_timeout)
   held=next(p for p in moved['pings'] if p['actor']==1);assert all(held[k]==mark[k] for k in ['x','y','z'])
   after=len(messages);before_tx=len(outgoing);page.keyboard.press('KeyP')
   tx=wait(outgoing,lambda m:m.get('type')=='ping',before_tx,timeout=12,pump=page.wait_for_timeout)
   cleared=wait(messages,lambda m:m['type']=='state' and not m.get('pings'),after,timeout=12,pump=page.wait_for_timeout)
   wait(snapshots,lambda m:m['type']=='state' and m['revision']==cleared['revision'],timeout=12,pump=page.wait_for_timeout)
   print('Actual keyboard toggled owner marker after real movement',tx,cleared['revision'],flush=True)
   # Independent peer creates a fixed beacon. Actual browser sees guide,
   # and its own camera drag changes arrow but never committed coordinates.
   after=len(messages);peer.send(json.dumps(dict(type='ping',seq=1)))
   shared=wait(messages,lambda m:m['type']=='state' and len(m.get('pings',[]))==1 and m['pings'][0]['actor']==0,after,pump=page.wait_for_timeout)
   beacon=shared['pings'][0];assert all(beacon[k]==remote(shared)[k] for k in ['x','y','z'])
   guide=page.get_by_test_id('coop-ping-guide');expect(guide).to_contain_text('Метка напарника',timeout=12000)
   before_arrow=guide.inner_text()[0]
   page.screenshot(path=os.environ.get('COOP_UI_ROOM_SCREENSHOT','/tmp/coop227-ping.png'),timeout=30000)
   cdp=page.context.new_cdp_session(page)
   # Start on unoccluded scene, drag across the open space above actions.
   start=page.evaluate("()=>[[440,170],[425,200],[205,170],[480,225],[220,180],[400,215]].find(([x,y])=>document.elementFromPoint(x,y)?.closest('[data-testid]')?.getAttribute('data-testid')==='coop-camera')")
   assert start,'No unoccluded camera surface'
   x,y=start;endx=x+170 if x<455 else x-170
   cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'id':13,'x':x,'y':y}]})
   cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'id':13,'x':endx,'y':y}]})
   cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
   end=time.monotonic()+8
   while time.monotonic()<end:
    page.wait_for_timeout(100)
    if guide.count() and guide.inner_text()[0]!=before_arrow:break
   else:raise AssertionError('Camera-relative arrow did not update')
   print('Actual peer marker guide changed with camera drag',before_arrow,guide.inner_text(),flush=True)
   latest=state();current=next(p for p in latest['pings'] if p['actor']==0)
   assert all(current[k]==beacon[k] for k in ['x','y','z'])
   after=len(messages);peer.send(json.dumps(dict(type='ping',seq=2)))
   wait(messages,lambda m:m['type']=='state' and not m.get('pings'),after,pump=page.wait_for_timeout)
   expect(guide).to_have_count(0,timeout=12000)
   page.set_viewport_size(dict(width=844,height=390));expect(ping).to_be_visible(timeout=12000)
   box=ping.bounding_box()
   assert page.evaluate("([x,y])=>document.elementFromPoint(x,y)?.closest('[data-testid]')?.getAttribute('data-testid')",[box['x']+box['width']/2,box['y']+box['height']/2])=='coop-ping'
   records=json.loads(subprocess.check_output(['node','-e',"const {desktopStorage,listCoopSaves}=require('./scripts/coop/save.cjs');console.log(JSON.stringify(listCoopSaves(desktopStorage(process.env.COOP_SAVE_DIR))));"],cwd=root,env=env,text=True))
   assert records[0]['status']=='empty' and records[2]['status']=='empty' and records[1]['record']['version']==2 and records[1]['record']['progress']['survey']==1
   assert not page.evaluate("Object.keys(localStorage).some(k=>k.startsWith('wind-island:coop:v1'))")
   after=len(messages);page.get_by_test_id('coop-solo').tap()
   wait(messages,lambda m:m['type']=='state' and len(m.get('players',[]))==1,after,pump=page.wait_for_timeout)
   page.get_by_test_id('main-coop').wait_for(timeout=90000);assert page.locator('canvas').count()==0
   assert page.evaluate("Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('expothing-solo-v1-slot-')).map(k=>[k,localStorage.getItem(k)]))")==solo_before
   assert not errors,errors
   print('PASS actual main-menu guest touch ping, real movement retained fixed marker, keyboard toggle, independent peer mark and real camera-relative guide, both viewport hit tests, V2 host/guest/solo unmodified, safe menu return',flush=True)
   b.close();running.clear()
finally:
 for proc in [host,web]:
  proc.terminate()
  try:proc.wait(timeout=8)
  except subprocess.TimeoutExpired:proc.kill()
 shutil.rmtree(save_dir,ignore_errors=True)
