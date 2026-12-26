extends Node3D
# One file seek per compressed, individually evictable island tile.
const MAT = preload("res://island.gdshader")
const GLOW = preload("res://aura.gdshader")
const LAYERS = {"grass":0, "crown":11, "terrain":4, "town":5, "water":3, "horizon":2}
var sun_depth:ImageTexture
var file:FileAccess
var origin:int
var tiles=[]
var models=[]
var materials={}
var visible_tiles={}
var pool=[]
var live=0
var sky:MeshInstance3D
var ocean:MeshInstance3D
var last_center=Vector2.INF
var last_balanced=false
var pending=[]
var last_meta={}
var loaded_triangles=0
var submitted=0

func _ready():
 var depth=FileAccess.get_file_as_bytes("res://sun.wind").decompress(1536*1536,FileAccess.COMPRESSION_DEFLATE)
 sun_depth=ImageTexture.create_from_image(Image.create_from_data(1536,1536,false,Image.FORMAT_R8,depth))
 file=FileAccess.open("res://atlas.wind",FileAccess.READ)
 var table=JSON.parse_string(file.get_buffer(file.get_32()).get_string_from_utf8())
 origin=file.get_position()
 for t in table:
  if t[0]=="actor": models.append(unpack(read_tile(t),true))
  else: tiles.append(t)
 var plane=PlaneMesh.new()
 plane.size=Vector2(640,640)
 ocean=instance(plane,material(3,1.0,false))
 var dome=BoxMesh.new()
 dome.size=Vector3.ONE*680
 sky=instance(dome,material(1,1.0,false))
 stream(Vector2(0,20),false,true)

func read_tile(t):
 file.seek(origin+int(t[3]))
 return file.get_buffer(int(t[4])).decompress(int(t[5]),FileAccess.COMPRESSION_DEFLATE)

func unpack(data:PackedByteArray,weighted:bool):
 var n=data.decode_u32(4)
 var a=[]
 a.resize(Mesh.ARRAY_MAX)
 a[Mesh.ARRAY_VERTEX]=bytes_to_var(data.slice(0,8+n*12))
 a[Mesh.ARRAY_COLOR]=bytes_to_var(data.slice(8+n*12,16+n*28))
 if weighted:
  a[Mesh.ARRAY_TEX_UV]=bytes_to_var(data.slice(16+n*28,24+n*36))
  a[Mesh.ARRAY_INDEX]=bytes_to_var(data.slice(24+n*36))
 var mesh=ArrayMesh.new()
 mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a)
 return mesh

func instance(mesh,mat):
 var node=MeshInstance3D.new()
 node.mesh=mesh
 node.material_override=mat
 node.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
 node.extra_cull_margin=1.25
 add_child(node)
 return node

func stream(center:Vector2,balanced:bool,initial=false):
 if center.distance_squared_to(last_center)>12 or last_balanced!=balanced:
  last_center=center
  last_balanced=balanced
  pending.clear()
  for i in tiles.size():
   var tile=tiles[i]
   var k=tile[0]
   var distance=Vector2(tile[1],tile[2]).distance_to(center)
   var reach=1000.0
   if k=="grass":reach=28.0 if balanced else 41.0
   elif k=="town" or k=="crown":reach=71.0 if balanced else 104.0
   elif k=="terrain":reach=143.0 if balanced else 200.0
   if visible_tiles.has(i):
    if distance>reach+tile[6]*0.78+6.0:
     loaded_triangles-=int(tile[7])
     visible_tiles[i].queue_free()
     visible_tiles.erase(i)
   elif distance<reach+tile[6]*0.78:
    pending.append([distance,i])
  pending.sort_custom(func(a,b):return a[0]>b[0])
 var stop=Time.get_ticks_usec()+1700
 while pending.size()>0:
  var i=pending.pop_back()[1]
  var tile=tiles[i]
  var node=instance(unpack(read_tile(tile),true),material(LAYERS[tile[0]],1.0,true))
  loaded_triangles+=int(tile[7])
  node.visible=not last_meta.get("storm",false)
  visible_tiles[i]=node
  if not initial and Time.get_ticks_usec()>stop: break

func material(k:int,a:float,weighted:bool):
 var alpha=clampi(roundi(a*30.0),0 if k==14 else 1,30)
 var key=k*128+alpha*2+int(weighted)
 if materials.has(key):return materials[key]
 var transparent=k in [6,7,8,9,16]
 var m=ShaderMaterial.new()
 m.shader=GLOW if transparent else MAT
 m.set_shader_parameter("has_weights",weighted)
 m.set_shader_parameter("mode",k)
 m.set_shader_parameter("sun_depth",sun_depth)
 m.set_shader_parameter("fxOpacity",0.0 if k==16 else alpha/30.0)
 m.set_shader_parameter("spiritOpacity",alpha/30.0)
 m.set_shader_parameter("postMask",1.0)
 materials[key]=m
 return m

func put(mesh,mat,tr):
 var item:MeshInstance3D
 if live==pool.size():
  item=instance(mesh,mat)
  pool.append(item)
 else:
  item=pool[live]
  if item.mesh!=mesh:item.mesh=mesh
  if item.material_override!=mat:item.material_override=mat
  item.visible=true
 item.transform=tr
 live+=1

func v(a):return Vector3(a[0],a[1],a[2])
func v4(a):return Vector4(a[0],a[1],a[2],a[3])
func present(kernel,f:Dictionary,camera:Camera3D,balanced:bool):
 var meta=f.meta
 last_meta=meta
 var eye=v(meta.eye)
 camera.position=eye
 camera.look_at(v(meta.look),v(meta.up))
 camera.fov=rad_to_deg(meta.lens)
 camera.far=720.0
 camera.near=0.075
 var hero=Vector3(f.x,f.y,f.z)
 stream(Vector2(f.x,f.z),balanced)
 sky.position=eye
 sky.material_override=material(10 if meta.storm else 1,1,false)
 ocean.visible=not meta.storm
 if visible_tiles.size() and visible_tiles.values()[0].visible==meta.storm:
  for tile in visible_tiles.values():tile.visible=not meta.storm
 live=0
 submitted=0
 for op in f.models:
  var tr=Transform3D(Vector3(op[3],op[4],op[5]),Vector3(op[7],op[8],op[9]),Vector3(op[11],op[12],op[13]),Vector3(op[15],op[16],op[17]))
  var mesh=models[int(op[0])]
  put(mesh,material(int(op[1]),op[2],true),tr)
 for i in f.geo.size():
  var data=kernel.call("exchange","#"+str(i))
  var op=f.geo[i]
  submitted+=data.decode_u32(4)/3
  put(unpack(data,false),material(int(op[0]),op[1],false),Transform3D.IDENTITY)
 for i in range(live,pool.size()):
  pool[i].visible=false
  pool[i].mesh=null
 var r=meta.rift
 var sk=meta.sky
 var atmosphere=Vector4(sin(sk[0])*sk[4],-cos(sk[0])*sk[4],sk[1],-1-sk[2] if sk[3] else sk[2])
 var params={"balanced":balanced,"eye":eye,"hero":hero,"mood":Vector4(meta.dim,1.0 if meta.storm else 0.0,meta.stage,r.strike),"time":float(f.t),"magicLight":v4(meta.light),"riftAxis":v4(meta.axis),"riftPhase":Vector4(r.open,r.front,r.light,f.y),"riteSky":atmosphere}
 for mat in materials.values():
  for k in params:mat.set_shader_parameter(k,params[k])
