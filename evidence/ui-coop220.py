"""Actual production Expo web client and independent guest: Main-menu integration plus analog multi-touch movement and local camera drag."""
import json,os,subprocess,time,socket,threading,re,tempfile,shutil,math
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from websockets.sync.client import connect
root=Path(__file__).resolve().parents[1]
env={**os.environ,'COOP_PORT':'18780','COOP_CODE':'724851','EXPO_OFFLINE':'1','CI':'1'}
# Build a valid checkpoint through the same desktop adapter, then open a fresh host.
# The separate real-socket suite creates this state from real guest damage.
save_dir=tempfile.mkdtemp(prefix='coop-v14-ui-')
env['COOP_SAVE_DIR']=save_dir
subprocess.run(['node','-e',"const {desktopSave}=require('./scripts/coop/save.cjs');const s=desktopSave({dir:process.env.COOP_SAVE_DIR,slot:2,mode:'create'});if(!s.persist({foeHp:4,relayCompleted:false}))throw Error(s.error());s.close();"],cwd=root,env=env,check=True)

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
   page.screenshot(path=os.environ.get('COOP_UI_MENU_SCREENSHOT','/tmp/coop220-save-slots.png'),timeout=30000)
   page.get_by_test_id('coop-mode-join').tap()
   page.get_by_test_id('coop-address').fill('127.0.0.1:18780');page.get_by_test_id('coop-code').fill('724851')
   page.get_by_test_id('coop-join').tap();page.get_by_test_id('coop-own').wait_for(timeout=90000)
   expect(page.get_by_test_id('coop-own')).to_have_text('Ты • Юки',timeout=20000)
   expect(page.get_by_test_id('coop-peer-state')).to_have_text('Игрок 2 • Лисса',timeout=20000)
   expect(page.get_by_test_id('coop-cast-field')).to_have_text('Поле',timeout=15000)
   expect(page.get_by_test_id('coop-foe-hp')).to_have_text('Учебный дух • 4/6')
   page.locator('canvas').first.wait_for(timeout=90000)
   for size in [(640,320),(844,390)]:
    page.set_viewport_size(dict(width=size[0],height=size[1]));page.wait_for_timeout(350)
    for control in ['coop-cast','coop-cast-alt','coop-attack','coop-cast-field','coop-prayer','coop-domain','coop-leave','coop-joystick','coop-jump']:
     box=page.get_by_test_id(control).bounding_box();cx=box['x']+box['width']/2;cy=box['y']+box['height']/2
     hit=page.evaluate("([x,y])=>document.elementFromPoint(x,y)?.closest('[data-testid]')?.getAttribute('data-testid')",[cx,cy])
     assert hit==control,(size,control,hit,box)
   print('All Yuki buttons, Jump, leave and joystick hit-test correctly',flush=True)
   page.set_viewport_size(dict(width=640,height=320));page.wait_for_timeout(350)
   own=lambda m:next((p for p in m.get('players',[]) if p['id']==1),None)
   def verify_jump(trigger):
    page.wait_for_timeout(300)
    after=len(messages);before_tx=len(outgoing);trigger()
    start=wait(messages,lambda m:m['type']=='state' and own(m) and own(m)['jump'] and not own(m)['jump']['done'],after,pump=page.wait_for_timeout)
    serial=own(start)['jump']['serial'];origin=own(start)
    mid=wait(messages,lambda m:m['type']=='state' and own(m) and own(m)['jump'] and own(m)['jump']['serial']==serial and 350<=own(m)['jump']['elapsedMs']<=650,after,pump=page.wait_for_timeout)
    assert own(mid)['y']>origin['y']+1.85
    done=wait(messages,lambda m:m['type']=='state' and own(m) and own(m)['jump'] and own(m)['jump']['serial']==serial and own(m)['jump']['done'],after,pump=page.wait_for_timeout)
    released=wait(messages,lambda m:m['type']=='state' and m['revision']>done['revision'] and own(m) and own(m)['jump'] is None,after,pump=page.wait_for_timeout)
    assert released['enemy']['hp']==4
    wait(outgoing,lambda m:m['type']=='pose' and m.get('jumpAck')==serial,before_tx,pump=page.wait_for_timeout)
    expect(page.get_by_test_id('coop-jump')).to_have_text('Прыжок')
   verify_jump(lambda:page.get_by_test_id('coop-jump').tap())
   page.set_viewport_size(dict(width=844,height=390));page.wait_for_timeout(300)
   verify_jump(lambda:page.keyboard.press('Space'))
   # Actual browser guest attack legitimately updates *server-owned* slot 2.
   after=len(messages);page.get_by_test_id('coop-cast').tap()
   result=wait(messages,lambda m:m['type']=='castResolved' and m['actor']==1 and m['enemyHp']==2,after,pump=page.wait_for_timeout)
   expect(page.get_by_test_id('coop-foe-hp')).to_have_text('Учебный дух • 2/6')
   records=json.loads(subprocess.check_output(['node','-e',"const {desktopStorage,listCoopSaves}=require('./scripts/coop/save.cjs');console.log(JSON.stringify(listCoopSaves(desktopStorage(process.env.COOP_SAVE_DIR))));"],cwd=root,env=env,text=True))
   assert records[0]['status']=='empty' and records[2]['status']=='empty' and records[1]['record']['progress']['foeHp']==2
   assert not page.evaluate("Object.keys(localStorage).some(k=>k.startsWith('wind-island:coop:v1'))")
   # Real CDP touch contacts generate actual browser pointer events. Verify
   # joystick analog motion and the camera-relative movement difference on
   # independent socket snapshots; a camera-only swipe is local, not a pose.
   cdp=page.context.new_cdp_session(page)
   remote=lambda m:next((p for p in m.get('players',[]) if p['id']==0),None)
   def state():
    return next(m for m in reversed(messages) if m['type']=='state' and own(m) and remote(m))
   def point(p):return (p['x'],p['z'])
   def distance(a,b):return math.hypot(a[0]-b[0],a[1]-b[1])
   def direction(a,b):return math.atan2(b[0]-a[0],b[1]-a[1])
   def turn(a,b):return abs(math.atan2(math.sin(a-b),math.cos(a-b)))
   def touch(kind,pts):
    cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':pts})
    page.wait_for_timeout(40)
   def center(testid):
    box=page.get_by_test_id(testid).bounding_box();return (round(box['x']+box['width']/2),round(box['y']+box['height']/2))
   def touchpt(id,x,y):return {'id':id,'x':x,'y':y}
   def at_camera():
    # Select an unobstructed view point rather than pressing the HUD.
    viewport=page.viewport_size
    for x,y in [(viewport['width']*.52,viewport['height']*.48),(viewport['width']*.55,viewport['height']*.40),(viewport['width']*.40,viewport['height']*.48),(viewport['width']*.48,viewport['height']*.57)]:
     hit=page.evaluate("([x,y])=>document.elementFromPoint(x,y)?.closest('[data-testid]')?.getAttribute('data-testid')",[x,y])
     if hit=='coop-camera':return (round(x),round(y))
    raise AssertionError('No unoccluded camera drag surface')
   def settled():
    after=len(messages)
    first=wait(messages,lambda m:m['type']=='state' and own(m) and own(m)['pace']<.18,after,pump=page.wait_for_timeout)
    page.wait_for_timeout(250)
    last=state()
    assert distance(point(own(first)),point(own(last)))<.025,'Movement must stop when the stick is released'
    assert distance(center('coop-joystick'),center('coop-joystick-thumb'))<=2.5,'Thumb must recenter'
    return last
   def stick_start(id=11):
    origin=state()
    sx,sy=center('coop-joystick');start=touchpt(id,sx,sy);held=touchpt(id,sx,sy-32)
    touch('touchStart',[start]);touch('touchMove',[held])
    a=len(messages)
    moving=wait(messages,lambda m:m['type']=='state' and own(m) and own(m)['pace']>.6 and distance(point(own(origin)),point(own(m)))>.12,a,pump=page.wait_for_timeout)
    assert distance(center('coop-joystick'),center('coop-joystick-thumb'))>6,'Analog thumb follows contact'
    assert point(remote(moving))==point(remote(origin)),'Partner remains independent'
    return held,origin,moving
   def verify_controls(size):
    page.set_viewport_size(dict(width=size[0],height=size[1]));page.wait_for_timeout(350)
    # First actual forward movement gives the pre-drag world direction.
    held,origin,moving=stick_start()
    heading=direction(point(own(origin)),point(own(moving)))
    touch('touchEnd',[]);still=settled()
    x,y=at_camera();cam=touchpt(22,x,y);cam_end=touchpt(22,x+90,y+12)
    # Camera-only contact should never translate or turn the network actor.
    touch('touchStart',[cam]);touch('touchMove',[cam_end]);touch('touchEnd',[])
    page.wait_for_timeout(250);looked=state()
    assert distance(point(own(still)),point(own(looked)))<.025
    assert turn(own(still)['face'],own(looked)['face'])<.025
    assert point(remote(still))==point(remote(looked)) and remote(still)['face']==remote(looked)['face']
    # Same input after the actual swipe moves in a new world-space direction:
    # this proves camera yaw changed, not merely a local gesture flag.
    held,origin,moving=stick_start()
    after_heading=direction(point(own(origin)),point(own(moving)))
    assert turn(after_heading,heading)>.30,(size,heading,after_heading)
    # A second simultaneous camera finger reorients locomotion while the
    # joystick finger remains held. End only the camera contact first.
    x,y=at_camera();cam=touchpt(23,x,y);cam_end=touchpt(23,x-80,y+8)
    touch('touchStart',[held,cam]);touch('touchMove',[held,cam_end])
    turned_start=state();after=len(messages)
    turned=wait(messages,lambda m:m['type']=='state' and own(m) and distance(point(own(turned_start)),point(own(m)))>.16,after,pump=page.wait_for_timeout)
    turned_heading=direction(point(own(turned_start)),point(own(turned)))
    assert turn(turned_heading,after_heading)>.20,(size,after_heading,turned_heading)
    touch('touchEnd',[cam_end])
    after_release=state();after=len(messages)
    # TouchEnd with only id23 lifts that contact while id11 stays active.
    continued=wait(messages,lambda m:m['type']=='state' and own(m) and own(m)['pace']>.6 and distance(point(own(after_release)),point(own(m)))>.10,after,pump=page.wait_for_timeout)
    assert point(remote(continued))==point(remote(still))
    touch('touchEnd',[]);settled()
    print('PASS analog joystick, camera-local swipe, changed camera-relative heading, two contacts and partial release',size,flush=True)
   for size in [(640,320),(844,390)]:verify_controls(size)
   # Existing keyboard movement remains usable after touch ownership clears.
   origin=state();after=len(messages);page.keyboard.down('KeyS')
   try:
    wait(messages,lambda m:m['type']=='state' and own(m) and distance(point(own(origin)),point(own(m)))>.12,after,pump=page.wait_for_timeout)
   finally:page.keyboard.up('KeyS')
   settled()
   page.screenshot(path=os.environ.get('COOP_UI_ROOM_SCREENSHOT','/tmp/coop220-room.png'),timeout=30000)
   after=len(messages);page.get_by_test_id('coop-solo').tap()
   wait(messages,lambda m:m['type']=='state' and len(m.get('players',[]))==1,after,pump=page.wait_for_timeout)
   page.get_by_test_id('main-coop').wait_for(timeout=90000)
   assert page.locator('canvas').count()==0,'Returning to main menu must dispose co-op GL'
   assert page.evaluate("Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('expothing-solo-v1-slot-')).map(k=>[k,localStorage.getItem(k)]))")==solo_before
   assert not errors,errors
   print('PASS actual production web main menu → slot selection via touch/keyboard, truthful desktop host instructions, resumed HP, guest touch/keyboard jump and actual attack, analog multi-touch camera/movement, server-owned slot2 update only; no guest/solo storage changes, disconnect returns main and disposes GL',flush=True)
   b.close();running.clear()
finally:
 for proc in [host,web]:
  proc.terminate()
  try:proc.wait(timeout=8)
  except subprocess.TimeoutExpired:proc.kill()
 shutil.rmtree(save_dir,ignore_errors=True)
