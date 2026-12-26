extends SceneTree
func _initialize():
 for k in ["island","aura"]:
  var m=ShaderMaterial.new()
  m.shader=load("res://"+k+".gdshader")
  print(k,m.shader.get_shader_uniform_list().size())
 quit()
