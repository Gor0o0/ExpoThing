// Direction of the sun matches the procedural sky (−.564,.785,.282).
// Orthographic baking is independent of loaded chunks. Quantized elevation
// rather than depth keeps the sampling constant across the archipelago.
module.exports=function bakeSun(tiles){
 const n=1536, out=Buffer.alloc(n*n), scale=n/192;
 function raster(d,i){
  const p=j=>[(d[j]+.7185*d[j+1]+96)*scale-.5,(d[j+2]-.3592*d[j+1]+96)*scale-.5,(d[j+1]+3)*6];
  const [x,y,h]=p(i),[a,b,c]=p(i+7),[u,v,w]=p(i+14);
  const det=(a-x)*(v-y)-(b-y)*(u-x);
  if(Math.abs(det)<1e-5)return;
  const x0=Math.max(0,Math.ceil(Math.min(x,a,u))),x1=Math.min(n-1,Math.floor(Math.max(x,a,u)));
  const y0=Math.max(0,Math.ceil(Math.min(y,b,v))),y1=Math.min(n-1,Math.floor(Math.max(y,b,v)));
  for(let r=y0;r<=y1;r++)for(let q=x0;q<=x1;q++){
   const k=((q-x)*(v-y)-(r-y)*(u-x))/det,l=((a-x)*(r-y)-(b-y)*(q-x))/det;
   if(k<0||l<0||k+l>1)continue;
   const j=r*n+q;
   out[j]=Math.min(255,Math.max(out[j],Math.round(h+(c-h)*k+(w-h)*l)));
  }
 }
 for(const {k,parts} of tiles.values())if(['terrain','town','crown'].includes(k))for(const d of parts)for(let i=0;i<d.length;i+=21)raster(d,i);
 require('fs').writeFileSync('project/sun.wind',require('zlib').deflateSync(out,{level:9}));
};