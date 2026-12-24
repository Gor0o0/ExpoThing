import { height } from './island';
import { Mesh } from './mesh';

// One small, independently saved side quest; existing crystals remain the
// player's collectibles, not an item removed by the NPC.
export type KeeperQuest = 'offered'|'seeking'|'return'|'complete';
export const KEEPER={x:-3,z:18.8,r:2.5,name:'Аля',reward:25,crystal:0} as const;
export const keeperHeight=height(KEEPER.x,KEEPER.z);
export const questCrystalBit=1<<KEEPER.crystal;
export function keeperNearby(x:number,y:number,z:number){
  return Math.hypot(x-KEEPER.x,z-KEEPER.z)<=KEEPER.r&&Math.abs(y-keeperHeight)<1.1;
}
export function questProgress(quest:KeeperQuest,collected:number):KeeperQuest{
  return quest==='seeking'&&(collected&questCrystalBit)!==0?'return':quest;
}
export function interactKeeper(quest:KeeperQuest,collected:number):KeeperQuest{
  if(quest==='offered')return questProgress('seeking',collected);
  if(quest==='return')return 'complete';
  return questProgress(quest,collected);
}
export function questCoins(quest:KeeperQuest){return quest==='complete'?KEEPER.reward:0;}
export function encodeQuest(quest:KeeperQuest){return JSON.stringify({v:1,keeper:quest});}
export function decodeQuest(raw:string|null):KeeperQuest{
  try{
    const state=JSON.parse(raw??'null');
    if(state?.v===1&&['offered','seeking','return','complete'].includes(state.keeper))return state.keeper;
  }catch{/* Corrupt/unsupported saves safely start with the offer. */}
  return 'offered';
}

// A small wind keeper with a straw hat, moss coat and satchel. A single
// pre-baked mesh is cheaper than animating a second hero at all distances.
export function keeperMesh(){
  const m=new Mesh();
  const coat=0x5c9466,trim=0x315e50,skin=0xffd5a5,straw=0xe6b864,leather=0x875741;
  for(const s of [-1,1]){
    m.tube([s*.14,.12,0],[s*.14,.63,0],.115,.10,leather,10);
    m.ball(s*.14,.105,.07,.131,.105,.20,leather);
    m.tube([s*.22,1.08,0],[s*.38,.70,.08],.12,.10,coat,10,trim);
    m.ball(s*.38,.66,.08,.096,.102,.096,skin);
    m.ball(s*.32,1.46,0,.135,.17,.10,0xa46e43);
    m.ball(s*.132,1.45,.29,.046,.069,.023,0x293d35);
    m.ball(s*.126,1.474,.31,.015,.019,.009,0xffffff);
    m.ball(s*.21,1.35,.265,.045,.02,.02,0xf09c85);
  }
  m.tube([0,.53,0],[0,1.13,0],.28,.22,coat,16,trim);
  m.tube([0,.56,0],[0,.62,0],.29,.29,0xe3bc69,16);
  m.ball(0,1.42,0,.30,.31,.30,skin);
  m.ball(0,1.12,0,.24,.085,.24,0xf1d6a5);
  m.tube([-.065,1.32,.289],[0,1.30,.301],.010,.010,leather,5);
  m.tube([0,1.30,.301],[.065,1.32,.289],.010,.010,leather,5);
  m.ball(0,1.66,0,.46,.045,.43,straw,0xb47448,20,6);
  m.tube([0,1.68,0],[0,1.94,0],.27,.20,straw,20);
  m.tube([0,1.705,0],[0,1.76,0],.278,.262,trim,20);
  m.tube([-.18,1.06,.22],[.17,.60,.25],.035,.035,leather,8);
  m.ball(.23,.66,.16,.13,.15,.095,leather);
  m.ball(.23,.68,.242,.043,.037,.014,0xf6d074);
  return m;
}
// Floating exclamation and return markers, distinct from collectable gems.
export function keeperMarker(returning:boolean){
  const m=new Mesh(),color=returning?0x8dffc5:0xffe28a;
  m.tube([0,.18,0],[0,-.045,0],.055,.035,color,8);
  m.ball(0,-.13,0,.045,.045,.045,color);
  return m;
}
