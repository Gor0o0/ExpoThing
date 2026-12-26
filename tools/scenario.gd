extends SceneTree
var main
var folder=""
var actual=false
var failed=0
var events=[]
func _initialize():call_deferred("run")
func check(ok,msg):
 if not ok:failed+=1
 print("PASS " if ok else "FAIL ",msg)
func key(k,down=true):
 var e=InputEventKey.new()
 e.keycode=k
 e.physical_keycode=k
 e.pressed=down
 root.push_input(e,true)
func tap(k):
 key(k)
 key(k,false)
func touch(which,down,idx=0):
 var pos=Vector2(-1,-1)
 for z in main.ui.zones:
  if z[0]==which:pos=z[1].get_center() if z[1] is Rect2 else z[1]
 if pos.x<0:check(false,"target "+which);return
 var e=InputEventScreenTouch.new()
 e.position=pos
 e.pressed=down
 e.index=idx
 root.push_input(e,true)
func ticks(n):
 for i in n:
  await process_frame
  for e in main.state.events:
   print("FX ",e)
   events.append(e)
func snap(name_):
 if actual:
  await RenderingServer.frame_post_draw
  root.get_texture().get_image().save_png(folder+"/"+name_+".png")
 print(name_," t=",main.state.t," hero=",main.state.hero," phase=",main.state.phase," p=",main.state.picks," geo=",main.stage.submitted," kernel_us=",main.frame_cost," page=",main.page)
func run():
 actual=DisplayServer.get_name()!="headless"
 folder=OS.get_cmdline_user_args()[0]
 change_scene_to_file("res://main.tscn")
 await process_frame
 await process_frame
 main=current_scene
 await ticks(3)
 await snap("menu")
 tap(KEY_ENTER)
 await ticks(2)
 check(main.page=="" and main.started,"menu to world")
 await snap("village")
 key(KEY_A)
 await ticks(6)
 key(KEY_A,false)
 check(main.state.x<-.5,"walk")
 check(main.state.action!="","keeper nearby")
 tap(KEY_T)
 await ticks(2)
 check(JSON.parse_string(main.info.progress).keeper!="offered","accept")
 tap(KEY_M)
 await ticks(2)
 await snap("map")
 tap(KEY_ESCAPE)
 await ticks(2)
 tap(KEY_J)
 await ticks(2)
 await snap("journal")
 tap(KEY_ESCAPE)
 await ticks(2)
 if not main.state.hero:tap(KEY_E)
 await ticks(4)
 check(main.state.hero==1,"Yuki swap")
 for i in 3:
  tap(KEY_F)
  await ticks(7)
 check(main.state.charge==3,"beam charge")
 tap(KEY_R)
 await ticks(4)
 check(main.state.phase=="domain","domain")
 await snap("domain")
 for k in [KEY_1,KEY_2,KEY_3]:
  tap(k)
  await ticks(8)
 await ticks(7)
 await snap("oath")
 await ticks(12)
 await snap("light")
 await ticks(35)
 check(main.state.phase=="idle" and main.state.meta.stage<0 and not main.state.meta.storm,"return")
 check(events.any(func(e):return e[2]=="oath" and e[3]==3),"oath 3")
 await snap("after")
 main.save_now()
 print("END failures ",failed)
 quit(failed)
