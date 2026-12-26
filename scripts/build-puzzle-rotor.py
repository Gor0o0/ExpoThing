"""Wind-puzzle bronze and jade rotor, authored in Blender and baked offline.
Run blender -b --factory-startup --python scripts/build-puzzle-rotor.py.
"""
from pathlib import Path
import math, json, bpy, bmesh
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'model-artifacts';OUT.mkdir(exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
for mat in bpy.data.materials:bpy.data.materials.remove(mat)
PAL={'brass':(196,158,99),'brass-lit':(235,209,154),'brass-bevel':(169,130,80),'patina':(91,124,120),
     'jade':(82,153,148),'jade-light':(151,200,179),'jade-edge':(52,119,116),'inlay':(219,232,189)}
def lin(c):
    c=c/255
    return c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4
M={}
for k,rgb in PAL.items():
    ma=bpy.data.materials.new(k);ma.diffuse_color=(*map(lin,rgb),1);ma.use_nodes=True
    node=ma.node_tree.nodes.get('Principled BSDF');node.inputs['Base Color'].default_value=ma.diffuse_color
    node.inputs['Roughness'].default_value=.60 if 'brass' in k else .85
    M[k]=ma
def at(a,r,z):return (math.cos(a)*r,math.sin(a)*r,z)
def cv(p):return (p[0],-p[2],p[1])
class Builder:
    def __init__(self):self.v=[];self.f=[];self.m=[]
    def add(self,v,faces,ma):
        off=len(self.v);self.v.extend(v);self.f.extend(tuple(off+i for i in f) for f in faces);self.m.extend([ma]*len(faces))
    def ring(self,n,profile,materials,closed=True,caps=False):
        for j in range(len(profile) if closed else len(profile)-1):
            k=(j+1)%len(profile);r,z=profile[j];R,Z=profile[k]
            for i in range(n):
                a=i*math.tau/n;b=(i+1)*math.tau/n
                self.add([at(a,r,z),at(b,r,z),at(b,R,Z),at(a,R,Z)],[(0,1,2,3)],materials[j])
        if caps:
            for j in (0,-1):
                r,z=profile[j];self.add([at(i*math.tau/n,r,z) for i in range(n)],[tuple(range(n))],materials[0 if j==0 else -1])
    def create(self,name):
        mesh=bpy.data.meshes.new(name);mesh.from_pydata([cv(p) for p in self.v],[],self.f)
        for ma in M.values():mesh.materials.append(ma)
        for f,ma in zip(mesh.polygons,self.m):f.material_index=list(M).index(ma)
        mesh.validate(verbose=True);bm=bmesh.new();bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free();mesh.update()
        obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj)
        return obj
rim=Builder()
rim.ring(24,[(.68,-.042),(.695,-.062),(.765,-.062),(.78,-.042),(.78,.042),(.765,.062),(.695,.062),(.68,.042)],
 ['patina','brass','patina','brass-bevel','brass-lit','brass','brass-lit','patina'])
# Eight polished jade lozenges embedded in the face. Keep them away from
# lit puzzle marker's .80 radius and avoid coplanar faces.
for i in range(8):
    a=math.tau*i/8
    rim.add([at(a-.032,.729,.067),at(a,.710,.067),at(a+.032,.729,.067),at(a,.750,.067)],[(0,1,2,3)],'jade-edge')
rim.create('Bevelled bronze ring with inlaid jade')
for j in range(4):
    b=Builder();phase=j*math.tau/4
    def vane(t,s):
        angle=phase+.73*t+s*(.024+.25*math.sin(math.pi*t))
        # Central raised ridge, sculpted airfoil rather than a flat sheet.
        z=.020+.048*math.sin(math.pi*t)*(1-abs(s))+.028*s
        return at(angle,.17+.54*t,z)
    levels=[0,.18,.38,.62,.82,1]
    across=[-1,-.12,1]
    for k in range(len(levels)-1):
        a,c=levels[k:k+2]
        for i in range(2):
            s,T=across[i:i+2]
            b.add([vane(a,s),vane(c,s),vane(c,T),vane(a,T)],[(0,1,2,3)],'jade-light' if i==0 else 'jade')
    # Fine brass line follows the forward lip, as a second shaped strip.
    for k in range(len(levels)-1):
        a,c=levels[k:k+2]
        def tip(t,s):
            p=vane(t,s);return (*p[:2],p[2]+.004)
        b.add([tip(a,.89),tip(c,.89),tip(c,1),tip(a,1)],[(0,1,2,3)],'brass-lit')
    b.create('Swept jade vane %d'%(j+1))
hub=Builder()
hub.ring(10,[(.14,-.077),(.20,-.045),(.20,.045),(.16,.092),(.115,.102),(.072,.116)],
 ['patina','brass-bevel','brass','brass-lit','jade-edge','inlay'],False,True)
hub.create('Carved central spindle')
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'puzzle-rotor.blend'))
bpy.ops.export_scene.gltf(filepath=str(OUT/'puzzle-rotor.glb'),export_format='GLB',export_yup=True)
verts=[];lookup={};triangles=[]
light=Vector((-.38,-.8,.46)).normalized()
dep=bpy.context.evaluated_depsgraph_get()
for obj in bpy.context.scene.objects:
    if obj.type!='MESH':continue
    ev=obj.evaluated_get(dep);mesh=ev.to_mesh();mesh.calc_loop_triangles()
    for tri in mesh.loop_triangles:
        name=mesh.materials[mesh.polygons[tri.polygon_index].material_index].name
        norm=tri.normal;f=.82+.18*abs(norm.dot(light)) if 'jade' in name else .77+.23*max(0,norm.dot(light))
        rgb=[round(c*f) for c in PAL[name]];col=(rgb[0]<<16)|(rgb[1]<<8)|rgb[2]
        inds=[]
        for i in tri.vertices:
            p=obj.matrix_world@mesh.vertices[i].co;q=(round(p.x*1000),round(p.z*1000),round(-p.y*1000))
            if q not in lookup:lookup[q]=len(verts);verts.append(q)
            inds.append(lookup[q])
        if len(set(inds))==3:triangles.append((*inds,col))
    ev.to_mesh_clear()
rows=lambda data:'\n'.join('  '+','.join('['+','.join(map(str,row))+']' for row in data[i:i+7])+',' for i in range(0,len(data),7))
ts="""// Generated by scripts/build-puzzle-rotor.py from triangulated Blender meshes.
// Metres encoded as integer millimetres; renderer remains native Mesh.
import { Mesh, type Point } from '../mesh';
const points: readonly (readonly [number,number,number])[] = [
"""+rows(verts)+"""
];
const faces: readonly (readonly [number,number,number,number])[] = [
"""+rows(triangles)+"""
];
export function blenderPuzzleRotor(){
  const m=new Mesh();
  const p=points.map(([x,y,z]):Point=>[x/1000,y/1000,z/1000]);
  for(const [a,b,c,color] of faces)m.tri(p[a],p[b],p[c],color);
  return m;
}
"""
(ROOT/'src/game/models/puzzleRotor.ts').write_text(ts)
(OUT/'puzzle-rotor.json').write_text(json.dumps({'triangles':len(triangles),'vertices':len(verts)},indent=2))
print('TRIS',len(triangles),'UNIQUE',len(verts))
