import {height,windRuin,houses,mills,cottageSize,hubInn,travelHamlet,northArch,northArchPosts} from './island';
import type {Point} from './mesh';

// Camera-only solid bounds. Existing world collision, terrain, tree fades
// and actual geometry remain untouched. Deliberately omit decorative
// foliage, banners, open shelters, floating effects and small pebbles.
type Box={kind:'box';min:Point;max:Point};
type Cylinder={kind:'cylinder';x:number;z:number;r:number;lo:number;hi:number};
export type CameraSolid=Box|Cylinder;
const pad=.22;
const box=(min:Point,max:Point):Box=>({kind:'box',min:[min[0]-pad,min[1]-pad,min[2]-pad],max:[max[0]+pad,max[1]+pad,max[2]+pad]});
const cylinder=(x:number,z:number,r:number,lo:number,hi:number):Cylinder=>({kind:'cylinder',x,z,r:r+pad,lo:lo-pad,hi:hi+pad});
export function authoredCameraSolids():CameraSolid[]{
  const b:CameraSolid[]=[box([windRuin.minX,windRuin.baseY,windRuin.minZ],[windRuin.maxX,windRuin.topY,windRuin.maxZ])];
  // Actual closed cottage/mill bodies and roof rings from buildCottage().
  // The roof is stepped conservatively to its authored radii; no whole
  // building AABB that would falsely block views near rounded corners.
  for(const [x,z,s] of [...mills,...houses.map(([x,z])=>[x,z,0])]){
    const y=height(x,z),{h,w,r,low,roof:rise}=cottageSize(x,z,s),roof=r+.49;
    const raw=(t:number)=>w+(r-w)*Math.max(0,Math.min(1,(t+1.6)/(h+1.6)));
    b.push(cylinder(x,z,w+.06,y+low,y+h*.47),cylinder(x,z,Math.max(raw(h*.47),r+.10),y+h*.47,y+h));
    b.push(cylinder(x,z,roof,y+h,y+h+rise*.29/2.35),cylinder(x,z,roof*.83+.025,y+h+rise*.29/2.35,y+h+rise*1.1/2.35),cylinder(x,z,roof*.43+.035,y+h+rise*1.1/2.35,y+h+rise));
  }
  // The inn's closed room only. Never fill the open tea porch.
  const c=hubInn,W=c.rx,D=c.rz,corners=[[-W,-D],[W,-D],[W,D],[-W,D]],ys=corners.map(([u,v])=>height(c.x+u,c.z+v));
  const top=height(c.x-W,c.z)+.09+3.68;
  b.push(box([c.x-W,Math.min(...ys)-.11,c.z-D],[c.x+W,top,c.z+D]));
  // Shore houses now have full-size walls. Keep camera rays out of
  // their enclosed bodies/foundations, not the open apron or landing.
  for(const p of travelHamlet){
    const W=p.rx,D=p.rz,ys=[-1,1].flatMap(a=>[-1,1].map(b=>height(p.x+a*W,p.z+b*D)));
    b.push(box([p.x-W,Math.min(...ys)-.13,p.z-D],[p.x+W,Math.max(...ys)+.035+p.height,p.z+D]));
  }
  // The north arch's masonry piers and 11 actual arch segments. Preserve
  // the empty passage under the springline instead of blocking the gate's
  // full rectangular envelope. The ring bounds follow the scenery mesh.
  const spring=Math.max(...northArchPosts.map(([x,z])=>height(x,z)))+2.60;
  for(const [x,z] of northArchPosts)b.push(box([x-.52,height(x,z)-.22,z-.52],[x+.52,spring,z+.52]));
  const n=11;
  for(let i=0;i<n;i++){
    const a=i*Math.PI/n,e=(i+1)*Math.PI/n,angles=[a,e,...(a<Math.PI/2&&e>Math.PI/2?[Math.PI/2]:[])];
    const py=angles.flatMap(t=>[spring+1.48*Math.sin(t),spring+2.53*Math.sin(t)]),pz=angles.flatMap(t=>[northArch.z+1.48*Math.cos(t),northArch.z+2.53*Math.cos(t)]);
    b.push(box([northArch.x-.58,Math.min(...py),Math.min(...pz)],[northArch.x+.58,Math.max(...py),Math.max(...pz)]));
  }
  return b;
}
export const cameraSolids=authoredCameraSolids();
const EPS=1e-8;
// Enter the finite segment only. A ray whose aim already overlaps this
// conservative camera margin is left to the existing cutaway (no jump
// across a wall and no camera collapsed into the actor).
export function cameraSolidEntry(s:CameraSolid,a:Point,b:Point):number|null{
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
  let low=0,high=1;
  const slab=(v:number,d:number,min:number,max:number)=>{
    if(Math.abs(d)<EPS)return v>=min&&v<=max;
    const t=(min-v)/d,u=(max-v)/d;
    low=Math.max(low,Math.min(t,u));high=Math.min(high,Math.max(t,u));return low<=high;
  };
  if(s.kind==='box'){
    if(a.every((v,i)=>v>=s.min[i]&&v<=s.max[i]))return null;
    if(!slab(a[0],dx,s.min[0],s.max[0])||!slab(a[1],dy,s.min[1],s.max[1])||!slab(a[2],dz,s.min[2],s.max[2]))return null;
  }else{
    // Reject far bodies before the quadratic. Exact radial intersection
    // means passing beside a round cottage does not hit an invisible box.
    const x=a[0]-s.x,z=a[2]-s.z,r2=s.r*s.r;
    if(x*x+z*z<=r2&&a[1]>=s.lo&&a[1]<=s.hi)return null;
    if(!slab(a[0],dx,s.x-s.r,s.x+s.r)||!slab(a[2],dz,s.z-s.r,s.z+s.r)||!slab(a[1],dy,s.lo,s.hi))return null;
    const A=dx*dx+dz*dz,B=2*(x*dx+z*dz),C=x*x+z*z-r2;
    if(A<EPS){if(C>0)return null;}
    else{
      const disc=B*B-4*A*C;if(disc<0)return null;
      const d=Math.sqrt(disc);low=Math.max(low,(-B-d)/(2*A));high=Math.min(high,(-B+d)/(2*A));if(low>high)return null;
    }
  }
  return low>=0&&low<=1&&high>=low?low:null;
}
// The scalar boom fraction preserves both look target and exact normalized
// camera direction. Contract instantly when blocked; expand smoothly so
// walking out of a doorway cannot spring the camera back in one frame.
export function cameraClearance(a:Point,desired:Point,previous=1,dt=0,solids:readonly CameraSolid[]=cameraSolids){
  const length=Math.hypot(desired[0]-a[0],desired[1]-a[1],desired[2]-a[2]);
  if(!Number.isFinite(length)||length<EPS)return 1;
  let limit=1;
  // No render geometry, extra pass or per-frame mesh allocation. The
  // handful of authored solids share fixed island coordinates.
  const minX=Math.min(a[0],desired[0]),maxX=Math.max(a[0],desired[0]),minY=Math.min(a[1],desired[1]),maxY=Math.max(a[1],desired[1]),minZ=Math.min(a[2],desired[2]),maxZ=Math.max(a[2],desired[2]);
  for(const solid of solids){
    // Cheap interval reject for distant fixtures; allocate no test object.
    if(solid.kind==='box'){
      if(maxX<solid.min[0]||minX>solid.max[0]||maxY<solid.min[1]||minY>solid.max[1]||maxZ<solid.min[2]||minZ>solid.max[2])continue;
    }else if(maxX<solid.x-solid.r||minX>solid.x+solid.r||maxY<solid.lo||minY>solid.hi||maxZ<solid.z-solid.r||minZ>solid.z+solid.r)continue;
    const t=cameraSolidEntry(solid,a,desired);if(t!==null)limit=Math.min(limit,Math.max(t*.5,t-.075/length));
  }
  if(dt<=0||!Number.isFinite(dt)||!Number.isFinite(previous))return limit;
  const next=previous+(1-previous)*(1-Math.exp(-dt*7));
  const result=Math.min(limit,next);
  return limit===1&&result>.9998?1:Math.max(0,result);
}
export function cameraBoomEye(aim:Point,desired:Point,fraction:number):Point{
  return fraction===1?desired:[aim[0]+(desired[0]-aim[0])*fraction,aim[1]+(desired[1]-aim[1])*fraction,aim[2]+(desired[2]-aim[2])*fraction];
}
