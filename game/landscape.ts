import { Mesh, Point, TAU, clamp, mix } from './mesh';

// Decorative geography only: this horizon does not participate in the
// playable island's terrain, triggers, route markers or collision model.
// A single deterministic mesh is uploaded once, as with the old horizon.
function stream(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

type Palette = { shore: number; cliff: number; shade: number; seam: number; moss: number; sun: number };
const near: Palette = { shore: 0xd0c3a0, cliff: 0x929e94, shade: 0x506f86, seam: 0xb5b9a6, moss: 0x4f896c, sun: 0xa2c58a };
const middle: Palette = { shore: 0xa8c6b6, cliff: 0x759cab, shade: 0x557c9c, seam: 0x91b3c1, moss: 0x6da4ad, sun: 0x9ec5b8 };
const far: Palette = { shore: 0xb4d0d5, cliff: 0x9abcca, shade: 0x85acc0, seam: 0xa2c2d2, moss: 0x92b9c9, sun: 0xb1ced2 };

type Island = {
  x: number; z: number; width: number; length: number; height: number;
  yaw: number; seed: number; palette: Palette; style: 'ridge' | 'mesa' | 'hill';
  altitude?: number; teeth?: boolean; midland?: boolean;
};

// Connected cross-sections, not superposed cones. Every coastline has a
// coherent silhouette from any orbit angle. The gently folded turf shares
// its actual edge with the stone and includes asymmetrical raised ridges.
function island(m: Mesh, f: Island) {
  const random = stream(f.seed), n = f.altitude ? 22 : 28;
  const phase = random() * TAU, q = random() * TAU;
  // The actual nine nearby headlands have broad vegetated shoulders.
  // Keep the little satellites, far silhouettes and all floating islands
  // on their existing profiles. The middle layer gets distinct uplands.
  const wooded=f.teeth&&!f.altitude;
  // The sheltered middle layer creates the transition from nearby woods
  // to the hazy horizon. The two shoreline rings are left untouched.
  // Broad terraced mesas and narrow uplifted ridges use the same strips.
  const upland=f.midland===true;
  const levels = upland ? (f.style==='mesa'
    ? [[1.02,.02],[.97,.10],[.91,.21],[.86,.46],[.80,.60],[.74,.72],[.64,.84],[.45,.90],[.21,.93]]
    : [[1.02,.01],[.96,.08],[.89,.14],[.80,.33],[.73,.46],[.66,.57],[.52,.76],[.36,.91],[.17,.96]])
    : wooded ? (f.style==='mesa'
    ? [[1.02,.02],[.97,.10],[.91,.20],[.88,.55],[.86,.68],[.79,.79],[.68,.88],[.46,.94],[.23,.97]]
    : f.style==='ridge'
      ? [[1.02,.01],[.96,.08],[.89,.14],[.83,.34],[.78,.44],[.75,.57],[.60,.70],[.43,.83],[.24,.87]]
      : [[1.02,.01],[.96,.07],[.89,.15],[.81,.31],[.73,.41],[.67,.53],[.58,.69],[.43,.83],[.21,.94]])
    : f.style === 'mesa'
    ? [[1.02, .02], [.97, .10], [.91, .21], [.88, .66], [.85, .72], [.83, .78], [.65, .86], [.42, .94], [.18, .96]]
    : f.style === 'ridge'
      ? [[1.02, .01], [.96, .08], [.89, .14], [.83, .39], [.78, .43], [.75, .48], [.60, .67], [.39, .84], [.18, .86]]
      : [[1.02, .01], [.96, .07], [.89, .17], [.83, .29], [.78, .33], [.74, .40], [.57, .64], [.39, .83], [.17, .94]];
  const base = f.altitude ?? -.8, rotation = f.yaw;
  function outline(a: number) {
    return 1 + .14 * Math.sin(a * 2 + phase) + .09 * Math.cos(a * 3 + q) + .045 * Math.sin(a * 5 - phase);
  }
  // A continuous seeded ridge/cleft profile: broad recessed faces and
  // narrower outcropping ribs alternate around the same nine rings.
  // Use only inward displacement from each original vertex; coastline,
  // buffer size, and the conservative shore/collision envelope remain.
  function relief(a:number){
    const broad=.5+.5*Math.sin(a*(f.style==='mesa'?4:3)+phase);
    const narrow=.5+.5*Math.cos(a*7-q+Math.sin(a*2+phase)*.7);
    return {cleft:Math.pow(broad,2)*(.54+.46*narrow),rib:Math.pow(1-broad,2)*(.58+.42*narrow)};
  }
  function point(a: number, radius: number, yFactor: number, ring: number): Point {
    // Keep the original shoreline exactly. Higher rings have coherent
    // fluted cliffs and broad asymmetric shoulders, not repeated cones.
    const erosion = ring>=2&&ring<=5 ? .028*Math.sin(a*7+phase)*Math.sin((ring-1)*Math.PI/5) : 0;
    const o = outline(a)+erosion;
    const sway = .11 * yFactor;
    const crestAxis=Math.cos(a-q),crestPair=Math.cos(2*(a-q));
    const shoulder=wooded&&ring>=3&&ring<levels.length?
      1+([.026,.041,.067,.115,.132,.093][ring-3])*(.65*crestAxis+.35*Math.cos(a*2+phase)):1;
    const stretch=ring>=6&&ring<levels.length ? (f.style==='ridge'?1+.17*crestPair+.10*crestAxis:f.style==='hill'?1+.11*crestAxis:1+.08*crestAxis) : 1;
    const u = Math.cos(a) * radius * o * stretch * shoulder * f.width + sway * f.width * Math.sin(q);
    const v = Math.sin(a) * radius * o * stretch * shoulder * f.length + sway * f.length * Math.cos(q);
    const h = Math.sin(a * 2 + phase) * .11 + Math.sin(a * 3 + q) * .052;
    let undulation = (ring < 3 ? .10 : ring < 6 ? .82 : .48) * h;
    if(ring>=3&&ring<6)undulation+=.11*Math.cos(a-phase)*radius;
    if(ring>=6&&ring<levels.length){
      // A crag has two unequal high points separated by a lower saddle.
      // The broad peak on a hill has only one soft displaced shoulder;
      // the mesa remains a weathered plateau.
      if(f.style==='ridge')undulation+=([.075,.145,.090][ring-6])*crestPair+.047*crestAxis;
      else if(f.style==='hill')undulation+=.047*crestAxis+.022*Math.sin(a*3+phase);
      else undulation*=.52;
    }else if(ring===levels.length){
      // The central cap closes the surface, just below the higher crests.
      // Do not turn every island into another pointed summit.
      undulation=f.style==='ridge'?-.13:f.style==='mesa'?-.034:-.021;
    }
    if(wooded&&ring>=2&&ring<levels.length){
      // A low saddle and a broader rising shoulder cut across the ring
      // silhouettes. The skirt stays fixed, and the same fold flows
      // through all upper sections instead of repeating horizontal belts.
      const shelf=.67*Math.cos(a-q)+.33*Math.sin(2*a+phase);
      undulation+=([.017,.043,.063,.078,.073,.065,.037][ring-2])*shelf;
    }
    if(upland&&ring>=3&&ring<levels.length){
      // A sloping bench on the mesas, long asymmetric saddles on ridges:
      // each seeded landform has a sunward slope and a sheltered cleft
      // rather than a repeating cone or flat belt.
      const k=ring-3,fold=.66*Math.sin(a-q)+.34*Math.cos(2*a+phase);
      if(f.style==='mesa'){
        undulation+=([.075,.10,.12,.105,.071,.04][k])*fold;
      }else{
        const split=.65*crestPair+.35*Math.cos(3*a+phase);
        undulation+=([.058,.09,.11,.14,.17,.082][k])*split+.055*crestAxis;
      }
    }else if(upland&&ring===levels.length){
      // The centre is below the higher ridge shoulders but remains a
      // continuous capped surface, without another isolated summit.
      undulation=f.style==='ridge'?-.095:-.055;
    }
    const stone=relief(a);
    // Water-level and hanging roots retain their exact shared rim.
    // On the slope, each stratum follows the same broad cleft, tapering
    // toward the crest. Different profiles read as separate landforms.
    const influence=ring>=2&&ring<levels.length?[.025,.095,.105,.115,.12,.15,.17][ring-2]:0;
    const recess=1-influence*stone.cleft;
    const exposedShoulder=ring>=3&&ring<6? .036: ring>=6&&ring<levels.length?.076:0;
    const yRecess=exposedShoulder*stone.cleft;
    return [f.x + (u * Math.cos(rotation) - v * Math.sin(rotation))*recess, base + f.height * Math.max(.003, yFactor + undulation-yRecess), f.z + (u * Math.sin(rotation) + v * Math.cos(rotation))*recess];
  }
  function woodlandTone(a:number,ring:number,lit:number){
    // Wide canopied valleys and a few sunlit clearings. Use a coherent
    // low-frequency patch field across neighbouring rings rather than
    // randomly painting each face or stamping circles on the slope.
    const patch=clamp(.48+.32*Math.sin(a*3+phase+ring*.18)+.21*Math.cos(a*5-q-ring*.11));
    const forest=mix(0x356f56,0x6da468,clamp(.16+lit*.83));
    const grass=mix(0x71aa68,0xb8ce87,clamp(.12+lit*.88));
    return mix(grass,forest,clamp(.24+patch*.85));
  }
  function tint(a: number, ring: number) {
    // Same sun direction as meadow/trees, with baked strata for tangent
    // readability on low-spec GPUs. The further rings are cooler/paler.
    const lit = clamp(.54 - .35 * Math.cos(a + rotation) + .22 * Math.sin(a + rotation));
    const shade = mix(f.palette.shade, f.palette.cliff, lit);
    const grain = .06 * Math.sin(a * 13 + phase);
    if (ring < 2) return mix(shade, f.palette.shore, clamp((ring === 0 ? .8 : .56) + lit * .19));
    if (ring < 5) {
      const {cleft,rib}=relief(a);
      // Broad exposed ribs carry warm chalk; cut channels keep cool
      // stone shade. The existing per-pixel sediment detail still
      // follows the same face without any texture lookup or extra pass.
      const mineral=mix(shade,f.palette.seam,clamp((ring===3?.17:.38)+grain+.29*rib-.18*cleft));
      const cut=mix(mineral,f.palette.shade,.61*cleft);
      const mineralFace=mix(cut,mix(f.palette.seam,f.palette.shore,.42),rib*(ring===4?.56:.41));
      if(upland&&ring>=3){
        // Keep the atmospheric middle palette but carry a little warm
        // upper-slope mineral into the ridge's bright face.
        const shelf=f.style==='mesa'?.24:.12;
        const shoulder=mix(f.palette.moss,f.palette.sun,clamp(.17+.66*lit));
        return mix(mineralFace,shoulder,shelf*clamp(.27+.77*cleft));
      }
      if(!wooded||ring<3)return mineralFace;
      // On a hill green extends further down into sheltered gullies;
      // cliffs keep pale exposed ribs and a clean wave-washed shore.
      const margin=f.style==='hill'?(ring===3?.34:.67):f.style==='ridge'?(ring===3?.12:.49):(ring===3?0:.31);
      return mix(mineralFace,woodlandTone(a,ring,lit),margin*clamp(.14+.88*cleft-.26*rib));
    }
    const green=mix(f.palette.moss, f.palette.sun, clamp(lit * .64 + .14 + ring * .025 + grain));
    // Sparse rock ribs in the turf, rather than a perfectly horizontal
    // green cap. Distant islands still use their existing hazy palette.
    const ribs=ring>=6 ? clamp((Math.sin(a*5+q+ring*.36)-.30)*.68)*.50 : .10;
    const rock=relief(a),pocket=ring>=5?rock.cleft*(ring===5?.37:.25):0;
    const foldedGreen=mix(green,f.palette.moss,pocket);
    // Exposed ribs interrupt the grass edge on a few broad columns,
    // then taper toward the peaks. Pull cool mineral colour upward
    // along the same channels rather than painting a second flat belt.
    const exposed=ring===5?.84:ring===6?.73:ring===7?.44:.26;
    const warmRib=mix(f.palette.cliff,f.palette.seam,clamp(.24+.54*lit));
    const woodedGreen=wooded?mix(foldedGreen,woodlandTone(a,ring,lit),.86):
      upland?mix(foldedGreen,f.palette.sun,clamp(.12+.18*lit+.14*Math.sin(a*2+phase))):foldedGreen;
    return mix(woodedGreen,warmRib,clamp(ribs+rock.rib*exposed*(wooded?.72:1)));
  }
  const upper:Point[][]=[];
  // The existing per-vertex wind channel is unused by static horizon
  // meshes. Negative values mark only near wooded turf, fading into the
  // adjoining untouched cliffs. There is no motion or extra material.
  const woodlandWeight=(a:number,k:number)=>{
    if(!wooded||k<4)return 0;
    const patch=clamp(.48+.32*Math.sin(a*3+phase+k*.18)+.21*Math.cos(a*5-q-k*.11));
    return -(k===4?.09:k===5?.40:1)*(.38+.62*patch);
  };
  let previous: Point[] = [], colors: number[] = [],woods:number[]=[];
  for (let k = 0; k < levels.length; k++) {
    const [rad, elev] = levels[k], row: Point[] = [], next: number[] = [],wood:number[]=[];
    for (let i = 0; i <= n; i++) {
      const a = i * TAU / n;
      row.push(point(a, rad, elev, k)); next.push(tint(a, k));wood.push(woodlandWeight(a,k));
      if (i && k) {
        if(wooded){
          m.vertex(previous[i-1],colors[i-1],woods[i-1]);m.vertex(previous[i],colors[i],woods[i]);m.vertex(row[i],next[i],wood[i]);
          m.vertex(row[i],next[i],wood[i]);m.vertex(row[i-1],next[i-1],wood[i-1]);m.vertex(previous[i-1],colors[i-1],woods[i-1]);
        }else{
          m.tri(previous[i - 1], previous[i], row[i], colors[i - 1], colors[i], next[i]);
          m.tri(row[i], row[i - 1], previous[i - 1], next[i], next[i - 1], colors[i - 1]);
        }
        if(f.teeth)upper.push([previous[i-1],previous[i],row[i]],[row[i],row[i-1],previous[i-1]]);
      }
    }
    previous = row; colors = next;woods=wood;
  }
  const crown = point(q, 0, 1, levels.length);
  for (let i = 1; i <= n; i++){
    if(wooded){
      m.vertex(previous[i-1],colors[i-1],woods[i-1]);m.vertex(previous[i],colors[i],woods[i]);m.vertex(crown,woodlandTone(q,9,.78),woodlandWeight(q,9));
    }else m.tri(previous[i - 1], previous[i], crown, colors[i - 1], colors[i], f.palette.sun);
    if(f.teeth)upper.push([previous[i-1],previous[i],crown]);
  }
  if (f.altitude) {
    // The hanging mass has a weathered irregular root, not an inverted
    // geometric cone. Its anchored upper rim is the same shoreline.
    let last = Array.from({ length: n + 1 }, (_, i) => point(i * TAU / n, levels[0][0], levels[0][1], 0));
    const depth = f.height * .8 + Math.max(f.width, f.length) * .36;
    for (const [radius, down] of [[.85, .24], [.64, .62], [.22, .94]] as const) {
      const row: Point[] = [];
      for (let i = 0; i <= n; i++) {
        const a = i * TAU / n, p = point(a, radius, 0, 0);
        p[1] = base - depth * down * (1 + .09 * Math.sin(a * 5 + q));
        p[0] += .14 * f.width * down; row.push(p);
        if (i) {
          const light = clamp(.42 + .24 * Math.sin(a + rotation));
          const top = mix(f.palette.shade, f.palette.cliff, light * (1 - down));
          m.tri(last[i - 1], last[i], row[i], top, top, f.palette.shade);
          m.tri(row[i], row[i - 1], last[i - 1], f.palette.shade, f.palette.shade, top);
        }
      }
      last = row;
    }
    const bottom: Point = [f.x + .14 * f.width, base - depth, f.z];
    for (let i = 1; i <= n; i++) m.tri(last[i - 1], last[i], bottom, f.palette.shade);
  }
  if (f.teeth) {
    // Small low-poly stands of cypress-like silhouettes on the green top;
    // far islands are left as broad simple shapes. Nothing is interactable.
    for (let i = 0; i < (f.altitude ? 3 : 7); i++) {
      const a = i * 2.4 + phase, r = .22 + random() * .28;
      const p = point(a, r, .84, 7), h = 1.7 + random() * 2.3;
      // Ground the narrow decorative cypresses on the actual triangulated
      // slope, including every point of the base rim, rather than letting
      // a horizontal cone appear to hover above slanted terrain.
      const surfaceAt=(x:number,z:number)=>{
        let surface=-Infinity;
        for(const [A,B,C] of upper){
          const ux=B[0]-A[0],uz=B[2]-A[2],vx=C[0]-A[0],vz=C[2]-A[2],dx=x-A[0],dz=z-A[2],det=ux*vz-uz*vx;
          if(Math.abs(det)<1e-8)continue;
          const s=(dx*vz-dz*vx)/det,t=(ux*dz-uz*dx)/det;
          if(s>=-1e-8&&t>=-1e-8&&s+t<=1+1e-8)surface=Math.max(surface,A[1]+s*(B[1]-A[1])+t*(C[1]-A[1]));
        }
        return Number.isFinite(surface)?surface:p[1];
      };
      if(wooded){
        // Each old 24-triangle tree becomes a staggered pair of 12
        // triangle evergreens. Their four independent roots are sampled
        // against the real upper mesh; the taper and varying height
        // break up the old isolated, identical tall cone silhouettes.
        for(let k=0;k<2;k++){
          const side=k===0?-1:1,axis=a+rotation+.42*Math.sin(q+i);
          const shift=side*(.66+.23*h),baseX=p[0]+Math.cos(axis)*shift,baseZ=p[2]+Math.sin(axis)*shift;
          const H=h*(k===0?.81:.61+.11*Math.sin(i*2.39+phase));
          let X=baseX,Z=baseZ,width=H*(.24+.055*Math.sin(i*1.72+k)),best=Infinity;
          // Prefer the nearest locally sheltered patch for a tree,
          // rather than stretching one crown athwart a sharp ridge.
          // One-time mesh construction; no per-frame terrain queries.
          for(const [u,v] of [[0,0],[.45,0],[-.45,0],[0,.45],[0,-.45],[.32,.32],[-.32,.32],[.32,-.32],[-.32,-.32]]){
            const xx=baseX+u,zz=baseZ+v,g=surfaceAt(xx,zz),R=width+.20*H;
            const y=[g,surfaceAt(xx+R,zz),surfaceAt(xx-R,zz),surfaceAt(xx,zz+R),surfaceAt(xx,zz-R)];
            const cost=Math.max(...y)-Math.min(...y)+.35*Math.hypot(u,v);
            if(cost<best){best=cost;X=xx;Z=zz;}
          }
          if(best>H*.68)width*=clamp(H*.68/best,.60,1);
          const ground=surfaceAt(X,Z);
          const lo:Point[]=[],shoulder:Point[]=[],colors:number[]=[];
          for(let j=0;j<4;j++){
            const angle=axis+j*TAU/4+.14*k,dx=Math.cos(angle),dz=Math.sin(angle),R=width*(.91+.09*Math.sin(j*3.1+i));
            const xx=X+dx*R,zz=Z+dz*R;
            // Each pillar touches varying slope heights, no horizontal
            // shelf that floats at the foot of the tree.
            lo.push([xx,surfaceAt(xx,zz)-.28,zz]);
            const sx=X+dx*R*.60+.10*H,sz=Z+dz*R*.60;
            shoulder.push([sx,Math.max(ground+H*.47+Math.sin(j*2.4+i)*.055*H,surfaceAt(sx,sz)+H*.23),sz]);
            colors.push(mix(0x295a4c,0x78a565,clamp(.60-.37*dx+.22*dz)));
          }
          const tx=X+.19*H,tz=Z+.035*H;
          const tip:Point=[tx,Math.max(ground+H,surfaceAt(tx,tz)+H*.80,...shoulder.map(v=>v[1]+H*.20)),tz];
          for(let j=0;j<4;j++){
            const b=(j+1)%4;
            m.tri(lo[j],lo[b],shoulder[b],colors[j],colors[b],colors[b]);
            m.tri(shoulder[b],shoulder[j],lo[j],colors[b],colors[j],colors[j]);
            m.tri(shoulder[j],shoulder[b],tip,colors[j],colors[b],0x83a96e);
          }
        }
        continue;
      }
      p[1]=surfaceAt(p[0],p[2])-.58;
      const tip:Point=[p[0]+.23,p[1]+h,p[2]],lo:Point[]=[],hi:Point[]=[];
      for(let j=0;j<=6;j++){
        const a=j*TAU/6,dx=Math.cos(a),dz=Math.sin(a),X=p[0]+dx*h*.26,Z=p[2]+dz*h*.26;
        lo.push([X,surfaceAt(X,Z)-.58,Z]);hi.push([tip[0]+dx*.055,tip[1],tip[2]+dz*.055]);
        if(j){
          const col=mix(f.palette.shade,mix(f.palette.moss,f.palette.sun,.22),clamp(.65-.42*dx+.22*dz));
          m.tri(lo[j-1],lo[j],hi[j],col);m.tri(p,lo[j],lo[j-1],f.palette.shade);
          m.tri(lo[j-1],hi[j],hi[j-1],col);m.tri(tip,hi[j-1],hi[j],col);
        }
      }
    }
  }
}

// A cloud bank has a shared underside and interlocking, rounded upper
// silhouettes, not seven independently lit ellipsoids. A closed shell
// with 15 sides and 22 intervals retains exactly 630 triangles: the same
// 7 × 90 triangle budget as the old bank. Its long axis lies tangent to
// the horizon; the soft per-vertex sky palette remains shader-compatible.
type CloudLobe={h:number;w:number;d:number};
function cloudBank(m:Mesh,a:number,x:number,y:number,z:number,lobes:readonly CloudLobe[],index:number){
  const sides=15,intervals=22;
  const tangent=[Math.cos(a),-Math.sin(a)],forward=[Math.sin(a),Math.cos(a)];
  const phase=lobes[0].w*.51+lobes[6].d*.32;
  // Deliberately unequal domes. The central two peaks carry most of the
  // volume while end wisps taper off, and different bank seeds keep the
  // sky from becoming a repeating string of identical shapes.
  const peak=index%2===0?2:4;
  const puffs=lobes.map((l,i)=>({
    along:(i-3)*8.6+1.4*Math.sin(i*2.7+phase),
    h:l.h*(i===peak?1.26:i===3?1.14:i===6||i===0?.85:1.04),
    w:l.w*(.82+.13*Math.cos(i*1.9+phase)),
    d:l.d*(.83+.14*Math.sin(i*1.4+phase)),
    base:y+.49*l.h+1.4*Math.sin(i*1.35+phase),
    depth:2.55*Math.cos(i*1.7+phase),
  }));
  const leftP=puffs.reduce((a,b)=>a.along-a.w<b.along-b.w?a:b),rightP=puffs.reduce((a,b)=>a.along+a.w>b.along+b.w?a:b);
  const left=leftP.along-leftP.w,right=rightP.along+rightP.w;
  const smoothMax=(a:number,b:number,k:number)=>{
    const h=Math.max(0,k-Math.abs(a-b))/k;
    return Math.max(a,b)+h*h*k*.25;
  };
  function point(u:number,v:number):Point{
    const along=left+(right-left)*u;
    if(u===0||u===1){const p=u===0?leftP:rightP;return [x+tangent[0]*along+forward[0]*p.depth,p.base,z+tangent[1]*along+forward[1]*p.depth];}
    let top=-Infinity,bottom=Infinity,far=-Infinity,near=Infinity;
    // Take the smooth outer envelope of overlapping ellipsoid slices.
    // This rounds the tops of the domes without drawing or shading each
    // puff separately. It also removes internal intersection surfaces.
    for(const p of puffs){
      const s=(along-p.along)/p.w;
      if(Math.abs(s)>1+1e-8)continue;
      const r=Math.sqrt(Math.max(0,1-s*s));
      const hi=p.base+p.h*r,lo=p.base-p.h*r;
      const back=p.depth+p.d*r,front=p.depth-p.d*r;
      top=Number.isFinite(top)?smoothMax(top,hi,2.1):hi;
      bottom=Number.isFinite(bottom)?-smoothMax(-bottom,-lo,2.1):lo;
      far=Number.isFinite(far)?smoothMax(far,back,1.7):back;
      near=Number.isFinite(near)?-smoothMax(-near,-front,1.7):front;
    }
    if(!Number.isFinite(top))throw new Error('disconnected cloud envelope');
    const q=Math.sin(v),r=Math.cos(v);
    // Common cool underside is a little flatter than the upper billows.
    const ripple=1+.07*Math.sin(v*3+9*u+phase)+.035*Math.cos(v*5-11*u+phase);
    const centerY=(top+bottom)*.5,vertical=(top-bottom)*.5;
    const yLevel=centerY+vertical*(q<0?-Math.pow(-q,.72):q*ripple);
    const depth=(far+near)*.5+(far-near)*.5*r*ripple;
    return [x+tangent[0]*along+forward[0]*depth,yLevel,z+tangent[1]*along+forward[1]*depth];
  }
  function tint(u:number,v:number){
    // Shading follows the shared sculpted shell normal, so overlapping
    // puffs don't reset the shade at every join. Same sun vector and
    // source colour locus as the existing distant cloud shader.
    const eps=.002;
    const p0=point(Math.max(0,u-eps),v),p1=point(Math.min(1,u+eps),v);
    const q0=point(u,v-eps),q1=point(u,v+eps);
    const U=p1.map((x,i)=>x-p0[i]),V=q1.map((x,i)=>x-q0[i]);
    let nx=U[1]*V[2]-U[2]*V[1],ny=U[2]*V[0]-U[0]*V[2],nz=U[0]*V[1]-U[1]*V[0];
    const len=Math.hypot(nx,ny,nz);
    if(u<1e-9||u>1-1e-9||len<.000001){nx=tangent[0]*(u<.5?-1:1);ny=0;nz=tangent[1]*(u<.5?-1:1);}else{nx/=len;ny/=len;nz/=len;}
    const l=ny*.78-nx*.56+nz*.28;
    const soft=.48+.58*l;
    // A broad illuminated top and cooler lower shelf; the ramp is
    // preserved exactly, allowing existing mother-of-pearl grading.
    return mix(0xb5d8e8,0xfffff9,clamp(soft));
  }
  let last:Point[]=[],lastColor:number[]=[];
  for(let k=0;k<=intervals;k++){
    const u=(1-Math.cos(Math.PI*k/intervals))*0.5,row:Point[]=[],color:number[]=[];
    for(let j=0;j<=sides;j++){
      const v=((j%sides)+(k%2)*.5)*TAU/sides;
      row.push(point(u,v));color.push(tint(u,v));
      if(k&&j){
        if(k>1)m.tri(last[j-1],last[j],row[j],lastColor[j-1],lastColor[j],color[j]);
        if(k<intervals)m.tri(row[j],row[j-1],last[j-1],color[j],color[j-1],lastColor[j-1]);
      }
    }
    last=row;lastColor=color;
  }
}

export type HorizonSpan={first:number;count:number};
export function archipelago(spans?:HorizonSpan[]) {
  const m = new Mesh(), random = stream(24019);
  const add = (a: number, r: number, width: number, length: number, height: number, palette: Palette,
    style: Island['style'], altitude?: number, teeth = false, offsetX=0,offsetZ=0,midland=false) => {
    const first=m.finish().length/7;
    island(m, { x: Math.sin(a) * r+offsetX, z: Math.cos(a) * r+offsetZ, width, length, height, palette, style,
      yaw: a + .25 + random() * 1.8, seed: Math.floor(random() * 0x1000000), altitude, teeth, midland });
    if(spans)spans.push({first,count:m.finish().length/7-first});
  };
  // Widely spaced near silhouettes. The gaps show actual open ocean and
  // the more muted archipelago behind them. No decorative cliffs enter the
  // 50-unit playable shore (nearest possible radius > 60).
  for (let i = 0; i < 9; i++) {
    const a = i * TAU / 9 + .09 * Math.sin(i * 5.2) + .18;
    const r=95+random()*12,w=14+random()*10,l=11+random()*9,h=13+random()*15;
    // The west-facing near mesa formerly occupied the new connected
    // mainland's approach. Pull just that decorative span out to sea,
    // where it now reads as a slimmer twin-crest ridge against the
    // broader middle layer. Preserve the seed stream and all other islands.
    const west=i===6;
    // The north-west near headland (span 9) is now offshore of the
    // connected northern extension: translate the whole silhouette
    // twelve metres west. The northeast near span 5 is also offset
    // twenty metres east of Stone Terraces (formerly a backdrop wall
    // only a few metres beyond its shore). Near neighbours stay separate.
    add(a+(west?.07:0),r+(west?22:0),w*(west?.84:1),l*(west?.86:1),h,
      near,west?'ridge':i%3===0?'mesa':i%3===1?'ridge':'hill',undefined,true,
      i===7?-25:i===5?-12:i===3?20:0,i===7?2:0);
    if (i % 3 !== 2) add(a + .235, 117 + random() * 8, 8 + random() * 4, 5 + random() * 5, 6 + random() * 6, near, 'hill');
  }
  for (let i = 0; i < 13; i++) {
    const a = i * TAU / 13 + .36 + .11 * Math.sin(i * 7);
    add(a, 145 + random() * 26, 18 + random() * 14, 14 + random() * 13,
      15 + random() * 23, middle, i % 3 === 0 ? 'mesa' : 'ridge',undefined,false,0,0,true);
  }
  // Keep the entire back layer past the existing 174-unit cloud/fog
  // threshold. Its blue, pale baked palette provides aerial perspective.
  for (let i = 0; i < 15; i++) {
    const a = i * TAU / 15 + .09 + .075 * Math.sin(i * 2.4);
    add(a, 218 + random() * 16, 23 + random() * 10, 16 + random() * 8,
      20 + random() * 23, far, i % 3 === 1 ? 'mesa' : 'ridge');
  }
  // Sparse hanging islands, separated by open sky. Each is a destination
  // silhouette rather than a chain of stepping stones toward the player.
  for (const [a, r, y, w, h] of [[.61, 139, 43, 13, 9], [2.28, 155, 41, 15, 11], [3.51, 142, 49, 12, 8], [5.15, 160, 43, 16, 10]]) {
    add(a, r, w, w * .78, h, middle, 'mesa', y, true);
    add(a + .16, r + 14, w * .38, w * .30, h * .55, middle, 'hill', y + 7);
  }
  // Sculpted continuous cloud banks. Consume exactly the old random
  // draws in the same order so bank centers / all islands stay stable.
  for (let i = 0; i < 12; i++) {
    const first=m.finish().length/7;
    const a = i * TAU / 12 + .20 + .10 * Math.sin(i * 3.7), r = 227 + random() * 18;
    const x = Math.sin(a) * r, z = Math.cos(a) * r, y = 22 + random() * 27;
    const lobes:CloudLobe[]=[];
    for (let j = -3; j <= 3; j++) {
      lobes.push({h:(1-Math.abs(j)*.12)*(8+random()*10),w:13+random()*4,d:11+random()*4});
    }
    cloudBank(m,a,x,y,z,lobes,i);
    if(spans)spans.push({first,count:m.finish().length/7-first});
  }
  return m;
}
