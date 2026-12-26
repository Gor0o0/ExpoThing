import {validateAmberQuest,amberCoins,type AmberQuest} from './amber-camp';
import {validateEastLanterns,eastLanternCoins,type EastLanternProgress} from './east-lanterns';
import {ISLET_VANES_SOLVED,ISLET_VANES_REWARD,validateVanes} from './islet-vanes';
import { height, obstacles, platforms, radius, enemySpawns, crystalPositions, platformBodyDepth, platformBodyRadius } from './island';
import { Mesh, TAU } from './mesh';
import { validateMain, type MainObjective } from './objective';
import { mechanicCoins, validateMechanic, type MechanicQuest } from './mechanic';
import { validateObservation,observationCoins,type ObservationProgress } from './observation';
import { validateWindCache,windCacheCoins,type WindCacheProgress } from './wind-cache';
import { northObjectiveMask,validateNorthQuest,northCoins,type NorthQuest } from './northern-watch';
import { COMBAT_TRIAL,validateCombatTrial } from './combat-trial';
import { validateTrial,validateTrialBest,TRIAL_REWARD } from './traversal-trial';
import { validatePuzzle } from './wind-puzzle';
import { decodeQuest, questCoins, type KeeperQuest } from './quest';

// Stable authored IDs: do not reorder or reuse, append new positions instead.
// Tokens are beside the trail, not under trees, homes, or raised platforms.
const positions:readonly (readonly [number,number])[]=[
  [0,16.0],[2.5,21.8],[7.7,17.0],[6.8,12.4],[-3.4,11.8],[-1.2,6.6],
  [5.4,-1.0],[13.2,1.7],[-13.0,-11.0],[18.4,15.2],[-25.0,2.4],[27.0,21.8],
];
export const coinPositions=positions.map(([x,z])=>({x,z,y:height(x,z)+.57}));
export const WORLD_TOKEN_VALUE=1,SPIRIT_TOKEN_VALUE=3;
const worldMask=(1<<coinPositions.length)-1;
// Key the one-time reward to the original encounter ID (home spawn), not the
// defeated object's current coordinates or its array index. Future repeatable
// enemy encounters will need deliberately distinct reward IDs/wave rules.
export type SpiritCoin={readonly x:number;readonly z:number;readonly taken:boolean};
export type Currency={readonly ground:number;readonly spirits:readonly (SpiritCoin|null)[]};
export type Progress={keeper:KeeperQuest;currency:Currency;main?:MainObjective;station?:boolean;mechanic?:MechanicQuest;collected?:number;puzzle?:number;trial?:boolean;trialBestTenths?:number;observation?:ObservationProgress;combatTrial?:boolean;northQuest?:NorthQuest;windCache?:WindCacheProgress;isletVanes?:number;eastLanterns?:EastLanternProgress;amberQuest?:AmberQuest};
export function freshCurrency():Currency{return {ground:0,spirits:enemySpawns.map(()=>null)};}
export function spiritId(homeX:number,homeZ:number){return enemySpawns.findIndex(([x,z])=>x===homeX&&z===homeZ);}
// Enemy recoil already resolves obstacles. Snap only an invalid drop site back
// to the actual home spawn as a last resort, never outside the island.
function validDrop(x:number,z:number){return Number.isFinite(x)&&Number.isFinite(z)&&radius(x,z)<50.2&&height(x,z)>-.15&&
  !obstacles.some(([a,b,r])=>Math.hypot(x-a,z-b)<r+.08)&&
  !platforms.some(p=>Math.hypot(x-p.x,z-p.z)<platformBodyRadius(p,height(x,z)+1.4)+.08&&height(x,z)+1.4>p.y-platformBodyDepth(p)&&height(x,z)<p.y-.12);}
export function dropSpiritCoin(state:Currency,id:number,x:number,z:number):Currency{
  if(!Number.isInteger(id)||id<0||id>=state.spirits.length||state.spirits[id])return state;
  if(!validDrop(x,z))[x,z]=enemySpawns[id];
  const spirits=state.spirits.slice();spirits[id]={x,z,taken:false};return {...state,spirits};
}
const nearCoin=(x:number,y:number,z:number,a:number,b:number,h:number)=>Math.hypot(x-a,z-b)<.92&&Math.abs(y+.45-h)<.95;
export function collectCoins(state:Currency,x:number,y:number,z:number):Currency{
  let ground=state.ground,spirits=state.spirits;
  coinPositions.forEach((p,i)=>{if(!(ground&(1<<i))&&nearCoin(x,y,z,p.x,p.z,p.y))ground|=1<<i;});
  for(let i=0;i<spirits.length;i++){
    const p=spirits[i];if(!p||p.taken||!nearCoin(x,y,z,p.x,p.z,height(p.x,p.z)+.68))continue;
    if(spirits===state.spirits)spirits=spirits.slice();
    (spirits as (SpiritCoin|null)[])[i]={...p,taken:true};
  }
  return ground===state.ground&&spirits===state.spirits?state:{ground,spirits};
}
export function coinBalance(quest:KeeperQuest,currency:Currency,mechanic:MechanicQuest='offered',trial=false,observation?:ObservationProgress,combatTrial=false,northQuest:NorthQuest='offered',windCache:WindCacheProgress='hidden',isletVanes=0,eastLanterns?:EastLanternProgress,amberQuest?:AmberQuest){
  const obs=validateObservation(observation);
  let n=questCoins(quest)+mechanicCoins(mechanic)+(validateTrial(trial)?TRIAL_REWARD:0)+observationCoins(obs.stage,obs.mask)+(validateCombatTrial(combatTrial)?COMBAT_TRIAL.reward:0)+northCoins(northQuest,obs.stage==='complete',northObjectiveMask(currency,combatTrial))+windCacheCoins(windCache)+(isletVanes===ISLET_VANES_SOLVED?ISLET_VANES_REWARD:0)+eastLanternCoins(eastLanterns)+amberCoins(amberQuest);
  for(let i=0;i<coinPositions.length;i++)if(currency.ground&(1<<i))n+=WORLD_TOKEN_VALUE;
  for(const p of currency.spirits)if(p?.taken)n+=SPIRIT_TOKEN_VALUE;
  return n;
}
// All current IDs fit the existing positive 31-bit crystal ledger. If
// future island design exceeds 31 slots, migrate to segmented masks.
export function validateCollected(raw:unknown){
  const mask=2**Math.min(31,crystalPositions.length)-1;
  return typeof raw==='number'&&Number.isSafeInteger(raw)&&raw>=0&&raw<=0x7fffffff?raw&mask:0;
}
export function encodeProgress(progress:Progress){return JSON.stringify({v:progress.amberQuest!==undefined||progress.eastLanterns!==undefined||progress.observation!==undefined||progress.combatTrial!==undefined||progress.northQuest!==undefined||progress.windCache!==undefined||progress.isletVanes!==undefined||progress.trialBestTenths!==undefined?9:progress.trial!==undefined?8:progress.puzzle!==undefined?7:progress.collected!==undefined?6:progress.mechanic!==undefined?5:progress.station!==undefined?4:progress.main?3:2,keeper:progress.keeper,currency:progress.currency,...(progress.main?{main:progress.main}:{}),...(progress.station!==undefined?{station:progress.station}:{}),...(progress.mechanic!==undefined?{mechanic:progress.mechanic}:{}),...(progress.collected!==undefined?{collected:validateCollected(progress.collected)}:{}),...(progress.puzzle!==undefined?{puzzle:validatePuzzle(progress.puzzle)}:{}),...(progress.trial!==undefined?{trial:validateTrial(progress.trial)}:{}),...(progress.trialBestTenths!==undefined?{trialBestTenths:validateTrialBest(progress.trialBestTenths,validateTrial(progress.trial))}:{}),...(progress.observation!==undefined?{observation:validateObservation(progress.observation)}:{}),...(progress.combatTrial!==undefined?{combatTrial:validateCombatTrial(progress.combatTrial)}:{}),...(progress.northQuest!==undefined?{northQuest:validateNorthQuest(progress.northQuest,validateObservation(progress.observation).stage==='complete',northObjectiveMask(progress.currency,validateCombatTrial(progress.combatTrial)))}:{}),...(progress.windCache!==undefined?{windCache:validateWindCache(progress.windCache)}:{}),...(progress.isletVanes!==undefined?{isletVanes:validateVanes(progress.isletVanes,validateMain(progress.main).complete)}:{}),...(progress.eastLanterns!==undefined?{eastLanterns:validateEastLanterns(progress.eastLanterns)}:{}),...(progress.amberQuest!==undefined?{amberQuest:validateAmberQuest(progress.amberQuest)}:{})});}
export function decodeProgress(raw:string|null):Progress{
  const fallback:Progress={keeper:decodeQuest(raw),currency:freshCurrency()};
  try{
    const state=JSON.parse(raw??'null');
    if(state?.v!==2&&state?.v!==3&&state?.v!==4&&state?.v!==5&&state?.v!==6&&state?.v!==7&&state?.v!==8&&state?.v!==9)return fallback;
    // Reuse the old validated enum decoder; malformed coin fields cannot
    // erase a valid legacy keeper reward or create a synthetic balance.
    const keeper=decodeQuest(JSON.stringify({v:1,keeper:state.keeper}));
    const entry=state.currency,ground=Number.isInteger(entry?.ground)&&entry.ground>=0&&entry.ground<=worldMask?entry.ground:0;
    const spirits=enemySpawns.map((_,i)=>{
      const p=Array.isArray(entry?.spirits)?entry.spirits[i]:null;
      if(!p||typeof p.taken!=='boolean'||typeof p.x!=='number'||typeof p.z!=='number'||!validDrop(p.x,p.z))return null;
      return {x:p.x,z:p.z,taken:p.taken};
    });
    const observation=validateObservation(state.observation),combatTrial=validateCombatTrial(state.combatTrial);
    return {keeper,currency:{ground,spirits},...(state.v>=3?{main:validateMain(state.main)}:{}),...(state.v>=4?{station:state.station===true}:{}),...(state.v>=5?{mechanic:validateMechanic(state.mechanic,state.station===true)}:{}),...(state.v>=6?{collected:validateCollected(state.collected)}:{}),...(state.v>=7?{puzzle:validatePuzzle(state.puzzle)}:{}),...(state.v>=8?{trial:validateTrial(state.trial)}:{}),...(state.v===9&&state.trialBestTenths!==undefined?{trialBestTenths:validateTrialBest(state.trialBestTenths,validateTrial(state.trial))}:{}),...(state.v>=9?{observation}:{}),...(state.v===9&&state.combatTrial!==undefined?{combatTrial}:{}),...(state.v===9&&state.northQuest!==undefined?{northQuest:validateNorthQuest(state.northQuest,observation.stage==='complete',northObjectiveMask({spirits},combatTrial))}:{}),...(state.v===9&&state.windCache!==undefined?{windCache:validateWindCache(state.windCache)}:{}),...(state.v===9&&state.isletVanes!==undefined?{isletVanes:validateVanes(state.isletVanes,validateMain(state.main).complete)}:{}),...(state.v===9&&state.eastLanterns!==undefined?{eastLanterns:validateEastLanterns(state.eastLanterns)}:{}),...(state.v===9&&state.amberQuest!==undefined?{amberQuest:validateAmberQuest(state.amberQuest)}:{})};
  }catch{return fallback;}
}
// Single reusable gold medallion mesh. At most a few nearby tokens are drawn
// via the shared buffer and ordinary world shading; no emissive post pass.
export function coinMesh(){
  const m=new Mesh();
  m.tube([0,0,-.045],[0,0,.045],.235,.235,0xb67c27,12,0x80561c);
  for(const s of [-1,1]){
    const center:[number,number,number]=[0,0,s*.055];
    for(let i=0;i<12;i++){
      const a=i/12*TAU,b=(i+1)/12*TAU;
      const p=(r:number,t:number,d:number):[number,number,number]=>[Math.cos(t)*r,Math.sin(t)*r,d*s];
      m.quad(p(.235,a,.045),p(.235,b,.045),p(.191,b,.061),p(.191,a,.061),0xffcf59,0xffe994);
      m.tri(p(.191,a,.061),p(.191,b,.061),center,0xe9aa36,0xf5c751,0xffd66a);
    }
    const z=s*.067;
    m.quad([0,.138,z],[-.077,0,z],[0,-.138,z],[.077,0,z],0xffeda1,0xfff8cf);
  }
  return m;
}
