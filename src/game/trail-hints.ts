import {height,trailSigns} from './island';

// Read the actual objects beside the trail, not a checklist or a map marker.
// Opening an inscription neither creates a quest nor changes the ledger.
export const TRAIL_HINT_RANGE=1.65;
const villageHints=[
  'К станции ведёт тропа мимо домиков. Следуй за деревянными стрелками.',
  'Иди вдоль тропы на северо-восток к следующему указателю. Станция — за холмом.',
  'Ветряная станция впереди, на востоке. К деревне ведёт та же тропа обратно.',
] as const;
export const TRAIL_HINTS:readonly {x:number;z:number;title:string;text:string}[]=[
  ...trailSigns.map((s,i)=>({x:s.x,z:s.z,title:'Деревянный указатель',text:villageHints[i]??villageHints[0]})),
  {x:-29,z:-49.5,title:'Каменный указатель',text:'На север ведёт тропа к каменному кругу. Обратно на остров можно вернуться восточной тропой.'},
];
export function trailHintNearby(x:number,y:number,z:number){
  if(!Number.isFinite(x+y+z))return -1;
  let nearest=-1,distance=TRAIL_HINT_RANGE;
  for(const [i,s] of TRAIL_HINTS.entries()){
    const d=Math.hypot(s.x-x,s.z-z);
    if(d>distance||nearest>=0&&d===distance)continue;
    const ground=height(x,z);
    if(ground<=.75||height(s.x,s.z)<=.75||Math.abs(y-ground)>.20)continue;
    nearest=i;distance=d;
  }
  return nearest;
}
