"""Blender-authored tea-porch props, baked into the existing static mesh.
Run blender -b --factory-startup --python scripts/build-hub-inn-details.py.
Master scene shows one lantern and one sign beside each other; presentation
offsets are excluded from local runtime geometry. No glTF decoder at runtime.
"""
from pathlib import Path
import math,json,bpy,bmesh
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'model-artifacts';OUT.mkdir(exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
for mat in bpy.data.materials:bpy.data.materials.remove(mat)
PAL={'wood':(139,91,55),'wood-dark':(87,58,43),'wood-edge':(216,166,100),
     'brass':(218,175,101),'bronze':(113,81,54),'teal':(69,134,126),'teal-light':(139,190,170),
     'paper':(251,218,156),'paper-edge':(245,181,108),'ivory':(255,239,188)}
def lin(c):
    c=c/255;return c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4
M={}
for k,rgb in PAL.items():
    ma=bpy.data.materials.new(k);ma.diffuse_color=(*map(lin,rgb),1);ma.use_nodes=True
    nd=ma.node_tree.nodes.get('Principled BSDF');nd.inputs['Base Color'].default_value=ma.diffuse_color;nd.inputs['Roughness'].default_value=.82
    M[k]=ma
def at(a,r,y):return (math.cos(a)*r,y,math.sin(a)*r)
def cv(p):return (p[0],-p[2],p[1])
class Builder:
    def __init__(self):self.v=[];self.f=[];self.m=[]
    def add(self,v,faces,ma):
        off=len(self.v);self.v.extend(v);self.f.extend(tuple(off+i for i in f) for f in faces);self.m.extend([ma]*len(faces))
    def ring(self,n,profile,materials,caps=True,center=(0,0)):
        def pt(a,r,y):return (math.cos(a)*r+center[0],y,math.sin(a)*r+center[1])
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
        obj['asset_group']=group;obj.location.x=.56 if group=='lantern' else -.56
        return obj

# Six-sided paper lamp: hang point y=0, bottom -.50, radius .088,
# all wood/bronze surfaces opaque, no extra transparency or light pass.
bracket=Builder();bracket.ring(4,[(.014,0),(.014,-.265)],['bronze']);bracket.create('Lantern hanger','lantern')
lamp=Builder()
lamp.ring(6,[(.034,-.50),(.065,-.475),(.082,-.457),(.088,-.330),(.074,-.298),(.042,-.277),(.022,-.265)],
 ['bronze','brass','paper','paper-edge','bronze','brass'])
lamp.create('Faceted amber paper lantern','lantern')
bars=Builder()
# Narrow brass ribs over the curved face; end at the physical collars.
for i in range(6):
    a=(i+.5)*math.tau/6
    bars.add([at(a-.042,.083,-.457),at(a+.042,.083,-.457),at(a+.042,.087,-.33),at(a-.042,.087,-.33)],[(0,1,2,3)],'bronze')
bars.create('Bronze framework','lantern')

hanger=Builder()
for x in (-.22,.22):hanger.ring(4,[(.013,.047),(.013,-.012)],['bronze'],True,(x,0))
hanger.create('Two porch sign hooks','sign')
# Rounded wood plaque, title-free so localization is unchanged.
board=Builder()
shape=[(-.38,-.045),(-.335,0),(.335,0),(.38,-.045),(.38,-.286),(.335,-.343),(-.335,-.343),(-.38,-.286)]
def p(i,s,d):
    x,y=shape[i%8]
    return (x*s,-.1715+(y+.1715)*s,d)
prof=[(.92,-.030),(1,-.016),(1,.016),(.92,.030)]
for j in range(3):
    s,z=prof[j];S,Z=prof[j+1]
    for i in range(8):
        board.add([p(i,s,z),p(i+1,s,z),p(i+1,S,Z),p(i,S,Z)],[(0,1,2,3)],['wood-edge','wood-dark','wood-edge'][j])
for side in [-1,1]:
    face=.030*side
    board.add([p(i,.92,face) for i in range(8)],[tuple(range(8))],'wood')
    panel=.035*side
    board.add([p(i,.80,panel) for i in range(8)],[tuple(range(8))],'teal')
    # Decorative gold edging (not a coplanar face), four restrained studs.
    for x in (-.278,.278):
        for y in (-.070,-.270):
            d=.041*side
            board.add([(x-.014,y,d),(x,y+.014,d),(x+.014,y,d),(x,y-.014,d)],[(0,1,2,3)],'brass')
    # Ivory teacup silhouette / handle / saucer; steam has no interaction.
    d=.043*side
    board.add([(-.145,-.138,d),(.10,-.138,d),(.08,-.212,d),(.035,-.23,d),(-.095,-.23,d),(-.13,-.205,d)],[(0,1,2,3,4,5)],'ivory')
    for i in range(5):
        a=(-math.pi/2+i*math.pi/5);b=a+math.pi/5
        def h(a,r): return (.106+r*math.cos(a),-.182+r*math.sin(a),d)
        board.add([h(a,.043),h(b,.043),h(b,.027),h(a,.027)],[(0,1,2,3)],'ivory')
    board.add([(-.166,-.247,d),(.149,-.247,d),(.117,-.259,d),(-.137,-.259,d)],[(0,1,2,3)],'ivory')
    for x in (-.065,.017):
        board.add([(x-.008,-.124,d),(x+.005,-.124,d),(x+.018,-.094,d),(x+.003,-.072,d),(x-.009,-.074,d),(x+.003,-.095,d)],[(0,1,2,5),(2,3,4,5)],'paper')
board.create('Chamfered jade teacup emblem','sign')
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'hub-inn-details.blend'))
bpy.ops.export_scene.gltf(filepath=str(OUT/'hub-inn-details.glb'),export_format='GLB',export_yup=True)
light=Vector((-.38,-.8,.46)).normalized()
dep=bpy.context.evaluated_depsgraph_get();baked={}
for group in ('lantern','sign'):
    verts=[];lookup={};triangles=[]
    for obj in bpy.context.scene.objects:
        if obj.type!='MESH' or obj.get('asset_group')!=group:continue
        ev=obj.evaluated_get(dep);mesh=ev.to_mesh();mesh.calc_loop_triangles()
        for tri in mesh.loop_triangles:
            name=mesh.materials[mesh.polygons[tri.polygon_index].material_index].name
            norm=tri.normal;f=.89+.11*abs(norm.dot(light)) if name in ('paper','ivory','teal','paper-edge') else .79+.21*max(0,norm.dot(light))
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
ts="""// Generated by scripts/build-hub-inn-details.py from actual Blender triangles.
// Positions are integer millimetres. Two tiny static porch props, no new passes.
import { Mesh, type Point } from '../mesh';
"""
for group,(verts,triangles) in baked.items():
    ts+=f"const {group}Points: readonly (readonly [number,number,number])[] = [\n"+rows(verts)+"\n];\n"
    ts+=f"const {group}Faces: readonly (readonly [number,number,number,number])[] = [\n"+rows(triangles)+"\n];\n"
ts+="""
export function appendBlenderInnLantern(m:Mesh,x:number,y:number,z:number){
  const p=lanternPoints.map(([a,b,c]):Point=>[x+a/1000,y+b/1000,z+c/1000]);
  for(const [a,b,c,color] of lanternFaces)m.tri(p[a],p[b],p[c],color);
}
export function appendBlenderInnSign(m:Mesh,x:number,y:number,z:number){
  const p=signPoints.map(([a,b,c]):Point=>[x+c/1000,y+b/1000,z+a/1000]);
  for(const [a,b,c,color] of signFaces)m.tri(p[a],p[b],p[c],color);
}
"""
(ROOT/'src/game/models/hubInnDetails.ts').write_text(ts)
metadata={group:{'triangles':len(faces),'vertices':len(verts)} for group,(verts,faces) in baked.items()}
(OUT/'hub-inn-details.json').write_text(json.dumps(metadata,indent=2));print(metadata)
