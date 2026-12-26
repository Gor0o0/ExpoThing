extends SceneTree
# Drive the same touch zones as a player does. Absolutely no simulation overrides.
var game
var folder
var errors=0
var serial=0
var record=false
var kinds=[]
var events=[]
var run_video=false
func _initialize():call_deferred("run")
func check(value,message):
 if not value:errors+=1
 print("PASS " if value else "FAIL ",message)
func press(p,down,idx=0):
 var e=InputEventScreenTouch.new()
 e.position=p
 e.index=idx
 e.pressed=down
 root.push_input(e,true)
func move(idx,p,rel):
 var e=InputEventScreenDrag.new()
 e.index=idx
 e.position=p
 e.relative=rel
 root.push_input(e,true)
func target(name_):
 for z in game.ui.zones:
  if z[0]==name_:return z[1].get_center() if z[1] is Rect2 else z[1]
 check(false,"missing "+name_+" on "+game.page)
 return Vector2.ZERO
func tap(id):
 var p=target(id)
 press(p,true,4)
 press(p,false,4)
func snap(name_):
 if run_video:root.get_texture().get_image().save_png(folder+"/"+name_+".png")
func frames(n):
 for i in n:
  await process_frame
  if run_video:await RenderingServer.frame_post_draw
  else:game.ui._draw()
  var s=game.state
  for e in s.events:
   print("ACT ",serial," ",e.slice(0,4))
   events.append(e)
   kinds.append(e[2] if e[2]!=null else e[0])
  if record and run_video:
   snap("%04d"%serial)
   serial+=1
func run():
 run_video=DisplayServer.get_name()!="headless"
 folder=OS.get_cmdline_user_args()[0]
 change_scene_to_file("res://main.tscn")
 await process_frame
 await process_frame
 game=current_scene
 await frames(4)
 snap("menu")
 tap("party")
 await frames(2)
 snap("heroes")
 tap("yuki")
 await frames(3)
 check(game.page=="" and game.state.hero==1,"touch choose Yuki")
 var start=Vector2(122,359)
 press(start,true,1)
 move(1,start+Vector2(-40,1),Vector2(-40,1))
 press(Vector2(565,206),true,2)
 move(2,Vector2(572,210),Vector2(7,4))
 await frames(5)
 press(start,false,1)
 press(Vector2(572,210),false,2)
 check(game.state.x<-.4 and absf(game.state.yaw)>.01,"concurrent move and view")
 if game.state.action:
  tap("use")
  await frames(2)
  check(JSON.parse_string(game.info.progress).keeper!="offered","accept")
 tap("map")
 await frames(2)
 var mark=target("map_area")+Vector2(30,-32)
 press(mark,true)
 press(mark,false)
 await frames(1)
 check(game.waypoint.size()==2,"waypoint")
 snap("atlas")
 tap("unpin")
 await frames(1)
 tap("back")
 await frames(2)
 tap("pause")
 await frames(2)
 tap("photo")
 await frames(2)
 var pre=game.state.t
 press(Vector2(300,270),true,1)
 press(Vector2(450,270),true,2)
 move(2,Vector2(600,270),Vector2(150,0))
 await frames(2)
 press(Vector2(300,270),false,1)
 press(Vector2(600,270),false,2)
 check(game.state.t==pre and game.photo_index==4 and game.state.meta.lens<.65,"photo pinch paused")
 tap("resume")
 await frames(3)
 record=true
 for i in 3:
  tap("attack")
  await frames(8)
 check(game.state.charge==3,"Yuki beam charge")
 tap("swap")
 await frames(4)
 check(game.state.hero==0,"switch Lissa")
 tap("ult")
 await frames(7)
 check(game.state.ult>0,"Lissa cinematic")
 await frames(122)
 check(game.state.ult<=0 and game.state.meta.stage<0,"Lissa world restored")
 tap("swap")
 await frames(3)
 for i in 3:
  tap("attack")
  await frames(8)
 tap("ult")
 await frames(6)
 check(game.state.phase=="domain","touch domain")
 for i in 3:
  tap("skill"+str(i))
  await frames(9)
 await frames(48)
 check(events.any(func(e):return e[2]=="oath" and e[3]==3),"automatic Oath 3")
 check(game.state.phase=="idle" and game.state.meta.sky[1]<.01 and not game.state.meta.storm,"Yuki world restored")
 record=false
 tap("pause")
 await frames(2)
 tap("home")
 await frames(3)
 tap("play")
 await frames(4)
 check(game.state.hero==1 and JSON.parse_string(game.info.progress).keeper!="offered","save slot reload")
 print("END frames ",serial," failures ",errors)
 quit(errors)
