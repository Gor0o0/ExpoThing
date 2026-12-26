export type EnemyMarker={id:number;x:number;z:number;kind?:'sentry'};
type MapEnemy={x:number;z:number;hp:number;kind?:'sentry'};
// Half-unit quantization is much smaller than the map's own dot. It
// bounds SVG churn while idle, including when a nearby enemy approaches.
export function enemyMarkerSnapshot(enemies:readonly MapEnemy[]){
  const enemyMarkers:EnemyMarker[]=[];
  for(let id=0;id<enemies.length;id++){
    const e=enemies[id];
    if(e.hp<=0||!Number.isFinite(e.x)||!Number.isFinite(e.z))continue;
    enemyMarkers.push({id,x:Math.round(e.x*2)/2,z:Math.round(e.z*2)/2,...(e.kind==='sentry'?{kind:e.kind}:{})});
  }
  return {enemyMarkers,enemyMapKey:enemyMarkers.map(e=>e.id+':'+e.x+':'+e.z+(e.kind==='sentry'?':sentry':'')).join('|')};
}
