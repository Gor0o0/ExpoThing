import { useRouter } from 'expo-router';
import {TRAIL_HINTS} from '@/game/trail-hints';
import {REST_SITES} from '@/game/rest-sites';
import {AMBER_CAMP} from '@/game/amber-camp';
import {TERRACE_WIND_ROUTES} from '@/game/terrace-wind';
import {EAST_LANTERNS,EAST_LANTERN_ALL,EAST_LANTERN_REWARD,eastLanternCount} from '@/game/east-lanterns';
import {WorldActionPressable} from '@/game/WorldActionPressable';
import {restartWorld} from '@/game/restart-world';
import {villageReturnLabel} from '@/game/village-return';
import {waypointGuidance,type WaypointSelection} from '@/game/waypoint';
import {readWaypoint,saveWaypoint} from '@/game/waypoint-preference';
import {CUSTOM_WAYPOINT_ID,type CustomWaypoint} from '@/game/custom-waypoint';
import {photoAllowed,photoMove,photoTap,photoCloseStart,photoCloseMove,photoCloseRelease,DEFAULT_PHOTO_ZOOM,PHOTO_ZOOM_LEVELS,stepPhotoZoom,beginPhotoPinch,movePhotoPinch,photoPinchRemaining,type PhotoPinch,type PhotoZoom,type PhotoCamera,type PhotoContact} from '@/game/photo-mode';
import {objectivePromptTop} from '@/game/objective-hud';
import {readObjectiveHud,saveObjectiveHud} from '@/game/objective-hud-preference';
import {ISLET_VANES_SOLVED,ISLET_VANES_REWARD,vaneName,vaneAligned} from '@/game/islet-vanes';
import { WIND_CACHE_REWARD } from '@/game/wind-cache';
import { NORTH_WATCH,NORTH_SENTRY,NORTH_TRIAL,northCount } from '@/game/northern-watch';
import { LEIA,observationCount } from '@/game/observation';
import { COMBAT_TRIAL } from '@/game/combat-trial';
import { TRIAL_COUNT,TRIAL_SECONDS,TRIAL_REWARD } from '@/game/traversal-trial';
import { puzzleCount,puzzleRewardBit } from '@/game/wind-puzzle';
import { ExplorationMap } from '@/game/Map';
import { QuestJournal } from '@/game/QuestJournal';
import { ControlHelp } from '@/game/ControlHelp';
import { trackedSide, type SideTrack } from '@/game/journal';
import { readTracking, saveTracking } from '@/game/journal-preference';
import { MECHANIC } from '@/game/mechanic';
import { GLView, type ExpoWebGLRenderingContext } from 'expo-gl';
import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ComponentRef } from 'react';
import {
  Animated,
  AppState,
  BackHandler,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type GestureResponderEvent,
  type ViewProps,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ButtonIcon, Gem, MapArt, Portrait, ShadowSigil } from '@/game/art';
import { Game } from '@/game/play';
import { KEEPER } from '@/game/quest';
import { readProgress, saveProgress } from '@/game/quest-preference';
import { ULT_DURATION } from '@/game/animation';
import { ULT_HUD_MOUNT, ultimateHudOpacity } from '@/game/cinema';

import { dragCamera,beginCameraCenter,advanceCameraCenter,cameraCenterAllowed,type CameraCenter,CAMERA_SENSITIVITY_LABEL,nextCameraSensitivity,CAMERA_VERTICAL_LABEL,nextCameraVertical } from '@/game/camera-input';
import { readCameraInversion, saveCameraInversion,readCameraSensitivity,saveCameraSensitivity,readCameraVertical,saveCameraVertical } from '@/game/camera-preference';
import { PartyPanel } from '@/game/PartyPanel';
import { readParty,saveParty } from '@/game/party-preference';
import type { HeroId } from '@/game/party';
import { heroes } from '@/game/hero';
import { crystalPositions, enemySpawns } from '@/game/island';
import { renderer } from '@/game/render';
import { FrameMeter,frameActivity,type FrameStats,type ActivityStats } from '@/game/performance';
import { DiagnosticsPanel } from '@/game/DiagnosticsPanel';
import { enemyMarkerSnapshot } from '@/game/minimap';
import { UltimateAudio } from '@/game/ultimate-audio';
import { StrokeAudio } from '@/game/stroke-audio';
import { readSoundLevel, saveSoundLevel } from '@/game/sound-preference';
import {readQuality,saveQuality} from '@/game/quality-preference';
import {GLIDER_CONTROL_LABEL,nextGliderControl} from '@/game/glider-control';
import {readGliderControl,saveGliderControl} from '@/game/glider-preference';
import {WALL_RUN_CONTROL_LABEL,WALL_RUN_APPROACH_HINT,nextWallRunControl,authoredOathShotActive} from '@/game/wall-run-control';
import {readWallRunControl,saveWallRunControl} from '@/game/wall-run-preference';
import {authoredDomainEntryActive} from '@/game/domain-entry';
import {TOUCH_SPRINT_LABEL,nextTouchSprint,touchStickMotion,manualSprintRunning} from '@/game/touch-sprint';
import {readTouchSprint,saveTouchSprint} from '@/game/touch-sprint-preference';
import {readTouchStickOrigin,saveTouchStickOrigin} from '@/game/touch-stick-preference';
import {TOUCH_STICK_ORIGIN_LABEL,nextTouchStickOrigin,touchStickAnchor} from '@/game/touch-stick-origin';
import {primaryPointerStart,mousePrimaryReleased} from '@/game/pointer-primary';
import {AttackInputOwnership,type AttackInputOwner} from '@/game/attack-input-ownership';
import {uiOwnsSpace} from '@/game/keyboard-ui-activation';
import {RegionArrival} from '@/game/region-arrival';
import {RouteTrail} from '@/game/route-trail';
import {addPersonalPlace,removePersonalPlace,renamePersonalPlace,samePlace,type PersonalPlace} from '@/game/personal-places';
import {MainMenu} from '@/game/MainMenu';
import {soloSlots} from '@/game/solo-slot-storage';
import type {SoloSession} from '@/game/solo-slots';

// Keep the controls clear of the leading shock front. They return as
// the player regains the usual follow camera.
const cinematicLeft=ULT_DURATION-ULT_HUD_MOUNT;

type RiteColor=0|1|2;
const riteColors=[0,1,2] as const;
const riteNames=['Луч','Перо','Поле'] as const;
const riteTints=['#993a39','#927028','#315d89'] as const;
const authoredRiteShotActive=(g:Game)=>authoredOathShotActive(g)||authoredDomainEntryActive(g);
const inactiveRiteHud={active:false,authoredShot:false,phase:'idle' as const,finishLabel:'',picks:[] as RiteColor[],gauge:0,remain:0,cooldowns:[0,0,0],ready:[false,false,false],key:'inactive'};
const riteHud=(g:Game,authoredShot=authoredRiteShotActive(g))=>{
  if(!g.riteActive)return inactiveRiteHud;
  const active=true,r=g.rite,phase=r.phase,picks=r.picks.slice(),gauge=r.gauge;
  const remain=phase==='prayer'||phase==='domain'?Math.max(0,Math.ceil(r.until-g.time)):0;
  const cooldowns=riteColors.map(i=>phase==='idle'?Math.max(0,Math.ceil(r.cooldowns[i]-g.time)):0);
  const ready=riteColors.map(i=>active&&!g.paused&&phase!=='finish'&&!g.plungeActive&&g.ultimateLeft<=0&&(phase==='idle'?g.time>=r.next&&g.time>=r.cooldowns[i]:g.time<r.until&&(phase==='domain'&&picks.length===0&&r.introChoice===null||g.time>=r.next&&picks.length<(phase==='domain'?3:2)||r.canQueueNextChoice(g.time))));
  const finishLabel=phase==='finish'?(r.action==='purity'?'Чистота':r.action==='chaos'?'Хаос':r.action==='oath'?'Клятва':'Завершение ритуала'):'';
  return {active,authoredShot,phase,finishLabel,picks,gauge,remain,cooldowns,ready,key:[active,authoredShot,phase,finishLabel,picks.join(','),gauge,remain,cooldowns.join(','),ready.join(',')].join('|')};
};
type Finger = { kind: 'move' | 'camera' | 'jump' | 'attack' | 'riteDash'; x: number; y: number; stickAnchor?:{x:number;y:number} };
const switchLocked=(g:Game)=>g.ultimateLeft>0||g.attackLeft>0||g.skillLeft>0||g.heavyLeft>0||g.plungeActive||(g.riteActive&&g.rite.phase!=='idle');
const centerAllowed=(g:Game)=>cameraCenterAllowed(g.paused,g.partyBlocked,g.direction().len);
const snapshot = (g: Game, enemyMap=enemyMarkerSnapshot(g.enemies),rite=riteHud(g)) => ({
  ...enemyMap,rite,
  tideStoneNear:g.tideStoneNear,tideStoneActive:g.tideStoneActive,tideStoneReady:g.tideStoneReady,canRaiseTideStone:g.canRaiseTideStone,
  flowerWindNear:g.flowerWindNear,flowerWindActive:g.flowerWindActive,canStartFlowerWind:g.canStartFlowerWind,flowerWindBoost:g.flowerWindBoost>0.02,
  trailHintNear:g.trailHintNear,trailHintOpen:g.trailHintOpen,
  x: g.x,
  z: g.z,
  yaw: g.yaw,face:g.face,canCenterCamera:centerAllowed(g),
  collected: g.collected,
  hero: g.hero,switchLocked:switchLocked(g),party:g.formationParty,partyBlocked:g.partyBlocked,nextHero:g.nextHero,
  keeperQuest:g.keeperQuest,keeperNear:g.keeperNear,canTalk:g.canTalk,mechanicQuest:g.mechanicQuest,mechanicNear:g.mechanicNear,canTalkMechanic:g.canTalkMechanic,coins:g.coins,observationQuest:g.observationQuest,observationMask:g.observationMask,observationNear:g.observationNear,observationPostNear:g.observationPostNear,canTalkObservation:g.canTalkObservation,canObservePost:g.canObservePost,northQuest:g.northQuest,northMask:g.northMask,northAvailable:g.northAvailable,canTalkNorth:g.canTalkNorth,amberQuest:g.amberQuest,amberCampNear:g.amberCampNear,amberSatchelNear:g.amberSatchelNear,canAmberAction:g.canAmberAction,eastLanterns:g.eastLanterns,eastLanternNear:g.eastLanternNear,canLightEastLantern:g.canLightEastLantern,isletVanes:g.isletVanes,isletVaneNear:g.isletVaneNear,canTurnVane:g.canTurnVane,windCacheProgress:g.windCacheProgress,windCacheActive:g.windCacheActive,windCacheRemaining:g.windCacheRemaining,windCacheRewardedNow:g.windCacheRewardedNow,windCacheNear:g.windCacheNear,windCacheArea:g.windCacheArea,canStartWindCache:g.canStartWindCache,
  stationActive:g.stationActive,stationNear:g.stationNear,canStartStation:g.canStartStation,mainCount:g.mainCount,mainComplete:g.mainComplete,shrineNear:g.shrineNear,canFinishMain:g.canFinishMain,
  combatTrialStatus:g.combatTrialStatus,combatTrialFailure:g.combatTrialFailure,combatTrialStage:g.combatTrialStage,combatTrialRemaining:g.combatTrialRemaining,combatTrialCompleted:g.combatTrialCompleted,combatTrialIntermission:g.combatTrialIntermission,combatTrialRewardedNow:g.combatTrialRewardedNow,combatTrialActive:g.combatTrialActive,combatTrialNear:g.combatTrialNear,combatTrialArea:g.combatTrialArea,canStartCombatTrial:g.canStartCombatTrial,
  restSite:g.restSite,canRest:g.canRest,restNotice:g.restNotice,paused: g.paused, villageReturnBlocked:g.villageReturnBlocked,villageReturnNotice:g.villageReturnNotice,shoreRecoveryNotice:g.shoreRecoveryNotice,travelZone:g.travelZone,travelNear:g.travelNear,canTravel:g.canTravel,travelBlocked:g.travelNear?g.travelBlocked:null,travelNotice:g.travelNotice,trialStatus:g.trialStatus,trialFailure:g.trialFailure,trialNext:g.trialNext,trialCompleted:g.trialCompleted,trialBestTenths:g.trialBestTenths,trialRecordNotice:g.trialRecordNotice,trialRewardedNow:g.trialRewardedNow,trialActive:g.trialActive,trialNear:g.trialNear,trialArea:g.trialArea,canStartTrial:g.canStartTrial,trialRemaining:g.trialRemaining,trialElapsed:Math.round(g.trialElapsed*10)/10,puzzleMask:g.puzzleMask,puzzleNear:g.puzzleNear,puzzleArea:g.puzzleArea,canStartPuzzle:g.canStartPuzzle,
  quality: g.quality,
  wallRunning:g.wallRunning,wallJumpReady:g.wallJumpReady,wallHint:g.wallHint, slide:g.slideLeft>0, slideReady:g.slideReady,roll:g.rollLeft>0,parkourMode:g.parkourMode,parkourReady:g.parkourReady, stamina:g.staminaPercent, hp:g.hp, defeated:g.defeated, dash:g.dashUsed && g.air || g.dashCooldown>0, combo:g.attackLeft>0?g.combo:0, gliding:g.gliding, gliderReady:g.gliderReady, current:g.inCurrent,terraceWindNear:g.terraceWindNear, charge:g.charge, ultimate:g.ultimateLeft>0, cinematic:g.ultimateLeft>cinematicLeft,skillCooldown:Math.ceil(g.skillCooldown),skillActive:g.skillLeft>0,heavyActive:g.heavyLeft>0||g.heavyQueued,queued: g.queuedAction,counter:g.counterMode||g.time<=g.counterUntil,shadows:g.shadowStatus(),
});
// Capture tools may temporarily replace this exact literal in their debug export.
const CAPTURE_DIRECT_PLAY=false;
const captureSubscribe=()=>()=>{};
const captureClient=()=>CAPTURE_DIRECT_PLAY;
const captureServer=()=>false;
export default function Island(){
  const router=useRouter();
  const [session,setSession]=useState<SoloSession|null>(null);
  const direct=useSyncExternalStore(captureSubscribe,captureClient,captureServer);
  if(direct)return <IslandGame/>;
  return session?<IslandGame key={session.id} session={session} onMainMenu={()=>setSession(null)}/>:<MainMenu store={soloSlots} onPlay={setSession} onCoop={()=>router.replace('/coop')}/>;
}
function IslandGame({session,onMainMenu}:{session?:SoloSession;onMainMenu?:()=>void}) {
  const [initialGame]=useState(()=>{const game=new Game();game.riteEnabled=true;game.restoreProgress(session?session.progress:readProgress());game.restoreParty(session?session.party:readParty());game.quality=readQuality();game.setGliderControl(readGliderControl());game.setWallRunControl(readWallRunControl());return game;});
  const gameRef = useRef(initialGame);
  const lastAuthoredShot=useRef(false);
  const [menuSaveError,setMenuSaveError]=useState(()=>session?.dirty??false);
  const lastProgress=useRef({observation:{stage:initialGame.observationQuest,mask:initialGame.observationMask},amberQuest:initialGame.amberQuest,eastLanterns:initialGame.eastLanterns,isletVanes:initialGame.isletVanes,windCache:initialGame.windCacheProgress,northQuest:initialGame.northQuest,combatTrial:initialGame.combatTrialCompleted,trial:initialGame.trialCompleted,trialBestTenths:initialGame.trialBestTenths,puzzle:initialGame.puzzleMask,collected:initialGame.collected,mechanic:initialGame.mechanicQuest,station:initialGame.stationActive,keeper:initialGame.keeperQuest,currency:initialGame.currency,main:{crystals:initialGame.mainCrystals,complete:initialGame.mainComplete}});
  const persistQuest=useCallback((game:Game)=>{
    if(lastProgress.current.observation.stage!==game.observationQuest||lastProgress.current.observation.mask!==game.observationMask||lastProgress.current.amberQuest!==game.amberQuest||lastProgress.current.eastLanterns!==game.eastLanterns||lastProgress.current.isletVanes!==game.isletVanes||lastProgress.current.windCache!==game.windCacheProgress||lastProgress.current.northQuest!==game.northQuest||lastProgress.current.combatTrial!==game.combatTrialCompleted||lastProgress.current.trial!==game.trialCompleted||lastProgress.current.trialBestTenths!==game.trialBestTenths||lastProgress.current.puzzle!==game.puzzleMask||lastProgress.current.collected!==game.collected||lastProgress.current.mechanic!==game.mechanicQuest||lastProgress.current.station!==game.stationActive||lastProgress.current.keeper!==game.keeperQuest||lastProgress.current.currency!==game.currency||lastProgress.current.main.crystals!==game.mainCrystals||lastProgress.current.main.complete!==game.mainComplete){
      const state={observation:{stage:game.observationQuest,mask:game.observationMask},amberQuest:game.amberQuest,eastLanterns:game.eastLanterns,isletVanes:game.isletVanes,windCache:game.windCacheProgress,northQuest:game.northQuest,combatTrial:game.combatTrialCompleted,trial:game.trialCompleted,trialBestTenths:game.trialBestTenths,puzzle:game.puzzleMask,collected:game.collected,mechanic:game.mechanicQuest,station:game.stationActive,keeper:game.keeperQuest,currency:game.currency,main:{crystals:game.mainCrystals,complete:game.mainComplete}};lastProgress.current=state;if(session)setMenuSaveError(!session.saveProgress(state));else saveProgress(state);
    }
  },[session]);
  const ultimatePlayer = useRef<AudioPlayer|null>(null);
  const [ultimateAudio] = useState(() => new UltimateAudio());
  const strokePlayers=useRef<(AudioPlayer|null)[]>([]);
  const [strokeAudio]=useState(()=>new StrokeAudio());
  const [soundLevel, setSoundLevel] = useState(readSoundLevel);
  const soundLevelRef = useRef(soundLevel);
  const syncSound = useCallback((game:Game,value=soundLevelRef.current)=>{
    if(ultimatePlayer.current)ultimateAudio.update(ultimatePlayer.current,game.ultimateLeft,game.paused,value);
    strokeAudio.update(strokePlayers.current,game.fxEvents,game.time,game.paused||game.ultimateLeft>0,value,game.windup);
  },[ultimateAudio,strokeAudio]);
  useEffect(()=>{
    // Instantiate media on the mounted client, never during server rendering.
    try{
      const player=createAudioPlayer(require('../../assets/audio/ultimate-v1.mp3'));
      ultimatePlayer.current=player;
      return ()=>{ultimateAudio.stop(player);player.remove();ultimatePlayer.current=null;};
    }catch{/* The game still works if audio is unavailable. */}
  },[ultimateAudio]);
  useEffect(()=>{
    const assets=[require('../../assets/audio/slash-1.mp3'),require('../../assets/audio/slash-2.mp3'),require('../../assets/audio/slash-3.mp3'),require('../../assets/audio/slash-4.mp3'),require('../../assets/audio/charged-gather.mp3'),require('../../assets/audio/charged-release.mp3'),
      require('../../assets/audio/seal-gather.mp3'),require('../../assets/audio/seal-impact.mp3'),
      require('../../assets/audio/plunge-dive.mp3'),require('../../assets/audio/plunge-impact.mp3'),
      require('../../assets/audio/recall-impact.mp3'),require('../../assets/audio/counter-gather.mp3'),
      require('../../assets/audio/counter-release.mp3'),require('../../assets/audio/dodge-perfect.mp3')];
    const players=assets.map(asset=>{try{return createAudioPlayer(asset);}catch{return null;}});
    strokePlayers.current=players;
    return ()=>{strokeAudio.stop(players);players.forEach(p=>p?.remove());strokePlayers.current=[];};
  },[strokeAudio]);
  const [map, setMap] = useState(() => snapshot(initialGame));
  const [regionArrival]=useState(()=>new RegionArrival());
  const [regionNotice,setRegionNotice]=useState<string|null>(null);
  const [gliderControl,setGliderControl]=useState(initialGame.gliderControl);
  const [wallRunControl,setWallRunControl]=useState(initialGame.wallRunControl);
  const toggleWallRunControl=()=>{const game=gameRef.current;const mode=nextWallRunControl(game.wallRunControl);game.setWallRunControl(mode);setWallRunControl(mode);saveWallRunControl(mode);};
  const toggleGliderControl=()=>{const game=gameRef.current;const mode=nextGliderControl(game.gliderControl);game.setGliderControl(mode);setGliderControl(mode);saveGliderControl(mode);};
  const [waypoint,setWaypoint]=useState<WaypointSelection|null>(()=>session?session.waypoint(snapshot(initialGame)):readWaypoint(snapshot(initialGame)));
  useEffect(()=>{
    if(!session){saveWaypoint(waypoint);return;}
    session.saveWaypoint(waypoint);
    // Notify after the persistence effect, not another synchronous render.
    const id=requestAnimationFrame(()=>setMenuSaveError(session.dirty));
    return ()=>cancelAnimationFrame(id);
  },[waypoint,session]);
  const waypointId=waypoint?.id??null,customPoint=waypoint?.point??null;
  const setWaypointId=useCallback((id:string|null)=>setWaypoint(id?{id}:null),[]);
  const setCustomPoint=useCallback((point:CustomWaypoint)=>setWaypoint({id:CUSTOM_WAYPOINT_ID,point}),[]);
  const [personalPlaces,setPersonalPlaces]=useState<readonly PersonalPlace[]>(()=>session?session.places(initialGame.mainComplete):[]);
  const [personalPlacesVisible,setPersonalPlacesVisible]=useState(true);
  const personalPlacesRef=useRef(personalPlaces);
  const updatePlaces=useCallback((next:readonly PersonalPlace[])=>{
    if(next===personalPlacesRef.current)return;
    personalPlacesRef.current=next;setPersonalPlaces(next);
    if(session)setMenuSaveError(!session.savePlaces(next,gameRef.current.mainComplete));
  },[session]);
  const addPlace=useCallback((point:CustomWaypoint)=>{
    const result=addPersonalPlace(personalPlacesRef.current,point,gameRef.current.mainComplete);
    if(result.status==='added')updatePlaces(result.places);
    return result.status;
  },[updatePlaces]);
  const removePlace=useCallback((id:number)=>updatePlaces(removePersonalPlace(personalPlacesRef.current,id)),[updatePlaces]);
  const renamePlace=useCallback((id:number,name:string)=>updatePlaces(renamePersonalPlace(personalPlacesRef.current,id,name)),[updatePlaces]);
  const clearPlaces=useCallback(()=>updatePlaces([]),[updatePlaces]);
  const [hideCompleted,setHideCompleted]=useState(false);
  const baseGuidance=waypointGuidance(map,waypointId,customPoint);
  const placeName=customPoint?personalPlaces.find(p=>samePlace(p,customPoint))?.name:undefined;
  const guidance=baseGuidance&&placeName?{...baseGuidance,label:placeName}:baseGuidance;
  // A selected target can disappear when its actual objective completes.
  // Clear conditionally during render so it cannot silently reappear/rebind.
  if(waypointId!==null&&guidance===null)setWaypointId(null);
  const [ready, setReady] = useState(false);
  const [returnConfirm,setReturnConfirm]=useState(false);
  const returnConfirmRef=useRef(false);
  const [restartConfirm,setRestartConfirm]=useState(false);
  const restartConfirmRef=useRef(false);
  const [photoOpen,setPhotoOpen]=useState(false);
  const [photoChrome,setPhotoChrome]=useState(true);
  const [photoZoom,setPhotoZoom]=useState<PhotoZoom>(DEFAULT_PHOTO_ZOOM);
  const photoZoomRef=useRef<PhotoZoom>(DEFAULT_PHOTO_ZOOM);
  const photoSurfaceRef=useRef<ComponentRef<typeof View>>(null);
  const photoCamera=useRef<PhotoCamera|null>(null);
  const photoContact=useRef<PhotoContact|null>(null);
  const photoPinch=useRef<PhotoPinch|null>(null);
  const photoCloseContact=useRef<PhotoContact|null>(null);
  const photoCloseAt=useRef(-Infinity);
  const photoRedraw=useRef(false);
  const [hudOpacity] = useState(() => new Animated.Value(1));
  const lastHudOpacity = useRef(1);
  const [failed, setFailed] = useState(false);
  const [diagnostics, setDiagnostics] = useState(false);
  const [tracking,setTracking]=useState(()=>session?session.tracking:readTracking());
  const [showObjectives,setShowObjectives]=useState(readObjectiveHud);
  const [helpOpen,setHelpOpen]=useState(false);
  const helpRef=useRef(false);
  const [partyOpen,setPartyOpen]=useState(false);
  const partyRef=useRef(false);
  const [journalOpen,setJournalOpen]=useState(false);
  const journalRef=useRef({open:false,wasPaused:false});
  const [routeTrail]=useState(()=>new RouteTrail());
  const [trailSnapshot,setTrailSnapshot]=useState(()=>routeTrail.snapshot());
  const toggleTrailRecording=useCallback(()=>{routeTrail.toggleRecording(gameRef.current);setTrailSnapshot(routeTrail.snapshot());},[routeTrail]);
  const toggleTrailVisibility=useCallback(()=>{routeTrail.toggleVisibility();setTrailSnapshot(routeTrail.snapshot());},[routeTrail]);
  const clearTrail=useCallback(()=>{routeTrail.clear();setTrailSnapshot(routeTrail.snapshot());},[routeTrail]);
  const [explorationOpen,setExplorationOpen]=useState(false);
  const explorationRef=useRef({open:false,wasPaused:false});
  const selectTracking=useCallback((track:SideTrack)=>{setTracking(track);if(session)setMenuSaveError(!session.saveTracking(track));else saveTracking(track);},[session]);
  const [cameraInverted, setCameraInverted] = useState(readCameraInversion);
  const cameraInvertedRef = useRef(cameraInverted);
  const [cameraVertical,setCameraVertical]=useState(readCameraVertical);
  const cameraVerticalRef=useRef(cameraVertical);
  const toggleCameraVertical=()=>{const v=nextCameraVertical(cameraVerticalRef.current);cameraVerticalRef.current=v;setCameraVertical(v);saveCameraVertical(v);};
  const [cameraSensitivity,setCameraSensitivity]=useState(readCameraSensitivity);
  const cameraSensitivityRef=useRef(cameraSensitivity);
  const [touchSprint,setTouchSprint]=useState(readTouchSprint);
  const touchSprintRef=useRef(touchSprint);
  // Only the preference is persisted; the explicit sprint latch is transient.
  const [manualSprint,setManualSprint]=useState(false);
  const manualSprintRef=useRef(false);
  const resetManualSprint=useCallback(()=>{
    if(manualSprintRef.current){manualSprintRef.current=false;setManualSprint(false);}
  },[]);
  const [touchStickOrigin,setTouchStickOrigin]=useState(readTouchStickOrigin);
  const touchStickOriginRef=useRef(touchStickOrigin);
  const toggleTouchStickOrigin=()=>{const v=nextTouchStickOrigin(touchStickOriginRef.current);touchStickOriginRef.current=v;setTouchStickOrigin(v);saveTouchStickOrigin(v);};
  const toggleTouchSprint=()=>{
    resetManualSprint();const mode=nextTouchSprint(touchSprintRef.current);touchSprintRef.current=mode;setTouchSprint(mode);saveTouchSprint(mode);
  };
  const [frameStats,setFrameStats] = useState<FrameStats|undefined>();
  const diagnosticsRef = useRef(false);
  const [diagnosticsOpen,setDiagnosticsOpen]=useState(false);
  const diagnosticsPanelRef=useRef(false);
  const [activityStats,setActivityStats]=useState<ActivityStats>({});
  const frameMeter = useRef(new FrameMeter());
  const [revision, restart] = useState(0);
  const [stick, setStick] = useState({ x: 0, y: 0, run:false });
  const fingers = useRef(new Map<number, Finger>());
  const attackInput=useRef(new AttackInputOwnership());
  const beginAttack=useCallback((owner:AttackInputOwner)=>{
    const game=gameRef.current;
    if(!attackInput.current.begin(owner,game.attackHeld))return false;
    game.pressAttack();return true;
  },[]);
  const releaseAttack=useCallback((owner:AttackInputOwner)=>{
    if(attackInput.current.end(owner))gameRef.current.releaseAttack();
  },[]);
  const stop = useRef(() => {});
  const hudContact = useRef({pause:{active:false,at:0},hero:{active:false,at:0},map:{active:false,at:0},camera:{active:false,at:0}});
  const cameraCenter=useRef<CameraCenter|null>(null);
  const gameInputRef=useRef<ComponentRef<typeof View>>(null);
  // Pressable consumes Space/Enter while focused (correct for buttons).
  // Returning focus to the actual game surface after an action/resume
  // restores gameplay keys, without removing buttons from Tab order.
  const focusGameInput=useCallback(()=>{
    if(Platform.OS==='web'&&!gameRef.current.paused&&!photoCamera.current){
      (gameInputRef.current as unknown as HTMLElement|null)?.focus({preventScroll:true});
    }
  },[]);
  const { width: w, height: h } = useWindowDimensions();
  // Keep the camera aware of logical HUD size, independent of pixel density.
  const viewSize=useRef({width:w,height:h});
  useEffect(()=>{viewSize.current={width:w,height:h};if(photoCamera.current)photoRedraw.current=true;},[w,h]);
  const safe = useSafeAreaInsets();
  const left = safe.left + 16,
    right = safe.right + 16,
    top = safe.top + 14,
    bottom = safe.bottom + 20;
  const small = h < 420 || w < 500;
  const questCardTop=objectivePromptTop(top,diagnostics,showObjectives);
  const mapSize = small ? 85 : 106;
  const cx = left + (small ? 66 : 84),
    cy = h - bottom - (small ? 62 : 78);
  const mx=w<500?cx:cx+78,my=cy-(w<500?94:72);
  const jx = w - right - 44,
    jy = h - bottom - 45,
    sx = jx - 85,
    sy = jy - 19,
    ax = jx, ay = jy - 90,
    ux=sx, uy=sy-76,
    kx=h<350?sx-72:jx, ky=h<350?uy:ay-74,
    lx=sx-72, ly=sy+3;
  // Three independent Yuki controls fit between joystick and parkour.
  // The compact landscape row moves left just enough to avoid every
  // existing right-hand hit circle. Portrait gets a separate higher row.
  const riteNarrow=w<560,riteGap=riteNarrow?48:58,riteRadius=riteNarrow?23:27;
  const riteCenter=riteNarrow?w/2:Math.min(w/2,lx-30-riteRadius-riteGap-5);
  const riteY=riteNarrow?h*.43:h-bottom-42;
  const riteX=(i:number)=>riteCenter+(i-1)*riteGap;
  const riteStaminaBottom=map.rite.active&&!riteNarrow?bottom+104:bottom+8;
  const riteNoticeBottom=map.rite.active&&!riteNarrow?bottom+138:bottom+44;
  // A return notice occupies the real free gap between the joystick and
  // parkour control, rather than covering the latter on compact phones.
  const shoreNoticeWidth=Math.min(220,Math.max(100,lx-27-cx-57-16));
  const shoreNoticeLeft=Math.max(cx+65,Math.min((w-shoreNoticeWidth)/2,lx-35-shoreNoticeWidth));
  const count = map.collected.toString(2).split('1').length - 1;
  const trackKeeper=trackedSide(tracking,'keeper',map.keeperQuest),trackMechanic=trackedSide(tracking,'mechanic',map.mechanicQuest),trackObservation=trackedSide(tracking,'observation',map.observationQuest),trackNorth=map.northAvailable&&trackedSide(tracking,'observation',map.northQuest);

  const clear = useCallback(() => {
    const game = gameRef.current;
    resetManualSprint();fingers.current.clear();attackInput.current.clear();
    photoContact.current=null;photoPinch.current=null;photoCloseContact.current=null;photoCloseAt.current=-Infinity;
    cameraCenter.current=null;hudContact.current.camera={active:false,at:0};
    game.riteDashCancel();game.clear();
    setStick({ x: 0, y: 0, run:false });

  }, [resetManualSprint]);
  const centerCamera=useCallback(()=>{
    const game=gameRef.current;
    if(!centerAllowed(game))return;
    cameraCenter.current=beginCameraCenter(game.yaw,game.pitch,game.face);
    focusGameInput();
  },[focusGameInput]);
  const pause = useCallback(() => {
    const game = gameRef.current;
    if(!game.paused){game.partyPauseBlock=game.partyBlocked;game.dismissTrailHint();}
    clear();returnConfirmRef.current=false;setReturnConfirm(false);restartConfirmRef.current=false;setRestartConfirm(false);
    game.paused = !game.paused;
    if(!game.paused){game.partyPauseBlock=null;helpRef.current=false;setHelpOpen(false);partyRef.current=false;setPartyOpen(false);diagnosticsPanelRef.current=false;setDiagnosticsOpen(false);}
    syncSound(game);
    if(!game.paused){hudContact.current.pause={active:false,at:0};hudContact.current.map={active:false,at:0};focusGameInput();}
    frameMeter.current.pause();setFrameStats(undefined);
    setMap(snapshot(game));
  }, [clear,syncSound,focusGameInput]);
  // A failed autosave retains the pending session payload. Recover it
  // explicitly without forcing the player to leave the current island.
  const retrySoloSave=useCallback(()=>{
    if(!session||!gameRef.current.paused)return;
    setMenuSaveError(!session.flush());
  },[session]);
  const returnMainMenu=useCallback(()=>{
    if(!onMainMenu||(ready&&!failed&&!gameRef.current.paused))return;
    const game=gameRef.current;persistQuest(game);
    if(session&&!session.flush()){setMenuSaveError(true);return;}
    clear();syncSound(game);stop.current();stop.current=()=>{};onMainMenu();
  },[onMainMenu,persistQuest,session,clear,syncSound,ready,failed]);
  const closeVillageReturn=useCallback(()=>{returnConfirmRef.current=false;setReturnConfirm(false);},[]);
  const openVillageReturn=useCallback(()=>{
    if(gameRef.current.villageReturnBlocked||photoCamera.current||partyRef.current||journalRef.current.open||explorationRef.current.open||diagnosticsPanelRef.current)return;
    returnConfirmRef.current=true;setReturnConfirm(true);
  },[]);
  const confirmVillageReturn=useCallback(()=>{
    if(!returnConfirmRef.current)return;
    if(gameRef.current.returnToVillage()){closeVillageReturn();pause();}
    else {closeVillageReturn();setMap(snapshot(gameRef.current));}
  },[closeVillageReturn,pause]);
  const closeRestart=useCallback(()=>{restartConfirmRef.current=false;setRestartConfirm(false);},[]);
  const openRestart=useCallback(()=>{
    if(!gameRef.current.paused||photoCamera.current||partyRef.current||journalRef.current.open||explorationRef.current.open||diagnosticsPanelRef.current||returnConfirmRef.current)return;
    restartConfirmRef.current=true;setRestartConfirm(true);
  },[]);
  const changePhotoZoom=useCallback((direction:-1|0|1)=>{
    if(!photoCamera.current||photoContact.current||photoCloseContact.current)return;
    const value=stepPhotoZoom(photoZoomRef.current,direction);
    if(value===photoZoomRef.current)return;
    photoZoomRef.current=value;setPhotoZoom(value);photoRedraw.current=true;
  },[]);
  useEffect(()=>{
    if(Platform.OS!=='web'||!photoOpen)return;
    const element=photoSurfaceRef.current as unknown as HTMLElement|null;if(!element)return;
    const wheel=(event:WheelEvent)=>{event.preventDefault();if(Number.isFinite(event.deltaY)&&event.deltaY!==0)changePhotoZoom(event.deltaY<0?1:-1);};
    element.addEventListener('wheel',wheel,{passive:false});
    return ()=>element.removeEventListener('wheel',wheel);
  },[photoOpen,changePhotoZoom]);
  const openPhoto=useCallback(()=>{
    const game=gameRef.current;
    if(photoCamera.current||!photoAllowed(game.paused,game.partyBlocked,game.windCacheActive))return;
    if(partyRef.current||journalRef.current.open||explorationRef.current.open||diagnosticsPanelRef.current)return;
    clear();photoCamera.current={yaw:game.yaw,pitch:game.pitch};photoZoomRef.current=DEFAULT_PHOTO_ZOOM;setPhotoZoom(DEFAULT_PHOTO_ZOOM);photoRedraw.current=true;
    setPhotoChrome(true);setPhotoOpen(true);
  },[clear]);
  const closePhoto=useCallback(()=>{
    const camera=photoCamera.current;if(!camera)return;
    const game=gameRef.current;
    game.yaw=camera.yaw;game.pitch=camera.pitch;
    photoCamera.current=null;photoContact.current=null;photoPinch.current=null;photoCloseContact.current=null;photoCloseAt.current=-Infinity;photoZoomRef.current=DEFAULT_PHOTO_ZOOM;setPhotoZoom(DEFAULT_PHOTO_ZOOM);photoRedraw.current=true;
    setPhotoOpen(false);setPhotoChrome(true);setMap(snapshot(game));
  },[]);
  const closeHelp=useCallback(()=>{helpRef.current=false;setHelpOpen(false);},[]);
  const openHelp=useCallback(()=>{
    if(!gameRef.current.paused||helpRef.current||photoCamera.current||restartConfirmRef.current||returnConfirmRef.current||partyRef.current||journalRef.current.open||explorationRef.current.open||diagnosticsPanelRef.current)return;
    helpRef.current=true;setHelpOpen(true);
  },[]);
  const openJournal=useCallback(()=>{
    if(helpRef.current||journalRef.current.open||explorationRef.current.open||partyRef.current||diagnosticsPanelRef.current)return;
    const game=gameRef.current;
    journalRef.current={open:true,wasPaused:game.paused};
    if(!game.paused)pause();
    setJournalOpen(true);
  },[pause]);
  const closeJournal=useCallback(()=>{
    if(!journalRef.current.open)return;
    const previous=journalRef.current.wasPaused;
    journalRef.current={open:false,wasPaused:false};setJournalOpen(false);
    if(!previous&&gameRef.current.paused)pause();
  },[pause]);
  const openExploration=useCallback(()=>{
    if(helpRef.current||explorationRef.current.open||journalRef.current.open||partyRef.current||diagnosticsPanelRef.current)return;
    const game=gameRef.current;
    if(game.ultimateLeft>cinematicLeft)return;
    routeTrail.sample(game,true);setTrailSnapshot(routeTrail.snapshot());
    explorationRef.current={open:true,wasPaused:game.paused};
    if(!game.paused)pause();
    setExplorationOpen(true);
  },[pause,routeTrail]);
  const closeExploration=useCallback(()=>{
    if(!explorationRef.current.open)return;
    const previous=explorationRef.current.wasPaused;
    explorationRef.current={open:false,wasPaused:false};setExplorationOpen(false);
    if(!previous&&gameRef.current.paused)pause();
  },[pause]);
  const change = useCallback(() => {
    const game = gameRef.current;
    if(game.switchHero()){attackInput.current.clear();for(const [id,f] of fingers.current)if(f.kind==='riteDash'||f.kind==='attack'){fingers.current.delete(id);}game.releaseAttack();if(session)setMenuSaveError(!session.saveParty(game.formationParty));else saveParty(game.formationParty);setMap(snapshot(game));}
    focusGameInput();
  }, [focusGameInput,session]);
  const openParty=useCallback(()=>{if(!gameRef.current.paused||journalRef.current.open||explorationRef.current.open||diagnosticsPanelRef.current)return;partyRef.current=true;setPartyOpen(true);},[]);
  const closeParty=useCallback(()=>{partyRef.current=false;setPartyOpen(false);},[]);
  const editParty=useCallback((id:HeroId,lead=false)=>{const game=gameRef.current;if(lead?game.selectPartyLead(id):game.togglePartyMember(id)){if(session)setMenuSaveError(!session.saveParty(game.formationParty));else saveParty(game.formationParty);setMap(snapshot(game));}},[session]);
  const travelAction=useCallback(()=>{
    const game=gameRef.current;
    if(!game.travel())return false;
    resetManualSprint();cameraCenter.current=null;fingers.current.clear();attackInput.current.clear();setStick({x:0,y:0,run:false});setMap(snapshot(game));return true;
  },[resetManualSprint]);
  const inspectTrailHint=useCallback((expected:number)=>{
    focusGameInput();
    const game=gameRef.current;
    if(game.toggleTrailHint(expected))setMap(snapshot(game));
  },[focusGameInput]);
  const wakeFlower=useCallback(()=>{
    focusGameInput();const game=gameRef.current;
    if(game.startFlowerWind()){
      setMap(snapshot(game));
      // A touch on a card that immediately becomes disabled can drop web
      // focus during the commit. Restore the play surface after that commit.
      if(Platform.OS==='web')requestAnimationFrame(focusGameInput);
    }
  },[focusGameInput]);
  const raiseTideStone=useCallback(()=>{
    focusGameInput();const game=gameRef.current;
    if(game.raiseTideStone()){setMap(snapshot(game));if(Platform.OS==='web')requestAnimationFrame(focusGameInput);}
  },[focusGameInput]);
  const restAction=useCallback(()=>{
    focusGameInput();
    const game=gameRef.current;
    if(game.restAtShelter()){setMap(snapshot(game));if(Platform.OS==='web')requestAnimationFrame(focusGameInput);}
  },[focusGameInput]);
  const talk=useCallback(()=>{
    focusGameInput();
    const game=gameRef.current;
    if(game.combatTrialActive||game.combatTrialNear){if(game.combatTrialActive?game.cancelCombatTrial():game.startCombatTrial()){persistQuest(game);setMap(snapshot(game));}return;}
    if(game.trialActive){if(game.cancelTrial()){persistQuest(game);setMap(snapshot(game));}return;}
    if(game.amberCampNear||game.amberSatchelNear){if(game.amberAction()){persistQuest(game);setMap(snapshot(game));}return;}
    if(game.eastLanternNear>=0){if(game.lightPathLantern()){persistQuest(game);setMap(snapshot(game));}return;}
    if(game.isletVaneNear>=0){if(game.turnVane()){persistQuest(game);setMap(snapshot(game));}return;}
    if(game.windCacheNear){if(game.startWindCache()){persistQuest(game);setMap(snapshot(game));}return;}
    if(game.tideStoneNear){raiseTideStone();return;}
    if(game.flowerWindNear){wakeFlower();return;}
    const sign=game.trailHintNear;if(sign>=0){inspectTrailHint(sign);return;}
    if(travelAction())return;
    if(game.finishMain()||game.talkKeeper()||game.talkMechanic()||game.startStation()||game.startPuzzle()||game.talkObservation()||game.talkNorth()||game.observeWindPost()||game.startTrial()){persistQuest(game);setMap(snapshot(game));return;}
    restAction();
  },[persistQuest,travelAction,focusGameInput,inspectTrailHint,wakeFlower,raiseTideStone,restAction]);
  const trialAction=useCallback(()=>{
    focusGameInput();
    const game=gameRef.current;
    if(game.trialActive?game.cancelTrial():game.startTrial()){persistQuest(game);setMap(snapshot(game));}
  },[persistQuest,focusGameInput]);
  const openDiagnostics=useCallback(()=>{
    if(!gameRef.current.paused||!diagnosticsRef.current||journalRef.current.open||explorationRef.current.open||partyRef.current)return;
    setActivityStats(frameMeter.current.activityStats());diagnosticsPanelRef.current=true;setDiagnosticsOpen(true);
  },[]);
  const closeDiagnostics=useCallback(()=>{diagnosticsPanelRef.current=false;setDiagnosticsOpen(false);},[]);
  const resetDiagnostics=useCallback(()=>{frameMeter.current.reset();setFrameStats(undefined);setActivityStats({});},[]);
  const confirmRestart=useCallback(()=>{
    // Consume this confirmation before any state/save mutation, so a second
    // PressResponder event can never reset another session.
    const confirmed=restartConfirmRef.current;closeRestart();
    const game=gameRef.current;
    if(!restartWorld(game,confirmed))return;
    game.riteEnabled=true;
    persistQuest(game);clear();regionArrival.clear();setRegionNotice(null);resetDiagnostics();setWaypointId(null);clearTrail();clearPlaces();setMap(snapshot(game));
  },[closeRestart,persistQuest,clear,regionArrival,resetDiagnostics,setWaypointId,clearTrail,clearPlaces]);
  const combatTrialAction=useCallback(()=>{
    focusGameInput();
    const game=gameRef.current;
    if(game.combatTrialActive?game.cancelCombatTrial():game.startCombatTrial()){persistQuest(game);setMap(snapshot(game));}
  },[persistQuest,focusGameInput]);
  function init(gl: ExpoWebGLRenderingContext) {
    stop.current();
    try {
      const scene = renderer(gl);
      frameMeter.current.reset();
      let last = 0,
        hud = 0,
        id = 0;
      function frame(now: number) {
        const game = gameRef.current;
        const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
        if (!game.paused || !last) {
          const shoreCount=game.shoreRecoveryCount,routeEpoch=game.routeEpoch;
          if(cameraCenter.current){
            if(!centerAllowed(game))cameraCenter.current=null;
            else{
              const step=advanceCameraCenter(cameraCenter.current,dt);
              game.yaw=step.yaw;game.pitch=step.pitch;cameraCenter.current=step.next;
            }
          }
          game.update(dt);routeTrail.sample(game);
          // A native simulation reset/death can clear its held flag.
          // Drop only stale attack ownership; other movement stays intact.
          if(!game.attackHeld&&attackInput.current.active()){
            attackInput.current.clear();
            for(const [id,f] of fingers.current)if(f.kind==='attack')fingers.current.delete(id);
          }
          if(game.shoreRecoveryCount!==shoreCount||(touchSprintRef.current==='manual'&&game.routeEpoch!==routeEpoch)){resetManualSprint();cameraCenter.current=null;fingers.current.clear();attackInput.current.clear();setStick({x:0,y:0,run:false});}
          persistQuest(game);
          photoRedraw.current=false;scene.draw(game,viewSize.current);
          const alpha=ultimateHudOpacity(game.ultimateLeft);
          if(alpha!==lastHudOpacity.current){hudOpacity.setValue(alpha);lastHudOpacity.current=alpha;}
          if(diagnosticsRef.current&&!game.paused&&(Platform.OS!=='web'||typeof document==='undefined'||!document.hidden)){
            const sample=frameMeter.current.frame(now,frameActivity(game));
            if(sample)setFrameStats(sample);
          }
          // A cinematic cut can begin/end between 105 ms HUD samples.
          // Refresh on each edge so a stale approach hint never spans it.
          const authoredShot=authoredRiteShotActive(game),shotEdge=authoredShot!==lastAuthoredShot.current;
          lastAuthoredShot.current=authoredShot;
          if (now - hud > 105||shotEdge) {
            hud = now;
            const arrival=regionArrival.observe(game);setRegionNotice(arrival?.name??null);
            const enemyMap=enemyMarkerSnapshot(game.enemies),rite=riteHud(game,authoredShot);
            setMap((prev) =>
              prev.restSite===game.restSite&&prev.canRest===game.canRest&&prev.restNotice===game.restNotice&&prev.tideStoneNear===game.tideStoneNear&&prev.tideStoneActive===game.tideStoneActive&&prev.tideStoneReady===game.tideStoneReady&&prev.canRaiseTideStone===game.canRaiseTideStone&&prev.flowerWindNear===game.flowerWindNear&&prev.flowerWindActive===game.flowerWindActive&&prev.canStartFlowerWind===game.canStartFlowerWind&&prev.flowerWindBoost===(game.flowerWindBoost>0.02)&&prev.trailHintNear===game.trailHintNear&&prev.trailHintOpen===game.trailHintOpen&&prev.amberQuest===game.amberQuest&&prev.amberCampNear===game.amberCampNear&&prev.amberSatchelNear===game.amberSatchelNear&&prev.canAmberAction===game.canAmberAction&&prev.eastLanterns===game.eastLanterns&&prev.eastLanternNear===game.eastLanternNear&&prev.canLightEastLantern===game.canLightEastLantern&&prev.isletVanes===game.isletVanes&&prev.isletVaneNear===game.isletVaneNear&&prev.canTurnVane===game.canTurnVane&&prev.windCacheProgress===game.windCacheProgress&&prev.windCacheActive===game.windCacheActive&&prev.windCacheRemaining===game.windCacheRemaining&&prev.windCacheRewardedNow===game.windCacheRewardedNow&&prev.windCacheNear===game.windCacheNear&&prev.windCacheArea===game.windCacheArea&&prev.canStartWindCache===game.canStartWindCache&&prev.northQuest===game.northQuest&&prev.northMask===game.northMask&&prev.northAvailable===game.northAvailable&&prev.canTalkNorth===game.canTalkNorth&&prev.combatTrialStatus===game.combatTrialStatus&&prev.combatTrialStage===game.combatTrialStage&&prev.combatTrialFailure===game.combatTrialFailure&&prev.combatTrialRemaining===game.combatTrialRemaining&&prev.combatTrialCompleted===game.combatTrialCompleted&&prev.combatTrialIntermission===game.combatTrialIntermission&&prev.combatTrialRewardedNow===game.combatTrialRewardedNow&&prev.combatTrialActive===game.combatTrialActive&&prev.combatTrialNear===game.combatTrialNear&&prev.combatTrialArea===game.combatTrialArea&&prev.canStartCombatTrial===game.canStartCombatTrial&&prev.travelZone===game.travelZone&&prev.travelNear===game.travelNear&&prev.canTravel===game.canTravel&&prev.travelBlocked===(game.travelNear?game.travelBlocked:null)&&prev.travelNotice===game.travelNotice&&prev.observationQuest===game.observationQuest&&prev.observationMask===game.observationMask&&prev.observationNear===game.observationNear&&prev.observationPostNear===game.observationPostNear&&prev.canTalkObservation===game.canTalkObservation&&prev.canObservePost===game.canObservePost&&prev.trialStatus===game.trialStatus&&prev.trialFailure===game.trialFailure&&prev.trialNext===game.trialNext&&prev.trialCompleted===game.trialCompleted&&prev.trialBestTenths===game.trialBestTenths&&prev.trialRecordNotice===game.trialRecordNotice&&prev.trialRewardedNow===game.trialRewardedNow&&prev.trialActive===game.trialActive&&prev.trialNear===game.trialNear&&prev.trialArea===game.trialArea&&prev.canStartTrial===game.canStartTrial&&prev.trialRemaining===game.trialRemaining&&prev.puzzleMask===game.puzzleMask&&prev.puzzleNear===game.puzzleNear&&prev.puzzleArea===game.puzzleArea&&prev.canStartPuzzle===game.canStartPuzzle&&prev.villageReturnNotice===game.villageReturnNotice&&prev.shoreRecoveryNotice===game.shoreRecoveryNotice && prev.enemyMapKey===enemyMap.enemyMapKey &&
              prev.x === game.x &&
              prev.z === game.z &&
              prev.yaw === game.yaw && prev.face===game.face && prev.canCenterCamera===centerAllowed(game) &&
              prev.collected === game.collected && prev.keeperQuest===game.keeperQuest&&prev.keeperNear===game.keeperNear&&prev.canTalk===game.canTalk&&prev.mechanicQuest===game.mechanicQuest&&prev.mechanicNear===game.mechanicNear&&prev.canTalkMechanic===game.canTalkMechanic&&prev.stationActive===game.stationActive&&prev.stationNear===game.stationNear&&prev.canStartStation===game.canStartStation&&prev.mainCount===game.mainCount&&prev.mainComplete===game.mainComplete&&prev.shrineNear===game.shrineNear&&prev.canFinishMain===game.canFinishMain&&prev.coins===game.coins&&prev.hp === game.hp && prev.stamina===game.staminaPercent && prev.wallRunning===game.wallRunning&&prev.wallJumpReady===game.wallJumpReady&&prev.wallHint===game.wallHint&&prev.slide===(game.slideLeft>0) && prev.slideReady===game.slideReady && prev.roll===(game.rollLeft>0) && prev.parkourMode===game.parkourMode && prev.parkourReady===game.parkourReady && prev.defeated===game.defeated && prev.dash===(game.dashUsed && game.air || game.dashCooldown>0) && prev.combo===(game.attackLeft>0?game.combo:0) && prev.gliding===game.gliding && prev.gliderReady===game.gliderReady && prev.current===game.inCurrent && prev.charge===game.charge && prev.ultimate===(game.ultimateLeft>0) && prev.cinematic===(game.ultimateLeft>cinematicLeft)&&prev.skillCooldown===Math.ceil(game.skillCooldown)&&prev.skillActive===(game.skillLeft>0)&&prev.heavyActive===(game.heavyLeft>0||game.heavyQueued)&&prev.queued===game.queuedAction&&prev.counter===(game.counterMode||game.time<=game.counterUntil)&&prev.shadows===game.shadowStatus()&&prev.switchLocked===switchLocked(game)&&prev.rite.key===rite.key
                ? prev
                : snapshot(game,enemyMap,rite),
            );
          }
        }else if(photoRedraw.current){
          // A frozen view only redraws after camera/viewport changes, not
          // continuously. Never advance gameplay time or the quest ledger.
          photoRedraw.current=false;scene.draw(game,photoCamera.current?{...viewSize.current,photoZoom:photoZoomRef.current}:viewSize.current);
        }
        syncSound(game);
        last = now;
        id = requestAnimationFrame(frame);
      }
      id = requestAnimationFrame(frame);
      stop.current = () => {
        cancelAnimationFrame(id);
        scene.dispose();
        if(ultimatePlayer.current)ultimateAudio.stop(ultimatePlayer.current);
        strokeAudio.stop(strokePlayers.current);
      };
      setReady(true);
    } catch (error) {
      console.warn(error);
      setFailed(true);
    }
  }

  useEffect(() => () => stop.current(), []);
  useEffect(() => {
    const game = gameRef.current;
    const sub = AppState.addEventListener('change', (state) => {
      if(state!=='active'){persistQuest(game);if(session)setMenuSaveError(!session.flush());closeRestart();photoContact.current=null;photoPinch.current=null;frameMeter.current.pause();setFrameStats(undefined);if(!game.paused)pause();}
      else{frameMeter.current.pause();setFrameStats(undefined);}
    });
    const key = (e: KeyboardEvent) => {
      // Text entry in an open map is not gameplay, including M/J shortcuts.
      // Let the naming input receive every ordinary keyboard/composition key.
      if(explorationRef.current.open&&(e.target as HTMLElement|null)?.getAttribute?.('data-testid')==='map-place-name-input'){if(e.type==='keyup')game.keys.delete(e.code);return;}
      if (e.type === 'keyup') {game.keys.delete(e.code);if(e.code==='KeyF')releaseAttack('keyboard');if(e.code==='KeyQ')game.riteDashRelease('keyboard');}
      // A focused HUD/control button owns Space. Do not steal its native
      // keyboard activation or jump while the user is selecting a UI action.
      else if(uiOwnsSpace(e.code,e.defaultPrevented,e.target))return;
      else if (photoCamera.current) {
        if(e.code==='Escape'){e.preventDefault();if(!e.repeat)closePhoto();}
        else if(e.code==='KeyH'&&!e.repeat){e.preventDefault();setPhotoChrome(v=>!v);}
        else if(['Equal','NumpadAdd','Minus','NumpadSubtract','Digit0','Numpad0'].includes(e.code)){
          e.preventDefault();if(!e.repeat)changePhotoZoom(e.code==='Equal'||e.code==='NumpadAdd'?1:e.code==='Minus'||e.code==='NumpadSubtract'?-1:0);
        }
        else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code)){
          e.preventDefault();
          const camera=dragCamera(game.yaw,game.pitch,e.code==='ArrowLeft'?-16:e.code==='ArrowRight'?16:0,e.code==='ArrowUp'?-16:e.code==='ArrowDown'?16:0,cameraInvertedRef.current,undefined,cameraVerticalRef.current);
          game.yaw=camera.yaw;game.pitch=camera.pitch;photoRedraw.current=true;
        }
        return;
      }
      else if (!e.repeat) {
        if(restartConfirmRef.current){if(e.code==='Escape'){e.preventDefault();closeRestart();}return;}
        if(returnConfirmRef.current){if(e.code==='Escape'){e.preventDefault();closeVillageReturn();}return;}
        if(diagnosticsPanelRef.current){if(e.code==='Escape'){e.preventDefault();closeDiagnostics();}return;}
        if(partyRef.current){if(e.code==='Escape'){e.preventDefault();closeParty();}return;}
        if(helpRef.current){if(e.code==='Escape'){e.preventDefault();closeHelp();}return;}
        if(e.code==='KeyM'){e.preventDefault();if(explorationRef.current.open)closeExploration();else if(ready&&!failed)openExploration();return;}
        if(e.code==='Escape'&&explorationRef.current.open){e.preventDefault();closeExploration();return;}
        if(e.code==='KeyJ'){e.preventDefault();if(journalRef.current.open)closeJournal();else if(ready&&!failed)openJournal();return;}
        if(e.code==='Escape'&&journalRef.current.open){e.preventDefault();closeJournal();return;}
        if (e.code === 'Escape') pause();
        if (game.paused) return;
        game.keys.add(e.code);
        if (e.code === 'Space') {e.preventDefault();game.jump();}
        if(e.code==='KeyQ'){if(game.riteActive)game.riteDashPress('keyboard');else game.dash();}
        if(e.code==='KeyZ'){e.preventDefault();game.parkour();}
        if(e.code==='KeyX'){e.preventDefault();centerCamera();}
        if(e.code==='KeyF') beginAttack('keyboard');
        if(e.code==='KeyV'&&!game.riteActive) game.heavyAttack();
        if(e.code==='KeyR') game.ultimate();
        if(e.code==='KeyC'&&!game.riteActive) game.skill();
        if(game.riteActive){
          if(e.code==='Digit1')game.riteSkill(0);
          if(e.code==='Digit2')game.riteSkill(1);
          if(e.code==='Digit3')game.riteSkill(2);
        }
        if (e.code === 'KeyE') change();
        if(e.code==='KeyT')talk();
      }
    };
    const resetFrameClock=()=>{frameMeter.current.pause();setFrameStats(undefined);};
    const back=Platform.OS==='android'?BackHandler.addEventListener('hardwareBackPress',()=>{
      if(photoCamera.current)closePhoto();
      else if(restartConfirmRef.current)closeRestart();
      else if(returnConfirmRef.current)closeVillageReturn();
      else if(diagnosticsPanelRef.current)closeDiagnostics();
      else if(partyRef.current)closeParty();
      else if(helpRef.current)closeHelp();
      else if(explorationRef.current.open)closeExploration();
      else if(journalRef.current.open)closeJournal();
      else if(!ready||failed){returnMainMenu();return true;}
      else pause();
      return true;
    }):null;
    if (Platform.OS === 'web') {
      document.addEventListener('visibilitychange',resetFrameClock);
      window.addEventListener('focus',resetFrameClock);
      window.addEventListener('keydown', key);
      window.addEventListener('keyup', key);
      window.addEventListener('blur', clear);
    }
    return () => {
      sub.remove();back?.remove();
      if (Platform.OS === 'web') {
        document.removeEventListener('visibilitychange',resetFrameClock);
        window.removeEventListener('focus',resetFrameClock);
        window.removeEventListener('keydown', key);
        window.removeEventListener('keyup', key);
        window.removeEventListener('blur', clear);
      }
    };
  }, [pause, change, clear, talk, openJournal, closeJournal, openExploration, closeExploration, closeParty, closeDiagnostics, ready, failed,centerCamera,closePhoto,changePhotoZoom,closeVillageReturn,closeRestart,closeHelp,persistQuest,session,returnMainMenu,beginAttack,releaseAttack]);

  function toggleManualSprint(){
    const game=gameRef.current;
    if(touchSprintRef.current!=='manual'||game.paused||game.ultimateLeft>0||photoCamera.current)return;
    const armed=!manualSprintRef.current;
    manualSprintRef.current=armed;setManualSprint(armed);
    const held=Array.from(fingers.current.values()).some(f=>f.kind==='move');
    game.run=held&&manualSprintRunning(game.stickX,game.stickY,armed);
    const run=game.run;setStick(prev=>({...prev,run}));
    focusGameInput();
  }
  function move(id: number, x: number, y: number) {
    const game = gameRef.current;
    const f = fingers.current.get(id);
    if (!f) return;
    if (f.kind === 'move') {
      const anchor=f.stickAnchor??{x:cx,y:cy};
      const motion=touchStickMotion(x-anchor.x,y-anchor.y,touchSprintRef.current,game.run,manualSprintRef.current);
      game.stickX=motion.stickX;game.stickY=motion.stickY;game.run=motion.run;
      setStick({x:motion.x,y:motion.y,run:motion.run});
    } else if (f.kind === 'camera') {
      if(x!==f.x||y!==f.y)cameraCenter.current=null;
      const camera = dragCamera(game.yaw, game.pitch, x - f.x, y - f.y, cameraInvertedRef.current,cameraSensitivityRef.current,cameraVerticalRef.current);
      game.yaw = camera.yaw;
      game.pitch = camera.pitch;
    }
    f.x = x;
    f.y = y;
  }
  function down(id: number, x: number, y: number) {
    const game = gameRef.current;
    if (game.paused || fingers.current.has(id)) return;
    const near = (a: number, b: number, r: number) => Math.hypot(x - a, y - b) < r;
    // The first contact owns a held control until it is released.
    // Extra contacts on that control are ignored rather than overwriting
    // the stick, duplicating a combo tap, or releasing another finger.
    const claimed=(kind:Finger['kind'])=>Array.from(fingers.current.values()).some(f=>f.kind===kind);
    if (near(jx, jy, 45)) {
      if(claimed('jump'))return;
      game.jump();
      game.jumpHeld=true;
      fingers.current.set(id,{kind:'jump',x,y});
      return;
    }
    if(near(ux,uy,32)){game.ultimate();return;}
    if(game.riteActive){for(const i of riteColors){if(near(riteX(i),riteY,riteRadius)){game.riteSkill(i);return;}}}else if(near(kx,ky,30)){game.skill();return;}
    if(near(ax,ay,36)){if(beginAttack(id))fingers.current.set(id,{kind:'attack',x,y});return;}
    if(near(sx,sy,36)){if(game.riteActive){if(claimed('riteDash'))return;if(game.riteDashPress('touch'))fingers.current.set(id,{kind:'riteDash',x,y});}else game.dash();return;}
    if(near(lx,ly,30)){game.parkour();return;}
    let kind: Finger['kind'] = 'camera';
    if (near(cx, cy, 88)) {if(claimed('move'))return;kind = 'move';}
    fingers.current.set(id, { kind, x, y,stickAnchor:kind==='move'&&touchStickOriginRef.current==='relative'?touchStickAnchor('relative',x,y,cx,cy):undefined });
    move(id, x, y);
  }
  function up(id: number,cancelled=false) {
    const game = gameRef.current;
    const kind = fingers.current.get(id)?.kind;
    fingers.current.delete(id);
    if (kind === 'move') {
      game.stickX = game.stickY = 0;
      game.run=false;
      setStick({ x: 0, y: 0, run:false });
    }
    if(kind==='jump') game.jumpHeld=false;
    if(kind==='attack')releaseAttack(id);
    if(kind==='riteDash'){if(cancelled)game.riteDashCancel('touch');else game.riteDashRelease('touch');}
  }
  const touches = (fn: typeof move) => (e: GestureResponderEvent) => {
    for (const t of e.nativeEvent.changedTouches) fn(t.identifier, t.pageX, t.pageY);
  };
  // React Native Web forwards lostpointercapture; native has its own
  // touch cancellation. Capture can disappear without pointerup/cancel.
  type CapturedViewProps=ViewProps&{onLostPointerCapture?:ViewProps['onPointerCancel']};
  const input: CapturedViewProps =
    Platform.OS === 'web'
      ? {
          onPointerDown: (e) => {
            if(!primaryPointerStart(e.nativeEvent.button))return;
            focusGameInput();
            (e.currentTarget as unknown as Element).setPointerCapture(e.nativeEvent.pointerId);
            down(e.nativeEvent.pointerId, e.nativeEvent.pageX, e.nativeEvent.pageY);
          },
          onPointerMove: (e) => {
            const event=e.nativeEvent;
            // Do not wait for the other button in a mouse chord to release.
            // up() is idempotent and keeps valid attack/Prayer release input.
            if(mousePrimaryReleased(event.pointerType,event.buttons)){up(event.pointerId);return;}
            move(event.pointerId,event.pageX,event.pageY);
          },
          onPointerUp: (e) => up(e.nativeEvent.pointerId),
          onPointerCancel: (e) => up(e.nativeEvent.pointerId,true),
          onLostPointerCapture: (e) => up(e.nativeEvent.pointerId,true),
        }
      : {
          onTouchStart: (e) => touches(down)(e),
          onTouchMove: (e) => touches(move)(e),
          onTouchEnd: (e) => {for(const t of e.nativeEvent.changedTouches)up(t.identifier);},
          onTouchCancel: clear,
        };
  function photoDown(id:number,x:number,y:number){
    if(!photoCamera.current||photoCloseContact.current||!Number.isFinite(x+y))return;
    const contact=photoContact.current;
    if(!contact){photoContact.current={id,x,y,dragged:false};return;}
    if(!photoPinch.current&&contact.id!==id){
      photoPinch.current=beginPhotoPinch(contact,{id,x,y},photoZoomRef.current);
      if(photoPinch.current)photoContact.current={...contact,dragged:true};
    }
  }
  function photoDrag(id:number,x:number,y:number){
    const contact=photoContact.current;if(!photoCamera.current||!contact)return;
    const pinch=photoPinch.current;
    if(pinch){
      const result=movePhotoPinch(pinch,id,x,y);if(!result)return;
      photoPinch.current=result.pinch;
      if(result.zoom!==photoZoomRef.current){photoZoomRef.current=result.zoom;setPhotoZoom(result.zoom);photoRedraw.current=true;}
      return;
    }
    const game=gameRef.current,result=photoMove({yaw:game.yaw,pitch:game.pitch},contact,id,x,y,cameraInvertedRef.current,cameraSensitivityRef.current,cameraVerticalRef.current);
    photoContact.current=result.contact;
    if(result.changed){game.yaw=result.camera.yaw;game.pitch=result.camera.pitch;photoRedraw.current=true;}
  }
  function photoEnd(id:number,cancelled=false){
    const pinch=photoPinch.current;
    if(pinch){
      const remaining=photoPinchRemaining(pinch,id);if(!remaining)return;
      photoPinch.current=null;photoContact.current=remaining;return;
    }
    const contact=photoContact.current;if(contact?.id!==id)return;
    if(photoTap(contact,id,cancelled))setPhotoChrome(v=>!v);
    photoContact.current=null;
  }
  const photoInput:CapturedViewProps=Platform.OS==='web'?{
    onPointerDown:e=>{if(!primaryPointerStart(e.nativeEvent.button))return;(e.currentTarget as unknown as Element).setPointerCapture(e.nativeEvent.pointerId);photoDown(e.nativeEvent.pointerId,e.nativeEvent.pageX,e.nativeEvent.pageY);},
    onPointerMove:e=>{
      const event=e.nativeEvent;
      if(mousePrimaryReleased(event.pointerType,event.buttons)){photoEnd(event.pointerId);return;}
      photoDrag(event.pointerId,event.pageX,event.pageY);
    },
    onPointerUp:e=>photoEnd(e.nativeEvent.pointerId),
    onPointerCancel:e=>photoEnd(e.nativeEvent.pointerId,true),
    onLostPointerCapture:e=>photoEnd(e.nativeEvent.pointerId,true),
  }:{
    onTouchStart:e=>touches(photoDown)(e),onTouchMove:e=>touches(photoDrag)(e),
    onTouchEnd:e=>{for(const t of e.nativeEvent.changedTouches)photoEnd(t.identifier);},
    onTouchCancel:()=>{photoContact.current=null;photoPinch.current=null;},
  };
  // A fresh release on the close button is authoritative. React Native
  // Web can swallow the synthesized click immediately after a captured
  // camera drag. Validate pointer ownership and slop before closing; a
  // keyboard/accessibility press remains available as a separate fallback.
  function photoExitDown(id:number,x:number,y:number){
    photoCloseAt.current=Date.now();
    if(!photoCamera.current||photoContact.current||photoCloseContact.current){photoCloseContact.current=null;return;}
    photoCloseContact.current=photoCloseStart(id,x,y);
  }
  function photoExitMove(id:number,x:number,y:number){
    photoCloseContact.current=photoCloseMove(photoCloseContact.current,id,x,y);
  }
  function photoExitEnd(id:number,x:number,y:number,cancelled=false){
    const contact=photoCloseContact.current;photoCloseAt.current=Date.now();
    if(contact?.id!==id)return false;
    photoCloseContact.current=null;
    if(photoContact.current||!photoCloseRelease(contact,id,x,y,cancelled))return false;
    closePhoto();return true;
  }
  const photoExitInput:ViewProps=Platform.OS==='web'?{
    onPointerDown:e=>{if(e.nativeEvent.button===0)photoExitDown(e.nativeEvent.pointerId,e.nativeEvent.pageX,e.nativeEvent.pageY);},
    onPointerMove:e=>photoExitMove(e.nativeEvent.pointerId,e.nativeEvent.pageX,e.nativeEvent.pageY),
    onPointerUp:e=>{if(photoExitEnd(e.nativeEvent.pointerId,e.nativeEvent.pageX,e.nativeEvent.pageY)){e.stopPropagation();e.preventDefault();}},
    onPointerLeave:e=>{photoExitEnd(e.nativeEvent.pointerId,e.nativeEvent.pageX,e.nativeEvent.pageY,true);},
    onPointerCancel:e=>{photoExitEnd(e.nativeEvent.pointerId,e.nativeEvent.pageX,e.nativeEvent.pageY,true);},
  }:{
    onTouchStart:e=>{for(const t of e.nativeEvent.changedTouches)photoExitDown(t.identifier,t.pageX,t.pageY);},
    onTouchMove:e=>{for(const t of e.nativeEvent.changedTouches)photoExitMove(t.identifier,t.pageX,t.pageY);},
    onTouchEnd:e=>{for(const t of e.nativeEvent.changedTouches)if(photoExitEnd(t.identifier,t.pageX,t.pageY)){e.stopPropagation();break;}},
    onTouchCancel:()=>{photoCloseContact.current=null;photoCloseAt.current=Date.now();},
  };
  // The HUD is a separate touch target, not a circle guessed from screen
  // coordinates. Act on contact, even if a camera/joystick finger is active.
  // Pressable's activation remains a fallback for keyboard/assistive input.
  function hudDirect(kind:'pause'|'hero'|'map'|'camera') {
    if(gameRef.current.paused || (kind==='camera'&&!centerAllowed(gameRef.current)) || (kind==='hero'&&(switchLocked(gameRef.current)||gameRef.current.nextHero===undefined)))return;
    hudContact.current[kind]={active:true,at:Date.now()};
    if(kind==='pause')pause();else if(kind==='map')openExploration();else if(kind==='camera')centerCamera();else change();
  }
  function hudEnd(kind:'pause'|'hero'|'map'|'camera') {
    if(hudContact.current[kind].active){
      hudContact.current[kind]={active:false,at:Date.now()};
      // Native mouse focus is assigned after pointerdown; restore on
      // pointerup too, while the direct action stays de-duplicated.
      focusGameInput();
    }
  }
  function hudFallback(kind:'pause'|'hero'|'map'|'camera',e:GestureResponderEvent) {
    const contact=hudContact.current[kind];
    const detail=(e.nativeEvent as unknown as {detail?:number}|undefined)?.detail??(e as unknown as {detail?:number}).detail;
    // Keyboard/assistive clicks are a new deliberate activation, not the
    // follow-up synthetic pointer click. Do not deaden Tab→Enter after a tap.
    const independentKey=Platform.OS==='web'&&detail===0;
    if(contact.active||(!independentKey&&Date.now()-contact.at<650)){
      // On touch web the native click may assign button focus after
      // pointerup. Consume the duplicate action, but restore focus now.
      focusGameInput();return;
    }
    if(gameRef.current.paused)return;
    if(kind==='pause')pause();else if(kind==='map')openExploration();else if(kind==='camera')centerCamera();else change();
  }
  return (
    <View style={styles.root}>
      <GLView key={revision} style={StyleSheet.absoluteFill} msaaSamples={2} onContextCreate={init} />
      {ready&&menuSaveError&&!map.paused?<View testID="solo-save-warning" pointerEvents="none" style={[styles.saveWarning,{top:top+4}]}><Text style={styles.saveWarningText}>Не удалось сохранить · открой паузу</Text></View>:null}
      {ready && !map.cinematic && !photoOpen && (
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill,{opacity:hudOpacity}]}>
          <View accessibilityLabel={'Миникарта. Живых духов: '+map.enemyMarkers.length} style={{ position: 'absolute', top, left, width: mapSize, height: mapSize }}>
            <MapArt {...map} />
          </View>
          <View style={[styles.gems, { left: left + mapSize + 10, top: top + 4 }]}>
            <Gem />
            <Text style={styles.count}>
              {count} / {crystalPositions.length}
            </Text>
          </View>
          <View testID="wallet-coins" accessibilityLabel={`Монеты: ${map.coins}`} pointerEvents="none" style={[styles.coinCard,{left:left+mapSize+10,top:top+25}]}><Text style={styles.coinText}>◉ {map.coins}</Text></View>
          <View testID="move-joystick" accessibilityLabel={(stick.run?'Джойстик движения · бег':'Джойстик движения')+(touchStickOrigin==='relative'?' · от касания':'')} style={[styles.joy, { left: cx - 57, top: cy - 57 },stick.run&&styles.joyRunning]}>
            {[0, 90, 180, 270].map((deg) => (
              <View
                key={deg}
                style={[
                  styles.direction,
                  { transform: [{ rotate: deg + 'deg' }, { translateY: -45 }] },
                ]}
              />
            ))}
            <View
              style={[styles.knob, { transform: [{ translateX: stick.x }, { translateY: stick.y }] }]}
            />
            {stick.run?<Text testID="touch-sprint-cue" pointerEvents="none" style={styles.joyRunLabel}>БЕГ</Text>:null}
          </View>
          <View testID="jump-control" accessibilityLabel={map.wallJumpReady?"Оттолкнуться от стены":map.gliding?(gliderControl==='toggle'?"Сложить планер":"Планер, отпусти для снижения"):map.gliderReady?(gliderControl==='toggle'?"Раскрыть планер":"Удерживай прыжок для планера"):"Прыжок"} style={[styles.button, { left: jx - 38, top: jy - 38, width: 76, height: 76 }]}>
            <ButtonIcon kind={map.gliding||map.gliderReady?"glide":"jump"} />
            <Text style={styles.controlLabel}>{map.wallJumpReady?"Оттолкнуться":map.gliding?(gliderControl==='toggle'?"Сложить":"Планер"):map.gliderReady?(gliderControl==='toggle'?"Раскрыть":"Держи"):"Прыжок"}</Text>
            {map.queued==='jump'&&<View pointerEvents="none" testID="queued-jump" style={styles.queuedBadge}/>}
          </View>
          <View
            testID={map.rite.active?'rite-dash':'dash-control'} accessibilityLabel={map.rite.active?'Рывок / удержание для Молитвы':'Рывок'}
            style={[
              styles.button,
              { left: sx - 30, top: sy - 30, width: 60, height: 60 },
              map.dash && styles.cooldown,
            ]}
          >
            <ButtonIcon kind="wind" />
            <Text style={styles.controlLabel}>{map.rite.active&&map.rite.gauge===4&&map.rite.phase==='idle'?'Молитва':'Рывок'}</Text>
            {map.queued==='dash'&&<View pointerEvents="none" testID="queued-dash" style={styles.queuedBadge}/>}
          </View>
          <View testID="slide-button" accessibilityLabel={map.parkourMode==='roll'?'Кувырок':'Скольжение'} style={[styles.button,{left:lx-27,top:ly-27,width:54,height:54},map.slide||map.roll?styles.active:!map.parkourReady?styles.cooldown:null]}>
            <ButtonIcon kind={map.parkourMode}/><Text style={styles.controlLabel}>{map.parkourMode==='slide'?'Скольж.':'Кувырок'}</Text>
          </View>
          <View testID={map.rite.active?'rite-attack':'attack-control'} accessibilityLabel={map.rite.active?'Обычная атака Юки':'Атака'} style={[styles.button, {left:ax-35,top:ay-35,width:70,height:70}, (map.combo===4||map.heavyActive||map.counter) && styles.active]}>
            <ButtonIcon kind="attack" />
            <Text style={styles.controlLabel}>{map.rite.active?'Удар':map.counter?'Ответ':map.heavyActive||map.queued==='heavy'?'Силовой':'Удар'}</Text>
            {(map.queued==='normal'||map.queued==='heavy')&&<View pointerEvents="none" testID="queued-attack" style={styles.queuedBadge}/>}
          </View>
          <View testID={map.rite.active?'rite-ultimate':'ultimate-control'} accessibilityLabel={map.rite.phase==='domain'&&map.rite.picks.length?'Завершить Клятвой':map.rite.active?'Область Юки':'Разрез'} style={[styles.button,{left:ux-31,top:uy-31,width:62,height:62},(map.charge===3||map.rite.phase==='domain'&&map.rite.picks.length>0)?styles.ultimate:styles.cooldown]}>
            <ButtonIcon kind="ultimate"/><Text style={styles.controlLabel}>{map.rite.phase==='domain'&&map.rite.picks.length>0?'Клятва':map.charge===3?(map.rite.active?'Область':'Разрез'):map.charge+'/3'}</Text>
            {map.queued==='ultimate'&&<View pointerEvents="none" testID="queued-ultimate" style={styles.queuedBadge}/>}
          </View>
          {!map.rite.active?<View testID="lissa-seal" style={[styles.button,{left:kx-28,top:ky-28,width:56,height:56},map.skillCooldown>0?styles.cooldown:map.skillActive?styles.active:null]}>
            <ButtonIcon kind="sigil"/><Text style={styles.controlLabel}>{map.skillCooldown>0?map.skillCooldown+'с':'Печать'}</Text>
            {map.queued==='skill'&&<View pointerEvents="none" testID="queued-skill" style={styles.queuedBadge}/>}
          </View>:<>
            {riteColors.map(i=><View key={i} testID={'rite-skill-'+i} accessibilityLabel={riteNames[i]+' · '+(map.rite.ready[i]?'готово':'ожидание')} pointerEvents="none" style={[styles.button,styles.riteSkill,{left:riteX(i)-riteRadius+1,top:riteY-riteRadius+1,width:(riteRadius-1)*2,height:(riteRadius-1)*2,backgroundColor:riteTints[i],opacity:map.rite.ready[i]?1:.64}]}>
              <Text style={styles.riteNumber}>{map.rite.cooldowns[i]>0?map.rite.cooldowns[i]+'с':i+1}</Text><Text style={styles.controlLabel}>{riteNames[i]}</Text>
            </View>)}
            <View testID="rite-status" pointerEvents="none" style={[styles.riteStatus,{top:riteY-riteRadius-29,left:riteCenter-105}]}>
              <Text style={styles.riteStatusText}>{map.rite.phase==='domain'?'Область '+map.rite.picks.length+'/3 · '+(map.rite.picks.length?'Клятва R · ':'')+map.rite.remain+'с':map.rite.phase==='prayer'?'Молитва · '+(2-map.rite.picks.length)+' навыка · '+map.rite.remain+'с':map.rite.phase==='finish'?map.rite.finishLabel:map.rite.gauge===4?'Молитва 4/4 · удержи / 2× рывок':'Молитва '+map.rite.gauge+'/4'}</Text>
              {map.rite.picks.length>0?<View style={styles.ritePicks}>{map.rite.picks.map((color,i)=><View key={i} style={[styles.ritePick,{backgroundColor:riteTints[color]}]}/>)}</View>:null}
            </View>
          </>}
          {showObjectives&&!map.ultimate?<View testID="main-progress" style={[styles.mainProgress,{top:top+(diagnostics?42:4),alignSelf:'center'}]}>
            {regionNotice&&map.partyBlocked!=='combat'&&!map.travelNotice&&!map.villageReturnNotice&&!map.shoreRecoveryNotice?<>
              <Text style={styles.mainTitle}>РЕГИОН</Text>
              <Text testID="region-arrival" numberOfLines={1} accessibilityLiveRegion="polite" style={styles.mainText}>{regionNotice}</Text>
            </>:<>
              <Text style={styles.mainTitle}>ОСНОВНАЯ ЦЕЛЬ · {map.mainComplete?'ВЫПОЛНЕНО':map.mainCount+'/3'}</Text>
              <Text style={styles.mainText}>{map.mainComplete?'Остров пройден · исследуй дальше':map.mainCount===3?'Отправляйся к святилищу':'Собери отмеченные кристаллы'}</Text>
            </>}
          </View>:null}
          {showObjectives&&!map.canRest&&!map.tideStoneNear&&!map.flowerWindNear&&map.trailHintNear<0&&!map.keeperNear&&!map.mechanicNear&&!map.shrineNear&&!map.stationNear&&!map.puzzleArea&&!map.trialArea&&!map.combatTrialArea&&!map.windCacheArea&&!map.amberCampNear&&!map.amberSatchelNear&&map.eastLanternNear<0&&map.isletVaneNear<0&&!map.travelNear&&!map.observationNear&&map.observationPostNear<0&&(trackKeeper||trackMechanic||trackObservation||trackNorth)&&!map.ultimate?<View testID="side-tracker" pointerEvents="none" style={[styles.questCard,{top:questCardTop,alignSelf:'center'},w>=600&&w<700&&{width:158,left:Math.max(left+196,(w-158)/2-22)}]}>
            {trackKeeper?<View testID="keeper-objective"><Text style={styles.questTitle}>Кристалл для Али</Text>
            <Text style={styles.questText}>{map.keeperQuest==='seeking'?'Найди первый кристалл на тропе (0/1)':'Вернись к Але (1/1)'}</Text></View>:null}
            {trackMechanic?<View testID="mechanic-objective"><Text style={styles.questTitle}>Ветер для Миро</Text>
            <Text style={styles.questText}>{map.mechanicQuest==='seeking'?'Запусти станцию (0/1)':'Вернись к Миро (1/1)'}</Text></View>:null}
            {trackObservation?<View testID="observation-objective"><Text style={styles.questTitle}>Наблюдения за ветром</Text><Text style={styles.questText}>{map.observationQuest==='return'?'Вернись к Лее (2/2)':`Осмотри флажки (${observationCount(map.observationMask)}/2)`}</Text></View>:null}
            {trackNorth?<View testID="north-watch-objective"><Text style={styles.questTitle}>{NORTH_WATCH.title}</Text><Text style={styles.questText}>{map.northQuest==='return'?'Вернись к Лее (2/2)':`Страж ${map.northMask&NORTH_SENTRY?'✓':'○'} · Испытание ${map.northMask&NORTH_TRIAL?'✓':'○'}`}</Text></View>:null}
          </View>:null}
          {map.ultimate?<Text style={[styles.ultimateTitle,{top:top+12,alignSelf:'center'}]}>РАСКОЛ НЕБА</Text>:null}
          <View style={[styles.vitals,{left:left+mapSize+10,top:top+45}]}>
            <Text style={styles.hearts}>{'♥'.repeat(Math.floor(map.hp))}<Text style={{color:'#ffffff55'}}>{'♥'.repeat(5-Math.floor(map.hp))}</Text>{map.hp%1!==0?<Text style={{fontSize:11}}> {map.hp.toFixed(1)}/5</Text>:null}</Text>
            <Text style={styles.status}>Духи {map.defeated}/{enemySpawns.length} {map.combo>0 ? ' · Комбо '+map.combo : ''}</Text>
            {!map.rite.active?<><View style={styles.shadowHeader}>
              <Text style={styles.status}>Тени</Text>
              <Text style={styles.shadowCount}>{[0,1,2].filter(v=>((map.shadows>>(v*6))&32)!==0).length}/3</Text>
            </View>
            <View style={styles.shadowRow} accessibilityLabel="Тени меча: фиолетовая, синяя и зелёная. Пунктирная рамка — вне радиуса возврата.">
              {[0,1,2].map(variant=>{
                const state=(map.shadows>>(variant*6))&63,remaining=state&31,reachable=(state&32)!==0;
                const color=['#c2a6ff','#80cfff','#9affca'][variant];
                return <View key={variant} style={[styles.shadowSlot,{opacity:remaining>0?(reachable?1:.64):.45}]}>
                  <ShadowSigil variant={variant} active={remaining>0} reachable={reachable}/>
                  <View style={styles.shadowTrack}><View style={{width:22*remaining/18,height:2,backgroundColor:color,borderRadius:1}}/></View>
                </View>;
              })}
            </View></>:<Text style={styles.status}>Юки · средняя дистанция</Text>}
          </View>
          {map.restNotice&&!map.villageReturnNotice&&!map.travelNotice&&!map.shoreRecoveryNotice?<Text pointerEvents="none" testID="rest-notice" accessibilityLiveRegion="polite" style={[styles.windHint,{bottom:riteNoticeBottom,left:shoreNoticeLeft,width:shoreNoticeWidth,textAlign:'center',fontSize:12}]}>Здоровье команды восстановлено</Text>:null}
          {map.villageReturnNotice?<Text pointerEvents="none" testID="village-return-notice" accessibilityLiveRegion="polite" style={[styles.windHint,{bottom:riteNoticeBottom,left:shoreNoticeLeft,width:shoreNoticeWidth,textAlign:'center',fontSize:12}]}>Центральная площадь</Text>:null}
          {map.travelNotice&&!map.travelNear?<Text testID="travel-notice" style={[styles.windHint,{bottom:riteNoticeBottom,alignSelf:'center',maxWidth:180,textAlign:'center'}]}>{map.travelZone==='islet'?'Южный островок':'Центральная площадь'}</Text>:null}
          {map.shoreRecoveryNotice?<Text pointerEvents="none" testID="shore-recovery" accessibilityLiveRegion="polite" style={[styles.windHint,{bottom:riteNoticeBottom,left:shoreNoticeLeft,width:shoreNoticeWidth,textAlign:'center',fontSize:12}]}>Ветер вернул тебя на берег</Text>:null}
          {(map.wallRunning||map.gliding||map.stamina<100)?<View pointerEvents="none" testID="party-stamina" accessibilityLabel={`Выносливость команды: ${map.stamina}%`} style={[styles.staminaCard,{bottom:riteStaminaBottom,alignSelf:'center'}]}>
            <Text style={styles.staminaLabel}>{map.stamina===0?'Нет выносливости':map.current?(map.terraceWindNear>=0?TERRACE_WIND_ROUTES[map.terraceWindNear].short:'Восходящий поток'):map.wallRunning?'Бег по стене':map.gliding?'Планер':'Выносливость'} · {map.stamina}%</Text>
            {map.wallRunning&&map.wallJumpReady?<Text testID="wall-run-action" style={styles.staminaLabel}>Прыжок — толчок</Text>:map.wallHint&&!map.rite.authoredShot&&!map.gliding&&!map.current&&map.stamina>0?<Text testID="wall-hint-recovering" style={styles.staminaLabel}>{WALL_RUN_APPROACH_HINT[wallRunControl]}</Text>:null}
            <View style={styles.staminaTrack}><View style={[styles.staminaFill,{width:`${map.stamina}%`,backgroundColor:map.stamina<20?'#ffcd79':'#9ef4d4'}]}/></View>
          </View>:map.terraceWindNear>=0?<Text pointerEvents="none" testID="terrace-wind-hint" style={[styles.windHint,{bottom:riteStaminaBottom,left:shoreNoticeLeft,width:shoreNoticeWidth,textAlign:'center',fontSize:12}]}>{TERRACE_WIND_ROUTES[map.terraceWindNear].name+(gliderControl==='toggle'?' · нажми прыжок при снижении':' · удерживай прыжок для планера')}</Text>:map.flowerWindBoost?<Text pointerEvents="none" testID="flower-wind-boost" style={[styles.windHint,{bottom:riteStaminaBottom,left:shoreNoticeLeft,width:shoreNoticeWidth,textAlign:'center',fontSize:12}]}>Попутный ветер</Text>:map.current?<Text style={[styles.windHint,{bottom:riteStaminaBottom,alignSelf:'center'}]}>Восходящий поток</Text>:map.wallHint&&!map.rite.authoredShot?<Text testID="wall-hint" style={[styles.windHint,{bottom:riteStaminaBottom,alignSelf:'center',maxWidth:220,textAlign:'center'}]}>{WALL_RUN_APPROACH_HINT[wallRunControl]}</Text>:null}
          {count === crystalPositions.length && (
            <Text style={[styles.win, { top: top + mapSize + 8, left }]}>Все кристаллы собраны!</Text>
          )}
        </Animated.View>
      )}
      {ready&&diagnostics&&!map.paused?(
        <View pointerEvents="none" style={[styles.frameBox,{top:top+3}]}>
          <Text style={styles.frameValue}>{frameStats?frameStats.rate+' кадр/с · '+frameStats.p95+' мс P95':'Замер цикла…'}</Text>
          <Text style={styles.frameNote}>Интервалы цикла · {map.quality==='high'?'Высокое':'Сбаланс.'}</Text>
        </View>
      ):null}
      <View
        ref={gameInputRef} testID="game-input" tabIndex={Platform.OS==='web'?-1:undefined}
        accessibilityLabel={Platform.OS==='web'?'Игровое поле':undefined}
        style={[StyleSheet.absoluteFill, Platform.OS === 'web' && ({ touchAction: 'none' } as ViewStyle)]}
        pointerEvents={photoOpen?'none':'auto'}
        {...input}
      />
      {photoOpen&&<View testID="photo-mode" style={StyleSheet.absoluteFill}>
        <View ref={photoSurfaceRef} testID="photo-surface" accessibilityLabel="Фоторежим: смахни для поворота камеры, два пальца для масштаба, коснись для скрытия меню" style={[StyleSheet.absoluteFill,Platform.OS==='web'&&({touchAction:'none'} as ViewStyle)]} {...photoInput}/>
        {photoChrome&&<>
          <View pointerEvents="none" style={[styles.photoHint,{left,top}]}><Text style={styles.photoHintText}>ФОТО · мир на паузе</Text><Text style={styles.photoHintDetail}>{Platform.OS==='web'?'Свайп / стрелки · 2 пальца / +− · H скрыть':'Свайп — обзор · два пальца — масштаб · тап — меню'}</Text></View>
          <View pointerEvents="box-none" testID="photo-zoom-tools" style={[styles.photoZoomRail,{bottom,alignSelf:'center'}]}>
            <WorldActionPressable testID="photo-zoom-out" accessibilityRole="button" accessibilityLabel="Отдалить фотографию" disabled={photoZoom===PHOTO_ZOOM_LEVELS[0]} style={[styles.photoZoomButton,photoZoom===PHOTO_ZOOM_LEVELS[0]&&styles.photoZoomDisabled]} onAction={()=>changePhotoZoom(-1)}><Text style={styles.photoZoomSign}>−</Text></WorldActionPressable>
            <WorldActionPressable testID="photo-zoom-reset" accessibilityRole="button" accessibilityLabel={'Масштаб '+photoZoom+'x. Сбросить масштаб'} style={[styles.photoZoomButton,styles.photoZoomReset]} onAction={()=>changePhotoZoom(0)}><Text testID="photo-zoom-value" style={styles.photoHintText}>{photoZoom}×</Text></WorldActionPressable>
            <WorldActionPressable testID="photo-zoom-in" accessibilityRole="button" accessibilityLabel="Приблизить фотографию" disabled={photoZoom===PHOTO_ZOOM_LEVELS[PHOTO_ZOOM_LEVELS.length-1]} style={[styles.photoZoomButton,photoZoom===PHOTO_ZOOM_LEVELS[PHOTO_ZOOM_LEVELS.length-1]&&styles.photoZoomDisabled]} onAction={()=>changePhotoZoom(1)}><Text style={styles.photoZoomSign}>＋</Text></WorldActionPressable>
          </View>
          <Pressable testID="photo-close" accessibilityRole="button" accessibilityLabel="Выйти из фоторежима" {...photoExitInput}
            onPress={e=>{
              // detail=0 is a non-pointer activation on the web. Ignore the
              // synthetic click for a cancelled/handled pointer, not keys.
              const detail=(e.nativeEvent as unknown as {detail?:number}).detail;
              if((Platform.OS==='web'&&detail===0)||(!photoCloseContact.current&&Date.now()-photoCloseAt.current>650))closePhoto();
            }} style={[styles.photoExit,{right,top}]}><Text style={styles.photoHintText}>Выйти{Platform.OS==='web'?' [Esc]':''}</Text></Pressable>
        </>}
      </View>}
      {ready && !map.cinematic && !map.paused && (
        <>
          {touchSprint==='manual'&&!map.ultimate?<WorldActionPressable testID="manual-sprint" accessibilityRole="switch" accessibilityLabel="Бег по кнопке" accessibilityState={{checked:manualSprint}} accessibilityHint="Включает бег при движении джойстиком, повторное нажатие отключает" onPointerSettled={focusGameInput} onAction={toggleManualSprint} style={({pressed})=>[styles.manualSprint,{left:mx-27,top:my-20},manualSprint&&styles.manualSprintOn,pressed&&{opacity:.82}]}>
            <Text style={[styles.manualSprintText,manualSprint&&styles.manualSprintTextOn]}>БЕГ</Text><Text style={[styles.manualSprintCaption,manualSprint&&styles.manualSprintTextOn]}>{manualSprint?'ВКЛ':'ВЫКЛ'}</Text>
          </WorldActionPressable>:null}
          {map.canRest&&map.restSite>=0&&!map.ultimate?<WorldActionPressable onPointerSettled={focusGameInput} testID="rest-shelter" accessibilityRole="button" accessibilityLabel="Отдохнуть и восстановить здоровье" style={({pressed})=>[styles.questCard,styles.questAction,{top:questCardTop,alignSelf:'center',opacity:pressed?.83:1},w>=600&&w<700&&{width:158,left:Math.max(left+196,(w-158)/2-22)}]} onAction={restAction}>
            <Text style={styles.questTitle}>{REST_SITES[map.restSite].name}</Text><Text style={styles.questText}>Отдохни и восстанови здоровье команды.</Text><Text style={styles.questCta}>Отдохнуть{Platform.OS==='web'?' [T]':''}</Text>
          </WorldActionPressable>:null}
          {map.tideStoneNear&&!map.ultimate?<WorldActionPressable onPointerSettled={focusGameInput} testID="tide-stone" accessibilityRole="button" accessibilityLabel="Поднять камень прилива" disabled={!map.canRaiseTideStone} style={({pressed})=>[styles.questCard,styles.questAction,{top:questCardTop,alignSelf:'center',opacity:pressed?.83:1},w>=600&&w<700&&{width:158,left:Math.max(left+196,(w-158)/2-22)}]} onAction={raiseTideStone}>
            <Text style={styles.questTitle}>Камень прилива</Text>
            <Text style={styles.questText}>{map.tideStoneReady?'Перепрыгни через бухту. Камень останется, пока ты рядом.':map.tideStoneActive?'Ветер поднимает камень.':'Силой ветра подними камень для короткой переправы.'}</Text>
            <Text style={styles.questCta}>{map.tideStoneReady?'Переправа открыта':map.tideStoneActive?'Камень движется':'Поднять'+(Platform.OS==='web'?' [T]':'')}</Text>
          </WorldActionPressable>:null}
          {map.flowerWindNear&&!map.ultimate?<WorldActionPressable onPointerSettled={focusGameInput} testID="flower-wind" accessibilityRole="button" accessibilityLabel="Разбудить Цветок ветра" disabled={!map.canStartFlowerWind} style={({pressed})=>[styles.questCard,styles.questAction,{top:questCardTop,alignSelf:'center',opacity:pressed?.83:1},w>=600&&w<700&&{width:158,left:Math.max(left+196,(w-158)/2-22)}]} onAction={wakeFlower}>
            <Text style={styles.questTitle}>Цветок ветра</Text>
            <Text style={styles.questText}>{map.flowerWindActive?'Лепестки летят к северной арке. Двигайся по ветру.':'Разбуди ветер: он поможет пробежать по лесной тропе.'}</Text>
            <Text style={styles.questCta}>{map.flowerWindActive?'Ветер дует':map.canStartFlowerWind?'Разбудить'+(Platform.OS==='web'?' [T]':''):'Пока недоступно'}</Text>
          </WorldActionPressable>:null}
          {map.trailHintNear>=0&&!map.ultimate?<WorldActionPressable onPointerSettled={focusGameInput} testID="trail-hint" accessibilityRole="button" accessibilityLabel={map.trailHintOpen?'Закрыть подсказку':'Прочитать указатель'} accessibilityState={{expanded:map.trailHintOpen}} style={({pressed})=>[styles.questCard,styles.questAction,{top:questCardTop,alignSelf:'center',opacity:pressed?.83:1},w>=600&&w<700&&{width:158,left:Math.max(left+196,(w-158)/2-22)}]} onAction={()=>inspectTrailHint(map.trailHintNear)}>
            <Text style={styles.questTitle}>{TRAIL_HINTS[map.trailHintNear].title}</Text>
            {map.trailHintOpen?<Text testID="trail-hint-text" accessibilityLiveRegion="polite" style={styles.questText}>{TRAIL_HINTS[map.trailHintNear].text}</Text>:null}
            <Text style={styles.questCta}>{map.trailHintOpen?'Закрыть':'Прочитать'}{Platform.OS==='web'?' [T]':''}</Text>
          </WorldActionPressable>:null}
          {(map.amberCampNear||map.amberSatchelNear)&&map.amberQuest!=='hidden'&&!map.ultimate?<WorldActionPressable onPointerSettled={focusGameInput} testID="amber-action" accessibilityRole="button" accessibilityLabel={map.amberSatchelNear?'Поднять сумку':map.amberQuest==='return'?'Вернуть сумку Орину':'Поговорить с Орином'} disabled={!map.canAmberAction} style={({pressed})=>[styles.questCard,styles.questAction,{top:questCardTop,alignSelf:'center',opacity:pressed?.83:1},w>=600&&w<700&&{width:158,left:Math.max(left+196,(w-158)/2-22)}]} onAction={talk}>
            <Text style={styles.questTitle}>{map.amberSatchelNear?'Потерянная сумка':'Орин · ветровой лагерь'}</Text>
            <Text style={styles.questText}>{map.amberSatchelNear?'Это сумка Орина':map.amberQuest==='offered'?'Я обронил сумку на северном повороте тропы. Поможешь?':map.amberQuest==='seeking'?'Сумка где-то у северной тропы':map.amberQuest==='return'?'Спасибо, теперь ничего не потеряю!':'Спасибо за помощь!'}</Text>
            <Text testID="amber-cta" style={styles.questCta}>{map.amberSatchelNear?'Поднять':map.amberQuest==='offered'?'Принять · +'+AMBER_CAMP.reward+' ◉':map.amberQuest==='return'?'Вернуть · +'+AMBER_CAMP.reward+' ◉':map.amberQuest==='complete'?'Задание выполнено':'Задание принято'}{map.canAmberAction&&Platform.OS==='web'?' [T]':''}</Text>
          </WorldActionPressable>:null}
          {map.eastLanternNear>=0&&!map.ultimate?<WorldActionPressable onPointerSettled={focusGameInput} testID="east-lantern" accessibilityRole="button" accessibilityLabel={map.canLightEastLantern?'Зажечь путевой огонь':'Путевой огонь'} disabled={!map.canLightEastLantern} style={({pressed})=>[styles.questCard,styles.questAction,{top:questCardTop,alignSelf:'center',opacity:pressed?.83:1},w>=600&&w<700&&{width:158,left:Math.max(left+196,(w-158)/2-22)}]} onAction={talk}>
            <Text style={styles.questTitle}>Три путевых огня</Text>
            <Text testID="east-lantern-progress" style={styles.questText}>{map.eastLanterns.lit===EAST_LANTERN_ALL?('Все огни зажжены · +'+EAST_LANTERN_REWARD+' ◉'):(EAST_LANTERNS[map.eastLanternNear].name+' · '+eastLanternCount(map.eastLanterns.lit)+'/3')}</Text>
            <Text style={styles.questCta}>{map.eastLanterns.lit&(1<<map.eastLanternNear)?'Огонь горит':map.canLightEastLantern?'Зажечь огонь'+(Platform.OS==='web'?' [T]':''):'Пока недоступно'}</Text>
          </WorldActionPressable>:null}
          {map.isletVaneNear>=0&&!map.ultimate?<WorldActionPressable onPointerSettled={focusGameInput} testID="islet-vane" accessibilityRole="button" accessibilityLabel="Повернуть флюгер" disabled={!map.canTurnVane} style={({pressed})=>[styles.questCard,styles.questAction,{top:questCardTop,alignSelf:'center',opacity:pressed?.83:1},w>=600&&w<700&&{width:158,left:Math.max(left+196,(w-158)/2-22)}]} onAction={talk}>
            <Text style={styles.questTitle}>Парные флюгеры</Text>
            <Text testID="islet-vane-progress" style={styles.questText}>{map.isletVanes===ISLET_VANES_SOLVED?('Решено · +'+ISLET_VANES_REWARD+' ◉'):('Направь стрелки друг к другу. '+(Number(vaneAligned(map.isletVanes,0))+Number(vaneAligned(map.isletVanes,1)))+'/2')}</Text>
            <Text style={styles.questCta}>{map.isletVanes===ISLET_VANES_SOLVED?'Обе стрелки совпали':('Сейчас: '+vaneName(map.isletVanes,map.isletVaneNear)+' · повернуть'+(Platform.OS==='web'?' [T]':''))}</Text>
          </WorldActionPressable>:null}
          {map.windCacheArea&&!map.ultimate?<WorldActionPressable onPointerSettled={focusGameInput} testID="wind-cache" accessibilityRole="button" accessibilityLabel="Поймать порыв ветра" disabled={!map.canStartWindCache} style={({pressed})=>[styles.questCard,styles.questAction,{top:questCardTop,alignSelf:'center',opacity:pressed?.83:1},w>=600&&w<700&&{width:158,left:Math.max(left+196,(w-158)/2-22)}]} onAction={talk}>
            <Text style={styles.questTitle}>{map.windCacheProgress==='complete'?'Ветряной поток':'Ветряной тайник'}</Text>
            <Text testID="wind-cache-progress" style={styles.questText}>{map.windCacheRewardedNow?`Тайник найден! +${WIND_CACHE_REWARD} ◉`:map.windCacheProgress==='complete'?'Тайник собран. Поток можно вызвать снова.':map.windCacheActive?'Поднимись в потоке, удерживай прыжок и лети к кольцу.':'Поймай поток и пролетай через воздушное кольцо на планере.'}</Text>
            <Text style={styles.questCta}>{map.windCacheActive?`Поток действует · ${map.windCacheRemaining} с`:map.canStartWindCache?('Поймать поток'+(map.windCacheProgress==='complete'?'':` · +${WIND_CACHE_REWARD} ◉`)+(Platform.OS==='web'?' [T]':'')):'Вернись к потоку'}</Text>
          </WorldActionPressable>:null}
          {map.combatTrialArea&&!map.windCacheArea&&!map.ultimate?<WorldActionPressable onPointerSettled={focusGameInput} testID="combat-trial" accessibilityRole="button" accessibilityLabel={map.combatTrialActive?'Отменить испытание духов':map.combatTrialCompleted?'Повторить испытание духов':'Начать испытание духов'} disabled={!map.combatTrialActive&&!map.canStartCombatTrial} style={({pressed})=>[styles.questCard,styles.questAction,{top:questCardTop,alignSelf:'center',opacity:pressed?.83:1},w>=600&&w<700&&{width:158,left:Math.max(left+196,(w-158)/2-22)}]} onAction={combatTrialAction}>
            <Text style={styles.questTitle}>Испытание духов{map.combatTrialActive?` · волна ${map.combatTrialStage}/2`:''}</Text>
            <Text testID="combat-trial-progress" style={styles.questText}>{map.combatTrialActive?map.combatTrialIntermission?'Приготовься к следующей волне':`Осталось духов: ${map.combatTrialRemaining} · не покидай круг`:map.combatTrialStatus==='won'?map.combatTrialRewardedNow?`Победа! +${COMBAT_TRIAL.reward} ◉`:'Повторная победа':map.combatTrialStatus==='failed'?(map.combatTrialFailure==='left'?'Ты вышел за пределы круга':map.combatTrialFailure==='death'?'Испытание прервано поражением':map.combatTrialFailure==='fall'?'Испытание прервано падением':'Испытание отменено'):`Две волны духов${map.combatTrialCompleted?'':` · +${COMBAT_TRIAL.reward} ◉`}`}</Text>
            <Text style={styles.questCta}>{map.combatTrialActive?'Отменить':map.canStartCombatTrial?(map.combatTrialCompleted?'Пройти снова':'Начать')+(Platform.OS==='web'?' [T]':''):map.combatTrialNear?'Сначала выйди из боя':'Вернись к старту'}</Text>
          </WorldActionPressable>:null}
          {map.travelNear&&map.isletVaneNear<0&&!map.trialArea&&!map.combatTrialArea&&!map.windCacheArea&&!map.ultimate?<WorldActionPressable onPointerSettled={focusGameInput} testID="travel-gate" accessibilityRole="button" accessibilityLabel={map.travelZone==='islet'?'Вернуться на площадь':'Перейти на островок'} disabled={!map.canTravel} style={({pressed})=>[styles.questCard,styles.questAction,{top:questCardTop,alignSelf:'center',opacity:pressed?.83:1},w>=600&&w<700&&{width:158,left:Math.max(left+196,(w-158)/2-22)}]} onAction={travelAction}>
            <Text style={styles.questTitle}>{map.travelZone==='islet'?'Врата на площадь':'Врата на южный островок'}</Text>
            <Text style={styles.questText}>{map.travelBlocked==='locked'?'Сначала активируй святилище ветра':map.travelBlocked==='cooldown'?'Переход завершён':map.travelBlocked==='combat'?'Сначала выйди из боя':map.travelBlocked==='busy'?'Остановись на земле':map.travelBlocked==='trial'?'Сначала закончи забег':map.travelZone==='islet'?'Возврат к центральной площади':'Островок открыт для исследования'}</Text>
            <Text style={styles.questCta}>{map.canTravel?(map.travelZone==='islet'?'Вернуться':'Перейти')+(Platform.OS==='web'?' [T]':''):map.travelBlocked==='locked'?'Закрыто':'Переход пока недоступен'}</Text>
          </WorldActionPressable>:null}
          {map.trialArea&&!map.combatTrialArea&&!map.windCacheArea&&!map.ultimate?<WorldActionPressable onPointerSettled={focusGameInput} testID="traversal-trial" accessibilityRole="button" accessibilityLabel={map.trialActive?'Отменить забег':map.trialCompleted?'Пройти забег снова':'Начать забег'} disabled={!map.trialActive&&!map.canStartTrial} style={({pressed})=>[styles.questCard,styles.questAction,{top:questCardTop,alignSelf:'center',opacity:pressed?.83:1},w>=600&&w<700&&{width:158,left:Math.max(left+196,(w-158)/2-22)}]} onAction={trialAction}>
            <Text style={styles.questTitle}>Ветряной забег{map.trialActive?` · ${map.trialRemaining} с`:''}</Text>
            <Text testID="trial-progress" style={styles.questText}>{map.trialActive?`Контрольные точки: ${map.trialNext}/${TRIAL_COUNT}`:map.trialStatus==='won'?`Финиш · ${map.trialElapsed.toFixed(1)} с${map.trialRewardedNow?` · +${TRIAL_REWARD} ◉`:''}`:map.trialStatus==='failed'?(map.trialFailure==='time'?'Время вышло':map.trialFailure==='fall'?'Забег прерван падением':map.trialFailure==='death'?'Забег прерван поражением':'Забег отменён'):`${TRIAL_COUNT} точки за ${TRIAL_SECONDS} с${map.trialCompleted?'':` · +${TRIAL_REWARD} ◉`}`}</Text>
            {map.trialBestTenths>0?<Text testID="trial-best" style={[styles.questText,{color:map.trialRecordNotice?'#ffde82':'#bdebd9',fontWeight:'700'}]}>{map.trialRecordNotice?'Новый рекорд! ':'Лучшее: '}{(map.trialBestTenths/10).toFixed(1)} с</Text>:map.trialCompleted?<Text testID="trial-best" style={styles.questText}>Рекорд ещё не записан</Text>:null}
            <Text style={styles.questCta}>{map.trialActive?'Отменить забег'+(Platform.OS==='web'?' [T]':''):map.canStartTrial?(map.trialCompleted?'Пройти снова':'Начать забег')+(Platform.OS==='web'?' [T]':''):map.trialStatus==='won'?'Испытание пройдено':'Вернись к старту'}</Text>
          </WorldActionPressable>:null}
          {!map.trialArea&&!map.combatTrialArea&&!map.windCacheArea&&!map.travelNear&&map.observationNear&&!map.northAvailable&&!map.ultimate?<WorldActionPressable onPointerSettled={focusGameInput} testID="leia-talk" accessibilityRole="button" accessibilityLabel={map.observationQuest==='return'?'Получить награду Леи':'Поговорить с Леей'} disabled={!map.canTalkObservation} style={({pressed})=>[styles.questCard,styles.questAction,{top:questCardTop,alignSelf:'center',opacity:pressed?.83:1},w>=600&&w<700&&{width:158,left:Math.max(left+196,(w-158)/2-22)}]} onAction={talk}>
            <Text style={styles.questTitle}>Лея · наблюдатель ветра</Text>
            <Text style={styles.questText}>{map.observationQuest==='offered'?'Осмотри два флажка на западе':map.observationQuest==='seeking'?`Наблюдения: ${observationCount(map.observationMask)}/2`:map.observationQuest==='return'?'Спасибо, теперь я знаю, откуда дует ветер!':'Оба наблюдения записаны'}</Text>
            <Text style={styles.questCta}>{map.observationQuest==='offered'?`Принять · +${LEIA.reward} ◉`:map.observationQuest==='return'?`Получить +${LEIA.reward} ◉`:map.observationQuest==='complete'?'Задание выполнено':'Задание принято'}{map.canTalkObservation&&Platform.OS==='web'?' [T]':''}</Text>
          </WorldActionPressable>:null}
          {!map.trialArea&&!map.combatTrialArea&&!map.windCacheArea&&!map.travelNear&&map.observationNear&&map.northAvailable&&!map.ultimate?<WorldActionPressable onPointerSettled={focusGameInput} testID="north-watch-talk" accessibilityRole="button" accessibilityLabel={map.northQuest==='return'?'Получить награду за Северный дозор':'Северный дозор Леи'} disabled={!map.canTalkNorth} style={({pressed})=>[styles.questCard,styles.questAction,{top:questCardTop,alignSelf:'center',opacity:pressed?.83:1},w>=600&&w<700&&{width:158,left:Math.max(left+196,(w-158)/2-22)}]} onAction={talk}>
            <Text style={styles.questTitle}>Лея · {NORTH_WATCH.title}</Text>
            <Text testID="north-watch-progress" style={styles.questText}>{map.northQuest==='offered'?'Победи стража и пройди испытание духов на севере.':map.northQuest==='return'?'Оба задания выполнены!':map.northQuest==='complete'?'Северный дозор завершён':`Страж ${map.northMask&NORTH_SENTRY?'✓':'○'} · Испытание ${map.northMask&NORTH_TRIAL?'✓':'○'} · ${northCount(map.northMask)}/2`}</Text>
            <Text style={styles.questCta}>{map.northQuest==='offered'?`Принять · +${NORTH_WATCH.reward} ◉`:map.northQuest==='return'?`Получить +${NORTH_WATCH.reward} ◉`:map.northQuest==='complete'?'Задание выполнено':'Задание принято'}{map.canTalkNorth&&Platform.OS==='web'?' [T]':''}</Text>
          </WorldActionPressable>:null}
          {!map.trialArea&&!map.combatTrialArea&&!map.windCacheArea&&!map.travelNear&&map.observationPostNear>=0&&!map.ultimate?<WorldActionPressable onPointerSettled={focusGameInput} testID="observation-post" accessibilityRole="button" accessibilityLabel={map.canObservePost?'Осмотреть флажок':'Флажок осмотрен'} disabled={!map.canObservePost} style={({pressed})=>[styles.questCard,styles.questAction,{top:questCardTop,alignSelf:'center',opacity:pressed?.83:1},w>=600&&w<700&&{width:158,left:Math.max(left+196,(w-158)/2-22)}]} onAction={talk}>
            <Text style={styles.questTitle}>Флажок · {observationCount(map.observationMask)}/2</Text>
            <Text style={styles.questText}>{map.observationMask&(1<<map.observationPostNear)?'Наблюдение записано':'Узнай направление ветра'}</Text>
            <Text style={styles.questCta}>{map.canObservePost?'Осмотреть'+(Platform.OS==='web'?' [T]':''):map.observationQuest==='return'?'Вернись к Лее':'Найди второй флажок'}</Text>
          </WorldActionPressable>:null}
          {!map.trialArea&&!map.combatTrialArea&&!map.windCacheArea&&map.mechanicNear&&map.mechanicQuest!=='complete'&&!map.ultimate?<WorldActionPressable onPointerSettled={focusGameInput} testID="mechanic-talk" accessibilityRole="button" accessibilityLabel={map.mechanicQuest==='return'?'Получить награду Миро':map.mechanicQuest==='seeking'?'Задание Миро уже принято':'Поговорить с Миро'} accessibilityState={{disabled:!map.canTalkMechanic}} disabled={!map.canTalkMechanic} style={({pressed})=>[styles.questCard,styles.questAction,{top:questCardTop,alignSelf:'center',opacity:map.canTalkMechanic?(pressed?.83:1):.88}]} onAction={talk}>
            <Text style={styles.questTitle}>Миро · механик</Text>
            <Text style={styles.questText}>{map.mechanicQuest==='offered'?'Запусти ветряную станцию':map.mechanicQuest==='seeking'?'Станция ещё не запущена (0/1)':'Ветер вернулся, спасибо!'}</Text>
            <Text style={styles.questCta}>{map.mechanicQuest==='offered'?'Принять · +15 ◉':map.mechanicQuest==='seeking'?'Задание принято':'Получить +15 ◉'}{map.canTalkMechanic&&Platform.OS==='web'?' [T]':''}</Text>
          </WorldActionPressable>:!map.trialArea&&!map.combatTrialArea&&!map.windCacheArea&&map.mechanicNear&&map.mechanicQuest==='complete'&&!map.ultimate?<View testID="mechanic-complete" pointerEvents="none" style={[styles.questCard,{top:questCardTop,alignSelf:'center'}]}><Text style={styles.questTitle}>Миро · спасибо за помощь!</Text><Text style={styles.questText}>Задание выполнено · +{MECHANIC.reward} ◉</Text></View>:null}
          {!map.trialArea&&!map.combatTrialArea&&!map.windCacheArea&&map.puzzleArea&&!map.ultimate?<WorldActionPressable onPointerSettled={focusGameInput} testID="wind-puzzle" accessibilityRole="button" accessibilityLabel={map.puzzleMask===3?'Ветряная головоломка решена':map.canStartPuzzle?'Запустить механизм':'Ветряная головоломка'} disabled={!map.canStartPuzzle} style={({pressed})=>[styles.questCard,styles.questAction,{top:questCardTop,alignSelf:'center',opacity:pressed?.83:1},w>=600&&w<700&&{width:158,left:Math.max(left+196,(w-158)/2-22)}]} onAction={talk}>
            <Text style={styles.questTitle}>Ветряная головоломка · {puzzleCount(map.puzzleMask)}/2</Text>
            <Text style={styles.questText}>{map.puzzleMask===3?(map.collected&puzzleRewardBit()?'Кристалл найден':'Кристалл открыт во дворе'):map.puzzleNear>=0&&(map.puzzleMask&(1<<map.puzzleNear))?'Механизм запущен. Найди второй.':'Запусти два механизма ветром'}</Text>
            <Text style={styles.questCta}>{map.canStartPuzzle?'Запустить · или силовой удар'+(Platform.OS==='web'?' [T]':''):map.puzzleMask===3?'Головоломка решена':'Подойди или направь силовой удар'}</Text>
          </WorldActionPressable>:null}
          {!map.trialArea&&!map.combatTrialArea&&!map.windCacheArea&&map.stationNear&&!map.ultimate?<WorldActionPressable onPointerSettled={focusGameInput} testID="wind-station" accessibilityRole="button" accessibilityLabel={map.stationActive?'Ветер запущен':'Запустить ветер'} disabled={!map.canStartStation} style={({pressed})=>[styles.questCard,styles.questAction,{top:questCardTop,alignSelf:'center',opacity:map.stationActive?1:map.canStartStation?(pressed?.83:1):.7}]} onAction={talk}>
            <Text style={styles.questTitle}>Ветряная станция</Text>
            <Text style={styles.questText}>{map.stationActive?'Поток открыт · поднимись и лети':'Или направь силовой удар в лопасти'}</Text>
            <Text style={styles.questCta}>{map.stationActive?'Ветер запущен':'Запустить ветер'+(Platform.OS==='web'?' [T]':'')}</Text>
          </WorldActionPressable>:null}
          {!map.trialArea&&!map.combatTrialArea&&!map.windCacheArea&&map.shrineNear&&!map.mainComplete&&!map.ultimate?<WorldActionPressable onPointerSettled={focusGameInput} testID="main-shrine" accessibilityRole="button" accessibilityLabel="Активировать святилище" disabled={!map.canFinishMain} style={({pressed})=>[styles.questCard,styles.questAction,{top:questCardTop,alignSelf:'center',opacity:map.canFinishMain?(pressed?.83:1):.7}]} onAction={talk}>
            <Text style={styles.questTitle}>Святилище ветра</Text>
            <Text style={styles.questText}>{map.mainCount===3?'Все кристаллы собраны!':`Не хватает кристаллов: ${3-map.mainCount}`}</Text>
            <Text style={styles.questCta}>{map.mainCount===3?'Активировать'+(Platform.OS==='web'?' [T]':''):'Следуй за голубыми метками'}</Text>
          </WorldActionPressable>:null}
          {!map.trialArea&&!map.combatTrialArea&&!map.windCacheArea&&map.keeperNear&&map.keeperQuest!=='complete'&&!map.ultimate?<WorldActionPressable onPointerSettled={focusGameInput} testID="keeper-talk" accessibilityRole="button" accessibilityLabel={map.keeperQuest==='return'?'Получить награду':map.keeperQuest==='seeking'?'Задание Али уже принято':'Поговорить с Алей'} accessibilityState={{disabled:!map.canTalk}} disabled={!map.canTalk} style={({pressed})=>[styles.questCard,styles.questAction,{top:questCardTop,alignSelf:'center',opacity:map.canTalk?(pressed?.83:1):.88}]} onAction={talk}>
            <Text style={styles.questTitle}>Аля · хранитель ветра</Text>
            <Text style={styles.questText}>{map.keeperQuest==='offered'?'Найди первый кристалл на тропе':map.keeperQuest==='seeking'?'Первый кристалл ещё не найден (0/1)':'Спасибо, путешественник! (1/1)'}</Text>
            <Text style={styles.questCta}>{map.keeperQuest==='offered'?'Принять · +25 ◉':map.keeperQuest==='seeking'?'Задание принято':'Получить +25 ◉'}{map.canTalk&&Platform.OS==='web'?' [T]':''}</Text>
          </WorldActionPressable>:!map.trialArea&&!map.combatTrialArea&&!map.windCacheArea&&map.keeperNear&&map.keeperQuest==='complete'&&!map.ultimate?<View testID="keeper-complete" pointerEvents="none" style={[styles.questCard,{top:questCardTop,alignSelf:'center'}]}><Text style={styles.questTitle}>Аля · спасибо за помощь!</Text><Text style={styles.questText}>Задание выполнено · +{KEEPER.reward} ◉</Text></View>:null}
          {guidance&&!map.ultimate?<WorldActionPressable onPointerSettled={focusGameInput} testID="waypoint-hud" accessibilityRole="button" accessibilityLabel={`Снять метку: ${guidance.label}`} onAction={()=>{setWaypointId(null);focusGameInput();}} style={[styles.waypointHud,{top:top+mapSize+(count===crystalPositions.length?36:5),left,width:mapSize}]}>
            <Text numberOfLines={1} style={styles.waypointName}>{guidance.throughGate?'Через врата':guidance.label}</Text>
            <View style={styles.waypointRow}><Text style={[styles.waypointArrow,{transform:[{rotate:`${guidance.angle}deg`}]}]}>{guidance.near?'•':'▲'}</Text><Text testID="waypoint-distance" style={styles.waypointDistance}>{guidance.near?'Рядом':guidance.distance+' м'}</Text><Text style={styles.waypointClose}>×</Text></View>
          </WorldActionPressable>:null}
          <Pressable testID="minimap-open" accessibilityRole="button" accessibilityLabel="Открыть карту острова"
            style={{position:'absolute',top,left,width:mapSize,height:mapSize,borderRadius:mapSize/2}}
            onPointerDown={Platform.OS==='web'?e=>{if(e.nativeEvent.button===0)hudDirect('map');}:undefined}
            onTouchStart={Platform.OS!=='web'?()=>hudDirect('map'):undefined}
            onPointerUp={()=>hudEnd('map')} onPointerCancel={()=>hudEnd('map')}
            onTouchEnd={()=>hudEnd('map')} onTouchCancel={()=>hudEnd('map')}
            onPressOut={()=>hudEnd('map')} onPress={e=>hudFallback('map',e)}/>
          {w>=500?<Pressable testID="camera-center" accessibilityRole="button" accessibilityLabel="Камера за персонажем" accessibilityState={{disabled:!map.canCenterCamera}} disabled={!map.canCenterCamera}
            style={[styles.hudTarget,{right:right+119,top:top-2,width:48,height:48}]}
            onPointerDown={Platform.OS==='web'?e=>{if(e.nativeEvent.button===0)hudDirect('camera');}:undefined}
            onTouchStart={Platform.OS!=='web'?()=>hudDirect('camera'):undefined}
            onPointerUp={()=>hudEnd('camera')} onPointerCancel={()=>hudEnd('camera')}
            onTouchEnd={()=>hudEnd('camera')} onTouchCancel={()=>hudEnd('camera')}
            onPressOut={()=>hudEnd('camera')} onPress={e=>hudFallback('camera',e)}>
            {({pressed})=><Animated.View pointerEvents="none" style={[styles.button,{position:'relative',width:36,height:36,opacity:map.canCenterCamera?hudOpacity:.42},pressed&&styles.hudPressed]}><ButtonIcon kind="camera"/></Animated.View>}
          </Pressable>:null}
          <Pressable accessibilityRole="button" accessibilityLabel="Настройки"
            pressRetentionOffset={16}
            style={[styles.hudTarget,{right:right+49,top:top-10,width:64,height:64}]}
            onPointerDown={Platform.OS==='web'?e=>{if(e.nativeEvent.button===0)hudDirect("pause");}:undefined}
            onTouchStart={Platform.OS!=='web'?()=>hudDirect("pause"):undefined}
            onPointerUp={()=>hudEnd("pause")} onPointerCancel={()=>hudEnd("pause")}
            onTouchEnd={()=>hudEnd("pause")} onTouchCancel={()=>hudEnd("pause")}
            onPressOut={()=>hudEnd("pause")} onPress={e=>hudFallback("pause",e)}>
            {({pressed})=><Animated.View pointerEvents="none" style={[styles.button,{position:'relative',width:44,height:44,opacity:hudOpacity},pressed&&styles.hudPressed]}><ButtonIcon kind="pause" /></Animated.View>}
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Сменить персонажа"
            accessibilityState={{disabled:map.switchLocked||map.nextHero===undefined}} disabled={map.switchLocked||map.nextHero===undefined}
            pressRetentionOffset={16}
            style={[styles.hudTarget,{right:right-10,top:top+50,width:76,height:76}]}
            onPointerDown={Platform.OS==='web'?e=>{if(e.nativeEvent.button===0)hudDirect("hero");}:undefined}
            onTouchStart={Platform.OS!=='web'?()=>hudDirect("hero"):undefined}
            onPointerUp={()=>hudEnd("hero")} onPointerCancel={()=>hudEnd("hero")}
            onTouchEnd={()=>hudEnd("hero")} onTouchCancel={()=>hudEnd("hero")}
            onPressOut={()=>hudEnd("hero")} onPress={e=>hudFallback("hero",e)}>
            {({pressed})=><Animated.View pointerEvents="none" style={[{width:56,height:56,opacity:map.nextHero===undefined?.38:map.switchLocked?.55:hudOpacity},pressed&&styles.hudPressed]}><Portrait index={map.nextHero??map.hero} /></Animated.View>}
          </Pressable>
        </>
      )}
      {(!ready || failed || map.paused) && !photoOpen && (
        <View style={styles.veil}>
          {ready&&!failed&&helpOpen?<ControlHelp height={h} rite={map.rite.active} onClose={closeHelp}/>:ready&&!failed&&diagnosticsOpen?<DiagnosticsPanel stats={activityStats} quality={map.quality} onClear={resetDiagnostics} onClose={closeDiagnostics} rite={map.rite.active} height={h}/>:ready&&!failed&&partyOpen?<PartyPanel formation={map.party} blocked={map.partyBlocked} onToggle={id=>editParty(id)} onLead={id=>editParty(id,true)} onClose={closeParty}/>:ready&&!failed&&explorationOpen?<ExplorationMap world={map} width={w} height={h} onClose={closeExploration} waypointId={waypointId} onWaypoint={setWaypointId} customPoint={customPoint} onCustomPoint={setCustomPoint} hideCompleted={hideCompleted} onHideCompleted={setHideCompleted} trail={trailSnapshot} onTrailRecording={toggleTrailRecording} onTrailVisibility={toggleTrailVisibility} onTrailClear={clearTrail} places={personalPlaces} placesVisible={personalPlacesVisible} onPlacesVisible={setPersonalPlacesVisible} onAddPlace={addPlace} onRemovePlace={removePlace} onRenamePlace={renamePlace}/>:ready&&!failed&&journalOpen?<QuestJournal progress={map} waypointId={waypointId} onWaypoint={setWaypointId} tracking={tracking} onTrack={selectTracking} onClose={closeJournal} compact={small} height={h}/>:ready&&!failed&&returnConfirm?<View testID="village-return-confirmation" style={styles.card}>
            <Text style={styles.title}>Вернуться в деревню?</Text>
            <Text style={styles.text}>Ветер перенесёт тебя на центральную площадь. Здоровье, выносливость и весь прогресс сохранятся.</Text>
            <View style={styles.pauseActions}>
              <Pressable testID="village-return-cancel" accessibilityRole="button" style={styles.journalOpenButton} onPress={closeVillageReturn}><Text style={styles.journalOpenLabel}>Отмена</Text></Pressable>
              <Pressable testID="village-return-confirm" accessibilityRole="button" style={styles.cta} onPress={confirmVillageReturn}><Text style={styles.label}>Вернуться</Text></Pressable>
            </View>
          </View>:ready&&!failed&&restartConfirm?<View testID="restart-confirmation" accessibilityLabel="Подтверждение удаления прогресса" style={styles.card}>
            <Text style={styles.title}>Начать заново?</Text>
            <Text style={styles.text}>Кристаллы ({count}), монеты ({map.coins}), задания, испытания, исследование и личные места будут сброшены без возможности отмены.</Text>
            <Text style={styles.resetNote}>Настройки и состав команды сохранятся.</Text>
            <View style={styles.pauseActions}>
              <Pressable testID="restart-cancel" accessibilityRole="button" accessibilityLabel="Отмена сброса прогресса" style={styles.cta} onPress={closeRestart}><Text style={styles.label}>Отмена</Text></Pressable>
              <Pressable testID="restart-confirm" accessibilityRole="button" accessibilityLabel="Удалить прогресс и начать заново" style={styles.resetDanger} onPress={confirmRestart}><Text style={styles.resetDangerText}>Удалить прогресс</Text></Pressable>
            </View>
          </View>:<View testID="pause-menu" style={[styles.card,small&&{gap:4,padding:8,maxWidth:520},menuSaveError&&h<350&&{gap:2,paddingVertical:6}]}>
            {ready&&h<350?<View style={{flexDirection:'row',alignItems:'center',gap:7}}><Gem/><Text style={[styles.title,{fontSize:21}]}>Остров ветров</Text></View>:<><Gem/><Text style={styles.title}>Остров ветров</Text></>}
            {failed ? (
              <>
                <Text style={styles.text}>Не удалось открыть 3D-сцену</Text>
                <Pressable
                  style={styles.cta}
                  onPress={() => {
                    setFailed(false);
                    setReady(false);
                    restart((v) => v + 1);
                  }}
                >
                  <Text style={styles.label}>Повторить</Text>
                </Pressable>
              </>
            ) : !ready ? (
              <Text style={styles.text}>Загружаем остров…</Text>
            ) : (
              <>
                {menuSaveError&&session?<View style={styles.saveRetryRow}>
                  <Text style={[styles.text,styles.saveRetrySummary]}>{heroes[map.hero].name} · Кристаллы {count} / {crystalPositions.length}</Text>
                  <Text testID="solo-save-error" accessibilityLiveRegion="polite" style={styles.saveRetryNote}>Мир не сохранён</Text>
                  <Pressable testID="solo-save-retry" accessibilityRole="button" accessibilityLabel="Повторить сохранение" style={styles.saveRetryButton} onPress={retrySoloSave}><Text style={styles.saveRetryLabel}>Повторить сохранение</Text></Pressable>
                </View>:<Text style={styles.text}>
                  {heroes[map.hero].name} · Кристаллы {count} / {crystalPositions.length}
                </Text>}
                <WorldActionPressable testID="controls-help-open" accessibilityRole="button" accessibilityLabel="Управление и подсказки" onAction={openHelp} style={styles.helpLink}>
                  <Text style={styles.helpLinkLabel}>Управление и подсказки ▸</Text>
                </WorldActionPressable>
                <View style={styles.qualityGroup}>
                  <Text style={styles.qualityTitle}>Качество графики</Text>
                  <View style={styles.qualityRow}>
                    {(['balanced','high'] as const).map((quality) => (
                      <Pressable key={quality} testID={'quality-'+quality} accessibilityRole="button" accessibilityState={{selected:map.quality===quality}} aria-pressed={map.quality===quality}
                        style={[styles.qualityOption,map.quality===quality&&styles.qualitySelected]}
                        onPress={()=>{gameRef.current.quality=quality;saveQuality(quality);frameMeter.current.reset();setFrameStats(undefined);setMap(snapshot(gameRef.current));}}>
                        <Text style={[styles.qualityLabel,map.quality===quality&&styles.qualitySelectedLabel]}>
                          {quality==='high'?'Высокое':'Сбаланс.'}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                  <View style={styles.settingToggles}>
                  <Pressable accessibilityRole="switch" accessibilityLabel="Счётчик FPS (цикл)" accessibilityState={{checked:diagnostics}} aria-checked={diagnostics} style={styles.diagnosticToggle}
                    onPress={()=>{const enabled=!diagnosticsRef.current;diagnosticsRef.current=enabled;frameMeter.current.reset();setFrameStats(undefined);setDiagnostics(enabled);}}>
                    <Text style={styles.diagnosticText}>Счётчик FPS (цикл) · {diagnostics?'ВКЛ':'ВЫКЛ'}</Text>
                    <View style={[styles.diagnosticDot,diagnostics&&styles.diagnosticDotOn]}/>
                  </Pressable>
                  {diagnostics?<Pressable testID="ability-diagnostics-open" accessibilityRole="button" accessibilityLabel="Замеры по действиям" style={[styles.diagnosticToggle,h<350&&{paddingHorizontal:6}]} onPress={openDiagnostics}><Text style={[styles.diagnosticText,{color:'#a5e8df',textDecorationLine:'underline'}]}>{h<350?'Замеры':'Замеры по действиям'}</Text></Pressable>:null}
                  <Pressable accessibilityRole="switch" accessibilityLabel="Инверсия камеры" accessibilityState={{checked:cameraInverted}} aria-checked={cameraInverted} style={styles.diagnosticToggle}
                    onPress={()=>{const value=!cameraInvertedRef.current;cameraInvertedRef.current=value;setCameraInverted(value);saveCameraInversion(value);}}>
                    <Text style={styles.diagnosticText}>Инверсия X · {cameraInverted?'ВКЛ':'ВЫКЛ'}</Text>
                    <View style={[styles.diagnosticDot,cameraInverted&&styles.diagnosticDotOn]}/>
                  </Pressable>
                  <WorldActionPressable testID="camera-vertical" accessibilityRole="button" accessibilityLabel={'Инверсия вертикали: '+CAMERA_VERTICAL_LABEL[cameraVertical]} accessibilityHint="Как X — вместе с горизонтальной осью; ВКЛ или ВЫКЛ — независимо" style={[styles.diagnosticToggle,styles.stableVerticalToggle]} onAction={toggleCameraVertical}>
                    <Text numberOfLines={1} style={styles.diagnosticText}>Ось Y · {CAMERA_VERTICAL_LABEL[cameraVertical]}</Text><Text style={styles.sensitivityCycle}>↻</Text>
                  </WorldActionPressable>
                  <Pressable testID="camera-sensitivity" accessibilityRole="button" accessibilityLabel={'Чувствительность камеры: '+CAMERA_SENSITIVITY_LABEL[cameraSensitivity]} accessibilityHint="Нажми для переключения между низкой, средней и высокой чувствительностью" style={styles.diagnosticToggle}
                    onPress={()=>{const value=nextCameraSensitivity(cameraSensitivityRef.current);cameraSensitivityRef.current=value;setCameraSensitivity(value);saveCameraSensitivity(value);}}>
                    <Text style={styles.diagnosticText}>Чувств. камеры · {CAMERA_SENSITIVITY_LABEL[cameraSensitivity]}</Text>
                    <Text style={styles.sensitivityCycle}>↻</Text>
                  </Pressable>
                  <WorldActionPressable testID="glider-control" accessibilityRole="button" accessibilityLabel={'Планер: '+GLIDER_CONTROL_LABEL[gliderControl]} accessibilityHint="Переключить удержание и нажатие" style={styles.diagnosticToggle} onAction={toggleGliderControl}>
                    <Text style={styles.diagnosticText}>Планер · {GLIDER_CONTROL_LABEL[gliderControl]}</Text><Text style={styles.sensitivityCycle}>↻</Text>
                  </WorldActionPressable>
                  <WorldActionPressable testID="wall-run-control" accessibilityRole="button" accessibilityLabel={'Бег по стене: '+WALL_RUN_CONTROL_LABEL[wallRunControl]} accessibilityHint="Авто: удерживай движение к стене; вдоль стены: укажи боковое направление" style={styles.diagnosticToggle} onAction={toggleWallRunControl}>
                    <Text style={styles.diagnosticText}>Стены · {WALL_RUN_CONTROL_LABEL[wallRunControl]}</Text><Text style={styles.sensitivityCycle}>↻</Text>
                  </WorldActionPressable>
                  <WorldActionPressable testID="touch-sprint-control" accessibilityRole="button" accessibilityLabel={'Бег джойстиком: '+TOUCH_SPRINT_LABEL[touchSprint]} accessibilityHint="Лёгкий — у края джойстика; обычный — дальше края; по кнопке — отдельный переключатель бега" style={[styles.diagnosticToggle,styles.stableSprintToggle]} onAction={toggleTouchSprint}>
                    <Text style={styles.diagnosticText}>Бег · {TOUCH_SPRINT_LABEL[touchSprint]}</Text><Text style={styles.sensitivityCycle}>↻</Text>
                  </WorldActionPressable>
                  <WorldActionPressable testID="touch-stick-origin" accessibilityRole="button" accessibilityLabel={'Начало движения джойстика: '+TOUCH_STICK_ORIGIN_LABEL[touchStickOrigin]} accessibilityHint="Центр — движение от центра круга; касание — начинается с нейтрального положения, веди палец от первой точки" style={[styles.diagnosticToggle,styles.stableStickToggle]} onAction={toggleTouchStickOrigin}>
                    <Text numberOfLines={1} style={styles.diagnosticText}>Стик · {touchStickOrigin==='relative'?'Палец':'Центр'}</Text><Text style={styles.sensitivityCycle}>↻</Text>
                  </WorldActionPressable>
                  <Pressable testID="photo-open" accessibilityRole="button" accessibilityLabel="Фоторежим" accessibilityState={{disabled:!photoAllowed(map.paused,map.partyBlocked,map.windCacheActive)}} disabled={!photoAllowed(map.paused,map.partyBlocked,map.windCacheActive)} style={[styles.diagnosticToggle,!photoAllowed(map.paused,map.partyBlocked,map.windCacheActive)&&{opacity:.42}]} onPress={openPhoto}>
                    <Text style={[styles.diagnosticText,{color:'#ffe4a8'}]}>Фоторежим{photoAllowed(map.paused,map.partyBlocked,map.windCacheActive)?' ▸':map.partyBlocked==='combat'?' · вне боя':' · после движения'}</Text>
                  </Pressable>
                  <Pressable testID="objective-hud-toggle" accessibilityRole="switch" accessibilityLabel="Цели на экране" accessibilityState={{checked:showObjectives}} aria-checked={showObjectives} style={styles.diagnosticToggle}
                    onPress={()=>{const value=!showObjectives;setShowObjectives(value);saveObjectiveHud(value);}}>
                    <Text style={styles.diagnosticText}>Цели на экране · {showObjectives?'ВКЛ':'ВЫКЛ'}</Text>
                    <View style={[styles.diagnosticDot,showObjectives&&styles.diagnosticDotOn]}/>
                  </Pressable>
                  <Pressable accessibilityRole="button" accessibilityLabel="Громкость эффектов" style={styles.diagnosticToggle}
                    onPress={()=>{const value=soundLevelRef.current===1?.5:soundLevelRef.current===.5?0:1;soundLevelRef.current=value;setSoundLevel(value);saveSoundLevel(value);syncSound(gameRef.current,value);}}>
                    <Text style={styles.diagnosticText}>Эффекты · {soundLevel===0?'ВЫКЛ':Math.round(soundLevel*100)+'%'}</Text>
                    <View style={[styles.diagnosticDot,soundLevel>0&&styles.diagnosticDotOn]}/>
                  </Pressable>
                  </View>
                </View>
                <View style={styles.pauseNavigation}>
                  <Pressable testID="party-open" accessibilityRole="button" accessibilityLabel="Команда" style={styles.journalOpenButton} onPress={openParty}><Text style={styles.journalOpenLabel}>Команда</Text></Pressable>
                  <Pressable testID="journal-open" accessibilityRole="button" accessibilityLabel="Журнал заданий" style={styles.journalOpenButton} onPress={openJournal}><Text style={styles.journalOpenLabel}>Журнал заданий</Text></Pressable>
                  <WorldActionPressable testID="pause-map" accessibilityRole="button" accessibilityLabel="Карта из паузы" disabled={map.cinematic} style={[styles.journalOpenButton,map.cinematic&&{opacity:.42}]} onAction={openExploration}><Text style={styles.journalOpenLabel}>Карта</Text></WorldActionPressable>
                  <Pressable testID="pause-resume" accessibilityRole="button" style={[styles.cta,small&&{paddingHorizontal:19}]} onPress={pause}><Text style={styles.label}>Продолжить</Text></Pressable>
                </View>
                <View style={styles.pauseFooter}>
                <Pressable testID="village-return-open" accessibilityRole="button" accessibilityLabel="Вернуться в деревню" accessibilityState={{disabled:!!map.villageReturnBlocked}} disabled={!!map.villageReturnBlocked} style={{opacity:map.villageReturnBlocked?.45:1}} onPress={openVillageReturn}>
                  <Text style={styles.villageReturnLabel}>{map.villageReturnBlocked?'В деревню · '+villageReturnLabel(map.villageReturnBlocked):'Вернуться в деревню ↗'}</Text>
                </Pressable>
                <Pressable testID="restart-open" accessibilityRole="button" accessibilityLabel="Начать заново" hitSlop={8} onPress={openRestart}>
                  <Text style={styles.reset}>Начать заново</Text>
                </Pressable>
                {onMainMenu?<WorldActionPressable testID="pause-main-menu" accessibilityRole="button" onAction={returnMainMenu}><Text style={styles.villageReturnLabel}>Главное меню ↗</Text></WorldActionPressable>:null}
                </View>

              </>
            )}
            {onMainMenu&&(!ready||failed)?<WorldActionPressable testID="loading-main-menu" accessibilityRole="button" onAction={returnMainMenu}><Text style={styles.villageReturnLabel}>Главное меню ↗</Text></WorldActionPressable>:null}
          </View>}
        </View>
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  riteSkill:{borderColor:'#ffe5ac',borderWidth:1},riteNumber:{color:'#fff8e4',fontSize:17,fontWeight:'900'},riteStatus:{position:'absolute',width:210,minHeight:24,paddingHorizontal:5,paddingVertical:3,alignItems:'center',justifyContent:'center',borderRadius:8,backgroundColor:'#221e38e6',borderColor:'#d9c6a066',borderWidth:1},riteStatusText:{fontSize:11,fontWeight:'700',color:'#fff8e4',textAlign:'center'},ritePicks:{flexDirection:'row',gap:4},ritePick:{width:11,height:4,borderRadius:2,borderWidth:1,borderColor:'#fff5cc'},
  saveWarning:{position:'absolute',alignSelf:'center',paddingHorizontal:10,paddingVertical:5,borderRadius:8,backgroundColor:'#653e3be8',borderWidth:1,borderColor:'#efb99b',zIndex:8},saveWarningText:{color:'#fff1d7',fontSize:11,fontWeight:'800'},
  saveRetryRow:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',justifyContent:'center',gap:6,width:'100%'},saveRetrySummary:{fontSize:12,lineHeight:18},
  saveRetryNote:{fontSize:12,color:'#ffd9b7',fontWeight:'700'},saveRetryButton:{borderWidth:1,borderColor:'#efb99b',borderRadius:8,paddingHorizontal:7,paddingVertical:3,backgroundColor:'#653e3b'},saveRetryLabel:{color:'#fff1d7',fontSize:12,fontWeight:'800'},
  pauseFooter:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',justifyContent:'center',gap:10},villageReturnLabel:{color:'#ffe4a8',fontSize:11,fontWeight:'800'},
  photoHint:{position:'absolute',backgroundColor:'#163743bb',borderRadius:8,paddingHorizontal:9,paddingVertical:5},
  photoExit:{position:'absolute',backgroundColor:'#163743dd',borderRadius:10,paddingHorizontal:12,paddingVertical:10,borderWidth:1,borderColor:'#d9efe1b0'},
  photoZoomRail:{position:'absolute',flexDirection:'row',gap:6},
  photoZoomButton:{width:44,height:38,backgroundColor:'#163743dd',borderRadius:9,borderWidth:1,borderColor:'#d9efe1b0',alignItems:'center',justifyContent:'center'},
  photoZoomReset:{width:62},photoZoomDisabled:{opacity:.4},photoZoomSign:{fontSize:21,fontWeight:'800',color:'#fff4da'},
  photoHintText:{color:'#fff4da',fontSize:12,fontWeight:'800'},photoHintDetail:{fontSize:10,color:'#e2f1e8'},
  mainProgress:{position:'absolute',width:180,borderRadius:9,borderColor:'#8ce3eba0',borderWidth:1,backgroundColor:'#174856de',paddingHorizontal:6,paddingVertical:4,alignItems:'center'},
  mainTitle:{fontSize:10,color:'#a6f1ff',fontWeight:'900'},
  mainText:{fontSize:10,color:'#edfff7',textAlign:'center'},
  coinCard:{position:'absolute',backgroundColor:'#254c53d9',borderRadius:7,paddingHorizontal:7,paddingVertical:1},
  coinText:{color:'#ffdc80',fontSize:12,fontWeight:'800'},
  waypointHud:{position:'absolute',borderRadius:9,padding:4,backgroundColor:'#163743d9',borderColor:'#ffe4a8aa',borderWidth:1},waypointName:{fontSize:10,fontWeight:'700',color:'#fff0c1',textAlign:'center'},waypointRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:3},waypointArrow:{fontSize:12,color:'#ffe19c'},waypointDistance:{fontWeight:'800',fontSize:11,color:'#fff8e6'},waypointClose:{fontSize:15,color:'#d5e8e4'},
  questCard:{position:'absolute',width:180,borderRadius:12,borderColor:'#d8efd1a0',borderWidth:1,backgroundColor:'#204e4ae8',paddingHorizontal:9,paddingVertical:7,gap:3},
  questAction:{borderColor:'#ffe1a0',borderWidth:1.5},
  questTitle:{fontSize:12,color:'#fff6d8',fontWeight:'800'},
  questText:{fontSize:11,color:'#edf8e8',lineHeight:13},
  questCta:{fontSize:11,color:'#ffdb82',fontWeight:'800'},
  root: { flex: 1, backgroundColor: '#75caf2', overflow: 'hidden' },
  gems: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    height: 36,
    borderRadius: 24,
    backgroundColor: '#132f51aa',
    borderWidth: 1,
    borderColor: '#fffad999',
  },
  count: { fontSize: 16, fontWeight: '700', color: 'white' },
  joy: {
    position: 'absolute',
    height: 114,
    width: 114,
    borderRadius: 60,
    borderWidth: 2,
    borderColor: '#ffffff9e',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#15274144',
  },
  manualSprint:{position:'absolute',width:54,height:40,borderRadius:13,borderWidth:1.5,borderColor:'#d7fff4ad',backgroundColor:'#153351cc',alignItems:'center',justifyContent:'center',gap:1},
  manualSprintOn:{backgroundColor:'#a5e8df',borderColor:'#eefff7'},
  manualSprintText:{fontSize:12,color:'#e6fff6',fontWeight:'900'},
  manualSprintCaption:{fontSize:9,color:'#bedbe5',fontWeight:'800'},
  manualSprintTextOn:{color:'#123d4c'},
  joyRunning:{borderColor:'#a5e8df'},
  joyRunLabel:{position:'absolute',bottom:1,color:'#e6fff6',fontSize:8,fontWeight:'900',backgroundColor:'#153351cc',paddingHorizontal:4,borderRadius:4},
  direction: {
    position: 'absolute',
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderBottomWidth: 7,
    borderColor: 'transparent',
    borderBottomColor: '#ffffffcf',
  },
  knob: {
    width: 49,
    height: 49,
    borderRadius: 25,
    borderWidth: 2,
    borderColor: '#fff',
    backgroundColor: '#ffffff91',
  },
  button: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 60,
    borderWidth: 2,
    borderColor: '#fff9e2d9',
    backgroundColor: '#13274375',
  },
  hudTarget:{position:'absolute',alignItems:'center',justifyContent:'center'},
  hudPressed:{opacity:.72,transform:[{scale:.95}]},
  active: { backgroundColor: '#ffa624bc' },
  queuedBadge:{position:'absolute',top:3,right:5,width:9,height:9,borderRadius:6,borderWidth:1,borderColor:'#fff9e2',backgroundColor:'#ffc267',shadowColor:'#fff5ca',shadowRadius:4,shadowOpacity:.85},
  cooldown:{opacity:.46},
  ultimate:{backgroundColor:"#219f9bdb",borderColor:"#eeffd4",borderWidth:3},
  ultimateTitle:{position:"absolute",fontSize:21,fontWeight:"900",letterSpacing:2,color:"#fffbe2",textShadowColor:"#116879",textShadowRadius:10},
  controlLabel:{color:'#fff',fontSize:10,fontWeight:'700',position:'absolute',bottom:6},
  vitals:{position:'absolute',backgroundColor:'#132f51aa',borderRadius:12,paddingHorizontal:9,paddingVertical:4},
  hearts:{color:'#ffe2a8',fontSize:17,fontWeight:'700'},
  status:{color:'#fff',fontSize:11,fontWeight:'600'},
  shadowHeader:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginTop:5,borderTopWidth:1,borderTopColor:'#ffffff30',paddingTop:3},
  shadowCount:{color:'#e6fff6',fontSize:10,fontWeight:'700'},
  shadowRow:{flexDirection:'row',gap:5,alignItems:'center',justifyContent:'space-between',marginTop:2},
  shadowSlot:{alignItems:'center',width:24},
  shadowTrack:{height:2,width:22,backgroundColor:'#ffffff25',borderRadius:1,overflow:'hidden'},

  staminaCard:{position:'absolute',backgroundColor:'#164959df',borderColor:'#b9ffef99',borderWidth:1,borderRadius:12,paddingHorizontal:10,paddingVertical:6,width:150},
  staminaLabel:{color:'#effff4',fontSize:10,fontWeight:'700',textAlign:'center'},
  staminaTrack:{height:4,backgroundColor:'#ffffff30',borderRadius:3,overflow:'hidden',marginTop:4},
  staminaFill:{height:4,borderRadius:3},
  windHint:{position:'absolute',backgroundColor:'#164959ca',borderColor:'#b9ffef',borderWidth:1,borderRadius:18,padding:7,color:'#e6fff6',fontWeight:'700'},

  win: {
    position: 'absolute',
    color: 'white',
    fontWeight: '700',
    backgroundColor: '#1a365da1',
    borderRadius: 10,
    padding: 8,
  },
  veil: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#11263c73',
  },
  card: {
    alignItems: 'center',
    gap: 8,
    width: '90%',
    maxWidth: 380,
    padding: 14,
    borderRadius: 25,
    backgroundColor: '#153351f5',
    borderWidth: 1,
    borderColor: '#fff2c9',
  },
  title: { fontSize: 25, fontWeight: '700', color: '#fff6da' },
  text: { textAlign: 'center', color: '#eff9ff', fontSize: 15, lineHeight: 21 },
  frameBox:{position:'absolute',alignSelf:'center',paddingHorizontal:10,paddingVertical:5,borderRadius:9,backgroundColor:'#091f36d9',borderWidth:1,borderColor:'#9cc2d977',alignItems:'center'},
  frameValue:{fontSize:12,fontWeight:'700',color:'#f9edc3'},
  frameNote:{fontSize:9,color:'#d2e7fb'},
  settingToggles:{flexDirection:'row',flexWrap:'wrap',justifyContent:'center',alignItems:'center',gap:2},
  diagnosticToggle:{flexDirection:'row',alignItems:'center',gap:7,paddingVertical:3,paddingHorizontal:9},
  // The chosen label must not move this flex-wrap cell under a released
  // pointer: its synthetic click could otherwise activate the next card.
  stableVerticalToggle:{width:126,flexShrink:0,justifyContent:'center'},
  stableStickToggle:{width:112,flexShrink:0,justifyContent:'center'},
  stableSprintToggle:{width:126,flexShrink:0,justifyContent:'center'},
  diagnosticText:{fontSize:12,color:'#d2e7fb',fontWeight:'600'},
  sensitivityCycle:{fontSize:14,color:'#a5e8df',fontWeight:'800'},
  diagnosticDot:{width:8,height:8,borderRadius:4,backgroundColor:'#647b98'},
  diagnosticDotOn:{backgroundColor:'#9affca'},
  qualityGroup: { width: '100%', gap: 5, alignItems:'center' },
  qualityTitle: {fontSize:12,color:'#afc8e4',fontWeight:'600'},
  qualityRow: {flexDirection:'row',gap:4,borderRadius:12,padding:3,backgroundColor:'#091f36'},
  qualityOption: {borderRadius:9,paddingHorizontal:13,paddingVertical:7},
  qualitySelected:{backgroundColor:'#d9eaff'},
  qualityLabel:{color:'#d2e7fb',fontWeight:'600',fontSize:13},
  qualitySelectedLabel:{color:'#183451'},
  pauseActions:{flexDirection:'row',alignItems:'center',gap:8},
  pauseNavigation:{width:'100%',flexDirection:'row',flexWrap:'wrap',alignItems:'center',justifyContent:'center',gap:6},
  helpLink:{borderRadius:8,paddingVertical:6,paddingHorizontal:12,borderWidth:1,borderColor:'#a5e8df77'},helpLinkLabel:{fontSize:12,fontWeight:'800',color:'#d7fff4'},
  journalOpenButton:{borderWidth:1,borderColor:'#a5e8df',borderRadius:18,paddingVertical:10,paddingHorizontal:14},
  journalOpenLabel:{fontSize:13,fontWeight:'800',color:'#d7fff4'},
  cta: { backgroundColor: '#ffe4a8', borderRadius: 30, paddingHorizontal: 32, paddingVertical: 11 },
  label: { color: '#183451', fontSize: 17, fontWeight: '700' },
  reset: { color: '#d2e7fb', fontWeight: '600' },
  resetNote:{fontSize:12,textAlign:'center',color:'#b8ded9'},
  resetDanger:{borderRadius:18,paddingVertical:11,paddingHorizontal:12,borderWidth:1,borderColor:'#efaaa7',backgroundColor:'#653c49'},
  resetDangerText:{fontSize:13,fontWeight:'800',color:'#ffd9d6'},
});
