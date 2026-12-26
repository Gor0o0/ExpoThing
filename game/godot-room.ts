// Same authoritative training protocol as the original room. Only validated
// packet strings cross into the client game. No remote progress writes.
import {createCoopRoom,COOP_PROTOCOL,roomRotorAt,windPadNear,surveyPostNear,coopRestSiteAt,coopLookoutNear,coopSouthLookoutNear,rescueNear,COOP_SIGNAL_LABELS} from './coopRoom';
import {parseCoopMessage,approachPeer} from './coop';
import {coopMapInviteLabel,coopMapMarkers,coopEastMapMarkers,coopRotorMapMarkers} from './coop-map';
import {validCoopProgress} from './coop-save';
import {height} from './island';
import {attackDuration} from './animation';
let server:any,connections=new Map(),wire:any[]=[],stamp=0,checkpoint:any=null,entropy:string[]=[];
export function host(q:any){
 stamp=q.now;wire=[];checkpoint=null;
 if(q.init){
  connections.clear();
  server=createCoopRoom({code:q.init,now:()=>stamp,token:()=>entropy.shift()!,progress:validCoopProgress(q.resume)?q.resume:undefined,onProgress:p=>{checkpoint=p;}});
 }
 if(server){
  entropy=q.tokens;
  for(const [id,packet] of q.packets){
   if(packet==='open'){
    if(connections.has(id))continue;
    const c={send:(s:string)=>wire.push([id,s]),close:(code:number)=>wire.push([id,'',code])};
    connections.set(id,c);server.open(c);
   }else if(connections.has(id)){
    const handle=connections.get(id);
    if(packet===null){server.closed(handle);connections.delete(id);}
    else if(typeof packet==='string')server.receive(handle,packet);
   }
  }
  server.expire();server.tick();
 }
 return JSON.stringify({wire,checkpoint});
}
let out:string[]=[],serial=0,seq=0,id=-1,snapshot:any=null,me:any=null,other:any=null,foe:any=null,smooth:any=null,token='',lastSent=-1000,stampAt=0,impacts:any[]=[],notice='',hold=-1,used=false,relocate=false;
function send(type:string,extra={}){out.push(JSON.stringify({type,seq:++serial,...extra}));}
export function initRoom(q:any){
 snapshot=me=other=foe=smooth=null;impacts=[];token='';notice='';id=-1;serial=seq=0;lastSent=-1000;hold=-1;relocate=false;
}
function syncPosition(g,p){
 g.x=p.x;g.z=p.z;g.y=p.y;g.face=p.face;g.pace=0;g.supportY=height(g.x,g.z);g.air=false;g.vy=0;
}
function receive(g:any,raw:string){
 const m:any=parseCoopMessage(raw);
 if(!m)return;
 if(m.type==='welcome'){id=m.id;token=m.token;syncPosition(g,m.pose);g.hp=m.pose.hp;g.hero=m.hero;seq=serial=0;return;}
 if(m.type==='state'){
  const own=m.players.find(p=>p.id===id);if(!own)return;
  if(relocate||own.motion||own.jump||g.hp<=0&&own.hp>0){
   syncPosition(g,own);relocate=false;
   if(own.jump&&!own.jump.done){g.air=true;g.jumpAt=g.time-own.jump.elapsedMs/1000;g.jumpOrigin=[own.x,own.y,own.z];g.jumpFace=own.face;}
  }
  if(g.hp>own.hp)g.hit=g.time;
  g.hp=own.hp;g.hero=own.hero;me=own;snapshot=m;stampAt=stamp;
  other=m.players.find(p=>p.id!==id)??null;
  const e=m.enemy;
  foe={...e,homeX:e.x,homeZ:e.z,flash:foe&&e.hp<foe.hp?g.time:foe?.flash??-5};
 }else if(m.type==='basicStarted'&&m.actor===id){
  g.face=m.angle;
  if(m.hero===0){g.combo=m.step;g.lastAttack=g.time;g.attackLeft=attackDuration(m.step);
   g.attackAngle=m.angle;g.attackOriginX=m.origin.x;g.attackOriginY=m.origin.y;g.attackOriginZ=m.origin.z;
   g.attackMotion=g.attackDepth=0;g.attackSideAngle=Math.PI/2-g.yaw;g.attackQueued=false;g.attackHit=true;}
 }else if(['castResolved','strike','prayerEffect'].includes(m.type)&&m.outcome!=='cancelled'&&m.kind!=='cancelled'){
  impacts.push({at:g.time,basic:m.type==='strike',visual:{...m,hero:m.hero??1,phase:'impact',hit:m.hit??m.damage>0}});
 }else if(m.type==='returnedToVillage'&&m.actor===id||m.type==='retreated'&&m.actors.includes(id))relocate=true;
 else if(m.type==='partnerSignal')notice=COOP_SIGNAL_LABELS[m.signal];
 else if(m.type==='error')notice=m.reason==='ability out of range'?'Подойди ближе':m.reason.includes('cooling')?'Навык восстанавливается':'Действие пока недоступно';
}
function interaction(){
 if(!me)return;
 const s=snapshot;
 if(me.hp===0)return ['retry',{},'Начать заново'];
 if(other?.connected&&other.hp===0&&rescueNear(me,other))return ['rescue',{},'Поднять напарника'];
 if(s.enemy.hp>0)return;
 const r=roomRotorAt(me);if(r!==-1&&s.rotors&&!s.rotors[r])return ['rotor',{index:r},'Запустить ротор'];
 if(me.hp<5&&coopRestSiteAt(me)!==-1)return ['rest',{},'Отдохнуть'];
 const a=s.survey;
 if(a?.unlocked&&a.stage<2&&surveyPostNear(me,a.stage))return ['survey',{stage:a.stage},'Отметить пост'];
 if(s.lookout&&!s.lookout.visited&&coopLookoutNear(me))return ['lookoutMark',{},'Осмотреть бухту'];
 if(s.lookoutSouth&&!s.lookoutSouth.visited&&coopSouthLookoutNear(me))return ['lookoutSouthMark',{},'Осмотреть мыс'];
 for(const pad of [0,1] as const)if(windPadNear(me,pad))return ['wind',{pad},'Плита ветра'];
}
export function network(q:any,g:any){
 stamp=q.now;out=[];notice='';
 if(q.join)out.push(JSON.stringify({type:'join',version:COOP_PROTOCOL,code:q.join,...(token?{token}:{})}));
 for(const s of q.rx||[])receive(g,s);
 if(!me){g.stickX=g.stickY=0;return;}
 const busy=me.hp<=0||me.jump||me.motion||me.prayer||q.menu;
 if(busy){g.stickX=g.stickY=0;g.run=false;}
 if(q.menu)hold=-1;
 if(q.keys.length||stamp-lastSent>=85){
  out.push(JSON.stringify({type:'pose',seq:++seq,x:g.x,y:g.y,z:g.z,face:g.face,pace:q.menu?0:g.pace,menu:!!q.menu&&!me.combat,blocked:!!(g.air||g.wallRunning||g.dashLeft>0||g.gliding),
   ...(me.jump?.done?{jumpAck:me.jump.serial}:{}),...(me.motion?.done?{motionAck:me.motion.serial}:{})}));
  lastSent=stamp;
 }
 for(const k of q.keys){
  const aim={target:0,x:g.x,y:g.y,z:g.z};
  if(k==='clear'){hold=-1;g.clear();continue;}
  if(k==='attack')send('attack',aim);
  if(k.startsWith('skill')){
   const color=+k[5];
   if(me.prayer)send('prayerPick',{color});else send(['cast','castAlt','castField'][color],aim);
  }
  if(k==='dash'){hold=stamp;used=false;}
  if(k==='-dash'){if(!used&&hold>=0&&!busy)g.dash();hold=-1;}
  if(k==='ult'&&g.hero===1)send('domainStart');
  if(k==='jump')send(snapshot.wind.openMs>0?'windLeap':'jumpStart');
  if(k==='use'){const a=interaction();if(a)send(a[0] as string,a[1]);}
  if(k==='ping'||k==='practice'||k==='returnVillage')send(k);
  if(k.startsWith('invite:'))send('pingMarker',{marker:k.slice(7)});
  if(k.startsWith('decline:'))send('dismissMapInvite',{offer:+k.slice(8)});
  if(k.startsWith('accept:'))send('acceptInvite',{offer:+k.slice(7)});
  if(k.startsWith('cancelMeet:'))send('cancelRendezvous',{serial:+k.slice(11)});
  if(k.startsWith('signal'))send('signal',{signal:+k[6]});
  if(k==='change')out.push(JSON.stringify({type:'select',hero:g.hero===1?0:1}));
 }
 if(!used&&hold>=0&&stamp-hold>.30*1000&&me.hero===1&&me.prayerGauge>=4){send('prayerStart');used=true;}
}
export function tickRoom(g,dt){
 if(!me||me.hp<=0||me.jump||me.motion)g.time+=dt;
 else{g.update(dt);g.hp=me.hp;}
}
export function renderRoom(g,view,size,dt){
 const s=snapshot;
 if(!me){view.draw(g,size,null,null,[],[],null,null,null,dt);return;}
 smooth=approachPeer(smooth,other,dt);
 impacts=impacts.filter(i=>g.time-i.at<.72);
 const effects=basic=>impacts.filter(i=>i.basic===basic).map(i=>({...i.visual,progress:(g.time-i.at)/.72}));
 const build=c=>({...c,phase:'charge',progress:1-c.remainingMs/c.windupMs});
 const casts=[...s.players.filter(p=>p.prayer).map(p=>({...p.prayer,actor:p.id,hero:1,kind:p.prayer.mode,phase:'charge',progress:1-p.prayer.remainingMs/(p.prayer.mode==='domain'?8000:5000)})),...s.casts.map(build),...effects(false)];
 const basics=[...s.basics.map(build),...effects(true)];
 if(me.motion&&!me.motion.done){g.heavyAngle=me.motion.angle;g.heavyLeft=Math.max(.001,1.05-me.motion.elapsedMs/1000);g.counterMode=false;}
 view.draw(g,size,smooth,foe,casts,basics,foe.hp===0?s.wind:null,id,s.survey,dt,s.pings,s.rotors?{state:s.rotors,received:stampAt}:undefined);
 g.heavyLeft=0;
}
globalThis.performance={now:()=>stamp};
export function coopInfo(g){
 const s=snapshot;
 const net={connected:!!me,out,id,token:!!token,other,foe,notice,wind:s?.wind,survey:s?.survey,rotors:s?.rotors,practice:s?.practice,revision:s?.revision,pings:s?.pings,invites:s?.mapInvites===true,offers:(s?.mapOffers??[null,null]).map(o=>o?{...o,title:coopMapInviteLabel(o.marker)}:null),meeting:s?.rendezvous?{...s.rendezvous,title:coopMapInviteLabel(s.rendezvous.marker)}:null};
 if(!me)return {net,action:'',markers:[]};
 const p=me.prayer;
 const markers=[...coopMapMarkers(foe,s.wind,s.survey),...coopEastMapMarkers(s.lookout,s.lookoutSouth),...coopRotorMapMarkers(s.rotors)].map(m=>({...m.point,category:'objectives',state:'ready',id:m.id,title:coopMapInviteLabel(m.id)}));
 if(other)markers.push({x:other.x,z:other.z,id:'partner',state:'ready',category:'npc'});
 for(const ping of s.pings??[])markers.push({...ping,id:'ping',category:'crystals',state:'ready'});
 return {net,markers,action:interaction()?.[2]??'',gauge:me.prayerGauge,charge:me.domainCharge,phase:p?.mode??'idle',picks:p?.picks??[],until:(p?.remainingMs??0)/1000,cool:[me.abilityCooldown,me.altAbilityCooldown,me.fieldCooldown].map(v=>v/1000)};
}
