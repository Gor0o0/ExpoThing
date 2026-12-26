import type { ExpoWebGLRenderingContext } from 'expo-gl';
import { renderTargetSizes } from './render-quality';

type GL = ExpoWebGLRenderingContext;
type Target={texture:WebGLTexture;fbo:WebGLFramebuffer;depth:WebGLRenderbuffer|null;width:number;height:number};
type Pass={program:WebGLProgram;position:number;uniforms:Record<string,WebGLUniformLocation|null>};
export type ScreenFx={
  focus:[number,number];
  actor:[number,number,number,number];
  wave:[number,number]; // radius in screen-height units; strength in UV units
  waveCenter:[number,number];
  bloom:number;
  radialBlur:number;
  flash:number;
  chroma:number;
  vignette:number;
  cinema:number;
  sequence:number;
  riteTint?:number;
  // Opt in only for the ordinary Seal/charged impact. All normal,
  // dodge and cinematic callers retain the original twelve-tap path.
  lowMotion?:boolean;
  cutA:[number,number];cutB:[number,number];cutPower:number;
  boxA:[number,number,number,number];boxB:[number,number,number,number];boxCenter:[number,number];boxPower:number;
};
const screenVertex=`
attribute vec2 aPosition;
varying vec2 uv;
void main(){uv=aPosition*.5+.5;gl_Position=vec4(aPosition,0.,1.);}
`;
// The color buffer alpha is an emissive mask, not the scene transparency.
// Only magic contributes to the bloom target; the white clouds do not.
const extractFragment=`
precision mediump float;
varying vec2 uv;
uniform sampler2D scene;
uniform vec2 stepUV;
vec3 glow(vec2 p){
 vec4 c=texture2D(scene,p);
 float value=max(c.r,max(c.g,c.b));
 return c.rgb*pow(clamp(c.a,0.,1.),.78)*smoothstep(.24,.80,value);
}
void main(){
 vec3 g=glow(uv)*.227027;
 g+=(glow(uv+stepUV*1.384615)+glow(uv-stepUV*1.384615))*.316216;
 g+=(glow(uv+stepUV*3.230769)+glow(uv-stepUV*3.230769))*.070270;
 gl_FragColor=vec4(g,1.);
}
`;
const blurFragment=`
precision mediump float;
varying vec2 uv;
uniform sampler2D scene;
uniform vec2 stepUV;
void main(){
 vec3 c=texture2D(scene,uv).rgb*.227027;
 c+=(texture2D(scene,uv+stepUV*1.384615).rgb+texture2D(scene,uv-stepUV*1.384615).rgb)*.316216;
 c+=(texture2D(scene,uv+stepUV*3.230769).rgb+texture2D(scene,uv-stepUV*3.230769).rgb)*.070270;
 gl_FragColor=vec4(c,1.);
}
`;
const compositeFragment=`
precision highp float;
varying vec2 uv;
uniform sampler2D scene;
uniform sampler2D bloomTex;
uniform vec2 texel;
uniform vec2 focus;
uniform vec4 actor;
uniform vec2 waveCenter;
uniform vec2 wave;
uniform float aspect;
uniform float bloom;
uniform float radialBlur;
uniform float flash;
uniform float chroma;
uniform float vignette;
uniform float cinema;
uniform float sequence;
uniform float riteTint;
uniform float lowMotion;
uniform vec2 cutA;
uniform vec2 cutB;
uniform float cutPower;
uniform vec4 boxA;
uniform vec4 boxB;
uniform vec2 boxCenter;
uniform float boxPower;
float cross2(vec2 a,vec2 b){return a.x*b.y-a.y*b.x;}
float segmentDistance(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/max(dot(d,d),.000001),0.,1.));}
vec2 safeUV(vec2 p){return clamp(p,texel*.5,vec2(1.)-texel*.5);}
vec3 sampleScene(vec2 p){return texture2D(scene,safeUV(p)).rgb;}
// The white shape begins at the projected tip of the animated blade. The
// monochrome scene includes the silhouette of the live model from the same
// projection. A curved gouge crosses it, leaving a narrowing vertical slit.
float inkStroke(vec2 p,float duration,float handedness){
 // Canonical drawing coordinates, oriented by the next real projection.
 // Do not mirror the actor or the camera; only the graphic marks follow
 // the selected direction. Positive-handed shots are unchanged.
 p.x*=handedness;
 float entry=smoothstep(.0,.28,duration);
 float sweep=smoothstep(.055,.74,duration);
 float collapse=smoothstep(.49,.81,duration);
 float epsilon=max(.0006,texel.y*.87);
 float entrySoft=epsilon*(1.+1.8*(1.-entry));
 float axis=-.82+.06*entry+.18*sweep;
 vec2 dir=vec2(sin(axis),cos(axis));
 float reach=dot(p,dir),side=dot(p,vec2(dir.y,-dir.x));
 float width=max(.0,reach)*(.22+.31*(1.-smoothstep(.0,.30,duration)));
 float outer=width*(1.+.082*sin(reach*27.+duration*17.)+.018*sin(reach*117.));
 float wedge=(1.-smoothstep(outer,outer+epsilon,abs(side)))*step(.0,reach);
 // White bevels separated by an ink channel and a longer isolated edge.
 float notch=abs(side+.58*width)-.052*width;
 wedge*=smoothstep(-epsilon,epsilon,notch);
 float bladeLine=abs(side-width*1.41)-.022*width;
 wedge=max(wedge,(1.-smoothstep(-epsilon,epsilon,bladeLine))*step(.0,reach));
 float crescent=0.;
 for(int i=0;i<3;i++){
   float fi=float(i);
   float sx=p.x+.27-.08*fi;
   float sy=p.y+.08-.69*sweep;
   vec2 arc=vec2(sx*.79-sy*.36,sx*.46+sy*1.33);
   float rad=length(arc);
   float dist=abs(rad-(.63+.055*fi+.16*sweep));
   float widthArc=(i==0?.104:.009)*(.15+.85*smoothstep(-.52,.40,-arc.x));
   float mark=1.-smoothstep(widthArc,widthArc+epsilon,dist);
   crescent=max(crescent,mark*smoothstep(-.43,.30,arc.y+.4*arc.x));
 }
 float wash=1.-smoothstep(.015,.29,duration);
 float gap=abs(side+reach*.57-.42*wash);
 float opposite=(1.-smoothstep(.00,.09,gap))*wash;
 float black=1.-smoothstep(-.013-entrySoft,.018+entrySoft,side-reach*(.26+.12*entry)-.04*wash+.012*sin(47.*reach));
 black*=smoothstep(-epsilon,epsilon,abs(side+reach*.49)-.04*abs(reach));
 wedge=max(wedge,max(crescent,opposite));
 wedge=mix(wedge,black,wash);
 // The sweep cuts down in a single motion, then resolves into a single
 // perfectly straight needle. Secondary lines are intentionally sparse.
 float curve=p.y-.28+.98*(sweep-.43)+.69*p.x+.62*p.x*p.x;
 float spread=smoothstep(.30,.72,duration)*.33;
 float edge=abs(curve)-spread*(1.-smoothstep(-.74,.33,p.x));
 float slash=1.-smoothstep(-epsilon,epsilon,edge);
 float ink=max(wedge,slash*smoothstep(.27,.38,duration));
 float accent=abs(curve+.098+.14*p.x);
 ink=max(ink,(1.-smoothstep(.001,.0035,accent))*smoothstep(.23,.48,duration));
 // The leading impact drawings share a single hinge and travel towards the
 // incision. The broad blade, its bevel and the returning brush arc use the
 // same basis instead of independently crossing the screen. The final needle
 // and subsequent reveal retain their approved timing and exact pixels.
 // The final incision frame is resolved once, before the wide drawing.
 // As the avatar exits behind the sweeping brush, the broad cut narrows
 // along that very line rather than fading and revealing a second axis.
 vec2 needleOrigin=mix(focus,vec2(.5+.02*handedness,.52),smoothstep(.36,.78,duration));
 float tilt=.24-.39*collapse;
 vec2 seam=(cutB-cutA)*vec2(aspect,1.);
 seam.x*=handedness;
 float seamLength=length(seam);
 float alignment=smoothstep(.57,.84,duration)*smoothstep(.012,.036,seamLength);
 vec2 vertical=normalize(vec2(-tilt,1.));
 vec2 target=seam/max(.001,seamLength);
 if(dot(vertical,target)<0.)target=-target;
 vec2 tangent=normalize(mix(vertical,target,alignment));
 vec2 alignedPivot=mix(needleOrigin,cutA,alignment);
 if(duration<.82){
   float travel=smoothstep(.04,.64,duration);
   float turn=smoothstep(.15,.68,duration);
   vec2 initial=normalize(vec2(-.76,.65));
   vec2 lead=normalize(mix(initial,tangent,turn));
   vec2 pivot=mix(focus,alignedPivot,smoothstep(.34,.70,duration));
   vec2 q=(uv-pivot)*vec2(aspect,1.);
   q.x*=handedness;
   float along=dot(q,lead),across=dot(q,vec2(lead.y,-lead.x));
   float taper=max(0.,along)*mix(.53,.018,smoothstep(.10,.71,duration));
   float textureEdge=.004*sin(along*35.)+.002*sin(along*107.);
   float blade=(1.-smoothstep(taper+textureEdge,taper+textureEdge+epsilon,abs(across)))*step(0.,along);
   blade*=smoothstep(.008,.028,abs(across+.48*taper));
   float bevel=(1.-smoothstep(.0015,.0035,abs(across-taper*1.22)))*step(.035,along);
   // One curved wake starts at the same hinge, then wraps under it. A slim
   // companion follows the curved edge rather than drawing a detached ring.
   float x=q.x,y=q.y;
   float arcBeat=smoothstep(.10,.30,duration);
   float arcFade=1.-smoothstep(.45,.64,duration);
   float bow=y-(-.28-.67*travel)*x-.19*x*x;
   float tail=smoothstep(-.02,.16,-x)*(1.-smoothstep(1.05,1.4,-x));
   float width=.23*sin(3.14159*clamp((-x+.035)/1.42,0.,1.))*(.15+.85*arcBeat)*arcFade;
   float wake=(1.-smoothstep(width,width+epsilon,abs(bow)))*tail;
   float wakeEdge=(1.-smoothstep(.001,.0035,abs(bow-width-.028)))*tail;
   // The second, broad cut is a curved extension of the *same* rotating
   // leading blade. It straightens instead of introducing a disconnected arc.
   float gust=across+.48*along*along*arcFade;
   float ribbonWidth=max(0.,along)*(.035+.26*arcBeat*arcFade);
   float ribbon=(1.-smoothstep(ribbonWidth,ribbonWidth+epsilon,abs(gust)))*step(.0,along);
   float rootFlash=(1.-smoothstep(.007,.032,length(q)))*(1.-turn);
   // An authored sweeping band travels down across the narrowing blade.
   // Its trailing edge carries the hinge movement while the silhouette
   // exits below the frame, leaving the same bright axis in its wake.
   float brushTravel=smoothstep(.26,.73,duration);
   float brushY=.46-1.42*brushTravel;
   float brushCurve=y-brushY+.43*x+.44*x*x;
   float brushPower=smoothstep(.26,.40,duration)*(1.-smoothstep(.65,.78,duration));
   float brushSpan=smoothstep(-1.35,-.65,x)*(1.-smoothstep(.76,1.22,x));
   float brushWidth=(.09+.18*sin(3.14159*brushTravel))*brushSpan;
   float brush=(1.-smoothstep(brushWidth,brushWidth+epsilon,abs(brushCurve)))*brushSpan;
   float brushCrease=abs(brushCurve+.31*brushWidth+.017*sin(11.*x)+.010*sin(33.*x));
   brush*=mix(1.,smoothstep(.003,.010,brushCrease),.67*brushSpan);
   float bladeFade=1.-smoothstep(.57,.76,duration);
   float connected=max(max(blade,bevel)*bladeFade,max(rootFlash,max(max(wake,wakeEdge*.72)*arcFade,ribbon)*smoothstep(.055,.24,duration)));
   connected=max(connected,brush*brushPower);
   // The hard black/white entry remains a short impact flash; both directions
   // meet at the live blade hinge. No actor pose interpolation is introduced.
   float reverse=1.-smoothstep(.012,.19,duration);
   float entryMask=1.-smoothstep(-epsilon,epsilon,across-along*.18);
   connected=mix(connected,entryMask,reverse);
   ink=mix(connected,ink,smoothstep(.75,.82,duration));
 }
 // The narrow final line peels away from the actual blade origin before
 // settling into its central composition. Actor silhouette stays untouched.
 vec2 line=(uv-needleOrigin)*vec2(aspect,1.);
 line.x*=handedness;
 float distanceToLine=abs(line.x+line.y*tilt)-.015*clamp(.65-line.y,0.,1.3);
 // Rotate the narrow final incision into the next camera's actual
 // projected ground seam. Keep every earlier silhouette and hard cut.
 if(alignment>.0){
   vec2 needlePos=(uv-alignedPivot)*vec2(aspect,1.);
   needlePos.x*=handedness;
   float aligned=abs(dot(needlePos,vec2(tangent.y,-tangent.x)))-.015*clamp(.65-dot(needlePos,tangent),0.,1.3);
   // Rotate the same line rather than intersecting two separate distance
   // fields; otherwise intermediate frames collapse into a short lozenge.
   // At the approved final needle alignment already exceeds .30, so its
   // shape, direction and timing are exactly unchanged.
   float originalDistance=mix(distanceToLine,aligned,smoothstep(.0,.30,alignment));
   distanceToLine=mix(aligned,originalDistance,smoothstep(.66,.70,duration));
 }
 float needleWidth=mix(.007,.003,collapse);
 float needle=1.-smoothstep(needleWidth,needleWidth+epsilon,distanceToLine);
 float sliver=1.-smoothstep(.0007,.0025,abs(line.y+.71*line.x-.49));
 ink=max(ink,sliver*.52*smoothstep(.31,.44,duration)*mix(.20*(1.-smoothstep(.30,.48,duration)),1.,smoothstep(.75,.82,duration)));
 ink=max(ink,needle*smoothstep(.52,.72,duration));
 float wipe=smoothstep(.51,.86,duration);
 ink=mix(ink,needle,smoothstep(.77,.90,line.y+.51*line.x-.52*line.x*line.x+2.42*wipe));
 return clamp(ink,0.,1.);
}

float inkFrame(){
 float t=(sequence-2.53)/.89;
 vec2 p=(uv-focus)*vec2(aspect,1.);
 float handedness=cutB.x>cutA.x?-1.:1.;
 float graphic=inkStroke(p,t,handedness);
 float actor=smoothstep(.57,.84,sampleScene(uv).r);
 graphic=max(graphic,actor*(1.-smoothstep(.43,.58,t)));
 // Overlap both graphic strokes: the white reveal begins before the
 // needle disappears. This removes the empty almost-black frame.
 float zoom=smoothstep(.87,.99,t);
 vec2 c=(uv-vec2(.5-.28*handedness,-.92))*vec2(aspect*.65,1.);
 c.x*=handedness;
 c.y+=.36*c.x;
 float angle=atan(c.y,c.x);
 float scratch=.023*fract(sin(floor(angle*440.)*31.7)*113.7);
 float wave=1.-smoothstep(.0,.026,length(c)+scratch-3.1*smoothstep(.825,1.015,t));
 graphic=mix(graphic,0.,zoom);
 graphic=max(graphic,wave);
 return .006+graphic*.965;
}

void main(){
 if(sequence>=2.53&&sequence<3.42){
   gl_FragColor=vec4(vec3(inkFrame()),1.);
   return;
 }
 vec2 ratio=vec2(aspect,1.);
 vec2 r=(uv-waveCenter)*ratio;
 float d=length(r);
 vec2 dir=r/max(d,.0001)/ratio;
 float offset=d-wave.x;
 float band=exp(-offset*offset/.0038);
 float tail=offset+.043;
 float inner=exp(-tail*tail/.0022);
 // A compression ring followed by a rarefaction ring: genuine UV refraction
 // of the geometry underneath, rather than a transparent overlay.
 // A second refraction layer bends the actual world behind the projected
 // blade line, rather than producing only a circular shockwave.
 vec2 normal=vec2(0.),cutShift=vec2(0.);
 float cutMask=0.,nearEdge=0.;
 if(cutPower>0.){
   vec2 A=cutA*ratio,B=cutB*ratio,P=uv*ratio;
   vec2 axis=B-A;float axisLen=max(length(axis),.0001);
   vec2 tangent=axis/axisLen;
   normal=vec2(-tangent.y,tangent.x);
   float along=dot(P-A,tangent)/axisLen;
   float signedDist=dot(P-A,normal);
   cutMask=smoothstep(-.05,.08,along)*(1.-smoothstep(.88,1.05,along))*exp(-signedDist*signedDist/.0014);
   nearEdge=exp(-signedDist*signedDist/.00023);
   cutShift=normal/ratio*cutPower*cutMask*(sign(signedDist)*.62+signedDist*18.);
   if(sequence>4.24){
     // The halves of the visible world shear along the projected blade.
     // A wider, softer band displaces the background behind the hard edge.
     float span=smoothstep(-.14,.11,along)*(1.-smoothstep(.82,1.15,along));
     float fields=exp(-signedDist*signedDist/.058)*span;
     cutShift+=tangent/ratio*sign(signedDist)*cutPower*fields*.78;
   }
 }
 // Use the animated head-to-hip segment, independently of the centre of
 // the explosion. A lateral dash or an off-axis shot still reads clearly.
 // The finisher refracts directly along four projected world-space
 // edges, even when the target is off-center or the square foreshortened.
 vec2 boxShift=vec2(0.);
 float boxBand=0.;
 if(boxPower>.0001){
   vec2 P=uv*ratio,A=boxA.xy*ratio,B=boxA.zw*ratio,C=boxB.xy*ratio,D=boxB.zw*ratio;
   float dist=min(min(segmentDistance(P,A,B),segmentDistance(P,B,C)),min(segmentDistance(P,C,D),segmentDistance(P,D,A)));
   float curl=sign(cross2(B-A,C-B));
   float winding=min(min(curl*cross2(B-A,P-A),curl*cross2(C-B,P-B)),min(curl*cross2(D-C,P-C),curl*cross2(A-D,P-D)));
   float sd=dist*(winding>=0.?-1.:1.);
   boxBand=exp(-sd*sd/.0026);
   float rare=exp(-(sd+.047)*(sd+.047)/.0019);
   vec2 outward=(uv-boxCenter)*ratio;
   boxShift=outward/max(length(outward),.0001)/ratio*(boxBand-.72*rare)*boxPower;
 }
 vec2 body=(actor.zw-actor.xy)*ratio,delta=(uv-actor.xy)*ratio;
 vec2 closest=body*clamp(dot(body,delta)/max(.00001,dot(body,body)),0.,1.);
 float effect=mix(.09,1.,smoothstep(.028,.115,length(delta-closest)));
 vec2 distorted=safeUV(uv+(dir*(band-inner*.76)*wave.y+cutShift+boxShift)*effect);
 float aberr=(chroma*band+cutPower*nearEdge*cutMask*.21+boxPower*boxBand*.17)*effect;
 vec3 c=sampleScene(distorted);
 if(aberr>.0001){
   vec2 axisChrom=normalize(dir+normal/ratio*cutMask+vec2(.0001));
   c.r=sampleScene(distorted+axisChrom*aberr).r;
   c.b=sampleScene(distorted-axisChrom*aberr).b;
 }
 vec2 ray=distorted-focus;
 float distanceFromFocus=length(ray*ratio);
 // Keep the central character crisp; blur ramps up toward the screen edge.
 float motion=effect*radialBlur*smoothstep(.21,.62,distanceFromFocus);
 vec2 v=ray*motion;
 if(motion>.0001){
   vec3 blurred=c*.13;
   float total=.13;
   // The original twelve-tap kernel is retained for strong projected
   // motion and every cinematic. On ordinary skill/charged impacts,
   // combine adjacent samples at their *weighted* mean positions when
   // the whole ray spans only a few source texels. Same kernel mass
   // and centre of gravity, without redundant tiny texture fetches.
   float span=max(abs(v.x)/texel.x,abs(v.y)/texel.y);
   if(lowMotion>.5&&sequence<0.&&span<.5){
     // All twelve taps lie within half a source texel. Their weighted
     // centroid and sum are precomputed from the original kernel.
     blurred+=sampleScene(distorted-v*.47168219)*.86415;
     total+=.86415;
   }else if(lowMotion>.5&&sequence<0.&&span<6.){
     for(int i=1;i<=6;i++){
       float hi=float(i)*2./12.,lo=hi-1./12.;
       float wa=.105*(1.-lo*.58),wb=.105*(1.-hi*.58);
       float weight=wa+wb;
       float f=(wa*lo+wb*hi)/weight;
       blurred+=sampleScene(distorted-v*f)*weight;
       total+=weight;
     }
   }else if(lowMotion>.5&&sequence<0.&&span<10.){
     // Preserve the most strongly weighted first four taps and pair
     // the weaker tail only: eight reads instead of twelve.
     for(int i=1;i<=4;i++){
       float f=float(i)/12.,weight=.105*(1.-f*.58);
       blurred+=sampleScene(distorted-v*f)*weight;
       total+=weight;
     }
     for(int i=3;i<=6;i++){
       float hi=float(i)*2./12.,lo=hi-1./12.;
       float wa=.105*(1.-lo*.58),wb=.105*(1.-hi*.58);
       float weight=wa+wb;
       float f=(wa*lo+wb*hi)/weight;
       blurred+=sampleScene(distorted-v*f)*weight;
       total+=weight;
     }
   }else{
     // Twelve closely spaced, weighted taps avoid the visible copies
     // of a five-tap blur. Keep this exact original path otherwise.
     for(int i=1;i<=12;i++){
       float f=float(i)/12.;
       float weight=.105*(1.-f*.58);
       blurred+=sampleScene(distorted-v*f)*weight;
       total+=weight;
     }
   }
   c=mix(c,blurred/total,.88);
 }
 // Very light edge resolve for the offscreen color buffer.
 vec3 a=sampleScene(distorted+vec2(texel.x,0.)),b=sampleScene(distorted-vec2(texel.x,0.));
 vec3 e=sampleScene(distorted+vec2(0.,texel.y)),f=sampleScene(distorted-vec2(0.,texel.y));
 float edge=length(a-b)+length(e-f);
 c=mix(c,(a+b+e+f)*.25,smoothstep(.22,.74,edge)*.12);
 vec3 g=texture2D(bloomTex,distorted).rgb;
 vec2 broad=vec2(.014/aspect,.014);
 vec3 halo=(texture2D(bloomTex,safeUV(distorted+vec2(broad.x,0.))).rgb+
 texture2D(bloomTex,safeUV(distorted-vec2(broad.x,0.))).rgb+
 texture2D(bloomTex,safeUV(distorted+vec2(0.,broad.y))).rgb+
 texture2D(bloomTex,safeUV(distorted-vec2(0.,broad.y))).rgb)*.25;
 // Screen-style blend preserves bright character details instead of clipping.
 vec3 emission=(1.-exp(-(g*.76+halo*.32)*bloom*.85))*.80;
 // Do not let surrounding cyan bloom wash red cinematic blade facets
 // into pale pink. Preserve their intended saturated silhouette.
 float scarlet=smoothstep(.14,.43,c.r-max(c.g,c.b));
 emission*=(1.-scarlet*.72)*(.76+.24*effect);
 c=1.-(1.-c)*(1.-emission);
 c+=vec3(.045,.15,.115)*flash*exp(-distanceFromFocus*distanceFromFocus*5.);
 // A tiny colored optical rim highlights the actual refraction wave.
 c+=vec3(.14,.37,.31)*band*min(1.,abs(wave.y)*10.)*flash;
 float edgeDark=smoothstep(.21,.83,length((uv-.5)*vec2(.90,1.)));
 c*=1.-edgeDark*vignette;
 // The world goes cool during the release. The storm shot is rendered in 3D;
 // only the short hand-drawn-style graphic impact is composited here.
 float lum=dot(c,vec3(.2126,.7152,.0722));
 vec3 nocturne=mix(vec3(.015,.025,.095),vec3(.44,.67,1.),pow(lum,1.43));
 float white=smoothstep(.57,.98,max(g.r,max(g.g,g.b)));
 float redKeep=smoothstep(.12,.48,c.r-max(c.b,c.g));
 c=mix(c,mix(nocturne,c,white*.85),cinema*.48*(1.-redKeep));
 if(sequence>=3.42&&sequence<4.39){
   // A luminous incision held in a charcoal world. The short negative
   // at impact is computed from the actual scene, including live enemies.
   const vec3 luma=vec3(.2126,.7152,.0722);
   float lightness=dot(c,luma);
   float grey=smoothstep(.03,.61,lightness)*.86+.035;
   // A gentle silver print rather than a hard contour filter. Only the
   // larger luminance boundaries catch a little light; avoid tracing
   // every flower, small texture or already luminous sword edge.
   float la=dot(a,luma),lb=dot(b,luma),le=dot(e,luma),lf=dot(f,luma);
   float boundary=max(abs(la-lb),abs(le-lf));
   float hold=smoothstep(3.47,3.62,sequence)*(1.-smoothstep(4.05,4.16,sequence));
   float broadTone=smoothstep(.03,.61,lightness);
   grey=mix(grey,.065+.89*broadTone,hold*.55);
   float chalk=smoothstep(.13,.35,boundary)*smoothstep(.06,.24,lightness)*
     (1.-smoothstep(.52,.81,lightness));
   grey+=.055*chalk*hold;
   float seam=smoothstep(.21,.76,max(g.r,max(g.g,g.b)));
   grey=mix(grey,1.,seam);
   grey+=.16*clamp(edge,0.,.66)*(1.-hold*.66);
   // The world print develops outward from the same world seam instead
   // of a uniform fade over the whole scene. All pixels settle at the
   // existing time; the later negative flash remains a sharp impact.
   float reveal=smoothstep(3.43,3.59,sequence);
   if(sequence<3.59){
     vec2 seam=(cutB-cutA)*ratio;
     float seamLength=length(seam);
     if(seamLength>.012){
       float d=abs(cross2((uv-cutA)*ratio,seam))/seamLength;
       float delay=.052*smoothstep(.022,.88,d);
       reveal=smoothstep(3.43+delay,3.59,sequence);
     }
   }
   grey=mix(.92,grey,reveal);
   float contrast=smoothstep(4.10,4.18,sequence);
   float negative=smoothstep(4.222,4.236,sequence);
   float ink=smoothstep(.40,.49,grey);
   float printValue=mix(ink,1.-ink,negative);
   grey=mix(grey,.012+.97*printValue,contrast);
   c=mix(c,vec3(grey),1.-smoothstep(4.265,4.37,sequence));
 }
 if(sequence>=1.34&&sequence<1.525){
   // Retain a brief exposure breath in the last close-up. The wide shot
   // begins at 1.48: reveal its gathering filaments immediately instead
   // of darkening both shots through the first frames of the pull-back.
   float pause=smoothstep(1.34,1.46,sequence)*(1.-smoothstep(1.46,1.525,sequence));
   c*=1.-.52*pause;
 }
 c+=vec3(.03,.095,.15)*cinema*flash;
 if(riteTint>.001){
   // A crimson signature grade, preserving luminous white effects and normal scene at zero.
   float lumR=dot(c,vec3(.2126,.7152,.0722));
   float keep=smoothstep(.57,.98,max(g.r,max(g.g,g.b)));
   vec3 tintR=mix(vec3(.14,.021,.047),vec3(1.,.55,.47),pow(max(lumR,0.),.85));
   c=mix(c,mix(tintR,c,keep*.84),riteTint*.75);
 }
 gl_FragColor=vec4(clamp(c,0.,1.),1.);
}
`;

export function postRenderer(gl:GL){
  const passes:Pass[]=[];
  let scene:Target|null=null, bloomA:Target|null=null,bloomB:Target|null=null;
  let bloomStepY=0;
  let disabled=false;
  const quad=gl.createBuffer();
  if(!quad)throw Error('Cannot allocate post-process quad');
  gl.bindBuffer(gl.ARRAY_BUFFER,quad);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
  function compile(fragment:string,uniformNames:string[]):Pass{
    const p=gl.createProgram();
    if(!p)throw Error('Cannot allocate post-process program');
    const attach=(type:number,source:string)=>{
      const s=gl.createShader(type);
      if(!s)throw Error('Cannot allocate shader');
      try{
        gl.shaderSource(s,source);gl.compileShader(s);
        if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s)||'Post shader compile error');
        gl.attachShader(p,s);
      }finally{gl.deleteShader(s);}
    };
    try{
      attach(gl.VERTEX_SHADER,screenVertex);attach(gl.FRAGMENT_SHADER,fragment);
      gl.linkProgram(p);
      if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p)||'Post shader link error');
      const result={program:p,position:gl.getAttribLocation(p,'aPosition'),uniforms:Object.fromEntries(uniformNames.map(n=>[n,gl.getUniformLocation(p,n)]))};
      passes.push(result);return result;
    }catch(error){gl.deleteProgram(p);throw error;}
  }
  let extract:Pass,blur:Pass,composite:Pass;
  try{
    extract=compile(extractFragment,['scene','stepUV']);
    blur=compile(blurFragment,['scene','stepUV']);
    composite=compile(compositeFragment,['scene','bloomTex','texel','focus','actor','waveCenter','wave','aspect','bloom','radialBlur','flash','chroma','vignette','cinema','sequence','lowMotion','cutA','cutB','cutPower','boxA','boxB','boxCenter','boxPower','riteTint']);
  }catch(error){
    passes.forEach(p=>gl.deleteProgram(p.program));gl.deleteBuffer(quad);throw error;
  }
  function release(t:Target|null){
    if(!t)return;
    gl.deleteFramebuffer(t.fbo);gl.deleteTexture(t.texture);
    if(t.depth)gl.deleteRenderbuffer(t.depth);
  }
  function drop(){
    release(scene);release(bloomA);release(bloomB);scene=bloomA=bloomB=null;
  }
  function target(width:number,height:number,depth:boolean):Target{
    const texture=gl.createTexture(),fbo=gl.createFramebuffer();
    const renderbuffer=depth?gl.createRenderbuffer():null;
    if(!texture||!fbo||(depth&&!renderbuffer)){
      if(texture)gl.deleteTexture(texture);if(fbo)gl.deleteFramebuffer(fbo);if(renderbuffer)gl.deleteRenderbuffer(renderbuffer);
      throw Error('Could not allocate render target');
    }
    const result={texture,fbo,depth:renderbuffer,width,height};
    try{
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
      if(renderbuffer){
        gl.bindRenderbuffer(gl.RENDERBUFFER,renderbuffer);
        gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,width,height);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,renderbuffer);
      }
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Incomplete post-process framebuffer');
      return result;
    }catch(error){release(result);throw error;}
    finally{gl.bindRenderbuffer(gl.RENDERBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,null);gl.bindFramebuffer(gl.FRAMEBUFFER,null);}
  }
  function begin(w:number,h:number,quality: 'high' | 'balanced' = 'high'){
    if(disabled)return null;
    // Keep intermediate texture allocations bounded on high-DPI phones/tablets.
    const sizes=renderTargetSizes(w,h,quality),sw=sizes.sceneWidth,sh=sizes.sceneHeight;
    bloomStepY=sizes.bloomStepY;
    if(!scene||scene.width!==sw||scene.height!==sh||!bloomA||bloomA.width!==sizes.bloomWidth||bloomA.height!==sizes.bloomHeight){
      drop();
      try{
        scene=target(sw,sh,true);
        bloomA=target(sizes.bloomWidth,sizes.bloomHeight,false);
        bloomB=target(bloomA.width,bloomA.height,false);
      }catch(error){
        drop();disabled=true;gl.bindFramebuffer(gl.FRAMEBUFFER,null);console.warn('Post-processing unavailable, using direct renderer',error);return null;
      }
    }
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,null);
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,null);gl.activeTexture(gl.TEXTURE0);
    gl.bindFramebuffer(gl.FRAMEBUFFER,scene.fbo);
    return {width:scene.width,height:scene.height,bloomWidth:bloomA!.width,bloomHeight:bloomA!.height};
  }
  function run(p:Pass,destination:Target|null,width:number,height:number,input:WebGLTexture){
    gl.bindFramebuffer(gl.FRAMEBUFFER,destination?.fbo??null);
    gl.viewport(0,0,width,height);
    gl.useProgram(p.program);
    gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.enableVertexAttribArray(p.position);gl.vertexAttribPointer(p.position,2,gl.FLOAT,false,0,0);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,input);
    gl.uniform1i(p.uniforms.scene,0);
  }
  function finish(w:number,h:number,fx:ScreenFx){
    if(!scene||!bloomA||!bloomB)return;
    gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.depthMask(false);
    run(extract,bloomA,bloomA.width,bloomA.height,scene.texture);
    gl.uniform2f(extract.uniforms.stepUV,3.8/scene.width,0);gl.drawArrays(gl.TRIANGLES,0,6);gl.disableVertexAttribArray(extract.position);
    run(blur,bloomB,bloomB.width,bloomB.height,bloomA.texture);
    gl.uniform2f(blur.uniforms.stepUV,0,bloomStepY);gl.drawArrays(gl.TRIANGLES,0,6);gl.disableVertexAttribArray(blur.position);
    run(composite,null,w,h,scene.texture);
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,bloomB.texture);gl.uniform1i(composite.uniforms.bloomTex,1);
    const u=composite.uniforms;
    gl.uniform2f(u.texel,1/scene.width,1/scene.height);
    gl.uniform2f(u.cutA,...fx.cutA);gl.uniform2f(u.cutB,...fx.cutB);gl.uniform1f(u.cutPower,fx.cutPower);
    gl.uniform4f(u.actor,...fx.actor);
    gl.uniform4f(u.boxA,...fx.boxA);gl.uniform4f(u.boxB,...fx.boxB);
    gl.uniform2f(u.boxCenter,...fx.boxCenter);gl.uniform1f(u.boxPower,fx.boxPower);
    gl.uniform2f(u.focus,...fx.focus);gl.uniform2f(u.waveCenter,...fx.waveCenter);gl.uniform2f(u.wave,...fx.wave);
    gl.uniform1f(u.aspect,w/Math.max(1,h));gl.uniform1f(u.bloom,fx.bloom);gl.uniform1f(u.radialBlur,fx.radialBlur);
    gl.uniform1f(u.flash,fx.flash);gl.uniform1f(u.chroma,fx.chroma);gl.uniform1f(u.vignette,fx.vignette);gl.uniform1f(u.cinema,fx.cinema);gl.uniform1f(u.sequence,fx.sequence);gl.uniform1f(u.riteTint,fx.riteTint??0);gl.uniform1f(u.lowMotion,fx.lowMotion===true?1:0);
    gl.drawArrays(gl.TRIANGLES,0,6);gl.disableVertexAttribArray(composite.position);
    gl.bindTexture(gl.TEXTURE_2D,null);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,null);
    gl.depthMask(true);gl.enable(gl.DEPTH_TEST);
  }
  return {begin,finish,dispose(){drop();passes.forEach(p=>gl.deleteProgram(p.program));gl.deleteBuffer(quad);}};
}
