"""Actual production main menu co-op, independent raw client downed by real AI, partner aids via keyboard then touch."""
import json,os,subprocess,time,socket,threading,tempfile,shutil,math
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from websockets.sync.client import connect
root=Path(__file__).resolve().parents[1]
env={**os.environ,'COOP_PORT':'18783','COOP_CODE':'724851','EXPO_OFFLINE':'1','CI':'1'}
save_dir=tempfile.mkdtemp(prefix='coop-rescue225-ui-');env['COOP_SAVE_DIR']=save_dir
host=subprocess.Popen(['node','scripts/coop/host.cjs','--slot','2','--create'],cwd=root,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
web=subprocess.Popen(['./node_modules/.bin/expo','serve',os.environ.get('COOP_WEB_DIST','dist'),'--port','8217'],cwd=root,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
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
 ws=connect('ws://127.0.0.1:18783',open_timeout=5);clients.append(ws)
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
 ready(18783);ready(8217)
 peer,peer_token,peer_running=attach(0,[0,3.9354,17],downed=True)
 helper,_,helper_running=attach(1,[0,3.5217,25])
 down=wait(messages,lambda m:m['type']=='state' and player(m,0) and player(m,0)['hp']==0 and player(m,1),timeout=30)
 assert player(down,1)['hp']==5
 print('Actual AI knocked out peer through five hits, helper healthy',down['revision'],flush=True)
 for seq,(kind,hp) in enumerate([('cast',4),('castAlt',2),('castField',0)],1):
  after=len(messages);helper.send(json.dumps(dict(type=kind,seq=seq,target=0,x=0,y=3.5217,z=25)))
  done=wait(messages,lambda m:m['type']=='castResolved' and m['enemyHp']==hp,after,timeout=15)
  wait(messages,lambda m:m['type']=='state' and player(m,1) and player(m,1)['basicCooldown']==0 and not player(m,1)['casting'],messages.index(done)+1,timeout=15)
 helper_running.clear();helper.send(json.dumps(dict(type='leave')))
 wait(messages,lambda m:m['type']=='state' and m['enemy']['hp']==0 and len(m['players'])==1)
 host_before=records();assert host_before[1]['record']['progress']['foeHp']==0 and host_before[1]['record']['version']==1
 print('Raw helper defeated actual enemy, released slot for real browser; host V1 checkpoint',flush=True)
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN','/tmp/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  page=b.new_page(viewport={'width':640,'height':320},has_touch=True,is_mobile=True,device_scale_factor=1)
  errors=[];snapshots=[];outgoing=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  def on_ws(ws):
   if '18783' in ws.url:
    ws.on('framereceived',lambda data:snapshots.append(json.loads(data)))
    ws.on('framesent',lambda data:outgoing.append(json.loads(data)))
  page.on('websocket',on_ws)
  page.goto('http://127.0.0.1:8217/',wait_until='domcontentloaded',timeout=90000)
  page.get_by_test_id('main-coop').wait_for(timeout=90000)
  solo_before=page.evaluate("Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('expothing-solo-v1-slot-')).map(k=>[k,localStorage.getItem(k)]))")
  page.get_by_test_id('main-coop').tap();page.get_by_test_id('coop-save-slot-1').wait_for(timeout=90000)
  page.get_by_test_id('coop-mode-join').tap();page.get_by_test_id('coop-address').fill('127.0.0.1:18783');page.get_by_test_id('coop-code').fill('724851');page.get_by_test_id('coop-join').tap()
  expect(page.get_by_test_id('coop-own')).to_have_text('Ты • Юки',timeout=90000)
  expect(page.get_by_test_id('coop-peer-hp')).to_have_text('HP 0/5',timeout=20000)
  expect(page.get_by_test_id('coop-foe-hp')).to_have_text('Дух побеждён!')
  expect(page.get_by_test_id('coop-rescue-hint')).to_be_visible(timeout=20000)
  assert page.get_by_test_id('coop-rescue').count()==0
  page.locator('canvas').first.wait_for(timeout=90000)
  cdp=page.context.new_cdp_session(page);box=page.get_by_test_id('coop-joystick').bounding_box();sx=round(box['x']+box['width']/2);sy=round(box['y']+box['height']/2)
  def touch(kind,pts):
   cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':pts});page.wait_for_timeout(45)
  def state():return next(m for m in reversed(snapshots) if m['type']=='state' and player(m,1))
  touch('touchStart',[{'id':11,'x':sx,'y':sy}])
  try:
   end=time.monotonic()+90
   while time.monotonic()<end:
    v=player(state(),1);dx=.7-v['x'];dz=17.6-v['z'];d=math.hypot(dx,dz)
    if d<.65:break
    strength=1 if d>1.3 else max(.45,d*.6);r=42*(.12+.88*strength)
    touch('touchMove',[{'id':11,'x':round(sx+dx/d*r),'y':round(sy+dz/d*r)}]);page.wait_for_timeout(75)
   else:raise AssertionError('Could not physically approach peer '+str(player(state(),1)))
  finally:touch('touchEnd',[])
  expect(page.get_by_test_id('coop-rescue')).to_be_visible(timeout=20000)
  print('Actual browser approached downed peer',player(state(),1),flush=True)
  button=page.get_by_test_id('coop-rescue').bounding_box()
  assert page.evaluate("([x,y])=>document.elementFromPoint(x,y)?.closest('[data-testid]')?.getAttribute('data-testid')",[button['x']+button['width']/2,button['y']+button['height']/2])=='coop-rescue'
  page.screenshot(path=os.environ.get('COOP_UI_ROOM_SCREENSHOT','/tmp/coop225-rescue.png'),timeout=30000)
  # Keyboard starts real aid; independent target disconnects on first progress,
  # then rejoins its original downed slot (never reset HP or browser position).
  drop_on_rescue.set();before=len(outgoing);after=len(snapshots)
  page.keyboard.press('KeyH')
  first=wait(outgoing,lambda m:m.get('type')=='rescue',before,timeout=25,pump=page.wait_for_timeout)
  active=wait(snapshots,lambda m:m['type']=='state' and m.get('rescue') and m['rescue']['actor']==1,after,timeout=25,pump=page.wait_for_timeout)
  cancelled=wait(snapshots,lambda m:m['type']=='state' and m['revision']>active['revision'] and m.get('rescue') is None and player(m,0) and not player(m,0)['connected'],after,timeout=25,pump=page.wait_for_timeout)
  assert player(cancelled,0)['hp']==0
  print('Actual keyboard rescue',first,'cancelled on target disconnect',cancelled['revision'],flush=True)
  peer,_,peer_running=attach(0,[0,3.9354,17],token=peer_token,downed=True)
  expect(page.get_by_test_id('coop-peer-hp')).to_have_text('HP 0/5',timeout=20000)
  expect(page.get_by_test_id('coop-rescue')).to_be_visible(timeout=20000)
  after=len(snapshots);before=len(outgoing);page.get_by_test_id('coop-rescue').tap()
  second=wait(outgoing,lambda m:m.get('type')=='rescue',before,timeout=25,pump=page.wait_for_timeout)
  revived=wait(snapshots,lambda m:m['type']=='state' and m.get('rescue') is None and player(m,0) and player(m,0)['hp']==2,after,timeout=25,pump=page.wait_for_timeout)
  shared=wait(messages,lambda m:m['type']=='state' and m['revision']==revived['revision'],timeout=25,pump=page.wait_for_timeout)
  assert shared['players']==revived['players'] and player(shared,1)['hp']==5
  expect(page.get_by_test_id('coop-peer-hp')).to_have_text('HP 2/5',timeout=20000)
  assert page.get_by_test_id('coop-rescue').count()==0
  assert records()==host_before
  assert not page.evaluate("Object.keys(localStorage).some(k=>k.startsWith('wind-island:coop:v1'))")
  print('Actual touch rescue',second,'restored HP2 through shared revision',revived['revision'],flush=True)
  page.get_by_test_id('coop-solo').tap();page.get_by_test_id('main-coop').wait_for(timeout=90000)
  assert page.locator('canvas').count()==0
  assert page.evaluate("Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('expothing-solo-v1-slot-')).map(k=>[k,localStorage.getItem(k)]))")==solo_before
  assert not errors,errors
  print('PASS actual main-menu co-op, real enemy KO, independent raw peer, keyboard aid cancelled on target disconnect, touch resurrected same peer to HP2, same authoritative revision, host V1/guest/solo unmodified, safe menu return',flush=True)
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
