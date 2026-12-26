extends SceneTree
func _initialize():
 call_deferred("run")
func run():
 change_scene_to_file("res://main.tscn")
 for i in 10:await process_frame
 await RenderingServer.frame_post_draw
 print("Render ",current_scene.state.get("t"),"  GPU ",RenderingServer.get_video_adapter_name(),"  draws ",Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME))
 root.get_texture().get_image().save_png(OS.get_cmdline_user_args()[0])
 quit()
