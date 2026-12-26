shader_type spatial;
render_mode unshaded, cull_disabled, fog_disabled, shadows_disabled;
uniform vec4 riftAxis;
uniform vec4 riftPhase;
uniform vec4 mood;
uniform vec3 eye;
uniform float time;
uniform int mode;
varying vec3 tint;
varying vec3 world;
varying vec3 fxLocal;
varying float fxMask;
uniform vec3 hero;
uniform float fxOpacity;
uniform float spiritOpacity;
uniform float postMask;
uniform vec4 magicLight;
uniform vec4 riteSky;
uniform sampler2D sun_depth : filter_linear, repeat_disable;
uniform bool balanced;
uniform bool has_weights = false;

float authoredRamp(vec3 rgb,vec3 dark,vec3 bright){
 vec3 delta=bright-dark;
 float level=dot(rgb-dark,delta)/dot(delta,delta);
 vec3 error=rgb-dark-level*delta;
 if(level<-0.025||level>1.025||dot(error,error)>3.0625)return -1.0;
 return clamp(level,0.0,1.0);
}
float paintedMeadow(vec2 q){
 float fold=1.0-abs(fract(dot(q,vec2(0.071,0.058)))*2.0-1.0);
 float bend=1.0-abs(fract(dot(q,vec2(-0.177,0.131))+fold*fold*0.48)*2.0-1.0);
 float crossShade=1.0-abs(fract(dot(q,vec2(0.241,0.293))-bend*0.44)*2.0-1.0);
 return smoothstep(0.16,0.86,fold*0.49+bend*0.31+crossShade*0.20);
}
void vertex(){
 vec3 position=VERTEX;vec3 color=COLOR.rgb;float wind=has_weights?UV.x:COLOR.a;
 vec3 p=(MODEL_MATRIX*vec4(position,1.0)).xyz;
 float day=(1.0-smoothstep(0.0,0.10,mood.z))*(1.0-smoothstep(0.12,0.57,mood.x));
 if((mode<6 || mode==11 || mode==15) && wind>0.0){
   float sway=sin(time*2.7+p.x*0.72+p.z*1.2);
   p.x+=wind*sway;
   if(mode==0 && day>0.001){
     float gust=0.5+0.5*sin(time*1.36-p.x*0.32+p.z*0.22);
     p.x+=day*wind*(0.62*gust-0.26)*sway;
     p.z+=day*wind*0.44*gust*sway;
   }
 }
 if(riftPhase.x>0.0001 && (mode==4||mode==0)){
   vec2 local=p.xz-riftAxis.xy;
   float along=dot(local,riftAxis.zw);
   vec2 lateral=vec2(riftAxis.w,-riftAxis.z);
   float across=dot(local,lateral);
   float seed=sin(along*4.43)+0.49*cos(along*8.13);
   float range=smoothstep(0.35,2.4,along)*(1.0-smoothstep(riftPhase.y-2.2,riftPhase.y,along));
   float nearGround=1.0-smoothstep(2.8,5.2,abs(p.y-riftPhase.w));
   float impulse=range*riftPhase.x*nearGround;
   float edge=abs(across)-1.0-seed*0.13;
   float bank=exp(-edge*edge*1.1);
   p.y+=impulse*(bank*(0.43+0.19*seed)-0.68*(1.0-smoothstep(0.0,0.97,abs(across))));
   p.xz+=lateral*sign(across)*impulse*(0.40+0.12*seed)*bank;
 }
 world=p;
 fxLocal=position;
 fxMask=wind;
 float d=distance(eye,p);
 float mist=1.0-exp(-0.009*max(d-6.0,0.0));
 vec3 haze=mix(vec3(0.48,0.79,1.0),vec3(0.86,0.95,1.0),smoothstep(38.0,161.0,d));
 tint=mix(color,haze,mist);
 if((mode==2 && length(p.xz)>174.0)||mode==6||mode==7||mode==12)tint=color;
 if(day>0.001 && (mode==0||mode==2||mode==4||mode==5||mode==11||mode==15)){
   float material=mode==0?smoothstep(0.02,0.16,color.g-max(color.r,color.b)):1.0;
   float leafyAir=0.0,roseAir=0.0;
   float lum=dot(color,vec3(0.2126,0.7152,0.0722));
   float warmth=smoothstep(0.18,0.76,lum);
   vec3 base=mix(color,vec3(lum),0.105-0.045*warmth);
   vec3 lit=base*mix(vec3(0.81,0.91,1.10),vec3(1.075,1.025,0.91),warmth);
   lit+=mix(vec3(0.012,0.024,0.041),vec3(0.022,0.016,0.006),warmth);
   if(mode!=2){
     float leaf=smoothstep(0.04,0.21,color.g-max(color.r,color.b));
     float yellow=smoothstep(0.16,0.42,color.r-color.b);
     float greenSurface=max(leaf,smoothstep(0.12,0.34,color.g-color.b)*smoothstep(0.0,0.15,color.g-color.r));
     vec3 leafTone=lit*mix(vec3(0.82,0.88,0.95),vec3(0.79,0.85,0.96),yellow);
     leafTone=mix(leafTone,vec3(dot(leafTone,vec3(0.2126,0.7152,0.0722))),0.055+0.06*yellow);
     if(mode==0 && wind>0.0)leafTone*=vec3(1.05,1.065,1.015);
     lit=mix(lit,leafTone,greenSurface);
     if(mode==0||mode==4){
       vec2 q=position.xz;
       float a=1.0-abs(fract(dot(q,vec2(0.047,0.031))-time*0.016)*2.0-1.0);
       float b=1.0-abs(fract(dot(q,vec2(-0.036,0.054))+time*0.009)*2.0-1.0);
       float fine=1.0-abs(fract(dot(q,vec2(0.139,-0.161)))*2.0-1.0);
       float pigment=smoothstep(0.22,0.71,a*0.56+b*0.30+fine*0.14);
       vec3 cool=lit*vec3(0.81,0.91,0.95)+vec3(0.0,0.015,0.022);
       vec3 warm=lit*vec3(1.045,1.018,0.92)+vec3(0.028,0.017,0.0);
       lit=mix(lit,mix(cool,warm,pigment),greenSurface*0.88);
       if(mode==0){
         vec3 rgb=floor(color*255.0+0.5);
         bool rootA=all(equal(rgb,vec3(87.0,185.0,88.0)));
         bool rootB=all(equal(rgb,vec3(120.0,189.0,75.0)));
         float nearBlade=1.0-smoothstep(15.0,38.0,d);
         if((rootA||rootB)&&wind<=0.0&&length(p-position)<0.002){
           vec3 deep=lit*vec3(0.69,0.85,0.85)+vec3(0.008,0.015,0.022);
           lit=mix(lit,deep,nearBlade*0.88);
           float pool=paintedMeadow(q);
           vec3 sunk=lit*mix(vec3(0.63,0.80,0.77),vec3(1.09,1.043,0.88),pool);
           lit=mix(lit,sunk,nearBlade*0.72);
         }
         if(wind>0.085&&wind<0.095&&color.g>color.r&&color.g-color.b>0.23){
           float bend=clamp(0.5+(p.x-position.x)*4.0,0.0,1.0);
           vec3 shade=lit*vec3(0.83,0.94,1.02);
           vec3 rim=lit*vec3(1.05,1.04,0.91)+vec3(0.044,0.026,0.004);
           lit=mix(lit,mix(shade,rim,0.22+0.57*pigment+0.21*bend),nearBlade*0.85);
           float pool=paintedMeadow(q);
           vec3 dapple=lit*mix(vec3(0.66,0.84,0.83),vec3(1.18,1.13,0.83),pool);
           dapple+=vec3(0.052,0.038,0.002)*pool;
           lit=mix(lit,dapple,nearBlade*0.79);
         }
         if(wind<0.0)lit=mix(lit,lit*vec3(0.67,0.75,0.80)+vec3(0.005,0.010,0.014),clamp(-wind,0.0,1.0)*0.82);
       }
       if(mode==4){
         float sand=smoothstep(0.12,0.34,color.r-color.b)*smoothstep(0.015,0.14,color.r-color.g);
         float grain=1.0-abs(fract(dot(q,vec2(0.284,0.207)))*2.0-1.0);
         float worn=smoothstep(0.13,0.82,a*0.35+b*0.32+fine*0.20+grain*0.13);
         vec3 earth=lit*mix(vec3(0.83,0.78,0.70),vec3(1.015,0.985,0.93),worn);
         lit=mix(lit,earth,sand*0.72);
         vec2 grid=(position.xz+55.0)/0.625;
         vec2 error=abs(grid-floor(grid+0.5));
         float ground=1.0-smoothstep(0.0001,0.001,max(error.x,error.y));
         float contact=clamp(-wind,0.0,1.0)*ground;
         vec3 grounded=lit*vec3(0.62,0.71,0.78)+vec3(0.007,0.012,0.017);
         lit=mix(lit,grounded,contact*0.88);
         float dryTrail=ground*sand*smoothstep(1.30,2.10,position.y)
             *smoothstep(0.20,0.36,color.r-color.b);
         vec3 clay=lit*mix(vec3(0.83,0.69,0.60),vec3(0.99,0.88,0.75),worn)
             +vec3(0.026,0.015,0.006);
         lit=mix(lit,clay,smoothstep(0.015,0.80,dryTrail)*0.76);
         fxMask=sand*ground*(1.0-smoothstep(12.0,32.0,d));
         float meadow=ground*greenSurface*(1.0-sand)*smoothstep(0.86,1.6,position.y);
         float meadowClose=meadow*(1.0-smoothstep(19.0,48.0,d));
         float pool=meadowClose>0.001?paintedMeadow(q):0.0;
         float exposure=smoothstep(0.35,0.76,lum);
         fxLocal=vec3(sand*(1.0-smoothstep(0.75,1.12,position.y))*(1.0-smoothstep(20.0,57.0,d)),
           meadowClose,mix(0.09,0.98,pool*mix(0.52,1.0,exposure)));
       }
     }
     if(mode==5||mode==11){
       float pink=smoothstep(0.62,0.83,color.r)*smoothstep(0.06,0.20,color.r-color.g)*smoothstep(0.015,0.095,color.b-color.g);
       float amber=1.0-step(-1.5,wind);
       float crown=max(max(greenSurface,pink),amber);
       float top=smoothstep(0.36,0.79,lum);
       float patchA=1.0-abs(fract(dot(p,vec3(0.183,0.247,0.131)))*2.0-1.0);
       float patchB=1.0-abs(fract(dot(p,vec3(-0.269,0.153,0.213)))*2.0-1.0);
       float dapple=patchA*patchB;
       vec3 shaded=lit*mix(mix(vec3(0.69,0.78,0.885),vec3(0.89,0.76,0.88),pink),vec3(0.86,0.76,0.70),amber);
       vec3 sunlight=lit+mix(mix(vec3(0.095,0.077,0.022),vec3(0.093,0.055,0.042),pink),vec3(0.105,0.078,0.024),amber);
       vec3 foliage=mix(shaded,sunlight,top);
       foliage*=0.94+0.10*dapple;
       foliage+=vec3(0.026,0.023,0.011)*dapple*top;
       lit=mix(lit,foliage,crown);
       float fixedFoliage=mode==5?1.0-smoothstep(0.001,0.01,length(p-position)):1.0;
       float leafDetail=crown*(1.0-smoothstep(12.0,38.0,d))*fixedFoliage;
       leafyAir=crown*fixedFoliage;
       roseAir=max(pink,amber*0.65);
       fxLocal=vec3(max(pink,amber*0.65),top,leafDetail);
       if(mode==5){
         float ivory=smoothstep(0.55,0.79,lum)*smoothstep(0.0,0.045,color.r-color.g)*(1.0-smoothstep(0.052,0.105,color.r-color.g));
         float cream=smoothstep(-0.018,0.055,color.g-color.b);
         float fixedGeometry=1.0-smoothstep(0.001,0.01,length(p-position));
         fxMask=ivory*cream*(1.0-crown)*fixedGeometry*(1.0-smoothstep(24.0,63.0,d));
         vec3 rgb=floor(color*255.0+0.5);
         bool low=all(equal(rgb,vec3(101.0,112.0,136.0)));
         bool mid=all(equal(rgb,vec3(147.0,155.0,159.0)));
         bool high=all(equal(rgb,vec3(197.0,201.0,185.0)));
         float mineral=low?0.04:mid?0.50:high?1.0:-1.0;
         if(mineral<0.0&&fixedGeometry>0.99&&wind==0.0){
           vec2 q=position.xz;
           if(q.x>23.1&&q.x<28.9&&q.y>-33.2&&q.y<-28.7){
             mineral=max(authoredRamp(rgb,vec3(101.0,121.0,129.0),vec3(192.0,189.0,165.0)),
               authoredRamp(rgb,vec3(97.0,118.0,127.0),vec3(167.0,170.0,154.0)));
           }else if(q.x>-44.0&&q.x<-42.35&&q.y>11.45&&q.y<16.75){
             vec2 a=q-vec2(-43.10,12.38),b=q-vec2(-43.22,15.94);
             if(dot(a,a)<0.50||dot(b,b)<0.49){
               mineral=max(authoredRamp(rgb,vec3(106.0,128.0,135.0),vec3(192.0,189.0,166.0)),
                 authoredRamp(rgb,vec3(102.0,124.0,132.0),vec3(169.0,171.0,156.0)));
             }
           }else if(q.x>-40.35&&q.x<-36.6&&q.y>22.35&&q.y<29.45){
             mineral=max(authoredRamp(rgb,vec3(140.0,151.0,147.0),vec3(218.0,194.0,155.0)),
               authoredRamp(rgb,vec3(131.0,144.0,142.0),vec3(192.0,178.0,149.0)));
           }
         }
         if(mineral>=0.0&&fixedGeometry>0.99){
           float exposure=smoothstep(0.04,0.97,mineral);
           vec3 coolRock=lit*vec3(0.62,0.79,1.075)+vec3(0.013,0.029,0.045);
           vec3 sunRock=lit*vec3(1.13,1.035,0.82)+vec3(0.065,0.033,0.004);
           lit=mix(lit,mix(coolRock,sunRock,exposure),0.82);
           fxMask=-(0.51+0.49*exposure);
           fxLocal.z=0.0;
         }
         if(fixedGeometry>0.99&&wind==0.0){
           float wall=authoredRamp(rgb,vec3(190.0,185.0,181.0),vec3(255.0,244.0,216.0));
           float clay=authoredRamp(rgb,vec3(173.0,76.0,70.0),vec3(230.0,87.0,55.0));
           float tile=authoredRamp(rgb,vec3(51.0,97.0,137.0),vec3(53.0,117.0,152.0));
           float timber=authoredRamp(rgb,vec3(104.0,61.0,70.0),vec3(130.0,65.0,56.0));
           if(all(equal(rgb,vec3(120.0,64.0,52.0))))timber=0.62;
           float close=1.0-smoothstep(10.0,46.0,d);
           if(wall>=0.0){
             vec3 mortar=mix(vec3(0.69,0.75,0.77),vec3(0.998,0.963,0.851),smoothstep(0.15,0.98,wall));
             lit=mix(lit,mortar,0.74);
             fxMask=2.0+0.76*close;
           }else if(clay>=0.0){
             vec3 roof=mix(vec3(0.48,0.205,0.211),vec3(0.955,0.405,0.20),smoothstep(0.13,0.96,clay));
             lit=mix(lit,roof,0.74);
             fxMask=3.0+0.76*close;
           }else if(tile>=0.0){
             vec3 roof=mix(vec3(0.145,0.293,0.435),vec3(0.27,0.535,0.623),smoothstep(0.13,0.96,tile));
             lit=mix(lit,roof,0.80);
             fxMask=4.0+0.76*close;
           }else if(timber>=0.0){
             vec3 grain=mix(vec3(0.272,0.142,0.144),vec3(0.565,0.337,0.209),smoothstep(0.10,0.99,timber));
             lit=mix(lit,grain,0.79);
             fxMask=5.0+0.76*close;
           }
         }
         if(fxMask>1.5||fxMask<0.0)leafyAir=0.0;
       }
     }
   }
   if(mode==15){
     float exposure=smoothstep(0.15,0.35,color.r-color.b);
     float close=1.0-smoothstep(17.0,43.0,d);
     vec3 shadowWood=lit*vec3(0.71,0.81,1.02)+vec3(0.013,0.019,0.036);
     vec3 sunWood=lit*vec3(1.19,1.08,0.84)+vec3(0.058,0.034,0.005);
     lit=mix(lit,mix(shadowWood,sunWood,exposure),close*0.92);
   }
   float altitude=smoothstep(0.0,46.0,p.y);
   float fog=1.0-exp(-mix(0.0115,0.0067,altitude)*max(d-6.0,0.0));
   vec3 farAir=mix(vec3(0.46,0.69,0.78),vec3(0.79,0.90,0.93),smoothstep(24.0,158.0,d));
   const vec3 sunDirection=vec3(-0.564,0.785,0.282);
   float towards=smoothstep(0.08,0.99,dot((p-eye)/max(d,0.001),sunDirection));
   farAir+=towards*smoothstep(22.0,145.0,d)*vec3(0.075,0.039,-0.012);
   float woodland=mode==15?1.0:leafyAir;
   if(woodland>0.001&&d>14.0){
     float layer=woodland*smoothstep(14.0,55.0,d);
     vec3 cool=mix(vec3(0.71,0.95,1.15),vec3(0.88,0.94,1.10),roseAir);
     vec3 scatter=mix(vec3(0.018,0.047,0.061),vec3(0.037,0.045,0.055),roseAir);
     if(mode==15){
       cool=vec3(0.77,0.94,1.12);
       scatter=vec3(0.023,0.037,0.048);
     }
     lit=mix(lit,lit*cool+scatter,layer*0.84);
     float extra=0.14*layer*(1.0-0.40*altitude);
     fog=min(0.86,fog+extra);
     vec3 woodlandHaze=mix(vec3(0.47,0.68,0.72),vec3(0.62,0.71,0.79),roseAir);
     farAir=mix(farAir,woodlandHaze,layer*0.48);
   }
   if(mode==2){
     float cloud=smoothstep(0.73,0.92,min(color.r,color.g))*smoothstep(14.0,25.0,p.y);
     float stone=(1.0-smoothstep(0.045,0.15,color.g-color.b))*(1.0-smoothstep(0.62,0.85,color.r));
     float visibleRock=stone*(1.0-cloud)*(1.0-smoothstep(78.0,185.0,d));
     fxMask=visibleRock;
     if(wind<0.0)fxMask=-clamp(-wind,0.0,1.0)*(1.0-smoothstep(80.0,160.0,d))*smoothstep(0.055,0.175,color.g-color.b);
     float ridgeFog=mix(0.16,0.29,smoothstep(78.0,245.0,d));
     fog=min(fog,ridgeFog)*(1.0-0.85*cloud);
     lit=mix(color,lit,0.62*(1.0-cloud));
     lit=mix(lit,lit*vec3(0.83,0.91,0.98),0.65*(1.0-cloud));
     farAir=mix(vec3(0.43,0.64,0.76),vec3(0.65,0.79,0.87),smoothstep(68.0,220.0,d));
     float lobe=(color.r*255.0-181.0)/74.0;
     vec2 cloudRGB=(vec2(216.0,232.0)+lobe*vec2(39.0,17.0))/255.0;
     bool cloudPalette=lobe>=-0.015&&lobe<=1.015&&length(color.gb-cloudRGB)<0.009;
     if(cloudPalette&&length(p.xz)>174.0&&p.y>12.0){
       float shape=smoothstep(0.035,0.99,lobe);
       float sunward=smoothstep(-0.25,0.56,dot((p-eye).xz/max(d,0.001),sunDirection.xz));
       float fold=1.0-abs(fract(dot(p.xz,vec2(0.031,0.024))+p.y*0.022)*2.0-1.0);
       vec3 under=mix(vec3(0.53,0.69,0.84),vec3(0.69,0.64,0.76),sunward*0.90);
       vec3 body=mix(vec3(0.78,0.88,0.96),vec3(0.94,0.82,0.74),sunward*0.84);
       vec3 sunlit=mix(vec3(0.985,0.995,1.0),vec3(1.0,0.952,0.835),sunward);
       vec3 vapor=mix(under,body,smoothstep(0.0,0.76,shape));
       vapor=mix(vapor,sunlit,smoothstep(0.43,1.0,shape));
       vapor=mix(vapor,under,fold*0.19*(1.0-shape)*(1.0-shape));
       float air=smoothstep(145.0,280.0,d);
       vec3 airborne=mix(vec3(0.78,0.875,0.95),vec3(0.91,0.85,0.82),sunward);
       lit=mix(vapor,airborne,air*0.16);
       fog*=0.26;
       fxMask=0.0;
     }else{
       float layer=smoothstep(145.0,239.0,length(p.xz));
       float exposure=smoothstep(mix(0.30,0.49,layer),mix(0.64,0.74,layer),color.r);
       float body=stone*(1.0-cloud);
       float airDepth=smoothstep(85.0,225.0,d);
       vec3 coolFace=lit*vec3(0.69,0.82,1.035)+vec3(0.004,0.012,0.034);
       vec3 sunFace=lit*vec3(1.13,1.055,0.94)+vec3(0.052,0.031,0.004);
       vec3 relief=mix(coolFace,sunFace,exposure);
       lit=mix(lit,relief,body*mix(0.97,0.37,airDepth));
       fog*=1.0-body*(1.0-airDepth)*0.37;
     }
   }
   tint=mix(tint,mix(lit,farAir,fog),day*material);
   if(mode==0){
     fxLocal=vec3(0.0);
     float slab=(color.r*255.0-67.0)/49.0;
     vec2 slabGB=(vec2(88.0,119.0)+slab*vec2(56.0,36.0))/255.0;
     bool stone=slab>=-0.02&&slab<=1.02&&length(color.gb-slabGB)<0.009;
     if(stone&&wind==0.0&&length(p-position)<0.002){
       fxLocal=vec3(clamp(slab,0.0,1.0),0.0,1.0-smoothstep(16.0,49.0,d));
     }
   }
   if(mode==0 && wind==0.0 && color.r>0.70 && color.g<0.999 && length(p-position)<0.002){
     vec3 rgb=floor(color*255.0+0.5);
     bool heart=all(equal(rgb,vec3(255.0,181.0,43.0)));
     bool ivory=all(equal(rgb,vec3(255.0,254.0,240.0)));
     bool gold=all(equal(rgb,vec3(255.0,195.0,38.0)));
     bool rose=all(equal(rgb,vec3(255.0,136.0,162.0)));
     bool lilac=all(equal(rgb,vec3(184.0,161.0,255.0)));
     if(heart||ivory||gold||rose||lilac){
       float pigment=1.0-abs(fract(dot(position.xz,vec2(0.107,-0.091)))*2.0-1.0);
       vec3 petal=color;
       if(heart)petal=vec3(0.90,0.48,0.10);
       if(ivory)petal=vec3(0.995,0.99,0.94);
       if(gold)petal=vec3(1.0,0.81,0.24);
       if(rose)petal=vec3(1.0,0.60,0.71);
       if(lilac)petal=vec3(0.77,0.70,1.0);
       petal=mix(petal*vec3(0.95,0.96,1.0),petal+vec3(0.03,0.026,0.008),pigment);
       tint=mix(tint,mix(petal,farAir,fog),day*(1.0-smoothstep(15.0,42.0,d)));
     }
   }
 }
 POSITION=PROJECTION_MATRIX*VIEW_MATRIX*vec4(p,1.0);
}

float correctedCoveShore(vec2 p,float shore){
 if(p.x>41.8&&p.x<55.5&&p.y>-17.25&&p.y<-7.5){
  vec2 edge;
  if(p.y<-16.25000) edge=mix(vec2(45.28270,0.95186),vec2(45.60475,0.87764),(p.y+17.25000)/1.00000);
  else if(p.y<-15.62500) edge=mix(vec2(45.60475,0.87764),vec2(44.39521,0.47446),(p.y+16.25000)/0.62500);
  else if(p.y<-15.00000) edge=mix(vec2(44.39521,0.47446),vec2(43.28558,0.75243),(p.y+15.62500)/0.62500);
  else if(p.y<-14.37500) edge=mix(vec2(43.28558,0.75243),vec2(43.30096,0.99687),(p.y+15.00000)/0.62500);
  else if(p.y<-13.75000) edge=mix(vec2(43.30096,0.99687),vec2(43.38475,0.91894),(p.y+14.37500)/0.62500);
  else if(p.y<-12.50000) edge=mix(vec2(43.38475,0.91894),vec2(44.10569,0.80945),(p.y+13.75000)/1.25000);
  else if(p.y<-11.25000) edge=mix(vec2(44.10569,0.80945),vec2(45.19833,0.72195),(p.y+12.50000)/1.25000);
  else if(p.y<-10.00000) edge=mix(vec2(45.19833,0.72195),vec2(46.50175,0.51388),(p.y+11.25000)/1.25000);
  else if(p.y<-9.37500) edge=mix(vec2(46.50175,0.51388),vec2(48.32840,0.36472),(p.y+10.00000)/0.62500);
  else if(p.y<-8.75000) edge=mix(vec2(48.32840,0.36472),vec2(49.69291,0.55762),(p.y+9.37500)/0.62500);
  else if(p.y<-8.12500) edge=mix(vec2(49.69291,0.55762),vec2(50.18923,0.90868),(p.y+8.75000)/0.62500);
  else edge=mix(vec2(50.18923,0.90868),vec2(50.26723,0.99230),(p.y+8.12500)/0.62500);
  float local=max(0.0,(p.x-edge.x)*edge.y);
  float mask=smoothstep(-17.25,-16.0,p.y)*(1.0-smoothstep(-8.5,-7.5,p.y))*smoothstep(41.8,43.0,p.x)*(1.0-smoothstep(52.5,55.5,p.x));
  return mix(shore,local,mask);
 }
 return shore;
}
float hashCloud(vec3 p){
  p=fract(p*vec3(0.1031,0.1030,0.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
float cloudNoise(vec3 p){
 vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
 return mix(mix(mix(hashCloud(i),hashCloud(i+vec3(1,0,0)),f.x),mix(hashCloud(i+vec3(0,1,0)),hashCloud(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(hashCloud(i+vec3(0,0,1)),hashCloud(i+vec3(1,0,1)),f.x),mix(hashCloud(i+vec3(0,1,1)),hashCloud(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float clouds(vec3 p){
 float v=0.0,a=0.54;for(int i=0;i<4;i++){v+=a*cloudNoise(p);p=p*2.03+vec3(9.7,2.1,6.4);a*=0.5;}return v;
}
void fragment(){
 vec3 col=tint;
 if(mode==10){
   
   vec3 dir=normalize(world-eye);
   float stage=mood.z;
   bool wide=stage>=1.48;
   vec3 center=normalize(hero+vec3(0.0,3.12,0.0)-eye);
   vec3 along=normalize(cross(center,vec3(0.0,1.0,0.0)));
   vec3 up=cross(along,center);
   vec2 P=vec2(dot(dir,along),dot(dir,up));
   float az=wide?atan(P.y,P.x):atan(dir.x,dir.z);
   float r=length(P*vec2(0.88,1.08));
   float twist=az+1.62*r-stage*0.23;
   vec3 storm=wide?vec3(cos(twist)*r,sin(twist)*r,r*0.61):dir;
   vec3 spiral=storm*(wide?5.7:5.25);
   if(!wide){
     spiral.x+=0.59*sin(az*2.0+dir.y*3.0+stage*0.42);
     spiral.z+=0.52*cos(az*3.0-dir.y*4.0+stage*0.35);
   }
   spiral+=vec3(0.13*stage,-0.18*stage,stage*0.063);
   float n=clouds(spiral);
   float m=cloudNoise(spiral*1.41+vec3(0.23,-0.19,0.14));
   float flour=sin(twist*3.0+2.2*(n-0.5));
   float rr=wide?r-0.39-0.11*flour:dir.y-0.55-0.095*sin(az*3.0+stage*0.77);
   float belt=rr-0.29*(n-0.51);
   float density=smoothstep(0.22,0.74,n);
   float rim=exp(-belt*belt*47.0);
   float inner=exp(-(belt-0.09)*(belt-0.09)*186.0);
   float cloudLight=smoothstep(0.16,0.71,m*0.49+n*0.77-0.18);
   float crack=1.0-smoothstep(0.0,0.034,abs(belt+0.09*(m-0.5)));
   float flash=smoothstep(0.47,0.67,stage)*(1.0-smoothstep(0.81,1.21,stage));
   float scale=wide?0.79+0.42*smoothstep(1.59,1.97,stage):0.53+0.87*flash;
   col=mix(vec3(0.004,0.008,0.035),vec3(0.038,0.076,0.24),density);
   col+=vec3(0.045,0.15,0.4)*rim*(density+cloudLight)*scale;
   col+=vec3(0.14,0.37,0.71)*(inner*cloudLight+crack*rim*0.53)*scale;
   col+=vec3(0.28,0.37,0.52)*pow(cloudLight,4.0)*scale*(0.29+rim);
   if(wide){
     float collapse=1.0-smoothstep(2.31,2.52,stage);
     float centre=1.0/(1.0+r*r*22.0);
     col+=vec3(0.17,0.18,0.42)*centre;
     col+=vec3(0.06,0.13,0.36)*pow(max(0.0,flour),4.0)*density;
     col*=0.22+0.78*collapse;
   }
 }else if(mode==1){
   vec3 dir=normalize(world-eye);
   float h=clamp(dir.y,0.0,1.0);
   float day=(1.0-smoothstep(0.0,0.10,mood.z))*(1.0-smoothstep(0.12,0.57,mood.x));
   if(day<1.0){
     col=mix(vec3(0.87,0.981,1.0),vec3(0.18,0.67,0.992),smoothstep(0.0,0.36,h));
     col=mix(col,vec3(0.078,0.31,0.89),smoothstep(0.27,0.96,h));
     col+=vec3(0.94,0.77,0.53)*pow(max(0.0,dot(dir,normalize(vec3(-0.72,0.49,-1.0)))),18.0);
   }
   if(day>0.001){
     const vec3 sunDirection=vec3(-0.564,0.785,0.282);
     float sun=max(0.0,dot(dir,sunDirection));
     vec3 clearSky=mix(vec3(0.865,0.955,0.969),vec3(0.28,0.665,0.915),smoothstep(0.0,0.36,h));
     clearSky=mix(clearSky,vec3(0.105,0.385,0.805),smoothstep(0.27,0.96,h));
     clearSky+=vec3(0.105,0.080,0.035)*pow(sun,5.0);
     clearSky=mix(clearSky,vec3(1.0,0.965,0.825),pow(sun,38.0)*0.89);
     float coastalLight=smoothstep(-0.25,0.56,dot(dir.xz,sunDirection.xz));
     float horizon=1.0-smoothstep(0.015,0.23,h);
     vec3 coastalHaze=mix(vec3(0.79,0.90,0.96),vec3(1.0,0.945,0.84),coastalLight);
     clearSky=mix(clearSky,coastalHaze,horizon*0.60);
     vec2 air=dir.xz/max(0.17,h);
     float along=dot(air,vec2(0.55,0.83));
     float across=dot(air,vec2(-0.83,0.55));
     float bend=1.0-abs(fract(along*0.33+across*0.16)*2.0-1.0);
     float fold=1.0-abs(fract(along*0.49-across*0.23)*2.0-1.0);
     float ridge=1.0-abs(fract(across*0.91+along*0.10+bend*bend*0.71+fold*0.19)*2.0-1.0);
     float body=1.0-abs(fract(along*0.35-across*0.21+fold*0.20)*2.0-1.0);
     float veil=smoothstep(0.30,0.87,body*0.66+fold*0.34)*smoothstep(0.30,0.86,ridge);
     float wisps=smoothstep(0.56,0.95,ridge)*smoothstep(0.36,0.87,body);
     float altitude=smoothstep(0.12,0.28,h)*(1.0-smoothstep(0.70,0.94,h));
     vec3 silver=mix(vec3(0.79,0.89,0.957),vec3(0.985,0.935,0.85),sun*0.72);
     clearSky=mix(clearSky,silver,altitude*(veil*0.22+wisps*0.24));
     col=mix(col,clearSky,day);
   }
   if(riteSky.z>0.001){
     vec3 centre=normalize(vec3(riteSky.x,0.16,riteSky.y));
     float radius=length(dir-centre),disc=1.0-smoothstep(0.119,0.128,radius);
     float corona=exp(-pow((radius-0.137)/0.050,2.0));
     float halo=exp(-pow(radius/0.29,2.0));
     float ribbons=0.50+0.50*sin(atan(dir.y-centre.y,dot(dir-centre,vec3(-centre.z,0.0,centre.x)))*9.0+radius*28.0-time*0.7);
     float clouds=exp(-pow((radius-0.205)/0.084,2.0))*(0.45+0.55*ribbons);
     float red=riteSky.w<0.0?-1.0-riteSky.w:riteSky.w;
     float localVeil=riteSky.w<0.0?1.0-red:0.0;
     vec3 skyTone=mix(vec3(0.32,0.23,0.26),vec3(0.44,0.053,0.08),red);
     skyTone=mix(skyTone,mix(vec3(0.72,0.58,0.41),vec3(0.91,0.22,0.21),red),halo*0.63);
     vec3 solar=mix(vec3(1.0,0.91,0.73),vec3(1.0,0.65,0.53),red);
     skyTone+=solar*(corona*0.81+clouds*0.34);
     skyTone=mix(skyTone,mix(vec3(0.13,0.085,0.075),vec3(0.15,0.024,0.05),red),disc);
     vec3 pearlSky=mix(vec3(0.44,0.44,0.49),vec3(0.76,0.71,0.64),clamp(h*0.5+0.5,0.0,1.0));
     skyTone=mix(skyTone,pearlSky,localVeil);
     col=mix(col,clamp(skyTone,0.0,1.0),riteSky.z);
   }
 }else if(mode==3){
   if(world.y>0.015&&world.x>41.9&&world.x<49.7&&world.z>7.25&&world.z<10.35){
     float d=distance(world,eye);
     float across=world.z-(8.60+0.50*sin((world.x-43.0)*0.45));
     float strand=0.5+0.5*sin(across*23.0+1.30*sin(world.x*3.0-time*2.0)+0.46*sin(world.x*8.2-time*4.1));
     float fine=0.5+0.5*sin(across*41.0-world.x*4.0+time*2.8);
     float rush=0.5+0.5*sin(world.x*9.3-time*8.6+across*6.2+fine*0.9);
     float white=smoothstep(0.57,0.94,strand)*(0.21+0.79*rush);
     float ledge=max(1.0-smoothstep(0.05,0.46,abs(world.x-44.02)),max(1.0-smoothstep(0.04,0.48,abs(world.x-45.39)),1.0-smoothstep(0.04,0.47,abs(world.x-46.91))));
     float broken=ledge*smoothstep(0.36,0.86,rush*0.65+fine*0.35);
     float plunge=smoothstep(0.15,0.55,world.y)*(1.0-smoothstep(4.5,6.2,world.y));
     col=mix(col,vec3(0.30,0.64,0.73),0.22+0.12*(1.0-strand));
     col=mix(col,vec3(0.91,0.97,0.96),(0.07+0.44*white+0.36*broken)*(0.72+0.28*plunge));
     col=mix(col,vec3(0.65,0.87,0.85),1.0-smoothstep(0.04,0.44,world.y));
     col=mix(col,vec3(0.65,0.83,0.88),smoothstep(40.0,115.0,d)*0.65);
   }else if(world.y>0.45){
     float d=distance(world,eye);
     float rush=smoothstep(3.19,3.54,world.y);
     float a=sin(world.x*8.5-time*(2.5+rush*3.5)+0.72*sin(world.z*2.5+world.x*0.6));
     float b=sin(world.z*3.4+world.x*1.1-time*0.85);
     float wave=0.77*a+0.23*b;
     float lines=smoothstep(0.55,0.95,a)*(0.36+0.64*smoothstep(-0.55,0.65,b))*(1.0-smoothstep(24.0,62.0,d));
     float grazing=1.0-abs(normalize(world-eye).y);
     col=mix(col,vec3(0.49,0.78,0.85),grazing*grazing*0.30);
     col+=wave*0.022;
     col=mix(col,vec3(0.91,0.97,0.94),lines*(0.12+0.40*rush));
   }else{
   float d=distance(world,eye);
   float roll=sin(world.z*4.3+time*1.3+sin(world.x*0.95+time));
   float crossWave=sin(world.z*7.7+world.x*1.3+time);
   float ripples=sin(world.x*3.0-world.z*1.7);
   float r=length(world.xz)+2.0*sin(world.x*0.31)*sin(world.z*0.27);
   float day=(1.0-smoothstep(0.0,0.10,mood.z))*(1.0-smoothstep(0.12,0.57,mood.x));
   if(day<1.0){
     float w=roll*0.52+crossWave*0.33+ripples*0.15;
     col=mix(vec3(0.19,0.91,0.85),vec3(0.045,0.546,0.863),smoothstep(51.0,80.0,r+w*2.0));
     col+=0.055*w+smoothstep(0.8,0.98,w)*0.56;
     col=mix(col,vec3(0.91,1.0,1.0),1.0-smoothstep(50.7,51.25,r+0.34*w));
     col=mix(col,vec3(0.78,0.93,1.0),smoothstep(32.0,169.0,d));
   }
   if(day>0.001){
     vec3 view=(world-eye)/max(d,0.001);
     const vec3 sunDirection=vec3(-0.564,0.785,0.282);
     vec3 reflectedSun=vec3(sunDirection.x,-sunDirection.y,sunDirection.z);
     float glare=smoothstep(0.16,0.88,dot(view,reflectedSun));
     float coastalLight=smoothstep(-0.25,0.56,dot(view.xz,sunDirection.xz));
     float grazing=1.0-clamp(abs(view.y),0.0,1.0);
     float shore=correctedCoveShore(world.xz,max(0.0,r-50.5));
     if(abs(world.x-61.0)<17.5&&abs(world.z-5.0)<17.5){
       float edge=(length((world.xz-vec2(61.0,5.0))/vec2(5.5,4.2))-0.919)*4.7;
       shore=mix(shore,min(shore,max(0.0,edge)),1.0-smoothstep(4.0,11.0,edge));
     }
     if(abs(world.x)<19.0&&abs(world.z-61.0)<17.5){
       float edge=(length((world.xz-vec2(0.0,61.0))/vec2(6.7,5.4))-0.916)*5.9;
       shore=mix(shore,min(shore,max(0.0,edge)),1.0-smoothstep(4.0,11.0,edge));
     }
     float swell=1.0-abs(fract(world.x*0.079+world.z*0.057)*2.0-1.0);
     float fold=1.0-abs(fract(world.x*0.031-world.z*0.047+swell*0.27)*2.0-1.0);
     float turn=smoothstep(0.15,0.83,swell*0.65+fold*0.35);
     float streak=roll*0.82+crossWave*0.18;
     float current=mix(streak,roll*0.18+crossWave*0.31+ripples*0.51,turn*0.82);
     float wave=current*0.80+ripples*0.20;
     float depth=smoothstep(0.15,27.0,shore+0.65*wave);
     vec3 shallow=mix(vec3(0.45,0.84,0.64),vec3(0.075,0.61,0.59),smoothstep(0.25,8.0,shore+0.48*wave));
     vec3 water=mix(shallow,vec3(0.052,0.37,0.54),depth);
     water=mix(water,vec3(0.56,0.78,0.85),grazing*grazing*0.34);
     float nearDetail=1.0-smoothstep(30.0,106.0,d);
     float reflectedAir=grazing*grazing;
     vec3 skyReflection=mix(vec3(0.46,0.69,0.83),vec3(0.97,0.83,0.62),coastalLight);
     water=mix(water,skyReflection,reflectedAir*0.22);
     water+=wave*0.018*nearDetail;
     water=mix(water,water*mix(vec3(0.94,0.965,1.015),vec3(1.025,1.038,1.025),turn),nearDetail);
     float broken=smoothstep(-0.68,0.64,ripples+0.18*crossWave);
     float brush=smoothstep(0.04,0.77,streak)*(0.27+0.73*fold)*(0.70+0.30*broken);
     water+=mix(vec3(0.013,0.034,0.047),vec3(0.071,0.061,0.036),coastalLight)
         *brush*nearDetail*reflectedAir;
     float crest=smoothstep(0.60,0.95,streak)*nearDetail;
     float glint=crest*(0.52+0.48*broken);
     glint*=0.22+0.78*smoothstep(0.20,0.78,swell*0.55+fold*0.45);
     water+=glint*mix(vec3(0.031,0.059,0.079),vec3(0.154,0.143,0.111),glare);
     float shelf=(1.0-smoothstep(0.8,8.5,shore))*nearDetail;
     float lace=1.0-smoothstep(0.025,0.20,abs(0.58*roll+0.42*crossWave-0.36*ripples));
     water+=vec3(0.082,0.117,0.087)*lace*shelf*(1.0-0.72*grazing);
     float wash=(1.0-smoothstep(0.10,0.52,abs(shore-0.11-0.24*roll)))*(0.48+0.52*smoothstep(-0.62,0.28,crossWave*0.72+ripples*0.28));
     float breaker=1.0-smoothstep(0.08,0.38,abs(shore-1.10-0.58*roll));
     breaker*=smoothstep(-0.44,0.55,crossWave*0.65+ripples*0.35);
     float wetSand=1.0-smoothstep(0.08,1.42,shore+0.09*crossWave);
     water=mix(water,vec3(0.71,0.83,0.68),wetSand*0.44);
     water=mix(water,vec3(0.91,0.96,0.91),max(wash*0.73,breaker*0.58)*nearDetail);
     if(world.x>48.5&&world.x<52.6&&world.z>6.9&&world.z<10.7){
       vec2 q=world.xz-vec2(49.34,8.75);
       float dist=length(vec2(q.x*0.68,q.y*1.18));
       float plume=(1.0-smoothstep(0.18,1.98,dist))*smoothstep(-0.17,0.18,q.x);
       float breath=0.5+0.5*roll;
       float ripple=1.0-abs(fract(dist*0.92-time*0.46)*2.0-1.0);
       float rings=smoothstep(0.76,0.97,ripple)*(1.0-smoothstep(0.20,2.1,dist))*smoothstep(-0.1,0.20,q.x);
       float churn=plume*(0.35+0.40*breath+0.22*smoothstep(-0.28,0.72,crossWave));
       water=mix(water,vec3(0.92,0.97,0.93),clamp(max(churn*0.68,rings*0.57),0.0,1.0)*nearDetail);
     }
     vec3 seaHaze=mix(vec3(0.79,0.90,0.96),vec3(1.0,0.945,0.84),coastalLight);
     water=mix(water,seaHaze,smoothstep(58.0,208.0,d));
     col=mix(col,water,day);
   }
   }
 }else if(mode==2){
   float day=(1.0-smoothstep(0.0,0.10,mood.z))*(1.0-smoothstep(0.12,0.57,mood.x));
   float rock=day*clamp(fxMask,0.0,1.0);
   if(rock>0.001){
     float bend=1.0-abs(fract(world.x*0.046+world.z*0.035)*2.0-1.0);
     float fold=1.0-abs(fract(world.x*0.123-world.z*0.091+world.y*0.019)*2.0-1.0);
     float seam=fract(world.y*0.29+world.x*0.026-world.z*0.016+bend*bend*0.49+fold*0.11);
     float deposit=fract(world.y*0.137-world.x*0.013+world.z*0.009+bend*0.14);
     float erosion=smoothstep(0.53,0.96,fold)*(0.45+0.55*deposit);
     float cut=(1.0-smoothstep(0.02,0.24,seam))*smoothstep(0.16,0.63,deposit)*(0.37+0.63*erosion);
     float ledge=smoothstep(0.07,0.25,seam)*(1.0-smoothstep(0.25,0.52,seam));
     float strata=0.35+0.65*deposit;
     vec3 stone=col*vec3(0.99,0.97,0.94)+vec3(0.036,0.024,0.004);
     stone*=1.0+0.065*strata-0.19*cut-0.12*erosion;
     stone+=vec3(0.039,0.032,0.019)*ledge;
     col=mix(col,stone,rock);
   }else if(day>0.001&&fxMask<-0.001){
     float fold=1.0-abs(fract(dot(world,vec3(0.31,0.43,0.27)))*2.0-1.0);
     float a=1.0-abs(fract(dot(world,vec3(0.72,-0.38,0.49))+fold*fold*0.73)*2.0-1.0);
     float b=1.0-abs(fract(dot(world,vec3(-0.42,0.51,0.68))-fold*0.61+a*0.19)*2.0-1.0);
     float c=1.0-abs(fract(dot(world,vec3(0.58,0.75,-0.39))+b*0.57)*2.0-1.0);
     float mass=clamp(0.40*a+0.34*b+0.26*c,0.0,1.0);
     float shade=(1.0-mass)*(1.0-mass);
     float sun=mass*mass;
     float w=day*clamp(-fxMask,0.0,1.0);
     vec3 woods=col*(1.0-0.225*shade)+vec3(0.018,0.049,0.012)*sun;
     col=mix(col,woods,w);
   }
 }else if(mode==15){
   float day=(1.0-smoothstep(0.0,0.10,mood.z))*(1.0-smoothstep(0.12,0.57,mood.x));
   if(day>0.001){
     float d=distance(world,eye);
     float close=1.0-smoothstep(8.0,32.0,d);
     float curl=1.0-abs(fract(world.y*0.29+world.x*0.49-world.z*0.28)*2.0-1.0);
     float grain=fract(world.x*3.47+world.z*3.09+world.y*0.10+curl*0.20);
     float split=1.0-abs(fract(world.x*5.15-world.z*4.12-world.y*0.135)*2.0-1.0);
     float fissure=(1.0-smoothstep(0.045,0.23,grain))*(0.36+0.64*curl);
     float ridge=smoothstep(0.15,0.43,grain)*(1.0-smoothstep(0.43,0.64,grain));
     float luma=dot(col,vec3(0.2126,0.7152,0.0722));
     float sun=smoothstep(0.24,0.58,luma);
     vec3 bark=mix(col*vec3(0.90,0.90,0.96),col*vec3(1.075,1.025,0.965),sun);
     bark*=1.0-close*(0.21*fissure+0.075*split);
     bark+=vec3(0.063,0.042,0.024)*ridge*close*(0.35+0.65*sun);
     col=mix(col,bark,day);
   }
 }else if(mode==5){
   vec3 axis=hero+vec3(0.0,1.15,0.0)-eye;
   float t=dot(world-eye,axis)/dot(axis,axis);
   float clearRadius=mix(2.65,1.36,smoothstep(0.03,0.78,t));
   if(t<0.94 && (length(world-eye-t*axis)<clearRadius || distance(world,eye)<1.75)) discard;
   float day=(1.0-smoothstep(0.0,0.10,mood.z))*(1.0-smoothstep(0.12,0.57,mood.x));
   float plaster=day*clamp(fxMask,0.0,1.0)*(1.0-step(1.05,fxMask));
   if(plaster>0.001){
     float mottleA=1.0-abs(fract(dot(world,vec3(0.39,0.27,-0.32)))*2.0-1.0);
     float mottleB=1.0-abs(fract(dot(world,vec3(-0.57,0.14,0.42)))*2.0-1.0);
     float wash=smoothstep(0.19,0.75,mottleA*0.62+mottleB*0.38);
     float streak=1.0-abs(fract(world.x*3.13-world.z*2.83+world.y*0.08)*2.0-1.0);
     float age=smoothstep(0.55,0.96,streak)*(0.2+0.8*mottleB);
     vec3 cool=col*vec3(0.89,0.88,0.86);
     vec3 warm=col*vec3(0.994,0.978,0.934)+vec3(0.02,0.012,0.002);
     vec3 mural=mix(cool,warm,wash);
     mural-=vec3(0.032,0.030,0.025)*age;
     col=mix(col,mural,plaster);
   }
   if(day>0.001&&fxMask>1.5){
     float kind=floor(fxMask);
     float close=day*clamp(fract(fxMask)/0.76,0.0,1.0);
     if(close>0.001){
       float dash=1.0-abs(fract(dot(world,vec3(0.56,0.23,-0.41)))*2.0-1.0);
       float cloud=1.0-abs(fract(dot(world,vec3(-0.34,0.53,0.27)))*2.0-1.0);
       float patina=smoothstep(0.18,0.84,dash*0.64+cloud*0.36);
       vec3 surface=col;
       if(kind<2.5){
         float streak=1.0-abs(fract(world.x*3.13-world.z*2.83+world.y*0.08)*2.0-1.0);
         float age=smoothstep(0.58,0.98,streak)*(0.24+0.76*cloud);
         surface=mix(col*vec3(0.85,0.89,0.92),col*vec3(1.015,0.989,0.943)+vec3(0.019,0.011,0.002),patina);
         surface-=vec3(0.036,0.030,0.023)*age;
       }else if(kind<4.5){
         float courses=world.y*1.72;
         float row=fract(courses);
         float groove=1.0-smoothstep(0.055,0.185,row);
         float lip=smoothstep(0.11,0.23,row)*(1.0-smoothstep(0.26,0.46,row));
         float tile=fract(world.x*1.08+world.z*0.86+mod(floor(courses),2.0)*0.5);
         float joint=(1.0-smoothstep(0.035,0.13,min(tile,1.0-tile)))*(0.6+0.4*patina);
         surface=col*mix(vec3(0.89,0.92,0.95),vec3(1.065,1.034,0.982),patina);
         surface*=1.0-0.24*groove-0.105*joint;
         surface+=mix(vec3(0.077,0.044,0.022),vec3(0.031,0.052,0.059),step(3.5,kind))*lip;
       }else{
         float grain=fract(world.y*3.18+world.x*0.31+world.z*0.37+dash*0.11);
         float split=(1.0-smoothstep(0.04,0.18,grain))*(0.36+0.64*cloud);
         surface=col*mix(vec3(0.84,0.88,0.90),vec3(1.10,1.04,0.91),patina);
         surface*=1.0-0.20*split;
         surface+=vec3(0.040,0.024,0.011)*cloud;
       }
       col=mix(col,surface,close);
     }
   }
   float boulder=day*clamp(-fxMask,0.0,1.0);
   if(boulder>0.001){
     float fine=1.0-smoothstep(13.0,42.0,distance(eye,world));
     float skew=1.0-abs(fract(dot(world,vec3(0.83,0.57,-0.72)))*2.0-1.0);
     float seam=1.0-abs(fract(world.y*2.15+world.x*0.63+world.z*0.41+skew*0.19)*2.0-1.0);
     float chips=smoothstep(0.57,0.98,seam)*smoothstep(0.15,0.80,skew);
     float pigment=1.0-abs(fract(dot(world,vec3(1.37,0.89,-0.42)))*2.0-1.0);
     float weather=smoothstep(0.20,0.74,skew*pigment);
     vec3 stone=col*mix(vec3(0.87,0.92,0.99),vec3(1.045,1.008,0.948),weather)+vec3(0.019,0.011,0.004);
     stone*=1.0-0.19*chips*fine;
     float rim=smoothstep(0.26,0.46,seam)*(1.0-smoothstep(0.46,0.67,seam));
     stone+=vec3(0.055,0.032,0.012)*rim*fine*smoothstep(0.61,0.98,-fxMask);
     float moss=smoothstep(0.68,0.98,-fxMask)*smoothstep(0.10,0.62,skew*pigment);
     vec3 green=mix(vec3(0.31,0.47,0.29),vec3(0.59,0.68,0.39),pigment);
     stone=mix(stone,green,moss*0.62*fine);
     col=mix(col,stone,boulder);
   }
 }else if(mode==4){
   float day=(1.0-smoothstep(0.0,0.10,mood.z))*(1.0-smoothstep(0.12,0.57,mood.x));
   float sand=day*clamp(fxMask,0.0,1.0);
   if(sand>0.001){
     vec2 q=world.xz*4.6;
     vec2 cell=floor(q);
     vec3 h=fract(vec3(cell.xyx)*vec3(0.1031,0.1030,0.0973));
     h+=dot(h,h.yzx+33.33);
     vec2 offset=0.24+0.52*fract((h.xx+h.yz)*h.zy);
     float variation=fract((h.x+h.y)*h.z);
     vec2 delta=(fract(q)-offset)*vec2(0.91,1.16);
     float dist2=dot(delta,delta);
     float scattered=smoothstep(0.30,0.75,variation);
     float pebble=(1.0-smoothstep(0.011,0.030+0.037*variation,dist2))*scattered;
     vec2 shine=delta+vec2(0.05,-0.045);
     float grit=(1.0-smoothstep(0.006,0.026,dot(shine,shine)))*scattered;
     vec3 dust=col*vec3(1.0,0.992,0.974);
     dust*=1.0-0.17*pebble;
     dust+=vec3(0.072,0.060,0.038)*grit;
     col=mix(col,dust,sand);
   }
   float turf=day*clamp(fxLocal.y,0.0,1.0);
   if(turf>0.001){
     float lightPool=clamp(fxLocal.z,0.0,1.0);
     vec3 coolGrass=col*vec3(0.60,0.78,0.78)+vec3(0.004,0.020,0.013);
     vec3 warmGrass=col*vec3(1.21,1.13,0.80)+vec3(0.052,0.038,0.002);
     vec3 painted=mix(coolGrass,warmGrass,lightPool);
     float detail=1.0-smoothstep(8.0,25.0,distance(world,eye));
     if(detail>0.001){
       vec2 q=world.xz*3.85;
       vec2 cell=floor(q);
       vec3 h=fract(vec3(cell.xyx)*vec3(0.1031,0.1030,0.0973));
       h+=dot(h,h.yzx+33.33);
       vec2 offset=0.19+0.62*fract((h.xx+h.yz)*h.zy);
       float seed=fract((h.x+h.y)*h.z);
       vec2 delta=fract(q)-offset;
       float lean=(seed-0.5)*1.24;
       float along=delta.y+0.12*delta.x;
       float width=mix(0.14,0.035,smoothstep(-0.19,0.24,along));
       float brush=(1.0-smoothstep(width*0.42,width,abs(delta.x+lean*along)))*
         smoothstep(-0.30,-0.13,along)*(1.0-smoothstep(0.13,0.31,along));
       vec2 side=delta+vec2(0.145,-0.075);
       float fine=(1.0-smoothstep(0.025,0.092,abs(side.x+lean*0.52*side.y)))*
         smoothstep(-0.21,-0.055,side.y)*(1.0-smoothstep(0.07,0.20,side.y));
       float heel=1.0-smoothstep(0.022,0.115,dot(delta*vec2(0.94,1.34),delta*vec2(0.94,1.34)));
       float gather=smoothstep(0.13,0.73,seed);
       float tuft=max(brush,fine*0.73)*(0.47+0.53*gather);
       painted*=1.0-detail*(0.085*heel*smoothstep(0.55,0.88,seed)+0.18*tuft*(1.0-lightPool));
       painted+=detail*tuft*mix(vec3(0.024,0.055,0.022),vec3(0.151,0.140,0.028),lightPool);
     }
     col=mix(col,painted,turf*0.96);
   }
   float beach=day*clamp(fxLocal.x,0.0,1.0);
   if(beach>0.001){
     float tide=1.0-abs(fract(dot(world.xz,vec2(0.71,0.49)))*2.0-1.0);
     float damp=(1.0-smoothstep(0.055,0.68,world.y+0.07*tide))*beach;
     vec3 wet=col*vec3(0.70,0.77,0.78)+vec3(0.016,0.033,0.036);
     float gleam=1.0-smoothstep(0.015,0.23,abs(world.y-0.075-0.04*tide));
     wet+=vec3(0.062,0.092,0.084)*gleam;
     col=mix(col,wet,damp);
   }
   vec2 v=(world.xz-hero.xz-vec2(0.13,-0.09))*vec2(1.0,1.43);
   col=mix(col,col*vec3(0.39,0.54,0.76),1.0-smoothstep(0.24,0.62,length(v)));
 }
 if(mode==0){
   float day=(1.0-smoothstep(0.0,0.10,mood.z))*(1.0-smoothstep(0.12,0.57,mood.x));
   float slab=day*clamp(fxLocal.z,0.0,1.0);
   if(slab>0.001){
     float exposure=clamp(fxLocal.x,0.0,1.0);
     float seam=1.0-abs(fract(dot(world,vec3(0.72,1.24,-0.58)))*2.0-1.0);
     float broad=1.0-abs(fract(dot(world,vec3(0.35,0.29,0.43)))*2.0-1.0);
     float weather=smoothstep(0.35,0.88,seam)*(0.38+0.62*broad);
     vec3 cool=col*vec3(0.80,0.89,1.025)+vec3(0.018,0.031,0.048);
     vec3 warm=col*vec3(1.11,1.045,0.93)+vec3(0.045,0.030,0.010);
     vec3 stone=mix(cool,warm,smoothstep(0.12,0.93,exposure));
     stone*=1.0-0.085*weather;
     stone+=vec3(0.047,0.036,0.023)*broad*exposure;
     col=mix(col,stone,slab);
   }
 }
 if(mode==5||mode==11){
   float day=(1.0-smoothstep(0.0,0.10,mood.z))*(1.0-smoothstep(0.12,0.57,mood.x));
   float leaf=day*clamp(fxLocal.z,0.0,1.0);
   if(leaf>0.001){
     float bend=1.0-abs(fract(dot(world,vec3(0.42,0.52,-0.39)))*2.0-1.0);
     float a=1.0-abs(fract(dot(world,vec3(1.47,0.86,-1.23))+bend*0.22)*2.0-1.0);
     float b=1.0-abs(fract(dot(world,vec3(-0.91,1.63,0.67))-bend*0.19)*2.0-1.0);
     float bunch=smoothstep(0.15,0.64,a*b);
     float sun=clamp(fxLocal.y,0.0,1.0);
     float pink=clamp(fxLocal.x,0.0,1.0);
     vec3 shadow=col*mix(vec3(0.84,0.89,0.93),vec3(0.88,0.87,0.94),pink);
     vec3 bright=col+mix(vec3(0.037,0.045,0.009),vec3(0.048,0.031,0.023),pink)*(0.32+0.68*sun);
     col=mix(col,mix(shadow,bright,bunch),leaf*0.68);
   }
 }
 if(mood.x>0.001 && (mode<6||mode==11||mode==14||mode==15||mode==16)){
   float luminance=dot(col,vec3(0.2126,0.7152,0.0722));
   vec3 night=vec3(0.011,0.022,0.087)+pow(max(luminance,0.0),1.8)*vec3(0.19,0.31,0.52);
   night+=col*vec3(0.06,0.13,0.21);
   col=mix(col,night,mood.x);
   if(riftPhase.z>0.001 && mode!=1 && mode!=2){
     vec2 local=world.xz-riftAxis.xy;
     float along=dot(local,riftAxis.zw);
     float across=abs(dot(local,vec2(riftAxis.w,-riftAxis.z)));
     float range=smoothstep(0.0,1.35,along)*(1.0-smoothstep(riftPhase.y-1.6,riftPhase.y,along));
     float level=1.0-smoothstep(3.0,6.0,abs(world.y-riftPhase.w));
     float glow=range*level*riftPhase.z;
     float rim=across-1.13-0.27*sin(along*3.1);
     float halo=1.0/(1.0+0.62*across*across);
     col+=glow*(halo*vec3(0.02,0.16,0.51)+exp(-rim*rim*5.0)*vec3(0.02,0.36,0.51));
     if(mode==0||mode==4||mode==5||mode==15){
       float age=max(0.0,mood.z-4.25);
       float spread=1.8+5.4*smoothstep(0.03,0.46,age);
       float breadth=across/spread;
       float reflected=exp(-breadth*breadth*1.35);
       float arrival=smoothstep(0.0,2.4,riftPhase.y-along);
       float heightFade=1.0-smoothstep(3.2,8.5,abs(world.y-riftPhase.w));
       float sweep=range*arrival*heightFade*riftPhase.z*reflected;
       float material=0.42+0.58*sqrt(clamp(luminance,0.0,1.0));
       vec3 reflectedLight=vec3(0.075,0.35,0.82)*sweep*material;
       col=1.0-(1.0-col)*(1.0-reflectedLight);
     }
     if(mode==4||mode==0){
       float edge=across-(0.67+0.12*sin(along*6.2)) * riftPhase.x;
       col=mix(col,vec3(0.008,0.015,0.11),glow*(1.0-smoothstep(-0.23,0.04,edge)));
       col+=vec3(0.01,0.65,0.95)*glow*exp(-edge*edge*160.0);
     }
   }
 }
 if(mode==13){
   if(mood.y>0.5){
     float light=smoothstep(0.42,0.68,mood.z)*(1.0-smoothstep(0.77,1.21,mood.z));
     vec3 cool=col*vec3(0.81,0.80,0.98)+vec3(0.018,0.035,0.086);
     float top=smoothstep(1.13,2.48,world.y-hero.y);
     float edge=pow(1.0-clamp(abs(dot(normalize(world-hero-vec3(0.0,1.77,0.0)),normalize(eye-world))),0.0,1.0),2.0);
     col=cool+vec3(0.29,0.64,0.98)*(0.25+0.75*light)*top*edge;
     if(mood.z>=2.53&&postMask>0.5)col=vec3(0.99);
   }
   col=mix(col,col*vec3(0.76,0.71,0.9)+vec3(0.015,0.028,0.08),mood.x);
   if(mood.x>0.01){
     float side=dot(world.xz-hero.xz,riftAxis.zw);
     float bright=smoothstep(-0.18,0.34,side);
     col+=bright*mood.x*vec3(0.11,0.29,0.45);
   }
 }
 if(mode!=1 && mode!=2 && mode!=3 && (mode<6 || mode==11 || mode==13 || mode==15)){
   vec3 delta=world-magicLight.xyz;
   float light=magicLight.w/(1.0+dot(delta,delta)*0.13);
   col=1.0-(1.0-col)*(1.0-vec3(0.15,0.43,0.85)*clamp(light,0.0,1.0));
 }
 float alpha=1.0;
 if(mode==14||mode==16){
   col=mix(col,vec3(0.69,0.94,1.0),fxOpacity);
   if(mode==16)alpha=spiritOpacity;
   else if(postMask>0.5)alpha=fxOpacity*0.57;
 }
 if(mode==6 || mode==7){
   float mask=clamp(fxMask,0.0,1.0);
   float flow=sin(dot(fxLocal,vec3(19.0,8.0,27.0))-time*16.0);
   float fine=sin(dot(fxLocal,vec3(-48.0,13.0,38.0))+time*25.0);
   float sheen=smoothstep(0.15,0.95,flow*0.65+fine*0.35);
   float core=pow(mask,2.1);
   col=mix(tint,vec3(0.90,0.96,1.0),core*0.065+sheen*0.032);
   col+=vec3(0.02,0.07,0.065)*core;
   if(mode==7){col=mix(vec3(0.05,0.46,0.60),vec3(0.65,1.0,0.89),core);alpha=pow(mask,0.75)*fxOpacity*0.48;}
   else alpha=pow(mask,0.80)*fxOpacity;
 }else if(mode==11||mode==15){
   alpha=fxOpacity;
 }else if(mode==8){
   col=mix(tint,vec3(0.075,0.43,1.0),0.89);
   alpha=fxOpacity;
 }else if(mode==9){
   col=mix(tint,vec3(0.92,1.0,0.84),0.55);alpha=fxOpacity;
 }
 
 if((mode==0||mode==3||mode==4||mode==5||mode==11||mode==13||mode==15)&&mood.y<0.5&&mood.z<0.0){
 vec2 st=(world.xz+world.y*vec2(0.7185,-0.3592))/192.0+vec2(0.5);
 float bias=world.y+3.0;float softShadow=smoothstep(0.29,0.95,texture(sun_depth,st).r*42.5-bias);
 if(!balanced){vec2 du=vec2(0.00061,0.00029);vec2 dv=vec2(-du.y,du.x);
 softShadow=(softShadow*2.0+smoothstep(0.29,0.95,texture(sun_depth,st+du).r*42.5-bias)+smoothstep(0.29,0.95,texture(sun_depth,st-du).r*42.5-bias)+smoothstep(0.29,0.95,texture(sun_depth,st+dv).r*42.5-bias)+smoothstep(0.29,0.95,texture(sun_depth,st-dv).r*42.5-bias))/6.0;}
 float distFade=(1.0-smoothstep(33.0,72.0,distance(world,eye)))*(1.0-smoothstep(0.0,0.4,mood.x));
 float flicker=sin(world.x*4.7-world.z*2.8+time*1.8)*sin(world.z*6.2+world.x*2.5+sin(time));
 float shade=softShadow*(mode==13?0.38:1.0);col*=mix(vec3(1.0),mix(vec3(1.045,1.023,0.994),vec3(0.68,0.786,0.945)+0.048*flicker,shade),distFade);
 col+=vec3(0.005,0.012,0.039)*distFade*shade;
 }
 if(mode==10 && mood.z>=2.53)col=vec3(0.0);
 if(mode==11||mode==5){vec3 ray=hero+vec3(0.0,1.0,0.0)-eye;float tt=dot(world-eye,ray)/max(dot(ray,ray),0.01);
 if(tt>0.0&&tt<0.93&&length(world-eye-ray*tt)<mix(0.56,1.1,tt)){if(fract(52.982*fract(dot(FRAGCOORD.xy,vec2(0.0671,0.00584))))<0.84)discard;}}
 if((mode==4||mode==0)&&mood.y<0.5){vec3 q=world-hero;col*=1.0-0.34*exp(-dot(q.xz,q.xz)*3.8)*exp(-abs(q.y)*1.6);}
 if(mode==13&&mood.y<0.5){vec3 norm=normalize(cross(dFdx(world),dFdy(world)));float key=dot(norm,normalize(vec3(-0.564,0.785,0.282)));
 col*=vec3(0.945,0.954,0.971)+vec3(0.14,0.125,0.09)*smoothstep(-0.2,0.7,key);col+=pow(1.0-abs(dot(norm,normalize(eye-world))),3.0)*vec3(0.11,0.085,0.048);}
 ALBEDO=col;
}