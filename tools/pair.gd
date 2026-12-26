extends SceneTree
var subject
var stage_id=0
func _initialize():call_deferred("run")
func press(k):
 for down in [true,false]:
  var ev=InputEventKey.new()
  ev.physical_keycode=k
  ev.keycode=k
  ev.pressed=down
  root.push_input(ev,true)
func run():
 var args=OS.get_cmdline_user_args()
 var host=args[0]=="host"
 var tmp=args[1]
 change_scene_to_file("res://main.tscn")
 for i in 4:await process_frame
 subject=current_scene
 subject.navigate("network")
 if host:
  subject.navigate("host")
 else:
  for i in 150:
   if FileAccess.file_exists(tmp):break
   await process_frame
  subject.ui.ip.text="127.0.0.1"
  subject.ui.pin_field.text=FileAccess.get_file_as_string(tmp)
  subject.navigate("join")
 var spent=Time.get_ticks_msec()
 var flag=false
 var begin=-1
 var earliest=0
 var seen=6
 var other_seen=false
 var final_hp=-1
 var moved=false
 while Time.get_ticks_msec()-spent<15000:
  await process_frame
  if not subject.room:
   print("Disconnected ",subject.toast)
   break
  var s=subject.state
  if not s.has("net"):continue
  var net=s.net
  if net.connected and not flag:
   flag=true
   print("WELCOME ",net.id," ",s.hero)
   if host:
    var f=FileAccess.open(tmp,FileAccess.WRITE)
    f.store_string(subject.room.code)
    f.close()
  if not net.other or not net.other.connected:continue
  if not other_seen:
   other_seen=true
   begin=Time.get_ticks_msec()
   print("PARTNER ",net.other.id," hero ",net.other.hero)
   if DisplayServer.get_name()!="headless":
    await RenderingServer.frame_post_draw
    root.get_texture().get_image().save_png(args[2]+"/pair.png")
  if net.foe.hp!=seen:
   print("HP ",net.foe.hp," revision ",net.revision)
   seen=net.foe.hp
  var age=Time.get_ticks_msec()-begin
  if age>400 and age>=earliest and seen>0:
   press(KEY_1 if stage_id==0 else KEY_F)
   stage_id+=1
   earliest=age+630
  if seen==0:
   final_hp=0
   if not moved:
    print("CLEARED rotors=",net.rotors," wind=",net.wind)
    moved=true
   if age>5200:
    print("SYNC OK ",net.id," ",net.revision)
    break
 subject.leave_lan()
 quit(0 if other_seen and final_hp==0 else 1)
