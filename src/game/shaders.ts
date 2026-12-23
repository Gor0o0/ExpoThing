export const vertex = `
attribute vec3 position;
attribute vec3 color;
attribute float wind;
uniform mat4 viewProjection;
uniform mat4 model;
uniform vec4 riftAxis;
uniform vec4 riftPhase;
uniform vec3 eye;
uniform float time;
uniform mediump int mode;
varying vec3 tint;
varying vec3 world;
varying vec3 fxLocal;
varying float fxMask;

void main(){
 vec3 p=(model*vec4(position,1.)).xyz;
 if((mode<6 || mode==11) && wind>0.0) p.x+=wind*sin(time*2.7+p.x*.72+p.z*1.2);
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
 gl_Position=viewProjection*vec4(p,1.);
}`;

export const fragment = `
precision highp float;
uniform vec3 eye;
uniform vec3 hero;
uniform float fxOpacity;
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
 }else if(mode==3){
   float d=distance(world,eye);
   float w=sin(world.z*4.3+time*1.3+sin(world.x*.95+time))*.52+
    sin(world.z*7.7+world.x*1.3+time)*.33+sin(world.x*3.-world.z*1.7)*.15;
   float r=length(world.xz)+2.*sin(world.x*.31)*sin(world.z*.27);
   col=mix(vec3(.19,.91,.85),vec3(.045,.546,.863),smoothstep(51.,80.,r+w*2.));
   col+=.055*w+smoothstep(.8,.98,w)*.56;
   col=mix(col,vec3(.91,1.,1.),1.-smoothstep(50.7,51.25,r+.34*w));
   col=mix(col,vec3(.78,.93,1.),smoothstep(32.,169.,d));
 }else if(mode==5){
   // Cut away walls and foliage that would block the follow camera.
   vec3 axis=hero+vec3(0.,1.15,0.)-eye;
   float t=dot(world-eye,axis)/dot(axis,axis);
   // Widen the cutaway near the lens so large nearby leaves cannot
   // fill half of the frame during a vertical camera movement.
   float clearRadius=mix(2.65,1.36,smoothstep(.03,.78,t));
   if(t<.94 && (length(world-eye-t*axis)<clearRadius || distance(world,eye)<1.75)) discard;
 }else if(mode==4){
   vec2 v=(world.xz-hero.xz-vec2(.13,-.09))*vec2(1.,1.43);
   col=mix(col,col*vec3(.39,.54,.76),1.-smoothstep(.24,.62,length(v)));
 }
 // Cool the scenery independently of the hero, emissive lines, and the
 // dark depth-writing rock faces. Keep the warm silhouette as a landmark.
 if(mood.x>.001 && (mode<6||mode==11||mode==14)){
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
 if(mode!=1 && mode!=2 && mode!=3 && (mode<6 || mode==11 || mode==13)){
   vec3 delta=world-magicLight.xyz;
   float light=magicLight.w/(1.+dot(delta,delta)*.13);
   col=1.-(1.-col)*(1.-vec3(.15,.43,.85)*clamp(light,0.,1.));
 }
 float alpha=1.;
 if(mode==14){
   col=mix(col,vec3(.69,.94,1.),fxOpacity);
   if(postMask>.5)alpha=fxOpacity*.57;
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
 }else if(mode==11){
   alpha=fxOpacity;
 }else if(mode==8){
   col=mix(tint,vec3(.075,.43,1.),.89);
   alpha=fxOpacity;
 }else if(mode==9){
   col=mix(tint,vec3(.92,1.,.84),.55);alpha=fxOpacity;
 }
 gl_FragColor=vec4(col,postMask>.5 && (mode<6 || mode==10 || mode==12 || mode==13)?0.:alpha);
}`;
