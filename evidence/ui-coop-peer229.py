"""Production co-op live teammate finding: two independent clients, touch/keyboard both layouts, host state and saves unchanged."""
import json,os,subprocess,time,socket,threading,re,tempfile,shutil,math
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from websockets.sync.client import connect
root=Path(__file__).resolve().parents[1]
env={**os.environ,'COOP_PORT':'18789','COOP_CODE':'724851','EXPO_OFFLINE':'1','CI':'1'}
# Build a valid checkpoint through the same desktop adapter, then open a fresh host.
# The separate real-socket suite creates this state from real guest damage.
save_dir=tempfile.mkdtemp(prefix='coop-peer229-ui-')
env['COOP_SAVE_DIR']=save_dir
subprocess.run(['node','-e',"const {desktopSave}=require('./scripts/coop/save.cjs');const s=desktopSave({dir:process.env.COOP_SAVE_DIR,slot:2,mode:'create'});if(!s.persist({foeHp:0,relayCompleted:true,survey:1}))throw Error(s.error());s.close();"],cwd=root,env=env,check=True)
records_before={f.name:f.read_bytes() for f in Path(save_dir).glob("*.json") if f.is_file()}

host=subprocess.Popen(['node','-e',"require('./scripts/coop/host.cjs').startHost({port:18789,code:'724851',trainingAi:false,saveSession:require('./scripts/coop/save.cjs').desktopSave({dir:process.env.COOP_SAVE_DIR,slot:2,mode:'resume'})})"],cwd=root,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
web=subprocess.Popen(['./node_modules/.bin/expo','serve',os.environ.get('COOP_WEB_DIST','dist'),'--port','8294'],cwd=root,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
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
 ready(18789);ready(8294)
 with connect('ws://127.0.0.1:18789',open_timeout=5) as peer:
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
    if '18789' in ws.url:
     ws.on('framereceived',lambda data:snapshots.append(json.loads(data)))
     ws.on('framesent',lambda data:outgoing.append(json.loads(data)))
   page.on('websocket',sock)
   page.goto('http://127.0.0.1:8294/',wait_until='domcontentloaded',timeout=90000)
   page.get_by_test_id('main-coop').wait_for(timeout=90000)
   solo_before=page.evaluate("Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('expothing-solo-v1-slot-')).map(k=>[k,localStorage.getItem(k)]))")
   page.get_by_test_id('main-coop').tap()
   page.get_by_test_id('coop-save-slot-1').wait_for(timeout=90000)
   assert page.locator('canvas').count()==0,'Save picker must not mount game GL'
   page.get_by_test_id('coop-mode-join').tap()
   page.get_by_test_id('coop-address').fill('127.0.0.1:18789');page.get_by_test_id('coop-code').fill('724851')
   page.get_by_test_id('coop-join').tap();page.get_by_test_id('coop-own').wait_for(timeout=90000)
   page.locator('canvas').first.wait_for(timeout=90000)
   expect(page.get_by_test_id('coop-peer-state')).to_have_text('Игрок 2 • Лисса',timeout=20000)
   guide=page.get_by_test_id('coop-peer-guide');expect(guide).to_be_visible(timeout=20000)
   def latest():return next(m for m in reversed(snapshots) if m.get('type')=='state' and len(m['players'])==2)
   def own(m=None):return next(p for p in (m or latest())['players'] if p['id']==1)
   def other(m=None):return next(p for p in (m or latest())['players'] if p['id']==0)
   cdp=page.context.new_cdp_session(page)
   def drag():
    p0={'id':31,'x':int(page.viewport_size['width']*.32),'y':int(page.viewport_size['height']*.52)};p1={**p0,'x':p0['x']+150}
    for kind,points in [('touchStart',[p0]),('touchMove',[p1]),('touchEnd',[])]:cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':points});page.wait_for_timeout(80)
   def distance(v):return math.hypot(v['x']-pos[0],v['z']-pos[2])
   for width,height,key in [(640,320,False),(844,390,True)]:
    page.set_viewport_size(dict(width=width,height=height));page.wait_for_timeout(500)
    # The independent client reports only its own accepted pose. Choose a safe
    # initial position on the training ground, different nonzero heading.
    current=own();pos[:]=[-1.7,4.08,17]
    wait(snapshots,lambda m:m.get('type')=='state' and len(m['players'])==2 and abs(other(m)['z']-17)<.1,pump=page.wait_for_timeout)
    # Manual drag should change screen-relative arrow, and explicit center
    # should reset it to forward without moving either actor or sending intent.
    guide.tap();expect(guide).to_contain_text('↑',timeout=10000)
    drag();expect(guide).not_to_contain_text('↑',timeout=10000)
    before=own();remote_before=other();start=len(outgoing)
    if key:page.keyboard.press('KeyC')
    else:
     box=guide.bounding_box();assert box and box['x']>=0 and box['y']>=0 and box['x']+box['width']<=width and box['y']+box['height']<=height,box
     assert page.evaluate('(p)=>document.elementFromPoint(p.x,p.y)?.closest("[data-testid=coop-peer-guide]")!==null',{'x':box['x']+box['width']/2,'y':box['y']+box['height']/2})
     guide.tap()
    expect(guide).to_contain_text('↑',timeout=10000);page.wait_for_timeout(400)
    assert abs(distance(own())-distance(before))<.08,(own(),before)
    assert all(other()[k]==remote_before[k] for k in ('x','y','z','face','hp','hero')), (other(),remote_before)
    assert all(m.get('type')=='pose' for m in outgoing[start:]),outgoing[start:]
    # Camera-facing movement (W) must now travel toward the target, rather
    # than merely displaying a changed text arrow. No browser teleport.
    d=distance(own());page.keyboard.down('KeyW');page.wait_for_timeout(470);page.keyboard.up('KeyW')
    wait(snapshots,lambda m:m.get('type')=='state' and len(m['players'])==2 and distance(own(m))<d-.18,after=max(0,len(snapshots)-20),pump=page.wait_for_timeout)
    page.wait_for_timeout(300);assert distance(own())<d-.18,(d,own())
    assert own()['hp']==5 and other()['hp']==5
    print('PASS layout',width,height,'focus via',('C' if key else 'touch'),'forward movement toward partner, no action/position effect while focusing',flush=True)
   # Height indication based on the remote accepted vertical coordinate.
   # Peer shares its own pose only; browser/player is never repositioned.
   pos[1]=own()['y']+2.25
   expect(guide).to_contain_text('выше',timeout=10000)
   if os.environ.get('COOP_UI_ROOM_SCREENSHOT'):page.screenshot(path=os.environ['COOP_UI_ROOM_SCREENSHOT'])
   pos[1]=own()['y']-2.25
   expect(guide).to_contain_text('ниже',timeout=10000)
   pos[:]=[own()['x'],own()['y'],own()['z']]
   expect(guide).to_contain_text('Рядом',timeout=10000)
   expect(guide).to_be_disabled()
   running.clear();peer.close()
   expect(guide).to_have_count(0,timeout=15000)
   expect(page.get_by_test_id('coop-peer-state')).to_have_text('Переподключение…',timeout=15000)
   page.get_by_test_id('coop-solo').tap();page.get_by_test_id('main-coop').wait_for(timeout=30000)
   assert page.evaluate("Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('expothing-solo-v1-slot-')).map(k=>[k,localStorage.getItem(k)]))")==solo_before
   assert not page.evaluate("Object.keys(localStorage).some(k=>k.startsWith('wind-island:coop:v1'))")
   assert {f.name:f.read_bytes() for f in Path(save_dir).glob('*.json') if f.is_file()}==records_before
   assert not errors,errors
   print('PASS real peer elevation/near/disconnect, HP unchanged, no host/guest/solo save mutation, menu return',flush=True)
   b.close()
finally:
 for proc in (host,web):
  proc.terminate()
  try:proc.wait(timeout=8)
  except subprocess.TimeoutExpired:proc.kill();proc.wait()
 shutil.rmtree(save_dir,ignore_errors=True)
