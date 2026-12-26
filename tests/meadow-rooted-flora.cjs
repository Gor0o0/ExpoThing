const assert=require('node:assert/strict');
const {meadow}=require(process.argv[2]+'/scenery.js');
const {height}=require(process.argv[2]+'/island.js');
// Independently reconstruct the .625-unit rendered ground lattice;
// every actual blade/stem root must be buried by the intended tiny offset.
const grid=new Float64Array(177*177).fill(NaN);
const at=(x,z)=>{const i=z*177+x;if(!Number.isFinite(grid[i]))grid[i]=height(x*.625-55,z*.625-55);return grid[i];};
const floor=(x,z)=>{
  const a=(x+55)/.625,b=(z+55)/.625,i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j;
  return u>=v?at(i,j)*(1-u)+at(i+1,j)*(u-v)+at(i+1,j+1)*v:at(i,j)*(1-v)+at(i,j+1)*(v-u)+at(i+1,j+1)*u;
};
const rooted=(d,i)=>assert(Math.abs(d[i+1]-floor(d[i],d[i+2])+.025)<1e-4,'grass or stem floats above/below actual ground');
const col=(d,i)=>(Math.round(d[i+3]*255)<<16)|(Math.round(d[i+4]*255)<<8)|Math.round(d[i+5]*255);
const azimuth=new Set();let roots=0,blades=0,stems=0,bells=0,daisies=0,verts=0;
const tiles=meadow();assert.equal(tiles.length,36);
for(const tile of tiles){
  const d=tile.mesh.finish();assert(d.length%21===0&&d.every(Number.isFinite));verts+=d.length/7;
  for(let i=0;i<d.length;i+=21){
    const blade=Math.abs(d[i+20]-.09)<1e-5,stem=col(d,i)===0x35864c&&col(d,i+7)===0x35864c&&col(d,i+14)===0x35864c;
    if(!blade&&!stem)continue;
    rooted(d,i);rooted(d,i+7);roots+=2;
    if(blade){
      blades++;
      const a=Math.atan2(d[i+9]-d[i+2],d[i+7]-d[i]);azimuth.add(Math.floor(((a+2*Math.PI)%(2*Math.PI))*12/(2*Math.PI)));
    }else{
      stems++;
      const center=d.subarray(i+14,i+17);let petals=0;
      for(let j=i+21;j<d.length&&col(d,j)===0xffb52b;j+=21){
        assert(d.subarray(j,j+3).every((v,k)=>v===center[k]),'petal detached from actual stem');petals++;
      }
      assert(petals===5||petals===6);if(petals===5)daisies++;else bells++;
    }
  }
}
assert(roots>50000&&blades>20000&&stems>1500);
assert.equal(azimuth.size,12,'grass clumps must not face a single direction');
assert(bells>500&&daisies>500&&bells+daisies===stems);
assert(verts<300000,'meadow geometry budget');
console.log(`PASS: ${roots} roots seated in actual terrain, ${azimuth.size} blade azimuth sectors, ${daisies} daisies/${bells} bells with connected stems, ${verts} submitted static vertices across tiles`);
