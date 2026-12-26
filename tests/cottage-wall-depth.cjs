const assert=require('node:assert/strict');
const {cottageMesh}=require(process.argv[2]+'/scenery.js');
const {houses,mills,height,cottageSize}=require(process.argv[2]+'/island.js');
const TAU=Math.PI*2,n=12;
// Every opaque wall triangle must occupy exactly the single intended
// facade, not an overlapping depth-offset layer. Compute total actual
// facet area and coverage independently of the window triangulation.
for(const [x,z,s=0] of [...houses,...mills]){
  const base=height(x,z),{h,w,r,low}=cottageSize(x,z,s);
  const raw=t=>w+(r-w)*Math.min(1,Math.max(0,(t+1.6)/(h+1.6)));
  const bands=[[low,.55,w+.06,raw(.55)],[.55,h-.45,raw(.55),raw(h-.45)],[h-.45,h,raw(h-.45),r+.10]];
  const data=cottageMesh(x,z,s).finish();
  const faces=Array.from({length:3},()=>Array.from({length:n},()=>[]));
  let area=0,frame=0,pane=0;
  for(let i=0;i<data.length;i+=21){
    const p=[0,7,14].map(k=>[data[i+k]-x,data[i+k+1]-base,data[i+k+2]-z]);
    const low=Math.min(...p.map(v=>v[1])),high=Math.max(...p.map(v=>v[1]));
    if(high>h+1e-5||high-low<1e-6)continue; // roof/eave only
    const t=(p[0][1]+p[1][1]+p[2][1])/3;
    const k=bands.findIndex(([lo,hi])=>t>=lo-1e-6&&t<=hi+1e-6);assert(k>=0);
    const [lo,hi,A,B]=bands[k],radius=t=>A+(B-A)*(t-lo)/(hi-lo);
    const cx=(p[0][0]+p[1][0]+p[2][0])/3,cz=(p[0][2]+p[1][2]+p[2][2])/3;
    const f=Math.floor(((Math.atan2(cz,cx)+TAU)%TAU)*n/TAU),a=(f+.5)*TAU/n;
    const C=Math.cos(a),S=Math.sin(a),cos=Math.cos(Math.PI/n);
    for(const [X,Y,Z] of p){assert(Y>=lo-1e-5&&Y<=hi+1e-5,'triangle straddles band');assert(Math.abs(X*C+Z*S-radius(Y)*cos)<1e-5,'overlapping offset wall/decorative surface');}
    const u=p[1].map((v,k)=>v-p[0][k]),v=p[2].map((q,k)=>q-p[0][k]);
    const ar=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])*.5;
    assert(ar>1e-9);area+=ar;
    faces[k][f].push(p.map(([X,Y,Z])=>[-X*S+Z*C,Y]));
    const color=(Math.round(data[i+3]*255)<<16)|(Math.round(data[i+4]*255)<<8)|Math.round(data[i+5]*255);
    if(color===0x784034)frame++;
    if((color&255)>((color>>16)&255)+20&&((color>>16)&255)<100)pane++;
  }
  const expected=bands.reduce((a,[lo,hi,A,B])=>a+n*(A+B)*Math.sin(Math.PI/n)*Math.hypot(hi-lo,(B-A)*Math.cos(Math.PI/n)),0);
  assert(Math.abs(area-expected)<.0006,'wall has gaps or double coverage');
  assert(frame>0&&pane>0,'painted window frames and panes retained');
  for(let k=0;k<3;k++)for(let f=0;f<n;f++){
    const [lo,hi,A,B]=bands[k];
    for(let i=0;i<9;i++)for(let j=0;j<13;j++){
      const v=(i+.371)/9,Y=lo+(hi-lo)*v,X=((j+.293)/13*2-1)*(A+(B-A)*v)*Math.sin(Math.PI/n);
      let hits=0,edges=0;
      for(const [p,q,r] of faces[k][f]){
        const d=(u,v,w)=>(u[0]-w[0])*(v[1]-w[1])-(v[0]-w[0])*(u[1]-w[1]);
        const ds=[d([X,Y],p,q),d([X,Y],q,r),d([X,Y],r,p)];
        if(ds.every(a=>a>=-1e-9)||ds.every(a=>a<=1e-9)){
          if(ds.some(a=>Math.abs(a)<1e-9))edges++;else hits++;
        }
      }
      assert(hits===1||hits===0&&edges>=2,'facade sample has missing/doubled coverage');
    }
  }
}
console.log('PASS: all 11 cottage/mill walls use single face coverage, retain frame and pane colours, and match authored current envelope');
