import { LEIA,observationCount } from '@/game/observation';
import { TRIAL_COUNT,TRIAL_SECONDS,TRIAL_REWARD } from '@/game/traversal-trial';
import { puzzleCount,puzzleRewardBit } from '@/game/wind-puzzle';
import { ExplorationMap } from '@/game/Map';
import { QuestJournal } from '@/game/QuestJournal';
import { trackedSide, type SideTrack } from '@/game/journal';
import { readTracking, saveTracking } from '@/game/journal-preference';
import { MECHANIC } from '@/game/mechanic';
import { GLView, type ExpoWebGLRenderingContext } from 'expo-gl';
import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  AppState,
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

import { dragCamera } from '@/game/camera-input';
import { readCameraInversion, saveCameraInversion } from '@/game/camera-preference';
import { PartyPanel } from '@/game/PartyPanel';
import { readParty,saveParty } from '@/game/party-preference';
import type { HeroId } from '@/game/party';
import { heroes } from '@/game/hero';
import { crystalPositions, enemySpawns } from '@/game/island';
import { renderer } from '@/game/render';
import { FrameMeter, type FrameStats } from '@/game/performance';
import { enemyMarkerSnapshot } from '@/game/minimap';
import { UltimateAudio } from '@/game/ultimate-audio';
import { StrokeAudio } from '@/game/stroke-audio';
import { readSoundLevel, saveSoundLevel } from '@/game/sound-preference';

// Keep the controls clear of the leading shock front. They return as
// the player regains the usual follow camera.
const cinematicLeft=ULT_DURATION-ULT_HUD_MOUNT;

type Finger = { kind: 'move' | 'camera' | 'jump' | 'attack'; x: number; y: number };
const snapshot = (g: Game, enemyMap=enemyMarkerSnapshot(g.enemies)) => ({
  ...enemyMap,
  x: g.x,
  z: g.z,
  yaw: g.yaw,face:g.face,
  collected: g.collected,
  hero: g.hero,party:g.formationParty,partyBlocked:g.partyBlocked,nextHero:g.nextHero,
  keeperQuest:g.keeperQuest,keeperNear:g.keeperNear,canTalk:g.canTalk,mechanicQuest:g.mechanicQuest,mechanicNear:g.mechanicNear,canTalkMechanic:g.canTalkMechanic,coins:g.coins,observationQuest:g.observationQuest,observationMask:g.observationMask,observationNear:g.observationNear,observationPostNear:g.observationPostNear,canTalkObservation:g.canTalkObservation,canObservePost:g.canObservePost,
  stationActive:g.stationActive,stationNear:g.stationNear,canStartStation:g.canStartStation,mainCount:g.mainCount,mainComplete:g.mainComplete,shrineNear:g.shrineNear,canFinishMain:g.canFinishMain,
  paused: g.paused, shoreRecoveryNotice:g.shoreRecoveryNotice,travelZone:g.travelZone,travelNear:g.travelNear,canTravel:g.canTravel,travelBlocked:g.travelNear?g.travelBlocked:null,travelNotice:g.travelNotice,trialStatus:g.trialStatus,trialFailure:g.trialFailure,trialNext:g.trialNext,trialCompleted:g.trialCompleted,trialRewardedNow:g.trialRewardedNow,trialActive:g.trialActive,trialNear:g.trialNear,trialArea:g.trialArea,canStartTrial:g.canStartTrial,trialRemaining:g.trialRemaining,trialElapsed:Math.round(g.trialElapsed*10)/10,puzzleMask:g.puzzleMask,puzzleNear:g.puzzleNear,puzzleArea:g.puzzleArea,canStartPuzzle:g.canStartPuzzle,
  quality: g.quality,
  wallRunning:g.wallRunning,wallJumpReady:g.wallJumpReady,wallHint:g.wallHint, slide:g.slideLeft>0, slideReady:g.slideReady,roll:g.rollLeft>0,parkourMode:g.parkourMode,parkourReady:g.parkourReady, stamina:g.staminaPercent, hp:g.hp, defeated:g.defeated, dash:g.dashUsed && g.air || g.dashCooldown>0, combo:g.attackLeft>0?g.combo:0, gliding:g.gliding, current:g.inCurrent, charge:g.charge, ultimate:g.ultimateLeft>0, cinematic:g.ultimateLeft>cinematicLeft,skillCooldown:Math.ceil(g.skillCooldown),skillActive:g.skillLeft>0,heavyActive:g.heavyLeft>0||g.heavyQueued,queued: g.queuedAction,counter:g.counterMode||g.time<=g.counterUntil,shadows:g.shadowStatus(),
});
export default function Island() {
  const [initialGame]=useState(()=>{const game=new Game();game.restoreProgress(readProgress());game.restoreParty(readParty());return game;});
  const gameRef = useRef(initialGame);
  const lastProgress=useRef({observation:{stage:initialGame.observationQuest,mask:initialGame.observationMask},trial:initialGame.trialCompleted,puzzle:initialGame.puzzleMask,collected:initialGame.collected,mechanic:initialGame.mechanicQuest,station:initialGame.stationActive,keeper:initialGame.keeperQuest,currency:initialGame.currency,main:{crystals:initialGame.mainCrystals,complete:initialGame.mainComplete}});
  const persistQuest=useCallback((game:Game)=>{
    if(lastProgress.current.observation.stage!==game.observationQuest||lastProgress.current.observation.mask!==game.observationMask||lastProgress.current.trial!==game.trialCompleted||lastProgress.current.puzzle!==game.puzzleMask||lastProgress.current.collected!==game.collected||lastProgress.current.mechanic!==game.mechanicQuest||lastProgress.current.station!==game.stationActive||lastProgress.current.keeper!==game.keeperQuest||lastProgress.current.currency!==game.currency||lastProgress.current.main.crystals!==game.mainCrystals||lastProgress.current.main.complete!==game.mainComplete){
      const state={observation:{stage:game.observationQuest,mask:game.observationMask},trial:game.trialCompleted,puzzle:game.puzzleMask,collected:game.collected,mechanic:game.mechanicQuest,station:game.stationActive,keeper:game.keeperQuest,currency:game.currency,main:{crystals:game.mainCrystals,complete:game.mainComplete}};lastProgress.current=state;saveProgress(state);
    }
  },[]);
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
  const [ready, setReady] = useState(false);
  const [hudOpacity] = useState(() => new Animated.Value(1));
  const lastHudOpacity = useRef(1);
  const [failed, setFailed] = useState(false);
  const [diagnostics, setDiagnostics] = useState(false);
  const [tracking,setTracking]=useState(readTracking);
  const [partyOpen,setPartyOpen]=useState(false);
  const partyRef=useRef(false);
  const [journalOpen,setJournalOpen]=useState(false);
  const journalRef=useRef({open:false,wasPaused:false});
  const [explorationOpen,setExplorationOpen]=useState(false);
  const explorationRef=useRef({open:false,wasPaused:false});
  const selectTracking=useCallback((track:SideTrack)=>{setTracking(track);saveTracking(track);},[]);
  const [cameraInverted, setCameraInverted] = useState(readCameraInversion);
  const cameraInvertedRef = useRef(cameraInverted);
  const [frameStats,setFrameStats] = useState<FrameStats|undefined>();
  const diagnosticsRef = useRef(false);
  const frameMeter = useRef(new FrameMeter());
  const [revision, restart] = useState(0);
  const [stick, setStick] = useState({ x: 0, y: 0 });
  const fingers = useRef(new Map<number, Finger>());
  const stop = useRef(() => {});
  const hudContact = useRef({pause:{active:false,at:0},hero:{active:false,at:0},map:{active:false,at:0}});
  const { width: w, height: h } = useWindowDimensions();
  // Keep the camera aware of logical HUD size, independent of pixel density.
  const viewSize=useRef({width:w,height:h});
  useEffect(()=>{viewSize.current={width:w,height:h};},[w,h]);
  const safe = useSafeAreaInsets();
  const left = safe.left + 16,
    right = safe.right + 16,
    top = safe.top + 14,
    bottom = safe.bottom + 20;
  const small = h < 420 || w < 500;
  const mapSize = small ? 85 : 106;
  const cx = left + (small ? 66 : 84),
    cy = h - bottom - (small ? 62 : 78);
  const jx = w - right - 44,
    jy = h - bottom - 45,
    sx = jx - 85,
    sy = jy - 19,
    ax = jx, ay = jy - 90,
    ux=sx, uy=sy-76,
    kx=h<350?sx-72:jx, ky=h<350?uy:ay-74,
    lx=sx-72, ly=sy+3;
  // A return notice occupies the real free gap between the joystick and
  // parkour control, rather than covering the latter on compact phones.
  const shoreNoticeWidth=Math.min(220,Math.max(100,lx-27-cx-57-16));
  const shoreNoticeLeft=Math.max(cx+65,Math.min((w-shoreNoticeWidth)/2,lx-35-shoreNoticeWidth));
  const count = map.collected.toString(2).split('1').length - 1;
  const trackKeeper=trackedSide(tracking,'keeper',map.keeperQuest),trackMechanic=trackedSide(tracking,'mechanic',map.mechanicQuest),trackObservation=trackedSide(tracking,'observation',map.observationQuest);

  const clear = useCallback(() => {
    const game = gameRef.current;
    fingers.current.clear();
    game.clear();
    setStick({ x: 0, y: 0 });

  }, []);
  const pause = useCallback(() => {
    const game = gameRef.current;
    if(!game.paused)game.partyPauseBlock=game.partyBlocked;
    clear();
    game.paused = !game.paused;
    if(!game.paused){game.partyPauseBlock=null;partyRef.current=false;setPartyOpen(false);}
    syncSound(game);
    if(!game.paused){hudContact.current.pause={active:false,at:0};hudContact.current.map={active:false,at:0};}
    frameMeter.current.reset();
    setMap(snapshot(game));
  }, [clear,syncSound]);
  const openJournal=useCallback(()=>{
    if(journalRef.current.open||explorationRef.current.open||partyRef.current)return;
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
    if(explorationRef.current.open||journalRef.current.open||partyRef.current)return;
    const game=gameRef.current;
    if(game.ultimateLeft>cinematicLeft)return;
    explorationRef.current={open:true,wasPaused:game.paused};
    if(!game.paused)pause();
    setExplorationOpen(true);
  },[pause]);
  const closeExploration=useCallback(()=>{
    if(!explorationRef.current.open)return;
    const previous=explorationRef.current.wasPaused;
    explorationRef.current={open:false,wasPaused:false};setExplorationOpen(false);
    if(!previous&&gameRef.current.paused)pause();
  },[pause]);
  const change = useCallback(() => {
    const game = gameRef.current;
    if(game.switchHero()){saveParty(game.formationParty);setMap(snapshot(game));}
  }, []);
  const openParty=useCallback(()=>{if(!gameRef.current.paused||journalRef.current.open||explorationRef.current.open)return;partyRef.current=true;setPartyOpen(true);},[]);
  const closeParty=useCallback(()=>{partyRef.current=false;setPartyOpen(false);},[]);
  const editParty=useCallback((id:HeroId,lead=false)=>{const game=gameRef.current;if(lead?game.selectPartyLead(id):game.togglePartyMember(id)){saveParty(game.formationParty);setMap(snapshot(game));}},[]);
  const travelAction=useCallback(()=>{
    const game=gameRef.current;
    if(!game.travel())return false;
    fingers.current.clear();setStick({x:0,y:0});setMap(snapshot(game));return true;
  },[]);
  const talk=useCallback(()=>{
    const game=gameRef.current;
    if(travelAction())return;
    if(game.finishMain()||game.talkKeeper()||game.talkMechanic()||game.startStation()||game.startPuzzle()||game.talkObservation()||game.observeWindPost()||game.startTrial()){persistQuest(game);setMap(snapshot(game));}
  },[persistQuest,travelAction]);
  const trialAction=useCallback(()=>{
    const game=gameRef.current;
    if(game.trialActive?game.cancelTrial():game.startTrial()){persistQuest(game);setMap(snapshot(game));}
  },[persistQuest]);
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
          const shoreCount=game.shoreRecoveryCount;
          game.update(dt);
          if(game.shoreRecoveryCount!==shoreCount){fingers.current.clear();setStick({x:0,y:0});}
          persistQuest(game);
          scene.draw(game,viewSize.current);
          const alpha=ultimateHudOpacity(game.ultimateLeft);
          if(alpha!==lastHudOpacity.current){hudOpacity.setValue(alpha);lastHudOpacity.current=alpha;}
          if(diagnosticsRef.current&&!game.paused){
            const sample=frameMeter.current.frame(now);
            if(sample)setFrameStats(sample);
          }
          if (now - hud > 105) {
            hud = now;
            const enemyMap=enemyMarkerSnapshot(game.enemies);
            setMap((prev) =>
              prev.travelZone===game.travelZone&&prev.travelNear===game.travelNear&&prev.canTravel===game.canTravel&&prev.travelBlocked===(game.travelNear?game.travelBlocked:null)&&prev.travelNotice===game.travelNotice&&prev.observationQuest===game.observationQuest&&prev.observationMask===game.observationMask&&prev.observationNear===game.observationNear&&prev.observationPostNear===game.observationPostNear&&prev.canTalkObservation===game.canTalkObservation&&prev.canObservePost===game.canObservePost&&prev.trialStatus===game.trialStatus&&prev.trialFailure===game.trialFailure&&prev.trialNext===game.trialNext&&prev.trialCompleted===game.trialCompleted&&prev.trialRewardedNow===game.trialRewardedNow&&prev.trialActive===game.trialActive&&prev.trialNear===game.trialNear&&prev.trialArea===game.trialArea&&prev.canStartTrial===game.canStartTrial&&prev.trialRemaining===game.trialRemaining&&prev.puzzleMask===game.puzzleMask&&prev.puzzleNear===game.puzzleNear&&prev.puzzleArea===game.puzzleArea&&prev.canStartPuzzle===game.canStartPuzzle&&prev.shoreRecoveryNotice===game.shoreRecoveryNotice && prev.enemyMapKey===enemyMap.enemyMapKey &&
              prev.x === game.x &&
              prev.z === game.z &&
              prev.yaw === game.yaw && prev.face===game.face &&
              prev.collected === game.collected && prev.keeperQuest===game.keeperQuest&&prev.keeperNear===game.keeperNear&&prev.canTalk===game.canTalk&&prev.mechanicQuest===game.mechanicQuest&&prev.mechanicNear===game.mechanicNear&&prev.canTalkMechanic===game.canTalkMechanic&&prev.stationActive===game.stationActive&&prev.stationNear===game.stationNear&&prev.canStartStation===game.canStartStation&&prev.mainCount===game.mainCount&&prev.mainComplete===game.mainComplete&&prev.shrineNear===game.shrineNear&&prev.canFinishMain===game.canFinishMain&&prev.coins===game.coins&&prev.hp === game.hp && prev.stamina===game.staminaPercent && prev.wallRunning===game.wallRunning&&prev.wallJumpReady===game.wallJumpReady&&prev.wallHint===game.wallHint&&prev.slide===(game.slideLeft>0) && prev.slideReady===game.slideReady && prev.roll===(game.rollLeft>0) && prev.parkourMode===game.parkourMode && prev.parkourReady===game.parkourReady && prev.defeated===game.defeated && prev.dash===(game.dashUsed && game.air || game.dashCooldown>0) && prev.combo===(game.attackLeft>0?game.combo:0) && prev.gliding===game.gliding && prev.current===game.inCurrent && prev.charge===game.charge && prev.ultimate===(game.ultimateLeft>0) && prev.cinematic===(game.ultimateLeft>cinematicLeft)&&prev.skillCooldown===Math.ceil(game.skillCooldown)&&prev.skillActive===(game.skillLeft>0)&&prev.heavyActive===(game.heavyLeft>0||game.heavyQueued)&&prev.queued===game.queuedAction&&prev.counter===(game.counterMode||game.time<=game.counterUntil)&&prev.shadows===game.shadowStatus()
                ? prev
                : snapshot(game,enemyMap),
            );
          }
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
      if (state !== 'active' && !game.paused) pause();
    });
    const key = (e: KeyboardEvent) => {
      if (e.type === 'keyup') {game.keys.delete(e.code);if(e.code==='KeyF')game.releaseAttack();}
      else if (!e.repeat) {
        if(partyRef.current){if(e.code==='Escape'){e.preventDefault();closeParty();}return;}
        if(e.code==='KeyM'){e.preventDefault();if(explorationRef.current.open)closeExploration();else if(ready&&!failed)openExploration();return;}
        if(e.code==='Escape'&&explorationRef.current.open){e.preventDefault();closeExploration();return;}
        if(e.code==='KeyJ'){e.preventDefault();if(journalRef.current.open)closeJournal();else if(ready&&!failed)openJournal();return;}
        if(e.code==='Escape'&&journalRef.current.open){e.preventDefault();closeJournal();return;}
        if (e.code === 'Escape') pause();
        if (game.paused) return;
        game.keys.add(e.code);
        if (e.code === 'Space') {e.preventDefault();game.jump();}
        if(e.code==='KeyQ') game.dash();
        if(e.code==='KeyZ'){e.preventDefault();game.parkour();}
        if(e.code==='KeyF') game.pressAttack();
        if(e.code==='KeyV') game.heavyAttack();
        if(e.code==='KeyR') game.ultimate();
        if(e.code==='KeyC') game.skill();
        if (e.code === 'KeyE') change();
        if(e.code==='KeyT')talk();
      }
    };
    if (Platform.OS === 'web') {
      window.addEventListener('keydown', key);
      window.addEventListener('keyup', key);
      window.addEventListener('blur', clear);
    }
    return () => {
      sub.remove();
      if (Platform.OS === 'web') {
        window.removeEventListener('keydown', key);
        window.removeEventListener('keyup', key);
        window.removeEventListener('blur', clear);
      }
    };
  }, [pause, change, clear, talk, openJournal, closeJournal, openExploration, closeExploration, closeParty, ready, failed]);

  function move(id: number, x: number, y: number) {
    const game = gameRef.current;
    const f = fingers.current.get(id);
    if (!f) return;
    if (f.kind === 'move') {
      const dx = x - cx,
        dy = y - cy,
        r = Math.max(40, Math.hypot(dx, dy));
      game.stickX = dx / r;
      game.stickY = dy / r;
      game.run = Math.hypot(dx,dy)>68;
      setStick({ x: (dx * 37) / r, y: (dy * 37) / r });
    } else if (f.kind === 'camera') {
      const camera = dragCamera(game.yaw, game.pitch, x - f.x, y - f.y, cameraInvertedRef.current);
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
    if(near(kx,ky,30)){game.skill();return;}
    if(near(ax,ay,36)){if(claimed('attack'))return;game.pressAttack();fingers.current.set(id,{kind:'attack',x,y});return;}
    if(near(sx,sy,36)){game.dash();return;}
    if(near(lx,ly,30)){game.parkour();return;}
    let kind: Finger['kind'] = 'camera';
    if (near(cx, cy, 88)) {if(claimed('move'))return;kind = 'move';}
    fingers.current.set(id, { kind, x, y });
    move(id, x, y);
  }
  function up(id: number) {
    const game = gameRef.current;
    const kind = fingers.current.get(id)?.kind;
    fingers.current.delete(id);
    if (kind === 'move') {
      game.stickX = game.stickY = 0;
      game.run=false;
      setStick({ x: 0, y: 0 });
    }
    if(kind==='jump') game.jumpHeld=false;
    if(kind==='attack')game.releaseAttack();
  }
  const touches = (fn: typeof move) => (e: GestureResponderEvent) => {
    for (const t of e.nativeEvent.changedTouches) fn(t.identifier, t.pageX, t.pageY);
  };
  const input: ViewProps =
    Platform.OS === 'web'
      ? {
          onPointerDown: (e) => {
            (e.currentTarget as unknown as Element).setPointerCapture(e.nativeEvent.pointerId);
            down(e.nativeEvent.pointerId, e.nativeEvent.pageX, e.nativeEvent.pageY);
          },
          onPointerMove: (e) => move(e.nativeEvent.pointerId, e.nativeEvent.pageX, e.nativeEvent.pageY),
          onPointerUp: (e) => up(e.nativeEvent.pointerId),
          onPointerCancel: (e) => up(e.nativeEvent.pointerId),
        }
      : {
          onTouchStart: (e) => touches(down)(e),
          onTouchMove: (e) => touches(move)(e),
          onTouchEnd: (e) => touches(up)(e),
          onTouchCancel: clear,
        };
  // The HUD is a separate touch target, not a circle guessed from screen
  // coordinates. Act on contact, even if a camera/joystick finger is active.
  // Pressable's activation remains a fallback for keyboard/assistive input.
  function hudDirect(kind:'pause'|'hero'|'map') {
    if(gameRef.current.paused || (kind==='hero'&&(gameRef.current.ultimateLeft>0||gameRef.current.nextHero===undefined)))return;
    hudContact.current[kind]={active:true,at:Date.now()};
    if(kind==='pause')pause();else if(kind==='map')openExploration();else change();
  }
  function hudEnd(kind:'pause'|'hero'|'map') {
    if(hudContact.current[kind].active)hudContact.current[kind]={active:false,at:Date.now()};
  }
  function hudFallback(kind:'pause'|'hero'|'map') {
    const contact=hudContact.current[kind];
    if(contact.active||Date.now()-contact.at<650||gameRef.current.paused)return;
    if(kind==='pause')pause();else if(kind==='map')openExploration();else change();
  }
  return (
    <View style={styles.root}>
      <GLView key={revision} style={StyleSheet.absoluteFill} msaaSamples={2} onContextCreate={init} />
      {ready && !map.cinematic && (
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
          <View style={[styles.joy, { left: cx - 57, top: cy - 57 }]}>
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
          </View>
          <View style={[styles.button, { left: jx - 38, top: jy - 38, width: 76, height: 76 }]}>
            <ButtonIcon kind={map.gliding?"glide":"jump"} />
            <Text style={styles.controlLabel}>{map.wallJumpReady?"Оттолкнуться":map.gliding?"Планер":"Прыжок"}</Text>
            {map.queued==='jump'&&<View pointerEvents="none" testID="queued-jump" style={styles.queuedBadge}/>}
          </View>
          <View
            style={[
              styles.button,
              { left: sx - 30, top: sy - 30, width: 60, height: 60 },
              map.dash && styles.cooldown,
            ]}
          >
            <ButtonIcon kind="wind" />
            <Text style={styles.controlLabel}>Рывок</Text>
            {map.queued==='dash'&&<View pointerEvents="none" testID="queued-dash" style={styles.queuedBadge}/>}
          </View>
          <View testID="slide-button" accessibilityLabel={map.parkourMode==='roll'?'Кувырок':'Скольжение'} style={[styles.button,{left:lx-27,top:ly-27,width:54,height:54},map.slide||map.roll?styles.active:!map.parkourReady?styles.cooldown:null]}>
            <ButtonIcon kind={map.parkourMode}/><Text style={styles.controlLabel}>{map.parkourMode==='slide'?'Скольж.':'Кувырок'}</Text>
          </View>
          <View style={[styles.button, {left:ax-35,top:ay-35,width:70,height:70}, (map.combo===4||map.heavyActive||map.counter) && styles.active]}>
            <ButtonIcon kind="attack" />
            <Text style={styles.controlLabel}>{map.counter?'Ответ':map.heavyActive||map.queued==='heavy'?'Силовой':'Удар'}</Text>
            {(map.queued==='normal'||map.queued==='heavy')&&<View pointerEvents="none" testID="queued-attack" style={styles.queuedBadge}/>}
          </View>
          <View style={[styles.button,{left:ux-31,top:uy-31,width:62,height:62},map.charge===3?styles.ultimate:styles.cooldown]}>
            <ButtonIcon kind="ultimate"/><Text style={styles.controlLabel}>{map.charge===3?'Разрез':map.charge+'/3'}</Text>
            {map.queued==='ultimate'&&<View pointerEvents="none" testID="queued-ultimate" style={styles.queuedBadge}/>}
          </View>
          <View style={[styles.button,{left:kx-28,top:ky-28,width:56,height:56},map.skillCooldown>0?styles.cooldown:map.skillActive?styles.active:null]}>
            <ButtonIcon kind="sigil"/><Text style={styles.controlLabel}>{map.skillCooldown>0?map.skillCooldown+'с':'Печать'}</Text>
            {map.queued==='skill'&&<View pointerEvents="none" testID="queued-skill" style={styles.queuedBadge}/>}
          </View>
          {!map.ultimate?<View testID="main-progress" style={[styles.mainProgress,{top:top+(diagnostics?42:4),alignSelf:'center'}]}>
            <Text style={styles.mainTitle}>ОСНОВНАЯ ЦЕЛЬ · {map.mainComplete?'ВЫПОЛНЕНО':map.mainCount+'/3'}</Text>
            <Text style={styles.mainText}>{map.mainComplete?'Остров пройден · исследуй дальше':map.mainCount===3?'Отправляйся к святилищу':'Собери отмеченные кристаллы'}</Text>
          </View>:null}
          {!map.keeperNear&&!map.mechanicNear&&!map.shrineNear&&!map.stationNear&&!map.puzzleArea&&!map.trialArea&&!map.travelNear&&!map.observationNear&&map.observationPostNear<0&&(trackKeeper||trackMechanic||trackObservation)&&!map.ultimate?<View testID="side-tracker" pointerEvents="none" style={[styles.questCard,{top:top+(diagnostics?86:49),alignSelf:'center'},w>=600&&w<700&&{width:158,left:Math.max(left+196,(w-158)/2-22)}]}>
            {trackKeeper?<View testID="keeper-objective"><Text style={styles.questTitle}>Кристалл для Али</Text>
            <Text style={styles.questText}>{map.keeperQuest==='seeking'?'Найди первый кристалл на тропе (0/1)':'Вернись к Але (1/1)'}</Text></View>:null}
            {trackMechanic?<View testID="mechanic-objective"><Text style={styles.questTitle}>Ветер для Миро</Text>
            <Text style={styles.questText}>{map.mechanicQuest==='seeking'?'Запусти станцию (0/1)':'Вернись к Миро (1/1)'}</Text></View>:null}
            {trackObservation?<View testID="observation-objective"><Text style={styles.questTitle}>Наблюдения за ветром</Text><Text style={styles.questText}>{map.observationQuest==='return'?'Вернись к Лее (2/2)':`Осмотри флажки (${observationCount(map.observationMask)}/2)`}</Text></View>:null}
          </View>:null}
          {map.ultimate?<Text style={[styles.ultimateTitle,{top:top+12,alignSelf:'center'}]}>РАСКОЛ НЕБА</Text>:null}
          <View style={[styles.vitals,{left:left+mapSize+10,top:top+45}]}>
            <Text style={styles.hearts}>{'♥'.repeat(map.hp)}<Text style={{color:'#ffffff55'}}>{'♥'.repeat(5-map.hp)}</Text></Text>
            <Text style={styles.status}>Духи {map.defeated}/{enemySpawns.length} {map.combo>0 ? ' · Комбо '+map.combo : ''}</Text>
            <View style={styles.shadowHeader}>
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
            </View>
          </View>
          {map.travelNotice&&!map.travelNear?<Text testID="travel-notice" style={[styles.windHint,{bottom:bottom+44,alignSelf:'center',maxWidth:180,textAlign:'center'}]}>{map.travelZone==='islet'?'Южный островок':'Центральная площадь'}</Text>:null}
          {map.shoreRecoveryNotice?<Text pointerEvents="none" testID="shore-recovery" accessibilityLiveRegion="polite" style={[styles.windHint,{bottom:bottom+44,left:shoreNoticeLeft,width:shoreNoticeWidth,textAlign:'center',fontSize:12}]}>Ветер вернул тебя на берег</Text>:null}
          {(map.wallRunning||map.gliding||map.stamina<100)?<View pointerEvents="none" testID="party-stamina" accessibilityLabel={`Выносливость команды: ${map.stamina}%`} style={[styles.staminaCard,{bottom:bottom+8,alignSelf:'center'}]}>
            <Text style={styles.staminaLabel}>{map.stamina===0?'Нет выносливости':map.current?'Восходящий поток':map.wallRunning?'Бег по стене':map.gliding?'Планер':'Выносливость'} · {map.stamina}%</Text>
            <View style={styles.staminaTrack}><View style={[styles.staminaFill,{width:`${map.stamina}%`,backgroundColor:map.stamina<20?'#ffcd79':'#9ef4d4'}]}/></View>
          </View>:map.current?<Text style={[styles.windHint,{bottom:bottom+8,alignSelf:'center'}]}>Восходящий поток</Text>:map.wallHint?<Text testID="wall-hint" style={[styles.windHint,{bottom:bottom+8,alignSelf:'center',maxWidth:170,textAlign:'center'}]}>Прыжок к стене → вбок → прыжок</Text>:null}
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
        style={[StyleSheet.absoluteFill, Platform.OS === 'web' && ({ touchAction: 'none' } as ViewStyle)]}
        {...input}
      />
      {ready && !map.cinematic && !map.paused && (
        <>
          {map.travelNear&&!map.trialArea&&!map.ultimate?<Pressable testID="travel-gate" accessibilityRole="button" accessibilityLabel={map.travelZone==='islet'?'Вернуться на площадь':'Перейти на островок'} disabled={!map.canTravel} style={({pressed})=>[styles.questCard,styles.questAction,{top:top+(diagnostics?86:49),alignSelf:'center',opacity:pressed?.83:1},w>=600&&w<700&&{width:158,left:Math.max(left+196,(w-158)/2-22)}]} onPress={travelAction}>
            <Text style={styles.questTitle}>{map.travelZone==='islet'?'Врата на площадь':'Врата на южный островок'}</Text>
            <Text style={styles.questText}>{map.travelBlocked==='locked'?'Сначала активируй святилище ветра':map.travelBlocked==='cooldown'?'Переход завершён':map.travelBlocked==='combat'?'Сначала выйди из боя':map.travelBlocked==='busy'?'Остановись на земле':map.travelBlocked==='trial'?'Сначала закончи забег':map.travelZone==='islet'?'Возврат к центральной площади':'Островок открыт для исследования'}</Text>
            <Text style={styles.questCta}>{map.canTravel?(map.travelZone==='islet'?'Вернуться':'Перейти')+(Platform.OS==='web'?' [T]':''):map.travelBlocked==='locked'?'Закрыто':'Переход пока недоступен'}</Text>
          </Pressable>:null}
          {map.trialArea&&!map.ultimate?<Pressable testID="traversal-trial" accessibilityRole="button" accessibilityLabel={map.trialActive?'Отменить забег':map.trialCompleted?'Пройти забег снова':'Начать забег'} disabled={!map.trialActive&&!map.canStartTrial} style={({pressed})=>[styles.questCard,styles.questAction,{top:top+(diagnostics?86:49),alignSelf:'center',opacity:pressed?.83:1},w>=600&&w<700&&{width:158,left:Math.max(left+196,(w-158)/2-22)}]} onPress={trialAction}>
            <Text style={styles.questTitle}>Ветряной забег{map.trialActive?` · ${map.trialRemaining} с`:''}</Text>
            <Text testID="trial-progress" style={styles.questText}>{map.trialActive?`Контрольные точки: ${map.trialNext}/${TRIAL_COUNT}`:map.trialStatus==='won'?`Финиш · ${map.trialElapsed.toFixed(1)} с${map.trialRewardedNow?` · +${TRIAL_REWARD} ◉`:''}`:map.trialStatus==='failed'?(map.trialFailure==='time'?'Время вышло':map.trialFailure==='fall'?'Забег прерван падением':map.trialFailure==='death'?'Забег прерван поражением':'Забег отменён'):`${TRIAL_COUNT} точки за ${TRIAL_SECONDS} с${map.trialCompleted?'':` · +${TRIAL_REWARD} ◉`}`}</Text>
            <Text style={styles.questCta}>{map.trialActive?'Отменить забег':map.canStartTrial?(map.trialCompleted?'Пройти снова':'Начать забег')+(Platform.OS==='web'?' [T]':''):map.trialStatus==='won'?'Испытание пройдено':'Вернись к старту'}</Text>
          </Pressable>:null}
          {!map.trialArea&&!map.travelNear&&map.observationNear&&!map.ultimate?<Pressable testID="leia-talk" accessibilityRole="button" accessibilityLabel={map.observationQuest==='return'?'Получить награду Леи':'Поговорить с Леей'} disabled={!map.canTalkObservation} style={({pressed})=>[styles.questCard,styles.questAction,{top:top+(diagnostics?86:49),alignSelf:'center',opacity:pressed?.83:1},w>=600&&w<700&&{width:158,left:Math.max(left+196,(w-158)/2-22)}]} onPress={talk}>
            <Text style={styles.questTitle}>Лея · наблюдатель ветра</Text>
            <Text style={styles.questText}>{map.observationQuest==='offered'?'Осмотри два флажка на западе':map.observationQuest==='seeking'?`Наблюдения: ${observationCount(map.observationMask)}/2`:map.observationQuest==='return'?'Спасибо, теперь я знаю, откуда дует ветер!':'Оба наблюдения записаны'}</Text>
            <Text style={styles.questCta}>{map.observationQuest==='offered'?`Принять · +${LEIA.reward} ◉`:map.observationQuest==='return'?`Получить +${LEIA.reward} ◉`:map.observationQuest==='complete'?'Задание выполнено':'Задание принято'}{map.canTalkObservation&&Platform.OS==='web'?' [T]':''}</Text>
          </Pressable>:null}
          {!map.trialArea&&!map.travelNear&&map.observationPostNear>=0&&!map.ultimate?<Pressable testID="observation-post" accessibilityRole="button" accessibilityLabel={map.canObservePost?'Осмотреть флажок':'Флажок осмотрен'} disabled={!map.canObservePost} style={({pressed})=>[styles.questCard,styles.questAction,{top:top+(diagnostics?86:49),alignSelf:'center',opacity:pressed?.83:1},w>=600&&w<700&&{width:158,left:Math.max(left+196,(w-158)/2-22)}]} onPress={talk}>
            <Text style={styles.questTitle}>Флажок · {observationCount(map.observationMask)}/2</Text>
            <Text style={styles.questText}>{map.observationMask&(1<<map.observationPostNear)?'Наблюдение записано':'Узнай направление ветра'}</Text>
            <Text style={styles.questCta}>{map.canObservePost?'Осмотреть'+(Platform.OS==='web'?' [T]':''):map.observationQuest==='return'?'Вернись к Лее':'Найди второй флажок'}</Text>
          </Pressable>:null}
          {!map.trialArea&&map.mechanicNear&&map.mechanicQuest!=='complete'&&!map.ultimate?<Pressable testID="mechanic-talk" accessibilityRole="button" accessibilityLabel={map.mechanicQuest==='return'?'Получить награду Миро':'Поговорить с Миро'} disabled={!map.canTalkMechanic} style={({pressed})=>[styles.questCard,styles.questAction,{top:top+(diagnostics?86:49),alignSelf:'center',opacity:map.canTalkMechanic?(pressed?.83:1):.55}]} onPress={talk}>
            <Text style={styles.questTitle}>Миро · механик</Text>
            <Text style={styles.questText}>{map.mechanicQuest==='offered'?'Запусти ветряную станцию':map.mechanicQuest==='seeking'?'Станция ещё не запущена (0/1)':'Ветер вернулся, спасибо!'}</Text>
            <Text style={styles.questCta}>{map.mechanicQuest==='offered'?'Принять · +15 ◉':map.mechanicQuest==='seeking'?'Задание принято':'Получить +15 ◉'}{Platform.OS==='web'?' [T]':''}</Text>
          </Pressable>:!map.trialArea&&map.mechanicNear&&map.mechanicQuest==='complete'&&!map.ultimate?<View testID="mechanic-complete" pointerEvents="none" style={[styles.questCard,{top:top+(diagnostics?86:49),alignSelf:'center'}]}><Text style={styles.questTitle}>Миро · спасибо за помощь!</Text><Text style={styles.questText}>Задание выполнено · +{MECHANIC.reward} ◉</Text></View>:null}
          {!map.trialArea&&map.puzzleArea&&!map.ultimate?<Pressable testID="wind-puzzle" accessibilityRole="button" accessibilityLabel={map.puzzleMask===3?'Ветряная головоломка решена':map.canStartPuzzle?'Запустить механизм':'Ветряная головоломка'} disabled={!map.canStartPuzzle} style={({pressed})=>[styles.questCard,styles.questAction,{top:top+(diagnostics?86:49),alignSelf:'center',opacity:pressed?.83:1},w>=600&&w<700&&{width:158,left:Math.max(left+196,(w-158)/2-22)}]} onPress={talk}>
            <Text style={styles.questTitle}>Ветряная головоломка · {puzzleCount(map.puzzleMask)}/2</Text>
            <Text style={styles.questText}>{map.puzzleMask===3?(map.collected&puzzleRewardBit()?'Кристалл найден':'Кристалл открыт во дворе'):map.puzzleNear>=0&&(map.puzzleMask&(1<<map.puzzleNear))?'Механизм запущен. Найди второй.':'Запусти два механизма ветром'}</Text>
            <Text style={styles.questCta}>{map.canStartPuzzle?'Запустить · или силовой удар'+(Platform.OS==='web'?' [T]':''):map.puzzleMask===3?'Головоломка решена':'Подойди или направь силовой удар'}</Text>
          </Pressable>:null}
          {!map.trialArea&&map.stationNear&&!map.ultimate?<Pressable testID="wind-station" accessibilityRole="button" accessibilityLabel={map.stationActive?'Ветер запущен':'Запустить ветер'} disabled={!map.canStartStation} style={({pressed})=>[styles.questCard,styles.questAction,{top:top+(diagnostics?86:49),alignSelf:'center',opacity:map.stationActive?1:map.canStartStation?(pressed?.83:1):.7}]} onPress={talk}>
            <Text style={styles.questTitle}>Ветряная станция</Text>
            <Text style={styles.questText}>{map.stationActive?'Поток открыт · поднимись и лети':'Или направь силовой удар в лопасти'}</Text>
            <Text style={styles.questCta}>{map.stationActive?'Ветер запущен':'Запустить ветер'+(Platform.OS==='web'?' [T]':'')}</Text>
          </Pressable>:null}
          {!map.trialArea&&map.shrineNear&&!map.mainComplete&&!map.ultimate?<Pressable testID="main-shrine" accessibilityRole="button" accessibilityLabel="Активировать святилище" disabled={!map.canFinishMain} style={({pressed})=>[styles.questCard,styles.questAction,{top:top+(diagnostics?86:49),alignSelf:'center',opacity:map.canFinishMain?(pressed?.83:1):.7}]} onPress={talk}>
            <Text style={styles.questTitle}>Святилище ветра</Text>
            <Text style={styles.questText}>{map.mainCount===3?'Все кристаллы собраны!':`Не хватает кристаллов: ${3-map.mainCount}`}</Text>
            <Text style={styles.questCta}>{map.mainCount===3?'Активировать'+(Platform.OS==='web'?' [T]':''):'Следуй за голубыми метками'}</Text>
          </Pressable>:null}
          {!map.trialArea&&map.keeperNear&&map.keeperQuest!=='complete'&&!map.ultimate?<Pressable testID="keeper-talk" accessibilityRole="button" accessibilityLabel={map.keeperQuest==='return'?'Получить награду':'Поговорить с Алей'} disabled={!map.canTalk} style={({pressed})=>[styles.questCard,styles.questAction,{top:top+(diagnostics?86:49),alignSelf:'center',opacity:map.canTalk?(pressed?.83:1):.55}]} onPress={talk}>
            <Text style={styles.questTitle}>Аля · хранитель ветра</Text>
            <Text style={styles.questText}>{map.keeperQuest==='offered'?'Найди первый кристалл на тропе':map.keeperQuest==='seeking'?'Первый кристалл ещё не найден (0/1)':'Спасибо, путешественник! (1/1)'}</Text>
            <Text style={styles.questCta}>{map.keeperQuest==='offered'?'Принять · +25 ◉':map.keeperQuest==='seeking'?'Задание принято':'Получить +25 ◉'}{Platform.OS==='web'?' [T]':''}</Text>
          </Pressable>:!map.trialArea&&map.keeperNear&&map.keeperQuest==='complete'&&!map.ultimate?<View testID="keeper-complete" pointerEvents="none" style={[styles.questCard,{top:top+(diagnostics?86:49),alignSelf:'center'}]}><Text style={styles.questTitle}>Аля · спасибо за помощь!</Text><Text style={styles.questText}>Задание выполнено · +{KEEPER.reward} ◉</Text></View>:null}
          <Pressable testID="minimap-open" accessibilityRole="button" accessibilityLabel="Открыть карту острова"
            style={{position:'absolute',top,left,width:mapSize,height:mapSize,borderRadius:mapSize/2}}
            onPointerDown={Platform.OS==='web'?e=>{if(e.nativeEvent.button===0)hudDirect('map');}:undefined}
            onTouchStart={Platform.OS!=='web'?()=>hudDirect('map'):undefined}
            onPointerUp={()=>hudEnd('map')} onPointerCancel={()=>hudEnd('map')}
            onTouchEnd={()=>hudEnd('map')} onTouchCancel={()=>hudEnd('map')}
            onPressOut={()=>hudEnd('map')} onPress={()=>hudFallback('map')}/>
          <Pressable accessibilityRole="button" accessibilityLabel="Настройки"
            pressRetentionOffset={16}
            style={[styles.hudTarget,{right:right+49,top:top-10,width:64,height:64}]}
            onPointerDown={Platform.OS==='web'?e=>{if(e.nativeEvent.button===0)hudDirect("pause");}:undefined}
            onTouchStart={Platform.OS!=='web'?()=>hudDirect("pause"):undefined}
            onPointerUp={()=>hudEnd("pause")} onPointerCancel={()=>hudEnd("pause")}
            onTouchEnd={()=>hudEnd("pause")} onTouchCancel={()=>hudEnd("pause")}
            onPressOut={()=>hudEnd("pause")} onPress={()=>hudFallback("pause")}>
            {({pressed})=><Animated.View pointerEvents="none" style={[styles.button,{position:'relative',width:44,height:44,opacity:hudOpacity},pressed&&styles.hudPressed]}><ButtonIcon kind="pause" /></Animated.View>}
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Сменить персонажа"
            accessibilityState={{disabled:map.ultimate||map.nextHero===undefined}} disabled={map.ultimate||map.nextHero===undefined}
            pressRetentionOffset={16}
            style={[styles.hudTarget,{right:right-10,top:top+50,width:76,height:76}]}
            onPointerDown={Platform.OS==='web'?e=>{if(e.nativeEvent.button===0)hudDirect("hero");}:undefined}
            onTouchStart={Platform.OS!=='web'?()=>hudDirect("hero"):undefined}
            onPointerUp={()=>hudEnd("hero")} onPointerCancel={()=>hudEnd("hero")}
            onTouchEnd={()=>hudEnd("hero")} onTouchCancel={()=>hudEnd("hero")}
            onPressOut={()=>hudEnd("hero")} onPress={()=>hudFallback("hero")}>
            {({pressed})=><Animated.View pointerEvents="none" style={[{width:56,height:56,opacity:map.nextHero===undefined?.38:hudOpacity},pressed&&styles.hudPressed]}><Portrait index={map.nextHero??map.hero} /></Animated.View>}
          </Pressable>
        </>
      )}
      {(!ready || failed || map.paused) && (
        <View style={styles.veil}>
          {ready&&!failed&&partyOpen?<PartyPanel formation={map.party} blocked={map.partyBlocked} onToggle={id=>editParty(id)} onLead={id=>editParty(id,true)} onClose={closeParty}/>:ready&&!failed&&explorationOpen?<ExplorationMap world={map} width={w} height={h} onClose={closeExploration}/>:ready&&!failed&&journalOpen?<QuestJournal progress={map} tracking={tracking} onTrack={selectTracking} onClose={closeJournal} compact={small}/>:<View style={[styles.card,small&&{gap:4,padding:10,maxWidth:440}]}>
            <Gem />
            <Text style={styles.title}>Остров ветров</Text>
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
                <Text style={styles.text}>
                  {heroes[map.hero].name} · Кристаллы {count} / {crystalPositions.length}
                </Text>
                <Text style={[styles.text,small&&{fontSize:12,lineHeight:16}]}>
                  {Platform.OS === 'web'
                    ? 'WASD — движение, Shift+движение — бег, Z — кувырок / скольжение на бегу, пробел — прыжок (держи для парения), Q — рывок (в последний момент открывает «Ответ»), F — комбо / удар с воздуха, удерживай F или V — силовой, C — печать, R — разрез, E — герой, T — взаимодействие, J — журнал, M — карта. Духи — метки на карте.'
                    : 'Слева — движение, свайп — обзор. Удерживай прыжок для парения. «Кувырок» на земле, а на бегу «Скольж.» для скольжения. Рывок преодолевает пропасти, уклонение перед ударом врага открывает «Ответ». Удерживай атаку для силового выпада; Печать и четвёртая атака тоже призывают тени меча, а удар с воздуха возвращает их. Духи — фиолетовые метки на карте. Попадания заряжают разрез. Подойди к Але, чтобы взять задание.'}
                </Text>
                <View style={styles.qualityGroup}>
                  <Text style={styles.qualityTitle}>Качество графики</Text>
                  <View style={styles.qualityRow}>
                    {(['balanced','high'] as const).map((quality) => (
                      <Pressable key={quality} accessibilityRole="button" accessibilityState={{selected:map.quality===quality}}
                        style={[styles.qualityOption,map.quality===quality&&styles.qualitySelected]}
                        onPress={()=>{gameRef.current.quality=quality;frameMeter.current.reset();setFrameStats(undefined);setMap(snapshot(gameRef.current));}}>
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
                  <Pressable accessibilityRole="switch" accessibilityLabel="Инверсия камеры" accessibilityState={{checked:cameraInverted}} aria-checked={cameraInverted} style={styles.diagnosticToggle}
                    onPress={()=>{const value=!cameraInvertedRef.current;cameraInvertedRef.current=value;setCameraInverted(value);saveCameraInversion(value);}}>
                    <Text style={styles.diagnosticText}>Инверсия камеры · {cameraInverted?'ВКЛ':'ВЫКЛ'}</Text>
                    <View style={[styles.diagnosticDot,cameraInverted&&styles.diagnosticDotOn]}/>
                  </Pressable>
                  <Pressable accessibilityRole="button" accessibilityLabel="Громкость эффектов" style={styles.diagnosticToggle}
                    onPress={()=>{const value=soundLevelRef.current===1?.5:soundLevelRef.current===.5?0:1;soundLevelRef.current=value;setSoundLevel(value);saveSoundLevel(value);syncSound(gameRef.current,value);}}>
                    <Text style={styles.diagnosticText}>Эффекты · {soundLevel===0?'ВЫКЛ':Math.round(soundLevel*100)+'%'}</Text>
                    <View style={[styles.diagnosticDot,soundLevel>0&&styles.diagnosticDotOn]}/>
                  </Pressable>
                  </View>
                </View>
                <View style={styles.pauseActions}>
                  <Pressable testID="party-open" accessibilityRole="button" accessibilityLabel="Команда" style={styles.journalOpenButton} onPress={openParty}><Text style={styles.journalOpenLabel}>Команда</Text></Pressable>
                  <Pressable testID="journal-open" accessibilityRole="button" accessibilityLabel="Журнал заданий" style={styles.journalOpenButton} onPress={openJournal}><Text style={styles.journalOpenLabel}>Журнал заданий</Text></Pressable>
                  <Pressable style={[styles.cta,small&&{paddingHorizontal:19}]} onPress={pause}><Text style={styles.label}>Продолжить</Text></Pressable>
                </View>
                <Pressable
                  hitSlop={8}
                  onPress={() => {
                    const quality=gameRef.current.quality;
                    const party=gameRef.current.formationParty;
                    Object.assign(gameRef.current, new Game(), {quality});gameRef.current.restoreParty(party);
                    persistQuest(gameRef.current);clear();
                    setMap(snapshot(gameRef.current));
                  }}
                >
                  <Text style={styles.reset}>Начать заново</Text>
                </Pressable>
              </>
            )}
          </View>}
        </View>
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  mainProgress:{position:'absolute',width:180,borderRadius:9,borderColor:'#8ce3eba0',borderWidth:1,backgroundColor:'#174856de',paddingHorizontal:6,paddingVertical:4,alignItems:'center'},
  mainTitle:{fontSize:10,color:'#a6f1ff',fontWeight:'900'},
  mainText:{fontSize:10,color:'#edfff7',textAlign:'center'},
  coinCard:{position:'absolute',backgroundColor:'#254c53d9',borderRadius:7,paddingHorizontal:7,paddingVertical:1},
  coinText:{color:'#ffdc80',fontSize:12,fontWeight:'800'},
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
  diagnosticText:{fontSize:12,color:'#d2e7fb',fontWeight:'600'},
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
  journalOpenButton:{borderWidth:1,borderColor:'#a5e8df',borderRadius:18,paddingVertical:10,paddingHorizontal:14},
  journalOpenLabel:{fontSize:13,fontWeight:'800',color:'#d7fff4'},
  cta: { backgroundColor: '#ffe4a8', borderRadius: 30, paddingHorizontal: 32, paddingVertical: 11 },
  label: { color: '#183451', fontSize: 17, fontWeight: '700' },
  reset: { color: '#d2e7fb', fontWeight: '600' },
});
