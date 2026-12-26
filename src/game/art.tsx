import {AMBER_CAMP,AMBER_SATCHEL,type AmberQuest} from './amber-camp';
import {TERRACE_WIND_ROUTES} from './terrace-wind';
import {EAST_LANTERNS,type EastLanternProgress} from './east-lanterns';
import {ISLET_VANES,vaneHeading,vaneAligned} from './islet-vanes';
import { WIND_CACHE_START,WIND_CACHE_RING,type WindCacheProgress } from './wind-cache';
import { NORTH_SENTRY,NORTH_TRIAL,type NorthQuest } from './northern-watch';
import { COMBAT_TRIAL } from './combat-trial';
import Svg, { Circle, Path, G, Ellipse, Defs, ClipPath } from 'react-native-svg';
import { westValleyTrees, northTerraceStones, eastRangeTrees, crystalPositions, platforms, houses, trees, pathX, windStation, satelliteLift, puzzleMechanisms, traversalTrial, trialCheckpoints, hubTravelGate, isletTravelGate, travelCrystal, travelTrees } from './island';
import type { EnemyMarker } from './minimap';
import { mapX,mapY,westValleyCoastPath,westValleyTrailPath,coastPath,northTerraceCoastPath,northTerraceTrailPath,eastRangeCoastPath, eastRangeTrailPath, satelliteCoastPath, travelCoastPath, crystalPublic } from './exploration-map';
import {regionForPosition} from './world-regions';
import { KEEPER, type KeeperQuest } from './quest';
import { MECHANIC, type MechanicQuest } from './mechanic';
import { LEIA, type ObservationQuest } from './observation';
import { travelCrystalBit, type TravelZone } from './travel';
import { MAIN_CRYSTALS, MAIN_SHRINE, mainReady } from './objective';

const route = Array.from(
  { length: 97 },
  (_, i) => (i ? 'L' : 'M') + (52 + pathX(i - 48)) + ' ' + (4 + i),
).join(' ');
export function MapArt({
  x,
  z,
  yaw,
  collected,
  enemyMarkers,
  keeperQuest='offered',mainComplete=false,stationActive=false,mechanicQuest='offered',puzzleMask=0,trialActive=false,trialNext=-1,trialCompleted=false,combatTrialCompleted=false,combatTrialActive=false,observationQuest='offered',northQuest,northMask=0,windCacheProgress='hidden',windCacheActive=false,isletVanes=0,eastLanterns={seen:0,lit:0},amberQuest='hidden',travelZone='mainland',
}: {
  x: number;
  z: number;
  yaw: number;
  collected: number;
  enemyMarkers:readonly EnemyMarker[];
  keeperQuest?:KeeperQuest;mainComplete?:boolean;stationActive?:boolean;mechanicQuest?:MechanicQuest;puzzleMask?:number;trialActive?:boolean;trialNext?:number;trialCompleted?:boolean;combatTrialCompleted?:boolean;combatTrialActive?:boolean;observationQuest?:ObservationQuest;northQuest?:NorthQuest;northMask?:number;windCacheProgress?:WindCacheProgress;windCacheActive?:boolean;isletVanes?:number;eastLanterns?:EastLanternProgress;amberQuest?:AmberQuest;travelZone?:TravelZone;
}) {
  // The new shore is small and near the edge of the full map. Use the
  // same genuine coastline locally so the player/exit never run out of
  // the circular minimap; opening the map still shows the entire world.
  const region=regionForPosition(travelZone,x,z);
  const local=region.minimap;
  if(travelZone==='islet'&&local){
    const X=(a:number)=>52+(a-local.x)*local.scale,Z=(b:number)=>52+(b-local.z)*local.scale;
    return <Svg width="100%" height="100%" viewBox="0 0 104 104">
      <Circle cx="52" cy="52" r="51" fill="#438fb7" stroke="#fff4cc" strokeWidth="2"/>
      <Circle cx="52" cy="52" r="48.5" fill="#6ecfd2"/>
      <Path d={travelCoastPath} transform={`translate(52 52) scale(${local.scale}) translate(${-mapX(local.x)} ${-mapY(local.z)})`} fill="#aad471" stroke="#ffe0a6" strokeWidth=".52"/>
      <Path d={`M${X(isletTravelGate.x)} ${Z(isletTravelGate.z)}L${X(travelCrystal.x)} ${Z(travelCrystal.z)}`} fill="none" stroke="#fff3bc" strokeWidth="2.1" strokeLinecap="round"/>
      {travelTrees.map((p,i)=><Circle key={'travel-tree-'+i} cx={X(p.x)} cy={Z(p.z)} r="3" fill="#499d67"/>)}
      <G transform={`translate(${X(isletTravelGate.x)} ${Z(isletTravelGate.z)})`}><Circle r="4.3" fill="#d8fbef" stroke="#fff6d8" strokeWidth="1.1"/><Path d="M-1.8 2V-.25A1.8 1.8 0 0 1 1.8 -.25V2" fill="none" stroke="#246372" strokeWidth="1"/></G>
      {mainComplete&&!(collected&travelCrystalBit)?<Path d={`M${X(travelCrystal.x)} ${Z(travelCrystal.z)-3.4}l2.8 3.4-2.8 3.4-2.8-3.4Z`} fill="#13caff" stroke="#fff" strokeWidth="1.1"/>:null}
      {mainComplete&&ISLET_VANES.map((p,i)=><G key={'islet-vane-'+i} id={'minimap-islet-vane-'+i} transform={`translate(${X(p.x)} ${Z(p.z)}) rotate(${vaneHeading(isletVanes,i)*90})`}><Circle r="4.3" fill={vaneAligned(isletVanes,i)?'#76c489':'#e9bc65'} stroke="#fff9dc" strokeWidth="1"/><Path d="M0 -3L2 0H.8V2.6H-.8V0H-2Z" fill="#315e65"/></G>)}
      <G id="minimap-travel-player" transform={`translate(${X(x)} ${Z(z)}) rotate(${yaw*180/Math.PI})`}><Path d="M0 -7L5 4 0 2 -5 4Z" fill="#223759" stroke="white" strokeWidth="1.7" strokeLinejoin="round"/></G>
    </Svg>;
  }
  if(region.id==='west-valley'&&local){
    const X=(a:number)=>52+(a-local.x)*local.scale,Z=(b:number)=>52+(b-local.z)*local.scale;
    const transform=`translate(52 52) scale(${local.scale}) translate(${-mapX(local.x)} ${-mapY(local.z)})`;
    return <Svg width="100%" height="100%" viewBox="0 0 104 104">
      <Circle cx="52" cy="52" r="51" fill="#438fb7" stroke="#fff4cc" strokeWidth="2"/>
      <Circle cx="52" cy="52" r="48.5" fill="#6ecfd2"/>
      <Defs><ClipPath id="west-region-mask"><Circle cx="52" cy="52" r="48.5"/></ClipPath></Defs>
      <G clipPath="url(#west-region-mask)">
        <Path d={coastPath} transform={transform} fill="#aad471" stroke="#ffe0a6" strokeWidth=".65"/>
        <Path d={westValleyCoastPath} transform={transform} fill="#b9c77c" stroke="#ffe0a6" strokeWidth=".65"/>
        <Path d={westValleyTrailPath} transform={transform} fill="none" stroke="#fff3bc" strokeWidth=".65" strokeLinecap="round"/>
        {westValleyTrees.map((p,i)=><Circle key={'west-tree-'+i} cx={X(p.x)} cy={Z(p.z)} r="2" fill="#c6a755"/>)}
        {amberQuest!=='hidden'?<G id="minimap-amber-camp" transform={`translate(${X(AMBER_CAMP.x)} ${Z(AMBER_CAMP.z)})`}><Circle r="3.3" fill={amberQuest==='complete'?'#76c489':'#ffe6a4'} stroke="#fff9dc" strokeWidth=".8"/><Path d="M-1.6 1.4L0 -1.8 1.6 1.4Z" fill="#795539"/></G>:null}
        {amberQuest==='seeking'?<G id="minimap-amber-satchel" transform={`translate(${X(AMBER_SATCHEL.x)} ${Z(AMBER_SATCHEL.z)})`}><Circle r="3.3" fill="#ffe6a4" stroke="#fff9dc" strokeWidth=".8"/><Path d="M-1.6 -.8H1.6V1.6H-1.6Z M-.8 -.8V-1.7H.8V-.8" stroke="#795539" fill="#795539" strokeWidth=".6"/></G>:null}
        <G id="minimap-west-valley-player" transform={`translate(${X(x)} ${Z(z)}) rotate(${yaw*180/Math.PI})`}><Path d="M0 -7L5 4 0 2 -5 4Z" fill="#223759" stroke="white" strokeWidth="1.7" strokeLinejoin="round"/></G>
      </G>
      <Path d="M52 0L56 8 52 6 48 8Z" fill="#fff5c9"/>
    </Svg>;
  }
  // Keep the new connected region's player within the round local map
  // instead of squeezing the old mainland scale past its former edge.
  if((region.id==='east-range'||region.id==='north-terraces')&&local){
    const X=(a:number)=>52+(a-local.x)*local.scale,Z=(b:number)=>52+(b-local.z)*local.scale;
    const transform=`translate(52 52) scale(${local.scale}) translate(${-mapX(local.x)} ${-mapY(local.z)})`;
    return <Svg width="100%" height="100%" viewBox="0 0 104 104">
      <Circle cx="52" cy="52" r="51" fill="#438fb7" stroke="#fff4cc" strokeWidth="2"/>
      <Circle cx="52" cy="52" r="48.5" fill="#6ecfd2"/>
      <Defs><ClipPath id="local-region-mask"><Circle cx="52" cy="52" r="48.5"/></ClipPath></Defs>
      <G clipPath="url(#local-region-mask)">
      <Path d={eastRangeCoastPath} transform={transform} fill="#aad471" stroke="#ffe0a6" strokeWidth=".65"/>
      <Path d={northTerraceCoastPath} transform={transform} fill="#b9bd87" stroke="#ffe0a6" strokeWidth=".65"/>
      <Path d={eastRangeTrailPath} transform={transform} fill="none" stroke="#fff3bc" strokeWidth=".65" strokeLinecap="round"/>
      <Path d={northTerraceTrailPath} transform={transform} fill="none" stroke="#fff3bc" strokeWidth=".65" strokeLinecap="round"/>
      {northTerraceStones.filter(p=>Math.hypot(X(p.x)-52,Z(p.z)-52)<44).map((p,i)=><Circle key={'terrace-rock-'+i} cx={X(p.x)} cy={Z(p.z)} r="1.8" fill="#809796"/>)}
      {eastRangeTrees.map((p,i)=><Circle key={'east-tree-'+i} cx={X(p.x)} cy={Z(p.z)} r="2.1" fill="#499d67"/>)}
      {TERRACE_WIND_ROUTES.map(p=><G key={p.id} id={'minimap-'+p.id} transform={`translate(${X(p.x)} ${Z(p.z)})`}><Circle r="3.4" fill="#9ee3d6" stroke="#fff9dc" strokeWidth=".8"/><Path d="M-1.1 1.5V-.2L0 -1.7 1.1 -.2V1.5M-.6 .4L0 -.4 .6 .4" fill="none" stroke="#286c76" strokeWidth=".75" strokeLinecap="round"/></G>)}
      {EAST_LANTERNS.map((p,i)=>eastLanterns.seen&(1<<i)?<G key={'east-lantern-'+i} id={'minimap-east-lantern-'+i} transform={`translate(${X(p.x)} ${Z(p.z)})`}><Circle r="3.2" fill={eastLanterns.lit&(1<<i)?'#76c489':'#ffe6a4'} stroke="#fff9dc" strokeWidth=".8"/><Path d="M0 -2L1.2 .3 0 1.5 -1.2 .3Z" fill="#286c76"/></G>:null)}
      <G id={region.id==='north-terraces'?'minimap-north-terraces-player':'minimap-east-range-player'} transform={`translate(${X(x)} ${Z(z)}) rotate(${yaw*180/Math.PI})`}><Path d="M0 -7L5 4 0 2 -5 4Z" fill="#223759" stroke="white" strokeWidth="1.7" strokeLinejoin="round"/></G>
      </G>
      <Path d="M52 0L56 8 52 6 48 8Z" fill="#fff5c9"/>
    </Svg>;
  }
  return (
    <Svg width="100%" height="100%" viewBox="0 0 104 104">
      <Circle cx="52" cy="52" r="51" fill="#438fb7" stroke="#fff4cc" strokeWidth="2" />
      <Circle cx="52" cy="52" r="48.5" fill="#6ecfd2" />
      <G scale={0.72} origin="52,52">
      <G transform="translate(-7.5 0)">
        <Path
          d="M48 2Q65 -1 74 9Q93 16 93 29Q108 47 99 61L98 72 83 88Q67 105 53 101L28 96Q14 91 8 73Q-1 67 5 45L9 25 24 11Z"
          fill="#aad471"
          stroke="#ffe0a6"
          strokeWidth="4"
        />
        <Path d={northTerraceCoastPath} transform={`translate(${52-mapX(0)} ${52-mapY(0)})`} fill="#b9bd87" stroke="#ffe0a6" strokeWidth="1.5"/>
        <Path d={eastRangeCoastPath} transform={`translate(${52-mapX(0)} ${52-mapY(0)})`} fill="#aad471" stroke="#ffe0a6" strokeWidth="1.5"/>
        <Path d={satelliteCoastPath} transform={`translate(${52-mapX(0)} ${52-mapY(0)})`} fill="#aad471" stroke="#ffe0a6" strokeWidth="2"/>
        <Path d={travelCoastPath} transform={`translate(${52-mapX(0)} ${52-mapY(0)})`} fill="#aad471" stroke="#ffe0a6" strokeWidth="1.5"/>
        <Circle cx={satelliteLift.x+52} cy={satelliteLift.z+52} r="1.7" fill="#baf3dd" stroke="#fff4cc" strokeWidth=".65"/>
        <Path d="M18 45Q14 28 35 23L40 42 32 67 18 63ZM64 20L78 21 87 36 76 48 59 40Z" fill="#7ebf72" />
        <Path d={route} fill="none" stroke="#fff3bc" strokeWidth="2.7" />
        {trees.map(([a, b], i) => (
          <Circle key={i} cx={a + 52} cy={b + 52} r="2.45" fill="#499d67" />
        ))}
        {houses.map(([a, b], i) => (
          <Circle key={i} cx={a + 52} cy={b + 52} r="2.25" fill="#b07546" />
        ))}
        {platforms.map((p,i)=><Circle key={i} cx={p.x+52} cy={p.z+52} r="2.8" fill="#c4fcdf" stroke="#396b85" strokeWidth="1"/>)}
        {crystalPositions.map(({x:a,z:b}, i) =>
          collected & (1 << i) || !crystalPublic(i,puzzleMask,mainComplete) ? null : (
            <Path
              key={i}
              d={`M${a + 52} ${b + 49}l2.4 3-2.4 3-2.4-3Z`}
              fill={keeperQuest==='seeking'&&i===KEEPER.crystal?'#ffcf6a':MAIN_CRYSTALS.some(id=>id===i)?'#418bff':'#13caff'}
              stroke={MAIN_CRYSTALS.some(id=>id===i)?'#0b476c':'#fff'}
              strokeWidth="1.25"
            />
          ),
        )}
        <G transform={`translate(${52+KEEPER.x} ${52+KEEPER.z})`}>
          <Circle r="3" fill={keeperQuest==='complete'?'#75ad88':'#c9982c'} stroke="#fff9e0" strokeWidth="1"/>
          <Path d="M0 -1.7L0 .2M0 1.5L0 1.7" stroke="#fff" strokeWidth="1.2" strokeLinecap="round"/>
        </G>
        <G transform={`translate(${52+MAIN_SHRINE.x} ${52+MAIN_SHRINE.z})`}>
          <Path d="M0 -4L4 0 0 4 -4 0Z" fill={mainComplete?'#76c489':mainReady(collected)?'#e0f9ff':'#326090'} stroke="#e9ffff" strokeWidth="1.4"/>
        </G>
        <G transform={`translate(${52+windStation.x} ${52+windStation.z})`}>
          <Circle r="3.4" fill={stationActive?'#76c489':'#b99b63'} stroke="#e9ffff" strokeWidth="1"/>
          <Path d="M-1.6 -1.6L1.6 1.6M-1.6 1.6L1.6 -1.6" stroke="#fff" strokeWidth="1.3" strokeLinecap="round"/>
        </G>
        <G transform={`translate(${52+MECHANIC.x} ${52+MECHANIC.z})`}>
          <Circle r="3" fill={mechanicQuest==='complete'?'#75ad88':'#c9982c'} stroke="#fff9e0" strokeWidth="1"/>
          <Path d="M0 -1.7L0 .2M0 1.5L0 1.7" stroke="#fff" strokeWidth="1.2" strokeLinecap="round"/>
        </G>
        <G transform={`translate(${52+LEIA.x} ${52+LEIA.z})`}>
          <Circle r="2.5" fill={observationQuest==='complete'?(northQuest==='offered'||northQuest==='return'?'#fff5c8':northQuest==='seeking'?'#c9982c':'#75ad88'):observationQuest==='return'?'#fff5c8':'#c9982c'} stroke="#fff9e0" strokeWidth=".7"/>
          <Path d="M-1.15 1.05L0 -1.30 1.15 1.05" stroke="#fff" fill="none" strokeWidth=".75" strokeLinecap="round"/>
        </G>
        {puzzleMechanisms.map((p,i)=><G key={'puzzle-'+i} transform={`translate(${52+p.x} ${52+p.z})`}>
          <Circle r="1.85" fill={puzzleMask&(1<<i)?'#76c489':'#709fa3'} stroke="#fff6d8" strokeWidth=".65"/>
          <Path d="M0 -1.1L.44 -.35 1.1 0 .44 .35 0 1.1 -.44 .35 -1.1 0 -.44 -.35Z" fill="#f1e7bf"/>
        </G>)}
        <G transform={`translate(${52+traversalTrial.x} ${52+traversalTrial.z})`}>
          <Circle r="1.9" fill={trialCompleted?'#76c489':'#d2b87d'} stroke="#fff6d8" strokeWidth=".65"/>
          <Path d="M-.65 1.1V-1.05M-.65 -1.05L.95 -.65 -.65 -.15" fill="none" stroke="#315e65" strokeWidth=".55" strokeLinecap="round"/>
        </G>
        <G id="minimap-combat-trial" transform={`translate(${52+COMBAT_TRIAL.startX} ${52+COMBAT_TRIAL.startZ})`}>
          <Circle r="2.3" fill={combatTrialActive||observationQuest==='complete'&&northQuest==='seeking'&&!(northMask&NORTH_TRIAL)?'#ffde99':combatTrialCompleted?'#76c489':'#d89b67'} stroke="#fff6d8" strokeWidth=".65"/>
          <Path d="M-1.15 -1.15L1.15 1.15M1.15 -1.15L-1.15 1.15" stroke="#573d49" strokeWidth=".65" strokeLinecap="round"/>
        </G>
        {trialActive&&trialCheckpoints[trialNext]?<Circle cx={52+trialCheckpoints[trialNext].x} cy={52+trialCheckpoints[trialNext].z} r="2.25" fill="#ffe5a0" stroke="#437f80" strokeWidth=".7"/>:null}
        {[hubTravelGate,...(mainComplete?[isletTravelGate]:[])].map((p,i)=><G key={'travel-'+i} transform={`translate(${52+p.x} ${52+p.z})`}>
          <Circle r="2.05" fill={mainComplete?'#d8fbef':'#8fa6a1'} stroke="#fff6d8" strokeWidth=".65"/>
          <Path d="M-1 1V-.18A1 1 0 0 1 1 -.18V1" fill="none" stroke="#246372" strokeWidth=".55" strokeLinecap="round"/>
        </G>)}
        {windCacheProgress!=='hidden'?<G id="minimap-wind-cache" transform={`translate(${52+WIND_CACHE_START.x} ${52+WIND_CACHE_START.z})`}>
          <Circle r="2.2" fill={windCacheProgress==='complete'?'#76c489':windCacheActive?'#ffde99':'#63a9aa'} stroke="#fff6d8" strokeWidth=".65"/>
          <Path d="M-1.1 .6Q-.4 -1.45 1.1 -.5M-.7 .95Q0 -.2 1 .55" stroke="#1b5b67" strokeWidth=".55" fill="none" strokeLinecap="round"/>
        </G>:null}
        {windCacheActive&&windCacheProgress!=='complete'?<G id="minimap-wind-cache-target" transform={`translate(${52+WIND_CACHE_RING.x} ${52+WIND_CACHE_RING.z})`}>
          <Circle r="2.6" fill="none" stroke="#fff4b8" strokeWidth=".75"/><Circle r="1.0" fill="#6ce2dc" stroke="#effffb" strokeWidth=".5"/>
        </G>:null}
        {enemyMarkers.map(e=>(
          <G key={'spirit-'+e.id} transform={`translate(${52+e.x} ${52+e.z})`}>
            {e.kind==='sentry'?<G><Circle r="3.3" fill={observationQuest==='complete'&&northQuest==='seeking'&&!(northMask&NORTH_SENTRY)?'#ffde99':'#438d78'} stroke="#ffe8bb" strokeWidth="1.1"/><Path d="M0 -2L1.8 0 0 2 -1.8 0Z" fill="#c4f4cf" stroke="#325f66" strokeWidth=".55"/></G>:<G><Circle r="3.3" fill="#61327b" stroke="#f8e9ff" strokeWidth="1.25"/><Circle r="1.75" fill="#bd72ff"/></G>}
          </G>
        ))}
        <G id="minimap-player" transform={`translate(${52 + x} ${52 + z}) rotate(${(yaw * 180) / Math.PI})`}>
          <Path
            d="M0 -10 L7 6 0 3 -7 6Z"
            fill="#223759"
            stroke="white"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </G>
      </G>
      </G>
      <Path d="M52 0L56 8 52 6 48 8Z" fill="#fff5c9" />
    </Svg>
  );
}
export function Portrait({ index }: { index: number }) {
  const dark = index ? '#7364b4' : '#ae3536',
    hair = index ? '#dceaff' : '#ffa74b';
  return (
    <Svg width="100%" height="100%" viewBox="0 0 60 60">
      <Circle
        cx="30"
        cy="30"
        r="29"
        fill={index ? '#8272c3' : '#ec7852'}
        stroke="#fff4d5"
        strokeWidth="2"
      />
      <Circle cx="30" cy="31" r="21" fill={dark} />
      <Path d="M15 52Q30 34 45 52Q30 63 15 52" fill={index ? '#30c9c4' : '#f84742'} />
      {index ? (
        <G fill={hair} stroke={dark} strokeWidth="1.5">
          <Ellipse cx="21" cy="13" rx="5" ry="12" />
          <Ellipse cx="39" cy="13" rx="5" ry="12" />
        </G>
      ) : (
        <Path d="M11 24L13 5 27 16H33L47 5 49 24" fill="#ffdb9c" stroke="#723249" strokeWidth="3" />
      )}
      <Ellipse cx="30" cy="33" rx="17.5" ry="15" fill="#ffdfc5" />
      <Path
        d="M11 43Q3 14 29 12Q55 13 49 43L42 26 34 31 35 24 23 30 25 24 16 29Z"
        fill={hair}
        stroke={dark}
        strokeWidth="1"
      />
      {[23, 37].map((x) => (
        <G key={x}>
          <Ellipse cx={x} cy="35" rx="2.9" ry="4.3" fill="#392c48" />
          <Circle cx={x - 0.5} cy="33" r="1" fill="#fff" />
        </G>
      ))}
      <Path d="M28 41Q30 43 32 41" stroke="#a64747" fill="none" />
      <Path d="M43 14L45 19 50 21 45 23 43 28 41 23 36 21 41 19Z" fill="#ffef96" />
    </Svg>
  );
}
export function Gem() {
  return (
    <Svg width={23} height={26} viewBox="0 0 24 28">
      <Path d="M12 1L22 12 12 27 2 12Z" stroke="#fffae0" strokeWidth="1.6" fill="#26e3fe" />
      <Path d="M2 12H22L12 26Z" fill="#1584ef" />
      <Path d="M12 2L8 12 12 25 16 12Z" fill="#9cffff" />
    </Svg>
  );
}
export function ButtonIcon({ kind }: { kind: 'pause' | 'camera' | 'jump' | 'glide' | 'slide' | 'roll' | 'sprint' | 'wind' | 'attack' | 'ultimate' | 'sigil' }) {
  return (
    <Svg width="66%" height="66%" viewBox="0 0 40 40">
      {kind === 'pause' ? (
        <Path d="M12 9V31M27 9V31" stroke="#fff" strokeWidth={6} strokeLinecap="round" />
      ) : kind==='camera' ? (
        <G stroke="#fffcef" strokeWidth="2.7" fill="none" strokeLinecap="round" strokeLinejoin="round"><Path d="M29 10A14 14 0 1 0 33 25M29 4V10H23"/><Path d="M20 11L26 25 20 22 14 25Z" fill="#fffcef" strokeWidth="1.4"/></G>
      ) : kind==='ultimate' ? (
        <G stroke="#fffcef" strokeWidth="2" fill="none"><Path d="M20 2L25 20 20 36 15 20Z" fill="#e1fff5"/><Path d="M4 23Q12 10 36 20M5 30Q22 38 36 24M7 16L10 9M30 7L34 11" strokeLinecap="round"/></G>
      ) : kind==='sigil' ? (
        <G stroke="#fffcef" strokeWidth="2" fill="none" strokeLinejoin="round"><Path d="M20 2L36 20 20 38 4 20Z M20 9L29 20 20 31 11 20Z"/><Path d="M20 7V33M7 20H33" strokeWidth="1.7"/><Path d="M20 15L23 20 20 25 17 20Z" fill="#e1fff5"/></G>
      ) : kind==='glide' ? (
        <G stroke="#fffcef" strokeWidth="2" strokeLinejoin="round"><Path d="M3 16Q20 2 37 16Q29 19 20 17Q11 19 3 16Z" fill="#d5fff2"/><Path d="M5 17L16 31M35 17L24 31M20 17V31M16 31H24" fill="none" strokeLinecap="round"/></G>
      ) : kind==='roll' ? (
        <G stroke="#fffcef" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round" fill="none"><Circle cx="22" cy="12" r="3" fill="#fffcef"/><Path d="M22 17Q12 17 12 26Q19 33 28 24L21 23 17 27M5 24Q4 10 18 5M18 5L12 3M18 5L15 10M5 35H34"/></G>
      ) : kind==='slide' ? (
        <G stroke="#fffcef" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <Circle cx="24" cy="10" r="3" fill="#fffcef"/><Path d="M22 15L17 23 25 27 34 31M17 23L13 29 5 31M22 15L29 21 34 21M4 35H34M4 18H11"/>
        </G>
      ) : kind==='wind' ? (
        <Path d="M3 13H28Q39 13 34 5Q30 1 25 6M2 21H34Q41 21 36 29Q32 33 28 28M5 29H20" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" fill="none"/>
      ) : kind==='attack' ? (
        <G fill="#fff" stroke="#fff" strokeWidth="2" strokeLinejoin="round"><Path d="M7 32L29 3 35 5 33 13 13 33Z"/><Path d="M8 24L19 34M8 32L4 36" strokeWidth="4" strokeLinecap="round"/></G>
      ) : (
        <G fill="#fff" stroke="#fff" strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round">
          {kind === 'jump' ? (
            <>
              <Circle cx={23} cy={12} r={2.2} />
              <Path
                d="M13 18L18 17 24 18 32 7M22 18L17 26 8 31M17 25L26 25 29 32M6 36L12 35"
                fill="none"
              />
            </>
          ) : (
            <>
              <Circle cx={28} cy={8} r={2.2} />
              <Path
                d="M13 15L19 12 25 15 29 20 35 18M25 15L18 24 26 27 24 35M18 24L13 30 5 30"
                fill="none"
              />
              <Path d="M3 19H13M6 24H11" strokeWidth={2} />
            </>
          )}
        </G>
      )}
    </Svg>
  );
}


// Match the permanent world-space sword signs: triangle, square,
// hexagon. The state remains recognizable without color perception.
export function ShadowSigil({variant,active,reachable}:{variant:number;active:boolean;reachable:boolean}){
  const n=[3,4,6][variant],color=['#c2a6ff','#80cfff','#9affca'][variant];
  const points=Array.from({length:n},(_,i)=>{const a=i*Math.PI*2/n-Math.PI/2;return [11+8.5*Math.cos(a),11+8.5*Math.sin(a)];});
  const outline=points.map(([x,y],i)=>(i?'L':'M')+x+' '+y).join(' ')+'Z';
  return <Svg width="22" height="22" viewBox="0 0 22 22">
    <Path d={outline} fill={active?color+'44':'#26384c'} stroke={active?color:'#8b9cad'} strokeWidth={active?1.6:1} strokeDasharray={active&&!reachable?'2 2':undefined}/>
    {active?<Path d="M11 4L13 12 11 15 9 12ZM8 15H14M11 15V18" fill={color} stroke={reachable?'#f2ffff':color} strokeWidth=".8" strokeLinejoin="round"/>:null}
  </Svg>;
}
