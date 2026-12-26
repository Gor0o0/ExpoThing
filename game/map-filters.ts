import type {MapFilter,MapFilters} from './exploration-map';

const keys:readonly MapFilter[]=['objectives','npc','crystals','spirits'];
export const ALL_MAP_CATEGORIES=15;
export function mapFiltersFromMask(mask:number):MapFilters{
  const valid=Number.isInteger(mask)&&mask>=0&&mask<=ALL_MAP_CATEGORIES?mask:ALL_MAP_CATEGORIES;
  return {objectives:!!(valid&1),npc:!!(valid&2),crystals:!!(valid&4),spirits:!!(valid&8)};
}
export function mapFilterMask(filters:MapFilters){
  return keys.reduce((mask,key,i)=>mask|(filters[key]?1<<i:0),0);
}
// Compact canonical versioned preference, not part of any world save.
// Damaged or unknown entries restore the ordinary full map safely.
export function decodeMapFilters(raw:unknown):MapFilters{
  return mapFiltersFromMask(typeof raw==='string'&&/^(?:[0-9]|1[0-5])$/.test(raw)?Number(raw):ALL_MAP_CATEGORIES);
}
export const encodeMapFilters=(filters:MapFilters)=>String(mapFilterMask(filters));
