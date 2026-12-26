"""Actual production main menu co-op, independent raw client downed by real AI, partner aids via keyboard then touch."""
import json,os,subprocess,time,socket,threading,tempfile,shutil,math
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from websockets.sync.client import connect
root=Path(__file__).resolve().parents[1]
env={**os.environ,'COOP_PORT':'18787','COOP_CODE':'724851','EXPO_OFFLINE':'1','CI':'1'}
save_dir=tempfile.mkdtemp(prefix='coop-rest228-ui-');env['COOP_SAVE_DIR']=save_dir
host=subprocess.Popen(['node','scripts/coop/host.cjs','--slot','2','--create'],cwd=root,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
web=subprocess.Popen(['./node_modules/.bin/expo','serve',os.environ.get('COOP_WEB_DIST','dist'),'--port','8293'],cwd=root,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
def ready(port):
 for _ in range(160):
  try:
   with socket.create_connection(('127.0.0.1',port),timeout=.1):return
  except OSError:time.sleep(.1)
 raise AssertionError('port not ready '+str(port))
def wait(messages,pred,after=0,timeout=25,pump=None):
 end=time.monotonic()+timeout
 while time.monotonic()<end:
  for m in messages[after:]:
   if pred(m):return m
  if pump:pump(40)
  else:time.sleep(.025)
 raise AssertionError('message not received '+str(messages[-5:]))
messages=[];clients=[];drop_on_rescue=threading.Event()
def attach(slot,position,token=None,downed=False):
 ws=connect('ws://127.0.0.1:18787',open_timeout=5);clients.append(ws)
 ws.send(json.dumps(dict(type='join',version=12,code='724851',**({'token':token} if token else {}))))
 welcome=json.loads(ws.recv(timeout=5));assert welcome['type']=='welcome' and welcome['id']==slot,welcome
 running=threading.Event();running.set()
 def drain():
  try:
   for raw in ws:
    m=json.loads(raw)
    if downed:messages.append(m)
    if downed and m.get('type')=='state' and m.get('rescue') and drop_on_rescue.is_set():
     drop_on_rescue.clear();running.clear();ws.close();break
  except Exception:pass
  finally:running.clear()
 def refresh():
  seq=0
  try:
   while running.is_set():
    x,y,z=position;seq+=1
    ws.send(json.dumps(dict(type='pose',seq=seq,x=x,y=y,z=z,face=math.pi,pace=0,menu=False,blocked=False)))
    time.sleep(.1)
  except Exception:pass
 threading.Thread(target=drain,daemon=True).start();threading.Thread(target=refresh,daemon=True).start()
 return ws,welcome['token'],running
def player(m,i):return next((p for p in m.get('players',[]) if p['id']==i),None)
def records():
 return json.loads(subprocess.check_output(['node','-e',"const {desktopStorage,listCoopSaves}=require('./scripts/coop/save.cjs');console.log(JSON.stringify(listCoopSaves(desktopStorage(process.env.COOP_SAVE_DIR))));"],cwd=root,env=env,text=True))
try:
 ready(18787);ready(8293)
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  page=b.new_page(viewport={'width':640,'height':320},has_touch=True,is_mobile=True,device_scale_factor=1)
  errors=[];snapshots=[];outgoing=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  def on_ws(ws):
   if '18787' in ws.url:
    ws.on('framereceived',lambda data:snapshots.append(json.loads(data)))
    ws.on('framesent',lambda data:outgoing.append(json.loads(data)))
  page.on('websocket',on_ws)
  page.goto('http://127.0.0.1:8293/',wait_until='domcontentloaded',timeout=90000)
  page.get_by_test_id('main-coop').wait_for(timeout=90000)
  solo_before=page.evaluate("Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('expothing-solo-v1-slot-')).map(k=>[k,localStorage.getItem(k)]))")
  page.get_by_test_id('main-coop').tap();page.get_by_test_id('coop-save-slot-1').wait_for(timeout=90000)
  page.get_by_test_id('coop-mode-join').tap();page.get_by_test_id('coop-address').fill('127.0.0.1:18787');page.get_by_test_id('coop-code').fill('724851');page.get_by_test_id('coop-join').tap()
  expect(page.get_by_test_id('coop-own')).to_have_text('Ты • Лисса',timeout=90000)
  helper_pos=[0,3.5217,28]
  helper,_,helper_running=attach(1,helper_pos,downed=True)
  page.locator('canvas').first.wait_for(timeout=90000)
  expect(page.get_by_test_id('coop-peer-state')).to_have_text('Игрок 2 • Юки',timeout=20000)
  # Physically approach the real enemy with the browser joystick. This also
  # prevents slow software-GL heartbeat gaps from resetting a long chase.
  cdp=page.context.new_cdp_session(page)
  box=page.get_by_test_id('coop-joystick').bounding_box();sx=round(box['x']+box['width']/2);sy=round(box['y']+box['height']/2)
  def touch(kind,pts):
   cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':pts});page.wait_for_timeout(45)
  touch('touchStart',[{'id':11,'x':sx,'y':sy}])
  try:
   end=time.monotonic()+70
   while time.monotonic()<end:
    m=next(v for v in reversed(snapshots) if v.get('type')=='state' and player(v,0));v=player(m,0)
    dx=-v['x'];dz=17-v['z'];d=math.hypot(dx,dz)
    if v['hp']==0 or d<.65:break
    strength=1 if d>1.3 else max(.45,d*.6);r=42*(.12+.88*strength)
    touch('touchMove',[{'id':11,'x':round(sx+dx/d*r),'y':round(sy+dz/d*r)}]);page.wait_for_timeout(75)
   else:raise AssertionError('Could not physically reach enemy '+str(v))
  finally:touch('touchEnd',[])
  print('Actual local actor approached enemy by joystick',v['x'],v['z'],v['hp'],flush=True)
  knocked=wait(snapshots,lambda m:m['type']=='state' and player(m,0) and player(m,0)['hp']==0 and player(m,1),timeout=120,pump=page.wait_for_timeout)
  shared=wait(messages,lambda m:m['type']=='state' and m['revision']==knocked['revision'],timeout=20,pump=page.wait_for_timeout)
  assert shared['players']==knocked['players'] and player(shared,1)['hp']==5
  expect(page.get_by_test_id('coop-own-hp')).to_have_text('HP 0/5',timeout=20000)
  # Actual local KO is prerequisite for testing host-authoritative rest, not an injected HP fixture.
  print('Actual local actor knocked out by AI',knocked['revision'],player(knocked,0),flush=True)
  helper_pos[:]=[0,3.5217,25]
  wait(messages,lambda m:m['type']=='state' and player(m,1) and abs(player(m,1)['z']-25)<.02,timeout=10,pump=page.wait_for_timeout)
  # At this distance the independent Yuki can legitimately win the same battle.
  for seq,(kind,hp) in enumerate([('cast',4),('castAlt',2),('castField',0)],1):
   after=len(messages);helper.send(json.dumps(dict(type=kind,seq=seq,target=0,x=0,y=3.5217,z=25)))
   done=wait(messages,lambda m:m['type']=='castResolved' and m['enemyHp']==hp,after,timeout=20,pump=page.wait_for_timeout)
   wait(messages,lambda m:m['type']=='state' and player(m,1) and player(m,1)['basicCooldown']==0 and not player(m,1)['casting'],messages.index(done)+1,timeout=20,pump=page.wait_for_timeout)
  host_before=records();assert host_before[1]['record']['progress']['foeHp']==0 and host_before[1]['record']['version']==1
  down=player(knocked,0);helper_pos[:]=[down['x']+.5,down['y'],down['z']]
  wait(messages,lambda m:m['type']=='state' and player(m,1) and abs(player(m,1)['x']-helper_pos[0])<.02,timeout=10,pump=page.wait_for_timeout)
  after=len(messages);helper.send(json.dumps(dict(type='rescue',seq=4)))
  active=wait(messages,lambda m:m['type']=='state' and m.get('rescue') and m['rescue']['actor']==1 and m['rescue']['target']==0,after,pump=page.wait_for_timeout)
  revived=wait(messages,lambda m:m['type']=='state' and m['revision']>active['revision'] and m.get('rescue') is None and player(m,0)['hp']==2,after,pump=page.wait_for_timeout)
  shown=wait(snapshots,lambda m:m['type']=='state' and m['revision']==revived['revision'],timeout=25,pump=page.wait_for_timeout)
  assert shown['players']==revived['players']
  assert all(player(revived,0)[k]==down[k] for k in ['x','y','z'])
  expect(page.get_by_test_id('coop-own-hp')).to_have_text('HP 2/5',timeout=20000)
  # A revived player cannot heal anywhere: the actual keyboard does not
  # even issue an intent while away from either authored rest site.
  assert page.get_by_test_id('coop-rest').count()==0
  before=len(outgoing);page.keyboard.press('KeyB');page.wait_for_timeout(400)
  assert not any(m.get('type')=='rest' for m in outgoing[before:])
  print('Actual local actor revived HP2 at shared revision',revived['revision'],flush=True)
  helper_pos[:]=[.4,3.7249625088571,25.1]
  wait(messages,lambda m:m['type']=='state' and player(m,1) and abs(player(m,1)['z']-25.1)<.02,timeout=10,pump=page.wait_for_timeout)
  # Walk the actual current island from the training spirit to the tea
  # rest disk. No debug teleport or raw pose from the browser.
  box=page.get_by_test_id('coop-joystick').bounding_box();sx=round(box['x']+box['width']/2);sy=round(box['y']+box['height']/2)
  touch('touchStart',[{'id':11,'x':sx,'y':sy}])
  try:
   end=time.monotonic()+120
   while time.monotonic()<end:
    m=next(v for v in reversed(snapshots) if v.get('type')=='state' and player(v,0));v=player(m,0)
    dx=1.2-v['x'];dz=25.1-v['z'];d=math.hypot(dx,dz)
    if d<.52:break
    strength=1 if d>1.3 else max(.45,d*.6);r=42*(.12+.88*strength)
    touch('touchMove',[{'id':11,'x':round(sx+dx/d*r),'y':round(sy+dz/d*r)}]);page.wait_for_timeout(75)
   else:raise AssertionError('Could not physically reach tea rest disk '+str(v))
  finally:touch('touchEnd',[])
  button=page.get_by_test_id('coop-rest');expect(button).to_be_visible(timeout=25000)
  for width,height in [(640,320),(844,390)]:
   page.set_viewport_size(dict(width=width,height=height));expect(button).to_have_text('Отдохнуть • B',timeout=20000)
   hit=button.bounding_box()
   assert page.evaluate("([x,y])=>document.elementFromPoint(x,y)?.closest('[data-testid]')?.getAttribute('data-testid')",[hit['x']+hit['width']/2,hit['y']+hit['height']/2])=='coop-rest'
  page.screenshot(path=os.environ.get('COOP_UI_ROOM_SCREENSHOT','/tmp/coop228-rest.png'),timeout=30000)
  before=len(outgoing);after=len(messages);button.tap()
  tx=wait(outgoing,lambda m:m.get('type')=='rest',before,pump=page.wait_for_timeout)
  event=wait(messages,lambda m:m.get('type')=='rested' and m['actor']==0 and m['site']==0,after,pump=page.wait_for_timeout)
  assert event=={'type':'rested','actor':0,'site':0,'hp':5}
  healed=wait(messages,lambda m:m['type']=='state' and player(m,0) and player(m,0)['hp']==5,after,pump=page.wait_for_timeout)
  received=wait(snapshots,lambda m:m['type']=='state' and m['revision']==healed['revision'],pump=page.wait_for_timeout)
  assert healed['players']==received['players'] and player(healed,1)['hp']==5
  expect(page.get_by_test_id('coop-own-hp')).to_have_text('HP 5/5',timeout=20000)
  assert button.count()==0 and records()==host_before
  assert not page.evaluate("Object.keys(localStorage).some(k=>k.startsWith('wind-island:coop:v1'))")
  print('Actual mobile-layout shelter rest',tx,event,'shared revision',healed['revision'],'site',player(healed,0)['x'],player(healed,0)['z'],flush=True)
  page.get_by_test_id('coop-solo').tap();page.get_by_test_id('main-coop').wait_for(timeout=90000)
  assert page.locator('canvas').count()==0
  assert page.evaluate("Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('expothing-solo-v1-slot-')).map(k=>[k,localStorage.getItem(k)]))")==solo_before
  assert not errors,errors
  print('PASS actual browser AI KO and real partner resurrection, keyboard denied away, actual joystick walk to existing tea rest site, both mobile layout hit tests, touch owner-only HP5, shared event/revision, host/guest/solo unchanged',flush=True)
  b.close()
finally:
 for c in clients:
  try:c.close()
  except Exception:pass
 for proc in [host,web]:
  proc.terminate()
  try:proc.wait(timeout=8)
  except subprocess.TimeoutExpired:proc.kill()
 shutil.rmtree(save_dir,ignore_errors=True)
