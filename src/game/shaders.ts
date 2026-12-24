export const vertex = `
attribute vec3 position;
attribute vec3 color;
attribute float wind;
uniform mat4 viewProjection;
uniform mat4 model;
uniform vec4 riftAxis;
uniform vec4 riftPhase;
uniform vec4 mood;
uniform vec3 eye;
uniform float time;
uniform mediump int mode;
varying vec3 tint;
varying vec3 world;
varying vec3 fxLocal;
varying float fxMask;

// Mesh.tube bakes each face along one authored colour ramp. Measure
// against the quantized RGB line, not merely a hue/saturation guess;
// its 8-bit rounding noise is smaller than the 1.75-level tolerance.
float authoredRamp(vec3 rgb,vec3 dark,vec3 bright){
 vec3 delta=bright-dark;
 float level=dot(rgb-dark,delta)/dot(delta,delta);
 vec3 error=rgb-dark-level*delta;
 if(level<-.025||level>1.025||dot(error,error)>3.0625)return -1.;
 return clamp(level,0.,1.);
}

void main(){
 vec3 p=(model*vec4(position,1.)).xyz;
 float day=(1.-smoothstep(.0,.10,mood.z))*(1.-smoothstep(.12,.57,mood.x));
 if((mode<6 || mode==11 || mode==15) && wind>0.0){
   float sway=sin(time*2.7+p.x*.72+p.z*1.2);
   p.x+=wind*sway;
   // Only the weighted meadow tips follow a wider gust. The roots stay
   // anchored and the original wind animation is retained in cinematics.
   if(mode==0 && day>.001){
     float gust=.5+.5*sin(time*1.36-p.x*.32+p.z*.22);
     p.x+=day*wind*(.62*gust-.26)*sway;
     p.z+=day*wind*.44*gust*sway;
   }
 }
 if(riftPhase.x>.0001 && (mode==4||mode==0)){
   vec2 local=p.xz-riftAxis.xy;
   float along=dot(local,riftAxis.zw);
   vec2 lateral=vec2(riftAxis.w,-riftAxis.z);
   float across=dot(local,lateral);
   float seed=sin(along*4.43)+.49*cos(along*8.13);
   float range=smoothstep(.35,2.4,along)*(1.-smoothstep(riftPhase.y-2.2,riftPhase.y,along));
   float nearGround=1.-smoothstep(2.8,5.2,abs(p.y-riftPhase.w));
   float impulse=range*riftPhase.x*nearGround;
   float edge=abs(across)-1.0-seed*.13;
   float bank=exp(-edge*edge*1.1);
   p.y+=impulse*(bank*(.43+.19*seed)-.68*(1.-smoothstep(.0,.97,abs(across))));
   p.xz+=lateral*sign(across)*impulse*(.40+.12*seed)*bank;
 }
 world=p;
 fxLocal=position;
 fxMask=wind;
 float d=distance(eye,p);
 float mist=1.-exp(-.009*max(d-6.,0.));
 vec3 haze=mix(vec3(.48,.79,1.),vec3(.86,.95,1.),smoothstep(38.,161.,d));
 tint=mix(color,haze,mist);
 if((mode==2 && length(p.xz)>174.)||mode==6||mode==7||mode==12)tint=color;
 // A coherent daylight palette, evaluated per vertex: the source mesh's
 // baked shading continues to carry its shape. Cool ambient shade and
 // warm sunlit values give the grass, paths and buildings more depth.
 // Do not grade magical geometry, heroes, or the original cinematic.
 if(day>.001 && (mode==0||mode==2||mode==4||mode==5||mode==11||mode==15)){
   // Mode 0 includes white collection glints, so only grade green foliage.
   float material=mode==0?smoothstep(.02,.16,color.g-max(color.r,color.b)):1.;
   float lum=dot(color,vec3(.2126,.7152,.0722));
   float warmth=smoothstep(.18,.76,lum);
   vec3 base=mix(color,vec3(lum),.105-.045*warmth);
   vec3 lit=base*mix(vec3(.81,.91,1.10),vec3(1.075,1.025,.91),warmth);
   lit+=mix(vec3(.012,.024,.041),vec3(.022,.016,.006),warmth);
   // Limit yellow-green highlights without turning all plant life grey.
   // Preserve the baked shadow gradient and flower/path hues; keep a
   // cool leaf core with a little amber at the very brightest grass tips.
   if(mode!=2){
     float leaf=smoothstep(.04,.21,color.g-max(color.r,color.b));
     float yellow=smoothstep(.16,.42,color.r-color.b);
     float greenSurface=max(leaf,smoothstep(.12,.34,color.g-color.b)*smoothstep(.0,.15,color.g-color.r));
     vec3 leafTone=lit*mix(vec3(.82,.88,.95),vec3(.79,.85,.96),yellow);
     leafTone=mix(leafTone,vec3(dot(leafTone,vec3(.2126,.7152,.0722))),.055+.06*yellow);
     if(mode==0 && wind>0.)leafTone*=vec3(1.05,1.065,1.015);
     lit=mix(lit,leafTone,greenSurface);
     // A shared meadow palette field makes the tall grass and the
     // underlying terrain belong to the same patch of vegetation. The
     // wider bands drift very slowly under passing daylight; the fine
     // grass tufts stay rooted and retain their baked sun/shade gradient.
     // Uses only per-vertex arithmetic on the existing mesh.
     if(mode==0||mode==4){
       vec2 q=position.xz;
       float a=1.-abs(fract(dot(q,vec2(.047,.031))-time*.016)*2.-1.);
       float b=1.-abs(fract(dot(q,vec2(-.036,.054))+time*.009)*2.-1.);
       float fine=1.-abs(fract(dot(q,vec2(.139,-.161)))*2.-1.);
       float patch=smoothstep(.22,.71,a*.56+b*.30+fine*.14);
       vec3 cool=lit*vec3(.81,.91,.95)+vec3(.0,.015,.022);
       vec3 warm=lit*vec3(1.045,1.018,.92)+vec3(.028,.017,.0);
       lit=mix(lit,mix(cool,warm,patch),greenSurface*.88);
       if(mode==0){
         // Each meadow blade uses two exact root colours and one
         // weighted tip. Treat the roots like occluded vegetation,
         // letting the rim catch the sky/sun as the blade bends.
         // No extra geometry, trig evaluation, or fragment effect.
         vec3 rgb=floor(color*255.+.5);
         bool rootA=all(equal(rgb,vec3(87.,185.,88.)));
         bool rootB=all(equal(rgb,vec3(120.,189.,75.)));
         float nearBlade=1.-smoothstep(15.,38.,d);
         if((rootA||rootB)&&wind==0.&&length(p-position)<.002){
           vec3 deep=lit*vec3(.69,.85,.85)+vec3(.008,.015,.022);
           lit=mix(lit,deep,nearBlade*.88);
         }
         if(wind>.085&&wind<.095&&color.g>color.r&&color.g-color.b>.23){
           // The existing weighted bend displaces tips left/right;
           // reuse it for soft directional transmitted light. Broad
           // ambient patches keep the tip brightness coherent with
           // the terrain, avoiding a uniform neon grass colour.
           float bend=clamp(.5+(p.x-position.x)*4.0,0.,1.);
           vec3 shade=lit*vec3(.83,.94,1.02);
           vec3 rim=lit*vec3(1.05,1.04,.91)+vec3(.044,.026,.004);
           lit=mix(lit,mix(shade,rim,.22+.57*patch+.21*bend),nearBlade*.85);
         }
       }
       if(mode==4){
         // Dry sun-baked trail has gentle ochre patches without changing
         // its silhouette or carving a procedural pattern into grass.
         float sand=smoothstep(.12,.34,color.r-color.b)*smoothstep(.015,.14,color.r-color.g);
         float grain=1.-abs(fract(dot(q,vec2(.284,.207)))*2.-1.);
         float worn=smoothstep(.13,.82,a*.35+b*.32+fine*.20+grain*.13);
         vec3 earth=lit*mix(vec3(.83,.78,.70),vec3(1.015,.985,.93),worn);
         lit=mix(lit,earth,sand*.72);
         // The terrain's actual sampling lattice is .625 units from
         // -55 in both axes; hand-built route glyphs and paving overlays
         // do not lie on this lattice. Keep their authored design clean.
         vec2 grid=(position.xz+55.)/.625;
         vec2 error=abs(grid-floor(grid+.5));
         float ground=1.-smoothstep(.0001,.001,max(error.x,error.y));
         fxMask=sand*ground*(1.-smoothstep(12.,32.,d));
         // All three walkable shores have the same low sandy shelf.
         // Mark the material in the vertex shader, then follow the
         // actual interpolated terrain elevation at the waterline.
         fxLocal=vec3(sand*(1.-smoothstep(.75,1.12,position.y))*(1.-smoothstep(20.,57.,d)),0.,0.);
       }
     }
     // Crown palettes encode physically distinct sunlit and occluded leaf
     // clusters. Preserve baked lobe shading and enrich it per vertex;
     // both opaque and cutaway crowns use the same material, while stone,
     // roof tiles, grass, window glass and trunks retain their old tint.
     if(mode==5||mode==11){
       float pink=smoothstep(.62,.83,color.r)*smoothstep(.06,.20,color.r-color.g)*smoothstep(.015,.095,color.b-color.g);
       float crown=max(greenSurface,pink);
       float top=smoothstep(.36,.79,lum);
       // Broad dappled variation is locked to the actual tree geometry,
       // shared by all faces meeting at a vertex. No fragment texture or
       // moving screen noise; silhouettes and camera fade never change.
       float patchA=1.-abs(fract(dot(p,vec3(.183,.247,.131)))*2.-1.);
       float patchB=1.-abs(fract(dot(p,vec3(-.269,.153,.213)))*2.-1.);
       float dapple=patchA*patchB;
       vec3 shaded=lit*mix(vec3(.69,.78,.885),vec3(.89,.76,.88),pink);
       vec3 sunlight=lit+mix(vec3(.095,.077,.022),vec3(.093,.055,.042),pink);
       vec3 foliage=mix(shaded,sunlight,top);
       foliage*=.94+.10*dapple;
       foliage+=vec3(.026,.023,.011)*dapple*top;
       lit=mix(lit,foliage,crown);
       // Mode 5/11 never read the effect-local coordinate. Reuse it
       // as interpolated leaf coverage, baked sun exposure and pink
       // tint for the close-range material without another varying.
       float leafDetail=crown*(1.-smoothstep(12.,38.,d));
       if(mode==5)leafDetail*=1.-smoothstep(.001,.01,length(p-position));
       fxLocal=vec3(pink,top,leafDetail);
       if(mode==5){
         // The village's building mesh includes warm limewash, unlike
         // its windows, roofs and green/pink crowns. Classify from the
         // original warm-white palette before atmospheric colour shifts.
         // Exclude the rotating sails and other transformed geometry.
         float ivory=smoothstep(.55,.79,lum)*smoothstep(.0,.045,color.r-color.g)*(1.-smoothstep(.052,.105,color.r-color.g));
         float cream=smoothstep(-.018,.055,color.g-color.b);
         float fixedGeometry=1.-smoothstep(.001,.01,length(p-position));
         fxMask=ivory*cream*(1.-crown)*fixedGeometry*(1.-smoothstep(24.,63.,d));
         // Three exact authored tones of the coastal boulders' toon
         // palette identify natural stone without touching masonry.
         // Negative mask values distinguish rock from plaster above.
         vec3 rgb=floor(color*255.+.5);
         bool low=all(equal(rgb,vec3(101.,112.,136.)));
         bool mid=all(equal(rgb,vec3(147.,155.,159.)));
         bool high=all(equal(rgb,vec3(197.,201.,185.)));
         if((low||mid||high)&&fixedGeometry>.99)fxMask=-(high?1.:mid?.73:.51);
         // These four exact palette ramps belong to the limewashed
         // cottage walls, terracotta/azure roofs and timber cornices
         // respectively. Each comes from village() and Mesh.tube's
         // standard quantized shadow. Window rims have one flat tone.
         // No colour classification in transformed sails or combat.
         if(fixedGeometry>.99&&wind==0.){
           float wall=authoredRamp(rgb,vec3(190.,185.,181.),vec3(255.,244.,216.));
           float clay=authoredRamp(rgb,vec3(173.,76.,70.),vec3(230.,87.,55.));
           float tile=authoredRamp(rgb,vec3(51.,97.,137.),vec3(53.,117.,152.));
           float timber=authoredRamp(rgb,vec3(104.,61.,70.),vec3(130.,65.,56.));
           if(all(equal(rgb,vec3(120.,64.,52.))))timber=.62;
           float close=1.-smoothstep(10.,46.,d);
           if(wall>=0.){
             vec3 mortar=mix(vec3(.69,.75,.77),vec3(.998,.963,.851),smoothstep(.15,.98,wall));
             lit=mix(lit,mortar,.74);
             fxMask=2.+.76*close;
           }else if(clay>=0.){
             vec3 roof=mix(vec3(.48,.205,.211),vec3(.955,.405,.20),smoothstep(.13,.96,clay));
             lit=mix(lit,roof,.74);
             fxMask=3.+.76*close;
           }else if(tile>=0.){
             vec3 roof=mix(vec3(.145,.293,.435),vec3(.27,.535,.623),smoothstep(.13,.96,tile));
             lit=mix(lit,roof,.80);
             fxMask=4.+.76*close;
           }else if(timber>=0.){
             vec3 grain=mix(vec3(.272,.142,.144),vec3(.565,.337,.209),smoothstep(.10,.99,timber));
             lit=mix(lit,grain,.79);
             fxMask=5.+.76*close;
           }
         }
       }
     }
   }
   // Air close to sea level is denser; high islands and mountain crests
   // remain more legible through that mist. Far islands already have
   // baked aerial colours, so cap the added haze instead of whitening them.
   float altitude=smoothstep(0.,46.,p.y);
   float fog=1.-exp(-mix(.0115,.0067,altitude)*max(d-6.,0.));
   vec3 farAir=mix(vec3(.46,.69,.78),vec3(.79,.90,.93),smoothstep(24.,158.,d));
   const vec3 sunDirection=vec3(-.564,.785,.282);
   float towards=smoothstep(.08,.99,dot((p-eye)/max(d,.001),sunDirection));
   farAir+=towards*smoothstep(22.,145.,d)*vec3(.075,.039,-.012);
   if(mode==2){
     float cloud=smoothstep(.73,.92,min(color.r,color.g))*smoothstep(14.,25.,p.y);
     // Identify weathered cliff faces from the original mesh palette,
     // before air perspective desaturates it. Reuse the otherwise idle
     // effect-mask varying: green crests, beach sand and clouds stay clean.
     float stone=(1.-smoothstep(.045,.15,color.g-color.b))*(1.-smoothstep(.62,.85,color.r));
     float visibleRock=stone*(1.-cloud)*(1.-smoothstep(78.,185.,d));
     fxMask=visibleRock;
     // The archipelago already carries distance in its mesh palette.
     // A modest second layer of haze keeps near, middle and far ridges
     // distinct rather than bleaching each into the same pale silhouette.
     float ridgeFog=mix(.16,.29,smoothstep(78.,245.,d));
     fog=min(fog,ridgeFog)*(1.-.85*cloud);
     lit=mix(color,lit,.62*(1.-cloud));
     lit=mix(lit,lit*vec3(.83,.91,.98),.65*(1.-cloud));
     farAir=mix(vec3(.43,.64,.76),vec3(.65,.79,.87),smoothstep(68.,220.,d));
     // Cloud banks in landscape.ts blend this particular blue shade
     // into a warm white. Identify that exact authored gradient, with
     // quantization tolerance, only at the distant cloud altitude.
     // Mountain, shore and floating-island palettes retain their grade.
     float lobe=(color.r*255.-181.)/74.;
     vec2 cloudRGB=(vec2(216.,232.)+lobe*vec2(39.,17.))/255.;
     bool cloudPalette=lobe>=-.015&&lobe<=1.015&&length(color.gb-cloudRGB)<.009;
     if(cloudPalette&&length(p.xz)>174.&&p.y>12.){
       // Cool blue occlusion and warm ivory sunlit lobes strengthen
       // the soft cumulus volume already baked into the mesh. Far air
       // reduces contrast gently instead of bleaching whole banks.
       float shape=smoothstep(.03,.97,lobe);
       vec3 under=vec3(.615,.755,.855);
       vec3 sunlit=vec3(1.,.992,.945);
       vec3 vapor=mix(under,sunlit,shape);
       float air=smoothstep(145.,280.,d);
       lit=mix(vapor,vec3(.80,.89,.94),air*.13);
       fog*=.26;
       fxMask=0.;
     }else{
       // Directional separation of the actual baked rock faces. The
       // middle and far mountain palettes already encode distance;
       // normalize their red-channel exposure to the matching layer
       // instead of treating every pale far ridge as fully sunlit.
       float layer=smoothstep(145.,239.,length(p.xz));
       float exposure=smoothstep(mix(.30,.49,layer),mix(.64,.74,layer),color.r);
       float body=stone*(1.-cloud);
       float airDepth=smoothstep(85.,225.,d);
       vec3 coolFace=lit*vec3(.69,.82,1.035)+vec3(.004,.012,.034);
       vec3 sunFace=lit*vec3(1.13,1.055,.94)+vec3(.052,.031,.004);
       vec3 relief=mix(coolFace,sunFace,exposure);
       lit=mix(lit,relief,body*mix(.97,.37,airDepth));
       // Near rock keeps its own cast/baked shade; remote mountains
       // still soften and lighten into the atmospheric horizon.
       fog*=1.-body*(1.-airDepth)*.37;
     }
   }
   tint=mix(tint,mix(lit,farAir,fog),day*material);
   if(mode==0){
     fxLocal=vec3(0.);
     // The ordinary floating supports use an authored blue-grey stone
     // gradient in windPlatforms(). Match its colour locus rather than
     // changing every blue object; only world-static unweighted
     // geometry can receive this material.
     float slab=(color.r*255.-67.)/49.;
     vec2 slabGB=(vec2(88.,119.)+slab*vec2(56.,36.))/255.;
     bool stone=slab>=-.02&&slab<=1.02&&length(color.gb-slabGB)<.009;
     if(stone&&wind==0.&&length(p-position)<.002){
       fxLocal=vec3(clamp(slab,0.,1.),0.,1.-smoothstep(16.,49.,d));
     }
   }
   // Flower vertices are authored with five exact palette colours in
   // meadow(). Restrict this treatment to untransformed mode-0 geometry:
   // collectible glints, coins, NPCs and magical effects keep their
   // existing shading even if they happen to have a similar colour.
   if(mode==0 && wind==0. && color.r>.70 && color.g<.999 && length(p-position)<.002){
     vec3 rgb=floor(color*255.+.5);
     bool heart=all(equal(rgb,vec3(255.,181.,43.)));
     bool ivory=all(equal(rgb,vec3(255.,254.,240.)));
     bool gold=all(equal(rgb,vec3(255.,195.,38.)));
     bool rose=all(equal(rgb,vec3(255.,136.,162.)));
     bool lilac=all(equal(rgb,vec3(184.,161.,255.)));
     if(heart||ivory||gold||rose||lilac){
       // Golden pollen is a slightly recessed, warm centre. The edges
       // use a milky translucent petal palette; shared vertex colours
       // give a natural fade across each existing triangular petal.
       // A broad static light field varies flowers in separate patches.
       float patch=1.-abs(fract(dot(position.xz,vec2(.107,-.091)))*2.-1.);
       vec3 petal=color;
       if(heart)petal=vec3(.90,.48,.10);
       if(ivory)petal=vec3(.995,.99,.94);
       if(gold)petal=vec3(1.,.81,.24);
       if(rose)petal=vec3(1.,.60,.71);
       if(lilac)petal=vec3(.77,.70,1.);
       petal=mix(petal*vec3(.95,.96,1.),petal+vec3(.03,.026,.008),patch);
       tint=mix(tint,mix(petal,farAir,fog),day*(1.-smoothstep(15.,42.,d)));
     }
   }
 }
 gl_Position=viewProjection*vec4(p,1.);
}`;

export const fragment = `
precision highp float;
uniform vec3 eye;
uniform vec3 hero;
uniform float fxOpacity;
uniform float spiritOpacity;
uniform float postMask;
uniform vec4 magicLight;
uniform vec4 riftAxis;
uniform vec4 riftPhase;
uniform vec4 mood;
uniform float time;
uniform mediump int mode;
varying vec3 tint;
varying vec3 world;
varying vec3 fxLocal;
varying float fxMask;
float hashCloud(vec3 p){
  p=fract(p*vec3(.1031,.1030,.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
float cloudNoise(vec3 p){
 vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(hashCloud(i),hashCloud(i+vec3(1,0,0)),f.x),mix(hashCloud(i+vec3(0,1,0)),hashCloud(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(hashCloud(i+vec3(0,0,1)),hashCloud(i+vec3(1,0,1)),f.x),mix(hashCloud(i+vec3(0,1,1)),hashCloud(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float clouds(vec3 p){
 float v=0.,a=.54;for(int i=0;i<4;i++){v+=a*cloudNoise(p);p=p*2.03+vec3(9.7,2.1,6.4);a*=.5;}return v;
}
void main(){
 vec3 col=tint;
 if(mode==10){
   if(mood.z>=2.53&&postMask>.5){gl_FragColor=vec4(0.);return;}
   vec3 dir=normalize(world-eye);
   float stage=mood.z;
   bool wide=stage>=1.48;
   // The pressure vortex hangs behind the avatar on the physical sight
   // line. Turbulence is sampled in direction space, independent of pixels.
   vec3 center=normalize(hero+vec3(0.,3.12,0.)-eye);
   vec3 along=normalize(cross(center,vec3(0.,1.,0.)));
   vec3 up=cross(along,center);
   vec2 P=vec2(dot(dir,along),dot(dir,up));
   float az=wide?atan(P.y,P.x):atan(dir.x,dir.z);
   float r=length(P*vec2(.88,1.08));
   float twist=az+1.62*r-stage*.23;
   vec3 storm=wide?vec3(cos(twist)*r,sin(twist)*r,r*.61):dir;
   vec3 spiral=storm*(wide?5.7:5.25);
   if(!wide){
     spiral.x+=.59*sin(az*2.+dir.y*3.+stage*.42);
     spiral.z+=.52*cos(az*3.-dir.y*4.+stage*.35);
   }
   spiral+=vec3(.13*stage,-.18*stage,stage*.063);
   float n=clouds(spiral);
   float m=cloudNoise(spiral*1.41+vec3(.23,-.19,.14));
   float flour=sin(twist*3.0+2.2*(n-.5));
   float rr=wide?r-.39-.11*flour:dir.y-.55-.095*sin(az*3.+stage*.77);
   float belt=rr-.29*(n-.51);
   float density=smoothstep(.22,.74,n);
   float rim=exp(-belt*belt*47.);
   float inner=exp(-(belt-.09)*(belt-.09)*186.);
   float cloudLight=smoothstep(.16,.71,m*.49+n*.77-.18);
   float crack=1.-smoothstep(.0,.034,abs(belt+.09*(m-.5)));
   float flash=smoothstep(.47,.67,stage)*(1.-smoothstep(.81,1.21,stage));
   float scale=wide?.79+.42*smoothstep(1.59,1.97,stage):.53+.87*flash;
   col=mix(vec3(.004,.008,.035),vec3(.038,.076,.24),density);
   col+=vec3(.045,.15,.4)*rim*(density+cloudLight)*scale;
   col+=vec3(.14,.37,.71)*(inner*cloudLight+crack*rim*.53)*scale;
   col+=vec3(.28,.37,.52)*pow(cloudLight,4.)*scale*(.29+rim);
   if(wide){
     float collapse=1.-smoothstep(2.31,2.52,stage);
     float centre=1./(1.+r*r*22.);
     col+=vec3(.17,.18,.42)*centre;
     col+=vec3(.06,.13,.36)*pow(max(.0,flour),4.)*density;
     col*=.22+.78*collapse;
   }
 }else if(mode==1){
   vec3 dir=normalize(world-eye);
   float h=clamp(dir.y,0.,1.);
   col=mix(vec3(.87,.981,1.),vec3(.18,.67,.992),smoothstep(.0,.36,h));
   col=mix(col,vec3(.078,.31,.89),smoothstep(.27,.96,h));
   col+=vec3(.94,.77,.53)*pow(max(0.,dot(dir,normalize(vec3(-.72,.49,-1.)))),18.);
   float day=(1.-smoothstep(.0,.10,mood.z))*(1.-smoothstep(.12,.57,mood.x));
   if(day>.001){
     // Match the source meshes' existing upper-left sunlight direction.
     const vec3 sunDirection=vec3(-.564,.785,.282);
     float sun=max(0.,dot(dir,sunDirection));
     vec3 clearSky=mix(vec3(.87,.955,.958),vec3(.37,.73,.92),smoothstep(.0,.36,h));
     clearSky=mix(clearSky,vec3(.14,.425,.805),smoothstep(.27,.96,h));
     clearSky+=vec3(.10,.076,.026)*pow(sun,5.);
     clearSky=mix(clearSky,vec3(1.,.968,.82),pow(sun,38.)*.89);
     // Warm scattered light at the lower horizon, and sparse soft
     // high-air cirrus whose direction follows the fixed world sky.
     // A projected altitude sheet avoids screen-locked stripes. The
     // elongated wisps use arithmetic triangle waves only, no texture,
     // additional draw, noise loop or extra trigonometric sample.
     float horizon=(1.-smoothstep(.015,.23,h))*sun*sun;
     clearSky=mix(clearSky,vec3(.99,.934,.84),horizon*.33);
     vec2 air=dir.xz/max(.17,h);
     float along=dot(air,vec2(.55,.83));
     float across=dot(air,vec2(-.83,.55));
     float bend=1.-abs(fract(along*.43+across*.16)*2.-1.);
     float fold=1.-abs(fract(along*.64-across*.27)*2.-1.);
     float ridge=1.-abs(fract(across*1.35+along*.12+bend*bend*.43+fold*.13)*2.-1.);
     float body=1.-abs(fract(along*.46-across*.24+fold*.12)*2.-1.);
     float wisps=smoothstep(.56,.95,ridge)*smoothstep(.50,.90,body);
     float altitude=smoothstep(.17,.31,h)*(1.-smoothstep(.70,.94,h));
     vec3 silver=mix(vec3(.78,.89,.954),vec3(.98,.948,.88),sun*.65);
     clearSky=mix(clearSky,silver,wisps*altitude*.24);
     col=mix(col,clearSky,day);
   }
 }else if(mode==3){
   float d=distance(world,eye);
   float roll=sin(world.z*4.3+time*1.3+sin(world.x*.95+time));
   float crossWave=sin(world.z*7.7+world.x*1.3+time);
   float ripples=sin(world.x*3.-world.z*1.7);
   float w=roll*.52+crossWave*.33+ripples*.15;
   float r=length(world.xz)+2.*sin(world.x*.31)*sin(world.z*.27);
   col=mix(vec3(.19,.91,.85),vec3(.045,.546,.863),smoothstep(51.,80.,r+w*2.));
   col+=.055*w+smoothstep(.8,.98,w)*.56;
   col=mix(col,vec3(.91,1.,1.),1.-smoothstep(50.7,51.25,r+.34*w));
   col=mix(col,vec3(.78,.93,1.),smoothstep(32.,169.,d));
   float day=(1.-smoothstep(.0,.10,mood.z))*(1.-smoothstep(.12,.57,mood.x));
   if(day>.001){
     // Use the existing three wave samples rather than another noise
     // field. A grazing view catches more sky; bright crests follow the
     // sunlight direction instead of sparkling uniformly across the sea.
     vec3 view=(world-eye)/max(d,.001);
     const vec3 sunDirection=vec3(-.564,.785,.282);
     vec3 reflectedSun=vec3(sunDirection.x,-sunDirection.y,sunDirection.z);
     float glare=smoothstep(.16,.88,dot(view,reflectedSun));
     float grazing=1.-clamp(abs(view.y),0.,1.);
     // r follows the actual island shoreline in island.ts. A pale sand
     // shelf slopes through jade shallows to deep blue-green open water.
     // Reuse the wave terms for the moving broken surf and silver crests.
     float shore=max(0.,r-50.5);
     // The two small playable islets have their own elliptical shore
     // profiles in island.ts, not the mainland's distorted radius.
     // Give those beaches the same jade shelf and broken foam, merging
     // back into the existing open sea within a few units of each.
     // Cheap local bounds keep the extra distance work off distant water.
     if(abs(world.x-61.)<17.5&&abs(world.z-5.)<17.5){
       float edge=(length((world.xz-vec2(61.,5.))/vec2(5.5,4.2))-.919)*4.7;
       shore=mix(shore,min(shore,max(0.,edge)),1.-smoothstep(4.,11.,edge));
     }
     if(abs(world.x)<19.&&abs(world.z-61.)<17.5){
       float edge=(length((world.xz-vec2(0.,61.))/vec2(6.7,5.4))-.916)*5.9;
       shore=mix(shore,min(shore,max(0.,edge)),1.-smoothstep(4.,11.,edge));
     }
     // Daylight uses the same three wave samples but spreads the
     // energy more evenly between directions. This breaks up the
     // repetitive parallel stripes in the old rolling-wave mixture.
     float wave=.38*roll+.30*crossWave+.32*ripples;
     float depth=smoothstep(.15,27.,shore+.65*wave);
     vec3 shallow=mix(vec3(.45,.84,.64),vec3(.075,.61,.59),smoothstep(.25,8.,shore+.48*wave));
     vec3 water=mix(shallow,vec3(.052,.37,.54),depth);
     water=mix(water,vec3(.56,.78,.85),grazing*grazing*.34);
     float nearDetail=1.-smoothstep(30.,106.,d);
     water+=wave*.027*nearDetail;
     float crest=smoothstep(.43,.88,wave)*nearDetail;
     // Broken glints appear where crossed ripples coincide. The
     // broad pale wave body stays visible between sharper highlights.
     float glint=crest*nearDetail*(.36+.64*smoothstep(-.28,.78,ripples));
     water+=glint*mix(vec3(.052,.084,.093),vec3(.25,.23,.16),glare);
     // A hint of sunlight refracted across the sandy shelf: fine
     // interlocking light ribbons fade rapidly into deep water and
     // grazing reflections, using the existing wave terms only.
     float shelf=(1.-smoothstep(.8,8.5,shore))*nearDetail;
     float lace=1.-smoothstep(.025,.20,abs(.58*roll+.42*crossWave-.36*ripples));
     water+=vec3(.082,.117,.087)*lace*shelf*(1.-.72*grazing);
     float wash=1.-smoothstep(.16,.80,abs(shore-.19-.31*roll));
     float breaker=1.-smoothstep(.08,.38,abs(shore-1.10-.58*roll));
     breaker*=smoothstep(-.44,.55,crossWave*.65+ripples*.35);
     float wetSand=1.-smoothstep(.08,1.42,shore+.09*crossWave);
     water=mix(water,vec3(.71,.83,.68),wetSand*.44);
     water=mix(water,vec3(.91,.96,.91),max(wash*.77,breaker*.58)*nearDetail);
     water=mix(water,vec3(.74,.87,.91),smoothstep(58.,208.,d));
     col=mix(col,water,day);
   }
 }else if(mode==2){
   float day=(1.-smoothstep(.0,.10,mood.z))*(1.-smoothstep(.12,.57,mood.x));
   float rock=day*clamp(fxMask,0.,1.);
   if(rock>.001){
     // Sediment beds live in world space, not screen space. A folded
     // discontinuous phase introduces unequal bands around the coastline,
     // with vertical rain-weathering and the baked face lighting beneath.
     // Only arithmetic/triangle waves: no noise lookups, textures, or
     // derivatives that would require WebGL extensions.
     float bend=1.-abs(fract(world.x*.046+world.z*.035)*2.-1.);
     float fold=1.-abs(fract(world.x*.123-world.z*.091+world.y*.019)*2.-1.);
     float seam=fract(world.y*.29+world.x*.026-world.z*.016+bend*bend*.49+fold*.11);
     float deposit=fract(world.y*.137-world.x*.013+world.z*.009+bend*.14);
     float erosion=smoothstep(.53,.96,fold)*(.45+.55*deposit);
     float cut=(1.-smoothstep(.02,.24,seam))*smoothstep(.16,.63,deposit)*(.37+.63*erosion);
     float ledge=smoothstep(.07,.25,seam)*(1.-smoothstep(.25,.52,seam));
     float strata=.35+.65*deposit;
     vec3 stone=col*vec3(.99,.97,.94)+vec3(.036,.024,.004);
     stone*=1.+.065*strata-.19*cut-.12*erosion;
     stone+=vec3(.039,.032,.019)*ledge;
     col=mix(col,stone,rock);
   }
 }else if(mode==15){
   // This draw mode is reserved for the village's tree trunks/branches,
   // including their faded camera-obstruction copies. Long bark strips
   // turn and narrow across the existing polygonal trunk surface.
   // Arithmetic-only world-space grain avoids texture bind/atlas costs.
   float day=(1.-smoothstep(.0,.10,mood.z))*(1.-smoothstep(.12,.57,mood.x));
   if(day>.001){
     float d=distance(world,eye);
     float close=1.-smoothstep(8.,32.,d);
     float curl=1.-abs(fract(world.y*.29+world.x*.49-world.z*.28)*2.-1.);
     float grain=fract(world.x*3.47+world.z*3.09+world.y*.10+curl*.20);
     float split=1.-abs(fract(world.x*5.15-world.z*4.12-world.y*.135)*2.-1.);
     float fissure=(1.-smoothstep(.045,.23,grain))*(.36+.64*curl);
     float ridge=smoothstep(.15,.43,grain)*(1.-smoothstep(.43,.64,grain));
     float luma=dot(col,vec3(.2126,.7152,.0722));
     float sun=smoothstep(.24,.58,luma);
     vec3 bark=mix(col*vec3(.90,.90,.96),col*vec3(1.075,1.025,.965),sun);
     bark*=1.-close*(.21*fissure+.075*split);
     bark+=vec3(.063,.042,.024)*ridge*close*(.35+.65*sun);
     col=mix(col,bark,day);
   }
 }else if(mode==5){
   // Cut away walls and foliage that would block the follow camera.
   vec3 axis=hero+vec3(0.,1.15,0.)-eye;
   float t=dot(world-eye,axis)/dot(axis,axis);
   // Widen the cutaway near the lens so large nearby leaves cannot
   // fill half of the frame during a vertical camera movement.
   float clearRadius=mix(2.65,1.36,smoothstep(.03,.78,t));
   if(t<.94 && (length(world-eye-t*axis)<clearRadius || distance(world,eye)<1.75)) discard;
   float day=(1.-smoothstep(.0,.10,mood.z))*(1.-smoothstep(.12,.57,mood.x));
   float plaster=day*clamp(fxMask,0.,1.)*(1.-step(1.05,fxMask));
   if(plaster>.001){
     // Broad, weathered limewash with faint mineral streaks. All terms
     // are triangle waves in real world coordinates, not screen noise.
     // No texture or additional pass is required, and no changing
     // silhouettes, roof/window shading or alpha is involved.
     float mottleA=1.-abs(fract(dot(world,vec3(.39,.27,-.32)))*2.-1.);
     float mottleB=1.-abs(fract(dot(world,vec3(-.57,.14,.42)))*2.-1.);
     float wash=smoothstep(.19,.75,mottleA*.62+mottleB*.38);
     float streak=1.-abs(fract(world.x*3.13-world.z*2.83+world.y*.08)*2.-1.);
     float age=smoothstep(.55,.96,streak)*(.2+.8*mottleB);
     vec3 cool=col*vec3(.89,.88,.86);
     vec3 warm=col*vec3(.994,.978,.934)+vec3(.02,.012,.002);
     vec3 mural=mix(cool,warm,wash);
     mural-=vec3(.032,.030,.025)*age;
     col=mix(col,mural,plaster);
   }
   // Precisely identified building materials share the baked face
   // illumination. Discrete mask bands encode the material and a
   // continuous distance fade, avoiding new uniforms, texture reads
   // or passes. Unlike the roof courses, limewash has softer mottling.
   if(day>.001&&fxMask>1.5){
     float kind=floor(fxMask);
     float close=day*clamp(fract(fxMask)/.76,0.,1.);
     if(close>.001){
       float dash=1.-abs(fract(dot(world,vec3(.56,.23,-.41)))*2.-1.);
       float cloud=1.-abs(fract(dot(world,vec3(-.34,.53,.27)))*2.-1.);
       float patina=smoothstep(.18,.84,dash*.64+cloud*.36);
       vec3 surface=col;
       if(kind<2.5){
         float streak=1.-abs(fract(world.x*3.13-world.z*2.83+world.y*.08)*2.-1.);
         float age=smoothstep(.58,.98,streak)*(.24+.76*cloud);
         surface=mix(col*vec3(.85,.89,.92),col*vec3(1.015,.989,.943)+vec3(.019,.011,.002),patina);
         surface-=vec3(.036,.030,.023)*age;
       }else if(kind<4.5){
         // Overlapping painted/clay shingles: courses follow the cone's
         // real height, gently staggered joints, diffuse ridge sheen.
         // Keep seam contrast below the existing baked face gradient.
         float courses=world.y*1.72;
         float row=fract(courses);
         float groove=1.-smoothstep(.055,.185,row);
         float lip=smoothstep(.11,.23,row)*(1.-smoothstep(.26,.46,row));
         float tile=fract(world.x*1.08+world.z*.86+mod(floor(courses),2.)*.5);
         float joint=(1.-smoothstep(.035,.13,min(tile,1.-tile)))*(.6+.4*patina);
         surface=col*mix(vec3(.89,.92,.95),vec3(1.065,1.034,.982),patina);
         surface*=1.-.24*groove-.105*joint;
         surface+=mix(vec3(.077,.044,.022),vec3(.031,.052,.059),step(3.5,kind))*lip;
       }else{
         // Warm age in the cornice and window surround. Long timber
         // grain is broken by small irregular seams, not a dot texture.
         float grain=fract(world.y*3.18+world.x*.31+world.z*.37+dash*.11);
         float split=(1.-smoothstep(.04,.18,grain))*(.36+.64*cloud);
         surface=col*mix(vec3(.84,.88,.90),vec3(1.10,1.04,.91),patina);
         surface*=1.-.20*split;
         surface+=vec3(.040,.024,.011)*cloud;
       }
       col=mix(col,surface,close);
     }
   }
   float boulder=day*clamp(-fxMask,0.,1.);
   if(boulder>.001){
     // Weathered rock, with soft moss clinging mainly to its brighter
     // upper facets. Real-world triangle-wave grain varies coverage,
     // fades out at distance, and uses no texture/pass/noise sample.
     float fine=1.-smoothstep(13.,42.,distance(eye,world));
     float skew=1.-abs(fract(dot(world,vec3(.83,.57,-.72)))*2.-1.);
     float seam=1.-abs(fract(world.y*2.15+world.x*.63+world.z*.41+skew*.19)*2.-1.);
     float chips=smoothstep(.57,.98,seam)*smoothstep(.15,.80,skew);
     vec3 stone=col*vec3(.94,.95,1.015)+vec3(.019,.011,.002);
     stone*=1.-.17*chips*fine;
     float patch=1.-abs(fract(dot(world,vec3(1.37,.89,-.42)))*2.-1.);
     float moss=smoothstep(.68,.98,-fxMask)*smoothstep(.10,.62,skew*patch);
     vec3 green=mix(vec3(.33,.48,.28),vec3(.58,.68,.39),patch);
     stone=mix(stone,green,moss*.72*fine);
     col=mix(col,stone,boulder);
   }
 }else if(mode==4){
   // Weathered sand/dirt material: tiny soft mineral flecks plus a
   // sparse dry-gravel texture. Continuous world space, not screen
   // noise, keeps the pattern fixed to the very mesh the player walks
   // over. Fade before sub-pixel aliasing or at cinematic battle dusk.
   float day=(1.-smoothstep(.0,.10,mood.z))*(1.-smoothstep(.12,.57,mood.x));
   float sand=day*clamp(fxMask,0.,1.);
   if(sand>.001){
     // One hash of the real soil cell, no trigonometric/noise loop.
     // Each tiny fleck sits at a different offset and has a different
     // size, so there is no visible rectangular repeating dot pattern.
     vec2 q=world.xz*4.6;
     vec2 cell=floor(q);
     vec3 h=fract(vec3(cell.xyx)*vec3(.1031,.1030,.0973));
     h+=dot(h,h.yzx+33.33);
     vec2 offset=.24+.52*fract((h.xx+h.yz)*h.zy);
     float variation=fract((h.x+h.y)*h.z);
     vec2 delta=(fract(q)-offset)*vec2(.91,1.16);
     float dist2=dot(delta,delta);
     float scattered=smoothstep(.30,.75,variation);
     float pebble=(1.-smoothstep(.011,.030+.037*variation,dist2))*scattered;
     vec2 shine=delta+vec2(.05,-.045);
     float grit=(1.-smoothstep(.006,.026,dot(shine,shine)))*scattered;
     vec3 dust=col*vec3(1.,.992,.974);
     dust*=1.-.17*pebble;
     dust+=vec3(.072,.060,.038)*grit;
     col=mix(col,dust,sand);
   }
   // The damp sand hugs the real water plane instead of using a
   // circular decal: a darker clay-gold wet edge with a diffuse jade
   // reflection. An irregular soft tide line avoids a flat dark band.
   float beach=day*clamp(fxLocal.x,0.,1.);
   if(beach>.001){
     float tide=1.-abs(fract(dot(world.xz,vec2(.71,.49)))*2.-1.);
     float damp=(1.-smoothstep(.055,.68,world.y+.07*tide))*beach;
     vec3 wet=col*vec3(.70,.77,.78)+vec3(.016,.033,.036);
     float gleam=1.-smoothstep(.015,.23,abs(world.y-.075-.04*tide));
     wet+=vec3(.062,.092,.084)*gleam;
     col=mix(col,wet,damp);
   }
   vec2 v=(world.xz-hero.xz-vec2(.13,-.09))*vec2(1.,1.43);
   col=mix(col,col*vec3(.39,.54,.76),1.-smoothstep(.24,.62,length(v)));
 }
 // The overlooked carved-stone supports receive coherent soft sky
 // bounce and sun exposure instead of a flat blue block. A small
 // directional variation in the mineral faces gives the floating
 // geometry painterly depth, with no texture or extra pass.
 if(mode==0){
   float day=(1.-smoothstep(.0,.10,mood.z))*(1.-smoothstep(.12,.57,mood.x));
   float slab=day*clamp(fxLocal.z,0.,1.);
   if(slab>.001){
     float exposure=clamp(fxLocal.x,0.,1.);
     float seam=1.-abs(fract(dot(world,vec3(.72,1.24,-.58)))*2.-1.);
     float broad=1.-abs(fract(dot(world,vec3(.35,.29,.43)))*2.-1.);
     float weather=smoothstep(.35,.88,seam)*(.38+.62*broad);
     vec3 cool=col*vec3(.80,.89,1.025)+vec3(.018,.031,.048);
     vec3 warm=col*vec3(1.11,1.045,.93)+vec3(.045,.030,.010);
     vec3 stone=mix(cool,warm,smoothstep(.12,.93,exposure));
     stone*=1.-.085*weather;
     stone+=vec3(.047,.036,.023)*broad*exposure;
     col=mix(col,stone,slab);
   }
 }
 // Close foliage clusters catch light between the baked lobe shapes.
 // Opaque/cutaway crown draw paths share this exact treatment. Soft
 // cells are continuous in world space; they disappear with distance,
 // add no texture or pass, and preserve the original alpha/cutaway.
 if(mode==5||mode==11){
   float day=(1.-smoothstep(.0,.10,mood.z))*(1.-smoothstep(.12,.57,mood.x));
   float leaf=day*clamp(fxLocal.z,0.,1.);
   if(leaf>.001){
     float bend=1.-abs(fract(dot(world,vec3(.42,.52,-.39)))*2.-1.);
     float a=1.-abs(fract(dot(world,vec3(1.47,.86,-1.23))+bend*.22)*2.-1.);
     float b=1.-abs(fract(dot(world,vec3(-.91,1.63,.67))-bend*.19)*2.-1.);
     float bunch=smoothstep(.15,.64,a*b);
     float sun=clamp(fxLocal.y,0.,1.);
     float pink=clamp(fxLocal.x,0.,1.);
     vec3 shadow=col*mix(vec3(.84,.89,.93),vec3(.88,.87,.94),pink);
     vec3 bright=col+mix(vec3(.037,.045,.009),vec3(.048,.031,.023),pink)*(.32+.68*sun);
     col=mix(col,mix(shadow,bright,bunch),leaf*.68);
   }
 }
 // Cool the scenery independently of the hero, emissive lines, and the
 // dark depth-writing rock faces. Keep the warm silhouette as a landmark.
 if(mood.x>.001 && (mode<6||mode==11||mode==14||mode==15||mode==16)){
   float luminance=dot(col,vec3(.2126,.7152,.0722));
   vec3 night=vec3(.011,.022,.087)+pow(max(luminance,0.),1.8)*vec3(.19,.31,.52);
   night+=col*vec3(.06,.13,.21);
   col=mix(col,night,mood.x);
   if(riftPhase.z>.001 && mode!=1 && mode!=2){
     vec2 local=world.xz-riftAxis.xy;
     float along=dot(local,riftAxis.zw);
     float across=abs(dot(local,vec2(riftAxis.w,-riftAxis.z)));
     float range=smoothstep(.0,1.35,along)*(1.-smoothstep(riftPhase.y-1.6,riftPhase.y,along));
     float level=1.-smoothstep(3.,6.,abs(world.y-riftPhase.w));
     float glow=range*level*riftPhase.z;
     float rim=across-1.13-.27*sin(along*3.1);
     float halo=1./(1.+.62*across*across);
     col+=glow*(halo*vec3(.02,.16,.51)+exp(-rim*rim*5.)*vec3(.02,.36,.51));
     // The rupture is a powerful source of light, not only a thin
     // glowing incision. Its reflected envelope expands behind the
     // real fracture front, illuminating nearby ground and façades.
     // Wider, cooler reflected light survives the initial white core,
     // with the material's own luminance still readable underneath.
     if(mode==0||mode==4||mode==5||mode==15){
       float age=max(0.,mood.z-4.25);
       float spread=1.8+5.4*smoothstep(.03,.46,age);
       float breadth=across/spread;
       float reflected=exp(-breadth*breadth*1.35);
       float arrival=smoothstep(.0,2.4,riftPhase.y-along);
       float heightFade=1.-smoothstep(3.2,8.5,abs(world.y-riftPhase.w));
       float sweep=range*arrival*heightFade*riftPhase.z*reflected;
       float material=.42+.58*sqrt(clamp(luminance,0.,1.));
       vec3 reflectedLight=vec3(.075,.35,.82)*sweep*material;
       col=1.-(1.-col)*(1.-reflectedLight);
     }
     if(mode==4||mode==0){
       float edge=across-(.67+.12*sin(along*6.2)) * riftPhase.x;
       col=mix(col,vec3(.008,.015,.11),glow*(1.-smoothstep(-.23,.04,edge)));
       col+=vec3(.01,.65,.95)*glow*exp(-edge*edge*160.);
     }
   }
 }
 if(mode==13){
   if(mood.y>.5){
     float light=smoothstep(.42,.68,mood.z)*(1.-smoothstep(.77,1.21,mood.z));
     vec3 cool=col*vec3(.81,.80,.98)+vec3(.018,.035,.086);
     float top=smoothstep(1.13,2.48,world.y-hero.y);
     float edge=pow(1.-clamp(abs(dot(normalize(world-hero-vec3(0.,1.77,0.)),normalize(eye-world))),0.,1.),2.);
     col=cool+vec3(.29,.64,.98)*(.25+.75*light)*top*edge;
     if(mood.z>=2.53&&postMask>.5)col=vec3(.99);
   }
   col=mix(col,col*vec3(.76,.71,.9)+vec3(.015,.028,.08),mood.x);
   if(mood.x>.01){
     float side=dot(world.xz-hero.xz,riftAxis.zw);
     float bright=smoothstep(-.18,.34,side);
     col+=bright*mood.x*vec3(.11,.29,.45);
   }
 }
 // Nearby materials receive a real world-space magical light pulse.
 if(mode!=1 && mode!=2 && mode!=3 && (mode<6 || mode==11 || mode==13 || mode==15)){
   vec3 delta=world-magicLight.xyz;
   float light=magicLight.w/(1.+dot(delta,delta)*.13);
   col=1.-(1.-col)*(1.-vec3(.15,.43,.85)*clamp(light,0.,1.));
 }
 float alpha=1.;
 if(mode==14||mode==16){
   col=mix(col,vec3(.69,.94,1.),fxOpacity);
   if(mode==16)alpha=spiritOpacity;
   else if(postMask>.5)alpha=fxOpacity*.57;
 }
 if(mode==6 || mode==7){
   float mask=clamp(fxMask,0.,1.);
   float flow=sin(dot(fxLocal,vec3(19.,8.,27.))-time*16.);
   float fine=sin(dot(fxLocal,vec3(-48.,13.,38.))+time*25.);
   float sheen=smoothstep(.15,.95,flow*.65+fine*.35);
   float core=pow(mask,2.1);
   col=mix(tint,vec3(.90,.96,1.),core*.065+sheen*.032);
   col+=vec3(.02,.07,.065)*core;
   if(mode==7){col=mix(vec3(.05,.46,.60),vec3(.65,1.,.89),core);alpha=pow(mask,.75)*fxOpacity*.48;}
   else alpha=pow(mask,.80)*fxOpacity;
 }else if(mode==11||mode==15){
   alpha=fxOpacity;
 }else if(mode==8){
   col=mix(tint,vec3(.075,.43,1.),.89);
   alpha=fxOpacity;
 }else if(mode==9){
   col=mix(tint,vec3(.92,1.,.84),.55);alpha=fxOpacity;
 }
 gl_FragColor=vec4(col,postMask>.5 && (mode<6 || mode==10 || mode==12 || mode==13 || (mode==15&&fxOpacity>.985))?0.:alpha);
}`;
