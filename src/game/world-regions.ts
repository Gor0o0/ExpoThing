import {eastCoastLinks,eastMeadowTrail,cascadeViewTrail,tidalNorthTrail, northMoorBounds,northMoorDry,northMoorTrail,northMoorReturn,northMoorRiseTrail,northMoorRiseReturn,amberCrestTrail,amberCrestReturn,amberRidgeTrail,amberCampTrail,westValleyBounds,westValleyDry,westValleyTrail,westValleyLoop,northTerraceBounds,northTerraceDry,northTerraceTrail,northTerraceLoop,northTerraceWestShelfTrail,eastRangeBounds,eastRangeDry,eastRangeTrail,eastRangeLoop,oceanIslet,radius,satelliteBounds,satelliteDry,travelIslet,travelIsletBounds,travelIsletDry} from './island';

// Geographic region IDs are independent of persistence and legacy portal
// travel zones. Connected land and glide islands share the live world;
// crossing their boundary does not change saves, quests or enemy state.
export type TravelZone='mainland'|'islet';
type Point={x:number;z:number};
type Bounds={minX:number;maxX:number;minZ:number;maxZ:number};
type RegionCoast={kind:'radial'}|{kind:'ellipse';center:Point;rx:number;rz:number;outer:number}|{kind:'sections';sample:Bounds};
export type WorldRegion={
  id:string;name:string;label:Point;fullMapLabel?:Point;zone:TravelZone;
  // A map envelope encloses the region's visible land, not air movement.
  mapBounds:Bounds;contains:(x:number,z:number)=>boolean;dry:(x:number,z:number)=>boolean;
  geography:(x:number,z:number)=>boolean;coast:RegionCoast;
  trails?:readonly (readonly (readonly number[])[])[];
  minimap?:Point&{scale:number};
};
export const WORLD_REGIONS=[
  {id:'wind-island',name:'Остров ветров',label:{x:-14,z:36},zone:'mainland',
    mapBounds:{minX:-54,maxX:54,minZ:-54,maxZ:54},contains:(x,z)=>radius(x,z)<52,dry:(x,z)=>radius(x,z)<46,
    geography:(x,z)=>radius(x,z)<52,coast:{kind:'radial'},trails:[eastMeadowTrail,cascadeViewTrail,tidalNorthTrail,...eastCoastLinks]},
  {id:'west-valley',name:'Янтарная долина',label:{x:-70,z:-28.5},fullMapLabel:{x:-70,z:-28.5},zone:'mainland',
    mapBounds:{minX:-88,maxX:-43,minZ:-34,maxZ:9},contains:westValleyBounds,dry:westValleyDry,
    geography:(x,z)=>x<=-49&&westValleyBounds(x,z),
    coast:{kind:'sections',sample:{minX:-89.5,maxX:-43.0,minZ:-34,maxZ:9.3}},
    trails:[westValleyTrail,westValleyLoop,amberCampTrail,amberCrestTrail,amberCrestReturn,amberRidgeTrail],minimap:{x:-67.5,z:-13.5,scale:1.85}},
  {id:'east-range',name:'Восточное нагорье',label:{x:58,z:-34.5},fullMapLabel:{x:30,z:-34.5},zone:'mainland',
    mapBounds:{minX:41,maxX:68,minZ:-38,maxZ:-12},contains:eastRangeBounds,dry:eastRangeDry,
    geography:(x,z)=>x>=49&&(eastRangeBounds(x,z)||northTerraceBounds(x,z)),
    coast:{kind:'sections',sample:{minX:41.40,maxX:70.15,minZ:-37.15,maxZ:-12.65}},
    trails:[eastRangeTrail,eastRangeLoop],minimap:{x:58,z:-25,scale:3.1}},
  {id:'north-terraces',name:'Каменные террасы',label:{x:46.5,z:-51},fullMapLabel:{x:30,z:-45.5},zone:'mainland',
    mapBounds:{minX:51,maxX:68,minZ:-54,maxZ:-31.4},contains:northTerraceBounds,dry:northTerraceDry,
    geography:(x,z)=>z<=-37.5&&northTerraceBounds(x,z),
    coast:{kind:'sections',sample:{minX:50.5,maxX:70.5,minZ:-54.25,maxZ:-31.4}},
    trails:[northTerraceTrail,northTerraceLoop,northTerraceWestShelfTrail],minimap:{x:61,z:-43.6,scale:3.3}},
  {id:'north-moor',name:'Северная пустошь',label:{x:-29,z:-62},fullMapLabel:{x:-29,z:-64},zone:'mainland',
    mapBounds:{minX:-41,maxX:-15,minZ:-68,maxZ:-38.25},contains:northMoorBounds,dry:northMoorDry,
    geography:(x,z)=>z<=-45.5&&northMoorBounds(x,z),
    coast:{kind:'sections',sample:{minX:-41,maxX:-15,minZ:-68.3,maxZ:-38.25}},
    trails:[northMoorTrail,northMoorReturn,northMoorRiseTrail,northMoorRiseReturn],minimap:{x:-28,z:-53,scale:2.45}},
  {id:'east-islet',name:'Восточный островок',label:{x:59.5,z:12},fullMapLabel:{x:55,z:13},zone:'mainland',
    mapBounds:{minX:54,maxX:67,minZ:-1,maxZ:11},contains:satelliteBounds,dry:satelliteDry,
    geography:(x,z)=>x>=55&&satelliteBounds(x,z),
    coast:{kind:'ellipse',center:oceanIslet,rx:oceanIslet.rx,rz:oceanIslet.rz,outer:1.15}},
  {id:'south-islet',name:'Южный островок',label:{x:10,z:62},fullMapLabel:{x:0,z:53.5},zone:'islet',
    mapBounds:{minX:-12.1,maxX:12.1,minZ:54,maxZ:68},contains:travelIsletBounds,dry:travelIsletDry,
    geography:travelIsletBounds,coast:{kind:'sections',sample:{minX:-12.1,maxX:12.1,minZ:54,maxZ:68}},
    minimap:{x:travelIslet.x,z:travelIslet.z,scale:3.8}},
] as const satisfies readonly WorldRegion[];
export function regionForPosition(zone:TravelZone,x:number,z:number):WorldRegion{
  const regions=WORLD_REGIONS.filter(r=>r.zone===zone);
  return regions.slice().reverse().find(r=>r.geography(x,z))??regions[0];
}
export const regionById=(id:string):WorldRegion|undefined=>WORLD_REGIONS.find(r=>r.id===id);
export const worldContains=(zone:TravelZone,x:number,z:number)=>WORLD_REGIONS.some(r=>r.zone===zone&&r.contains(x,z));
export const worldDryGround=(zone:TravelZone,x:number,z:number)=>WORLD_REGIONS.some(r=>r.zone===zone&&r.dry(x,z));
// Expand the square map envelope as regions appear; center the shorter
// axis instead of dumping the extra sea margin at one arbitrary edge.
export function worldMapEnvelope(regions:readonly Pick<WorldRegion,'mapBounds'>[]){
  const minX=Math.min(...regions.map(r=>r.mapBounds.minX))-2,minZ=Math.min(...regions.map(r=>r.mapBounds.minZ))-2;
  const maxX=Math.max(...regions.map(r=>r.mapBounds.maxX))+2,maxZ=Math.max(...regions.map(r=>r.mapBounds.maxZ))+2;
  const width=maxX-minX,depth=maxZ-minZ,extent=Math.max(width,depth);
  return {minX:minX-(extent-width)/2,minZ:minZ-(extent-depth)/2,extent};
}
export const WORLD_MAP=worldMapEnvelope(WORLD_REGIONS);
