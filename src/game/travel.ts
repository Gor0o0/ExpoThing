import { height, crystalPositions, travelCrystal, hubTravelGate, isletTravelGate } from './island';

// Prototype of two separated travel zones. The chosen destination is
// deliberately session-only; loading or normal defeat starts on mainland.
import {worldContains,worldDryGround,type TravelZone} from './world-regions';
export type {TravelZone} from './world-regions';
export const TRAVEL_COOLDOWN=.75;
export const travelCrystalIndex=crystalPositions.indexOf(travelCrystal);
export const travelCrystalBit=travelCrystalIndex>=0?1<<travelCrystalIndex:0;
export const travelCrystalUnlocked=(index:number,mainComplete:boolean)=>index!==travelCrystalIndex||mainComplete;
export const travelGate=(zone:TravelZone)=>zone==='islet'?isletTravelGate:hubTravelGate;
export function travelGateNearby(zone:TravelZone,x:number,y:number,z:number){
  const g=travelGate(zone);return Number.isFinite(x+y+z)&&Math.hypot(x-g.x,z-g.z)<=g.r&&Math.abs(y-height(x,z))<.5;
}
export function travelArrival(zone:TravelZone){
  const gate=travelGate(zone),x=gate.x,z=gate.z+(zone==='islet'?1.3:-1.3);
  return {x,z,y:height(x,z)};
}
export function travelBounds(zone:TravelZone,x:number,z:number){
  // The earlier east islet remains part of the mainland exploration area;
  // the new south island is deliberately not joined by a walkable corridor.
  return worldContains(zone,x,z);
}
export function travelDryGround(zone:TravelZone,x:number,z:number){
  return worldDryGround(zone,x,z);
}
