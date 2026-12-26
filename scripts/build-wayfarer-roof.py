"""Blender-authored glazed terracotta roof for the wayfarer shelter.
Run blender -b --factory-startup --python scripts/build-wayfarer-roof.py.
Local coordinates are relative to the existing shelter base; no change to
posts, benches, original roof curvature/clearance or physical placement.
"""
from pathlib import Path
import math,json,bpy,bmesh
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'model-artifacts';OUT.mkdir(exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
for mat in bpy.data.materials:bpy.data.materials.remove(mat)
PAL={'tile-dark':(71,125,124),'tile-jade':(94,153,140),'tile-lichen':(112,164,146),'tile-sage':(125,172,151),'tile-teal':(87,149,143),'tile-light':(141,181,160),
     'tile-lip':(56,112,110),'deep-teal':(59,107,105),'wood':(139,96,60),'wood-dark':(91,62,47),'wood-light':(203,160,103),
     'ivory':(237,219,174),'ridge-gold':(205,167,108),'ridge-dark':(140,113,80)}
def lin(c):
    c=c/255;return c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4
M={}
for k,rgb in PAL.items():
    ma=bpy.data.materials.new(k);ma.diffuse_color=(*map(lin,rgb),1);ma.use_nodes=True
    nd=ma.node_tree.nodes.get('Principled BSDF');nd.inputs['Base Color'].default_value=ma.diffuse_color;nd.inputs['Roughness'].default_value=.69 if 'tile' in k else .86
    M[k]=ma
def cv(p):return (p[0],-p[2],p[1])
class Builder:
    def __init__(self):self.v=[];self.f=[];self.m=[]
    def add(self,v,faces,ma):
        off=len(self.v);self.v.extend(v);self.f.extend(tuple(off+i for i in f) for f in faces);self.m.extend([ma]*len(faces))
    def quad(self,v,ma):self.add(v,[(0,1,2,3)],ma)
    def create(self,name):
        mesh=bpy.data.meshes.new(name);mesh.from_pydata([cv(p) for p in self.v],[],self.f)
        for ma in M.values():mesh.materials.append(ma)
        for f,ma in zip(mesh.polygons,self.m):f.material_index=list(M).index(ma)
        mesh.validate(verbose=True);bm=bmesh.new();bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free();mesh.update()
        obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj)
        return obj
def roof(u,v,dy=0):
    return (u,.11+.83*(1-abs(v)/1.78)+.07*(1-v*v/3.1684)+dy,v)
# Complete top substrate and wooden underside, both distinct surfaces.
# Same original full curve and 2.24 x 1.78 half-extents.
base=Builder()
for sign in (-1,1):
    for j in range(4):
        a=sign*j*.445;b=sign*(j+1)*.445
        base.quad([roof(-2.24,a,-.013),roof(2.24,a,-.013),roof(2.24,b,-.013),roof(-2.24,b,-.013)],'deep-teal')
        base.quad([roof(-2.24,a,-.065),roof(2.24,a,-.065),roof(2.24,b,-.065),roof(-2.24,b,-.065)],'wood' if j%2==0 else 'wood-light')
base.create('Continuous curved roof foundation')
# Staggered low-poly glazed tiles. Individual beveled lower lips cast
# a baked dark line; seams are true spaces to the dark substrate.
tiles=Builder();colors=['tile-jade','tile-teal','tile-lichen','tile-sage','tile-jade','tile-light']
for sign in (-1,1):
    for j in range(4):
        lo=j*.445;hi=(j+1)*.445
        bounds=[-2.24]+([-1.96+i*.56 for i in range(8)] if j%2 else [-1.68+i*.56 for i in range(7)])+[2.24]
        for i in range(len(bounds)-1):
            a=bounds[i]+(.008 if i else .0);b=bounds[i+1]-(.008 if i+1<len(bounds)-1 else .0)
            v0=sign*(lo+.006 if j else lo);v1=sign*(hi-.070);v2=sign*hi
            c=colors[(i*17+j*31+i*j*7+(1 if sign<0 else 0))%len(colors)]
            tiles.quad([roof(a,v0,.025),roof(b,v0,.025),roof(b,v1,.038),roof(a,v1,.038)],c)
            tiles.quad([roof(a,v1,.038),roof(b,v1,.038),roof(b,v2,.055),roof(a,v2,.055)],'tile-sage' if c!='tile-light' else 'tile-light')
            tiles.quad([roof(a,v2,.055),roof(b,v2,.055),roof(b,v2,-.015),roof(a,v2,-.015)],'tile-lip')
tiles.create('Staggered glazed roof shingles')
# Broad warm eave fascia and a shaped timber border along each gable.
fascia=Builder()
for sign in (-1,1):
    for i in range(8):
        a=-2.24+i*.56;b=a+.56;v=sign*1.78
        fascia.quad([roof(a,v,-.015),roof(b,v,-.015),roof(b,v,-.11),roof(a,v,-.11)],'wood-light' if i%2 else 'ivory')
        fascia.quad([roof(a,v,-.11),roof(b,v,-.11),roof(b,v-sign*.05,-.065),roof(a,v-sign*.05,-.065)],'wood-dark')
    for end in (-1,1):
        u=end*2.24
        for j in range(4):
            a=sign*j*.445;b=sign*(j+1)*.445
            fascia.quad([roof(u,a,.033),roof(u,b,.033),roof(u,b,-.085),roof(u,a,-.085)],'wood-light')
            fascia.quad([roof(u,a,.033),roof(u,b,.033),roof(u-end*.045,b,.056),roof(u-end*.045,a,.056)],'ivory')
fascia.create('Carved warm eaves and gable trim')
# Ridge caps form a softly chamfered gold-green crest, within old height.
ridge=Builder()
profile=[(-.112,.028),(-.084,.071),(-.042,.103),(.042,.103),(.084,.071),(.112,.028)]
for i in range(8):
    a=-2.24+i*.56;b=a+.56
    for j in range(len(profile)-1):
        v,y=profile[j];V,Y=profile[j+1]
        # Arc above ridge center, not following both sloping roof faces.
        ridge.quad([(a,1.01+y,v),(b,1.01+y,v),(b,1.01+Y,V),(a,1.01+Y,V)],'ridge-gold' if j in (1,2,3) else 'ridge-dark')
for u in (-2.24,2.24):
    ridge.add([(u,1.01+y,v) for v,y in profile],[tuple(range(len(profile)))],'ridge-gold')
ridge.create('Segmented chamfered ridge crest')
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'wayfarer-roof.blend'))
bpy.ops.export_scene.gltf(filepath=str(OUT/'wayfarer-roof.glb'),export_format='GLB',export_yup=True)
light=Vector((-.38,-.8,.46)).normalized()
dep=bpy.context.evaluated_depsgraph_get();verts=[];lookup={};triangles=[]
for obj in bpy.context.scene.objects:
    if obj.type!='MESH':continue
    ev=obj.evaluated_get(dep);mesh=ev.to_mesh();mesh.calc_loop_triangles()
    for tri in mesh.loop_triangles:
        name=mesh.materials[mesh.polygons[tri.polygon_index].material_index].name
        norm=tri.normal;f=.88+.12*abs(norm.dot(light)) if 'tile' in name else .83+.17*max(0,norm.dot(light))
        rgb=[round(c*f) for c in PAL[name]];col=(rgb[0]<<16)|(rgb[1]<<8)|rgb[2]
        inds=[]
        for i in tri.vertices:
            p=mesh.vertices[i].co;q=(round(p.x*1000),round(p.z*1000),round(-p.y*1000))
            if q not in lookup:lookup[q]=len(verts);verts.append(q)
            inds.append(lookup[q])
        if len(set(inds))==3:triangles.append((*inds,col))
    ev.to_mesh_clear()
rows=lambda data:'\n'.join('  '+','.join('['+','.join(map(str,row))+']' for row in data[i:i+7])+',' for i in range(0,len(data),7))
ts="""// Generated by scripts/build-wayfarer-roof.py from actual Blender triangles.
// Integer millimetres, existing native static Mesh, same shelter base.
import { Mesh, type Point } from '../mesh';
const points: readonly (readonly [number,number,number])[] = [
"""+rows(verts)+"""
];
const faces: readonly (readonly [number,number,number,number])[] = [
"""+rows(triangles)+"""
];
export function appendBlenderWayfarerRoof(m:Mesh,x:number,y:number,z:number){
  const p=points.map(([a,b,c]):Point=>[x+a/1000,y+b/1000,z+c/1000]);
  for(const [a,b,c,color] of faces)m.tri(p[a],p[b],p[c],color);
}
"""
(ROOT/'src/game/models/wayfarerRoof.ts').write_text(ts)
metadata={'triangles':len(triangles),'vertices':len(verts)}
(OUT/'wayfarer-roof.json').write_text(json.dumps(metadata,indent=2));print(metadata)
