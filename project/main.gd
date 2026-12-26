extends Node3D
const UI=preload("res://interface.gd")
const DATA="user://windwood-254-v1.json"
const KEYS={KEY_W:"up",KEY_S:"down",KEY_A:"left",KEY_D:"right",KEY_SHIFT:"sprint",KEY_SPACE:"jump",KEY_F:"attack",KEY_Q:"dash",KEY_C:"skill0",KEY_V:"skill1",KEY_1:"skill0",KEY_2:"skill1",KEY_3:"skill2",KEY_R:"ult",KEY_E:"swap",KEY_T:"use",KEY_Z:"parkour",KEY_X:"center",KEY_J:"journal",KEY_H:"chrome",KEY_EQUAL:"zoom_in",KEY_MINUS:"zoom_out",KEY_M:"map",KEY_TAB:"journal",KEY_ESCAPE:"pause",KEY_P:"photo",KEY_ENTER:"accept",KEY_F1:"help",KEY_UP:"pitch_up",KEY_DOWN:"pitch_down",KEY_LEFT:"yaw_left",KEY_RIGHT:"yaw_right"}
const SOUNDS={"heavy":"charged-gather","heavystrike":"charged-release","skill":"seal-gather","skillburst":"seal-impact","plungecharge":"plunge-dive","plunge":"plunge-impact","recallburst":"recall-impact","counter":"counter-gather","counterstrike":"counter-release","perfectdodge":"dodge-perfect","ultimate":"ultimate-v1"}
const LAN=preload("res://lan.gd")
var room
var grade=ColorRect.new()
var material=ShaderMaterial.new()
var kernel
var state={}
var info={}
var ui
var balanced=false
var page="home"
var origin_page="home"
var config={"balanced":false,"sound":true,"invert":false,"sensitivity":1,"wall":"auto","glider":"hold","sprint":true,"goals":true,"slot":0,"slots":[{},{},{}]}
var held={}
var owners={}
var commands=[]
var stick=Vector2.ZERO
var stick_base=Vector2.ZERO
var look=Vector2.ZERO
var toast=""
var toast_left=0.0
var autosave=0.0
var started=false
var reset_input={}
var voices={}
var photo_index=1
var photo_visible=true
var photo_pos={}
var photo_span=0.0
var photo_start=1.0
var photo_dragged=false
const LENSES=[0.75,1.0,1.25,1.5,2.0]
var manual_run=false
var sync=false
var waypoint=[]
var pin={}
var saved_pin=""
var guidance={}
func call_game(request):
 return JSON.parse_string(kernel.call("exchange",JSON.stringify(request)).get_string_from_utf8())
func pick(request):
 if room:return
 request.op="point"
 var data=call_game(request)
 if data.is_empty():say("Выбери открытую цель или сушу");return
 pin=data.selection
 saved_pin=data.encoded if data.encoded else ""
 guidance=data.guidance
 if pin.has("point"):waypoint=[pin.point.x,pin.point.z]
 else:
  for m in info.markers:
   if m.id==pin.id:waypoint=[m.x,m.z];break
 save_now()
func drop_pin():
 pin={}
 saved_pin=""
 guidance={}
 waypoint=[]
var frame_cost=0
@onready var stage=$Landscape
func _ready():
 kernel=ClassDB.instantiate("WindKernel")
 print("Windwood kernel ",kernel.call("exchange",FileAccess.get_file_as_string("res://runtime.wind")).get_string_from_utf8()," / triangles ",stage.loaded_triangles)
 if FileAccess.file_exists(DATA):
  var old=JSON.parse_string(FileAccess.get_file_as_string(DATA))
  if old is Dictionary and old.get("slots") is Array and old.slots.size()==3:
   config.merge(old,true)
   config.slot=clampi(int(config.slot),0,2)
 apply_options()
 $Canvas.add_child(grade)
 grade.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 grade.mouse_filter=Control.MOUSE_FILTER_IGNORE
 material.shader=preload("res://cinema.gdshader")
 grade.material=material
 ui=UI.new()
 ui.game=self
 $Canvas.add_child(ui)
 ui.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 frame({"dt":0.0,"sync":true})
func apply_options():
 balanced=config.balanced
 get_viewport().scaling_3d_scale=0.78 if balanced else 1.0
func sound(e):
 if not config.sound:return
 var key="slash-"+str(clampi(int(e[1]),1,4)) if e[0]=="slash" else SOUNDS.get(e[0],"")
 if not key:return
 if not voices.has(key):
  var player=AudioStreamPlayer.new()
  player.stream=load("res://audio/"+key+".mp3")
  player.volume_db=-6
  add_child(player)
  voices[key]=player
 voices[key].play()
func say(msg):
 toast=msg
 toast_left=2.2
func slot():
 return config.slots[config.slot]
func save_now():
 if room:return
 if started and info.has("progress"):
  var record=JSON.parse_string(kernel.call("exchange",'{"op":"save"}').get_string_from_utf8())
  state.blocked=record.blocked
  config.slots[config.slot]={"progress":record.progress,"party":record.party,"savedPin":saved_pin,"coins":state.coins,"count":state.count,"hero":state.hero}
 var out=FileAccess.open(DATA+".tmp",FileAccess.WRITE)
 if not out:return
 out.store_string(JSON.stringify(config))
 out.close()
 var path=ProjectSettings.globalize_path(DATA)
 if DirAccess.rename_absolute(path+".tmp",path)!=OK:say("Не удалось записать прогресс")
func enter_lan(mode):
 var r=LAN.new()
 var ok=r.start_guest(ui.ip.text.strip_edges(),ui.pin_field.text.strip_edges()) if mode=="join" else r.start_host(mode=="host_resume")
 if not ok:say("Нужен локальный IPv4 и шестизначный код");return
 room=r
 started=true
 drop_pin()
 info={}
 reset_input={"reset":true,"coop":true}
 open_page("")
func leave_lan():
 if room:room.stop()
 room=null
 started=false
 info={}
 frame({"reset":true,"dt":0,"sync":true})
 reset_input={}
 open_page("home")
func start(hero=-1):
 var saved=slot()
 var party=saved.get("party",{"members":[0,1],"active":0})
 if hero>=0:party={"members":[0,1],"active":hero}
 drop_pin()
 saved_pin=saved.get("savedPin","")
 reset_input={"reset":true,"progress":saved.get("progress",""),"party":party,"savedPin":saved_pin,"options":config}
 info={}
 started=true
 open_page("")
 manual_run=false
func clear_input():
 owners.clear()
 photo_pos.clear()
 held.clear()
 commands.clear()
 commands.append("clear")
 stick=Vector2.ZERO
 look=Vector2.ZERO
func open_page(next):
 if next in ["map","journal","settings","help","slots","party","network"]:origin_page=page
 if next=="pause" and started:save_now()
 page=next
 clear_input()
 ui.changed()
func navigate(key):
 if key in ["join","host","host_resume"]:
  enter_lan(key)
  return
 if room:
  if key=="home":leave_lan();return
  if key=="journal":key="map"
  if key in ["photo","swap","return","settings"]:return
  if key.begins_with("invite:") or key.begins_with("accept:") or key.begins_with("decline:") or key.begins_with("cancelMeet:"):
   commands.append(key)
   return
  if key=="ping":
   open_page("")
   commands.append(key)
   return
  if key in ["signal0","signal1","signal2","signal3","ping","practice","returnVillage","change"]:
   commands.append(key)
   return
 match key:
  "pause","back":
   if page=="":open_page("pause")
   elif page=="pause" or page=="photo":open_page("")
   elif page=="home":return
   elif page=="confirm":open_page("slots")
   else:open_page(origin_page)
  "accept":
   if page=="home":start()
   elif page=="pause":open_page("")
   elif page=="photo":open_page("")
  "play":start()
  "lissa":start(0)
  "yuki":start(1)
  "map","journal","settings","help","slots","network","party":
   if page==key:navigate("back")
   elif page in ["","home","pause"] and (started or key in ["settings","help","slots","network","party"]):open_page(key)
  "photo":
   if started:
    if page=="photo":open_page("")
    elif state.blocked not in ["pause",null] or state.cache or state.battle or state.trial or state.ult>0 or state.phase!="idle":say("Сначала закончи действие")
    else:
     photo_index=1
     photo_visible=true
     open_page("photo")
  "zoom_in","zoom_out":
   photo_index=clampi(photo_index+(1 if key=="zoom_in" else -1),0,4)
  "resume":open_page("")
  "home":
   save_now()
   started=false
   frame({"reset":true,"dt":0,"sync":true})
   open_page("home")
  "return","cancel":
   open_page("")
   commands.append(key)
   sync=true
  "run":manual_run=not manual_run
  "balanced","sound","invert","sprint","goals","wall","glider","sensitivity":
   if key=="wall":config.wall="directional" if config.wall=="auto" else "auto"
   elif key=="glider":config.glider="toggle" if config.glider=="hold" else "hold"
   elif key=="sensitivity":config.sensitivity=(int(config.sensitivity)+1)%3
   else:config[key]=not config[key]
   if not config.sound:
    for player in voices.values():player.stop()
   apply_options()
   reset_input.options=config
   save_now()
  "chrome":
   if page=="photo":photo_visible=not photo_visible
  "unpin":drop_pin();save_now()
  "quest_pin":
   pick({"quest":info.journal[ui.journal_index].id})
   if pin:open_page("")
  "remove0","remove1","lead0","lead1":
   if page=="party" and started and not room:
    var result=call_game({"op":"party","id":int(key.right(1)),"toggle":key.begins_with("remove")})
    if result.ok:
     frame({"dt":0,"sync":true})
     save_now()
    else:say("Нужен хотя бы один герой и спокойная обстановка")
  "reset_slot":page="confirm"
  "erase":config.slots[config.slot]={};page="slots";save_now()
  _:
   if key.begins_with("slot"):
    config.slot=int(key.right(1))
    save_now()
   elif key.begins_with("ui:"):ui.select(key)
   elif page=="":
    commands.append(key)
    if key in ["use","swap"]:sync=true
func key_event(k,down):
 if not down:
  if held.has(k) and page=="" and k in ["dash","jump","attack"]:commands.append("-"+k)
  held.erase(k)
  return
 if held.has(k):return
 held[k]=true
 if k not in ["up","down","left","right","sprint","pitch_up","pitch_down","yaw_left","yaw_right"]:navigate(k)
func touch(id,pos,pressed,mouse=false):
 if pressed:
  var target=ui.hit(pos)
  if target=="" and page=="photo":
   if photo_pos.size()>=2:return
   photo_pos[id]=pos
   photo_dragged=photo_pos.size()>1
   if photo_dragged:
    photo_span=maxf(12,photo_pos.values()[0].distance_to(photo_pos.values()[1]))
    photo_start=LENSES[photo_index]
   return
  if target=="" and page=="":
   if not mouse and pos.x<ui.size.x*.42 and not owners.values().has("stick"):
    target="stick"
    stick_base=pos
   else:target="look" if not mouse else "attack"
  if target=="":return
  if target=="map_area":
   owners[id]="map_area"
   ui.map_down(pos)
   return
  owners[id]=target
  if not target in ["look","stick"]:key_event(target,true)
 else:
  if photo_pos.has(id):
   photo_pos.erase(id)
   if not photo_dragged:photo_visible=not photo_visible
   return
  var k=owners.get(id,"")
  owners.erase(id)
  if k=="map_area":ui.map_release(pos)
  elif k=="stick":stick=Vector2.ZERO
  elif k!="" and not owners.values().has(k):key_event(k,false)
func drag(id,pos,rel):
 if photo_pos.has(id):
  if photo_pos.size()==2:
   photo_pos[id]=pos
   var lens=photo_start*photo_pos.values()[0].distance_to(photo_pos.values()[1])/photo_span
   photo_index=0
   while photo_index<4 and lens>=sqrt(LENSES[photo_index]*LENSES[photo_index+1]):photo_index+=1
  elif photo_dragged or photo_pos[id].distance_to(pos)>7:
   photo_dragged=true
   look+=rel
  return
 match owners.get(id,""):
  "stick":stick=((pos-stick_base)/51.0).limit_length()
  "look":look+=rel
  "map_area":ui.map_drag(pos)
func _input(e):
 if ui==null:return
 if page=="network" and e is InputEventKey and e.keycode!=KEY_ESCAPE:return
 if e is InputEventKey and not e.echo:
  if e.physical_keycode in [KEY_C,KEY_V] and state.get("hero",0):return
  var code=e.physical_keycode if e.physical_keycode else e.keycode
  if KEYS.has(code):key_event(KEYS[code],e.pressed)
 elif e is InputEventScreenTouch:touch(e.index,e.position,e.pressed and not e.canceled)
 elif e is InputEventScreenDrag:drag(e.index,e.position,e.relative)
 elif e is InputEventMouseButton:
  if e.button_index==MOUSE_BUTTON_LEFT:touch(-1,e.position,e.pressed,true)
  elif e.button_index==MOUSE_BUTTON_RIGHT:
   if e.pressed and page=="":owners[-2]="look"
   else:owners.erase(-2)
 elif e is InputEventMouseMotion:drag(-1 if photo_pos.has(-1) or owners.get(-1)=="map_area" else -2,e.position,e.relative)
func frame(q):
 var begin=Time.get_ticks_usec()
 var dim=get_viewport().get_visible_rect().size
 q.w=dim.x
 q.h=dim.y
 q.balanced=balanced
 if not room and pin and started:q.pin=pin
 var data=kernel.call("exchange",JSON.stringify(q)).get_string_from_utf8()
 if data.is_empty():
  push_error("Simulation stopped")
  set_process(false)
  return
 var previous=state
 state=JSON.parse_string(data)
 if started and not room and not q.get("reset",false) and not previous.is_empty():
  if state.home and not previous.home:say("Снова в деревне")
  elif state.rest and not previous.rest:say("Здоровье восстановлено")
  elif state.complete and not previous.complete:say("Святилище пробуждено")
  elif state.coins>previous.coins:say("+%d   ·   монет в кошельке %d"%[state.coins-previous.coins,state.coins])
  elif state.gems>previous.gems:say("Кристаллы   ·   %d / 23"%state.gems)
  elif state.has("journal") and info.has("journal"):
   for j in state.journal.size():
    var old=info.journal[j] if j<info.journal.size() else {}
    if old.get("phase")!=state.journal[j].phase:
     say(state.journal[j].title+"   ·   "+{"done":"выполнено","return":"пора вернуться","active":"принято"}.get(state.journal[j].phase,"доступно"))
     break
 if state.get("restored"):pin=state.restored
 if state.has("guide") and not room:
  if state.guide:
   guidance=state.guide
   waypoint=[guidance.x,guidance.z]
  else:drop_pin()
 if state.has("markers"):
  for k in ["markers","journal","progress","party","region"]:
   if state.has(k):info[k]=state[k]
 stage.present(kernel,state,$Director,balanced)
 var fx=state.meta.fx
 grade.visible=state.meta.stage>=0 or state.meta.sky[1]>.002 or fx.flash>.002 or fx.wave[1]!=0 or fx.radialBlur>0 or fx.vignette>.01 or fx.cutPower>.01 or fx.boxPower>.01 or not balanced
 if grade.visible:
  for name_ in fx:
   var val=fx[name_]
   if val is Array:val=Vector2(val[0],val[1]) if val.size()==2 else stage.v4(val)
   elif val is bool:val=float(val)
   material.set_shader_parameter(name_,val)
  material.set_shader_parameter("texel",Vector2.ONE/Vector2(get_viewport().get_texture().get_size()))
  material.set_shader_parameter("aspect",dim.x/dim.y)
  material.set_shader_parameter("domain",float(state.meta.sky[1]))
  material.set_shader_parameter("release",float(state.meta.sky[3]))
 for e in state.events:sound(e)
 frame_cost=Time.get_ticks_usec()-begin
func axis(k1,k2):return float(int(held.has(k1))-int(held.has(k2)))
func _process(dt):
 toast_left-=dt
 if page=="" or page=="home" or page=="photo" or room:
  var motion=(stick+Vector2(axis("right","left"),axis("down","up"))).limit_length()
  var rot=Vector2(axis("yaw_right","yaw_left"),axis("pitch_down","pitch_up"))*dt*1.85
  rot+=look*Vector2(.006,.005)*[.65,1.0,1.45][int(config.sensitivity)]*(-1 if config.invert else 1)
  look=Vector2.ZERO
  var q={"dt":minf(dt,.09),"dx":motion.x,"dy":motion.y,"run":held.has("sprint") or manual_run or (config.sprint and stick.length()>.94),"look":[rot.x,rot.y],"keys":commands,"sync":sync}
  if page=="home":q={"dt":minf(dt,.05)}
  elif page=="photo":q={"dt":0,"look":[rot.x,rot.y],"photo":LENSES[photo_index]}
  else:
   q.merge(reset_input,true)
   reset_input={}
   commands=[]
   sync=false
  if room:
   q.menu=page!=""
   if q.menu:
    q.dx=0
    q.dy=0
   room.drive(kernel,q)
   if room.reason:
    say(room.reason)
    leave_lan()
    return
  frame(q)
  if room and state.has("net"):
   room.deliver(state.net)
   if state.net.notice:say(state.net.notice)
  if started and not room:
   autosave+=dt
   if autosave>4.0:save_now();autosave=0
 ui.queue_redraw()
func _notification(what):
 if what==NOTIFICATION_WM_GO_BACK_REQUEST and ui and page!="home":navigate("back")
 if what in [NOTIFICATION_APPLICATION_PAUSED,NOTIFICATION_APPLICATION_FOCUS_OUT] and is_node_ready() and started:
  clear_input()
  if page=="":open_page("pause")
  save_now()
func _exit_tree():
 if room:room.stop()
 elif started:save_now()
 if is_instance_valid(kernel):kernel.free()
