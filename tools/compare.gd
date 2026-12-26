extends SceneTree
# In-memory fixture for the renderer comparison. Nothing is written to res://.
var game
var dst
var stats={}
var last=0
func _initialize():call_deferred("run")
func frame(n,keys=[],pos=null):
 var left=n
 while left>0:
  var take=mini(left,6)
  var q={"dt":take/60.0,"keys":keys}
  if pos!=null:q.testPos=pos
  game.frame(q)
  left-=take
  pos=null
  keys=[]
 game.ui.queue_redraw()
func snap(title,n,keys=[],pos=null):
 frame(n,keys,pos)
 await process_frame
 await RenderingServer.frame_post_draw
 root.get_texture().get_image().save_png(dst+"/"+title+".png")
 var s=game.state
 stats[title]={"state":[s.x,s.y,s.z,s.t,s.hero,s.phase],"eye":s.meta.eye,"lens":s.meta.lens,"stage":s.meta.stage,"grade":s.meta.sky,"geometry":game.stage.submitted,"loaded":game.stage.loaded_triangles,"tiles":game.stage.visible_tiles.size(),"pending":game.stage.pending.size(),"draws":Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME),"prim":Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME),"cpu":game.frame_cost,"vram":Performance.get_monitor(Performance.RENDER_VIDEO_MEM_USED),"memory":OS.get_static_memory_usage()}
 print(title," ",stats[title].state," ",s.meta.stage," ",s.meta.sky," ",game.stage.submitted)
func run():
 dst=OS.get_cmdline_user_args()[0]
 change_scene_to_file("res://main.tscn")
 await process_frame
 await process_frame
 game=current_scene
 game.set_process(false)
 game.kernel.free()
 game.kernel=ClassDB.instantiate("WindKernel")
 var src=FileAccess.get_file_as_string("res://runtime.wind").replace("if (q.reset) {","if(q.testPos){let [x,z,yaw]=q.testPos;g.clear();g.x=x;g.z=z;g.y=g.supportY=g.surfaceAt(x,z,0);g.yaw=yaw;g.pitch=.128;g.face=Math.PI-yaw;g.vy=0;g.air=false;g.enemies=[];}if(q.keys?.includes('power'))g.charge=3; if (q.reset) {")
 print(game.kernel.call("exchange",src).get_string_from_utf8())
 game.page=""
 game.config.sound=false
 game.balanced=OS.get_cmdline_user_args().size()>1
 game.config.balanced=game.balanced
 game.apply_options()
 await snap("village",12)
 var samples=[]
 for i in 18:
  var now=Time.get_ticks_usec()
  frame(1)
  await process_frame
  await RenderingServer.frame_post_draw
  samples.append([(Time.get_ticks_usec()-now)/1000.0,game.frame_cost/1000.0])
 stats.samples=samples
 await snap("coast",12,[],[-5,44,3.08])
 await snap("forest",12,[],[-23,20,.8])
 await snap("town",12,[],[-2,27,-.36])
 frame(12,[],[0,20,0])
 await snap("lash",18,["attack","-attack"])
 frame(52)
 frame(1,["power","ult"])
 var prev=1
 for shot in [[27,"close"],[110,"sky"],[172,"ink"],[220,"rupture"],[258,"strike"],[291,"rift"],[390,"return"]]:
  await snap(shot[1],shot[0]-prev)
  prev=shot[0]
 frame(15,["swap","power"])
 await snap("beam",9,["attack","-attack"])
 frame(28)
 await snap("domain",13,["ult"])
 for i in 3:frame(24,["skill"+str(i)])
 await snap("oath",23)
 await snap("light",28)
 await snap("restore",105)
 var f=FileAccess.open(dst+"/godot.json",FileAccess.WRITE)
 f.store_string(JSON.stringify(stats))
 f.close()
 quit()
