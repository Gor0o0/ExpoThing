import { height, restNook } from './island';
import { Mesh } from './mesh';

// Beside the pavilion's entrance, not in its free central walkway.
export const MECHANIC={x:restNook.x-.85,z:restNook.z+.88,r:2.45,name:'Миро',reward:15} as const;
export const mechanicHeight=height(MECHANIC.x,MECHANIC.z);
export type MechanicQuest='offered'|'seeking'|'return'|'complete';
export const mechanicNearby=(x:number,y:number,z:number)=>Math.hypot(x-MECHANIC.x,z-MECHANIC.z)<=MECHANIC.r&&Math.abs(y-mechanicHeight)<1.1;
export const mechanicProgress=(stage:MechanicQuest,station:boolean):MechanicQuest=>stage==='seeking'&&station?'return':stage;
export function talkMechanic(stage:MechanicQuest,station:boolean):MechanicQuest{
  if(stage==='offered')return mechanicProgress('seeking',station);
  if(stage==='return'&&station)return 'complete';
  return mechanicProgress(stage,station);
}
export function validateMechanic(raw:unknown,station:boolean):MechanicQuest{
  if(raw==='offered')return raw;
  if(raw==='seeking')return mechanicProgress(raw,station);
  if(raw==='return'||raw==='complete')return station?raw:'seeking';
  return 'offered';
}
export const mechanicCoins=(stage:MechanicQuest)=>stage==='complete'?MECHANIC.reward:0;

// A wind mechanic in deep-indigo overalls, rust-red scarf, goggles pushed
// over a soft cap and a tool bag. Small standalone pre-baked mesh.
export function mechanicMesh(){
  const m=new Mesh(),navy=0x345769,denim=0x538da2,skin=0xdba879,hair=0x593a34,cap=0x466878,rust=0xd57749,leather=0x77523e,gold=0xe6b767;
  for(const s of [-1,1]){
    m.tube([s*.14,.12,0],[s*.14,.62,0],.112,.10,navy,10);
    m.ball(s*.14,.10,.079,.13,.10,.20,leather);
    m.tube([s*.23,1.08,0],[s*.40,.73,.02],.12,.10,denim,10,navy);
    m.ball(s*.40,.67,.02,.092,.10,.092,skin);
    m.ball(s*.29,1.43,0,.088,.123,.093,skin);
    m.ball(s*.126,1.44,.285,.044,.061,.023,0x293d35);
    m.ball(s*.12,1.467,.306,.014,.017,.008,0xffffff);
    m.tube([s*.13,.60,.25],[s*.14,1.12,.19],.029,.025,gold,6);
    m.ball(s*.115,1.67,.255,.087,.078,.035,0x4c3732);
    m.ball(s*.115,1.67,.284,.064,.055,.018,0x92d8d1,0x537b83);
  }
  m.tube([0,.50,0],[0,1.14,0],.27,.23,denim,16,navy);
  m.tube([0,.54,0],[0,.66,0],.277,.258,navy,16);
  m.ball(0,1.43,-.025,.30,.31,.30,skin);
  m.ball(0,1.53,-.075,.288,.245,.242,hair);
  m.ball(0,1.64,-.01,.324,.19,.30,cap,navy,16,8);
  m.ball(0,1.61,.205,.28,.036,.16,cap,navy,14,6);
  m.tube([-.30,1.67,.12],[.30,1.67,.12],.021,.021,leather,8);
  m.ball(0,1.12,.015,.25,.085,.24,rust);
  m.tube([0,1.12,-.20],[.18,.88,-.28],.059,.026,rust,8);
  m.ball(.08,.81,.24,.14,.12,.034,navy);
  m.ball(.27,.65,.14,.13,.17,.10,leather);
  m.tube([.27,.76,.221],[.29,.89,.24],.035,.037,gold,6);
  m.ball(.28,.92,.24,.061,.032,.055,gold);
  m.tube([-.06,1.31,.269],[0,1.30,.277],.009,.009,hair,5);
  m.tube([0,1.30,.277],[.06,1.31,.269],.009,.009,hair,5);
  return m;
}
