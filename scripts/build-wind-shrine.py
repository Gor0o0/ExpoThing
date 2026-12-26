"""Wind shrine: authored beveled sandstone arch, carved columns, jade compass.
Run blender -b --factory-startup --python scripts/build-wind-shrine.py.
Column local ground y=0, nominal springline y=2.62. Runtime maps only shaft
height to exact site terrain, keeps pedestal/capital attachment and collision.
Arch local y=0 is springline, center x/z=0. Presentation objects offset only
for editable authoring; runtime consumes local triangle positions.
"""
from pathlib import Path
import math,json,bpy,bmesh
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'model-artifacts';OUT.mkdir(exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
for mat in bpy.data.materials:bpy.data.materials.remove(mat)
PAL={'sand':(183,182,155),'sand-warm':(208,196,160),'sand-light':(238,220,181),'sand-shadow':(133,151,143),
     'stone-dark':(89,116,117),'jade':(72,144,139),'jade-light':(137,200,176),'jade-dark':(49,111,113),
     'bronze':(172,134,85),'gold':(225,181,104),'gold-light':(250,220,149),'pale-inlay':(229,239,197)}
def lin(c):
    c=c/255;return c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4
M={}
for k,rgb in PAL.items():
    ma=bpy.data.materials.new(k);ma.diffuse_color=(*map(lin,rgb),1);ma.use_nodes=True
    nd=ma.node_tree.nodes.get('Principled BSDF');nd.inputs['Base Color'].default_value=ma.diffuse_color;nd.inputs['Roughness'].default_value=.86 if 'sand' in k or 'stone' in k else .71
    M[k]=ma
def at(a,r,z):return (math.cos(a)*r,math.sin(a)*r,z)
def cv(p):return (p[0],-p[2],p[1])
class Builder:
    def __init__(self):self.v=[];self.f=[];self.m=[]
    def add(self,v,faces,ma):
        off=len(self.v);self.v.extend(v);self.f.extend(tuple(off+i for i in f) for f in faces);self.m.extend([ma]*len(faces))
    def post(self,n,profile,materials,caps=True):
        def pt(a,r,y):return (math.cos(a)*r,y,math.sin(a)*r)
        for j in range(len(profile)-1):
            r,y=profile[j];R,Y=profile[j+1]
            for i in range(n):
                a=(i+.5)*math.tau/n;b=(i+1.5)*math.tau/n
                self.add([pt(a,r,y),pt(b,r,y),pt(b,R,Y),pt(a,R,Y)],[(0,1,2,3)],materials[j])
        if caps:
            for j in (0,-1):
                r,y=profile[j];self.add([pt((i+.5)*math.tau/n,r,y) for i in range(n)],[tuple(range(n))],materials[0 if j==0 else -1])
    def create(self,name,group):
        mesh=bpy.data.meshes.new(name);mesh.from_pydata([cv(p) for p in self.v],[],self.f)
        for ma in M.values():mesh.materials.append(ma)
        for f,ma in zip(mesh.polygons,self.m):f.material_index=list(M).index(ma)
        mesh.validate(verbose=True);bm=bmesh.new();bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free();mesh.update()
        obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj)
        obj['asset_group']=group
        if group=='column':obj.location.x=3.5
        return obj

# Continuous vaulted arc with a recessed jade channel. Profile has actual
# bevel faces and shaded soffit; no coincident strips. Exact radius 1.84..2.62
# and depth .45 match the old shrine. Large block tones read at distance.
arc=Builder()
prof=[(1.84,-.27),(1.91,-.45),(2.12,-.45),(2.12,-.425),(2.34,-.425),(2.34,-.45),(2.55,-.45),(2.62,-.27),
      (2.62,.27),(2.55,.45),(2.34,.45),(2.34,.425),(2.12,.425),(2.12,.45),(1.91,.45),(1.84,.27)]
mat=['sand-shadow','sand-light','bronze','jade','jade-dark','sand','sand-light','sand-shadow',
     'sand-light','sand-warm','bronze','jade','jade-dark','sand','sand-light','stone-dark']
for i in range(18):
    a=math.pi*i/18;b=math.pi*(i+1)/18
    for j in range(len(prof)):
        k=(j+1)%len(prof);r,z=prof[j];R,Z=prof[k]
        ma=mat[j]
        if ma=='sand' and i%3==0:ma='sand-warm'
        if ma=='sand-light' and i%4==1:ma='sand-warm'
        if ma=='jade' and i%2==1:ma='jade-light'
        arc.add([at(a,r,z),at(b,r,z),at(b,R,Z),at(a,R,Z)],[(0,1,2,3)],ma)
# End caps are buried in the existing column capitals, but keep the
# authored model closed. Front/back marks echo the wind direction.
for a in (0,math.pi):
    arc.add([at(a,r,z) for r,z in prof],[tuple(range(len(prof)))],'stone-dark')
for sign in (-1,1):
    for t in (.15,.325,.5,.675,.85):
        a=t*math.pi;d=.431*sign
        arc.add([at(a-.042,2.23,d),at(a,2.14,d),at(a+.042,2.23,d),at(a,2.32,d)],[(0,1,2,3)],'gold-light')
arc.create('Bevelled arch with carved jade ribbon','arch')

# Compass keystone: bronze diamond frame with inset, faceted green jewel.
# Keep the old decorative crystal envelope and its overlap with the arch.
key=Builder();cy=2.90
def diamond(i,s,z):
    x,y=[(-.45,0),(0,.63),(.45,0),(0,-.49)][i%4]
    return (x*s,cy+y*s,z)
for sign in (-1,1):
    for i in range(4):
        k=(i+1)%4
        key.add([diamond(i,1,0),diamond(k,1,0),diamond(k,.88,.13*sign),diamond(i,.88,.13*sign)],[(0,1,2,3)],'bronze')
        key.add([diamond(i,.88,.13*sign),diamond(k,.88,.13*sign),diamond(k,.66,.17*sign),diamond(i,.66,.17*sign)],[(0,1,2,3)],'gold-light' if i%2==0 else 'gold')
        key.add([diamond(i,.66,.17*sign),diamond(k,.66,.17*sign),(0,cy,.31*sign)],[(0,1,2)],'jade-light' if i%2==0 else 'jade')
key.create('Compass jewel set in bronze','arch')

# Single octagonal dressed-stone column master. Design on nominal springline
# 2.62, base and crown remain the previous heights after terrain mapping.
column=Builder()
column.post(8,[(.55,-.29),(.55,.12),(.515,.18),(.515,.32),(.445,.44),(.429,.53),(.429,2.18),(.455,2.26),(.49,2.37),(.53,2.48),(.55,2.56),(.55,2.72)],
 ['stone-dark','sand-shadow','sand-light','sand-warm','bronze','sand','sand-light','jade','sand-light','sand-warm','gold'])
column.create('Carved tapered pedestal','column')
inlay=Builder()
for sign in (-1,1):
    # The octagonal front/back facet lies at .429*cos(pi/8).
    # Inset frame and raised stone facets remain within the .55 collider.
    front=.406*sign;core=.418*sign;Y=1.36
    poly=[(-.155,0),(0,.34),(.155,0),(0,-.34)]
    for i in range(4):
        j=(i+1)%4
        def p(k,s,d):
            x,y=poly[k];return (x*s,Y+y*s,d)
        inlay.add([p(i,1,front),p(j,1,front),p(j,.72,core),p(i,.72,core)],[(0,1,2,3)],'sand-light' if i%2==0 else 'bronze')
        inlay.add([p(i,.72,core),p(j,.72,core),(0,Y,.445*sign)],[(0,1,2)],'jade-light' if i%2==0 else 'jade')
inlay.create('Four-faceted jade inset','column')
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'wind-shrine.blend'))
bpy.ops.export_scene.gltf(filepath=str(OUT/'wind-shrine.glb'),export_format='GLB',export_yup=True)
light=Vector((-.38,-.8,.46)).normalized()
dep=bpy.context.evaluated_depsgraph_get();baked={}
for group in ('arch','column'):
    verts=[];lookup={};triangles=[]
    for obj in bpy.context.scene.objects:
        if obj.type!='MESH' or obj.get('asset_group')!=group:continue
        ev=obj.evaluated_get(dep);mesh=ev.to_mesh();mesh.calc_loop_triangles()
        for tri in mesh.loop_triangles:
            name=mesh.materials[mesh.polygons[tri.polygon_index].material_index].name
            norm=tri.normal;f=.88+.12*abs(norm.dot(light)) if 'jade' in name else .83+.17*max(0,norm.dot(light))
            rgb=[round(c*f) for c in PAL[name]];col=(rgb[0]<<16)|(rgb[1]<<8)|rgb[2]
            inds=[]
            for i in tri.vertices:
                p=mesh.vertices[i].co;q=(round(p.x*1000),round(p.z*1000),round(-p.y*1000))
                if q not in lookup:lookup[q]=len(verts);verts.append(q)
                inds.append(lookup[q])
            if len(set(inds))==3:triangles.append((*inds,col))
        ev.to_mesh_clear()
    baked[group]=(verts,triangles)
rows=lambda data:'\n'.join('  '+','.join('['+','.join(map(str,row))+']' for row in data[i:i+7])+',' for i in range(0,len(data),7))
ts="""// Generated by scripts/build-wind-shrine.py from actual triangulated Blender meshes.
// Integer millimetres, existing native Mesh and static village batching.
import { Mesh, type Point } from '../mesh';
"""
for group,(verts,triangles) in baked.items():
    ts+=f"const {group}Points: readonly (readonly [number,number,number])[] = [\n"+rows(verts)+"\n];\n"
    ts+=f"const {group}Faces: readonly (readonly [number,number,number,number])[] = [\n"+rows(triangles)+"\n];\n"
ts+="""
export function appendBlenderShrineArch(m:Mesh,x:number,y:number,z:number){
  const p=archPoints.map(([a,b,c]):Point=>[x+a/1000,y+b/1000,z+c/1000]);
  for(const [a,b,c,color] of archFaces)m.tri(p[a],p[b],p[c],color);
}
export function appendBlenderShrineColumn(m:Mesh,x:number,y:number,z:number,spring:number,radius:number){
  const scale=radius/.55,extra=spring-y-2.62;
  // Keep the foot to .53m and capital from nominal 2.18m upward
  // rigid, only stretch the long straight shaft to uneven ground.
  const h=(b:number)=>b/1000+extra*Math.max(0,Math.min(1,(b-530)/1650));
  const p=columnPoints.map(([a,b,c]):Point=>[x+a*scale/1000,y+h(b),z+c*scale/1000]);
  for(const [a,b,c,color] of columnFaces)m.tri(p[a],p[b],p[c],color);
}
"""
(ROOT/'src/game/models/windShrine.ts').write_text(ts)
metadata={group:{'triangles':len(faces),'vertices':len(verts)} for group,(verts,faces) in baked.items()}
(OUT/'wind-shrine.json').write_text(json.dumps(metadata,indent=2));print(metadata)
