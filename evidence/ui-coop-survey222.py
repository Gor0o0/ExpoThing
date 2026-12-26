"""Actual production Expo web client and independent guest: Real saved training host, shared western meadow survey, actual browser walking from main menu."""
import json,os,subprocess,time,socket,threading,re,tempfile,shutil,math
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from websockets.sync.client import connect
root=Path(__file__).resolve().parents[1]
env={**os.environ,'COOP_PORT':'18780','COOP_CODE':'724851','EXPO_OFFLINE':'1','CI':'1'}
# Build a valid checkpoint through the same desktop adapter, then open a fresh host.
# The separate real-socket suite creates this state from real guest damage.
save_dir=tempfile.mkdtemp(prefix='coop-survey222-ui-')
env['COOP_SAVE_DIR']=save_dir
subprocess.run(['node','-e',"const {desktopSave}=require('./scripts/coop/save.cjs');const s=desktopSave({dir:process.env.COOP_SAVE_DIR,slot:2,mode:'create'});if(!s.persist({foeHp:0,relayCompleted:true}))throw Error(s.error());s.close();"],cwd=root,env=env,check=True)

host=subprocess.Popen(['node','-e',"require('./scripts/coop/host.cjs').startHost({port:18780,code:'724851',trainingAi:false,saveSession:require('./scripts/coop/save.cjs').desktopSave({dir:process.env.COOP_SAVE_DIR,slot:2,mode:'resume'})})"],cwd=root,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
web=subprocess.Popen(['./node_modules/.bin/expo','serve',os.environ.get('COOP_WEB_DIST','dist'),'--port','8214'],cwd=root,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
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
 ready(18780);ready(8214)
 with connect('ws://127.0.0.1:18780',open_timeout=5) as peer:
  peer.send(json.dumps(dict(type='join',version=12,code='724851')))
  assert json.loads(peer.recv(timeout=5))['id']==0
  messages=[];running=threading.Event();running.set();pos=[-1.7,3.71,20]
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
    if '18780' in ws.url:
     ws.on('framereceived',lambda data:snapshots.append(json.loads(data)))
     ws.on('framesent',lambda data:outgoing.append(json.loads(data)))
   page.on('websocket',sock)
   page.goto('http://127.0.0.1:8214/',wait_until='domcontentloaded',timeout=90000)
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
   page.screenshot(path=os.environ.get('COOP_UI_MENU_SCREENSHOT','/tmp/coop222-save-slots.png'),timeout=30000)
   page.get_by_test_id('coop-mode-join').tap()
   page.get_by_test_id('coop-address').fill('127.0.0.1:18780');page.get_by_test_id('coop-code').fill('724851')
   page.get_by_test_id('coop-join').tap();page.get_by_test_id('coop-own').wait_for(timeout=90000)
   expect(page.get_by_test_id('coop-own')).to_have_text('Ты • Юки',timeout=20000)
   expect(page.get_by_test_id('coop-peer-state')).to_have_text('Игрок 2 • Лисса',timeout=20000)
   expect(page.get_by_test_id('coop-foe-hp')).to_have_text('Дух побеждён!')
   page.locator('canvas').first.wait_for(timeout=90000)

   own=lambda m:next((p for p in m.get('players',[]) if p['id']==1),None)
   remote=lambda m:next((p for p in m.get('players',[]) if p['id']==0),None)
   def state():
    return next(m for m in reversed(messages) if m['type']=='state' and own(m) and remote(m))
   expect(page.get_by_test_id('coop-survey-state')).to_have_text('Дозор двух ветров · 0/2',timeout=20000)
   expect(page.get_by_test_id('coop-survey-target')).to_contain_text('Ближний пост')
   assert page.get_by_test_id('coop-survey-mark').count()==0,'No mark button while distant'
   page.set_viewport_size(dict(width=640,height=320));page.wait_for_timeout(350)
   cdp=page.context.new_cdp_session(page)
   box=page.get_by_test_id('coop-joystick').bounding_box();sx=round(box['x']+box['width']/2);sy=round(box['y']+box['height']/2)
   def touch(kind,pts):
    cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':pts})
    page.wait_for_timeout(45)
   def drive(points):
    # Actual joystick input, not a local debug teleport. Existing route is
    # tested by deterministic Game at four frame rates for both heroes.
    touch('touchStart',[{'id':11,'x':sx,'y':sy}])
    try:
     for tx,tz in points:
      end=time.monotonic()+100
      while time.monotonic()<end:
       p=own(state());dx=tx-p['x'];dz=tz-p['z'];d=math.hypot(dx,dz)
       if d<1.0:break
       strength=1 if d>1.3 else max(.45,d*.6)
       r=42*(.12+.88*strength)
       touch('touchMove',[{'id':11,'x':round(sx+dx/d*r),'y':round(sy+dz/d*r)}])
       page.wait_for_timeout(75)
      else:raise AssertionError('Could not physically reach waypoint '+str((tx,tz))+' last pose '+str(own(state())))
      print('Actual local walking waypoint',tx,tz,round(own(state())['x'],2),round(own(state())['z'],2),flush=True)
    finally:touch('touchEnd',[])
    after=len(messages)
    wait(messages,lambda m:m['type']=='state' and own(m) and own(m)['pace']<.45,after,pump=page.wait_for_timeout)
   drive([(-15,29)])
   # Independent socket owns its player and reaches the *same* existing post.
   pos[:]=[-15,3.251609545799045,29]
   wait(messages,lambda m:m['type']=='state' and remote(m) and abs(remote(m)['x']+15)<.02,timeout=10,pump=page.wait_for_timeout)
   # Check compact landscape controls with a genuine mark visible.
   page.set_viewport_size(dict(width=640,height=320));page.wait_for_timeout(300)
   expect(page.get_by_test_id('coop-survey-mark')).to_be_visible(timeout=20000)
   hit=page.get_by_test_id('coop-survey-mark').bounding_box()
   assert page.evaluate("([x,y])=>document.elementFromPoint(x,y)?.closest('[data-testid]')?.getAttribute('data-testid')",[hit['x']+hit['width']/2,hit['y']+hit['height']/2])=='coop-survey-mark'
   page.screenshot(path=os.environ.get('COOP_UI_ROOM_SCREENSHOT','/tmp/coop222-survey-post.png'),timeout=30000)
   def mark_together(stage,trigger):
    # The independent socket confirms first, then the actual browser
    # gesture. Even a slow browser cannot lose its own mark to a stale
    # heartbeat before the partner's intent is sent.
    after=len(messages);before_tx=len(outgoing)
    peer.send(json.dumps(dict(type='survey',seq=stage+1,stage=stage)))
    ready=wait(messages,lambda m:m['type']=='state' and m['survey']['stage']==stage and m['survey']['ready']==[True,False],after,timeout=20,pump=page.wait_for_timeout)
    print('Host partner ready',stage,ready['revision'],'browser pose',own(ready),flush=True)
    try:
     trigger()
     tx=wait(outgoing,lambda m:m.get('type')=='survey' and m.get('stage')==stage,before_tx,timeout=30,pump=page.wait_for_timeout)
     next_state=wait(messages,lambda m:m['type']=='state' and m['survey']['stage']==stage+1,after,timeout=30,pump=page.wait_for_timeout)
     print('Actual browser intent',tx,'authoritative stage',next_state['survey'],'revision',next_state['revision'],flush=True)
     wait(snapshots,lambda m:m['type']=='state' and m['revision']==next_state['revision'],timeout=30,pump=page.wait_for_timeout)
    except Exception:
     print('Latest host survey snapshots',[(m['revision'],m['survey'],point) for m in messages[-20:] if m['type']=='state' for point in [(own(m) or {}).get('pace')]],flush=True)
     print('Recent actual browser sends',outgoing[-10:],flush=True)
     print('Recent browser-received survey states',[(m['revision'],m['survey']) for m in snapshots[-12:] if m['type']=='state'],flush=True)
     raise
   mark_together(0,lambda:page.get_by_test_id('coop-survey-mark').tap())
   expect(page.get_by_test_id('coop-survey-target')).to_contain_text('Западный пост',timeout=30000)
   page.set_viewport_size(dict(width=640,height=320));page.wait_for_timeout(350)
   box=page.get_by_test_id('coop-joystick').bounding_box();sx=round(box['x']+box['width']/2);sy=round(box['y']+box['height']/2)
   drive([(-25,29)])
   pos[:]=[-25,2.1483036447493196,29]
   wait(messages,lambda m:m['type']=='state' and remote(m) and abs(remote(m)['x']+25)<.02,timeout=10,pump=page.wait_for_timeout)
   expect(page.get_by_test_id('coop-survey-mark')).to_be_visible(timeout=20000)
   mark_together(1,lambda:page.keyboard.press('KeyV'))
   expect(page.get_by_test_id('coop-survey-state')).to_have_text('Дозор двух ветров · 2/2',timeout=30000)
   expect(page.get_by_test_id('coop-survey-complete')).to_have_text('Оба поста исследованы',timeout=30000)
   assert page.get_by_test_id('coop-survey-mark').count()==0
   records=json.loads(subprocess.check_output(['node','-e',"const {desktopStorage,listCoopSaves}=require('./scripts/coop/save.cjs');console.log(JSON.stringify(listCoopSaves(desktopStorage(process.env.COOP_SAVE_DIR))));"],cwd=root,env=env,text=True))
   assert records[0]['status']=='empty' and records[2]['status']=='empty' and records[1]['record']['version']==2 and records[1]['record']['progress']['survey']==2
   assert not page.evaluate("Object.keys(localStorage).some(k=>k.startsWith('wind-island:coop:v1'))")
   after=len(messages);page.get_by_test_id('coop-solo').tap()
   wait(messages,lambda m:m['type']=='state' and len(m.get('players',[]))==1,after,pump=page.wait_for_timeout)
   page.get_by_test_id('main-coop').wait_for(timeout=90000);assert page.locator('canvas').count()==0
   assert page.evaluate("Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('expothing-solo-v1-slot-')).map(k=>[k,localStorage.getItem(k)]))")==solo_before
   assert not errors,errors
   print('PASS actual main-menu co-op guest physically walked both existing western posts by joystick, touch/keyboard mark, second independent socket confirms, slot2 V2 save, no guest/solo mutations, safe menu return',flush=True)
   b.close();running.clear()
finally:
 for proc in [host,web]:
  proc.terminate()
  try:proc.wait(timeout=8)
  except subprocess.TimeoutExpired:proc.kill()
 shutil.rmtree(save_dir,ignore_errors=True)
