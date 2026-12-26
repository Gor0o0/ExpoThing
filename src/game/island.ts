import { clamp } from './mesh';
// A broad, wind-combed silvergrass meadow occupies the previously empty
// inland shoulder east of the highland saddle. The soil and vegetation
// follow ordinary terrain; no new platform, slope, obstacle or trigger.
export const silvergrassMeadow={x:-14.0,z:-14.8,rx:6.25,rz:5.25};
export const silvergrassWalk=[[-13.0,-8.8],[-14.5,-10.65],[-16.15,-12.5],[-16.7,-14.5],[-15.7,-16.6],[-13.6,-17.35],[-11.75,-15.0],[-12.6,-12.4],[-14.5,-10.65]];
export function silvergrassWeight(x:number,z:number){
  if(x<=-20.5||x>=-7.5||z<=-20.25||z>=-9.25)return 0;
  const c=silvergrassMeadow,smooth=(n:number)=>{const a=clamp(n);return a*a*(3-2*a);};
  const q=Math.hypot((x-c.x+.17*(z-c.z))/c.rx,(z-c.z)/c.rz);
  const scallop=.06*Math.sin((x-c.x)*1.5+(z-c.z)*.55);
  // Leave the authored crystal trail, nearby coin and old sign/tree clear.
  const coin=smooth((Math.hypot(x+13,z+11)-.85)/1.20);
  const tree=smooth((Math.hypot(x+9,z+17)-.9)/1.10);
  const sign=smooth((Math.hypot(x+11.35,z+9.6)-.9)/1.0);
  return smooth((1-q+scallop)/.38)*coin*tree*sign;
}
export const startZ = 20;
export const pathX = (z: number) => 4 * Math.sin((20 - z) * 0.16) + 1.8 * Math.sin((20 - z) * 0.3);
export const radius = (x: number, z: number) =>
  Math.hypot(x, z) + 2 * Math.sin(x * 0.31) * Math.sin(z * 0.27);
// Actual eastern cottage ridge: a compact asymmetrical grassy hill with
// a more open southern shoulder toward the existing settlement.
export const cottageRidge={x:32,z:-25.5,rx:6.5,rz:6.8,rise:3.75};
export function cottageRidgeLift(x:number,z:number){
  const c=cottageRidge,localX=x-c.x,localZ=z-c.z;
  const u=(localX+.16*localZ)/c.rx,v=localZ/c.rz,q=u*u+v*v;
  return q<1?c.rise*(1-q)**2:0;
}
// West coast meadow opens into a broad raised shoulder with two
// gently rounded grassy levels. Unlike a distant backdrop this is
// actual ordinary ground, accessible from the observation trail.
export const coastTerrace={x:-35.8,z:25.0,rx:9.2,westRx:5.6,rz:6.7,rise:4.15};
export const coastTerraceTrail=[[-26.65,29.3],[-28.8,29.0],[-30.2,28.0],[-31.6,26.9],[-33.10,25.9],[-34.85,25.35],[-36.5,25.1]];
export const coastTerraceLookout={x:-36.5,z:25.1};
export function coastTerraceLift(x:number,z:number){
  const c=coastTerrace,dx=x-c.x-.14*(z-c.z),u=dx/(dx>0?c.rx:c.westRx),v=(z-c.z)/c.rz,q=Math.hypot(u,v);
  // Preserve the neighboring existing ravine exactly, including its
  // raised rear ridge. The longer eastern apron is the gentler walk-in.
  if(q>=1||z<=21.5)return 0;
  const ease=(v:number)=>{const a=clamp(v);return a*a*(3-2*a);};
  return c.rise*(.42*(1-ease((q-.02)/.98))+.58*(1-ease((q-.14)/.78)))*ease((z-21.5)/1.45);
}
// A real east coast inlet cut into the existing shore. The ordinary
// ocean plane fills its connected notch; the dry inland apron and all
// old exploration routes retain their original world coordinates.
export const eastCove={x:44.6,z:-12.0,rx:6.4,rz:4.6,depth:3.7};
export const eastCoveNorthTrail=[[32,-8.0],[35.8,-8.35],[38.5,-7.60],[40.6,-6.95],[42.8,-7.0]];
export const eastCoveSouthTrail=[[38.5,-7.60],[37.8,-10.9],[37.8,-13.6],[38.5,-15.5],[40.1,-16.55],[41,-17.3]];
export const eastCoveNorthView={x:42.8,z:-7.0};
export const eastCoveSouthView={x:41,z:-17.3};
export function eastCoveCut(x:number,z:number){
  if(x<38||x>51.8||z<-17||z>-7)return 0;
  const c=eastCove,u=(x-c.x+.09*(z-c.z))/c.rx,v=(z-c.z)/c.rz,q=u*u+v*v;
  const ease=(v:number)=>{const a=clamp(v);return a*a*(3-2*a);};
  const basin=q<1?c.depth*(1-q)**2:0;
  // A low tapered outlet joins the real open sea. There is no separate
  // visual-only lake or collider, and no new traversable water.
  const channel=2.3*ease((x-43.7)/2.1)*ease((51.8-x)/2.0)*(1-ease((Math.abs(z-c.z)-.76)/3.2));
  return Math.max(basin,channel);
}
function eastCoveErode(x:number,z:number,ground:number){
  const cut=eastCoveCut(x,z);if(cut<=0)return ground;
  // Existing safety logic recovers from sea contact beyond radius 46.
  // Never create a submerged interior floor just inside that radius:
  // feather the lowered shelf into actual deep water beyond it.
  const radiusWeight=clamp((radius(x,z)-46.12)/.96);
  const t=radiusWeight*radiusWeight*(3-2*radiusWeight);
  const safe=Math.min(cut,Math.max(0,ground-.72));
  return ground-(safe+(cut-safe)*t);
}
// A sheltered southern wildflower hollow: a natural bowl carved into the
// high meadow, with dry, softly descending paths from both sides.
export const flowerHollow={x:-15.7,z:38.65,rx:5.7,rz:4.15,depth:1.55};
export const flowerHollowTrail=[[-11.8,34.2],[-12.6,35.9],[-13.8,37.3],[-15.6,38.5],[-17.1,38.6],[-18.35,37.5],[-19.8,35.8],[-20,32.4]];
export const flowerHollowCenter={x:-15.6,z:38.5};
export function flowerHollowWeight(x:number,z:number){
  const c=flowerHollow,u=(x-c.x-.16*(z-c.z))/c.rx,v=(z-c.z)/c.rz,q=u*u+v*v;
  return q<1?(1-q)**2:0;
}
// A southeast sandstone spur with geological shelves. Its broad inland
// shoulder rises gradually to a narrow summit; the seaward face is steep.
// This is ordinary shared terrain, not a platform or decorative rock body.
export const sandstoneSpur={x:29.15,z:34.1,west:4.2,east:2.65,north:3.85,south:2.8,rise:4.65};
export const sandstoneSpurTrail=[[25.1,31.6],[26.5,31.9],[27.5,32.2],[28.3,33.0],[29.15,34.1]];
export const sandstoneSpurSummit={x:29.15,z:34.1};
export function sandstoneSpurLift(x:number,z:number){
  if(x<=25||x>=32.7||z<=30.3||z>=37.5)return 0;
  const c=sandstoneSpur,dx=x-c.x-.13*(z-c.z),dz=z-c.z;
  const q=Math.hypot(dx/(dx<0?c.west:c.east),dz/(dz<0?c.north:c.south));
  const smooth=(n:number)=>{const a=clamp(n);return a*a*(3-2*a);};
  if(q>=1)return 0;
  // Two wave-rounded stone ledges, tapering to zero on all footprint
  // edges. Keep the old trial post and start of the coastal route exact.
  const taper=smooth((x-25)/.8)*smooth((z-30.3)/.8)*smooth((32.7-x)/.7)*smooth((37.5-z)/.9);
  const apron=.24*smooth((1-q)/.38)+.76*smooth((.83-q)/.45);
  const shelves=.22*smooth((1-q)/.21)+.78*smooth((.74-q)/.26);
  // The northwest-facing walking shoulder is softer than the outer
  // exposed rock face, where the weathered ledges are distinct.
  const gentle=smooth((-dx/4.2-dz/3.85)/.72);
  const primary=c.rise*(shelves+(apron-shelves)*gentle);
  const benchQ=Math.hypot((x-27.55)/2.45,(z-35.05)/1.95);
  const bench=2.25*smooth((1-benchQ)/.52);
  return Math.max(primary,bench)*taper*clamp((50-radius(x,z))/3.0);
}
// A narrow seasonal dry streambed cut into the east interior. Unlike
// the coastal inlet, this is a completely dry winding channel with two
// gently sloping mouths and a walkable crossing of the banks.
export const dryCreekTrail=[[25.35,-.65],[27.1,.70],[28.9,1.24],[30.65,.70],[32.15,.47],[33.9,-.10],[35.0,-.76]];
export const dryCreekCrossing=[[30.65,-1.7],[30.65,.70],[30.65,4.35]];
export function dryCreekProfile(x:number,z:number){
  if(x<=24.9||x>=35.25||z<=-2.8||z>=4.8)return {bed:0,bank:0};
  const smooth=(n:number)=>{const a=clamp(n);return a*a*(3-2*a);};
  const center=.18+.98*Math.sin((x-26.5)*.51)+.33*Math.sin((x-26.5)*1.13);
  const d=Math.abs(z-center),width=1.48+.18*Math.sin(x*.91);
  const end=smooth((x-24.9)/2.0)*smooth((35.25-x)/1.8);
  const lateral=smooth((z+2.8)/.45)*smooth((4.8-z)/.50);
  // Broad low gravel base; soft but exposed rounded shoulders on both
  // sides. Axis wiggles naturally instead of being a geometric trench.
  return {bed:end*lateral*(1-smooth((d-.48)/width)),bank:end*lateral*smooth((d-.95)/.83)*(1-smooth((d-1.88)/.85))};
}
// The west highland saddle connects three previously open approaches:
// village from the south, mill road from the north and the inland
// windwheel path from the east. Two rounded shoulders surround a broad
// ordinary walking meadow; the summit is not an isolated lookout.
export const highlandSaddle={x:-22.8,z:-12.85,rx:6.25,rz:5.25};
export const saddleSouthRoad=[[-24.8,-6.10],[-23.2,-6.8],[-22.85,-8.45],[-22.3,-10.35],[-22.45,-12.6]];
export const saddleNorthRoad=[[-22.45,-12.6],[-22.85,-14.35],[-23.7,-16.1],[-24,-17.8]];
export const saddleEastRoad=[[-22.45,-12.6],[-20.65,-12.0],[-18.6,-11.55],[-16.4,-10.6],[-14.3,-9.6],[-13,-8.8]];
export function highlandSaddleLift(x:number,z:number){
  if(x<=-28.8||x>=-16.5||z<=-17.65||z>=-7.35)return 0;
  const c=highlandSaddle;
  const smooth=(n:number)=>{const a=clamp(n);return a*a*(3-2*a);};
  const u=(x-c.x+.09*(z-c.z))/c.rx,v=(z-c.z)/c.rz,q=Math.hypot(u,v);
  const end=smooth((x+28.8)/1.15)*smooth((-16.5-x)/1.15)*smooth((z+17.65)/1.1)*smooth((-7.35-z)/1.1);
  // A wide, easy-to-cross mesa-like grassy shoulder, not a series
  // of steep platforms. The west and east ridges are offset in Z.
  const floor=1.74*smooth((1-q)/.62);
  const west=.94*smooth((1-Math.hypot((x+25.10)/3.18,(z+13.8)/3.42))/.65);
  const east=.57*smooth((1-Math.hypot((x+20.10)/2.95,(z+11.85)/3.45))/.63);
  return (floor+west+east)*end;
}
// A real descending contour path from the east hill cottage to the
// existing south rim of the cove. The route follows the land, with two
// broad bends and a softly graded shoulder, rather than a new platform.
// Ground outside this compact corridor (including both old endpoints,
// the cottage doorstep and the cove rims) stays exactly unchanged.
export function coveLinkCenter(x:number){
  const t=clamp((x-33)/7.5);
  return -22.55+4.60*t*t*(3-2*t)-.45*Math.sin(Math.PI*2*t);
}
export const coveLinkTrail=[[32.6,-22.6],...Array.from({length:11},(_,i)=>{
  const x=33+i*.75;
  return [x,coveLinkCenter(x)];
}),[41,-17.3]];
export function coveLinkProfile(x:number,z:number){
  if(x<=33.1||x>=40.5||z<=-24.8||z>=-17.4)return {weight:0,grade:0,side:0};
  const smooth=(n:number)=>{const a=clamp(n);return a*a*(3-2*a);};
  const t=clamp((x-33)/7.5),side=z-coveLinkCenter(x);
  const end=smooth((x-33.1)/.8)*smooth((40.5-x)/1.2)*smooth((-17.4-z)/.65)*smooth((z+24.8)/.75);
  const weight=end*(1-smooth((Math.abs(side)-.66)/1.75));
  // Shallow crossfall, slow continuous descent; the soft tread melts
  // into both uphill and seaward sides. Raise no sea or outer boundary.
  return {weight,grade:5.88-4.53*t-.25*smooth((t-.58)/.28)+.085*side,side};
}
function coveLinkGrade(x:number,z:number,ground:number){
  if(x<=33.1||x>=40.5||z<=-24.8||z>=-17.4)return ground;
  const p=coveLinkProfile(x,z);
  return ground+clamp(p.grade-ground,-1.0,1.58)*p.weight;
}
// A small sheltered south-shore hollow. Two gently rounded stone
// shoulders frame an ordinary grass floor and open sea-facing mouth.
// No new water, ledge platform or hidden drop; the coast limit stays
// unchanged and both the northern entry and western shoulder are open.
export const southHollow={x:8.45,z:41.65,rx:3.85,rz:3.0};
export const southHollowTrail=[[7.35,37.4],[7.9,39.0],[8.2,40.5],[8.45,41.65],[8.7,42.85],[8.65,43.85]];
export const southHollowWestTrail=[[8.45,41.65],[7.4,42.5],[7.15,43.65],[6.3,44.05],[5.3,43.65],[4.3,42.3],[4.05,40.45],[5.25,38.85],[7.35,37.4]];
export function southHollowProfile(x:number,z:number){
  if(x<=3.1||x>=15||z<=38.15||z>=45.3)return {floor:0,west:0,east:0};
  const smooth=(n:number)=>{const a=clamp(n);return a*a*(3-2*a);};
  const lobe=(cx:number,cz:number,rx:number,rz:number)=>smooth(1-Math.hypot((x-cx)/rx,(z-cz)/rz));
  const edge=smooth((46.05-radius(x,z))/3.25);
  const c=southHollow;
  return {floor:.46*lobe(c.x,c.z,c.rx,c.rz)*edge,
    west:1.48*lobe(5.90,41.5,2.70,3.15)*edge,
    east:1.46*lobe(11.65,40.95,3.0,2.78)*edge};
}
export function southHollowLift(x:number,z:number){
  if(x<=3.1||x>=15||z<=38.15||z>=45.3)return 0;
  const p=southHollowProfile(x,z);
  return p.floor+p.west+p.east;
}
// East inland meadow: two broad overlapping grassy terraces follow
// the slope between the old tree and the headland. Both contours can
// be walked across directly or around via the gentle curved footpath.
export const eastMeadow={x:30.6,z:11.9,rx:4.7,rz:4.8};
export const eastMeadowTrail=[[27.9,11.9],[28.15,10.15],[29.2,9.55],[31.15,10.0],[32.6,11.6],[32.2,13.2],[30.4,14.6],[28.5,15.2],[28.2,13.65],[27.9,11.9]];
export const eastMeadowCrossing=[[28.15,10.15],[29.0,11.45],[30.6,11.9],[31.6,13.7],[30.4,14.6]];
export function eastMeadowProfile(x:number,z:number){
  const c=eastMeadow;
  if(x<=25||x>=35.8||z<=6.5||z>=17.1)return {base:0,upper:0};
  const smooth=(n:number)=>{const a=clamp(n);return a*a*(3-2*a);};
  const q=Math.hypot((x-c.x+.08*(z-c.z))/c.rx,(z-c.z)/c.rz);
  // Preserve the old tree's roots and hill road approach. The two
  // continuous shelves have smoothly feathered aprons, not steps.
  const ends=smooth((Math.hypot(x-27,z-14)-1.0)/1.25)*smooth((Math.hypot(x-34.5,z-10.2)-1.05)/1.20);
  const a=.73*smooth((1-q)/.75);
  const b=.95*smooth((1-Math.hypot((x-31.15+.17*(z-12.6))/3.35,(z-12.6)/3.2))/.76);
  return {base:a*ends,upper:b*ends};
}
export function eastMeadowLift(x:number,z:number){
  if(x<=25||x>=35.8||z<=6.5||z>=17.1)return 0;
  const p=eastMeadowProfile(x,z);
  return p.base+p.upper;
}
// A shallow freshwater spring at the foot of the west ridge. Its
// water surface and real wading bed share a continuous section curve.
// The ordinary ocean boundary, all existing marks and the coastal
// ravine's already-authored approach remain unchanged.
export const springPool={x:-29.65,z:12.40,rx:2.60,rz:2.35,level:3.37};
export const springBankTrail=[[-25.8,14.4],[-27.5,15.2],[-29.2,15.15],[-31.15,14.65],[-32.25,13.55],[-33,12.6],[-33.35,10.4]];
export const springCrossing=[[-29.2,15.15],[-29.2,13.95],[-29.2,12.45],[-29.2,10.8],[-29.2,9.7]];
export function springSection(x:number){
  const c=springPool;
  const smooth=(n:number)=>{const a=clamp(n);return a*a*(3-2*a);};
  const t=clamp((x+33.2)/2.8);
  const center=11.15+1.25*smooth(t);
  const channel=.46*smooth((x+33.5)/.85)*(1-smooth((x+30.1)/1.4));
  const q=(x-c.x)/c.rx;
  const basin=Math.abs(q)<1?c.rz*.62*Math.sqrt(1-q*q):0;
  // A slow broad stream with a small gentle cascade. The bed profile
  // has its own continuously blended shoulders, independent of this
  // visible surface width, to avoid sharp changes in terrain curvature.
  const level=3.82-.103*(x+33.5)-.035*smooth(t);
  return {center,level,width:Math.hypot(channel,basin)};
}
export function springProfile(x:number,z:number){
  if(x<=-33.5||x>=-26.85||z<=9.4||z>=15.45)return {weight:0,depth:0,level:0};
  const section=springSection(x),c=springPool;
  const smooth=(n:number)=>{const a=clamp(n);return a*a*(3-2*a);};
  const q=Math.hypot((x-c.x)/c.rx,(z-c.z)/c.rz);
  const basin=smooth((1-q)/.68);
  const d=Math.abs(z-section.center);
  const channel=smooth((x+33.5)/1.2)*(1-smooth((x+30.8)/1.70))*(1-smooth((d-.20)/1.52));
  const weight=1-(1-basin)*(1-channel);
  // Very shallow, entirely walkable water. Blend upward into the
  // natural stream banks; no submerged void or false platform.
  const depth=.215-.05*smooth(d/1.35);
  return {weight,depth,level:section.level};
}
function springBed(x:number,z:number,ground:number){
  if(x<=-33.5||x>=-26.85||z<=9.4||z>=15.45)return ground;
  const p=springProfile(x,z);
  if(p.weight<=0)return ground;
  return ground+(p.level-p.depth-ground)*p.weight;
}
// Coastal headland cascade: a slim stream follows the actual steep
// seaward shoulder into the existing ocean rather than a floating
// water decoration. The safe dry approach remains inland.
export const cascadeViewTrail=[[39.1,8.4],[39.9,10.05],[40.6,11.0],[42.0,11.6],[43.0,11.4],[44.2,11.0]];
export const cascadeView={x:44.2,z:11.0};
export function cascadeSection(x:number){
  const center=8.60+.50*Math.sin((x-43)*.45);
  const smooth=(n:number)=>{const a=clamp(n);return a*a*(3-2*a);};
  const end=smooth((x-42.0)/.85)*smooth((49.65-x)/.68);
  return {center,width:(.44+.15*Math.sin((x-42)*.63)**2)*end,end};
}
export function cascadeProfile(x:number,z:number){
  if(x<=42||x>=49.65||z<=6.5||z>=11.2)return {wet:0,bank:0};
  const p=cascadeSection(x),d=Math.abs(z-p.center);
  const smooth=(n:number)=>{const a=clamp(n);return a*a*(3-2*a);};
  const wet=p.end*(1-smooth((d-p.width*.50)/.65));
  const bank=p.end*(1-smooth((d-p.width*.76)/1.53));
  return {wet,bank};
}
export function cascadeCut(x:number,z:number){
  if(x<=42||x>=49.65||z<=7.25||z>=10.3)return 0;
  return .16*cascadeProfile(x,z).wet;
}
// A continuous coast walk links the existing meadow, cascade overlook
// and tidal cove. All three are ordinary dry ground, with no artificial
// platform, changed physics or compulsory objective.
export const eastCoastMeadowLink=[[32.6,11.6],[34.15,12.5],[35.65,13.3],[37.4,13.2],[38.9,12.25],[40.6,11]];
export const eastCoastCascadeLink=[[44.2,11],[43.7,12.9],[43.5,15.2],[43.5,17.8]];
export const eastCoastTideLink=[[35.1,18.3],[33.95,17.2],[32.4,16],[30.4,14.6]];
export const eastCoastLinks=[eastCoastMeadowLink,eastCoastCascadeLink,eastCoastTideLink];
const eastCoastSegments=eastCoastLinks.flatMap(p=>p.slice(1).map((b,i)=>{const a=p[i],dx=b[0]-a[0],dz=b[1]-a[1];return {x:a[0],z:a[1],dx,dz,inv:1/(dx*dx+dz*dz)};}));
export function eastCoastLinkDistance(x:number,z:number){
 if(x<28.9||x>45.7||z<9.5||z>19.8)return Infinity;
 let best=Infinity;
 for(const a of eastCoastSegments){const dx=x-a.x,dz=z-a.z,t=clamp((dx*a.dx+dz*a.dz)*a.inv),X=dx-t*a.dx,Z=dz-t*a.dz;best=Math.min(best,X*X+Z*Z);}
 return Math.sqrt(best);
}
// A broad, ocean-connected crescent tidal cove lies between the
// existing east meadow and southeast lookout. Two rounded dunes
// cradle the sheltered shallows while a narrow mouth reaches open sea.
// All shape changes use ordinary terrain and the existing sea plane.
export const tidalCove={x:44.20,z:21.10,rx:4.65,rz:2.50,depth:3.9};
export const tidalNorthTrail=[[35.1,18.3],[37.4,18.9],[39.5,18.6],[41.45,17.9],[43.5,17.8],[45.45,17.5]];
export const tidalSouthTrail=[[37.4,18.9],[38.7,20.2],[39.1,21.8],[40.2,23.2],[42.05,23.65]];
export const tidalNorthVista={x:45.45,z:17.5},tidalSouthVista={x:42.05,z:23.65};
export function tidalCoveProfile(x:number,z:number){
  if(x<=36.2||x>=49.65||z<=15.6||z>=25.4)return {cut:0,dune:0};
  const smooth=(n:number)=>{const a=clamp(n);return a*a*(3-2*a);};
  const c=tidalCove,center=c.z-.26*Math.sin((x-c.x)*.69);
  const q=Math.hypot((x-c.x)/c.rx,(z-center)/c.rz);
  // A rounded pocket opens through a lower, narrower tidal throat.
  const bowl=c.depth*smooth(1-q);
  const mouth=3.0*smooth((x-42.6)/2.4)*smooth((49.65-x)/.9)*(1-smooth((Math.abs(z-center)-.54)/1.50));
  const lobe=(cx:number,cz:number,rx:number,rz:number)=>smooth(1-Math.hypot((x-cx)/rx,(z-cz)/rz));
  const north=.88*lobe(44.65,17.8,4.55,1.9),south=1.36*lobe(41.55,23.65,4.8,1.65);
  return {cut:Math.max(bowl,mouth),dune:(north+south)*smooth((50.1-radius(x,z))/1.6)};
}
function tidalCoveGrade(x:number,z:number,ground:number){
  const p=tidalCoveProfile(x,z);
  if(p.cut<=0&&p.dune<=0)return ground;
  // Preserve a walkable dry shelf inside the existing shore-recovery
  // radius. Only the genuine ocean-connected outer pocket can flood.
  const q=clamp((radius(x,z)-46.12)/.96),blend=q*q*(3-2*q);
  const safe=Math.min(p.cut,Math.max(0,ground-.66));
  const shaped=ground+p.dune-safe-(p.cut-safe)*blend;
  // A protected, shallow sandy bed in the interior, deepening toward
  // the open sea. Never raise an already deeper existing ocean floor.
  const ocean=clamp((radius(x,z)-48.8)/1.8),depthCap=-.48-1.4*ocean*ocean*(3-2*ocean);
  return Math.max(shaped,Math.min(ground,depthCap));
}
// East Range: the first continuously connected neighbouring region.
// A real geological neck crosses the former coastal boundary and opens
// onto an inland grassy plateau. It is not a portal, floating platform,
// or a new saved zone. The old island and all named sites remain exact.
export const eastRange={x:59.4,z:-25.1,rx:9.55,rz:10.65};
export const eastRangeEntrance={x:41.35,z:-23.5};
export const eastRangeTrail=[[39.1,-21.0],[40.6,-22.3],[41.35,-23.5],[43.0,-23.45],[45.5,-23.1],[48.0,-22.75],[51.0,-22.4],[54.0,-22.45],[57.5,-23.1],[60.25,-24.25],[63.2,-26.5],[64.4,-29.3]];
export const eastRangeLoop=[[60.25,-24.25],[63.2,-26.5],[64.4,-29.3],[62.5,-30.9],[59.6,-30.25],[56.9,-28.4],[56.1,-25.5],[57.5,-23.1]];
export function eastRangeSection(x:number){
  const t=clamp((x-41.35)/15),s=(n:number)=>{const a=clamp(n);return a*a*(3-2*a);};
  return {center:-23.5+1.25*Math.sin(t*Math.PI*.72),width:2.35+2.65*s((x-49.4)/6.6),level:1.04+2.08*s((x-42.1)/12.6)};
}
function eastRangeQ(x:number,z:number){const c=eastRange;return Math.hypot((x-c.x+.09*(z-c.z))/c.rx,(z-c.z)/c.rz);}
export function eastRangeBounds(x:number,z:number){
  const p=eastRangeSection(x);
  return x>41.35&&x<57&&Math.abs(z-p.center)<p.width || eastRangeQ(x,z)<1.12;
}
export function eastRangeHeight(x:number,z:number,old:number){
  if(x<=41.35||x>=70.75||z<=-37.15||z>=-12.65)return old;
  const smooth=(n:number)=>{const a=clamp(n);return a*a*(3-2*a);};
  const p=eastRangeSection(x),d=Math.abs(z-p.center)/p.width;
  const start=smooth((x-41.35)/2.75),end=smooth((57-x)/2.4);
  const neck=d<1?-.61+(p.level+.61)*smooth((1-d)/.45):-.61;
  const neckBlend=d<1?start*end*smooth((1-d)/.10):0;
  const q=eastRangeQ(x,z),edge=smooth((1-q)/.56);
  // Two unequal rounded hill shoulders leave dry, broad grassland
  // between them, rather than a single repetitive decorative cone.
  const ridge=.98*Math.exp(-((x-63.7)**2/8.4+(z+29.7)**2/5.7))*edge+.57*Math.exp(-((x-56.2)**2/6.7+(z+27.1)**2/6.1))*edge;
  const lobe=-.57+3.52*edge+.20*Math.sin(x*.45+z*.70)*edge+ridge;
  const lobeBlend=q<1.12?smooth((1.12-q)/.12):0;
  return Math.max(old,old+(neck-old)*neckBlend,old+(lobe-old)*lobeBlend);
}
export function eastRangeDry(x:number,z:number){return eastRangeBounds(x,z)&&height(x,z)>.75;}
// A second contiguous upland extends the East Range northward. The
// previous route's summit remains bit-identical; a new broad saddle
// climbs to a terraced plateau above the ocean.
export const northTerraces={x:61.0,z:-44.0,rx:8.25,rz:8.90};
export const northTerraceTrail=[[62.5,-30.9],[62.5,-32.1],[62.2,-34.2],[61.8,-36.4],[61.3,-38.5],[61.1,-40.7],[61.4,-43.1],[63,-45.1],[64.1,-47.4]];
export const northTerraceLoop=[[64.1,-47.4],[62.8,-48.9],[60.4,-48.6],[58.5,-46.8],[58.0,-44.1],[59.0,-42.25],[61.1,-40.7]];
// A small optional east-facing bench branches from the northern trail.
// It uses the existing dry hill, not a platform, new sea floor or region.
export const northTerraceOverlook={x:65.60,z:-46.35,rx:1.80,rz:1.68};
export const northTerraceOverlookTrail=[[64.1,-47.4],[64.65,-47.0],[65.10,-46.66],[65.60,-46.35],[65.60,-45.65]];
export function northTerraceOverlookLift(x:number,z:number,ground:number){
 const c=northTerraceOverlook,dx=(x-c.x+.09*(z-c.z))/c.rx,dz=(z-c.z)/c.rz,q=dx*dx+dz*dz;
 if(q>=1||ground<=.78||x<=64.20||z>=-45.05)return 0;
 const ease=(v:number)=>{const a=clamp(v);return a*a*(3-2*a);};
 // The inner shoulder flattens naturally into the old slope; the
 // submerged coast and old path retain their original height exactly.
 const dry=ease((ground-.78)/.55),edge=ease((1-q)/.45)*ease((x-64.20)/.60)*ease((-45.05-z)/.48);
 return Math.max(0,2.77-ground)*edge*dry;
}
// A second, lower contour route connects the old ascent and the western
// side of Stone Terraces. It passes below the old standing stone, not
// through it. Its new dry shoulder is actual land on the same lattice.
export const northTerraceWestShelfTrail=[[62.2,-34.2],[60.7,-34.6],[59.6,-35.6],[59.15,-36.8],[58.95,-37.4],[58.25,-37.85],[57.85,-38.55],[57.45,-39.15],[57.4,-40],[57.85,-41.3],[58.0,-42.25],[58.0,-44.1]];
const westShelfLevels=[3.013,3.12,3.24,3.39,3.49,3.57,3.66,3.74,3.84,3.98,4.09,4.30];
const shelfSegments=(paths:readonly (readonly (readonly number[])[])[])=>paths.flatMap(p=>p.slice(1).map(([x,z],i)=>{
 const [a,b]=p[i],dx=x-a,dz=z-b;return {a,b,dx,dz,inv:1/(dx*dx+dz*dz)};
}));
const westShelfSegments=shelfSegments([northTerraceWestShelfTrail]);
const westShelfOldSegments=shelfSegments([northTerraceTrail,northTerraceLoop]);
const westShelfProtectedStones=[[59,-39.25,.72],[56.2,-44.8,.82],[61,-45.5,.76]] as const;
const shelfDistance2=(x:number,z:number,segments:ReturnType<typeof shelfSegments>)=>{
 let d=Infinity;
 for(const p of segments){
  const t=clamp(((x-p.a)*p.dx+(z-p.b)*p.dz)*p.inv),dx=x-p.a-p.dx*t,dz=z-p.b-p.dz*t;
  d=Math.min(d,dx*dx+dz*dz);
 }
 return d;
};
export function northTerraceWestShelfProfile(x:number,z:number){
 if(x<=55.3||x>=63.0||z>=-33.8||z<=-44.65)return null;
 let d=Infinity,target=0;
 for(let i=0;i<westShelfSegments.length;i++){
  const p=westShelfSegments[i],t=clamp(((x-p.a)*p.dx+(z-p.b)*p.dz)*p.inv),dx=x-p.a-p.dx*t,dz=z-p.b-p.dz*t,q=dx*dx+dz*dz;
  if(q<d){d=q;target=westShelfLevels[i]+(westShelfLevels[i+1]-westShelfLevels[i])*t;}
 }
 if(d>=2.15**2)return null;
 const sm=(v:number)=>{const a=clamp(v);return a*a*(3-2*a);};
 const distance=Math.sqrt(d),oldRoad=Math.sqrt(shelfDistance2(x,z,westShelfOldSegments));
 // Preserve the entire old path centre and its nearby walking line.
 // The three nearby physical stone foundations are guarded verbatim;
 // the rest of the six stones lie outside this compact region.
 let keep=1;
 for(const [X,Z,r] of westShelfProtectedStones){
  keep=Math.min(keep,sm((Math.hypot(X-x,Z-z)-r-.18)/.40));
 }
 const blend=sm((2.15-distance)/1.35)*sm((oldRoad-.12)/.65)*keep*
   sm((-33.8-z)/.45)*sm((z+44.65)/.55)*sm((x-55.3)/.65);
 return {distance,target,blend};
}
export function northTerraceWestShelfLift(x:number,z:number,ground:number){
 // The old <−0.48m sea and geography remain fixed, so the existing
 // visible terrain cells and ocean floor never gain a new grid cell.
 if(ground<=-.48)return 0;
 const p=northTerraceWestShelfProfile(x,z);
 if(!p||p.blend<=0)return 0;
 const t=clamp((ground+.48)/.26),shore=t*t*(3-2*t);
 const crest=p.target-.19*Math.max(0,p.distance-.42)**2;
 return Math.max(0,crest-ground)*p.blend*shore;
}
function northTerraceQ(x:number,z:number){const c=northTerraces;return Math.hypot((x-c.x-.07*(z-c.z))/c.rx,(z-c.z)/c.rz);}
function northTerraceNeck(z:number){
 const t=clamp((-z-31.4)/10.5);return {x:62.6-1.6*t,width:2.9+1.6*t,level:2.4+2.3*t};
}
export function northTerraceBounds(x:number,z:number){
 if(z>=-31.4||z<=-54.25||x<=50.5||x>=70.6)return false;
 const p=northTerraceNeck(z);
 return z>-43&&Math.abs(x-p.x)<p.width||northTerraceQ(x,z)<1.12;
}
export function northTerraceHeight(x:number,z:number,old:number,westShelf=true){
 if(!northTerraceBounds(x,z))return old;
 const sm=(v:number)=>{const a=clamp(v);return a*a*(3-2*a);},p=northTerraceNeck(z),d=Math.abs(x-p.x)/p.width;
 const blend=sm((-z-31.4)/1.5)*sm((z+43)/2.5)*sm((1-d)/.19),neck=-.58+(p.level+.58)*sm((1-d)/.48);
 const q=northTerraceQ(x,z),edge=sm((1-q)/.75);
 const bench=.75*sm((.73-q)/.35)+.80*sm((.43-q)/.26);
 const form=-.59+(4.5+bench+.22*Math.sin(x*.56-z*.35))*edge;
 const lobe=sm((1.12-q)/.12);
 const ground=Math.max(old,old+(neck-old)*blend,old+(form-old)*lobe);
 const prior=ground+northTerraceOverlookLift(x,z,ground);
 return westShelf?prior+northTerraceWestShelfLift(x,z,prior):prior;
}
export function northTerraceDry(x:number,z:number){return northTerraceBounds(x,z)&&height(x,z)>.75;}
// Old standing-stone foundations are contractually fixed: the new dry
// shoulder may fill the adjacent ground between their triangles, but
// never stretch or lift their model/collision geometry. This helper is
// used solely during static construction inside Stone Terraces.
export function northTerraceStoneHeight(x:number,z:number){
 const old=baseHeight(x,z)+headlandLift(x,z)+coastRavineLift(x,z)+ruinApproachLift(x,z)+northCapeLift(x,z);
 return northTerraceHeight(x,z,old,false);
}
// A broad western peninsula connects beyond the old pine lookout.
 // Two rolling shoulders surround a gentler golden valley, with a
 // separate loop across the upper meadow and the lower grove.
export const westValley={x:-70.5,z:-16.5,rx:17.2,rz:15.2};
export const westValleyTrail=[[-41.5,-14.15],[-43,-14.1],[-45.5,-13.7],[-48,-13.5],[-51,-13.8],[-54,-14.5],[-57,-15.0],[-60,-15.3],[-63,-16.0],[-66.2,-17],[-69.5,-17.5],[-73,-17.8],[-76,-18.0],[-79.0,-19.2]];
export const westValleyLoop=[[-79,-19.2],[-78.0,-22.3],[-75.0,-25.1],[-71.5,-25.75],[-67.4,-24.4],[-64,-21.5],[-63,-16.0],[-65.3,-12.1],[-68.7,-9.6],[-73,-8.7],[-77.0,-11.2],[-79,-15.0],[-79,-19.2]];
// A winding interior ridge connects the central amber meadow directly
// to the north grove loop. Preserve both older roads and tree roots.
export const amberRidgeTrail=[[-73,-17.8],[-72.1,-19.5],[-71.9,-21.45],[-71.6,-22.85],[-70.1,-23.6],[-68.7,-24],[-67.4,-24.4]];
const amberRidgeY=[4.2016289959239215,4.54,5.02,5.15,4.72,3.973849019847857,3.2274106133121236];
const amberPathSegments=(path:readonly (readonly number[])[],grades?:readonly number[])=>path.slice(1).map((b,i)=>{const a=path[i],dx=b[0]-a[0],dz=b[1]-a[1];return {x:a[0],z:a[1],dx,dz,inv:1/(dx*dx+dz*dz),y:grades?.[i]??0,dy:grades?grades[i+1]-grades[i]:0};});
const amberRidgeSegments=amberPathSegments(amberRidgeTrail,amberRidgeY),amberOldSegments=[...amberPathSegments(westValleyTrail),...amberPathSegments(westValleyLoop)];
function amberNearest(path:ReturnType<typeof amberPathSegments>,x:number,z:number){let best=Infinity,y=0;
 for(const a of path){const dx=x-a.x,dz=z-a.z,t=clamp((dx*a.dx+dz*a.dz)*a.inv),X=dx-t*a.dx,Z=dz-t*a.dz,d=X*X+Z*Z;if(d<best){best=d;y=a.y+t*a.dy;}}
 return {distance:Math.sqrt(best),y};
}
export function amberRidgeProfile(x:number,z:number){
 if(x<=-74.45||x>=-65.95||z<=-26.25||z>=-16.35)return null;
 const nearest=amberNearest(amberRidgeSegments,x,z);
 if(nearest.distance>=1.42)return null;
 return nearest;
}
function amberRidgeHeight(x:number,z:number,ground:number){
 const ridge=amberRidgeProfile(x,z);if(!ridge||ground<.75)return ground;
 const ease=(v:number)=>{const t=clamp(v);return t*t*(3-2*t);};
 const old=amberNearest(amberOldSegments,x,z).distance;
 // A fully protected 0.65m strip preserves old loop and central road,
 // and 1.05m around every trunk retains the original dry foundation.
 let protect=ease((old-.65)/.75);
 for(const p of westValleyTrees){if(Math.abs(x-p.x)<2.1&&Math.abs(z-p.z)<2.1)protect*=ease((Math.hypot(x-p.x,z-p.z)-p.r-1.05)/.55);}
 const blend=ease((1.42-ridge.distance)/.92)*protect;
 return ground+(ridge.y-ground)*blend;
}
function westValleyQ(x:number,z:number){
 const c=westValley;return Math.hypot((x-c.x-.07*(z-c.z))/c.rx,(z-c.z)/c.rz);
}
function westValleyNeck(x:number){
 const t=clamp((-x-43)/17);return {center:-14.1+.75*Math.sin(t*Math.PI)-1.2*t,width:3.0+2.9*t,level:2.1+2.05*t};
}
function westValleyOriginalBounds(x:number,z:number){
 if(x>=-43||x<=-90||z<=-34||z>=1)return false;
 const p=westValleyNeck(x);
 return x>-67&&Math.abs(z-p.center)<p.width||westValleyQ(x,z)<1.12;
}
export function westValleyHeight(x:number,z:number,old:number){
 if(!westValleyOriginalBounds(x,z))return old;
 const sm=(v:number)=>{const a=clamp(v);return a*a*(3-2*a);},p=westValleyNeck(x),d=Math.abs(z-p.center)/p.width;
 const blend=sm((-x-43)/2.5)*sm((x+67)/4.5)*sm((1-d)/.16);
 const neck=-.58+(p.level+.58)*sm((1-d)/.55);
 const q=westValleyQ(x,z),edge=sm((1-q)/.60);
 const hill1=2.3*Math.exp(-((x+75.6)**2/33+(z+23.4)**2/22));
 const hill2=1.85*Math.exp(-((x+73.5)**2/35+(z+10.2)**2/16));
 const valley=.22*Math.sin(x*.45-z*.36)+.18*Math.cos(z*.44);
 const shape=-.59+(4.5+hill1+hill2+valley)*edge;
 return amberRidgeHeight(x,z,Math.max(old,old+(neck-old)*blend,old+(shape-old)*sm((1.12-q)/.12)));
}
// A genuine southern headland gives the Amber Valley a high scenic
// destination, reached by an ordinary ascent from the existing loop.
// The previous path, trees and camp stay unchanged north of z=-8.65.
export const amberCrest={x:-73.2,z:.15,rx:6.65,rz:8.10};
export const amberCrestTrail=[[-73,-8.7],[-73.0,-7.55],[-73.2,-6.0],[-73.2,-4.4],[-73.3,-2.8],[-73.6,-1.2],[-74.1,.5],[-74.0,2.1]];
export const amberCrestReturn=[[-74.0,2.1],[-72.1,2.1],[-71.35,.9],[-71.25,-1.15],[-71.65,-3.0],[-72.25,-4.65],[-73.2,-6.0]];
function amberCrestQ(x:number,z:number){
 const c=amberCrest;return Math.hypot((x-c.x-.07*(z-c.z))/c.rx,(z-c.z)/c.rz);
}
function amberCrestNeck(z:number){
 const t=clamp((z+8.65)/11.5);return {center:-73.2-.25*t,width:2.6+1.75*t,level:Math.min(9.4,4.2+.60*(z+8.65))};
}
export function amberCrestBounds(x:number,z:number){
 if(z<=-8.65||z>=9.3||x<=-81.0||x>=-65.4)return false;
 const p=amberCrestNeck(z);
 return z<1.6&&Math.abs(x-p.center)<p.width||amberCrestQ(x,z)<1.12;
}
export function amberCrestHeight(x:number,z:number,old:number){
 if(!amberCrestBounds(x,z))return old;
 const sm=(v:number)=>{const a=clamp(v);return a*a*(3-2*a);},p=amberCrestNeck(z),d=Math.abs(x-p.center)/p.width;
 const blend=sm((z+8.65)/1.20)*sm((1.6-z)/2.25)*sm((1-d)/.15);
 const neck=-.58+(p.level+.58)*sm((1-d)/.45);
 const q=amberCrestQ(x,z),edge=sm((1-q)/.65);
 const bench=.30*sm((.50-q)/.32);
 const top=Math.min(9.5,4.45+.58*(z+8.65));
 const shape=-.59+(top+.59+bench+.12*Math.sin(x*.65-z*.61))*edge;
 return Math.max(old,old+(neck-old)*blend,old+(shape-old)*sm((1.12-q)/.12));
}
export function westValleyBounds(x:number,z:number){return westValleyOriginalBounds(x,z)||amberCrestBounds(x,z);}
export function westValleyDry(x:number,z:number){return westValleyBounds(x,z)&&height(x,z)>.75;}
// A broad northern moor connects to the old arch lookout by a gentle
// coastal ridge. The western heather slope and eastern return path
// surround an old stone circle, with no portal or separate level.
export const northMoor={x:-28.0,z:-57.0,rx:11.0,rz:10.0};
export const northMoorTrail=[[-28.8,-36],[-27.3,-38.1],[-26.8,-40.2],[-27.1,-42.6],[-27.9,-45.3],[-28,-48.2],[-27.7,-51.2],[-27,-54.4],[-26,-57.2],[-26,-58.8]];
export const northMoorReturn=[[-26,-58.8],[-23.2,-59.2],[-21.9,-57.3],[-22.2,-55.0],[-24.2,-52.6],[-25.6,-50.1],[-27.7,-48.2],[-28,-48.2]];
// Windward Rise is a substantial, optional western ridge loop. A
// gentle contour ascent gives a clear ocean lookout without extending
// the island's bounds or replacing either existing stone-circle path.
export const northMoorRise={x:-34.4,z:-57,rxIn:4.6,rxSea:3,rz:5.7,rise:2.65};
export const northMoorRiseTrail=[[-27.7,-51.2],[-29.6,-51.9],[-30.8,-52.8],[-31.8,-54],[-32.8,-55],[-33.8,-55.7],[-34.15,-56.15]];
export const northMoorRiseReturn=[[-34.15,-56.15],[-33.4,-57.8],[-32,-58.6],[-30.8,-57.5],[-29.7,-56.3],[-28.5,-55.4],[-27,-54.4]];
export const northMoorRiseVista={x:-34.15,z:-56.15};
const riseGrades=[northMoorRiseTrail.map((p,i)=>[...p,[3.413,3.54,3.95,4.76,5.55,6.20,6.47][i]]),northMoorRiseReturn.map((p,i)=>[...p,[6.47,6.15,5.38,4.58,3.95,3.48,3.078][i]])];
const moorSmooth=(v:number)=>{const a=clamp(v);return a*a*(3-2*a);};
export function northMoorRiseInfluence(x:number,z:number){
  const c=northMoorRise,dx=x-c.x-.10*(z-c.z),q=Math.hypot(dx/(dx>0?c.rxIn:c.rxSea),(z-c.z)/c.rz);
  return moorSmooth((1-q)/.8);
}
type MoorSegment={x:number;z:number;dx:number;dz:number;inv:number;y:number;dy:number};
function moorSegments(path:readonly (readonly number[])[]):MoorSegment[]{
  return path.slice(1).map((b,i)=>{const a=path[i],dx=b[0]-a[0],dz=b[1]-a[1];return {x:a[0],z:a[1],dx,dz,inv:1/(dx*dx+dz*dz),y:a[2]??0,dy:(b[2]??0)-(a[2]??0)};});
}
const oldMoorSegments=[...moorSegments(northMoorTrail),...moorSegments(northMoorReturn)],riseSegments=riseGrades.map(moorSegments);
function moorNearest(path:readonly MoorSegment[],x:number,z:number){
  let d2=Infinity,y=0;
  for(const s of path){
    const dx=x-s.x,dz=z-s.z,t=clamp((dx*s.dx+dz*s.dz)*s.inv),u=dx-t*s.dx,v=dz-t*s.dz,dist=u*u+v*v;
    if(dist<d2){d2=dist;y=s.y+s.dy*t;}
  }
  return {d:Math.sqrt(d2),y};
}
function northMoorRiseHeight(x:number,z:number,ground:number){
  if(x<=-38.2||x>=-25.7||z>=-49.7||z<=-63.7||ground<=.75)return ground;
  // Keep the entire old standing circle/paving and its terrain grid
  // neighbors exact, not only the old quest/route center coordinates.
  const circleProtect=moorSmooth((Math.hypot(x+26,z+58.8)-3.85)/.80);
  const base=ground+northMoorRise.rise*northMoorRiseInfluence(x,z)*moorSmooth((ground-.75)/.55)*circleProtect;
  const a=moorNearest(riseSegments[0],x,z),b=moorNearest(riseSegments[1],x,z);
  const A=moorSmooth((1.12-a.d)/.80),B=moorSmooth((1.12-b.d)/.80);
  if(A+B===0)return base;
  const oldDistance=moorNearest(oldMoorSegments,x,z).d,protect=moorSmooth((oldDistance-.65)/.90);
  const weight=Math.max(A,B)*protect*circleProtect;
  // Emphasize the nearest grade when the two switchbacks approach one
  // another, with continuous weighting at their shared crest.
  const U=A*A*A/((a.d+.08)**2),V=B*B*B/((b.d+.08)**2);
  return weight>0?base+((a.y*U+b.y*V)/(U+V)-base)*weight:base;
}
export const northMoorCircle={x:-26,z:-58.8,r:2.65};
export const northMoorSign={x:-29,z:-49.5,r:.30};
function northMoorQ(x:number,z:number){const c=northMoor;return Math.hypot((x-c.x-.07*(z-c.z))/c.rx,(z-c.z)/c.rz);}
function northMoorNeck(z:number){
 const t=clamp((-z-38.25)/13.5);return {center:-26.7-1.3*t,width:2.8+2.6*t,level:2.55+.90*t};
}
export function northMoorBounds(x:number,z:number){
 if(z>=-38.25||z<=-68.3||x<=-41.0||x>=-15.0)return false;
 const p=northMoorNeck(z);return z>-55&&Math.abs(x-p.center)<p.width||northMoorQ(x,z)<1.12;
}
export function northMoorHeight(x:number,z:number,old:number){
 if(!northMoorBounds(x,z))return old;
 const sm=(v:number)=>{const a=clamp(v);return a*a*(3-2*a);},p=northMoorNeck(z),d=Math.abs(x-p.center)/p.width;
 const blend=sm((-z-38.25)/2.5)*sm((z+55)/3)*sm((1-d)/.22);
 const neck=-.58+(p.level+.58)*sm((1-d)/.55);
 const q=northMoorQ(x,z),edge=sm((1-q)/.53);
 const shoulder=1.0*Math.exp(-((x+33.5)**2/11+(z+57.0)**2/14));
 const swale=-.30*Math.exp(-((x+29.0)**2/24+(z+53.3)**2/7));
 const form=-.59+(4.0+shoulder+swale+.14*Math.sin(x*.50+z*.48))*edge;
 const ground=Math.max(old,old+(neck-old)*blend,old+(form-old)*sm((1.12-q)/.12));
 return northMoorRiseHeight(x,z,ground);
}
export function northMoorDry(x:number,z:number){return northMoorBounds(x,z)&&height(x,z)>.75;}
export function baseHeight(x: number, z: number, withTidalCove=true, withEastRange=true) {
  const r = radius(x, z);
  const hills =
    3.4 +
    1.35 * Math.sin(x * 0.13 + z * 0.09) +
    0.8 * Math.sin(z * 0.23 + x * 0.08) +
    0.42 * Math.cos(x * 0.34 - z * 0.16) +
    3.6 * Math.exp(-((x + 12) ** 2 + (z - 2) ** 2) / 110);
  const ground=hills * clamp((51 - r) / 10) - Math.max(0, r - 50) * 0.29+cottageRidgeLift(x,z)+coastTerraceLift(x,z);
  const original=springBed(x,z,coveLinkGrade(x,z,eastCoveErode(x,z,ground)-flowerHollow.depth*flowerHollowWeight(x,z)+sandstoneSpurLift(x,z)+highlandSaddleLift(x,z)+southHollowLift(x,z)+eastMeadowLift(x,z)))-cascadeCut(x,z);
  if(x<=24.9||x>=35.25||z<=-2.8||z>=4.8){
    const prior=withTidalCove?tidalCoveGrade(x,z,original):original;
    return withEastRange?eastRangeHeight(x,z,prior):prior;
  }
  const creek=dryCreekProfile(x,z);
  return original-Math.min(1.02*creek.bed,Math.max(0,original-1.18))+.34*creek.bank;
}
// A connected eastern headland: actual terrain elevation, not scenery or
// a floating platform. All previous heights remain bit-identical outside
// this compact footprint; the old world boundary is unchanged.
export const eastHeadland = { x:42, z:5, width:7.4, depth:8.5, rise:5.4 };
export function headlandLift(x:number,z:number){
  const c=eastHeadland, q=((x-c.x)/c.width)**2+((z-c.z)/c.depth)**2;
  if(q>=1)return 0;
  return c.rise*(1-q)**2*clamp((50.1-radius(x,z))/3);
}
// The west sea-window ravine is shaped by two true terrain ridges.
// A compact, winding corridor remains on original ground between them.
export const coastRavineRidges=[
  {x:-38.5,z:10.75,width:5.22,depth:2.72,rise:3.85},
  {x:-38.0,z:18.05,width:5.35,depth:2.80,rise:4.20},
];
export function coastRavineLift(x:number,z:number){
  if(x < -44 || x > -32.5 || z < 7.3 || z > 21.5)return 0;
  let lift=0;
  for(const [i,c] of coastRavineRidges.entries()){
    const bend=.34*Math.sin((x-c.x)*.71+i*.8);
    const q=((x-c.x)/c.width)**2+((z-c.z-bend)/c.depth)**2;
    if(q<1)lift+=c.rise*(1-q)**2;
  }
  return lift*clamp((50.1-radius(x,z))/3);
}
// First separate dry ocean islet. Global mainland radius stays unchanged;
// only this bounded flight corridor and the island envelope are traversable.
export const oceanIslet={x:61,z:5,rx:5.5,rz:4.2};
function satelliteQ(x:number,z:number){
  const c=oceanIslet;
  return Math.hypot((x-c.x)/c.rx,(z-c.z)/c.rz);
}
export function satelliteBounds(x:number,z:number){
  return x>=46&&x<=61&&Math.abs(z-5)<=2.65 || satelliteQ(x,z)<=1.15;
}
export function satelliteHeight(x:number,z:number){
  const q=satelliteQ(x,z),old=baseHeight(x,z);
  if(q>=1.15)return old;
  const edge=clamp((1-q)/.72);
  const surface=-.55+3.05*edge**.78+.19*Math.sin(x*1.1+z*.55)*edge;
  const merge=clamp((1.15-q)/.15);
  return Math.max(old,old+(surface-old)*merge);
}
// A real compact earthen launch bank near the south side of the ruin.
// It supplies the initial height for a normal jump, horizontal wall run,
// then ONE deliberate wall jump to the original roof/crystal.
export const ruinWallLaunch={x:14.6,z:37.05};
export const ruinLaunchBank={...ruinWallLaunch,width:2.7,depth:2.25,rise:1.85};
export function ruinApproachLift(x:number,z:number){
  const c=ruinLaunchBank,q=((x-c.x)/c.width)**2+((z-c.z)/c.depth)**2;
  return q>=1?0:c.rise*(1-q)**2;
}
// A distinct portal island, with two broad habitable coastal shoulders.
// The old central flower mound, portal, vane apron and crystal remain
// unchanged. The mainland remains separated by the actual open sea.
export const travelIslet={x:0,z:61,rx:6.7,rz:5.4};
export const travelIsletRenderBounds={minX:-12.04,maxX:12.04,minZ:54.844,maxZ:67.156};
export const travelShoulders=[{x:-6.4,z:61.5,rx:4.85,rz:4.65},{x:6.4,z:60.5,rx:4.85,rz:4.65}];
function travelCoreQ(x:number,z:number){
  const c=travelIslet;return Math.hypot((x-c.x)/c.rx,(z-c.z)/c.rz);
}
function shoulderQ(x:number,z:number,p:typeof travelShoulders[number]){
  return (Math.abs((x-p.x)/p.rx)**4+Math.abs((z-p.z)/p.rz)**4)**.25;
}
function travelIsletQ(x:number,z:number){
  const q=travelCoreQ(x,z);
  if(Math.abs(x)<=2.4||z<=55)return q;
  return Math.min(q,...travelShoulders.map(p=>shoulderQ(x,z,p)));
}
export function travelIsletBounds(x:number,z:number){return travelIsletQ(x,z)<=1.13;}
export function travelIsletHeight(x:number,z:number){
  const old=baseHeight(x,z),q=travelCoreQ(x,z);
  let surface=old;
  if(q<1.13&&z>55){
    const edge=clamp((1-q)/.67);
    const mound=.66*Math.exp(-((x+.4)**2/5+(z-63.45)**2/2.5))*edge;
    const h=-.62+2.86*edge**.73+.11*Math.sin(x*.84+z*.91)*edge+mound;
    surface=Math.max(old,old+(h-old)*clamp((1.13-q)/.13)*clamp((z-55)/.50));
  }
  if(Math.abs(x)<=2.4||z<=55)return surface;
  const smooth=(t:number)=>{const a=clamp(t);return a*a*(3-2*a);};
  for(const p of travelShoulders){
    const t=shoulderQ(x,z,p);
    if(t>=1.13)continue;
    // Wide low grass shelves with naturally rounded, steep seaward
    // shoulders. A continuous inland blend keeps old terrain exact.
    const level=1.94+.08*Math.sin(z*.62+p.x)+.05*Math.cos(x*1.1);
    const base=-.65+(level+.65)*smooth((1.09-t)/.40);
    const blend=smooth((Math.abs(x)-2.4)/1.30)*smooth((z-55)/.55);
    surface=Math.max(surface,surface+Math.max(0,base-surface)*blend);
  }
  return surface;
}
// Real residential floor volumes: roughly 5.5×6.1m. The full body
// is physically supported by the new coastal terrain; no interiors.
export const travelHamlet=[
  {x:-6.45,z:61.55,rx:2.75,rz:3.05,height:3.35,roof:1.75,side:-1},
  {x:6.45,z:60.45,rx:2.75,rz:3.05,height:3.48,roof:1.85,side:1},
];
// Shared approximate rectangle collision: a core and corner circles
// preserve the old circle physics, with actual body edges covered by
// additional side centers instead of one oversized invisible sphere.
export function housingRectObstacles(p:{x:number;z:number;rx:number;rz:number}){
  const r=Math.min(p.rx,p.rz),dX=p.rx-r,dZ=p.rz-r,corner=Math.min(.94,r*.39),side=r*.53;
  const result:number[][]=[];
  for(const t of [-1,0,1])if(t===0||Math.max(dX,dZ)>.05)result.push([p.x+dX*t,p.z+dZ*t,r]);
  for(const a of [-1,1])for(const b of [-1,1]){
    result.push([p.x+a*(p.rx-corner),p.z+b*(p.rz-corner),corner]);
    // Small exact corner caps eliminate the diagonal gap left by
    // tangent circles; their actual maximum overhang is just .06m.
    result.push([p.x+a*(p.rx-.30),p.z+b*(p.rz-.30),.36]);
    if(p.rx>p.rz)result.push([p.x+a*(p.rx-p.rz)*.5,p.z+b*(p.rz-.8),.8]);
    else{
      result.push([p.x+a*(p.rx-.8),p.z+b*p.rz*.45,.8]);
      result.push([p.x+a*p.rx*.36,p.z+b*(p.rz-.8),.8]);
    }
  }
  for(const a of [-1,1]){
    result.push([p.x+a*(p.rx-side),p.z,side]);
    result.push([p.x,p.z+a*(p.rz-side),side]);
  }
  return result;
}
export const travelHamletObstacles=travelHamlet.flatMap(housingRectObstacles);
// Real graded landings at the inward entrances. Preserve the central
// x<=2.4m apron and the four building corner heights.
export function travelHamletLanding(x:number,z:number,ground:number){
  for(const p of travelHamlet){
    const inner=Math.abs(p.x)-p.rx,a=p.side*x,dz=Math.abs(z-p.z);
    if(a<=2.4||a>inner+.08||dz>=.95)continue;
    const floor=Math.max(...[-1,1].flatMap(a=>[-1,1].map(b=>travelIsletHeight(p.x+a*p.rx,p.z+b*p.rz))))+.035;
    const u=clamp((a-2.4)/(inner-2.4)),v=clamp((.95-dz)/.25);
    return ground+Math.max(0,floor+.015-ground)*u*v;
  }
  return ground;
}
// A broad north-eastern sea bluff on previously low coastal ground.
// The longer inland shoulder makes a continuous natural ascent;
// the seaward side falls much more sharply into the old sea contour.
// The entire new relief sits beyond the grotto, heath and puzzle.
export const northCape={x:28.95,z:-37.15,rxIn:6.25,rxSea:3.85,rzIn:4.15,rzSea:3.95,rise:4.7};
export const northCapeTrail=[[21.75,-35.55],[23.25,-35.35],[24.35,-34.75],[25.55,-34.55],[26.9,-34.65],[28.1,-35.95],[29,-37.15]];
export const northCapeVista={x:29,z:-37.15};
export const northCapeReturn=[...northCapeTrail].reverse();
export function northCapeLift(x:number,z:number){
  if(x<=24.05||x>=33.35||z>=-33.20||z<=-41.15)return 0;
  const c=northCape,dx=x-c.x-.10*(z-c.z),dz=z-c.z;
  const q=Math.hypot(dx/(dx<0?c.rxIn:c.rxSea),dz/(dz>0?c.rzIn:c.rzSea));
  if(q>=1)return 0;
  const smooth=(n:number)=>{const a=clamp(n);return a*a*(3-2*a);};
  // A low belt of weathered rock wraps the outside of the bluff.
  // Keep the inland rise gradual and let the compact north-eastern
  // shoulder terrace steeply in two layers rather than one sharp cone.
  const taper=smooth((x-24.05)/.95)*smooth((-33.2-z)/.95)*smooth((33.35-x)/.80)*smooth((z+41.15)/.95);
  const inland=smooth((-dx/4.6+dz/3.2+.65)/.88);
  const a=clamp((1-q)/.93),e=.15;
  // Soft near-equilibrium gradient across the inland shoulder;
  // curved start and finish avoid a discontinuous edge.
  const soft=(a<e?a*a/(2*e):a>1-e?1-e-(1-a)**2/(2*e):a-e/2)/(1-e);
  const band=.30*smooth((1-q)/.30)+.70*smooth((.79-q)/.62);
  return c.rise*(band+(soft-band)*inland)*taper*smooth((50.15-radius(x,z))/1.40);
}
export function height(x:number,z:number){
  const old=baseHeight(x,z)+headlandLift(x,z)+coastRavineLift(x,z)+ruinApproachLift(x,z)+northCapeLift(x,z);
  if(x>=54.65&&x<=67.35&&z>=.1&&z<=9.9)return Math.max(old,satelliteHeight(x,z));
  if(z>55&&travelIsletBounds(x,z))return travelHamletLanding(x,z,Math.max(old,travelIsletHeight(x,z)));
  return northMoorHeight(x,z,amberCrestHeight(x,z,westValleyHeight(x,z,northTerraceHeight(x,z,old))));
}
export function travelIsletDry(x:number,z:number){return travelIsletQ(x,z)<.78&&height(x,z)>.75;}
export const hubTravelGate={x:-3,z:26.5,r:1.55};
export const isletTravelGate={x:0,z:58.4,r:1.55};
export const travelCrystal={x:0,z:63.6,y:height(0,63.6)+1.08};
export const travelGatePosts=[hubTravelGate,isletTravelGate].flatMap(g=>[-1,1].map(s=>[g.x+s*2,g.z,.25]));
export const travelTrees=[{x:-3.1,z:64.2,r:.33},{x:3.15,z:57.35,r:.31}];
export const travelObstacles=[...travelGatePosts,...travelTrees.map(p=>[p.x,p.z,p.r]),...travelHamletObstacles];
export function satelliteDry(x:number,z:number){
  return satelliteQ(x,z)<.75&&height(x,z)>.75;
}
export const satelliteLanding={x:59.6,z:5};
export const satelliteLift={x:62.6,z:5,r:1.75,base:height(62.6,5)-.16,top:14.2};
export const satelliteCrystal={x:60.2,z:5.8,y:height(60.2,5.8)+1.08};
export const satelliteTrees=[{x:59.1,z:3.1,r:.34,s:.93},{x:61.0,z:7.0,r:.30,s:.86}];
export const satelliteObstacles=satelliteTrees.map(p=>[p.x,p.z,p.r]);
export const coastRavineTrail=[
  [-33.5,14.4],[-35.2,14.0],[-37.0,14.35],[-39.0,14.15],[-41.0,14.5],[-43.0,14.1],
];
export const coastWindow={x:-43,z:14.1};
export const coastWindowStones=[
  {x:-43.10,z:12.38,r:.70,h:2.25},
  {x:-43.22,z:15.94,r:.69,h:2.67},
];
export const coastWindowObstacles=coastWindowStones.map(p=>[p.x,p.z,p.r]);
// Natural outcrops frame the open sea-facing ledge, leaving both the
// arrival and the viewing apron free for wandering characters.
export const coastTerraceOutcrops=[
  {x:-39.25,z:23.1,r:.72,h:.94},{x:-39.45,z:24.48,r:.61,h:.66},
  {x:-38.10,z:27.78,r:.78,h:1.04},{x:-37.30,z:28.62,r:.46,h:.62},
];
export const coastTerraceObstacles=coastTerraceOutcrops.map(p=>[p.x,p.z,p.r]);
// An old north-west wind-road fragment: the passage leads through a
// genuine open doorway to ordinary shore meadow, not a level portal.
// Its piers and broken lateral stone remnants are the physical obstacles;
// the arch itself is decorative overhead masonry, not a new platform.
export const northArch={x:-22.3,z:-34.2,half:2.0,postR:.75};
export const northArchPosts=[-1,1].map(s=>[northArch.x,northArch.z+s*northArch.half,northArch.postR]);
export const northArchRemnants=[
  {x:-22.4,z:-37.7,r:.55,h:.72},{x:-22.1,z:-30.75,r:.48,h:.96},
  {x:-22.85,z:-38.65,r:.36,h:.43},
];
export const northArchObstacles=[...northArchPosts,...northArchRemnants.map(p=>[p.x,p.z,p.r])];
export const northArchTrail=[[-24,-17.8],[-21,-18],[-19.5,-21.5],[-19.8,-25.5],[-19.2,-28.5],[-18.8,-31.2],[-19.9,-33.5],[-22.3,-34.2],[-24.8,-34.5],[-27,-35.4],[-28.8,-36]];
export const northArchLookout={x:-28.8,z:-36};


export const headlandTrail = [
  [34.5,10.2],[36.2,9.6],[37.4,8.0],[39.1,8.4],[40.6,6.8],[42,5],
];
export const headlandCairn = { x:43.1, z:4.15, r:.60 };
export const headlandObstacle = [headlandCairn.x,headlandCairn.z,headlandCairn.r];
// Mossy coastal erratics sit off the two rim walking lines. Their
// matching circular collision bodies leave both lookouts open.
export const eastCoveRocks=[
  {x:41.35,z:-9.0,r:.58,h:.78},{x:42.45,z:-8.5,r:.42,h:.51},
  {x:39.8,z:-14.8,r:.62,h:.88},{x:41.4,z:-15.95,r:.40,h:.48},
];
export const eastCoveObstacles=eastCoveRocks.map(p=>[p.x,p.z,p.r]);

export const gems = [
  [pathX(13), 13],
  [pathX(2), 2],
  [-10, 3],
  [16, 8],
  [-18, 23],
  [4, 36],
  [32, 19],
  [27, -7],
  [6, -26],
  [-17, -19],
  [-37, -2],
  [-25, 12],
];
export const mills = [
  [-10, -2, 0.96],
  [19, -15, 0.82],
  [-24, -23, 0.68],
];
// A house is a full domestic volume, not a narrow decorative tower.
// Radius, wall height and roof height are shared by rendering, collision
// and wall running, so the new facade never becomes an invisible wall.
export const cottagePlots = [
  {x:-18,z:-5.5,r:3.45,wall:3.65,roof:2.24,style:0},
  {x:-20.25,z:3,r:3.35,wall:3.78,roof:2.35,style:1},
  {x:-13,z:6.5,r:3.25,wall:3.52,roof:2.12,style:2},
  {x:11.5,z:-17.25,r:3.45,wall:3.66,roof:2.25,style:0},
  {x:16.75,z:-23.5,r:3.55,wall:3.90,roof:2.48,style:1},
  {x:24,z:-19.75,r:3.45,wall:3.58,roof:2.18,style:2},
  {x:-30.5,z:-11.25,r:3.30,wall:3.76,roof:2.33,style:1},
  {x:30.85,z:-26.30,r:3.25,wall:3.58,roof:2.18,style:2},
];
export const houses=cottagePlots.map(p=>[p.x,p.z]);
export const cottageBlocker=(r:number)=>r-.14;
export function cottageSize(x:number,z:number,s=0){
  const p=s?undefined:cottagePlots.find(p=>p.x===x&&p.z===z),w=s?2*s:p?.r??2.26,h=s?7*s:p?.wall??3.4,roof=s?2.35:p?.roof??2.35;
  const y=height(x,z),low=s?-1.6:Math.min(-1.6,...Array.from({length:24},(_,i)=>height(x+(w+.06)*Math.cos(i*Math.PI/12),z+(w+.06)*Math.sin(i*Math.PI/12))-y-.18));
  return {w,h,r:s?w*.7:w,roof,low,y,style:p?.style??0};
}
export const cottageSizes=cottagePlots.map(p=>cottageSize(p.x,p.z));
// Branch from the existing eastern cottages to the new ridge doorstep.
export const cottageTrail=[[24,-15.6],[27.2,-16.2],[28.6,-18.7],[29.5,-20.4],[30.9,-22.0],[32.6,-22.6]];
export const trees = [
  [-9.2, 14, 1.02],
  [10, 10, 0.87],
  [12, 14, 1.3],
  [-13, 17, 0.8],
  [6, -4, 1],
  [-4, -10, 0.8],
  [-15, 10, 0.65],
  [-22, 8, 1.2],
  [-9, -17, 1.3],
  [14, -9, 1.3],
  [22, 4, 1.3],
  [27, 14, 1],
  [-28, -7, 1.4],
  [-32, 9, 1],
  [-21, 19, 1],
  [21, 24, 1.4],
  [9, 32, 1],
  [-6, 34, 1.5],
  [-11, 31, 0.9],
  [-29, 19, 0.78],
  [34, -3, 0.96],
  [33, -15, 1.4],
  [-15, -30, 1],
  [4, -33, 1.4],
  [26.4,-25.6,.76],[30.1,-31.0,1.10],[35.8,-27.6,.89],
];
// A continuous camera clearance weight for a canopy's actual 3D
// bounding ellipsoid. Only foliage between the lens and subject fades.
export function crownVisibility(eye:readonly number[],target:readonly number[],center:readonly number[],scale:number){
  const r=[3.9*scale,2.50*scale,3.8*scale];
  const a=eye.map((v,i)=>(v-center[i])/r[i]),b=target.map((v,i)=>(v-center[i])/r[i]);
  const v=b.map((value,i)=>value-a[i]);
  const t=clamp(-a.reduce((sum,value,i)=>sum+value*v[i],0)/Math.max(1e-6,v.reduce((sum,value)=>sum+value*value,0)),0,1);
  // A canopy behind the subject must never fade simply because its
  // bounding sphere happens to be near the camera ray's continuation.
  if(t>.94)return 1;
  const d=Math.hypot(...a.map((value,i)=>value+v[i]*t));
  const q=clamp((d-.80)/.42),sm=q*q*(3-2*q);
  return .055+.945*sm;
}
// Trunks use a much narrower ellipsoid than foliage, with a small
// clearance margin so opacity starts changing before wood crosses the
// subject. Behind-target trees stay solid. Collision remains unchanged.
export function trunkVisibility(eye:readonly number[],target:readonly number[],base:readonly number[],scale:number){
  const center=[base[0]-.10,base[1]+2.18*scale,base[2]];
  const r=[.62*scale+.32,2.7*scale,.62*scale+.32];
  const a=eye.map((v,i)=>(v-center[i])/r[i]),b=target.map((v,i)=>(v-center[i])/r[i]);
  const v=b.map((value,i)=>value-a[i]);
  const t=clamp(-a.reduce((sum,value,i)=>sum+value*v[i],0)/Math.max(1e-6,v.reduce((sum,value)=>sum+value*value,0)),0,1);
  if(t>.94)return 1;
  const d=Math.hypot(...a.map((value,i)=>value+v[i]*t));
  const q=clamp((d-.72)/.65),sm=q*q*(3-2*q);
  return .075+.925*sm;
}
// Ground-accessible final objective; the two columns flank the center
// rather than filling the interaction zone.
export const mainShrine = { x: 0, z: -20, r: 2.4 };
export const shrinePosts = [[mainShrine.x-2.23,mainShrine.z-.75,.55],[mainShrine.x+2.23,mainShrine.z-.75,.55]];
// An optional wind mechanism; its lift is intentionally not in the
// permanent currents list. Gameplay owns activation and duration.
export const windStation = { x: -5, z: -13, r: 2.2 };
export const stationLift = { x: -3.1, z: -13, r: 1.8, base: height(-3.1,-13)-.16, top:16.8 };
export const stationPost = [-6.55,-13.1,.46];
export const stationRotorPivot:[number,number,number]=[stationPost[0],height(stationPost[0],stationPost[1])+2.88,-12.66];
// An open village resting nook. Its center stays empty for later NPCs;
// real obstacle circles match posts and the low round furnishings.
export const restNook = { x: -25, z: -3.5, r: 2.45 };
export const nookPosts = [-1,1].flatMap(a=>[-1,1].map(b=>[restNook.x+a*2.13,restNook.z+b*1.63,.18]));
export const nookStools = [-1,1].map(a=>[restNook.x+a*1.43,restNook.z-.43,.45]);
export const nookPlanters = [-1,1].map(a=>[restNook.x+a*.75,restNook.z-1.42,.34]);
export const nookObstacles = [...nookPosts,...nookStools,...nookPlanters];
// Shared, authored village-to-windwheel route. Existing terrain remains
// untouched; the centerline is navigable ordinary ground, not teleportation.
export const windTrail = [
  [-25,-3.5],[-25,-.6],[-22.4,-2.5],[-20.7,-2.0],[-18.7,-.7],
  [-16.5,-.8],[-13,-5],[-13,-8.8],[-10.5,-11.2],[-7.5,-11],[-5,-11.6],[-5,-13],
];
export const trailSigns = [
  { x:-24.4,z:.45,dx:1.75,dz:-2.2,r:.23 },
  { x:-16.7,z:.4,dx:3.7,dz:-5.4,r:.23 },
  { x:-11.35,z:-9.6,dx:3.85,dz:-1.4,r:.23 },
];
export const signObstacles=trailSigns.map(p=>[p.x,p.z,p.r]);
// An open coastal rock alcove, hidden on the seaward side of a natural
// ridge. The optional crystal floats high enough to require a real jump;
// boulders are solid circles shared by movement and ordinary enemy logic.
export const mossGrotto = { x:26, z:-32.2, y:height(26,-32.2)+2.9 };
export const grottoEntrance = { x:26, z:-35 };
export const grottoRocks = [
  {x:24.28,z:-32.0,r:.98,h:3.18},
  {x:27.72,z:-32.0,r:.97,h:3.08},
  {x:24.65,z:-30.48,r:1.04,h:3.50},
  {x:26.05,z:-30.07,r:1.16,h:3.76},
  {x:27.47,z:-30.48,r:1.02,h:3.48},
];
export const grottoObstacles=grottoRocks.map(p=>[p.x,p.z,p.r]);
// Ground-accessible hub forecourt. Two real open gateways frame paths
// on this island; they are reserved scenery, not fake level transitions.
export const hubPlaza = { x:-3, z:29.5, r:3.72 };
export const hubApproach = { x:-2.6, z:25.6 };
export const hubGates = [
  { x:-6.12, z:29.5, direction:-1, half:1.32, postRadius:.32 },
  { x:.12, z:29.5, direction:1, half:1.32, postRadius:.25 },
];
export const hubGatePosts=hubGates.flatMap(g=>[-1,1].map(s=>[g.x,g.z+s*g.half,g.postRadius]));
export const hubPlanters=[[-5.05,32.15,.42],[-.95,32.15,.42]];
export const hubObstacles=[...hubGatePosts,...hubPlanters];
// The hub's little inn stands on the north-east shoulder, adjacent to
// the plaza approach rather than among the active gates/NPCs. Its room
// is a decorative closed facade, but the west-facing open tea porch is
// genuinely walkable and has only physical furniture/post colliders.
export const hubInn={x:8.5,z:23.2,rx:4.30,rz:2.40,porchX:1.10};
export const hubInnBody=housingRectObstacles(hubInn);
export const hubInnPosts=[[hubInn.porchX,22.50,.18],[hubInn.porchX,26.6,.18]];
export const hubInnBench={x:3.05,z:hubInn.z+2.40,rx:.24,rz:.85};
export const hubInnBenchObstacles=[-.56,0,.56].map(d=>[hubInnBench.x,hubInnBench.z+d,.30]);
export const hubInnObstacles=[...hubInnBody,...hubInnPosts,...hubInnBenchObstacles];
export const hubInnTrail=[[-2.6,25.6],[-.9,24.8],[.8,24.4],[2.5,24.3]];
export const hubInnApproach={x:2.55,z:24.3};

// Open southern wayfarer shelter, beyond the plaza but still attached
// by continuous walkable ground. The center and northern entry are free.
export const wayfarerShelter={x:-2.75,z:35.5,rx:2.08,rz:1.55};
export const wayfarerPosts=[-1,1].flatMap(a=>[-1,1].map(b=>[wayfarerShelter.x+a*1.95,wayfarerShelter.z+b*1.30,.19]));
export const wayfarerBenches=[-1,1].map(a=>({x:wayfarerShelter.x+a*1.40,z:wayfarerShelter.z+.12,side:a}));
export const wayfarerObstacles=[...wayfarerPosts,...wayfarerBenches.flatMap(p=>[-.49,0,.49].map(d=>[p.x,p.z+d,.32]))];

// A small optional wind puzzle in a ruined courtyard. The two real
// mechanism frames have solid bodies and independent rotor pivots.
export const windPuzzle={x:21,z:-5,r:4.7};
export const puzzleMechanisms=[18.5,23.5].map(x=>({
  x,z:-5,r:2.2,bodyR:.50,face:Math.PI,
  pivot:[x,height(x,-5)+2.35,-4.53] as [number,number,number],
}));
export const puzzleApproaches=puzzleMechanisms.map(p=>({x:p.x,z:p.z+2.1}));
export const puzzleReward={x:21,z:-6.5,y:height(21,-6.5)+1.08};
export const puzzleMechanismObstacles=puzzleMechanisms.map(p=>[p.x,p.z,p.bodyR]);
export const puzzleRuinPosts=[{x:17.65,z:-7.9,r:.37,h:1.75},{x:24.35,z:-7.9,r:.35,h:1.32}];
export const puzzleObstacles=[...puzzleMechanismObstacles,...puzzleRuinPosts.map(p=>[p.x,p.z,p.r])];
// First optional timed ground course. Sequential physical gate rings
// follow ordinary walkable terrain; gameplay owns timer/reward/save.
export const traversalTrial={x:2.4,z:29.5,r:1.55,duration:8,reward:12};
export const trialCheckpoints=[
  {x:7,z:26.8,r:1.28},{x:13.6,z:25.9,r:1.28},{x:19,z:30.1,r:1.28},{x:24,z:32,r:1.55},
];
export const trialPosts=[[2.4,31.65,.23],[24,34.15,.23]];
// Friendly optional observation stops in the west meadow. The
// interaction center is empty; each real narrow pole stands behind it.
export const observationPosts=[{x:-15,z:29,r:1.55},{x:-25,z:29,r:1.55}];
export const observationPoleObstacles=observationPosts.map(p=>[p.x,p.z-1.0,.21]);
export const observationTrail=[
  [-6.12,29.5],[-8.5,32.6],[-12.5,33.3],[-15,29],[-20,29.3],[-25,29],
];
// A sheltered southern return arc avoids walking back past the nearby
// spirit's usual approach. Both routes are ordinary shared ground.
export const observationReturnTrail=[
  [-25,29],[-20,32.4],[-16,34.2],[-11.8,34.2],[-8.5,32.6],[-6.12,29.5],
];
// A quiet inland grove away from the shrine and sentry arena. The
// weathered split elder tree and seedlings have actual obstacle bodies;
// the looping track follows the old undisturbed ground around them.
export const elderGrove={x:-11.7,z:-25.8,r:1.04};
export const elderSaplings=[{x:-9.75,z:-26.9,r:.29},{x:-14.8,z:-27.2,r:.27}];
export const elderGroveObstacles=[[elderGrove.x,elderGrove.z,elderGrove.r],...elderSaplings.map(p=>[p.x,p.z,p.r])];
export const elderGroveTrail=[[-13,-22],[-13.8,-23.6],[-13.95,-25.5],[-13.1,-28.2],[-11.3,-29.3],[-9.35,-28.65],[-7.1,-25.7],[-8.3,-23.2],[-10.2,-22],[-13,-22]];
// Deep woodland on the open north-west shoulder of the elder grove.
// Staggered canopy trees create real shaded layers, while the
// existing elder loop and northern arch approach stay open.
export const forestTrees=[
  {x:-16.4,z:-24.4,s:1.15,r:.42,kind:0},
  {x:-17.0,z:-28.65,s:1.21,r:.44,kind:1},
  {x:-17.25,z:-32.05,s:.95,r:.36,kind:0},
  {x:-14.65,z:-33.45,s:1.18,r:.43,kind:1},
  {x:-11.35,z:-34.30,s:1.25,r:.43,kind:0},
  {x:-8.85,z:-31.15,s:1.02,r:.36,kind:1},
  {x:-6.45,z:-28.05,s:.85,r:.31,kind:0},
  {x:-6.85,z:-22.35,s:1.04,r:.36,kind:1},
];
export const forestObstacles=forestTrees.map(p=>[p.x,p.z,p.r]);
export const forestTrail=[[-13.1,-28.2],[-13.9,-30.1],[-13.25,-31.6],[-12.25,-32.55],[-10.6,-32.0],[-10.55,-30.55],[-11.3,-29.3]];
// Two gentle woodland shortcuts link the old elder/forest loops to
// the north arch road. Keep mature trunks and existing ground intact;
// walkers choose either path or wander freely between the trees.
export const forestLinkNorth=[[-13.9,-30.1],[-14.05,-31.0],[-15.15,-31.05],[-16.35,-30.65],[-17.85,-30.35],[-18.8,-31.2]];
export const forestLinkSouth=[[-13.1,-28.2],[-14.2,-28.55],[-15.65,-28.3],[-16.35,-27.5],[-17.65,-27.15],[-18.55,-27.75],[-19.2,-28.5]];
// A small wind-flower sculpture sits in the open centre of the old
// forest loop. Only the pedestal has physical collision; its petals
// are an optional environmental landmark rather than a new objective.
export const forestWindFlower={x:-12.15,z:-30.3,r:.52};
export const forestWindFlowerObstacles=[[forestWindFlower.x,forestWindFlower.z,forestWindFlower.r]];
// Wind-pruned pines occupy the little westward slope beyond the
// existing cottage. A continuous hillside path offers a sheltered
// route to the sea and an open return loop, with no new level gate.
export const coastalPines=[
  {x:-34.85,z:-18.75,s:.88,r:.32,lean:.92},
  {x:-36.9,z:-18.15,s:1.04,r:.35,lean:1.08},
  {x:-38.9,z:-17.35,s:1.10,r:.38,lean:.94},
  {x:-40.55,z:-16.50,s:.93,r:.32,lean:1.15},
  {x:-39.8,z:-12.85,s:1.03,r:.35,lean:.92},
  {x:-36.9,z:-13.70,s:.99,r:.35,lean:1.13},
  {x:-34.88,z:-11.95,s:.85,r:.30,lean:.86},
];
export const coastalPineObstacles=coastalPines.map(p=>[p.x,p.z,p.r]);
export const coastalPineTrail=[[-27.6,-16.0],[-29.2,-17.1],[-32.15,-17.2],[-34.6,-16.9],[-36.5,-15.8],[-38.4,-15.1],[-40.5,-14.5],[-41.5,-14.15]];
export const coastalPineReturn=[[-41.5,-14.15],[-40.7,-12.1],[-38.3,-11.8],[-36.3,-12.15],[-34.05,-13.1],[-33.8,-15.5],[-34.6,-16.9]];
export const coastalPineVista={x:-41.5,z:-14.15};
// Natural weathered limestone needles on the seaward shoulder below
// the east ridge cottage. Independent solid rock bodies frame a real
// dry descent and a second contour back to the existing cove road.
export const limestoneNeedles=[
  {x:35.32,z:-24.88,r:.70,h:2.79,leanX:-.22,leanZ:.15},
  {x:37.70,z:-23.90,r:.71,h:2.18,leanX:.17,leanZ:-.16},
  {x:38.10,z:-26.60,r:.74,h:3.05,leanX:.23,leanZ:.14},
  {x:36.80,z:-29.30,r:.47,h:.96,leanX:-.07,leanZ:.08},
];
export const limestoneNeedleObstacles=limestoneNeedles.map(p=>[p.x,p.z,p.r]);
export const limestoneNeedleVista={x:36.90,z:-27.00};
export const limestoneNeedleTrail=[[35.25,-21.5],[35.8,-23.4],[36.55,-24.4],[36.68,-25.8],[36.9,-27.0]];
export const limestoneNeedleReturn=[[36.9,-27.0],[37.2,-27.6],[37.4,-27.6],[37.6,-27.7],[37.8,-27.8],[38.6,-27.8],[39.1,-27.6],[39.4,-26.9],[39.4,-26],[39.3,-25.5],[39,-24],[38.85,-22.7],[39,-21],[39.1,-20],[39.7,-19.5],[39.8,-18.6],[40.6,-17.9],[41,-17.3]];
// The northern heath is an open sea-facing slope, between the
// existing moss grotto and the trial grounds. Its two branching
// footpaths cross ordinary dry grass, with no gates or new collision.
export const northHeathTrail=[[20.6,-25.5],[21.5,-27.9],[21.75,-30.0],[22.75,-32.1],[22.35,-34.2],[21.75,-35.55]];
export const northHeathReturn=[[21.75,-35.55],[20.15,-35.1],[19.4,-33.5],[19.65,-31.0],[20.3,-29.3],[21.5,-27.9]];
export const northHeathVista={x:21.75,z:-35.55};
export function northHeathWeight(x:number,z:number){
  if(x<=18.2||x>=24.1||z<=-37.1||z>=-26)return 0;
  const q=Math.hypot((x-21.15+.09*(z+31.7))/2.94,(z+31.7)/5.5);
  const a=clamp((1-q)/.45);
  return a*a*(3-2*a);
}
// A naturally eroded stone bridge across a small inland pass. Two
// solid grounded rock feet flank the ordinary walkable ground. The
// overhanging span is scenery only, not a platform or an artificial gate.
export const windstonePass={x:-32.2,z:3.85,half:2.55};
export const windstoneFeet=[-1,1].map(side=>[windstonePass.x,windstonePass.z+side*windstonePass.half,1.20]);
export const windstoneTrail=[[-27.8,4.7],[-29.5,4.25],[-31,3.9],[-32.2,3.85],[-33.8,3.6],[-35.5,3.25]];
export const dryCreekRocks=[
  {x:27.5,z:-1.43,r:.51,h:.66},{x:29.25,z:2.9,r:.67,h:.91},
  {x:32.75,z:-.85,r:.60,h:.78},{x:34.22,z:3.34,r:.47,h:.59},
];
export const dryCreekObstacles=dryCreekRocks.map(p=>[p.x,p.z,p.r]);
export const southHollowRocks=[
  {x:5.75,z:40.45,r:.55,h:.70},{x:5.8,z:42.05,r:.67,h:.76},
  {x:11.00,z:40.65,r:.56,h:.68},{x:11.65,z:42.8,r:.62,h:.74},
];
export const southHollowObstacles=southHollowRocks.map(p=>[p.x,p.z,p.r]);
// A quiet coastal rest lookout on the dry south-west shoulder. A worn
// wind rose survives between three broken sandstone markers. The
// seaward opening is unblocked, and no new quest or elevated platform
// is attached to these old ruins.
export const seaRose={x:-23.8,z:34.8,r:1.55};
export const seaRoseApproach=[[-25,29],[-24,31.25],[-23.8,33],[-23.8,34.8]];
export const seaRoseStones=[
  {x:-25.32,z:34.32,r:.54,h:1.10},
  {x:-24.85,z:36.55,r:.46,h:.56},
  {x:-22.37,z:36.08,r:.51,h:.87},
];
export const seaRoseObstacles=seaRoseStones.map(p=>[p.x,p.z,p.r]);
// A sheltered inland mushroom glen is a distinct botanical landmark.
// Tall parasols have narrow physical stalks; little mushrooms are soft
// understory decoration. Their caps never become walkable platforms or
// wall-running surfaces. Existing terrain and the main routes are intact.
export const mushroomGlen={x:10.45,z:-9.75,rx:4.15,rz:3.85};
export const glenWalk=[[7.4,-12.8],[8.1,-10.65],[10.45,-9.75],[11.0,-7.15],[9.85,-5.70],[7.25,-5.55],[7.05,-8.60],[8.1,-10.65]];
export const glenMushrooms=[
  {x:9.0,z:-12.0,h:1.55,w:.95,r:.24,tone:0},
  {x:12.45,z:-11.8,h:1.82,w:1.10,r:.27,tone:1},
  {x:12.70,z:-8.00,h:1.43,w:.88,r:.23,tone:0},
  {x:8.20,z:-7.00,h:1.62,w:.93,r:.24,tone:2},
  {x:8.13,z:-12.04,h:.39,w:.32,r:0,tone:2},
  {x:9.53,z:-12.76,h:.48,w:.39,r:0,tone:1},
  {x:9.64,z:-11.58,h:.38,w:.28,r:0,tone:0},
  {x:11.54,z:-12.32,h:.54,w:.43,r:0,tone:0},
  {x:13.33,z:-11.44,h:.52,w:.40,r:0,tone:2},
  {x:12.04,z:-10.99,h:.37,w:.30,r:0,tone:1},
  {x:13.22,z:-7.20,h:.46,w:.35,r:0,tone:2},
  {x:12.11,z:-8.89,h:.41,w:.34,r:0,tone:0},
  {x:13.15,z:-8.93,h:.32,w:.26,r:0,tone:1},
  {x:7.54,z:-7.72,h:.45,w:.35,r:0,tone:0},
  {x:8.43,z:-6.37,h:.33,w:.24,r:0,tone:2},
  {x:8.72,z:-7.58,h:.46,w:.35,r:0,tone:1},
];
// Four low, wind-sculpted trees belong only to the new region, not
// the old seeded village. Their physical circles match visible trunks.
export const eastRangeTrees=[{x:57.6,z:-19.55,r:.31,s:.91},{x:61.5,z:-20.75,r:.35,s:1.04},{x:64.85,z:-24.25,r:.33,s:.98},{x:59.4,z:-32.05,r:.32,s:.94}];
export const eastRangeObstacles=eastRangeTrees.map(p=>[p.x,p.z,p.r]);
// Low stone outcrops sit away from both trails. Circles match the
// narrow physical base, with no phantom wall across the saddle.
export const northTerraceStones=[
 {x:59.0,z:-39.25,r:.72,h:1.55,seed:1},{x:64.3,z:-41.8,r:.93,h:2.25,seed:2},
 {x:64.8,z:-44.0,r:.83,h:1.92,seed:3},{x:61.0,z:-45.5,r:.76,h:1.50,seed:4},
 {x:56.2,z:-44.8,r:.82,h:1.70,seed:5},{x:58.3,z:-48.2,r:.65,h:1.32,seed:6},
];
export const northTerraceObstacles=northTerraceStones.map(p=>[p.x,p.z,p.r]);
// Golden-leaf trees grow on the open valley shoulders; old path,
 // flower hollow, collectibles and seeded pine stand remain unchanged.
export const westValleyTrees=[
 {x:-61.5,z:-18.5,s:1.04,r:.36},{x:-65.6,z:-14.6,s:1.18,r:.41},
 {x:-69.6,z:-20.9,s:1.32,r:.46},{x:-73.4,z:-21.9,s:1.22,r:.42},
 {x:-76.9,z:-25.8,s:.99,r:.35},{x:-72.5,z:-27.0,s:.94,r:.33},
 {x:-68.8,z:-27,s:.88,r:.31},{x:-64.3,z:-24,s:.94,r:.33},
 {x:-67.1,z:-8.0,s:.92,r:.32},{x:-71.6,z:-13.5,s:1.28,r:.44},
 {x:-75.5,z:-14.4,s:1.14,r:.40},{x:-78.8,z:-10.2,s:.88,r:.31},
 {x:-80.9,z:-17.1,s:.99,r:.35},{x:-76.0,z:-8.0,s:.92,r:.32},
];
export const westValleyObstacles=westValleyTrees.map(p=>[p.x,p.z,p.r]);
// A walk-in, open-sided wayfarer camp on the Amber Valley hillside.
 // The NPC and approach are deliberately outside the four roof posts,
 // seats and storage circles; no new platform or wall blocks the loop.
export const amberCamp={x:-69.8,z:-11.95,rx:1.55,rz:1.20};
export const amberCampTrail=[[-69.5,-17.5],[-69.5,-15],[-68.6,-13.5],[-67.65,-13.0]];
export const amberCampPosts=[
 [-70.5,-12.75,.15],[-68.65,-12.75,.15],[-71.0,-10.9,.15],[-68.65,-10.9,.15],
];
export const amberCampBench={x:-70.5,z:-11.1};
export const amberCampCrates=[{x:-71.05,z:-11.76,r:.33}];
export const amberCampFire={x:-67.8,z:-11.8,r:.48};
export const amberCampMast={x:-67.0,z:-12.25,r:.13};
export const amberCampObstacles=[
 ...amberCampPosts,
 ...amberCampCrates.map(p=>[p.x,p.z,p.r]),
 [amberCampBench.x-.36,amberCampBench.z,.28],[amberCampBench.x+.36,amberCampBench.z,.28],
 [amberCampFire.x,amberCampFire.z,amberCampFire.r],
 [amberCampMast.x,amberCampMast.z,amberCampMast.r],
];
// Pale chalk fins on the two outer shoulders of the lookout. No
// collision crosses either authored route.
export const amberCrestRocks=[
 {x:-76.0,z:-2.3,r:.69,h:1.55,seed:1},{x:-76.5,z:1.1,r:.89,h:2.05,seed:2},
 {x:-74.4,z:3.85,r:.62,h:1.05,seed:3},{x:-69.5,z:-2.6,r:.72,h:1.60,seed:4},
 {x:-69.55,z:2.25,r:.65,h:1.18,seed:5},
];
export const amberCrestObstacles=amberCrestRocks.map(p=>[p.x,p.z,p.r]);
// Five standing weathered stones frame an open, walkable courtyard.
// A broad southern and eastern opening keep both trails unobstructed.
export const northMoorStones=[
 {x:-28.7,z:-58.6,r:.58,h:2.17,seed:1},{x:-28.0,z:-60.6,r:.64,h:2.46,seed:2},
 {x:-26.0,z:-61.5,r:.69,h:2.90,seed:3},{x:-24.1,z:-60.9,r:.52,h:1.75,seed:4},
 {x:-27.7,z:-56.4,r:.37,h:1.16,seed:5},
];
export const northMoorObstacles=[...northMoorStones.map(p=>[p.x,p.z,p.r]),[northMoorSign.x,northMoorSign.z,northMoorSign.r]];
export const glenMushroomObstacles=glenMushrooms.filter(p=>p.r>0).map(p=>[p.x,p.z,p.r]);
export const obstacles = [
  ...trees.map(([x, z, s]) => [x, z, 0.35 * s]),
  ...mills.map(([x, z, s]) => [x, z, 2.1 * s]),
  ...cottagePlots.map(p => [p.x,p.z,cottageBlocker(p.r)]),
  ...shrinePosts,
  stationPost,
  ...nookObstacles,
  ...signObstacles,
  ...grottoObstacles,
  headlandObstacle,
  ...eastCoveObstacles,
  ...hubObstacles,
  ...hubInnObstacles,
  ...wayfarerObstacles,
  ...coastWindowObstacles,
  ...coastTerraceObstacles,
  ...northArchObstacles,
  ...satelliteObstacles,
  ...puzzleObstacles,
  ...trialPosts,
  ...observationPoleObstacles,
  ...travelObstacles,
  ...elderGroveObstacles,
  ...windstoneFeet,
  ...dryCreekObstacles,
  ...southHollowObstacles,
  ...forestObstacles,
  ...forestWindFlowerObstacles,
  ...coastalPineObstacles,
  ...limestoneNeedleObstacles,
  ...seaRoseObstacles,
  ...glenMushroomObstacles,
  ...eastRangeObstacles,
  ...northTerraceObstacles,
  ...westValleyObstacles,
  ...amberCampObstacles,
  ...amberCrestObstacles,
  ...northMoorObstacles,
];

// A distinct, reachable coastal lookout: the top surfaces are the same
// discs consumed by rendering, minimap, collision and camera avoidance.
// The original training route and crystal indexes are deliberately stable.
export const lookoutApproach = { x: 27.8, z: 24 };
export const lookoutPlatforms = [
  { x: 31, z: 25, y: 5.40, r: 1.65 },
  { x: 34.7, z: 27, y: 6.67, r: 1.75 },
  { x: 38.3, z: 28, y: 7.93, r: 2.45 },
];
// The mill ridge is a second traversal challenge: let the grounded
// updraft carry you above the far ledge, then use the glider to cross
// its broad gap. The landing is too far for an ordinary ground jump.
export const millLift = { x: -28, z: -20, r: 2.45, base: height(-28, -20) - .16, top: 15.4 };
export const ridgeLanding = { x: -39, z: -8, y: 12.0, r: 2.6 };
export const ridgeApproach = { x: -24, z: -17.8 };
// Shared rectangle for the wind-carved ruin. All four sides are solid,
 // with the southern side providing the traversal face. The landing disc
 // extends the actual roof at its east end.
export const windRuin = { minX: 13.6, maxX: 22.0, minZ: 34.2, maxZ: 35.4, baseY: 1.0, topY: 7.15 };
export const ruinApproach = { x: 14, z: 36.7 };
export const ruinLanding = { x: 22.9, z: 35.6, y: windRuin.topY, r: 1.65 };
// First reachable natural sky islet. Its flat grassy summit is the real
// walkable platform; tapered geology underneath has a deeper body.
export const skyIslet = { x:-35, z:-29, y:11.4, r:3.25 };
export const skyIsletDepth=3.15;
export const skyIsletProfile=[
  {r:1,d:0},{r:1,d:.24},{r:.94,d:.62},{r:.78,d:1.16},{r:.59,d:1.95},{r:.30,d:2.66},{r:.08,d:skyIsletDepth},
];
export function platformBodyDepth(p:{x:number;z:number;y:number;r:number}){
  return p===skyIslet?skyIsletDepth:1.25;
}
// Conservative circumradius of each tapered cross-section at the actor's
// head height. The irregular rock rings have a small vertical variation,
// so interpolate the deepest possible ring and retain a narrow margin.
const skyBodyBounds=skyIsletProfile.map((q,i)=>({
  d:i===0||i===skyIsletProfile.length-1?q.d:q.d+.035+.048*i,
  r:Math.min(skyIslet.r,q.r*skyIslet.r+(i<2?0:.14*q.d/skyIsletDepth)*1.17),
}));
export function platformBodyRadius(p:{x:number;z:number;y:number;r:number},topY:number){
  if(p!==skyIslet)return p.r;
  const depth=clamp(p.y-topY,0,skyIsletDepth),bounds=skyBodyBounds;
  for(let i=1;i<bounds.length;i++)if(depth<=bounds[i].d){
    const a=bounds[i-1],b=bounds[i],t=clamp((depth-a.d)/(b.d-a.d));
    return a.r+(b.r-a.r)*t;
  }
  return bounds[bounds.length-1].r;
}
// A small skyward route near the spawn. Top surfaces are shared by physics and renderer.
export const platforms = [
  { x: 3, z: 15, y: 5.25, r: 1.65 },
  { x: 3, z: 10, y: 6.55, r: 1.65 },
  { x: 3, z: 4, y: 7.85, r: 1.9 },
  { x: 3, z: -5, y: 13.6, r: 2.0 },
  { x: 3, z: -13, y: 14.4, r: 2.2 },
  ...lookoutPlatforms, ridgeLanding, ruinLanding, skyIslet,
];
export const currents = [{ x: 3, z: 4, r: 2.1, base: 7.75, top: 16.3 }, millLift, satelliteLift];
export const skyGems = [1, 3, 4].map(i => platforms[i]);
export const lookoutCrystal = lookoutPlatforms[lookoutPlatforms.length - 1];
export const crystalPositions = [
  ...gems.map(([x, z]) => ({ x, z, y: height(x, z) + 1.08 })),
  ...skyGems.map(p => ({ x: p.x, z: p.z, y: p.y + 1.08 })),
  { x: lookoutCrystal.x, z: lookoutCrystal.z, y: lookoutCrystal.y + 1.08 },
  { x: ridgeLanding.x, z: ridgeLanding.z, y: ridgeLanding.y + 1.08 },
  { x: ruinLanding.x, z: ruinLanding.z, y: ruinLanding.y + 1.08 },
  mossGrotto,
  { x:skyIslet.x,z:skyIslet.z,y:skyIslet.y+1.08 },
  satelliteCrystal,
  puzzleReward,
  travelCrystal,
];
// Northern optional encounter; outside the hub and mandatory shrine.
// The center and circular turf are clear of new collision geometry.
export const sentryArena={x:-2,z:-36,r:6};
// Shared authored challenge placement. Mechanics owns all interaction;
// the scenery mirrors these coordinates with unraised decorative stone.
export const combatTrialSite={x:12,z:-33,r:6.5,startX:12,startZ:-30.8,startRadius:1.75};
export const enemySpawns = [
  [-6, 10], [10, 4], [-9, -6], [13, 19], [21, 10], [-12, 27], [sentryArena.x,sentryArena.z],
];
