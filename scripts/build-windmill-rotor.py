"""Reproduce the stylized windmill rotor in Blender 4.3+.
Run: blender -b --factory-startup --python scripts/build-windmill-rotor.py
Art master + GLB are exported to model-artifacts, and a compact baked
triangle-list TS module is generated for the game's existing Mesh renderer.
No Blender, glTF decoder, or textures are needed at runtime.
"""
from pathlib import Path
import math
import json
import bpy
import bmesh
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'model-artifacts'
OUT.mkdir(exist_ok=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
for block in bpy.data.materials:
    bpy.data.materials.remove(block)

PALETTE = {
    'Dark oak': (111, 63, 42),
    'Honey oak': (170, 105, 60),
    'Cream linen': (247, 221, 163),
    'Sunlit linen': (255, 239, 191),
    'Linen stitching': (201, 155, 98),
    'Weathered turquoise': (64, 130, 130),
    'Brass': (225, 160, 67),
    'Oxidized brass': (151, 92, 48),
    'Pale inlay': (248, 214, 126),
}
def srgb_linear(c):
    c = c/255
    return c/12.92 if c <= .04045 else ((c+.055)/1.055)**2.4
MATS = {}
for name, color in PALETTE.items():
    ma = bpy.data.materials.new(name)
    ma.diffuse_color = (*map(srgb_linear,color), 1)
    ma.use_nodes = True
    node=ma.node_tree.nodes.get('Principled BSDF')
    node.inputs['Base Color'].default_value=ma.diffuse_color
    node.inputs['Roughness'].default_value=.84 if 'linen' in name else .72
    MATS[name]=ma

# Design in game rotor-local XYZ, converted to Blender's upright
# X, -Y, Z coordinate system. Positive game Z faces the village.
def convert(p):
    return (p[0], -p[2], p[1])
def rotate(p, a):
    c,s=math.cos(a),math.sin(a)
    x,y,z=p
    return(x*c-y*s,x*s+y*c,z)

class Builder:
    def __init__(self):self.verts=[];self.faces=[];self.materials=[]
    def add(self, vs, faces, ma):
        start=len(self.verts);self.verts.extend(vs)
        self.faces.extend(tuple(start+i for i in f) for f in faces)
        self.materials.extend([ma]*len(faces))
    def beam(self, a, b, wa, wb, depth, ma):
        # Tapered rectangular timber, square bevel-like end plane.
        dx,dy=b[0]-a[0],b[1]-a[1];l=math.hypot(dx,dy)
        vx,vy=-dy/l,dx/l
        corners=[]
        for pos,w in ((a,wa),(b,wb)):
            for u,z in ((-1,-1),(1,-1),(1,1),(-1,1)):
                corners.append((pos[0]+u*vx*w/2,pos[1]+u*vy*w/2,pos[2]+z*depth/2))
        self.add(corners,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],ma)
    def ring(self,zs,radii,n,ma):
        vs=[]
        for z,r in zip(zs,radii):
            for i in range(n):
                a=(i+.5)*math.tau/n;vs.append((r*math.cos(a),r*math.sin(a),z))
        faces=[]
        for j in range(len(radii)-1):
            for i in range(n):
                k=(i+1)%n;faces.append((j*n+i,j*n+k,(j+1)*n+k,(j+1)*n+i))
        faces += [tuple(reversed(range(n))),tuple((len(radii)-1)*n+i for i in range(n))]
        self.add(vs,faces,ma)
    def create(self,name,a=0):
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata([convert(rotate(v,a)) for v in self.verts],[],self.faces);mesh.update()
        for mat in MATS.values():mesh.materials.append(mat)
        for f,ma in zip(mesh.polygons,self.materials):f.material_index=list(MATS).index(ma)
        mesh.validate(verbose=True)
        bm=bmesh.new();bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        bm.to_mesh(mesh);bm.free();mesh.update()
        obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj)
        return obj

for i in range(4):
    b=Builder()
    # Long tapering spar: extends no further than the previous 4.5-unit blade.
    b.beam((.18,-.045,.0),(4.46,-.045,.0),.24,.105,.17,'Dark oak')
    b.beam((.63,-.045,.092),(4.42,-.045,.092),.14,.074,.036,'Honey oak')
    # Slightly bowed canvas. Three panels and one seam across the width
    # produce a dimensional surface rather than a perfectly flat quad.
    sections=[(.92,.44,.060),(2.03,.61,.112),(3.25,.78,.100),(4.30,1.00,.035)]
    vv=[]
    for u,w,billow in sections:
        vv.extend([(u,.065,.022),(u,.065+w*.46,.046+billow),(u,.065+w,.022)])
    for k in range(3):
        for j in range(2):
            a=k*3+j
            b.add([vv[a],vv[a+3],vv[a+4],vv[a+1]],[(0,1,2,3)],'Cream linen' if j==0 else 'Sunlit linen')
    # Far edge and crossbars gently follow the bowed cloth, in natural
    # honey timber with a turquoise outer binding.
    for k in range(3):
        a=vv[k*3+2];c=vv[(k+1)*3+2]
        b.beam(a,c,.068,.068,.065,'Weathered turquoise')
    for k in [0,3]:
        a=vv[k*3];c=vv[k*3+2]
        # At mid-span the fabric bows above the frame, leaving a soft
        # rib silhouette from rear and a narrow visible seam from front.
        b.beam((a[0],a[1],.005),(c[0],c[1],.005),.060,.064,.070,'Honey oak')
    # Two woven seams follow the actual billow, with tiny raised strips
    # rather than hidden backing bars (visible even on the phone).
    for k in (1,2):
        for j in (0,1):
            a,c=vv[k*3+j],vv[k*3+j+1]
            b.add([(a[0]-.028,a[1],a[2]+.012),(a[0]+.028,a[1],a[2]+.012),
                   (c[0]+.028,c[1],c[2]+.012),(c[0]-.028,c[1],c[2]+.012)],
                  [(0,1,2,3)],'Linen stitching')
    # Distinct brass tip cap and collar at the hub.
    b.beam((4.30,-.045,.0),(4.49,-.045,.0),.128,.104,.18,'Brass')
    b.beam((.38,-.045,.0),(.62,-.045,.0),.274,.235,.20,'Weathered turquoise')
    b.create(f'Sail {i+1}',i*math.tau/4)

hub=Builder()
hub.ring([-.39,-.27,.20,.30],[.24,.39,.39,.30],10,'Oxidized brass')
hub.ring([.26,.34,.43],[.37,.37,.27],10,'Brass')
hub.ring([.44,.50],[.18,.13],8,'Weathered turquoise')
hub.ring([.50,.54],[.085,.045],8,'Pale inlay')
hub.create('Carved brass-teal hub')

# Keep the GLB and editable scene clean. Apply no heavy modifier at runtime.
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'windmill-rotor.blend'))
bpy.ops.export_scene.gltf(filepath=str(OUT/'windmill-rotor.glb'), export_format='GLB', export_yup=True)

# Bake the ACTUAL Blender triangulated meshes, not a second hand-coded model.
# Local positions rounded to millimetres; indexed point table + packed RGB
# per triangle. The game renderer already expands its Mesh once at init.
verts=[];lookup={};triangles=[]
light=Vector((-.38,-.8,.46)).normalized()
dep=bpy.context.evaluated_depsgraph_get()
for obj in bpy.context.scene.objects:
    if obj.type!='MESH':continue
    ev=obj.evaluated_get(dep);mesh=ev.to_mesh();mesh.calc_loop_triangles()
    for tri in mesh.loop_triangles:
        poly=mesh.polygons[tri.polygon_index]
        name=mesh.materials[poly.material_index].name
        rgb=PALETTE[name]
        # Keep canvas luminance stable from both sides; frame receives
        # restrained directional shading in the existing stylized world.
        norm=tri.normal
        lambert=max(0.0,norm.dot(light))
        if 'linen' in name.lower(): 
            # Two-sided canvas gathers soft light across its bend.
            factor=.87+.13*abs(norm.dot(light))
        else:
            factor=.73+.27*lambert
        rgb=[round(max(0,min(255,c*factor))) for c in rgb]
        color=(rgb[0]<<16)|(rgb[1]<<8)|rgb[2]
        inds=[]
        for i in tri.vertices:
            p=obj.matrix_world@mesh.vertices[i].co
            q=(round(p.x*1000),round(p.z*1000),round(-p.y*1000))
            if q not in lookup:lookup[q]=len(verts);verts.append(q)
            inds.append(lookup[q])
        if len(set(inds))==3:triangles.append((*inds,color))
    ev.to_mesh_clear()
rows=lambda data: '\n'.join('  '+','.join('['+','.join(map(str,row))+']' for row in data[i:i+7])+',' for i in range(0,len(data),7))
ts='''// Generated by scripts/build-windmill-rotor.py using Blender.
// Do not edit by hand; metres encoded as integer millimetres.
import { Mesh, Point } from '../mesh';
const points: readonly (readonly [number,number,number])[] = [
'''+rows(verts)+'''
];
const triangles: readonly (readonly [number,number,number,number])[] = [
'''+rows(triangles)+'''
];
export function windmillRotor(): Mesh {
  const mesh = new Mesh();
  const positions: Point[] = points.map(([x,y,z])=>[x*.001,y*.001,z*.001]);
  for(const [a,b,c,color] of triangles) mesh.tri(positions[a],positions[b],positions[c],color);
  return mesh;
}
'''
(ROOT/'src/game/models/windmillRotor.ts').write_text(ts)
metadata={'objects':sum(x.type=='MESH' for x in bpy.context.scene.objects),'uniquePoints':len(verts),'triangles':len(triangles),'typescriptBytes':len(ts.encode()),'blendBytes':(OUT/'windmill-rotor.blend').stat().st_size,'glbBytes':(OUT/'windmill-rotor.glb').stat().st_size}
(OUT/'metadata.json').write_text(json.dumps(metadata,indent=2))
print('ROTOR_BAKED',metadata)
