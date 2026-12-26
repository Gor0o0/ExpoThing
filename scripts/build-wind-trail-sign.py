"""Wind trail sign: one Blender-authored wooden waymark, baked into native Mesh.
Run: blender -b --factory-startup --python scripts/build-wind-trail-sign.py.
The existing sign placement, collision and two arrow directions are retained.
"""
from pathlib import Path
import math,json,bpy,bmesh
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'model-artifacts';OUT.mkdir(exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
for mat in bpy.data.materials:bpy.data.materials.remove(mat)
PAL={'oak':(146,99,67),'oak-shadow':(94,59,45),'oak-warm':(184,134,85),'ochre':(232,193,131),
     'stone':(149,160,147),'stone-edge':(109,131,125),'brass':(211,173,108),'jade':(91,156,147),
     'jade-light':(152,201,180),'ivory':(250,231,173)}
def lin(c):
    c=c/255;return c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4
M={}
for k,rgb in PAL.items():
    ma=bpy.data.materials.new(k);ma.diffuse_color=(*map(lin,rgb),1);ma.use_nodes=True
    nd=ma.node_tree.nodes.get('Principled BSDF');nd.inputs['Base Color'].default_value=ma.diffuse_color
    nd.inputs['Roughness'].default_value=.82;M[k]=ma
def at(a,r,y):return (math.cos(a)*r,y,math.sin(a)*r)
def cv(p):return (p[0],-p[2],p[1])
class Builder:
    def __init__(self):self.v=[];self.f=[];self.m=[]
    def add(self,v,faces,ma):
        off=len(self.v);self.v.extend(v);self.f.extend(tuple(off+i for i in f) for f in faces);self.m.extend([ma]*len(faces))
    def ring(self,n,profile,materials,caps=True):
        for j in range(len(profile)-1):
            r,y=profile[j];R,Y=profile[j+1]
            for i in range(n):
                a=(i+.5)*math.tau/n;b=(i+1.5)*math.tau/n
                self.add([at(a,r,y),at(b,r,y),at(b,R,Y),at(a,R,Y)],[(0,1,2,3)],materials[j])
        if caps:
            for j in (0,-1):
                r,y=profile[j]
                self.add([at((i+.5)*math.tau/n,r,y) for i in range(n)],[tuple(range(n))],materials[0 if j==0 else -1])
    def create(self,name):
        mesh=bpy.data.meshes.new(name);mesh.from_pydata([cv(p) for p in self.v],[],self.f)
        for ma in M.values():mesh.materials.append(ma)
        for f,ma in zip(mesh.polygons,self.m):f.material_index=list(M).index(ma)
        mesh.validate(verbose=True);bm=bmesh.new();bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free();mesh.update()
        obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj)
        return obj
post=Builder()
# radius was .23 at foot, .166 -> .14 above; use 8 facets but turn
# the first/last face profile so broad face shows shaded aged wood.
post.ring(8,[(.166,-.13),(.141,.83),(.065,.89),(.065,1.79),(.126,1.82),(.03,1.91)],['oak','ochre','oak-shadow','oak-warm','ochre'])
post.create('Tapered oak post and polished crown')
base=Builder()
base.ring(8,[(.23,-.08),(.23,.115),(.197,.18)],['stone-edge','stone'])
base.create('Cut stone foot')
# bevel thickness and outline are modelled, not just a painted quad.
shape=[(-.42,-.19),(.24,-.19),(.24,-.30),(.66,0),(.24,.30),(.24,.19),(-.42,.19)]
for direction in (-1,1):
    b=Builder();h=1.52 if direction==1 else 1.10;length=1 if direction==1 else .76
    def p(u,v,d):return (u*direction*length,h+v*length,d)
    n=len(shape)
    def contour(k,scale,depth):
        u,v=shape[k%n]
        return p(.04+(u-.04)*scale,v*scale,depth)
    profile=[(.91,-.079),(1,-.052),(1,.052),(.91,.079)]
    for j in range(3):
        q,z=profile[j];Q,Z=profile[j+1]
        for k in range(n):
            b.add([contour(k,q,z),contour(k+1,q,z),contour(k+1,Q,Z),contour(k,Q,Z)],[(0,1,2,3)],['ochre','oak-shadow','ochre'][j])
    # Slate-jade painted face, with gently brighter shaped arrowhead.
    # Split into rect and triangular tip exactly where the arrow flares.
    for sign in (-1,1):
        dep=.079*sign
        def q(i):return contour(i,.91,dep)
        b.add([q(i) for i in range(n)],[(0,1,5,6),(1,2,3,4,5)],'jade')
        # Inset little pale navigation arrow at each point, raised only
        # 2 mm to avoid coplanar decoration, icon reads from both sides.
        b.add([p(.15,-.15,.087*sign),p(.53,0,.087*sign),p(.15,.15,.087*sign)],[(0,1,2)],'ivory')
        if direction==1:
            for j in range(5):
                a=j*math.tau/5+.12;c=a+.78
                b.add([p(-.13,-.008,.088*sign),p(-.13+.128*math.cos(a),.128*math.sin(a)-.008,.088*sign),p(-.13+.085*math.cos(c),.085*math.sin(c)-.008,.088*sign)],[(0,1,2)],'ivory' if j%2==0 else 'jade-light')
        else:
            b.add([p(-.26,-.04,.088*sign),p(-.12,-.04,.088*sign),p(-.19,.10,.088*sign)],[(0,1,2)],'jade-light')
        # Brass mounting bolts, four small faceted diamonds per board.
        for u in (-.33,.115):
            b.add([p(u-.028,0,.089*sign),p(u,-.027,.089*sign),p(u+.028,0,.089*sign),p(u,.027,.089*sign)],[(0,1,2,3)],'brass')
    b.create('Forward sign with carved wind wheel' if direction==1 else 'Return arrow')
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'wind-trail-sign.blend'))
bpy.ops.export_scene.gltf(filepath=str(OUT/'wind-trail-sign.glb'),export_format='GLB',export_yup=True)
verts=[];lookup={};triangles=[]
light=Vector((-.38,-.8,.46)).normalized()
dep=bpy.context.evaluated_depsgraph_get()
for obj in bpy.context.scene.objects:
    if obj.type!='MESH':continue
    ev=obj.evaluated_get(dep);mesh=ev.to_mesh();mesh.calc_loop_triangles()
    for tri in mesh.loop_triangles:
        name=mesh.materials[mesh.polygons[tri.polygon_index].material_index].name
        norm=tri.normal;f=.88+.12*abs(norm.dot(light)) if 'jade' in name or name=='ivory' else .80+.20*max(0,norm.dot(light))
        rgb=[round(c*f) for c in PAL[name]];col=(rgb[0]<<16)|(rgb[1]<<8)|rgb[2]
        inds=[]
        for i in tri.vertices:
            p=obj.matrix_world@mesh.vertices[i].co;q=(round(p.x*1000),round(p.z*1000),round(-p.y*1000))
            if q not in lookup:lookup[q]=len(verts);verts.append(q)
            inds.append(lookup[q])
        if len(set(inds))==3:triangles.append((*inds,col))
    ev.to_mesh_clear()
rows=lambda data:'\n'.join('  '+','.join('['+','.join(map(str,row))+']' for row in data[i:i+7])+',' for i in range(0,len(data),7))
ts="""// Generated by scripts/build-wind-trail-sign.py from actual Blender triangles.
// Static batches keep one draw call; local geometry is placed by existing signs.
import { Mesh, type Point } from '../mesh';
const points: readonly (readonly [number,number,number])[] = [
"""+rows(verts)+"""
];
const faces: readonly (readonly [number,number,number,number])[] = [
"""+rows(triangles)+"""
];
export function appendBlenderTrailSign(m:Mesh,x:number,y:number,z:number,dx:number,dz:number){
  const len=Math.hypot(dx,dz),u=dx/len,v=dz/len;
  const p=points.map(([a,b,c]):Point=>[x+(u*a-v*c)/1000,y+b/1000,z+(v*a+u*c)/1000]);
  for(const [a,b,c,color] of faces)m.tri(p[a],p[b],p[c],color);
}
"""
(ROOT/'src/game/models/windTrailSign.ts').write_text(ts)
(OUT/'wind-trail-sign.json').write_text(json.dumps({'triangles':len(triangles),'vertices':len(verts)},indent=2))
print('TRIS',len(triangles),'UNIQUE',len(verts))
