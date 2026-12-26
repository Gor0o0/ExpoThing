import {Mesh,type Point,TAU} from './mesh';
import {band,ray} from './light';
import {height} from './island';
import {SURVEY_POSTS,SURVEY_REACH,surveyPostNear} from './coopRoom';
import type {CoopPeer,CoopSurvey} from './coop';

export type CoopSurveyGuide={distance:number;arrow:string;near:boolean};
const arrows=['↓','↘','→','↗','↑','↖','←','↙'];
export function coopSurveyGuide(survey:CoopSurvey|null,pose:{x:number;y:number;z:number;pace:number},yaw:number):CoopSurveyGuide|null{
  if(!survey?.unlocked||survey.stage===2)return null;
  const post=SURVEY_POSTS[survey.stage],dx=post.x-pose.x,dz=post.z-pose.z;
  const bearing=Math.atan2(dx,dz)+(Number.isFinite(yaw)?yaw:0);
  return {distance:Math.hypot(dx,dz),arrow:arrows[((Math.round(bearing/(Math.PI/4))%8)+8)%8],near:pose.pace<1&&surveyPostNear(pose,survey.stage)};
}
// A compact second-player status from the accepted room snapshot only.
// A nearby peer is not marked until the host actually accepts their intent.
export function coopSurveyPartner(survey:CoopSurvey|null,peer:CoopPeer|null):string|null{
  if(!survey?.unlocked||survey.stage===2)return null;
  if(!peer?.connected)return 'не в сети';
  if(peer.hp<=0)return 'нужна помощь';
  if(survey.ready[peer.id])return 'отметился ✓';
  const post=SURVEY_POSTS[survey.stage],distance=Math.hypot(peer.x-post.x,peer.z-post.z),dy=peer.y-post.y;
  if(!Number.isFinite(distance+dy))return 'положение неизвестно';
  if(distance>SURVEY_REACH)return `${Math.round(distance)} м по прямой`;
  if(Math.abs(dy)>.85)return dy>0?'выше поста':'ниже поста';
  if(!surveyPostNear(peer,survey.stage))return 'рядом';
  if(peer.pace>=1)return 'в движении';
  if(peer.menu||peer.blocked||peer.combat||peer.casting||peer.striking||peer.motion||peer.jump||peer.prayer)return 'занят';
  return 'у поста';
}
// Lazy, terrain-conforming ring samples per post. No ground sampling per
// animation frame and no allocation of mesh/terrain samples in solo mode.
const ringSamples:([Point,Point][]|undefined)[]=[];
function sampledRing(stage:0|1){
  if(ringSamples[stage])return ringSamples[stage]!;
  const post=SURVEY_POSTS[stage],samples:[Point,Point][]=[];
  for(let i=0;i<32;i++){
    const a=TAU*i/32,mark=(r:number):Point=>{const x=post.x+Math.cos(a)*r,z=post.z+Math.sin(a)*r;return [x,height(x,z)+.13,z];};
    samples.push([mark(SURVEY_REACH-.12),mark(SURVEY_REACH+.04)]);
  }
  ringSamples[stage]=samples;return samples;
}
export function coopSurveyGeometry(m:Mesh,survey:CoopSurvey|null,time:number){
  m.clear();
  if(!survey?.unlocked||survey.stage===2)return m.finish();
  const post=SURVEY_POSTS[survey.stage],ring=sampledRing(survey.stage);
  const c=survey.ready.some(Boolean)?0xffe6a3:0x9fe5d6,edge=survey.ready.some(Boolean)?0xb58340:0x376f7e;
  for(let i=0;i<ring.length;i++){
    const [a,d]=ring[i],[b,c0]=ring[(i+1)%ring.length];
    band(m,a,b,c0,d,c,edge,.85,.85,.13,.13);
  }
  // Two gently rotating petals make the destination easy to see from the
  // adjacent trail, but do not modify any existing pole or collision.
  const t=Number.isFinite(time)?time:0;
  for(const s of [-1,1]){
    const a=t*.55+s*Math.PI*.5,r=.38;
    ray(m,[post.x+Math.cos(a)*r,post.y+.55,post.z+Math.sin(a)*r],[post.x+Math.cos(a+.65)*r*.35,post.y+2.35,post.z+Math.sin(a+.65)*r*.35],.075,.035,.68,.18,edge,c,5);
  }
  ray(m,[post.x,post.y+.18,post.z],[post.x,post.y+2.5,post.z],.037,.018,.58,.08,edge,c,4);
  return m.finish();
}
