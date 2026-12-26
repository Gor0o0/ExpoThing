import {height} from './island';
import {Mesh} from './mesh';
export type AmberQuest='hidden'|'offered'|'seeking'|'return'|'complete';
export const AMBER_CAMP={x:-68.6,z:-13.5,r:1.55,name:'Орин',reward:10} as const;
export const AMBER_SATCHEL={x:-75,z:-25.1,r:1.25} as const;
export const validateAmberQuest=(raw:unknown):AmberQuest=>raw==='offered'||raw==='seeking'||raw==='return'||raw==='complete'?raw:'hidden';
export const amberCoins=(stage:unknown)=>validateAmberQuest(stage)==='complete'?AMBER_CAMP.reward:0;
const near=(x:number,y:number,z:number,p:{x:number;z:number;r:number})=>Number.isFinite(x+y+z)&&Math.abs(y-height(x,z))<.5&&Math.hypot(x-p.x,z-p.z)<=p.r;
export const amberCampNearby=(x:number,y:number,z:number)=>near(x,y,z,AMBER_CAMP);
export const amberSatchelNearby=(x:number,y:number,z:number)=>near(x,y,z,AMBER_SATCHEL);
export const discoverAmberCamp=(stage:AmberQuest,x:number,y:number,z:number):AmberQuest=>stage==='hidden'&&near(x,y,z,{...AMBER_CAMP,r:5})?'offered':stage;
export function amberSatchelMesh(){
  const m=new Mesh(),brown=0x8e532e,trim=0xc58b49;
  m.ball(0,.27,0,.32,.27,.20,brown,0x523925,12,8);
  m.ball(0,.38,.09,.30,.15,.13,trim,brown,12,6);
  m.tube([0,.36,.19],[0,.20,.205],.05,.05,0x684a30,6);
  m.ball(0,.24,.25,.057,.044,.024,0xf5c777);
  m.tube([-.24,.35,-.10],[-.17,.54,-.05],.035,.035,0x6a462e,6);
  m.tube([-.17,.54,-.05],[.17,.54,-.05],.035,.035,0x6a462e,6);
  m.tube([.17,.54,-.05],[.24,.35,-.10],.035,.035,0x6a462e,6);
  return m;
}
export function amberCamperMesh(){
  const m=new Mesh(),skin=0xecc39b,coat=0xa47342,boots=0x593e32,shirt=0x697f6c;
  for(const s of [-1,1]){
    m.tube([s*.14,.12,0],[s*.14,.61,0],.105,.095,0x455b60,8);
    m.ball(s*.14,.105,.075,.126,.10,.19,boots);
    m.tube([s*.23,1.08,0],[s*.35,.70,.08],.105,.085,coat,8);
    m.ball(s*.35,.65,.08,.092,.096,.092,skin);
    m.ball(s*.125,1.44,.285,.044,.061,.022,0x394139);
    m.ball(s*.12,1.46,.306,.014,.017,.007,0xffffff);
  }
  m.tube([0,.52,0],[0,1.12,0],.27,.20,coat,12);
  m.tube([0,.64,0],[0,.71,0],.27,.25,boots,12);
  m.ball(0,1.42,0,.295,.31,.295,skin);
  m.ball(0,1.61,-.04,.34,.11,.34,boots);
  m.ball(0,1.73,-.04,.24,.15,.23,shirt);
  m.ball(0,1.10,-.04,.27,.10,.25,shirt);
  m.tube([-.05,1.30,.282],[.05,1.30,.282],.009,.009,boots,5);
  return m;
}
