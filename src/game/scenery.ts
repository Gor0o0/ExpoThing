import { Mesh, Point, TAU, mix, clamp } from './mesh';
import { height, trees, houses, mills, obstacles, pathX, lookoutPlatforms, lookoutApproach, lookoutCrystal, millLift, ridgeApproach, ridgeLanding, windRuin, ruinLanding, ruinWallLaunch, ruinApproachLift, mainShrine, shrinePosts, windStation, stationLift, stationPost, stationRotorPivot, restNook, nookPosts, nookStools, nookPlanters, nookObstacles, windTrail, trailSigns, signObstacles, mossGrotto, grottoEntrance, grottoRocks, grottoObstacles, baseHeight, headlandLift, headlandTrail, eastHeadland, headlandCairn, headlandObstacle, skyIslet, skyIsletDepth, skyIsletProfile, hubPlaza, hubApproach, hubGates, hubPlanters, hubObstacles, coastRavineLift, coastRavineTrail, coastWindow, coastWindowStones, coastWindowObstacles, oceanIslet, satelliteLift, satelliteTrees, satelliteObstacles, windPuzzle, puzzleMechanisms, puzzleReward, puzzleApproaches, puzzleRuinPosts, puzzleObstacles, traversalTrial, trialCheckpoints, trialPosts, observationPosts, observationPoleObstacles, observationTrail, observationReturnTrail, travelIslet, hubTravelGate, isletTravelGate, travelCrystal, travelTrees, travelObstacles, sentryArena, wayfarerShelter, wayfarerPosts, wayfarerBenches, wayfarerObstacles } from './island';
import { archipelago } from './landscape';

function randomStream() {
  let seed = 672;
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}


// Mosaics and waymarks are low-profile surface decorations, not extra
// geometry masquerading as walkable ledges. The top plane follows the very
// same platform data rendered by windPlatforms and used by Game.move.
export function lookoutMarkers() {
  const m = new Mesh();
  const colors = [0x4d8186, 0xeee4be, 0xf0bf68, 0x2d6878];
  for (const [i, p] of lookoutPlatforms.entries()) {
    const final = p === lookoutCrystal;
    const at = (a: number, r: number, dy = .037): Point => [
      p.x + Math.cos(a) * r * p.r, p.y + dy, p.z + Math.sin(a) * r * p.r,
    ];
    // Gold segmented compass bezel, resting inside the original platform
    // top, leaving a broad clear rim for arrivals and departures.
    for (let k = 0; k < 32; k++) {
      const a = k * TAU / 32, b = a + TAU / 32 - .032;
      m.quad(at(a, .66), at(b, .66), at(b, .72), at(a, .72), colors[k % 4 === 0 ? 2 : 0]);
    }
    const a = i < lookoutPlatforms.length - 1
      ? Math.atan2(lookoutPlatforms[i + 1].z - p.z, lookoutPlatforms[i + 1].x - p.x)
      : Math.atan2(p.z - lookoutPlatforms[1].z, p.x - lookoutPlatforms[1].x);
    const center: Point = [p.x, p.y + .038, p.z];
    for (let k = 0; k < (final ? 8 : 4); k++) {
      const t = a + k * TAU / (final ? 8 : 4), length = k === 0 ? .57 : k % 2 === 0 ? .47 : .28;
      m.tri(center, at(t - .64, .16), at(t, length), colors[k === 0 ? 2 : 1]);
      m.tri(center, at(t, length), at(t + .64, .16), colors[3]);
    }
    // A flat central inlay remains visible after the crystal is collected.
    for (let k = 0; k < 16; k++) {
      const a = k * TAU / 16, b = (k + 1) * TAU / 16;
      m.tri([p.x, p.y + .047, p.z], at(a, .108, .047), at(b, .108, .047), colors[2]);
    }
  }
  // Three pale stone arrowheads across the meadow guide players to the
  // first stepping disc. Vertex height matches the unmodified terrain.
  const approach = lookoutApproach, first = lookoutPlatforms[0];
  const yaw = Math.atan2(first.z - approach.z, first.x - approach.x);
  for (let k = 0; k < 3; k++) {
    const x = approach.x - (2-k) * .81 * Math.cos(yaw);
    const z = approach.z - (2-k) * .81 * Math.sin(yaw);
    const point = (u: number, v: number): Point => {
      const X = x + Math.cos(yaw) * u - Math.sin(yaw) * v;
      const Z = z + Math.sin(yaw) * u + Math.cos(yaw) * v;
      return [X, height(X, Z) + .075, Z];
    };
    m.tri(point(.28, 0), point(-.27, -.37), point(-.09, 0), colors[1], colors[1], colors[0]);
    m.tri(point(.28, 0), point(-.09, 0), point(-.27, .37), colors[1], colors[0], colors[1]);
  }
  return m;
}

// Windmill ridge ascent. A buried stone ring marks the true lift volume;
// separate curved stream motifs gently point upward and onward to the
// landing disc. Every surface decal is flush with terrain or platform.
export function ridgeMarkers() {
  const m = new Mesh();
  const c = millLift, p = ridgeLanding;
  const terrainAt = (a: number, r: number): Point => {
    const x = c.x + Math.cos(a)*r, z = c.z + Math.sin(a)*r;
    return [x, height(x, z) + .09, z];
  };
  for (let k=0;k<64;k++) {
    const a=k*TAU/64,b=(k+1)*TAU/64;
    m.quad(terrainAt(a,c.r*.83),terrainAt(b,c.r*.83),terrainAt(b,c.r*1.04),terrainAt(a,c.r*1.04),
      0x879a91,0xdec99d);
    m.quad(terrainAt(a,c.r*.67),terrainAt(b,c.r*.67),terrainAt(b,c.r*.76),terrainAt(a,c.r*.76),
      0x457f84,0x85c7bd);
    if(k%8<3) m.quad(terrainAt(a,c.r*.86),terrainAt(b,c.r*.86),terrainAt(b,c.r*.96),terrainAt(a,c.r*.96),
      0xe7d5a5,0xf5ebce);
  }
  const rotation=Math.atan2(p.z-c.z,p.x-c.x);
  // Three stylized gusts echo the animated rising wind, drawn on the
  // ground as a single spiral-like motif instead of more stepping discs.
  for(let k=0;k<3;k++){
    const a=rotation+k*TAU/3;
    for(let i=0;i<18;i++){
      const u=i/18,v=(i+1)/18;
      const radius=(t:number)=>c.r*(.23+.40*t);
      const width=(t:number)=>.13*Math.sin(Math.PI*t)+.014;
      m.quad(terrainAt(a+u*1.12,radius(u)-width(u)),terrainAt(a+v*1.12,radius(v)-width(v)),
        terrainAt(a+v*1.12,radius(v)+width(v)),terrainAt(a+u*1.12,radius(u)+width(u)),
        0xcee0bf,0x6bb2a8);
    }
  }
  // An ivory wingspan points back toward the lift; the center of the
  // platform stays flat, broad and free for the glider to descend onto.
  const forward=rotation+Math.PI;
  const onPad=(u:number,v:number,dy=.041):Point=>[
    p.x+p.r*(Math.cos(forward)*u-Math.sin(forward)*v),
    p.y+dy,
    p.z+p.r*(Math.sin(forward)*u+Math.cos(forward)*v)
  ];
  for(const s of [-1,1]){
    for(let i=0;i<8;i++){
      const u=i/8,v=(i+1)/8;
      const wing=(t:number,edge:number)=>onPad(.21-.59*t*t+.13*edge*(1-t),s*(.12+.65*t));
      m.quad(wing(u,0),wing(v,0),wing(v,1),wing(u,1),0xffeac3,0xe6cc89);
      m.quad(onPad(-.10-.25*u,s*(.12+.65*u)),onPad(-.10-.25*v,s*(.12+.65*v)),wing(v,0),wing(u,0),0x579b9b);
    }
  }
  for(let k=0;k<40;k++){
    const a=k*TAU/40,b=a+TAU/40-.012;
    const ring=(t:number,r:number)=>onPad(Math.cos(t)*r,Math.sin(t)*r);
    m.quad(ring(a,.76),ring(b,.76),ring(b,.82),ring(a,.82),k%5===0?0xeed4a0:0x567c84);
  }
  m.tri(onPad(.45,0),onPad(.02,-.14),onPad(-.28,0),0xf5e2ad,0xe5bd73,0x537a83);
  m.tri(onPad(.45,0),onPad(-.28,0),onPad(.02,.14),0xf5e2ad,0x537a83,0x69b7ad);
  return m;
}

// A sandstone ruin with contiguous collision planes. Weathering is baked
// into the surface, and the carved gusts are thin inlays, not ledges.
export function windRuinMesh() {
  const m=new Mesh(), w=windRuin;
  const L=w.maxX-w.minX, H=w.topY-w.baseY, D=w.maxZ-w.minZ;
  const stone=0x9ca49a, light=0xd6c6a5, shade=0x647b80, chalk=0xe7d9bb, teal=0x477f87;
  const p=(u:number,v:number,z:number):Point=>[w.minX+u*L,w.baseY+v*H,z];
  // Continuous masonry, staggered joints and weathered warm strata on both
  // broad faces. All apparent joints are flush; the actual body is solid.
  for(const z of [w.minZ,w.maxZ]){
    for(let row=0;row<8;row++){
      const n=7, y0=row/8,y1=(row+1)/8;
      const ends=[0,...Array.from({length:n-1},(_,i)=>(i+1+(row%2?.38:-.22))/n),1];
      for(let i=1;i<ends.length;i++){
        const a=ends[i-1],b=ends[i];
        const c=mix(z===w.maxZ?stone:shade,light,clamp(.17+.37*Math.sin(row*1.7+i*2.9)+.25*y1));
        m.quad(p(a,y0,z),p(b,y0,z),p(b,y1,z),p(a,y1,z),c,mix(c,light,.12));
        const zz=z+(z===w.maxZ?.006:-.006), e=.012;
        m.quad(p(a,y0,zz),p(b,y0,zz),p(b,y0+e,zz),p(a,y0+e,zz),shade);
        if(i>1)m.quad(p(a,y0,zz),p(a+.004,y0,zz),p(a+.004,y1,zz),p(a,y1,zz),shade);
      }
    }
  }
  for(const x of [w.minX,w.maxX]){
    for(let row=0;row<8;row++){
      const y=w.baseY+row*H/8,Y=y+H/8;
      m.quad([x,y,w.minZ],[x,y,w.maxZ],[x,Y,w.maxZ],[x,Y,w.minZ],mix(stone,shade,.36+.17*Math.sin(row*2)),stone);
    }
  }
  const top=(u:number,v:number,y=w.topY):Point=>[w.minX+u*L,y,w.minZ+v*D];
  for(let i=0;i<14;i++){
    const a=i/14,b=(i+1)/14;
    m.quad(top(a,0),top(b,0),top(b,1),top(a,1),mix(stone,light,.45+.25*Math.sin(i*2.2)),chalk);
    m.quad(top(a,.10,w.topY+.009),top(b,.10,w.topY+.009),top(b,.19,w.topY+.009),top(a,.19,w.topY+.009),teal);
    m.quad(top(a,.81,w.topY+.009),top(b,.81,w.topY+.009),top(b,.9,w.topY+.009),top(a,.9,w.topY+.009),teal);
  }
  // Strong silhouette accents at the cap, fluted end pilasters painted
  // into the wall. The two slim borders are still the exact collision face.
  for(const z of [w.minZ-.012,w.maxZ+.012]){
    for(const [a,b] of [[0,.047],[.953,1]])m.quad(p(a,0,z),p(b,0,z),p(b,1,z),p(a,1,z),light,chalk);
    m.quad(p(0,.92,z),p(1,.92,z),p(1,1,z),p(0,1,z),shade,light);
    m.quad(p(.04,.937,z+.001),p(.96,.937,z+.001),p(.96,.956,z+.001),p(.04,.956,z+.001),teal);
  }
  // Four horizontal windswell ribbons carved into the true south face.
  // They mark a tangential run lane; they do not imply vertical climbing.
  for(let j=0;j<4;j++)for(let i=0;i<50;i++){
    const a=i/50,b=(i+1)/50;
    const at=(t:number,s:number):Point=>{
      const u=.085+.82*t;
      const y=.74+.016*Math.sin(t*7.2+j*.64)+(j-1.5)*.043;
      const h=.013+.008*Math.sin(Math.PI*t);
      return p(u,y+s*h,w.maxZ+.024+j*.001);
    };
    m.quad(at(a,-1),at(b,-1),at(b,1),at(a,1),j%2?teal:chalk,j%2?0x569b99:light);
  }
  // Horizontal chevrons along the lane; one small upward glyph at the
  // end cues a deliberate wall-jump, not a rising wallrun.
  const z=w.maxZ+.033;
  for(const u of [.17,.39,.61,.80]){
    const v=.74;
    m.tri(p(u-.027,v-.045,z),p(u+.018,v,z),p(u-.027,v+.045,z),teal,chalk,teal);
  }
  m.tri(p(.864,.78,z),p(.895,.86,z),p(.926,.78,z),teal,chalk,teal);
  m.quad(p(.886,.74,z),p(.904,.74,z),p(.904,.80,z),p(.886,.80,z),teal,light);
  return m;
}

export function ruinMarkers() {
  const m=new Mesh(),p=ruinLanding,c=ruinWallLaunch;
  const at=(a:number,r:number):Point=>[p.x+Math.cos(a)*r,p.y+.043,p.z+Math.sin(a)*r];
  for(let i=0;i<40;i++){
    const a=i*TAU/40,b=(i+1)*TAU/40-.012;
    m.quad(at(a,p.r*.64),at(b,p.r*.64),at(b,p.r*.76),at(a,p.r*.76),i%5===0?0xeed4a0:0x527f85);
  }
  for(let i=0;i<3;i++){
    const z=c.z+i*.6;
    const q=(x:number,Z:number):Point=>[x,height(x,Z)+.08,Z];
    m.tri(q(c.x,z-.24),q(c.x-.34,z+.23),q(c.x,z+.08),0xf0dfbb,0xacc5ac,0x527f85);
    m.tri(q(c.x,z-.24),q(c.x,z+.08),q(c.x+.34,z+.23),0xf0dfbb,0x527f85,0xacc5ac);
  }
  return m;
}

// A small open wind gate, with a circular arch and an unobstructed
// interaction area. Columns share the real obstacle data. All ornament is
// above head height or flush with the ground, and mesh is baked once.
export function windShrine() {
  const m=new Mesh(), {x,z}=mainShrine;
  const stone=0xb7b9a2, shade=0x657980, ivory=0xf0dfb9, gold=0xcda15e, teal=0x468f91;
  const y=Math.max(...shrinePosts.map(([X,Z])=>height(X,Z)))+2.62;
  for(const [X,Z,r] of shrinePosts){
    const ground=height(X,Z);
    m.tube([X,ground-.29,Z],[X,ground+.17,Z],r,r,shade,12);
    m.tube([X,ground+.12,Z],[X,ground+.43,Z],r,r*.81,ivory,12);
    m.tube([X,ground+.40,Z],[X,y-.27,Z],r*.78,r*.78,stone,10,shade);
    for(const a of [.57,1.28,1.96]){
      const Y=ground+a;
      if(Y<y-.30)m.tube([X,Y,Z],[X,Y+.085,Z],r*.805,r*.805,a===1.28?teal:shade,12);
    }
    m.tube([X,y-.33,Z],[X,y-.06,Z],r*.80,r,ivory,12,shade);
    m.tube([X,y-.06,Z],[X,y+.10,Z],r,r,gold,12,shade);
    // Turquoise diamond inset on the front-facing column.
    const F=Z+r*.79+.012, Y=(ground+y)*.5;
    m.tri([X-.19,Y,F],[X,Y+.34,F],[X+.19,Y,F],teal,0x9fe0c6,teal);
    m.tri([X-.19,Y,F],[X+.19,Y,F],[X,Y-.34,F],teal,0x9fe0c6,shade);
  }
  const centerZ=z-.75;
  // Radial voussoirs build a coherent arch ring with depth. The underside
  // is above Lissa's head from either direction. A tiered cap crowns it.
  const R=2.23, inner=R-.39, outer=R+.39;
  const at=(a:number,r:number,d:number):Point=>[x+Math.cos(a)*r,y+Math.sin(a)*r,centerZ+d];
  for(let i=0;i<24;i++){
    const a=i*Math.PI/24,b=(i+1)*Math.PI/24, c=mix(stone,ivory,.40+.27*Math.sin(i*2.7));
    const front=.45,back=-.45;
    m.quad(at(a,inner,front),at(b,inner,front),at(b,outer,front),at(a,outer,front),c,ivory);
    m.quad(at(a,outer,back),at(b,outer,back),at(b,inner,back),at(a,inner,back),shade,stone);
    m.quad(at(a,outer,front),at(b,outer,front),at(b,outer,back),at(a,outer,back),c,shade);
    m.quad(at(a,inner,back),at(b,inner,back),at(b,inner,front),at(a,inner,front),shade,c);
    for(const d of [front+.009,back-.009])m.quad(at(a,R-.10,d),at(b,R-.10,d),at(b,R+.085,d),at(a,R+.085,d),teal,0x73bcad);
    if(i%3===0){
      const t=a+.02;
      m.quad(at(a,inner,front+.014),at(t,inner,front+.014),at(t,outer,front+.014),at(a,outer,front+.014),gold);
    }
  }
  // An original compass jewel suspended at the keystone, entirely above
  // the traversal space. It is decorative, not a removable crystal.
  const C:Point=[x,y+outer+.28,centerZ], A:Point=[x,C[1]+.63,centerZ], B:Point=[x,C[1]-.49,centerZ];
  const rim:Point[]=[[x-.45,C[1],centerZ],[x,C[1],centerZ+.31],[x+.45,C[1],centerZ],[x,C[1],centerZ-.31]];
  for(let i=0;i<4;i++){const a=rim[i],b=rim[(i+1)%4];m.tri(a,b,A,teal,ivory,gold);m.tri(b,a,B,shade,0x83bcb3,teal);}
  return m;
}

export function shrineMarkers(){
  const m=new Mesh(),{x,z,r}=mainShrine;
  const point=(a:number,R:number):Point=>{
    const X=x+Math.cos(a)*R,Z=z+Math.sin(a)*R;
    return [X,height(X,Z)+.08,Z];
  };
  for(let i=0;i<64;i++){
    const a=i*TAU/64,b=(i+1)*TAU/64;
    m.quad(point(a,r*.79),point(b,r*.79),point(b,r*.91),point(a,r*.91),0x6a9794,0xcac1a1);
    if(i%8<3)m.quad(point(a,r*.60),point(b,r*.60),point(b,r*.70),point(a,r*.70),0xd8bc80,0xe5d6b3);
  }
  const center:Point=[x,height(x,z)+.08,z];
  for(let i=0;i<8;i++){
    const a=i*TAU/8, length=i%2===0?.56:.35;
    m.tri(center,point(a-.48,r*.15),point(a,r*length),0xeeddb6,0xcbb78c,0x91c3b4);
    m.tri(center,point(a,r*length),point(a+.48,r*.15),0x527f85,0x89b2a6,0x527f85);
  }
  return m;
}

// A small hand-built wind turbine. Its solid pedestal is synchronized
// with obstacle collision; the rotor is its own local XY mesh, rotating
// about stationRotorPivot, and is intentionally not baked into village().
export function stationFrame() {
  const m=new Mesh(),[x,z,r]=stationPost,y=height(x,z),Y=stationRotorPivot[1];
  m.tube([x,y-.25,z],[x,y+.20,z],r,r,0x899e96,12,0x526d74);
  m.tube([x,y+.20,z],[x,y+.47,z],r,r*.75,0xe3ceaa,12,0x8e8879);
  m.tube([x,y+.44,z],[x,Y-.29,z],r*.72,r*.52,0xc0ad8e,10,0x697b7d);
  for(const a of [.62,1.30,1.97]){
    m.tube([x,y+a,z],[x,y+a+.12,z],r*.70,r*.70,0x4b8e8d,10,0x446e7b);
  }
  m.ball(x,Y-.05,z,.39,.39,.36,0xc8b995,0x627f80,12,6);
  m.tube([x,Y,z-.13],[x,Y,stationRotorPivot[2]+.07],.18,.18,0xa98b50,10,0x6a6e69);
  // Side pipes remain within the solid pedestal footprint.
  for(const s of [-1,1]){
    m.tube([x+s*.21,y+.52,z-.18],[x+s*.21,Y-.36,z-.18],.055,.052,0xb18b55,6);
  }
  return m;
}

export function stationRotor(){
  const m=new Mesh(), ivory=0xf5dfb2, jade=0x5ea99d, bronze=0xc39c5f;
  const at=(a:number,r:number,d:number):Point=>[Math.cos(a)*r,Math.sin(a)*r,d];
  for(let i=0;i<48;i++){
    const a=i*TAU/48,b=(i+1)*TAU/48;
    m.quad(at(a,1.02,.054),at(b,1.02,.054),at(b,1.13,.054),at(a,1.13,.054),bronze,ivory);
    m.quad(at(a,1.13,-.054),at(b,1.13,-.054),at(b,1.02,-.054),at(a,1.02,-.054),0x6f8581,bronze);
    m.quad(at(a,1.13,.054),at(b,1.13,.054),at(b,1.13,-.054),at(a,1.13,-.054),bronze,0x738780);
    m.quad(at(a,1.02,-.054),at(b,1.02,-.054),at(b,1.02,.054),at(a,1.02,.054),0x7d8f81,ivory);
  }
  for(let j=0;j<5;j++){
    const phase=j*TAU/5;
    for(let i=0;i<8;i++){
      const u=i/8,v=(i+1)/8;
      const sail=(t:number,s:number):Point=>{
        const a=phase+.48*t+.32*s*Math.sin(Math.PI*t);
        return at(a,.19+.86*t,(.035+.035*Math.sin(Math.PI*t))*s);
      };
      m.quad(sail(u,-1),sail(v,-1),sail(v,1),sail(u,1),j%2?ivory:jade,j%2?0xd4c19b:0x9bd2ba);
    }
    m.tube(at(phase,.16,0),at(phase+.48,1.05,0),.035,.030,bronze,6);
  }
  m.tube([0,0,-.077],[0,0,.077],.23,.23,bronze,14,0x687d79);
  m.ball(0,0,.071,.12,.12,.035,0x98b9a2,0x678881,8,4);
  return m;
}

export function stationMarkers(){
  const m=new Mesh(),c=stationLift;
  const at=(a:number,r:number):Point=>{
    const x=c.x+Math.cos(a)*r,z=c.z+Math.sin(a)*r;
    return [x,height(x,z)+.086,z];
  };
  // Bronze intake collar and three stationary gust glyphs represent the
  // lift while dormant. Its moving currents will be drawn by gameplay.
  for(let i=0;i<56;i++){
    const a=i*TAU/56,b=(i+1)*TAU/56;
    m.quad(at(a,c.r*.83),at(b,c.r*.83),at(b,c.r),at(a,c.r),0xa48f70,0xe4cfa2);
    if(i%7<3)m.quad(at(a,c.r*.64),at(b,c.r*.64),at(b,c.r*.75),at(a,c.r*.75),0x598f88,0x9cbd9b);
  }
  for(let j=0;j<3;j++)for(let i=0;i<16;i++){
    const f=i/16,g=(i+1)/16,p=j*TAU/3,r=(t:number)=>c.r*(.14+.43*t),w=(t:number)=>.036+.088*Math.sin(Math.PI*t);
    m.quad(at(p+f*1.1,r(f)-w(f)),at(p+g*1.1,r(g)-w(g)),at(p+g*1.1,r(g)+w(g)),at(p+f*1.1,r(f)+w(f)),0x557c7e,0xd4d8b3);
  }
  return m;
}

// A modest village gathering nook: open fabric shelter over a woven
// stone carpet, two round stools and flower pots. No invented services
// or occupants, just a usable location with a clear central footpath.
export function restPavilion(){
  const m=new Mesh(), {x,z}=restNook;
  const wood=0xb4804b, dark=0x775548, ivory=0xf5dfb1, teal=0x5ca8a3, gold=0xc9a76e;
  const roof=Math.max(...nookPosts.map(([X,Z])=>height(X,Z)))+2.62;
  for(const [X,Z,r] of nookPosts){
    const y=height(X,Z);
    m.tube([X,y-.14,Z],[X,y+.22,Z],r,r,0x939b8c,8,0x6d7f79);
    m.tube([X,y+.18,Z],[X,roof,Z],r*.85,r*.85,wood,8,dark);
    m.tube([X,y+.42,Z],[X,y+.52,Z],r,r,gold,8,dark);
    m.tube([X,roof-.23,Z],[X,roof-.12,Z],r,r,teal,8,0x36777e);
  }
  for(const a of [-1,1]){
    m.tube([x-2.24,roof-.10,z+a*1.63],[x+2.24,roof-.10,z+a*1.63],.105,.105,wood,8,dark);
    m.tube([x+a*2.13,roof-.10,z-1.74],[x+a*2.13,roof-.10,z+1.74],.09,.09,wood,8,dark);
  }
  // Arched fabric follows a gentle ridge. Alternating woven panels cast
  // a recognizable checked rhythm without transparent textures.
  const cloth=(u:number,v:number):Point=>[
    x+u*2.43,
    roof+.43*(1-v*v)-.09*Math.cos(u*TAU*1.25)*(1-v*v)+.07*Math.cos(v*TAU),
    z+v*1.88
  ];
  for(let i=0;i<16;i++){
    const u=-1+i/8,U=u+.125;
    for(let j=0;j<12;j++){
      const v=-1+j/6,V=v+1/6;
      const c=i===0||i===15?gold:i%4===0||i%4===3?ivory:teal;
      m.quad(cloth(u,v),cloth(U,v),cloth(U,V),cloth(u,V),mix(c,0xc3b087,.08*Math.abs(v)),c);
    }
    for(const v of [-1,1]){
      const a=cloth(u,v),b=cloth(U,v);
      m.tube(a,b,.034,.034,gold,5,dark);
      // Short scalloped hem, wholly above the standing actor.
      m.tri(a,b,[(a[0]+b[0])/2,Math.min(a[1],b[1])-.16,a[2]],i%2?ivory:teal);
    }
  }
  for(const u of [-.68,0,.68])for(const v of [-1,1]){
    const a=cloth(u,v);
    m.tube(a,[a[0],a[1]-.37,a[2]],.012,.012,dark,5,dark);
    m.ball(a[0],a[1]-.43,a[2],.085,.10,.085,0xffd68c,0xa96d3d,7,4);
  }
  for(const [X,Z,r] of nookStools){
    const y=height(X,Z);
    m.tube([X,y-.10,Z],[X,y+.42,Z],r*.53,r*.72,wood,8,dark);
    m.tube([X,y+.39,Z],[X,y+.49,Z],r,r,0xe6be83,12,wood);
    m.ball(X,y+.51,Z,r*.88,.09,r*.88,teal,0x437a80,12,5);
    m.tube([X,y+.09,Z],[X,y+.16,Z],r*.72,r*.70,0xb48d5b,10,dark);
  }
  for(const [X,Z,r] of nookPlanters){
    const y=height(X,Z);
    m.tube([X,y-.07,Z],[X,y+.48,Z],r*.63,r,0xd18c60,10,0x996953);
    m.tube([X,y+.43,Z],[X,y+.52,Z],r,r,0xe3b48a,12,0xb27755);
    m.tube([X,y+.48,Z],[X,y+.52,Z],r*.83,r*.83,0x83684f,12,dark);
    for(let i=0;i<5;i++){
      const a=i*TAU/5,h=.20+.11*Math.sin(i*2.4),dx=.17*Math.cos(a),dz=.17*Math.sin(a);
      m.tube([X,y+.5,Z],[X+dx,y+.58+h,Z+dz],.023,.013,0x5e9e63,5);
      m.ball(X+dx,y+.58+h,Z+dz,.10,.08,.10,i%2?0xf9df9e:0xe9a1a1,0xc47e85,7,4);
    }
  }
  return m;
}

export function nookCarpet(){
  const m=new Mesh(),{x,z}=restNook;
  const at=(u:number,v:number):Point=>{
    const X=x+u,Z=z+v;
    return [X,height(X,Z)+.08,Z];
  };
  // Small tessellated stepping stones hug the original slope, preserving
  // actual walkable terrain instead of introducing a false raised deck.
  for(let i=-4;i<=4;i++)for(let j=-3;j<=3;j++){
    const u=i*.51,v=j*.48;
    const c=(i+j)%2?0xd4cca8:0xe2d6b5;
    m.quad(at(u-.23,v-.21),at(u+.23,v-.21),at(u+.23,v+.21),at(u-.23,v+.21),c,mix(c,0xbbaf8e,.17));
  }
  for(let j=0;j<4;j++){
    const v=1.86+j*.48;
    m.quad(at(-.48,v),at(.48,v),at(.37,v+.34),at(-.37,v+.34),0xd8c6a0,0xe8d8ae);
  }
  return m;
}
// Well-worn trail in the terrain palette, following the same authored
// centerline used by traversal tests. Rounded joins blend into the meadow.
// A little secret in the coastal ridge. Each genuinely solid boulder
// has an authored physical radius; organic facets share ring seams rather
// than overlapping primitive rocks. Moss, leaves and flowers are cosmetic.
export function mossGrottoMesh(){
  const m=new Mesh();
  for(const [index,p] of grottoRocks.entries()){
    const y=height(p.x,p.z),phase=index*1.7,n=12;
    const rings=[[-.42,1],[.18,.99],[.42,.91],[.69,.75],[.89,.58],[.99,.23]];
    const at=(a:number,heightFactor:number,rad:number):Point=>{
      const angular=1-.075*(1+Math.sin(a*3+phase))-.04*(1+Math.cos(a*5-phase));
      const sway=heightFactor*.09*p.r;
      return [p.x+Math.cos(a)*p.r*rad*angular+sway*Math.sin(phase),y+p.h*heightFactor,
        p.z+Math.sin(a)*p.r*rad*angular+sway*Math.cos(phase)];
    };
    let last:Point[]=[];
    for(const [row,[h,r]] of rings.entries()){
      const pts=Array.from({length:n+1},(_,i)=>at(i*TAU/n,h,r));
      if(row)for(let i=1;i<=n;i++){
        const a=i*TAU/n,lit=clamp(.53-.32*Math.cos(a)+.21*Math.sin(a)+.1*Math.sin(i*2.7+phase));
        const base=row>=4?mix(0x5e9872,0xa7c17f,lit):mix(0x657981,0xc0bda5,lit);
        const upper=row===3?mix(base,0x679875,.38):row>=4?mix(base,0xb6cc82,.21):base;
        m.quad(last[i-1],last[i],pts[i],pts[i-1],mix(base,0x566d79,.23),upper);
      }
      last=pts;
    }
    const crown:Point=[p.x+.05*Math.sin(phase),y+p.h*1.015,p.z+.05*Math.cos(phase)];
    for(let i=1;i<=n;i++)m.tri(last[i-1],last[i],crown,0x6da27b,0x94bb76,0xb3cc85);
    // Moss drapery follows the rock's outside silhouette. Leaves remain
    // short, never hiding the entire path or implying a walkable ledge.
    for(let i=0;i<6;i++){
      const a=i*TAU/6+phase,rad=.53;
      const A=at(a,.87,rad),B=at(a+.14,.71,.67);
      m.quad([A[0]-.055,A[1],A[2]],[A[0]+.055,A[1],A[2]],[B[0]+.021,B[1],B[2]],[B[0]-.021,B[1],B[2]],0x447f62,0x81b56d);
      for(let j=0;j<3;j++){
        const t=(j+.2)/3,P:Point=[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t,A[2]+(B[2]-A[2])*t];
        const s=j%2?1:-1;
        m.tri(P,[P[0]+.22*s*Math.cos(a),P[1]-.07,P[2]+.22*s*Math.sin(a)],[P[0]+.04,P[1]-.22,P[2]+.055],0x78a962,0x98c87c,0x3e835f);
      }
    }
  }
  // Three clusters of coastal blue/cream blossoms quietly suggest the
  // hidden opening, rather than a conspicuous quest arrow.
  for(const [x,z] of [[25.12,-34.0],[26.85,-33.95],[26.02,-31.55]]){
    const y=height(x,z);
    for(let j=0;j<5;j++){
      const a=j*TAU/5,h=.17+.08*Math.cos(j*2.7),dx=.17*Math.cos(a),dz=.17*Math.sin(a);
      m.tube([x+dx,y-.02,z+dz],[x+dx,y+h,z+dz],.016,.01,0x4c925d,5);
      m.ball(x+dx,y+h,z+dz,.083,.061,.084,j%2?0xd4e7cb:0x9dbbd7,0x829caa,7,4);
    }
  }
  return m;
}

// A winding grass-and-stone coastal path climbs the actual raised
// headland, with an open panoramic summit and simple wind cairn.
// A genuine miniature floating landmass: the exact circular playable
// support is a flat grassy summit. Every below-surface ring tapers within
// that footprint, and the rooted underside has a bounded body depth.
export function floatingIsletMesh(){
  const m=new Mesh(),p=skyIslet,n=40;
  const rock=0xa8aaa0,shade=0x5b7182,moss=0x6a9c6e,grass=0x9aca66,light=0xc6d996;
  const sections=skyIsletProfile;
  const at=(i:number,row:number):Point=>{
    const a=i*TAU/n,s=sections[row],detail=row<2?0:-.055*(1+Math.sin(a*3+1.1))-.025*(1+Math.sin(a*7-.4));
    // Keep rocky outlines safely within the real support cylinder.
    const rad=p.r*s.r*(1+detail),drift=row<2?0:.14*s.d/skyIsletDepth;
    const d=row===0?0:row===sections.length-1?s.d:s.d+(.035+.048*row)*Math.sin(a*4+.55);
    return [p.x+Math.cos(a)*rad+drift,p.y-d,p.z+Math.sin(a)*rad-drift*.6];
  };
  for(let row=1;row<sections.length;row++)for(let i=1;i<=n;i++){
    const a=i*TAU/n,lit=clamp(.53-.32*Math.cos(a)+.21*Math.sin(a)+.07*Math.sin(a*11+row));
    const top=row===1?mix(moss,grass,lit):row===2?mix(moss,rock,lit*.65+.16):mix(shade,rock,lit*(1-row*.075));
    const bottom=row===1?mix(top,moss,.35):row===2?mix(rock,shade,.32):row===3?mix(top,0xc0bda6,.35):mix(top,shade,.32);
    m.quad(at(i-1,row-1),at(i,row-1),at(i,row),at(i-1,row),top,bottom);
  }
  const bottom:Point=[p.x+.14,p.y-skyIsletDepth,p.z-.084];
  for(let i=1;i<=n;i++)m.tri(at(i-1,sections.length-1),at(i,sections.length-1),bottom,shade);
  // Connected flat radial meadow with a subtle wind-worn edge. The
  // collision radius is not a hidden rectangular extension.
  const top=(a:number,r:number):Point=>[p.x+Math.cos(a)*p.r*r,p.y,p.z+Math.sin(a)*p.r*r];
  const radii=[.20,.50,.78,1];
  for(let i=1;i<=n;i++){
    const a=(i-1)*TAU/n,b=i*TAU/n;
    const c=mix(grass,light,clamp(.50+.24*Math.sin(a*5)+.22*Math.cos(a*3)));
    m.tri([p.x,p.y,p.z],top(a,.20),top(b,.20),0xb9d68a,c,c);
    for(let k=1;k<radii.length;k++){
      const lo=radii[k-1],hi=radii[k],t=k===radii.length-1?mix(c,moss,.28):c;
      m.quad(top(a,lo),top(b,lo),top(b,hi),top(a,hi),c,t);
    }
  }
  // Scatter a miniature meadow at the rim; anything in the center stays
  // clear of the actual collectible and landing area. Grass and flowers
  // are cosmetic and low enough never to disguise a collision.
  const random=randomStream();
  for(let i=0;i<115;i++){
    const angle=random()*TAU,r=(.56+.37*random())*p.r,x=p.x+Math.cos(angle)*r,z=p.z+Math.sin(angle)*r,
      w=.028+random()*.048,h=.11+.22*random(),y=p.y+.006;
    m.tri([x-w,y,z],[x+w,y,z+.03],[x+.04,y+h,z+.055],0x508f5e,0x68ad62,0xc6d98d,.035);
    if(i%9!==0)continue;
    const col=i%3===0?0xffefb7:i%3===1?0xd4e6f4:0xe9aeb9;
    for(let j=0;j<5;j++){
      const a=j*TAU/5,dx=.105*Math.cos(a),dz=.105*Math.sin(a);
      m.tri([x,y+h,z],[x+dx-.32*dz,y+h+.035,z+dz+.32*dx],[x+dx+.32*dz,y+h+.035,z+dz-.32*dx],0xf5c875,col,col,.025);
    }
  }
  // Short roots and moss cling to existing stone surfaces, rather than
  // creating a second fake landing shelf or a visual bridge.
  for(let j=0;j<12;j++){
    const a=j*TAU/12,from=at(Math.round(a*n/TAU),2),to=at(Math.round(a*n/TAU),4);
    for(let k=0;k<3;k++){
      const t=k/3,u=(k+1)/3;
      const root=(v:number,s:number):Point=>[
        from[0]+(to[0]-from[0])*v+Math.cos(a+s)*.037,
        from[1]+(to[1]-from[1])*v,
        from[2]+(to[2]-from[2])*v+Math.sin(a+s)*.037,
      ];
      m.quad(root(t,-.6),root(t,.6),root(u,.6),root(u,-.6),0x6c8867,0x8caa71);
    }
  }
  return m;
}

function headlandTrailWeight(x:number,z:number){
  if(x<33.5||x>44||z<3.5||z>12)return 0;
  let d=99;
  for(let i=1;i<headlandTrail.length;i++){
    const [a,b]=headlandTrail[i-1],[X,Z]=headlandTrail[i],dx=X-a,dz=Z-b;
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz));
    d=Math.min(d,Math.hypot(x-a-t*dx,z-b-t*dz));
  }
  const summit=Math.hypot(x-eastHeadland.x,z-eastHeadland.z);
  return Math.max(clamp((.77-d)*2.1)*.84,clamp((1.10-summit)*1.8)*.49);
}

function headlandRockWeight(x:number,z:number){
  if(headlandLift(x,z)<=0)return 0;
  const dx=(height(x+.21,z)-height(x-.21,z))/.42,dz=(height(x,z+.21)-height(x,z-.21))/.42;
  const steep=clamp((Math.hypot(dx,dz)-.71)*1.7);
  const stripes=.48+.22*Math.sin(x*2.7+z*.8)+.14*Math.sin(x*.45-z*4.4);
  return steep*stripes*(1-headlandTrailWeight(x,z));
}

export function headlandBeacon(){
  const m=new Mesh(), {x,z,r}=headlandCairn;
  const y=height(x,z),stones=[[0,.41,r,.42],[.4,.70,.47,.29],[.72,.96,.32,.24],[.98,1.10,.23,.15]];
  for(const [a,b,w,d] of stones){
    const c=0.1*Math.sin(a*7);
    m.ball(x+c*.33,y+(a+b)*.5,z-c*.24,w,d,w*.91,0xc0bca1,0x697b7d,10,5,true);
  }
  // Pole stands within the same cairn base collision. The warm fabric
  // points out over the ocean, entirely above standing height.
  m.tube([x,y+.98,z],[x,y+2.55,z],.05,.037,0xb08b58,8,0x785b48);
  for(let i=0;i<8;i++){
    const a=i/8,b=(i+1)/8;
    const p=(u:number,v:number):Point=>[x+u*1.14,y+2.48-.12*u-v*(.41-.19*u),z+.15*Math.sin(u*TAU*.67)+.13*u];
    m.quad(p(a,0),p(b,0),p(b,1),p(a,1),i<2?0x4f9895:0xf2cc87,0xffe6ab);
  }
  return m;
}

function grottoTrail(x:number,z:number){
  const c=mossGrotto,e=grottoEntrance;
  const d=Math.hypot(x-c.x,z-clamp(z,e.z,c.z));
  return clamp((.66-d)*2.1)*.34;
}

// A modest central forecourt reserved for future island routes. West
// gate is sandstone/teal, east gate timber with ivory pennants; both are
// physically open and have no misleading magical transition effect.
export function hubGatewayMesh(){
  const m=new Mesh(),stone=0xb9bdb0,shade=0x657a83,ivory=0xf0dfb9,teal=0x569b98,wood=0xb28452,dark=0x765844;
  for(const g of hubGates){
    const top=Math.max(height(g.x,g.z-g.half),height(g.x,g.z+g.half))+2.58;
    for(const s of [-1,1]){
      const x=g.x,z=g.z+s*g.half,r=g.postRadius,y=height(x,z);
      m.tube([x,y-.22,z],[x,y+.20,z],r,r,g.direction<0?shade:0x9ca898,12,shade);
      m.tube([x,y+.20,z],[x,y+.44,z],r,r*.83,ivory,12,g.direction<0?shade:dark);
      m.tube([x,y+.43,z],[x,top-.24,z],r*.78,r*.78,g.direction<0?stone:wood,8,g.direction<0?shade:dark);
      m.tube([x,top-.28,z],[x,top-.09,z],r*.83,r,g.direction<0?ivory:wood,10,shade);
      m.tube([x,top-.09,z],[x,top+.07,z],r,r,g.direction<0?teal:dark,10,shade);
      // The subtle banding distinguishes these functional gate posts
      // from the ceremonial main shrine columns.
      for(const h of [.72,1.52]){
        if(y+h<top-.3)m.tube([x,y+h,z],[x,y+h+.09,z],r*.82,r*.82,g.direction<0?0xc2aa7e:teal,8,shade);
      }
    }
    const p=(u:number,v:number,d:number):Point=>[g.x+d,top+v,g.z+u];
    if(g.direction<0){
      // A low triangular pediment with separate stone panels, leaving
      // the full rectangular entrance open at comfortable head height.
      const edge=g.half+.31;
      for(const d of [-.32,.32]){
        m.quad(p(-edge,0,d),p(edge,0,d),p(edge,.22,d),p(-edge,.22,d),stone,ivory);
        m.tri(p(-edge,.22,d),p(edge,.22,d),p(0,.64,d),stone,ivory,0xc9cdb5);
        // Flat jade inlay: mountain/ridge silhouette, not a clickable UI.
        const D=d>0?d+.009:d-.009;
        m.tri(p(-.52,.25,D),p(-.10,.48,D),p(.20,.25,D),teal,ivory,teal);
        m.tri(p(-.04,.25,D),p(.29,.42,D),p(.55,.25,D),teal,0x9fc8b3,teal);
      }
      m.quad(p(-edge,0,-.32),p(-edge,0,.32),p(-edge,.22,.32),p(-edge,.22,-.32),shade);
      m.quad(p(edge,0,.32),p(edge,0,-.32),p(edge,.22,-.32),p(edge,.22,.32),shade);
      m.quad(p(-edge,.22,-.32),p(0,.64,-.32),p(0,.64,.32),p(-edge,.22,.32),ivory,stone);
      m.quad(p(0,.64,-.32),p(edge,.22,-.32),p(edge,.22,.32),p(0,.64,.32),ivory,stone);
      m.quad(p(-edge,0,-.32),p(edge,0,-.32),p(edge,0,.32),p(-edge,0,.32),shade);
    }else{
      // Open timber lintel, curved fabric valance and wind ribbons up
      // above the player. No solid structures beyond the post footprint.
      m.tube(p(-g.half-.27,0,0),p(g.half+.27,0,0),.15,.15,wood,8,dark);
      for(const s of [-1,1]){
        m.tube(p(s*(g.half+.15),.13,-.39),p(s*(g.half+.15),.13,.39),.072,.072,wood,7,dark);
        m.tube(p(s*g.half,0,0),p(s*(g.half-.65),.37,0),.055,.046,wood,6,dark);
      }
      for(let i=0;i<16;i++){
        const a=-1+i/8,b=a+.125;
        const sail=(u:number,d:number)=>p(u*(g.half+.22),.16+.39*(1-u*u)-.12*d*d,d*.55);
        m.quad(sail(a,-1),sail(b,-1),sail(b,1),sail(a,1),i%4<2?teal:ivory,ivory);
        for(const d of [-1,1]){
          const A=sail(a,d),B=sail(b,d);
          if(i%2===0)m.tri(A,B,[(A[0]+B[0])/2,Math.min(A[1],B[1])-.16,(A[2]+B[2])/2],ivory,teal,ivory,.035);
        }
      }
    }
  }
  for(const [x,z,r] of hubPlanters){
    const y=height(x,z);
    m.tube([x,y-.1,z],[x,y+.46,z],r*.74,r,0x9aa99b,12,shade);
    m.tube([x,y+.42,z],[x,y+.51,z],r,r,ivory,12,stone);
    m.tube([x,y+.46,z],[x,y+.50,z],r*.84,r*.84,0x85745a,10,dark);
    for(let i=0;i<7;i++){
      const a=i*TAU/7,h=.19+.12*Math.sin(i*2.7),dx=.23*Math.cos(a),dz=.23*Math.sin(a);
      m.tube([x,y+.49,z],[x+dx,y+.58+h,z+dz],.017,.01,0x559460,5);
      m.ball(x+dx,y+.58+h,z+dz,.088,.071,.088,i%2?0xe9aeb9:0xffe6a3,0xb47c7a,7,4);
    }
  }
  return m;
}

// Flat octagonal paving follows the actual terrain. Individual small
// tiles keep the walkable slope honest and avoid a false elevated deck.
export function hubPlazaMesh(){
  const m=new Mesh(),{x,z,r}=hubPlaza;
  const at=(u:number,v:number,d=.08):Point=>[x+u,height(x+u,z+v)+d,z+v];
  const polar=(a:number,R:number,d=.08)=>at(Math.cos(a)*R,Math.sin(a)*R,d);
  for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++){
    const u=i*.52,v=j*.52;
    if(Math.hypot(u,v)>r-.33)continue;
    const c=(i+j)%2===0?0xe1d6b7:0xd6cbae;
    m.quad(at(u-.24,v-.24),at(u+.24,v-.24),at(u+.24,v+.24),at(u-.24,v+.24),c,mix(c,0xc6bb9f,.22));
  }
  for(let i=0;i<64;i++){
    const a=i*TAU/64,b=(i+1)*TAU/64;
    m.quad(polar(a,r*.87,.10),polar(b,r*.87,.10),polar(b,r*.94,.10),polar(a,r*.94,.10),0xb6b8a0,0xe6d6ad);
    if(i%8<3)m.quad(polar(a,r*.73,.10),polar(b,r*.73,.10),polar(b,r*.79,.10),polar(a,r*.79,.10),0x6da29b,0x9fc6b2);
  }
  // An understated compass wind rose, open and decorative, leaves the
  // center available for the eventual hub characters and interaction.
  for(let i=0;i<8;i++){
    const a=i*TAU/8,tip=i%2===0?1.39:.86;
    m.tri(at(0,0,.12),polar(a-.53,.31,.12),polar(a,tip,.12),0xf0ddb2,0xd4bb87,0x9dc6af);
    m.tri(at(0,0,.12),polar(a,tip,.12),polar(a+.53,.31,.12),0x568b8b,0x8db7a5,0x568b8b);
  }
  for(let i=0;i<4;i++){
    const X=hubApproach.x-x,V=hubApproach.z-z+i*.5;
    m.quad(at(X-.53,V-.19),at(X+.53,V-.19),at(X+.48,V+.23),at(X-.48,V+.23),0xe0cda4,0xeeddb7);
  }
  return m;
}

// A tiny permanent gathering shelter, visually distinct from Miro's
// cloth workshop. Timber rafters, jade roof and a fabric travel pennant
// give the hub a destination without presenting a new quest interaction.
export function wayfarerShelterMesh(){
  const m=new Mesh(),c=wayfarerShelter;
  const wood=0xb48b5c,dark=0x6a5146,trimit=0xeddcaf,teal=0x4d958c,lightTeal=0x91c3a9;
  const base=Math.max(...wayfarerPosts.map(([x,z])=>height(x,z)))+2.55;
  for(const [x,z,r] of wayfarerPosts){
    const y=height(x,z);
    m.tube([x,y-.16,z],[x,y+.19,z],r,r,0x939d8c,8,0x6d8078);
    m.tube([x,y+.15,z],[x,base+.04,z],r*.83,r*.83,wood,8,dark);
    m.tube([x,y+.20,z],[x,y+.31,z],r,r,trimit,8,dark);
    m.tube([x,base-.17,z],[x,base-.03,z],r,r,trimit,8,dark);
    const dx=Math.sign(c.x-x);
    m.tube([x,base-.46,z],[x+dx*.49,base-.025,z],.085,.06,wood,7,dark);
  }
  for(const s of [-1,1]){
    m.tube([c.x-2.05,base,c.z+s*1.30],[c.x+2.05,base,c.z+s*1.30],.09,.09,wood,8,dark);
    m.tube([c.x+s*1.95,base,c.z-1.42],[c.x+s*1.95,base,c.z+1.42],.105,.105,wood,8,dark);
  }
  // Individually staggered roof panels, green glaze and thick eaves.
  // The roof is overhead and never represented by invisible floor walls.
  const at=(u:number,v:number,dy=0):Point=>[c.x+u,base+.11+.83*(1-Math.abs(v)/1.78)+.07*(1-v*v/3.1684)+dy,c.z+v];
  for(let i=0;i<8;i++){
    const u=-2.24+i*.56,U=u+.56;
    for(const s of [-1,1])for(let j=0;j<4;j++){
      const v=s*j*.445,V=s*(j+1)*.445;
      const color=mix(teal,lightTeal,.27+.13*Math.cos(i*2.7+j*3));
      m.quad(at(u,v),at(U,v),at(U,V),at(u,V),color,mix(color,0xd1d2a4,.17));
      if(j===3)m.quad(at(u,V),at(U,V),at(U,V,-.11),at(u,V,-.11),trimit,dark);
    }
    m.tube(at(u,0,.04),at(U,0,.04),.064,.064,0xc0ad7b,7,dark);
    for(const s of [-1,1])m.tube(at(u,0),at(u,s*1.78),.034,.034,0x89bba4,5,0x416e6b);
  }
  // Solid benches use the same three circles as movement collision.
  const block=(x:number,y:number,z:number,rx:number,ry:number,rz:number,col:number)=>{
    const a:Point=[x-rx,y,z-rz],b:Point=[x+rx,y,z-rz],d:Point=[x-rx,y,z+rz],e:Point=[x+rx,y,z+rz];
    const A:Point=[a[0],y+ry,a[2]],B:Point=[b[0],y+ry,b[2]],D:Point=[d[0],y+ry,d[2]],E:Point=[e[0],y+ry,e[2]];
    m.quad(A,B,E,D,col, mix(col,trimit,.2));m.quad(a,b,B,A,dark,col);m.quad(b,e,E,B,dark,col);m.quad(e,d,D,E,dark,col);m.quad(d,a,A,D,dark,col);
  };
  for(const p of wayfarerBenches){
    const y=Math.max(height(p.x,p.z-.62),height(p.x,p.z+.62))+.39;
    for(const s of [-1,1]){
      const z=p.z+s*.50,h=height(p.x,z);
      m.tube([p.x,h-.07,z],[p.x,y,z],.12,.10,wood,7,dark);
    }
    block(p.x,y,p.z,.23,.11,.73,wood);
    block(p.x,y+.49,p.z,.035,.15,.68,0x759c88);
    for(const s of [-1,1])m.tube([p.x,y,p.z+s*.57],[p.x,y+.49,p.z+s*.57],.06,.06,wood,7,dark);
  }
  // A rear suspended guild pennant. The single emblem echoes the
  // plaza compass; it is a decorative directional sign, not an NPC.
  for(const s of [-1,1])m.tube([c.x+s*.55,base,c.z+1.31],[c.x+s*.55,base-.20,c.z+1.31],.016,.016,dark,5,dark);
  m.tube([c.x-.68,base-.20,c.z+1.31],[c.x+.68,base-.20,c.z+1.31],.042,.042,trimit,7,dark);
  const flag=(u:number,v:number,front=0):Point=>[c.x+u,base-.22-v,c.z+1.31+.075*Math.sin(u*4+v*1.5)+front];
  for(let i=0;i<8;i++){
    const a=-.58+i*.145,b=a+.145;
    const A=flag(a,0),B=flag(b,0),D=flag(a,.59+.14*(1-Math.abs(a)/.58)),E=flag(b,.59+.14*(1-Math.abs(b)/.58));
    m.quad(A,B,E,D,i===0||i===7?trimit:0x5ca8a3,0x83b4a1);
  }
  for(const face of [-.013,.013]){
    const center=flag(0,.35,face);
    for(let i=0;i<4;i++){const a=i*TAU/4,b=a+TAU/8;
      m.tri(center,flag(Math.cos(a)*.26,.35+Math.sin(a)*.26,face),flag(Math.cos(b)*.09,.35+Math.sin(b)*.09,face),trimit,0xf5dfb1,trimit);
    }
  }
  return m;
}

export function wayfarerShelterFloor(){
  const m=new Mesh(),c=wayfarerShelter;
  const at=(u:number,v:number,dy=.078):Point=>[c.x+u,height(c.x+u,c.z+v)+dy,c.z+v];
  for(let i=-4;i<=4;i++)for(let j=-3;j<=3;j++){
    const u=i*.46,v=j*.42,col=(i+j)%2?0xc6c7ad:0xe1d7bc;
    m.quad(at(u-.213,v-.194),at(u+.213,v-.194),at(u+.213,v+.194),at(u-.213,v+.194),col,mix(col,0x95ab93,.18));
  }
  // Broad stone walkway from the existing south plaza edge to open door.
  for(let j=0;j<2;j++){
    const v=-1.52-j*.40;
    m.quad(at(-.62,v),at(.62,v),at(.55,v-.28),at(-.55,v-.28),0xd3c5a1,0xe2d6b3);
  }
  return m;
}
function wayfarerTrailWeight(x:number,z:number){
  const c=wayfarerShelter;
  if(z<32.3||z>37.2||Math.abs(x-c.x)>2.35)return 0;
  const court=clamp((c.rx-Math.abs(x-c.x))*3)*clamp((c.rz-Math.abs(z-c.z))*3);
  const entry=clamp((.83-Math.abs(x-c.x))*2.4)*clamp((z-32.3)*2)*clamp((c.z-z)*2);
  return Math.max(court,entry*.82);
}

// Two natural terrain ridges frame a footpath through the west coast.
// Color, plants and stones highlight actual elevation rather than a
// painted cliff or a disconnected false playable tunnel.
// A second independent height-field patch, genuinely above the water
// plane. It uses the same height() sampled by ground support physics and
// does not stretch the mainland mesh or consume its seeded random stream.
export function satelliteTerrain(){
  const m=new Mesh(),c=oceanIslet,step=.375;
  const x0=c.x-c.rx*1.17,z0=c.z-c.rz*1.17;
  const columns=Math.ceil(c.rx*2.34/step),rows=Math.ceil(c.rz*2.34/step);
  let old:Point[]=[],colors:number[]=[];
  for(let j=0;j<=rows;j++){
    const row:Point[]=[],cols:number[]=[];
    for(let i=0;i<=columns;i++){
      const x=x0+i*step,z=z0+j*step,y=height(x,z);
      const sun=clamp(.53+.22*Math.sin(x*1.7+z*.8)+.24*(height(x+.5,z)-y));
      const turf=mix(0x5ca36d,0xc3d77e,sun);
      const beach=mix(0xdac29a,0xffe6b2,sun);
      row.push([x,y,z]);cols.push(mix(beach,turf,clamp((y-.42)*1.25)));
      if(i&&j&&Math.max(y,old[i][1],old[i-1][1],row[i-1][1])>-.6){
        m.tri(old[i-1],old[i],row[i],colors[i-1],colors[i],cols[i]);
        m.tri(row[i],row[i-1],old[i-1],cols[i],cols[i-1],colors[i-1]);
      }
    }
    old=row;colors=cols;
  }
  return m;
}

// Island vegetation is intentionally authored separately: two low-poly
// sea palms, sparse meadow, no false walkable landmass. Trunks have the
// matching real collision circles. The return-current collar is flush.
export function satelliteScenery(){
  const m=new Mesh(), c=oceanIslet,l=satelliteLift;
  for(const [index,p] of satelliteTrees.entries()){
    const y=height(p.x,p.z),s=p.s;
    const A:Point=[p.x,y-.15,p.z],B:Point=[p.x+.12*s,y+1.65*s,p.z-.14*s],C:Point=[p.x+.30*s,y+3.38*s,p.z-.40*s];
    m.tube(A,B,p.r*.87,p.r*.62,0xa58558,9,0x6f6552);
    m.tube(B,C,p.r*.62,.108*s,0xbe9561,9,0x806c57);
    for(let j=0;j<7;j++){
      const phase=j*TAU/7+index*.8;
      const at=(t:number,u:number):Point=>{
        const w=.37*s*Math.sin(Math.PI*t)*u,length=1.88*s*t;
        return [C[0]+Math.cos(phase)*length-Math.sin(phase)*w,
          C[1]+.45*s*Math.sin(Math.PI*t)-.46*s*t*t,
          C[2]+Math.sin(phase)*length+Math.cos(phase)*w];
      };
      for(let k=0;k<8;k++){
        const a=k/8,b=(k+1)/8;
        m.quad(at(a,-1),at(b,-1),at(b,0),at(a,0),0x6cb260,0x96c56d);
        m.quad(at(a,0),at(b,0),at(b,1),at(a,1),0x4e996d,0x76b36a);
      }
    }
  }
  const at=(a:number,r:number):Point=>{
    const x=l.x+Math.cos(a)*r,z=l.z+Math.sin(a)*r;
    return [x,height(x,z)+.085,z];
  };
  for(let i=0;i<48;i++){
    const a=i*TAU/48,b=(i+1)*TAU/48;
    m.quad(at(a,l.r*.84),at(b,l.r*.84),at(b,l.r),at(a,l.r),0x9ca99b,0xe8d8ae);
    if(i%8<3)m.quad(at(a,l.r*.66),at(b,l.r*.66),at(b,l.r*.76),at(a,l.r*.76),0x619c98,0xb7d8b8);
  }
  const random=randomStream();
  for(let i=0;i<185;i++){
    const a=random()*TAU,r=.20+random()*.61,x=c.x+Math.cos(a)*c.rx*r,z=c.z+Math.sin(a)*c.rz*r,y=height(x,z);
    if(y<.75||Math.hypot(x-l.x,z-l.z)<l.r+.12||satelliteTrees.some(p=>Math.hypot(x-p.x,z-p.z)<p.r+.25))continue;
    const w=.025+.035*random(),h=.11+.20*random();
    m.tri([x-w,y-.020,z],[x+w,y-.020,z+.03],[x+.033,y+h,z+.035],0x508f5e,0x75b96b,0xc1db86,.025);
    if(i%11===0)for(let k=0;k<5;k++){
      const t=k*TAU/5,dx=.086*Math.cos(t),dz=.086*Math.sin(t);
      m.tri([x,y+h,z],[x+dx-.25*dz,y+h+.035,z+dz+.25*dx],[x+dx+.25*dz,y+h+.035,z+dz-.25*dx],0xf5c875,0xffe9b5,0xffe9b5);
    }
  }
  return m;
}

// Two separate, original wind resonators in a modest ruined courtyard.
// Static supports occupy exactly their collision circles. The rotors
// are exported as a separate local XY mesh for active-state animation.
export function puzzleCourtyard(){
  const m=new Mesh(),stone=0xa8b5a9,shade=0x657a80,ivory=0xe6d6ad,bronze=0xb99c65,teal=0x699f9a;
  for(const p of puzzleMechanisms){
    const y=height(p.x,p.z),[x,Y,z]=p.pivot,r=p.bodyR;
    m.tube([x,y-.23,p.z],[x,y+.16,p.z],r,r,shade,12);
    m.tube([x,y+.16,p.z],[x,y+.43,p.z],r,r*.78,ivory,12,shade);
    m.tube([x,y+.42,p.z],[x,Y-.29,p.z],r*.72,r*.54,stone,10,shade);
    for(const a of [.60,1.22,1.73]){
      m.tube([x,y+a,p.z],[x,y+a+.085,p.z],r*.75,r*.75,a===1.22?teal:bronze,10,shade);
    }
    m.ball(x,Y-.05,p.z,.37,.31,.32,stone,shade,12,6);
    m.tube([x,Y,p.z-.14],[x,Y,z+.035],.16,.16,bronze,10,shade);
    // Bronze fins framing the rotor from behind, all above standing
    // head height and inside its intended visual silhouette.
    for(const s of [-1,1]){
      m.tube([x+s*.21,Y-.31,p.z],[x+s*.35,Y+.16,p.z],.045,.036,bronze,6,shade);
      m.tube([x+s*.35,Y+.16,p.z],[x+s*.25,Y+.32,p.z],.036,.025,bronze,6,shade);
    }
  }
  for(const [index,p] of puzzleRuinPosts.entries()){
    const y=height(p.x,p.z),phase=index*2.7;
    // Irregular broken crowns rather than another pristine gateway.
    m.tube([p.x,y-.18,p.z],[p.x,y+.22,p.z],p.r,p.r,shade,9);
    m.tube([p.x,y+.22,p.z],[p.x+.035*Math.sin(phase),y+p.h*.72,p.z],p.r*.89,p.r*.78,stone,9,shade);
    const top:Point=[p.x+.04,y+p.h,p.z-.03];
    for(let i=0;i<9;i++){
      const a=i*TAU/9,b=(i+1)*TAU/9;
      const at=(t:number):Point=>[p.x+Math.cos(t)*p.r*.78,y+p.h*.72+.16*Math.sin(t*3+phase),p.z+Math.sin(t)*p.r*.78];
      m.tri(at(a),at(b),top,teal,stone,ivory);
    }
  }
  return m;
}

export function puzzleRotor(){
  const m=new Mesh(),bronze=0xc39f66,teal=0x599a98,ivory=0xf5dfb6,shade=0x677f80;
  const at=(a:number,r:number,d:number):Point=>[Math.cos(a)*r,Math.sin(a)*r,d];
  for(let i=0;i<40;i++){
    const a=i*TAU/40,b=(i+1)*TAU/40;
    m.quad(at(a,.68,.054),at(b,.68,.054),at(b,.78,.054),at(a,.78,.054),bronze,ivory);
    m.quad(at(a,.78,-.054),at(b,.78,-.054),at(b,.68,-.054),at(a,.68,-.054),shade,bronze);
    m.quad(at(a,.78,.054),at(b,.78,.054),at(b,.78,-.054),at(a,.78,-.054),bronze,shade);
    m.quad(at(a,.68,-.054),at(b,.68,-.054),at(b,.68,.054),at(a,.68,.054),shade,ivory);
  }
  // Four swept wind vanes, visibly different from the five-bladed
  // windwheel in Miro's existing station.
  for(let j=0;j<4;j++){
    const phase=j*TAU/4;
    for(let i=0;i<9;i++){
      const u=i/9,v=(i+1)/9;
      const blade=(t:number,s:number):Point=>at(phase+.73*t+s*.27*Math.sin(Math.PI*t),.17+.54*t,s*.04);
      m.quad(blade(u,-1),blade(v,-1),blade(v,1),blade(u,1),teal,ivory);
    }
    m.tube(at(phase,.12,0),at(phase+.73,.72,0),.027,.023,bronze,5,shade);
  }
  m.tube([0,0,-.077],[0,0,.077],.20,.20,bronze,12,shade);
  m.ball(0,0,.066,.10,.10,.038,0xa7ccc2,0x598d8d,8,4);
  return m;
}

export function puzzleCourtyardFloor(){
  const m=new Mesh(), c=windPuzzle;
  const point=(x:number,z:number,dy=.078):Point=>[x,height(x,z)+dy,z];
  const polar=(x:number,z:number,a:number,r:number,dy=.085)=>point(x+Math.cos(a)*r,z+Math.sin(a)*r,dy);
  // Worn open court floor, tiled in small panels to match the real slope.
  for(let i=-6;i<=6;i++)for(let j=-5;j<=5;j++){
    const x=c.x+i*.61,z=c.z+j*.59;
    if(Math.hypot((x-c.x)*.91,z-c.z)>c.r-.53)continue;
    const c0=(i+j)%3===0?0xc0c1a8:0xd3cbb0;
    m.quad(point(x-.28,z-.27),point(x+.28,z-.27),point(x+.28,z+.27),point(x-.28,z+.27),c0,mix(c0,0xb5b49e,.22));
  }
  for(const p of puzzleMechanisms){
    // Each pedestal gets its own concentric bronze/teal collar.
    for(let i=0;i<40;i++){
      const a=i*TAU/40,b=(i+1)*TAU/40;
      m.quad(polar(p.x,p.z,a,.64,.105),polar(p.x,p.z,b,.64,.105),polar(p.x,p.z,b,.84,.105),polar(p.x,p.z,a,.84,.105),0x6d9d97,0xe3cc9c);
    }
    // A restrained, directional etched channel links each mechanism to
    // the central reveal seal. No premature animated completion cue.
    const dx=puzzleReward.x-p.x,dz=puzzleReward.z-p.z,len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len;
    for(let i=4;i<20;i++){
      const a=i/20,b=(i+1)/20,w=.06+.035*Math.sin(a*Math.PI);
      const q=(t:number,s:number)=>point(p.x+dx*t+nx*w*s,p.z+dz*t+nz*w*s,.112);
      m.quad(q(a,-1),q(b,-1),q(b,1),q(a,1),0x8caaa1,0xcbbb95);
    }
  }
  for(const a of puzzleApproaches){
    // Arrow in the actual approach position, pointing toward the lower
    // rotor blades, rather than a fictitious pressure plate.
    m.tri(point(a.x,a.z-.34,.11),point(a.x-.39,a.z+.27,.11),point(a.x,a.z+.10,.11),0xead6ac,0x9dbab0,0x648f8e);
    m.tri(point(a.x,a.z-.34,.11),point(a.x,a.z+.10,.11),point(a.x+.39,a.z+.27,.11),0xead6ac,0x648f8e,0x9dbab0);
  }
  const p=puzzleReward;
  for(let i=0;i<48;i++){
    const a=i*TAU/48,b=(i+1)*TAU/48;
    m.quad(polar(p.x,p.z,a,1.03,.115),polar(p.x,p.z,b,1.03,.115),polar(p.x,p.z,b,1.21,.115),polar(p.x,p.z,a,1.21,.115),0xb9b89d,0xe5d3a9);
    if(i%8<3)m.quad(polar(p.x,p.z,a,.79,.118),polar(p.x,p.z,b,.79,.118),polar(p.x,p.z,b,.91,.118),polar(p.x,p.z,a,.91,.118),0x709b97,0xb4ccb2);
  }
  for(let i=0;i<4;i++){
    const a=i*TAU/4;
    m.tri(point(p.x,p.z,.125),polar(p.x,p.z,a-.54,.23,.125),polar(p.x,p.z,a,.64,.125),0xe2d2ad,0xb6b8a0,0x93b8a9);
    m.tri(point(p.x,p.z,.125),polar(p.x,p.z,a,.64,.125),polar(p.x,p.z,a+.54,.23,.125),0x638d8d,0x97b5a7,0x638d8d);
  }
  return m;
}
// A timed wind course across the south meadow, with genuine rings
// drawn on the actual terrain. Start/finish have real, narrow poles
// outside the traversal radius. No extra physics or fake platforms.
export function trialCourseFlags(){
  const m=new Mesh();
  for(const [i,[x,z,r]] of trialPosts.entries()){
    const y=height(x,z),wood=0xb58d59,shade=0x775c49,light=0xe3c68c;
    m.tube([x,y-.16,z],[x,y+.22,z],r,r,0x899e94,10,0x607a79);
    m.tube([x,y+.18,z],[x,y+2.10,z],r*.50,.044,wood,8,shade);
    m.tube([x,y+2.07,z],[x,y+2.22,z],.085,.024,light,8,shade);
    // Distinct start cyan and finish amber pennants. Their lower edge is
    // above the actual standing figure and the solid pole.
    const p=(u:number,v:number):Point=>[x+u*.88,y+2.06-.18*u-v*(.36-.16*u),z+.095*Math.sin(u*Math.PI)+.055*u];
    for(let k=0;k<8;k++){
      const a=k/8,b=(k+1)/8,c=i===0?(k%3===0?0xd4eecb:0x5da8a0):(k%3===0?0xf9e3ae:0xc9a164);
      m.quad(p(a,0),p(b,0),p(b,1),p(a,1),c,i===0?0x9ed7c6:0xf5df9f);
    }
  }
  return m;
}

export function trialCourseFloor(){
  const m=new Mesh(), gates=[traversalTrial,...trialCheckpoints];
  const point=(x:number,z:number,dy=.078):Point=>[x,height(x,z)+dy,z];
  const at=(p:{x:number;z:number;r:number},a:number,r:number,dy=.082)=>point(p.x+Math.cos(a)*p.r*r,p.z+Math.sin(a)*p.r*r,dy);
  for(const [i,p] of gates.entries()){
    const first=i===0,last=i===gates.length-1, col=first?0x589993:last?0xc2a066:0x8ca9a0;
    for(let k=0;k<48;k++){
      const a=k*TAU/48,b=(k+1)*TAU/48;
      m.quad(at(p,a,.83),at(p,b,.83),at(p,b,1),at(p,a,1),col,0xe3d1a5);
      if(k%8<3)m.quad(at(p,a,.70,.095),at(p,b,.70,.095),at(p,b,.77,.095),at(p,a,.77,.095),first?0xa9d2bc:last?0xf0d6a0:0xc3cbb2);
    }
    const next=gates[Math.min(i+1,gates.length-1)],prev=gates[Math.max(0,i-1)],dx=last?p.x-prev.x:next.x-p.x,dz=last?p.z-prev.z:next.z-p.z,angle=Math.atan2(dz,dx);
    // Flat arrow marks the next direction. At finish it marks the actual
    // direction of arrival rather than sending the player onward.
    const arrow=(u:number,v:number):Point=>point(p.x+Math.cos(angle)*u-Math.sin(angle)*v,p.z+Math.sin(angle)*u+Math.cos(angle)*v,.105);
    m.tri(arrow(.58,0),arrow(-.30,-.37),arrow(-.05,0),0xeeddb1,0xc0cbb0,col);
    m.tri(arrow(.58,0),arrow(-.05,0),arrow(-.30,.37),0xeeddb1,col,0xc0cbb0);
    // Ordered little carved bars: count increases from first checkpoint.
    if(!first&&!last)for(let k=0;k<i;k++){
      const u=-.66,v=(k-(i-1)/2)*.15;
      m.quad(arrow(u-.045,v-.04),arrow(u+.045,v-.04),arrow(u+.045,v+.04),arrow(u-.045,v+.04),col,0xdeddb9);
    }
  }
  // Sparse paired waystones between rings, not a misleading permanent
  // finish animation. All stones hug the actual ground.
  for(let i=1;i<gates.length;i++){
    const a=gates[i-1],b=gates[i],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len;
    for(let k=1;k<Math.floor(len/1.5);k++){
      const t=k*1.5/len;
      if(t<.28||t>.76)continue;
      for(const s of [-1,1]){
        const x=a.x+dx*t+nx*.65*s,z=a.z+dz*t+nz*.65*s;
        m.quad(point(x-.13,z-.13),point(x+.13,z-.13),point(x+.13,z+.13),point(x-.13,z+.13),0xd9c8a4,0xe6d7b6);
      }
    }
  }
  return m;
}

// Renderer may upload one world-space active outline per checkpoint.
// index -1 selects start, 0..3 select ordered checkpoint/finish; the
// static course is complete even without an animated outline.
export function trialRingMesh(index:number){
  const m=new Mesh(),p=index===-1?traversalTrial:trialCheckpoints[index];
  if(!p)return m;
  const at=(a:number,r:number):Point=>{
    const x=p.x+Math.cos(a)*p.r*r,z=p.z+Math.sin(a)*p.r*r;
    return [x,height(x,z)+.145,z];
  };
  for(let i=0;i<64;i++){
    const a=i*TAU/64,b=(i+1)*TAU/64;
    m.quad(at(a,.925),at(b,.925),at(b,1.025),at(a,1.025),0x6cc9bc,0xffe6ae);
  }
  return m;
}

// Two simple wind observation posts. Taller forked poles and distinctive
// cloth shapes differentiate them from the low timed-course flags.
// Pole bodies are real collision, but their interaction centers stay open.
export function observationPennants(){
  const m=new Mesh(),wood=0xb18a58,dark=0x765c49,gold=0xd7b67a;
  for(const [i,[x,z,r]] of observationPoleObstacles.entries()){
    const y=height(x,z),teal=i===0?0x5ca8a1:0xc78692,ivory=i===0?0xcde6cb:0xf9dfab;
    m.tube([x,y-.16,z],[x,y+.19,z],r,r,0x899f93,10,0x627b75);
    m.tube([x,y+.16,z],[x,y+2.68,z],r*.58,.052,wood,8,dark);
    for(const h of [.46,1.42,2.50]){
      m.tube([x,y+h,z],[x,y+h+.09,z],r*.61,r*.59,gold,8,dark);
    }
    m.tube([x,y+2.65,z],[x,y+2.82,z],.086,.026,gold,8,dark);
    // A crossbar supports a long split-tail pennant. Entire voluminous
    // cloth is well above the actor and does not imply another ledge.
    m.tube([x-.20,y+2.49,z],[x+.30,y+2.49,z],.038,.036,wood,6,dark);
    const dir=i===0?1:-1;
    const at=(u:number,v:number):Point=>[
      x+dir*u*(i===0?1.23:1.10),y+2.47-.14*u-v*(.48-.24*u),
      z+.14*Math.sin(u*Math.PI)+.06*u
    ];
    for(let k=0;k<12;k++){
      const a=k/12,b=(k+1)/12;
      if(k<9){
        // Handmade alternating fabric panels, restrained but legible.
        m.vertex(at(a,0),teal,.02*a);m.vertex(at(b,0),teal,.055*b);m.vertex(at(b,.5),ivory,.06*b);
        m.vertex(at(b,.5),ivory,.06*b);m.vertex(at(a,.5),ivory,.05*a);m.vertex(at(a,0),teal,.02*a);
        m.vertex(at(a,.5),ivory,.05*a);m.vertex(at(b,.5),ivory,.06*b);m.vertex(at(b,1),teal,.06*b);
        m.vertex(at(b,1),teal,.06*b);m.vertex(at(a,1),teal,.04*a);m.vertex(at(a,.5),ivory,.05*a);
      }else{
        const notch=(u:number,v:number)=>at(u,v*(1-.38*(u-.75)/.25));
        m.tri(notch(a,0),notch(b,0),notch(a,.45),teal,ivory,teal,.085);
        m.tri(at(a,.56),at(b,1),at(a,1),ivory,teal,teal,.085);
      }
    }
    // Small hanging ribbon on the opposite side to read wind direction.
    m.tri([x,y+2.37,z-.02],[x-dir*.39,y+2.20,z+.055],[x,y+2.05,z-.02],ivory,teal,ivory,.06);
  }
  return m;
}

export function observationMarkers(){
  const m=new Mesh();
  const point=(x:number,z:number,dy=.078):Point=>[x,height(x,z)+dy,z];
  const polar=(p:{x:number;z:number},a:number,r:number,dy=.085)=>point(p.x+Math.cos(a)*r,p.z+Math.sin(a)*r,dy);
  for(const [i,p] of observationPosts.entries()){
    const c=i===0?0x629b95:0xb1848d;
    // Inlay fits the actual observation radius: open grass center, not
    // a pressure plate. Paired dots identify first and second stop.
    for(let k=0;k<40;k++){
      const a=k*TAU/40,b=(k+1)*TAU/40;
      m.quad(polar(p,a,p.r*.67),polar(p,b,p.r*.67),polar(p,b,p.r*.75),polar(p,a,p.r*.75),c,0xe2d6ad);
      if(k%8<3)m.quad(polar(p,a,p.r*.53,.095),polar(p,b,p.r*.53,.095),polar(p,b,p.r*.60,.095),polar(p,a,p.r*.60,.095),0xc0c7ae,0xe7dcb6);
    }
    for(let k=0;k<=i;k++){
      const x=p.x+(k-i*.5)*.24,z=p.z+.16;
      for(let j=0;j<12;j++){
        const a=j*TAU/12,b=(j+1)*TAU/12;
        m.tri(point(x,z,.103),point(x+.071*Math.cos(a),z+.071*Math.sin(a),.103),point(x+.071*Math.cos(b),z+.071*Math.sin(b),.103),c,0xe7d7ad,c);
      }
    }
    // A small north-facing directional motif points to the pennant at
    // its actual pole, without implying a quest trigger elsewhere.
    m.tri(point(p.x,p.z-.46,.103),point(p.x-.26,p.z-.03,.103),point(p.x,p.z-.16,.103),0xe7d7ad,c,0xc3caaf);
    m.tri(point(p.x,p.z-.46,.103),point(p.x,p.z-.16,.103),point(p.x+.26,p.z-.03,.103),0xe7d7ad,0xc3caaf,c);
  }
  return m;
}
function observationTrailWeight(x:number,z:number){
  if(x < -27||x > -4.8||z < 27||z > 35)return 0;
  let d=99,ring=0;
  for(const p of observationPosts)ring=Math.max(ring,clamp((p.r*.86-Math.hypot(x-p.x,z-p.z))*2.2));
  for(const trail of [observationTrail,observationReturnTrail])for(let i=1;i<trail.length;i++){
    const [a,b]=trail[i-1],[X,Z]=trail[i],dx=X-a,dz=Z-b,t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz));
    d=Math.min(d,Math.hypot(x-a-t*dx,z-b-t*dz));
  }
  return Math.max(.60*ring,clamp((.59-d)*2.1)*.43);
}

function trialTrailWeight(x:number,z:number){
  if(x<.5||x>26||z<24||z>34)return 0;
  const gates=[traversalTrial,...trialCheckpoints];
  let d=99,ring=0;
  for(const p of gates)ring=Math.max(ring,clamp((p.r+.08-Math.hypot(x-p.x,z-p.z))*2.2));
  for(let i=1;i<gates.length;i++){
    const a=gates[i-1],b=gates[i],dx=b.x-a.x,dz=b.z-a.z,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz));
    d=Math.min(d,Math.hypot(x-a.x-t*dx,z-a.z-t*dz));
  }
  return Math.max(.74*ring,clamp((.59-d)*2.1)*.52);
}

function puzzleTrailWeight(x:number,z:number){
  const c=windPuzzle, d=Math.hypot((x-c.x)*.91,z-c.z);
  const approach=Math.hypot(x-c.x,z-clamp(z,-1.3,1.6));
  return Math.max(clamp((c.r-d)*2)*.80,clamp((.88-approach)*2.1)*.70);
}

function coastRavineTrailWeight(x:number,z:number){
  if(x < -44 || x > -32 || z < 12.7 || z > 15.9)return 0;
  let d=99;
  for(let i=1;i<coastRavineTrail.length;i++){
    const [a,b]=coastRavineTrail[i-1],[X,Z]=coastRavineTrail[i],dx=X-a,dz=Z-b;
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz));
    d=Math.min(d,Math.hypot(x-a-t*dx,z-b-t*dz));
  }
  return clamp((.66-d)*2.1)*.64;
}
function coastRavineRockWeight(x:number,z:number){
  const lift=coastRavineLift(x,z);
  if(lift<=0)return 0;
  const dx=(height(x+.25,z)-height(x-.25,z))/.5,dz=(height(x,z+.25)-height(x,z-.25))/.5;
  const slope=Math.hypot(dx,dz);
  // Sedimentary color follows actual altitude, not stripes aligned to
  // screen coordinates. Stronger exposed rock on steep inner slopes.
  return clamp((slope-.47)*1.12)*(.53+.37*Math.sin(height(x,z)*3.2+x*.17)**2)
    *(1-coastRavineTrailWeight(x,z));
}
export function coastWindowMesh(){
  const m=new Mesh();
  // Paired eroded rock needles at the overlook. Their only substantial
  // bodies remain inside the matching collision circles and open view.
  for(const [index,p] of coastWindowStones.entries()){
    const y=height(p.x,p.z),n=11,phase=1.1+index*2.7;
    const rings=[[-.34,1],[.12,.97],[.38,.88],[.65,.70],[.87,.45],[1,.09]];
    const point=(a:number,h:number,r:number):Point=>[
      p.x+Math.cos(a)*p.r*r*(1-.09*(1+Math.sin(a*3+phase))),
      y+p.h*h,
      p.z+Math.sin(a)*p.r*r*(1-.09*(1+Math.sin(a*3+phase)))+.07*Math.sin(phase)*h
    ];
    let last:Point[]=[];
    for(const [k,[h,r]] of rings.entries()){
      const pts=Array.from({length:n+1},(_,i)=>point(i*TAU/n,h,r));
      if(k)for(let i=1;i<=n;i++){
        const a=i*TAU/n,lit=clamp(.53-.32*Math.cos(a)+.21*Math.sin(a));
        const c=k>=4?mix(0x739c79,0xb7c68c,lit):mix(0x6a8087,0xc0bda6,lit);
        m.quad(last[i-1],last[i],pts[i],pts[i-1],mix(c,0x596f7b,.22),c);
      }
      last=pts;
    }
    const crown:Point=[p.x,y+p.h*1.04,p.z+.05*Math.sin(phase)];
    for(let i=1;i<=n;i++)m.tri(last[i-1],last[i],crown,0x91b186,0xaec284,0xc1cc98);
  }
  const c=coastWindow;
  // Shell-colored pebbles and a few small coastal blooms lie flush along
  // the seaward opening, not a blocking or collectible fake objective.
  for(let i=0;i<12;i++){
    const a=i*TAU/12,r=.76+.12*Math.sin(i*2.1),x=c.x+Math.cos(a)*r,z=c.z+Math.sin(a)*r,y=height(x,z);
    m.ball(x,y-.025,z,.085+.025*Math.sin(i),.046,.078,0xe3d7b6,0xa9a489,6,3);
  }
  for(const [x,z] of [[-42.1,13.2],[-42.3,15.2],[-39.6,13.4]]){
    const y=height(x,z);
    for(let j=0;j<5;j++){
      const a=j*TAU/5,dx=.18*Math.cos(a),dz=.18*Math.sin(a),h=.14+.075*Math.sin(j*2.7);
      m.tube([x+dx,y-.02,z+dz],[x+dx,y+h,z+dz],.014,.009,0x4c925d,5);
      m.ball(x+dx,y+h,z+dz,.073,.057,.073,j%2?0xd4e7cb:0xf2dda4,0xa3a8a2,7,4);
    }
  }
  return m;
}

function hubTrailWeight(x:number,z:number){
  const c=hubPlaza,a=hubApproach;
  const radius=Math.hypot(x-c.x,z-c.z);
  const approach=Math.hypot(x-a.x,z-clamp(z,a.z-1.2,c.z));
  const gateways=Math.hypot(x-clamp(x,c.x-4.15,c.x+4.15),z-c.z);
  return Math.max(clamp((c.r-radius)*2),clamp((.88-approach)*2.1),clamp((.90-gateways)*2.15)*.85);
}

function windTrailWeight(x:number,z:number){
  // Early reject outside the small western settlement corridor.
  if(x < -27.5 || x > -3 || z < -15 || z > 1.5)return 0;
  let d=99;
  for(let i=1;i<windTrail.length;i++){
    const [a,b]=windTrail[i-1],[X,Z]=windTrail[i],dx=X-a,dz=Z-b;
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz));
    d=Math.min(d,Math.hypot(x-a-t*dx,z-b-t*dz));
  }
  return clamp((.83-d)*2.25)*(.82+.18*Math.cos(x*1.1+z*.8));
}

// Hand-painted two-faced wooden waymarks. A carved pinwheel icon marks
// the optional machine trail; the actual arrow points along its tangent.
// Posts are modest physical obstructions off the centerline.
export function windTrailSigns(){
  const m=new Mesh(),wood=0xb48b5e,dark=0x705747,light=0xe3c49b,teal=0x579e96,ivory=0xffe6af;
  for(const [index,s] of trailSigns.entries()){
    const y=height(s.x,s.z),len=Math.hypot(s.dx,s.dz),dx=s.dx/len,dz=s.dz/len;
    const pt=(u:number,v:number,depth:number):Point=>[s.x+dx*u-dz*depth,y+v,s.z+dz*u+dx*depth];
    m.tube([s.x,y-.13,s.z],[s.x,y+1.79,s.z],s.r*.72,s.r*.61,wood,8,dark);
    m.tube([s.x,y-.08,s.z],[s.x,y+.18,s.z],s.r,s.r,0x899387,9,0x627b78);
    m.tube([s.x,y+1.72,s.z],[s.x,y+1.91,s.z],s.r*.67,.025,light,8,dark);
    // Upper arrow: shape itself is the navigation cue. Lower small reverse
    // board on each pole makes returning to the pavilion intuitive.
    for(const dir of [-1,1]){
      const h=dir===1?1.52:1.10,size=dir===1?1:.76;
      const shape=[[-.42,-.19],[.24,-.19],[.24,-.30],[.66,0],[.24,.30],[.24,.19],[-.42,.19]];
      const corners=shape.map(([u,v])=>[u*dir*size,v*size+h]);
      for(let j=0;j<corners.length;j++){
        const [u,v]=corners[j],[a,b]=corners[(j+1)%corners.length];
        m.quad(pt(u,v,.072),pt(a,b,.072),pt(a,b,-.072),pt(u,v,-.072),dark,wood);
      }
      for(const depth of [-.072,.072]){
        m.quad(pt(-.42*dir*size,h-.19*size,depth),pt(.24*dir*size,h-.19*size,depth),
          pt(.24*dir*size,h+.19*size,depth),pt(-.42*dir*size,h+.19*size,depth),wood,light);
        m.tri(pt(.24*dir*size,h-.30*size,depth),pt(.66*dir*size,h,depth),pt(.24*dir*size,h+.30*size,depth),light,ivory,wood);
      }
    }
    // A small 5-spoke windwheel, duplicated on both sides so the icon is
    // recognizable from either direction even without written labels.
    for(const depth of [-.081,.081]){
      const u=-.13,v=1.52,r=.13;
      for(let j=0;j<5;j++){
        const a=j*TAU/5+index*.17,b=a+.62;
        m.tri(pt(u,v,depth),pt(u+r*Math.cos(a),v+r*Math.sin(a),depth),
          pt(u+r*.75*Math.cos(b),v+r*.75*Math.sin(b),depth),teal,ivory,teal);
      }
      m.tri(pt(-.19,1.10,depth),pt(.05,1.10,depth),pt(-.07,1.21,depth),teal,teal,ivory);
    }
  }
  return m;
}

function nookTrail(x:number,z:number){
  const c=restNook,dx=Math.abs(x-c.x),dz=z-c.z;
  return Math.max(clamp((2.35-dx)*2)*clamp((1.85-Math.abs(dz))*2),
    clamp((.69-Math.hypot(x-c.x,z-clamp(z,c.z+1.5,c.z+3.7)))*2));
}

function stationTrail(x:number,z:number){
  const c=stationLift, s=windStation;
  const X=clamp(x,stationPost[0]+.18,c.x), d=Math.hypot(x-X,z-s.z);
  return Math.max(clamp((c.r*1.1-Math.hypot(x-c.x,z-c.z))*2.2)*.82,clamp((.88-d)*2));
}

function shrineTrail(x:number,z:number){
  const c=mainShrine, ring=clamp((c.r*1.04-Math.hypot(x-c.x,z-c.z))*2.0);
  const a=clamp((.9-Math.hypot(x-c.x,z-clamp(z,c.z,c.z+3.8)))*2.1);
  return Math.max(.80*ring,a);
}

function ruinTrail(x:number,z:number){
  const c=ruinWallLaunch, w=windRuin;
  const tx=clamp((x-w.minX)/(w.maxX-w.minX),0,1)*(w.maxX-w.minX)+w.minX;
  return Math.max(clamp((.88-Math.hypot(x-c.x,z-clamp(z,c.z,c.z+2.2)))*2),
    clamp((.72-Math.hypot(x-tx,z-w.maxZ-.38))*2.2));
}

function ridgeTrail(x:number,z:number){
  const c=millLift, a=ridgeApproach, dx=c.x-a.x,dz=c.z-a.z;
  const t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz));
  const path=clamp((.88-Math.hypot(x-a.x-t*dx,z-a.z-t*dz))*2.2);
  // Expose the decorative wind sigil without removing the natural meadow
  // elsewhere; random stream stays identical even inside this footprint.
  const ring=clamp((c.r*1.13-Math.hypot(x-c.x,z-c.z))*2.1);
  return Math.max(path,ring*.82);
}

function lookoutTrail(x: number, z: number) {
  const a = [23.8, 22.8], b = [lookoutApproach.x + .7, lookoutApproach.z + .2];
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz));
  return clamp((.89 - Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz)) * 2.2);
}

// The portal pair shares a recognizable crescent-shaped stone frame
// and muted gold/teal wind motif. Its central opening is genuinely clear.
export function travelGateMesh(){
  const m=new Mesh(),stone=0xb9c7bc,shade=0x657d82,ivory=0xefe1c0,teal=0x64aca2,bronze=0xc7a86f;
  for(const g of [hubTravelGate,isletTravelGate]){
    const spring=Math.max(height(g.x-2,g.z),height(g.x+2,g.z),height(g.x,g.z))+2.15;
    for(const s of [-1,1]){
      const x=g.x+s*2,z=g.z,y=height(x,z);
      m.tube([x,y-.13,z],[x,y+.2,z],.25,.25,shade,9);
      m.tube([x,y+.2,z],[x,spring,z],.21,.21,stone,10,shade);
      for(const h of [.30,1.22])m.tube([x,y+h,z],[x,y+h+.10,z],.225,.225,bronze,10,shade);
      m.tube([x,spring-.13,z],[x,spring+.13,z],.25,.25,teal,10,shade);
    }
    const at=(a:number,r:number,d:number):Point=>[g.x+r*Math.cos(a),spring+.75*r*Math.sin(a),g.z+d];
    for(let i=0;i<20;i++){
      const a=i*Math.PI/20,b=(i+1)*Math.PI/20;
      for(const d of [-.19,.19]){
        m.quad(at(a,1.79,d),at(b,1.79,d),at(b,2.24,d),at(a,2.24,d),i%4===0?ivory:stone,shade);
        m.quad(at(a,1.94,d*1.04),at(b,1.94,d*1.04),at(b,2.07,d*1.04),at(a,2.07,d*1.04),teal,0xa2d5bf);
      }
      for(const r of [1.79,2.24])m.quad(at(a,r,-.19),at(b,r,-.19),at(b,r,.19),at(a,r,.19),r>2?ivory:shade,stone);
    }
    // Little compass-shaped keystone, a solid ornament well above head level.
    const Y=spring+1.53,p=(x:number,y:number,d:number):Point=>[g.x+x,Y+y,g.z+d];
    for(const d of [-.25,.25]){
      m.tri(p(0,.40,d),p(-.30,0,d),p(0,-.40,d),ivory,bronze,teal);
      m.tri(p(0,.40,d),p(0,-.40,d),p(.30,0,d),teal,bronze,ivory);
    }
  }
  return m;
}

// Independent real terrain, not a far horizon prop. Fine local sampling
// captures the grassy flower mound and the surrounding beaches precisely.
export function travelIsletTerrain(){
  const m=new Mesh(),c=travelIslet,step=.4,x0=c.x-c.rx*1.14,z0=c.z-c.rz*1.14;
  const cols=Math.ceil(c.rx*2.28/step),rows=Math.ceil(c.rz*2.28/step);
  let old:Point[]=[],colors:number[]=[];
  for(let j=0;j<=rows;j++){
    const row:Point[]=[],rgb:number[]=[];
    for(let i=0;i<=cols;i++){
      const x=x0+i*step,z=z0+j*step,y=height(x,z);
      const sun=clamp(.55+.16*Math.sin(x*1.25+z*.8)+.22*(height(x+.5,z)-y));
      const turf=mix(0x71a36e,0xd1d985,sun),beach=mix(0xdcb98a,0xffe6ba,sun);
      const road=clamp((.76-Math.abs(x+.16*Math.sin(z)))*2)*clamp((z-58.25)*2)*clamp((63.75-z)*1.5);
      row.push([x,y,z]);rgb.push(mix(beach,mix(turf,0xddcba0,road*.69),clamp((y-.4)*1.12)));
      if(i&&j&&Math.max(y,old[i][1],old[i-1][1],row[i-1][1])>-.6){
        m.tri(old[i-1],old[i],row[i],colors[i-1],colors[i],rgb[i]);
        m.tri(row[i],row[i-1],old[i-1],rgb[i],rgb[i-1],colors[i-1]);
      }
    }
    old=row;colors=rgb;
  }
  return m;
}

export function travelGateFloor(){
  const m=new Mesh();
  for(const g of [hubTravelGate,isletTravelGate]){
    const y=g===hubTravelGate?.145:.08;
    const at=(a:number,r:number):Point=>{const x=g.x+Math.cos(a)*r,z=g.z+Math.sin(a)*r;return[x,height(x,z)+y,z];};
    for(let i=0;i<48;i++){
      const a=i*TAU/48,b=(i+1)*TAU/48;
      m.quad(at(a,1.27),at(b,1.27),at(b,1.52),at(a,1.52),0x6da8a0,0xd7d9bb);
      if(i%6<3)m.quad(at(a,1.06),at(b,1.06),at(b,1.14),at(a,1.14),0xb39c68,0xefd6a9);
    }
  }
  return m;
}

// Sheltered flower lookout. Simple bent trees frame the view without
// obstructing the center route; both trunks have matching collision circles.
export function travelIsletScenery(){
  const m=new Mesh();
  for(const [i,p] of travelTrees.entries()){
    const y=height(p.x,p.z),s=i===0?-1:1;
    const a:Point=[p.x,y-.1,p.z],b:Point=[p.x+s*.11,y+1.05,p.z+.12],c:Point=[p.x+s*.30,y+2.35,p.z+.30];
    m.tube(a,b,p.r,p.r*.64,0xb4946e,9,0x756556);
    m.tube(b,c,p.r*.64,.09,0xbca17b,9,0x756556);
    for(let k=0;k<6;k++){
      const t=k*TAU/6+i*.7;
      const X=c[0]+Math.cos(t)*.67,Z=c[2]+Math.sin(t)*.67,Y=c[1]+.3+.21*Math.sin(k*1.9);
      m.tube(b,[X,Y,Z],.085,.03,0x9a8162,5);
      m.ball(X,Y+.27,Z,.87,.61,.90,k%2?0xa9ce88:0x84b783,0x568b70,9,5);
    }
    m.ball(c[0],c[1]+.75,c[2],.87,.70,.90,0xc0d68e,0x6ca47d,10,5);
  }
  const random=randomStream(),c=travelIslet;
  for(let i=0;i<250;i++){
    const a=random()*TAU,r=.19+.63*random(),x=c.x+Math.cos(a)*c.rx*r,z=c.z+Math.sin(a)*c.rz*r,y=height(x,z),h=.14+.25*random(),w=.025+.035*random();
    if(y<.75||Math.abs(x)<.78&&z>58.0&&z<64.25||Math.hypot(x-isletTravelGate.x,z-isletTravelGate.z)<1.70||Math.hypot(x-travelCrystal.x,z-travelCrystal.z)<.60||travelObstacles.some(p=>Math.hypot(x-p[0],z-p[1])<p[2]+.16))continue;
    m.tri([x-w,y-.015,z],[x+w,y-.015,z+.03],[x+.035,y+h,z+.035],0x568c63,0x8dbd77,0xc4d686,.03);
    if(i%3===0){
      const size=.077+.055*random(),color=i%2?0xf9d9a2:0xe9a7c0;
      for(let k=0;k<5;k++){
        const t=k*TAU/5,dx=size*Math.cos(t),dz=size*Math.sin(t);
        m.tri([x,y+h,z],[x+dx-.44*dz,y+h+.04,z+dz+.44*dx],[x+dx+.44*dz,y+h+.04,z+dz-.44*dx],0xf7dba4,color,color);
      }
    }
  }
  return m;
}

// A worn meadow, not a platform or a quest pad. Only the optional
// northern spur changes color; its walkable surface uses the old height.
function sentryMeadowWeight(x:number,z:number){
  const c=sentryArena,d=Math.hypot(x-c.x,z-c.z);
  return clamp((c.r+.28-d)*1.3);
}
function sentryApproachWeight(x:number,z:number){
  // A gently curved path leads from the main trail to the south opening.
  if(z < -31.4||z > -25.4)return 0;
  const t=clamp((-25.4-z)/6),cx=pathX(-25.4)*(1-t)+(sentryArena.x+.42)*t+.63*Math.sin(t*Math.PI);
  return clamp((.86-Math.abs(x-cx))*1.65)*clamp((z+31.4)*2)*clamp((-25.4-z)*1.75);
}
function sentryMeadowFloor(){
  const m=new Mesh(),c=sentryArena;
  const at=(a:number,r:number,dy=.065):Point=>{
    const x=c.x+Math.cos(a)*r,z=c.z+Math.sin(a)*r;
    return [x,height(x,z)+dy,z];
  };
  // Weathered flat stone remnants, broken by wide entrances. Three
  // short arcs follow the hillside; there are no hidden solid colliders.
  const rock=0xa9ac91,light=0xd4c9a2,moss=0x9ca66f;
  for(let i=0;i<72;i++){
    const a=TAU*i/72,b=TAU*(i+1)/72;
    if((i%24)>13||i%7===5)continue;
    const r=5.28+.17*Math.sin(a*5),w=.31+.12*Math.sin(a*9+1.4);
    m.quad(at(a+.009,r-w),at(b-.009,r-w+.055),at(b-.009,r+w),at(a+.009,r+w),i%4?rock:light,moss);
  }
  // Small patches of flowers outside the worn stone ring. Each patch
  // has an independent deterministic placement, outside traversal turf.
  for(let i=0;i<19;i++){
    const a=i*TAU/19+.16*Math.sin(i*2.7),d=5.75+.22*Math.sin(i*3.1);
    // Keep the southern opening completely clear.
    if(Math.sin(a)>.76)continue;
    for(let k=0;k<4;k++){
      const b=a+(k-1.5)*.045,r=d+.16*Math.sin(i*4.2+k),x=c.x+r*Math.cos(b),z=c.z+r*Math.sin(b),y=height(x,z)+.04;
      const h=.14+.06*Math.sin(i+k*1.7);
      m.tri([x-.025,y,z],[x+.024,y,z],[x+.04,y+h,z],0x75914c,0x75914c,0xa9bf62);
      m.ball(x+.04,y+h,z,.075,.026,.072,i%3===0?0xffe5a0:0xe9e9cf,0xb7bd84,5,2);
    }
  }
  return m;
}

export function terrain() {
  const m = new Mesh(),
    random = randomStream();
  // Bake broad cast shadows and warm patches of sun into the ground.
  const shade = new Float32Array(177 * 177);
  for (const [x, z, r] of obstacles.filter(p => !shrinePosts.includes(p) && p !== stationPost && !nookObstacles.includes(p) && !signObstacles.includes(p) && !grottoObstacles.includes(p) && p !== headlandObstacle && !hubObstacles.includes(p) && !wayfarerObstacles.includes(p) && !coastWindowObstacles.includes(p) && !satelliteObstacles.includes(p) && !puzzleObstacles.includes(p) && !trialPosts.includes(p) && !observationPoleObstacles.includes(p) && !travelObstacles.includes(p))) {
    const tree = r < 1,
      w = tree ? r * 8 : r * 1.6;
    for (let i = 0; i < 177; i++) {
      const dx = i * 0.625 - 55 - x - w * 0.42;
      if (Math.abs(dx) > w * 1.4) continue;
      for (let j = 0; j < 177; j++) {
        const dz = j * 0.625 - 55 - z + w * 0.27;
        const k = j * 177 + i;
        shade[k] = Math.max(
          shade[k],
          clamp(2.2 - (2 * (dx * dx * 0.69 + dz * dz)) / (w * w) + random() * 0.42),
        );
      }
    }
  }
  let last: Point[] = [],
    colors: number[] = [];
  for (let j = 0; j <= 176; j++) {
    const z = j * 0.625 - 55,
      row: Point[] = [],
      c: number[] = [];
    for (let i = 0; i <= 176; i++) {
      const x = i * 0.625 - 55,
        y = height(x, z);
      row.push([x, y, z]);
      const light = clamp(
        0.5 +
          0.18 * Math.sin(x * 0.65 + z * 0.5) +
          0.19 * Math.sin(z * 0.7 - x * 0.17) +
          0.09 * Math.cos(x * 2 + z) +
          0.14 * random() +
          0.66 * (height(x + 1, z) - y),
      );
      const trail = Math.max(lookoutTrail(x, z), ridgeTrail(x, z), ruinTrail(x,z), shrineTrail(x,z), stationTrail(x,z), nookTrail(x,z), windTrailWeight(x,z), grottoTrail(x,z), headlandTrailWeight(x,z), hubTrailWeight(x,z), wayfarerTrailWeight(x,z), coastRavineTrailWeight(x,z), puzzleTrailWeight(x,z), trialTrailWeight(x,z), observationTrailWeight(x,z), clamp(
        (1.53 + 0.35 * Math.cos(z * 0.32) - Math.abs(x - pathX(z))) * 2 + random() * 0.45,
      ));
      const green = mix(0x43ac77, 0xc0df55, light);
      let col = mix(green, mix(0xe4b877, 0xffe6a8, 0.65 * light + random() * 0.3), trail);
      const arena=sentryMeadowWeight(x,z),approach=sentryApproachWeight(x,z);
      if(arena>0)col=mix(col,mix(0x82aa66,0xc0d194,light),arena*.83);
      if(approach>0)col=mix(col,mix(0xbda381,0xe1cf99,light),approach*.55);
      const bank=ruinApproachLift(x,z);
      if(bank>0)col=mix(col,mix(0xa6b29a,0xd3c79c,light),clamp(bank*.28)*(.45+.35*trail));
      const exposed=headlandRockWeight(x,z);
      if(exposed>0)col=mix(col,mix(0x899f90,0xc0ba9b,light),exposed*.9);
      const ravineRock=coastRavineRockWeight(x,z);
      if(ravineRock>0)col=mix(col,mix(0x748f8e,0xbeb9a3,light),ravineRock*.96);
      col = mix(0xffe299, col, clamp(y - 0.6));
      c.push(mix(col, 0x19597a, shade[j * 177 + i] * 0.52));
      if (i && j && y > -0.55) {
        m.tri(last[i - 1], last[i], row[i], colors[i - 1], colors[i], c[i]);
        m.tri(row[i], row[i - 1], last[i - 1], c[i], c[i - 1], colors[i - 1]);
      }
    }
    last = row;
    colors = c;
  }
  for (const markers of [lookoutMarkers().finish(), ridgeMarkers().finish(), ruinMarkers().finish(), shrineMarkers().finish(), stationMarkers().finish(), nookCarpet().finish(), hubPlazaMesh().finish(), wayfarerShelterFloor().finish(), satelliteTerrain().finish(), puzzleCourtyardFloor().finish(), trialCourseFloor().finish(), observationMarkers().finish(), travelIsletTerrain().finish(), travelGateFloor().finish(), sentryMeadowFloor().finish()]) for (let i = 0; i < markers.length; i += 7) {
    const color = (Math.round(markers[i + 3] * 255) << 16) | (Math.round(markers[i + 4] * 255) << 8) | Math.round(markers[i + 5] * 255);
    m.vertex([markers[i], markers[i + 1], markers[i + 2]], color);
  }
  return m;
}

export function meadow() {
  // Cull distant patches without rebuilding the field when the camera moves.
  const tiles = Array.from({ length: 36 }, (_, i) => ({
    x: (i % 6) * 16 - 40,
    z: Math.floor(i / 6) * 16 - 40,
    mesh: new Mesh(),
  }));
  const random = randomStream(), discarded = new Mesh();
  for (let i = 0; i < 27000; i++) {
    const x = random() * 96 - 48,
      z = random() * 96 - 48,
      ground = baseHeight(x,z), y = ground + headlandLift(x,z)+coastRavineLift(x,z)+ruinApproachLift(x,z)- 0.028;
    if (ground - .028 < 1.1) continue;
    // Clear only the indicated trail. Keep consuming the same random
    // stream for the rest of the meadow, including flowers.
    const m = Math.max(lookoutTrail(x, z), ridgeTrail(x, z), ruinTrail(x,z), shrineTrail(x,z), stationTrail(x,z), nookTrail(x,z), windTrailWeight(x,z), headlandTrailWeight(x,z), headlandRockWeight(x,z), hubTrailWeight(x,z), wayfarerTrailWeight(x,z), coastRavineTrailWeight(x,z), coastRavineRockWeight(x,z), puzzleTrailWeight(x,z), trialTrailWeight(x,z), observationTrailWeight(x,z), sentryMeadowWeight(x,z), sentryApproachWeight(x,z)) > .35 ? discarded : tiles[Math.floor((x + 48) / 16) + 6 * Math.floor((z + 48) / 16)].mesh;
    if (m === discarded) discarded.clear();
    const edge = Math.abs(x - pathX(z)) - 1.35 - 0.35 * Math.cos(z * 0.32);
    if (edge < 0) {
      if (random() < 0.18)
        m.ball(x, y + 0.028, z, 0.06 + random() * 0.12, 0.02, 0.08, 0xffedb5, 0xc89562, 5, 2);
      continue;
    }
    const patch = Math.sin(0.91 * x + 0.4 * z) + Math.sin(1.43 * z - 0.7 * x);
    const h = (0.13 + random() * 0.26) * clamp(edge + 0.23),
      w = 0.028 + random() * 0.048;
    const top = mix(0x83d944, 0xe3f469, random());
    for (let k = -1; k <= 1; k++) {
      const u = x + k * 0.11;
      m.tri(
        [u - w, y, z],
        [u + w, y, z + 0.04],
        [u + 0.035 + k * 0.088, y + h * (1 - 0.23 * Math.abs(k)), z + 0.053],
        0x57b958,
        0x78bd4b,
        top,
        0.09,
      );
    }
    if (edge < 0.4 || (patch < 0.58 && random() > 0.034)) continue;
    const a = random(),
      col = a < 0.46 ? 0xfffef0 : a < 0.72 ? 0xffc326 : a < 0.84 ? 0xff88a2 : 0xb8a1ff;
    const v = y + h + 0.075;
    m.tri([x - 0.018, y, z], [x + 0.018, y, z], [x, v, z], 0x35864c);
    for (let k = 0; k < 5; k++) {
      const t = (k * TAU) / 5,
        dx = 0.128 * Math.cos(t),
        dz = 0.128 * Math.sin(t);
      m.tri(
        [x, v, z],
        [x + dx - 0.44 * dz, v + 0.052 - 0.36 * dz, z + dz + 0.44 * dx],
        [x + dx + 0.44 * dz, v + 0.052 - 0.36 * dz, z + dz - 0.44 * dx],
        0xffb52b,
        col,
        col,
      );
    }
  }
  return tiles;
}

export function village() {
  const m = new Mesh(),
    random = randomStream();
  const crowns:{x:number;y:number;z:number;s:number;mesh:Mesh}[]=[];
  const trunks:{x:number;y:number;z:number;s:number;first:number;count:number}[]=[];
  for (const [index, [x, z, s]] of trees.entries()) {
    const y = height(x, z), crown=new Mesh(),first=m.finish().length/7;
    crowns.push({x,y:y+5.1*s,z,s,mesh:crown});
    m.tube([x, y - 0.45, z], [x - 0.2, y + 4.4 * s, z], 0.41 * s, 0.17 * s, 0x905637);
    const pink = index % 4 === 0;
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4,
        r = i === 0 ? 0 : 1.75 * s * random() ** 0.34;
      const X = x + r * Math.sin(a),
        Z = z + r * Math.cos(a),
        Y = y + (5.8 - r / s + random() * 0.92) * s;
      if (i < 6) m.tube([x, y + 2 * s, z], [X, Y, Z], 0.19 * s, 0.07, 0x88503a, 6);
      const color = pink ? mix(0xff9fbb, 0xffe3d8, random()) : mix(0x70c740, 0xe2ed57, random());
      crown.ball(X, Y, Z, 1.94 * s, 1.52 * s, 1.78 * s, color, pink ? 0xc9588b : 0x197564, 9, 6, true);
      for (let j = 0; j < 4; j++) {
        const b = random() * TAU;
        crown.ball(
          X + Math.cos(b) * 1.6 * s,
          Y + random() * s - 0.4,
          Z + Math.sin(b) * 1.5 * s,
          0.62 * s,
          0.56 * s,
          0.7 * s,
          color,
          pink ? 0xe373a4 : 0x3e9e56,
          6,
          4,
          true,
        );
      }
    }
    trunks.push({x,y,z,s,first,count:m.finish().length/7-first});
  }
  for (const [x, z, s] of [...mills, ...houses.map(([x, z]) => [x, z, 0])]) {
    const y = height(x, z),
      h = s ? 7 * s : 3.4,
      w = s ? 2 * s : 2.26,
      r = s ? w * 0.7 : w;
    const pillar = (base: number, top: number, a: number, b: number, color: number) =>
      m.tube([x, y + base, z], [x, y + top, z], a, b, color, 12);
    pillar(-1.6, h, w, r, 0xfff4d8);
    pillar(-1.55, 0.55, w + 0.06, w, 0x8e8290);
    pillar(h - 0.45, h, r + 0.1, r + 0.1, 0x824138);
    pillar(h, h + 2.35, r + 0.49, 0.08, s ? 0x357598 : 0xe65737);
    pillar(h + 0.18, h + 0.25, r + 0.44, r + 0.39, s ? 0x54a5ae : 0xff9f58);
    pillar(h + 2.27, h + 2.72, 0.1, 0.036, 0xe9953c);
    for (let k = 0; k < 8; k++) {
      const a = (k * TAU) / 8,
        sn = Math.sin(a),
        cs = Math.cos(a);
      const window = (Y: number, R: number, W: number, H: number, c: number) => {
        const x0 = x + R * sn,
          z0 = z + R * cs;
        m.quad(
          [x0 - cs * W, Y, z0 + sn * W],
          [x0 + cs * W, Y, z0 - sn * W],
          [x0 + cs * W, Y + H, z0 - sn * W],
          [x0 - cs * W, Y + H, z0 + sn * W],
          c,
        );
      };
      const door = k === 0;
      window(y + (door ? -0.45 : 1), w + 0.024, door ? 0.61 : 0.36, door ? 2.63 : 1.1, 0x784034);
      window(
        y + (door ? -0.44 : 1.1),
        w + 0.045,
        door ? 0.44 : 0.26,
        door ? 2.5 : 0.85,
        door ? 0x325779 : 0x417399,
      );
      if (s) window(y + h - 2.25, r + 0.25, 0.22, 0.85, 0x294965);
    }
  }
  for (let i = 0; i < 95; i++) {
    const a = random() * TAU,
      r = 31 + random() * 19,
      x = r * Math.cos(a),
      z = r * Math.sin(a),
      w = 0.28 + random() * 0.83;
    m.ball(x, height(x, z) - 0.22, z, w, w * 0.73, w * 0.9, 0xc5c9b9, 0x616d86, 7, 5, true);
  }
  for(const ruin of [windRuinMesh().finish(),windShrine().finish(),stationFrame().finish(),restPavilion().finish(),windTrailSigns().finish(),mossGrottoMesh().finish(),headlandBeacon().finish(),hubGatewayMesh().finish(),wayfarerShelterMesh().finish(),coastWindowMesh().finish(),satelliteScenery().finish(),puzzleCourtyard().finish(),trialCourseFlags().finish(),travelGateMesh().finish(),travelIsletScenery().finish()]) for(let i=0;i<ruin.length;i+=7){
    const color=(Math.round(ruin[i+3]*255)<<16)|(Math.round(ruin[i+4]*255)<<8)|Math.round(ruin[i+5]*255);
    m.vertex([ruin[i],ruin[i+1],ruin[i+2]],color);
  }
  const pennants=observationPennants().finish();
  for(let i=0;i<pennants.length;i+=7){
    const color=(Math.round(pennants[i+3]*255)<<16)|(Math.round(pennants[i+4]*255)<<8)|Math.round(pennants[i+5]*255);
    m.vertex([pennants[i],pennants[i+1],pennants[i+2]],color,pennants[i+6]);
  }
  return {mesh:m,crowns,trunks};
}

export function sails() {
  const m = new Mesh();
  for (let i = 0; i < 4; i++) {
    const c = Math.cos((i * TAU) / 4),
      s = Math.sin((i * TAU) / 4);
    const p = (u: number, v: number, z = 0): Point => [c * u - s * v, s * u + c * v, z];
    m.tube(p(0, 0), p(4.5, 0), 0.12, 0.07, 0x804437);
    m.quad(p(1, 0), p(4.36, 0), p(4.36, 0.98), p(1, 0.42), 0xffda92, 0xfffdef);
    for (const a of [1, 3.8, 4.2])
      m.quad(
        p(a, 0, 0.02),
        p(a + 0.11, 0, 0.02),
        p(a + 0.11, 0.29 + 0.16 * a, 0.02),
        p(a, 0.29 + 0.16 * a, 0.02),
        0xdf5937,
      );
  }
  m.ball(0, 0, 0, 0.39, 0.39, 0.4, 0xffbd4a);
  return m;
}

// Layers of distant crags and luminous cloud banks surround the island.
export function horizon() {
  return archipelago();
}
