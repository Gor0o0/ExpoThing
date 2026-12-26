import {GLView,type ExpoWebGLRenderingContext} from 'expo-gl';
import {router} from 'expo-router';
import {useCallback,useEffect,useRef,useState} from 'react';
import {AppState,BackHandler,Platform,Pressable,ScrollView,StyleSheet,Text,TextInput,View,useWindowDimensions,type GestureResponderEvent,type ViewProps,type ViewStyle} from 'react-native';
import {Game,type Enemy} from '@/game/play';
import {dragCamera} from '@/game/camera-input';
import {readObjectiveHud,saveObjectiveHud} from '@/game/objective-hud-preference';
import {coopWindNotice} from '@/game/coop-objective-hud';
import {readTouchStickOrigin} from '@/game/touch-stick-preference';
import {touchStickAnchor} from '@/game/touch-stick-origin';
import {readCameraInversion,readCameraSensitivity,readCameraVertical} from '@/game/camera-preference';
import type {CoopActorCastVisual} from '@/game/coop-yuki-visual';
import {COOP_STICK_SIZE,CoopTouchContacts,NEUTRAL_COOP_STICK,type CoopStick,type CoopLook} from '@/game/coop-touch';
import {height} from '@/game/island';
import {renderer} from '@/game/render';
import {heroes} from '@/game/hero';
import {attackDuration} from '@/game/animation';
import {Portrait} from '@/game/art';
import type {HeroId} from '@/game/party';
import {COOP_SAVE_SLOTS,listCoopSaves,openCoopSave,type CoopSaveSlot,type CoopSlotInfo,type CoopSaveSession} from '@/game/coop-save';
import {localCoopStorage} from '@/game/coop-save-preference';
import {makeCoopSocket,nativeLanAddresses,nativeLanAvailable,nativeLanPermission,startNativeRoom,type CoopSocket,type NativeRoom} from '@/game/coopNative';
import {coopSurveyGuide,coopSurveyPartner,type CoopSurveyGuide} from '@/game/coop-survey-visual';
import {beginCoopReconnect,nextCoopReconnect,sameCoopTicket,welcomeMatchesTicket,type CoopTicket} from '@/game/coop-reconnect';
import {CoopRouteMap} from '@/game/CoopRouteMap';
import {coopMapInviteLabel} from '@/game/coop-map';
import {coopLookoutGuide} from '@/game/coop-lookout';
import {coopPeerGuide} from '@/game/coop-peer-guide';
import {coopPingGuide,type CoopPingGuide} from '@/game/coop-ping-visual';
import {ROOM_ROTORS,roomRotorAt,COOP_PROTOCOL,COOP_SIGNAL_LABELS,COOP_SIGNAL_MS,type CoopSignal,JUMP_MS,WIND_LEAP_HEIGHT,SURVEY_POSTS,surveyPostNear,coopLookoutNear,coopSouthLookoutNear,jumpGrounded,rescueNear,coopVillageNear,coopRestSiteAt,COOP_REST_SITES,TRAINING_LOCK_MS,TRAINING_ABILITIES,TRAINING_ALTERNATE_ABILITIES,TRAINING_FIELD,trainingAbility,alternateCast,TRAINING_BASICS,nextBasicStep,windPadNear} from '@/game/coopRoom';
import {approachPeer,parseCoopMessage,privateEndpoint,type CoopPeer,type CoopChargeMotion,type CoopJump,type CoopInputPose,type CoopEnemy,type CoopCast,type CoopPrayer,type CoopBasic,type CoopBasicVisual,type CoopWind,type CoopSurvey,type CoopLookout,type CoopRescue,type CoopRetry,type CoopPractice,type CoopPing,type CoopRotors,type CoopMapOffers,type CoopRendezvous} from '@/game/coop';

export default function CoopPreview(){
  const {width,height:screenH}=useWindowDimensions();
  const compactHud=screenH<=360&&width>=screenH*1.45;
  const [showObjectives,setShowObjectives]=useState(readObjectiveHud);
  const [addr,setAddr]=useState('127.0.0.1:8765'),[code,setCode]=useState('');
  const [roomMode,setRoomMode]=useState<'join'|'host'>('host'),[saveSlots,setSaveSlots]=useState<CoopSlotInfo[]>([]),[saveSlot,setSaveSlot]=useState<CoopSaveSlot>(1),[saveError,setSaveError]=useState('');
  const [hostIps,setHostIps]=useState<string[]>(nativeLanAddresses),[hostIp,setHostIp]=useState(()=>hostIps[0]??''),[hostInfo,setHostInfo]=useState<NativeRoom|null>(null);
  const roomRef=useRef<NativeRoom|null>(null),alive=useRef(true),operation=useRef(0);
  const [status,setStatus]=useState('Нет соединения'),[id,setId]=useState<0|1|null>(null);
  const [basicCooldown,setBasicCooldown]=useState(0),[basicStep,setBasicStep]=useState(0);
  const ownBasicRef=useRef(false),basicCooldownRef=useRef(0),activeBasics=useRef<CoopBasic[]>([]),basicImpacts=useRef<{visual:CoopBasicVisual;time:number}[]>([]);
  const startedBasics=useRef(new Set<number>()),resolvedBasics=useRef(new Set<number>());
  const [abilityCooldown,setAbilityCooldown]=useState(0),[altCooldown,setAltCooldown]=useState(0),[casting,setCasting]=useState(false),[fieldCooldown,setFieldCooldown]=useState(0);
  const ownCastRef=useRef(false),abilityCooldownRef=useRef(0),altCooldownRef=useRef(0),fieldCooldownRef=useRef(0),activeCasts=useRef<CoopCast[]>([]),castImpacts=useRef<{visual:CoopActorCastVisual;time:number}[]>([]);
  const startedSerials=useRef(new Set<number>()),resolvedSerials=useRef(new Set<number>());
  const markSerial=(set:Set<number>,serial:number)=>{if(set.has(serial))return false;set.add(serial);if(set.size>128){const first=set.values().next().value;if(first!==undefined)set.delete(first);}return true;};
  const [prayerGauge,setPrayerGauge]=useState(0),prayerGaugeRef=useRef(0),[prayer,setPrayer]=useState<CoopPrayer|null>(null),prayerRef=useRef<CoopPrayer|null>(null);
  const [domainCharge,setDomainCharge]=useState(0),domainChargeRef=useRef(0);
  const prayersRef=useRef<(CoopPrayer & {actor:number})[]>([]),prayerEffects=useRef(new Set<string>());
  const motionRef=useRef<CoopChargeMotion|null>(null);
  const jumpRef=useRef<CoopJump|null>(null),[jump,setJump]=useState<CoopJump|null>(null),jumpDraw=useRef<{x:number;y:number;z:number}|null>(null);
  const rotorRef=useRef<{state:CoopRotors;received:number}|undefined>(undefined);
  const [rotorMapState,setRotorMapState]=useState<CoopRotors|undefined>(undefined);
  const [mapInvites,setMapInvites]=useState(false),[mapInviteDismiss,setMapInviteDismiss]=useState(false);
  const [mapOffers,setMapOffers]=useState<CoopMapOffers|undefined>(undefined),[rendezvous,setRendezvous]=useState<CoopRendezvous|null>(null),[meetingGuide,setMeetingGuide]=useState<CoopPingGuide|null>(null);
  const [rotorNear,setRotorNear]=useState<0|1|-1>(-1);
  const [rotorHint,setRotorHint]=useState('');
  const [restSite,setRestSite]=useState<0|1|-1>(-1);
  const [pings,setPings]=useState<CoopPing[]>([]),pingsRef=useRef<CoopPing[]>([]),[pingGuide,setPingGuide]=useState<CoopPingGuide|null>(null);
  const [practice,setPractice]=useState<CoopPractice|null>(null),practiceRef=useRef<CoopPractice|null>(null),[practiceNear,setPracticeNear]=useState(false);
  const [villageReady,setVillageReady]=useState(false),villageReturnedRef=useRef(false);
  const [retry,setRetry]=useState<CoopRetry|null>(null),retryRef=useRef<CoopRetry|null>(null),retreatedRef=useRef(false);
  const [rescue,setRescue]=useState<CoopRescue|null>(null),rescueRef=useRef<CoopRescue|null>(null),[rescueReady,setRescueReady]=useState(false);
  const [ownHp,setOwnHp]=useState(5),ownHpRef=useRef(5),lastEnemyStrike=useRef(0);
  const [wind,setWind]=useState<CoopWind|null>(null),windRef=useRef<CoopWind|null>(null),[windLeapReady,setWindLeapReady]=useState(false);
  const [survey,setSurvey]=useState<CoopSurvey|null>(null),surveyRef=useRef<CoopSurvey|null>(null);
  const [lookout,setLookout]=useState<CoopLookout|null>(null),lookoutRef=useRef<CoopLookout|null>(null);
  const [lookoutSouth,setLookoutSouth]=useState<CoopLookout|null>(null),lookoutSouthRef=useRef<CoopLookout|null>(null);
  const [lookoutGuide,setLookoutGuide]=useState<ReturnType<typeof coopLookoutGuide>>(null);
  const [surveyGuide,setSurveyGuide]=useState<CoopSurveyGuide|null>(null);
  const [foe,setFoe]=useState<CoopEnemy|null>(null),[battle,setBattle]=useState(''),[ownCombat,setOwnCombat]=useState(false);
  // Keep brief action feedback visible even when permanent objectives are hidden.
  useEffect(()=>{if(showObjectives||!battle)return;const timer=setTimeout(()=>setBattle(''),3500);return()=>clearTimeout(timer);},[showObjectives,battle]);
  const foeModel=useRef<Enemy|null>(null),foeState=useRef<CoopEnemy|null>(null),attackSeq=useRef(0),combatUntil=useRef(0);
  const [peerGuide,setPeerGuide]=useState<string|null>(null);
  const [peer,setPeer]=useState<CoopPeer|null>(null),[ownHero,setOwnHero]=useState<HeroId>(0);
  const [signalOpen,setSignalOpen]=useState(false),signalRef=useRef(false),[signalToast,setSignalToast]=useState(''),signalTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const closeSignal=()=>{signalRef.current=false;setSignalOpen(false);};
  const clearSignals=()=>{closeSignal();if(signalTimer.current!==null)clearTimeout(signalTimer.current);signalTimer.current=null;setSignalToast('');};
  const signalNotice=(text:string)=>{if(signalTimer.current!==null)clearTimeout(signalTimer.current);setSignalToast(text);signalTimer.current=setTimeout(()=>{signalTimer.current=null;setSignalToast('');},COOP_SIGNAL_MS);};
  const [mapOpen,setMapOpen]=useState(false),mapRef=useRef(false),[mapOwn,setMapOwn]=useState<CoopPeer|null>(null);
  const closeMap=()=>{mapRef.current=false;setMapOpen(false);};
  const [menu,setMenu]=useState(false),[busy,setBusy]=useState(false),[ready,setReady]=useState(false);
  const [initialGame]=useState(()=>new Game(true));
  const gameRef=useRef(initialGame);
  const sock=useRef<CoopSocket|null>(null),ticket=useRef<CoopTicket|null>(null),slot=useRef<number|null>(null),seq=useRef(0),lastRevision=useRef(-1),menuRef=useRef(false),peerRef=useRef<CoopPeer|null>(null),smoothPeer=useRef<CoopPeer|null>(null);
  const stop=useRef<()=>void>(()=>{});
  const [reconnectPhase,setReconnectPhase]=useState<'waiting'|'trying'|'expired'|null>(null);
  const retryTimer=useRef<ReturnType<typeof setTimeout>|null>(null),connectTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const foreground=useRef(Platform.OS==='web'||AppState.currentState!=='background');
  const connectRef=useRef<(address:string,roomCode:string,resume?:boolean,timeout?:number)=>Promise<void>>(async()=>{});
  const clearRetryTimer=()=>{if(retryTimer.current!==null){clearTimeout(retryTimer.current);retryTimer.current=null;}};
  const clearConnectTimer=()=>{if(connectTimer.current!==null){clearTimeout(connectTimer.current);connectTimer.current=null;}};
  const stopReconnect=(message?:string)=>{clearRetryTimer();clearConnectTimer();ticket.current=null;setReconnectPhase(message?'expired':null);if(message)setStatus(message);};
  const scheduleReconnect=(immediate=false)=>{
    clearRetryTimer();const t=ticket.current;
    if(!t||!alive.current)return;
    if(!foreground.current){setReconnectPhase('waiting');setStatus('Соединение прервано');return;}
    const plan=nextCoopReconnect(t,Date.now(),immediate);
    if(!plan){stopReconnect('Не удалось вернуть место. Подключись заново');return;}
    setReconnectPhase('waiting');setStatus('Возвращаемся в комнату…');
    retryTimer.current=setTimeout(()=>{retryTimer.current=null;if(!alive.current||!foreground.current||ticket.current!==t)return;if(Date.now()>=t.deadline){stopReconnect('Место освобождено. Подключись заново');return;}ticket.current=plan.attempt;void connectRef.current(t.address,t.code,true,Math.min(plan.timeout,t.deadline-Date.now()));},plan.delay);
  };
  const scheduleReconnectRef=useRef(scheduleReconnect);
  useEffect(()=>{scheduleReconnectRef.current=scheduleReconnect;});
  const touchContacts=useRef(new CoopTouchContacts());
  const [knob,setKnob]=useState({x:0,y:0}),[sprint,setSprint]=useState(false);
  const clearSprint=useCallback(()=>{const g=gameRef.current;g.run=false;g.keys.delete('ShiftLeft');g.keys.delete('ShiftRight');setSprint(false);},[]);
  const [stickOrigin]=useState(readTouchStickOrigin);
  const [cameraInverted]=useState(readCameraInversion),[cameraSensitivity]=useState(readCameraSensitivity),[cameraVertical]=useState(readCameraVertical);
  const resetInputs=useCallback((keepCamera=false)=>{
    gameRef.current.clear();clearSprint();
    const held=keepCamera?touchContacts.current.cancelStick():touchContacts.current.cancel();
    if(held)setKnob({x:0,y:0});
  },[clearSprint]);
  const clearTraining=()=>{clearSignals();setMapOwn(null);closeMap();villageReturnedRef.current=false;setVillageReady(false);practiceRef.current=null;setPractice(null);setPracticeNear(false);retryRef.current=null;setRetry(null);retreatedRef.current=false;setPeerGuide(null);setRestSite(-1);rotorRef.current=undefined;setRotorMapState(undefined);setMapInvites(false);setMapInviteDismiss(false);setMapOffers(undefined);setRendezvous(null);setMeetingGuide(null);setRotorNear(-1);setRotorHint('');pingsRef.current=[];setPings([]);setPingGuide(null);rescueRef.current=null;setRescue(null);setRescueReady(false);domainChargeRef.current=0;setDomainCharge(0);prayerGaugeRef.current=0;setPrayerGauge(0);prayerRef.current=null;setPrayer(null);prayersRef.current=[];prayerEffects.current.clear();motionRef.current=null;jumpRef.current=null;setJump(null);jumpDraw.current=null;gameRef.current.air=false;gameRef.current.vy=0;gameRef.current.jumpAt=-5;gameRef.current.heavyLeft=0;gameRef.current.attackLeft=0;gameRef.current.attackQueued=false;gameRef.current.pace=0;activeBasics.current=[];basicImpacts.current=[];startedBasics.current.clear();resolvedBasics.current.clear();ownBasicRef.current=false;basicCooldownRef.current=0;setBasicCooldown(0);setBasicStep(0);activeCasts.current=[];castImpacts.current=[];startedSerials.current.clear();resolvedSerials.current.clear();ownCastRef.current=false;abilityCooldownRef.current=0;altCooldownRef.current=0;fieldCooldownRef.current=0;setFieldCooldown(0);setCasting(false);setAbilityCooldown(0);setAltCooldown(0);ownHpRef.current=5;setOwnHp(5);lastEnemyStrike.current=0;foeModel.current=null;foeState.current=null;setFoe(null);windRef.current=null;setWind(null);setWindLeapReady(false);surveyRef.current=null;setSurvey(null);lookoutRef.current=null;setLookout(null);lookoutSouthRef.current=null;setLookoutSouth(null);setLookoutGuide(null);setSurveyGuide(null);setBattle('');setOwnCombat(false);combatUntil.current=0;attackSeq.current=0;gameRef.current.fxEvents=[];};
  const disconnect=()=>{
    operation.current++;stopReconnect();const room=roomRef.current;roomRef.current=null;setHostInfo(null);setReady(false);if(room)void room.stop();
    const game=gameRef.current;
    const oldSocket=sock.current;sock.current=null;if(oldSocket?.readyState===1)oldSocket.send(JSON.stringify({type:'leave'}));
    oldSocket?.close();slot.current=null;setId(null);setBusy(false);setPeer(null);peerRef.current=null;smoothPeer.current=null;
    menuRef.current=false;setMenu(false);closeMap();game.paused=false;resetInputs();clearTraining();setStatus('Нет соединения');
  };
  const returnToMain=()=>{disconnect();router.replace('/');};
  const returnToMainRef=useRef(returnToMain);
  useEffect(()=>{returnToMainRef.current=returnToMain;});
  useEffect(()=>{
    if(Platform.OS!=='android')return;
    const sub=BackHandler.addEventListener('hardwareBackPress',()=>{if(signalRef.current){signalRef.current=false;setSignalOpen(false);return true;}if(mapRef.current){mapRef.current=false;setMapOpen(false);return true;}returnToMainRef.current();return true;});
    return ()=>sub.remove();
  },[]);
  const publish=useCallback(()=>{
    const game=gameRef.current;
    if(sock.current?.readyState!==1||slot.current===null)return;
    const pose:CoopInputPose={x:game.x,y:game.y,z:game.z,face:game.face,pace:menuRef.current?0:game.pace,menu:menuRef.current,blocked:game.partyBlocked==='movement',...(motionRef.current?.done?{motionAck:motionRef.current.serial}:{}),...(jumpRef.current?.done?{jumpAck:jumpRef.current.serial}:{})};
    sock.current.send(JSON.stringify({type:'pose',seq:++seq.current,...pose}));
  },[]);
  useEffect(()=>{const timer=setInterval(publish,100);return()=>clearInterval(timer);},[publish]);
  const connect=async(address=addr,roomCode=code,resume=false,timeout=2300)=>{
    const game=gameRef.current;
    const url=privateEndpoint(address);if(!url||!/^\d{6}$/.test(roomCode)){setStatus('Укажи локальный IP:порт и 6 цифр');return;}
    const prior=resume?ticket.current:null;
    if(resume&&(!prior||!sameCoopTicket(prior,url,roomCode)||prior.deadline<=Date.now()||!foreground.current)){if(foreground.current)stopReconnect('Место освобождено. Подключись заново');return;}
    if(!resume)stopReconnect();else setReconnectPhase('trying');
    const op=++operation.current;setBusy(true);try{if(!await nativeLanPermission()){if(resume)stopReconnect('Доступ к локальной сети запрещён');else setStatus('Доступ к локальной сети запрещён');setBusy(false);return;}}catch{if(resume)stopReconnect('Нет доступа к локальной сети');else setStatus('Нет доступа к локальной сети');setBusy(false);return;}if(!alive.current||op!==operation.current)return;
    if(resume&&(!foreground.current||!prior||Date.now()>=prior.deadline)){setBusy(false);if(foreground.current)stopReconnect('Место освобождено. Подключись заново');else setReconnectPhase('waiting');return;}
    clearConnectTimer();const oldSocket=sock.current;sock.current=null;oldSocket?.close();
    setReady(false);setBusy(true);setStatus(resume?'Восстанавливаем место…':'Подключение…');seq.current=0;lastRevision.current=-1;resetInputs();clearTraining();
    let ws:CoopSocket;try{ws=makeCoopSocket(url);}catch{setBusy(false);if(resume)scheduleReconnect();else setStatus('Не удалось создать соединение');return;}
    sock.current=ws;
    if(resume)connectTimer.current=setTimeout(()=>{if(sock.current===ws&&slot.current===null)ws.close();},Math.min(timeout,Math.max(1,prior!.deadline-Date.now())));
    ws.onopen=()=>{if(sock.current===ws)ws.send(JSON.stringify({type:'join',version:COOP_PROTOCOL,code:roomCode,...(prior?{token:prior.token}:{})}));};
    ws.onmessage=e=>{
      if(sock.current!==ws)return;const m=parseCoopMessage(String(e.data));if(!m)return;
      if(m.type==='welcome'){
        if(prior&&!welcomeMatchesTicket(prior,m)){stopReconnect('Комната изменилась. Подключись заново');ws.close();return;}
        clearRetryTimer();clearConnectTimer();ticket.current={address,url,code:roomCode,token:m.token,id:m.id,deadline:0,attempts:0};setReconnectPhase(null);slot.current=m.id;setId(m.id);setBusy(false);setStatus('В комнате');game.hero=m.hero;setOwnHero(m.hero);game.x=m.pose.x;game.z=m.pose.z;
        game.y=prior?m.pose.y:height(game.x,game.z);game.supportY=height(game.x,game.z);game.face=m.pose.face;game.hp=m.pose.hp;ownHpRef.current=m.pose.hp;setOwnHp(m.pose.hp);resetInputs();menuRef.current=false;setMenu(false);closeMap();game.paused=false;
      }else if(m.type==='state'&&m.revision>lastRevision.current){
        lastRevision.current=m.revision;const other=m.players.find(p=>p.id!==slot.current)??null;const previousPeer=peerRef.current;peerRef.current=other;setPeer(other);if(!other?.connected)clearSignals();
        const own=m.players.find(p=>p.id===slot.current),wasPractice=!!practiceRef.current?.active;
        setMapOwn(own??null);
        practiceRef.current=m.practice??null;setPractice(practiceRef.current);
        setPracticeNear(!!m.practice&&!m.practice.active&&!!own&&own.hp>0&&!!other?.connected&&other.hp>0&&!own.combat&&!own.menu&&!own.blocked&&own.pace<.8&&!own.casting&&!own.striking&&!own.jump&&!own.motion&&!own.prayer&&m.enemy.hp===0&&!m.wind.openMs&&m.wind.pads.every(p=>p===null)&&(windPadNear(own,0)||windPadNear(own,1)));
        if(wasPractice!==!!m.practice?.active)setBattle(m.practice?.active?'Спарринг начат · без сохранения результата':'Спарринг завершён · прогресс сохранён');
        if(own&&villageReturnedRef.current){
          villageReturnedRef.current=false;resetInputs();game.x=own.x;game.y=own.y;game.z=own.z;game.face=own.face;game.supportY=own.y;game.air=false;game.vy=0;game.pace=0;game.yaw=0;game.pitch=.128;game.jumpAt=-5;game.landAt=-5;game.jumpOrigin=[own.x,own.y,own.z];game.jumpFace=own.face;game.movementRecoverAt=game.time-5;game.routeEpoch++;game.villageReturnCount++;game.fxEvents=[];
          menuRef.current=false;setMenu(false);closeMap();game.paused=false;publish();setBattle('Ты вернулся в деревню');
        }
        setVillageReady(!!own&&m.enemy.hp===0&&!m.practice?.active&&own.hp>0&&own.menu&&!own.combat&&!own.blocked&&own.pace<=.3&&!own.casting&&!own.striking&&!own.jump&&!own.motion&&!own.prayer&&m.rescue?.actor!==own.id&&!coopVillageNear(own));
        setPeerGuide(own?coopPeerGuide(other,game,game.yaw)?.label??null:null);
        rotorRef.current=m.rotors?{state:m.rotors,received:performance.now()}:undefined;
        setRotorMapState(m.rotors);setMapInvites(m.mapInvites===true);setMapInviteDismiss(m.mapInviteDismiss===true);setMapOffers(m.mapOffers);setRendezvous(m.rendezvous??null);setMeetingGuide(own&&m.rendezvous?coopPingGuide(m.rendezvous,own,game.yaw):null);
        const near=m.rotors&&own&&own.hp>0&&!own.menu&&!own.combat&&!own.blocked&&
          own.pace<.8&&!own.casting&&!own.striking&&!own.jump&&!own.motion&&!own.prayer&&!m.rescue?roomRotorAt(own):-1;
        setRotorNear(near!==-1&&!m.rotors?.[near]?near:-1);
        const courtyard=m.rotors&&own&&ROOM_ROTORS.some(r=>Math.hypot(r.x-own.x,r.z-own.z)<9);
        const count=m.rotors?.filter(Boolean).length??0;
        setRotorHint(courtyard?(count===2?'Оба ротора запущены ✓':
          'Роторы '+count+'/2 · '+(near===-1?'Встань перед ротором':m.rotors?.[near]?'Этот уже вращается':'Можно запустить')):'');
        setRestSite(own&&own.hp>0&&own.hp<5&&!own.combat&&!own.menu&&!own.blocked&&own.pace<.8&&!own.casting&&!own.striking&&!own.jump&&!own.motion&&!own.prayer&&m.enemy.hp===0&&m.rescue?.actor!==own.id?coopRestSiteAt(own):-1);
        pingsRef.current=m.pings??[];setPings(pingsRef.current);setPingGuide(own?coopPingGuide(pingsRef.current.find(p=>p.actor!==slot.current),own,game.yaw):null);
        retryRef.current=m.retry??null;setRetry(retryRef.current);rescueRef.current=m.rescue??null;setRescue(rescueRef.current);
        setRescueReady(!!own&&own.hp>0&&!own.menu&&!own.blocked&&own.pace<.8&&!own.casting&&!own.striking&&!own.jump&&!own.motion&&!own.prayer&&!!other?.connected&&other.hp===0&&!other.blocked&&rescueNear(own,other));
        if(previousPeer?.connected&&previousPeer.hp===0&&other?.connected&&other.hp>0)setBattle('Напарник снова в строю');
        if(own&&ownHpRef.current===0&&own.hp>0){game.x=own.x;game.y=own.y;game.z=own.z;game.face=own.face;game.supportY=own.y;game.air=false;game.vy=0;game.pace=0;resetInputs();if(retreatedRef.current){retreatedRef.current=false;combatUntil.current=0;game.villageReturnCount++;game.fxEvents=[];publish();setBattle('Вы вернулись в приют');}else setBattle('Напарник помог тебе подняться');}
        setOwnCombat(!!own?.combat);activeCasts.current=m.casts;activeBasics.current=m.basics;prayersRef.current=m.players.flatMap(p=>p.prayer?[{...p.prayer,actor:p.id}]:[]);windRef.current=m.wind;setWind(m.wind);setWindLeapReady(!!own&&m.wind.openMs>0&&!!m.wind.used&&!m.wind.used[own.id]&&!!other?.connected&&other.hp>0&&own.hp>0&&!own.combat&&!own.menu&&!own.blocked&&own.pace<1&&!own.casting&&!own.striking&&!own.jump&&!own.motion&&!own.prayer&&jumpGrounded(own)&&([0,1] as const).some(i=>m.wind.pads[i]===own.id&&windPadNear(own,i)));if(!wasPractice&&m.survey?.unlocked&&(!surveyRef.current?.unlocked||m.survey.stage!==surveyRef.current.stage))setBattle(m.survey.stage===2?'Дозор завершён':m.survey.stage===1?'Первый пост отмечен':'Открылся дозор двух ветров');surveyRef.current=m.survey??null;setSurvey(surveyRef.current);lookoutRef.current=m.lookout??null;setLookout(lookoutRef.current);lookoutSouthRef.current=m.lookoutSouth??null;setLookoutSouth(lookoutSouthRef.current);const south=!!lookoutRef.current?.visited;setLookoutGuide(coopLookoutGuide(south?lookoutSouthRef.current:lookoutRef.current,own??null,other,game.yaw,south));setSurveyGuide(own?coopSurveyGuide(surveyRef.current,own,game.yaw):null);
        if(own){if(m.enemy.hp>0||own.combat||own.hp<=0||own.blocked||own.menu||own.jump||own.motion||own.casting||own.striking||own.prayer){clearSprint();}domainChargeRef.current=own.domainCharge;setDomainCharge(own.domainCharge);prayerGaugeRef.current=own.prayerGauge;setPrayerGauge(own.prayerGauge);prayerRef.current=own.prayer;setPrayer(own.prayer);ownBasicRef.current=own.striking;basicCooldownRef.current=own.basicCooldown;setBasicCooldown(own.basicCooldown);setBasicStep(own.basicStep);ownCastRef.current=own.casting;abilityCooldownRef.current=own.abilityCooldown;altCooldownRef.current=own.altAbilityCooldown;fieldCooldownRef.current=own.fieldCooldown;setFieldCooldown(own.fieldCooldown);setCasting(own.casting);setAbilityCooldown(own.abilityCooldown);setAltCooldown(own.altAbilityCooldown);ownHpRef.current=own.hp;game.hp=own.hp;setOwnHp(own.hp);
          if(own.jump){
            if(jumpRef.current?.serial!==own.jump.serial){
              resetInputs(true);game.attackLeft=0;game.jumpAt=game.time;game.jumpOrigin=[game.x,game.y,game.z];game.jumpFace=own.face;jumpDraw.current={x:game.x,y:game.y,z:game.z};
            }
            if(own.jump.done&&!jumpRef.current?.done){game.landAt=game.time;game.landStrength=.9;}
            jumpRef.current=own.jump;setJump(own.jump);
            game.x=own.x;game.y=own.y;game.z=own.z;game.face=own.face;game.supportY=height(own.x,own.z);game.pace=own.pace;game.air=!own.jump.done;game.vy=own.jump.done?0:(own.jump.boosted?4*WIND_LEAP_HEIGHT/(JUMP_MS/1000):8.8)*(1-2*own.jump.elapsedMs/JUMP_MS);
          }else if(jumpRef.current){
            game.x=own.x;game.y=own.y;game.z=own.z;game.face=own.face;game.supportY=own.y;game.pace=0;game.air=false;game.vy=0;jumpRef.current=null;jumpDraw.current=null;setJump(null);resetInputs(true);
          }
          if(own.motion){
            // The same host coordinates that drive the remote avatar
            // also drive this local actor while the lunge is in progress.
            if(motionRef.current?.serial!==own.motion.serial){resetInputs(true);game.attackLeft=0;}
            motionRef.current=own.motion;
            game.x=own.x;game.y=own.y;game.z=own.z;game.face=own.face;game.supportY=own.y;game.pace=own.pace;game.air=false;game.vy=0;
          }else if(motionRef.current){
            // Release only after the host accepts our final-pose ack.
            game.x=own.x;game.y=own.y;game.z=own.z;game.face=own.face;game.supportY=own.y;game.pace=0;motionRef.current=null;resetInputs(true);
          }
          if((own.combat||own.hp<=0)&&menuRef.current){menuRef.current=false;setMenu(false);closeMap();game.paused=false;resetInputs();}
          if(own.hp<=0){resetInputs();game.pace=0;game.attackLeft=0;}
        }
        const prev=foeState.current;foeState.current=m.enemy;setFoe(m.enemy);
        const entity=foeModel.current;
        if(!entity){foeModel.current={x:m.enemy.x,z:m.enemy.z,homeX:m.enemy.x,homeZ:m.enemy.z,hp:m.enemy.hp,stun:m.enemy.stun,windup:m.enemy.windup,cooldown:m.enemy.cooldown,flash:-5,face:m.enemy.face};}
        else {entity.hp=m.enemy.hp;entity.stun=m.enemy.stun;entity.windup=m.enemy.windup;entity.cooldown=m.enemy.cooldown;
          // The warning circle must immediately agree with the host's fixed
          // collision center rather than finishing the chase interpolation.
          if(prev&&((prev.windup<=0&&m.enemy.windup>0)||m.enemy.hp===0||prev.hp===0&&m.enemy.hp>0)){entity.x=m.enemy.x;entity.z=m.enemy.z;entity.face=m.enemy.face;}
          if(prev&&prev.hp>m.enemy.hp)entity.flash=game.time;
        }
      }else if(m.type==='basicStarted'&&markSerial(startedBasics.current,m.serial)){
        const own=m.actor===slot.current,a=TRAINING_BASICS[m.hero][m.step-1];
        activeBasics.current=[...activeBasics.current.filter(v=>v.serial!==m.serial),m];
        if(own){
          ownBasicRef.current=true;basicCooldownRef.current=a.cooldownMs;setBasicCooldown(a.cooldownMs);setBasicStep(m.step);
          combatUntil.current=Date.now()+TRAINING_LOCK_MS;setOwnCombat(true);game.face=m.angle;
          if(m.hero===0&&!menuRef.current&&!game.air&&ownHpRef.current>0){
            // Authored local Lissa pose consumes the HOST-selected step.
            // Suppress local impact/loot/charge: only host strike events
            // release the shared world effect and authoritative damage.
            game.combo=m.step;game.lastAttack=game.time;game.attackLeft=attackDuration(m.step);
            game.attackAngle=m.angle;game.attackOriginX=m.origin.x;game.attackOriginY=m.origin.y;game.attackOriginZ=m.origin.z;
            game.attackMotion=0;game.attackDepth=0;game.attackSideAngle=Math.PI/2-game.yaw;game.attackQueued=false;game.attackHit=true;
          }
        }
        setBattle((own?'Ты':heroes[m.hero].name)+': удар '+m.step+'/'+m.length+'…');
      }else if(m.type==='strike'&&markSerial(resolvedBasics.current,m.serial)){
        const own=m.actor===slot.current;
        activeBasics.current=activeBasics.current.filter(c=>c.serial!==m.serial);
        if(own){ownBasicRef.current=false;if(m.outcome==='cancelled')game.attackLeft=0;}
        if(m.outcome!=='cancelled'){
          basicImpacts.current.push({visual:{...m,phase:'impact',progress:0,hit:m.hit},time:game.time});
          if(m.hero===0){
            const at=m.step>=3?m.center:m.origin;
            game.fxEvents.push({id:-m.serial*2,kind:'slash',time:game.time,...at,angle:m.angle,combo:m.step,
              ...(m.step>=3?{preparedAt:game.time-(m.step===3?.492:.36)}:{})});
          }
          if(m.hit&&foeState.current){const e=foeState.current;game.fxEvents.push({id:-m.serial*2-1,kind:'hit',time:game.time,x:e.x,y:e.y,z:e.z,angle:m.angle,combo:m.step});}
        }
        if(game.fxEvents.length>64)game.fxEvents.splice(0,game.fxEvents.length-64);
        setBattle((own?'Ты':heroes[m.hero].name)+': удар '+m.step+'/'+m.length+' · '+(m.outcome==='hit'?'−'+m.damage+' HP':m.outcome==='miss'?'мимо':'прервано'));

      }else if(m.type==='castStarted'&&markSerial(startedSerials.current,m.serial)){
        const own=m.actor===slot.current,a=trainingAbility(m.hero,m.kind);
        if(own){ownCastRef.current=true;setCasting(true);if(m.kind==='field'){fieldCooldownRef.current=a.cooldownMs;setFieldCooldown(a.cooldownMs);}else if(alternateCast(m.kind)){altCooldownRef.current=a.cooldownMs;setAltCooldown(a.cooldownMs);}else{abilityCooldownRef.current=a.cooldownMs;setAbilityCooldown(a.cooldownMs);}combatUntil.current=Date.now()+TRAINING_LOCK_MS;setOwnCombat(true);game.face=m.angle;}
        activeCasts.current=[...activeCasts.current.filter(c=>c.serial!==m.serial),m];
        if(m.kind==='seal')game.fxEvents.push({id:-200000-m.serial*2,kind:'skill',time:game.time,...m.center,angle:m.angle,combo:1});
        if(m.kind==='charged')game.fxEvents.push({id:-200000-m.serial*2,kind:'heavy',time:game.time,...m.origin,angle:m.angle,combo:1});
        setBattle((own?'Ты':heroes[m.hero].name)+': '+a.name+'…');
      }else if(m.type==='castResolved'&&markSerial(resolvedSerials.current,m.serial)){
        const own=m.actor===slot.current,a=trainingAbility(m.hero,m.kind);
        activeCasts.current=activeCasts.current.filter(c=>c.serial!==m.serial);
        if(own){ownCastRef.current=false;setCasting(false);}
        const sealStart=game.fxEvents.find(e=>e.id===-200000-m.serial*2);
        if(m.outcome==='cancelled'){
          if(sealStart)game.fxEvents=game.fxEvents.filter(e=>e!==sealStart);
        }else{
          if(m.kind==='seal'){
            if(sealStart)sealStart.time=game.time-.66;
            game.fxEvents.push({id:-200001-m.serial*2,kind:'skillburst',time:game.time,...m.center,angle:m.angle,combo:1});
          }
          if(m.kind==='charged'){
            if(sealStart)sealStart.time=game.time-.525;
            game.fxEvents.push({id:-200001-m.serial*2,kind:'heavystrike',time:game.time,...(m.impactOrigin??m.origin),angle:m.angle,combo:1});
          }
          castImpacts.current.push({visual:{...m,phase:'impact',progress:0,hit:m.outcome==='hit'},time:game.time});
          if(m.outcome==='hit'&&foeState.current){const e=foeState.current;game.fxEvents.push({id:-300000-m.serial,kind:'hit',time:game.time,x:e.x,y:e.y,z:e.z,angle:m.angle,combo:1});}
        }
        if(game.fxEvents.length>64)game.fxEvents.splice(0,game.fxEvents.length-64);
        setBattle((own?'Ты':heroes[m.hero].name)+': '+a.name+' · '+(m.outcome==='hit'?'−'+m.damage+' HP':m.outcome==='miss'?'мимо':'прервано'));
      }else if(m.type==='prayerEffect'){
        const key=m.actor+':'+m.serial+':'+m.kind+':'+m.pick;
        if(prayerEffects.current.has(key))return;
        if(prayerEffects.current.size>=64)prayerEffects.current.clear();prayerEffects.current.add(key);
        if(m.kind!=='cancelled')castImpacts.current.push({visual:{...m,hero:1,kind:m.kind,phase:'impact',progress:0,hit:m.damage>0},time:game.time});
        const label=m.kind==='ripple'?'Отзвук '+m.pick+'/'+(m.mode==='domain'?3:2):m.kind==='purity'?'Чистота':m.kind==='chaos'?'Хаос':m.kind==='oath'?'Клятва':m.mode==='domain'?'Область прервана':'Молитва прервана';
        setBattle((m.actor===slot.current?'Ты':heroes[1].name)+': '+label+(m.damage?' · −'+m.damage+' HP':''));
      }else if(m.type==='enemyStrike'&&m.serial>lastEnemyStrike.current){
        lastEnemyStrike.current=m.serial;
        const victim=m.victims.find(v=>v.id===slot.current);
        if(victim){ownHpRef.current=victim.hp;game.hp=victim.hp;setOwnHp(victim.hp);game.hit=game.time;combatUntil.current=Date.now()+TRAINING_LOCK_MS;setOwnCombat(true);if(victim.hp<=0){resetInputs();game.pace=0;game.attackLeft=0;}}
        game.fxEvents.push({id:-100000-m.serial,kind:'hit',time:game.time,...m.origin,angle:0,combo:1});
        if(game.fxEvents.length>64)game.fxEvents.splice(0,game.fxEvents.length-64);
        setBattle(victim?'Дух попал по тебе':m.victims.length?'Дух попал по напарнику':'Дух промахнулся');
      }else if(m.type==='selected'){game.hero=m.hero;setOwnHero(m.hero);}
      else if(m.type==='partnerSignal'){signalNotice((m.actor===slot.current?'Ты: ':'Напарник: ')+COOP_SIGNAL_LABELS[m.signal]);}
      else if(m.type==='returnedToVillage'){if(m.actor===slot.current)villageReturnedRef.current=true;else{smoothPeer.current=null;setBattle('Напарник вернулся в деревню');}}
      else if(m.type==='retreated'){if(slot.current!==null&&m.actors.includes(slot.current as 0|1))retreatedRef.current=true;}
      else if(m.type==='rested'){setBattle(m.actor===slot.current?'Ты отдохнул: '+COOP_REST_SITES[m.site].name:'Напарник отдохнул: '+COOP_REST_SITES[m.site].name);}
      else if(m.type==='error'){if(['invalid signal intent','signal unavailable','signal cooling down'].includes(m.reason)){signalNotice(m.reason==='signal unavailable'?'Напарник не в сети':'Подожди перед следующим сигналом');return;}if(['invalid village return intent','village return unavailable','village arrival occupied'].includes(m.reason)){setBattle(m.reason==='village arrival occupied'?'Площадь занята':'Возвращение доступно из меню вне боя, вдали от деревни');return;}if(['invalid practice intent','practice unavailable'].includes(m.reason)){setBattle('Встаньте на печати вне боя, чтобы начать спарринг');return;}if(['invalid retry intent','retry unavailable'].includes(m.reason)){setBattle('Возвращение доступно, когда некому помочь');return;}if(['invalid rotor intent','rotor unavailable'].includes(m.reason)){setBattle('Остановись перед свободным ротором');return;}if(['invalid rest intent','rest unavailable'].includes(m.reason)){setBattle('Отдохнуть можно в приюте вне боя');return;}if(['invalid rendezvous intent','rendezvous unavailable'].includes(m.reason)){setBattle('Встреча уже недоступна');return;}if(['invalid map invite intent','map invite unavailable'].includes(m.reason)){setBattle('Позвать можно к известному месту вне боя');return;}if(['invalid ping intent','ping unavailable','ping cooling down'].includes(m.reason)){setBattle(m.reason==='ping cooling down'?'Подожди секунду':'Остановись вне боя, чтобы позвать напарника');return;}if(['invalid rescue intent','rescue unavailable'].includes(m.reason)){setBattle('Подойди к поверженному напарнику и остановись');return;}if(['invalid lookout intent','lookout unavailable','lookout already marked'].includes(m.reason)){setBattle(m.reason==='lookout already marked'?'Ты уже отметился — дождись напарника':'Остановитесь у открытого вида вдвоём');return;}if(['invalid survey intent','survey unavailable','survey already ready'].includes(m.reason)){setBattle(m.reason==='survey already ready'?'Ты уже отметился — дождись напарника':'Подойди к нужному посту и остановись');return;}if(['wind leap unavailable','invalid wind leap intent'].includes(m.reason)){setBattle('Порыв доступен один раз со своей открытой печати');return;}if(['jump unavailable','invalid jump intent'].includes(m.reason)){setBattle('Прыжок доступен на учебной площадке, западной дороге и площадке роторов');return;}if(['invalid wind intent','wind unavailable','wind occupied'].includes(m.reason)){setBattle(m.reason==='wind occupied'?'Эта печать уже заряжена':'Встань на свободную печать после боя');return;}if(['invalid attack','attack unavailable','invalid origin','enemy defeated','attack cooling down','in combat','ability casting','ability cooling down','ability out of range','prayer unavailable','invalid prayer intent'].includes(m.reason)){setBattle(m.reason==='prayer unavailable'?'Молитва недоступна':m.reason==='attack cooling down'||m.reason==='ability cooling down'?'Подожди немного':m.reason==='ability out of range'?'Цель вне дальности':m.reason==='ability casting'?'Навык готовится':m.reason==='enemy defeated'?'Дух побеждён':m.reason==='in combat'?'Смена героя после боя':'Атака недоступна');return;}setStatus(m.reason==='room full'?'Комната заполнена (2/2)':m.reason==='expired token'?'Место освобождено; подключись снова':m.reason);if(prior&&['expired token','room code or protocol','room unavailable'].includes(m.reason))stopReconnect('Место освобождено. Подключись заново');}
    };
    ws.onerror=()=>{if(sock.current===ws)setStatus('Ошибка локального соединения');};
    ws.onclose=reason=>{if(sock.current!==ws)return;clearConnectTimer();sock.current=null;slot.current=null;setReady(false);setId(null);setPeer(null);peerRef.current=null;smoothPeer.current=null;resetInputs();game.paused=false;clearTraining();setBusy(false);setMenu(false);menuRef.current=false;closeMap();if(reason==='host stopped'){stopReconnect('Комната закрыта хозяином');}else if(ticket.current){ticket.current=beginCoopReconnect(ticket.current,Date.now());scheduleReconnect();}else setStatus(previous=>previous==='В комнате'?'Соединение потеряно; подключись заново':previous);};
  };
  useEffect(()=>{connectRef.current=connect;});
  const refreshSaves=()=>{try{setSaveSlots(listCoopSaves(localCoopStorage));setSaveError('');}catch{setSaveSlots([]);setSaveError('Не удалось прочитать сохранения');}};
  const showHost=()=>{if(busy||roomRef.current)return;setRoomMode('host');if(nativeLanAvailable)refreshSaves();};
  const hostRoom=async()=>{
    if(!nativeLanAvailable||!hostIp||busy||roomRef.current)return;
    const selected=saveSlots.find(s=>s.slot===saveSlot);if(!selected||selected.status==='corrupt')return;
    let save:CoopSaveSession|undefined;

    const op=++operation.current;setBusy(true);setStatus('Создание комнаты…');
    try{
      if(!await nativeLanPermission())throw Error('Доступ к локальной сети запрещён');
      if(!alive.current||op!==operation.current)return;
      save=openCoopSave(localCoopStorage,saveSlot,selected.status==='empty'?'create':'resume');
      setSaveError('');
      const room=await startNativeRoom(hostIp,8765,save,()=>{roomRef.current=null;if(alive.current){stopReconnect();setHostInfo(null);setBusy(false);setStatus('Комната закрыта');refreshSaves();}},reason=>{if(alive.current)setSaveError(reason);});
      if(!alive.current||op!==operation.current){void room.stop();return;}
      roomRef.current=room;setHostInfo(room);setAddr(room.address);setCode(room.code);void connect(room.address,room.code);
    }catch(e){save?.close();if(alive.current){setBusy(false);setStatus(e instanceof Error?e.message:'Не удалось создать комнату');refreshSaves();}}
  };
  const refreshIps=async()=>{try{if(!await nativeLanPermission()){setStatus('Доступ к локальной сети запрещён');return;}}catch{setStatus('Нет доступа к локальной сети');return;}const ips=nativeLanAddresses();setHostIps(ips);setHostIp(ips[0]??'');};
  useEffect(()=>{alive.current=true;const timer=setTimeout(()=>{if(alive.current&&nativeLanAvailable)refreshSaves();},0);return()=>{clearTimeout(timer);alive.current=false;const r=roomRef.current;roomRef.current=null;if(r)void r.stop();};},[]);
  const openSignal=()=>{if(slot.current===null||!peerRef.current?.connected||menuRef.current||signalRef.current||sock.current?.readyState!==1)return;resetInputs();gameRef.current.pace=0;signalRef.current=true;setSignalOpen(true);};
  const sendSignal=(signal:CoopSignal)=>{if(!signalRef.current||slot.current===null||!peerRef.current?.connected||sock.current?.readyState!==1)return;closeSignal();sock.current.send(JSON.stringify({type:'signal',seq:++attackSeq.current,signal}));};
  const openSignalRef=useRef(openSignal),sendSignalRef=useRef(sendSignal);
  useEffect(()=>{openSignalRef.current=openSignal;sendSignalRef.current=sendSignal;});
  const sprintAllowed=()=>slot.current!==null&&ownHpRef.current>0&&foeState.current?.hp===0&&!ownCombat&&!menuRef.current&&!motionRef.current&&!jumpRef.current&&!prayerRef.current&&!ownCastRef.current&&!ownBasicRef.current&&gameRef.current.partyBlocked!=='movement'&&!gameRef.current.air&&Date.now()>=combatUntil.current;
  const toggleSprint=()=>{if(!sprintAllowed())return;const g=gameRef.current;g.run=!g.run;setSprint(g.run);};
  const sprintAllowedRef=useRef(sprintAllowed);
  useEffect(()=>{sprintAllowedRef.current=sprintAllowed;});
  const openMenu=()=>{
    const game=gameRef.current;
    if(slot.current===null||ownHpRef.current<=0||motionRef.current||jumpRef.current||prayerRef.current||ownCastRef.current||ownBasicRef.current||game.partyBlocked==='movement'||menuRef.current||Date.now()<combatUntil.current||ownCombat)return;
    // The host's combat lock is authoritative. A device with low FPS must
    // not retain a stale solo hit/lastAttack timer and block safe actions.
    resetInputs();game.attackLeft=0;game.pace=0;game.paused=true;menuRef.current=true;setMenu(true);publish();
  };
  const attack=()=>{
    const game=gameRef.current;
    if(slot.current===null||ownHpRef.current<=0||motionRef.current||jumpRef.current||prayerRef.current||ownCastRef.current||ownBasicRef.current||basicCooldownRef.current>0||menuRef.current||sock.current?.readyState!==1||!foeState.current||foeState.current.hp<=0||game.air)return;
    publish();
    sock.current.send(JSON.stringify({type:'attack',seq:++attackSeq.current,target:foeState.current.id,x:game.x,y:game.y,z:game.z}));
  };
  const prayerStart=(domain=false)=>{
    if(slot.current===null||gameRef.current.hero!==1||ownHpRef.current<=0||(domain?domainChargeRef.current<3:prayerGaugeRef.current<4)||prayerRef.current||motionRef.current||jumpRef.current||ownCastRef.current||ownBasicRef.current||basicCooldownRef.current>0||menuRef.current||sock.current?.readyState!==1||!foeState.current||foeState.current.hp<=0||gameRef.current.air)return;
    publish();sock.current.send(JSON.stringify({type:domain?'domainStart':'prayerStart',seq:++attackSeq.current}));
  };
  const cast=(which:0|1|2=0)=>{
    const game=gameRef.current;
    const p=prayerRef.current;
    if(p){if(p.readyMs===0&&p.picks.length<(p.mode==='domain'?3:2)&&sock.current?.readyState===1&&!menuRef.current){publish();sock.current.send(JSON.stringify({type:'prayerPick',seq:++attackSeq.current,color:which}));}return;}
    if(slot.current===null||ownHpRef.current<=0||motionRef.current||jumpRef.current||prayerRef.current||ownCastRef.current||ownBasicRef.current||basicCooldownRef.current>0||(which===2?fieldCooldownRef.current:which===1?altCooldownRef.current:abilityCooldownRef.current)>0||(which===2&&game.hero!==1)||menuRef.current||sock.current?.readyState!==1||!foeState.current||foeState.current.hp<=0||game.air)return;
    publish();sock.current.send(JSON.stringify({type:which===2?'castField':which===1?'castAlt':'cast',seq:++attackSeq.current,target:foeState.current.id,x:game.x,y:game.y,z:game.z}));
  };
  const windAction=()=>{
    const game=gameRef.current,w=windRef.current;
    if(slot.current===null||ownHpRef.current<=0||motionRef.current||jumpRef.current||menuRef.current||sock.current?.readyState!==1||foeState.current?.hp!==0||!w||w.openMs>0||w.pads.includes(slot.current as 0|1)||game.air)return;
    const pad=([0,1] as const).find(i=>windPadNear(game,i)&&w.pads[i]===null);
    if(pad===undefined){setBattle('Подойди к свободной печати');return;}
    publish();sock.current.send(JSON.stringify({type:'wind',seq:++attackSeq.current,pad}));
  };
  const surveyAction=()=>{
    const game=gameRef.current,s=surveyRef.current,actor=slot.current;
    if(actor===null||actor!==0&&actor!==1||!s?.unlocked||s.stage===2||s.ready[actor]||ownHpRef.current<=0||motionRef.current||jumpRef.current||prayerRef.current||ownBasicRef.current||ownCastRef.current||menuRef.current||sock.current?.readyState!==1||game.air||game.pace>=1)return;
    if(!surveyPostNear(game,s.stage)){setBattle('Подойди к отмеченному посту');return;}
    publish();sock.current.send(JSON.stringify({type:'survey',seq:++attackSeq.current,stage:s.stage}));
  };
  const surveyActionRef=useRef(surveyAction);
  const lookoutAction=()=>{
    const game=gameRef.current,south=!!lookoutRef.current?.visited,s=south?lookoutSouthRef.current:lookoutRef.current,actor=slot.current,other=peerRef.current;
    if(actor===null||actor!==0&&actor!==1||!s||s.visited||s.ready[actor]||!other?.connected||other.hp<=0||ownHpRef.current<=0||motionRef.current||jumpRef.current||prayerRef.current||ownBasicRef.current||ownCastRef.current||menuRef.current||sock.current?.readyState!==1||game.air||game.pace>=.8||!(south?coopSouthLookoutNear(game):coopLookoutNear(game)))return;
    publish();sock.current.send(JSON.stringify({type:south?'lookoutSouthMark':'lookoutMark',seq:++attackSeq.current}));
  };
  const lookoutActionRef=useRef(lookoutAction);
  const rotorAction=()=>{
    const game=gameRef.current,actor=slot.current,i=roomRotorAt(game);
    if(actor===null||i===-1||i!==rotorNear||!rotorRef.current||rotorRef.current.state[i]||
       ownHpRef.current<=0||foeState.current?.hp!==0||practiceRef.current?.active||menuRef.current||
       ownCombat||Date.now()<combatUntil.current||game.air||game.pace>=.8||game.partyBlocked==='movement'||
       motionRef.current||jumpRef.current||prayerRef.current||ownBasicRef.current||ownCastRef.current||
       rescueRef.current||sock.current?.readyState!==1)return;
    publish();sock.current.send(JSON.stringify({type:'rotor',seq:++attackSeq.current,index:i}));
  };
  const rotorActionRef=useRef(rotorAction);
  const restAction=()=>{
    const game=gameRef.current,actor=slot.current;
    if(actor===null||ownHpRef.current<=0||ownHpRef.current>=5||foeState.current?.hp!==0||menuRef.current||ownCombat||Date.now()<combatUntil.current||game.air||game.pace>=.8||game.partyBlocked==='movement'||coopRestSiteAt(game)<0||motionRef.current||jumpRef.current||prayerRef.current||ownBasicRef.current||ownCastRef.current||rescueRef.current?.actor===actor||sock.current?.readyState!==1)return;
    publish();sock.current.send(JSON.stringify({type:'rest',seq:++attackSeq.current}));
  };
  const restActionRef=useRef(restAction);
  const pingAction=()=>{
    const game=gameRef.current,actor=slot.current;
    if(actor===null||ownHpRef.current<=0||!peerRef.current?.connected||foeState.current?.hp!==0||menuRef.current||ownCombat||Date.now()<combatUntil.current||game.air||motionRef.current||jumpRef.current||prayerRef.current||ownBasicRef.current||ownCastRef.current||rescueRef.current?.actor===actor||sock.current?.readyState!==1)return;
    if(!pingsRef.current.some(p=>p.actor===actor)&&game.pace>=1)return;
    publish();sock.current.send(JSON.stringify({type:'ping',seq:++attackSeq.current}));
  };
  const pingActionRef=useRef(pingAction);
  const mapInviteAction=(marker:string)=>{
    const actor=slot.current,other=peerRef.current,game=gameRef.current;
    if(!mapInvites||actor===null||ownHpRef.current<=0||!other?.connected||other.hp<=0||foeState.current?.hp!==0||!mapRef.current||!menuRef.current||ownCombat||Date.now()<combatUntil.current||game.air||motionRef.current||jumpRef.current||prayerRef.current||ownBasicRef.current||ownCastRef.current||rescueRef.current?.actor===actor||sock.current?.readyState!==1)return;
    publish();sock.current.send(JSON.stringify({type:'pingMarker',seq:++attackSeq.current,marker}));
  };
  const acceptInviteAction=(offer:number)=>{
    const actor=slot.current,other=peerRef.current;
    if(actor===null||rendezvous||!mapOffers?.[actor===0?1:0]||mapOffers[actor===0?1:0]?.serial!==offer||ownHpRef.current<=0||!other?.connected||other.hp<=0||!mapRef.current||!menuRef.current||sock.current?.readyState!==1)return;
    publish();sock.current.send(JSON.stringify({type:'acceptInvite',seq:++attackSeq.current,offer}));
  };
  const dismissInviteAction=(offer:number)=>{
    const actor=slot.current,other=peerRef.current;
    if(!mapInviteDismiss||actor===null||!mapOffers?.some(m=>m?.serial===offer)||ownHpRef.current<=0||!other?.connected||other.hp<=0||!mapRef.current||!menuRef.current||sock.current?.readyState!==1)return;
    publish();sock.current.send(JSON.stringify({type:'dismissMapInvite',seq:++attackSeq.current,offer}));
  };
  const cancelRendezvousAction=(serial:number)=>{
    if(!rendezvous||rendezvous.complete||rendezvous.serial!==serial||slot.current===null||sock.current?.readyState!==1||!mapRef.current||!menuRef.current)return;
    sock.current.send(JSON.stringify({type:'cancelRendezvous',seq:++attackSeq.current,serial}));
  };
  const rescueAction=()=>{
    const game=gameRef.current,other=peerRef.current;
    if(slot.current===null||ownHpRef.current<=0||rescueRef.current||!other?.connected||other.hp!==0||other.blocked||!rescueNear(game,other)||game.pace>=.8||game.air||menuRef.current||motionRef.current||jumpRef.current||prayerRef.current||ownBasicRef.current||ownCastRef.current||sock.current?.readyState!==1)return;
    publish();sock.current.send(JSON.stringify({type:'rescue',seq:++attackSeq.current}));
  };
  const rescueActionRef=useRef(rescueAction);
  const villageAction=()=>{const game=gameRef.current;if(mapRef.current||!villageReady||slot.current===null||!menuRef.current||ownHpRef.current<=0||game.air||game.partyBlocked==='movement'||sock.current?.readyState!==1)return;publish();sock.current.send(JSON.stringify({type:'returnVillage',seq:++attackSeq.current}));};
  const villageActionRef=useRef(villageAction);
  const practiceAction=()=>{const p=practiceRef.current;if(slot.current===null||!p||menuRef.current||sock.current?.readyState!==1||!p.active&&!practiceNear)return;if(!p.active)publish();sock.current.send(JSON.stringify({type:'practice',seq:++attackSeq.current}));};
  const practiceActionRef=useRef(practiceAction);
  const retryAction=()=>{if(slot.current===null||ownHpRef.current!==0||!retryRef.current||sock.current?.readyState!==1)return;sock.current.send(JSON.stringify({type:'retry',seq:++attackSeq.current}));};
  const retryActionRef=useRef(retryAction);
  const focusPeer=()=>{
    const game=gameRef.current;
    if(slot.current===null||ownHpRef.current<=0||menuRef.current||sock.current?.readyState!==1||game.air||game.partyBlocked==='movement'||ownCastRef.current||ownBasicRef.current||prayerRef.current||motionRef.current||jumpRef.current)return;
    const guide=coopPeerGuide(peerRef.current,game,game.yaw);
    if(guide?.focusYaw===null||!guide)return;
    game.yaw=guide.focusYaw;
    setPeerGuide(coopPeerGuide(peerRef.current,game,game.yaw)?.label??null);
  };
  const focusPeerRef=useRef(focusPeer);
  const jumpAction=(boosted=false)=>{
    const game=gameRef.current;
    if(slot.current===null||ownHpRef.current<=0||motionRef.current||jumpRef.current||prayerRef.current||ownCastRef.current||ownBasicRef.current||basicCooldownRef.current>0||menuRef.current||game.air||game.partyBlocked==='movement'||sock.current?.readyState!==1)return;
    if(boosted&&(!windLeapReady||!windRef.current?.used||windRef.current.openMs<=0))return;
    if(!jumpGrounded(game)){setBattle('Прыжок доступен на учебной площадке, западной дороге и площадке роторов');return;}
    publish();sock.current.send(JSON.stringify({type:boosted?'windLeap':'jumpStart',seq:++attackSeq.current}));
  };
  const jumpActionRef=useRef(jumpAction);
  const attackRef=useRef(attack),castRef=useRef(cast),windActionRef=useRef(windAction),prayerStartRef=useRef(prayerStart);
  useEffect(()=>{villageActionRef.current=villageAction;practiceActionRef.current=practiceAction;retryActionRef.current=retryAction;focusPeerRef.current=focusPeer;attackRef.current=attack;castRef.current=cast;windActionRef.current=windAction;prayerStartRef.current=prayerStart;jumpActionRef.current=jumpAction;surveyActionRef.current=surveyAction;lookoutActionRef.current=lookoutAction;rescueActionRef.current=rescueAction;pingActionRef.current=pingAction;restActionRef.current=restAction;rotorActionRef.current=rotorAction;});
  const closeMenu=()=>{const game=gameRef.current;game.paused=false;menuRef.current=false;setMenu(false);closeMap();publish();};
  const toggleMap=()=>{if(!menuRef.current||slot.current===null)return;mapRef.current=!mapRef.current;setMapOpen(mapRef.current);};
  const selectHero=(hero:HeroId)=>{
    if(!menuRef.current||mapRef.current||slot.current===null||sock.current?.readyState!==1)return;
    // Explicit menu only. The server independently checks its last pose.
    sock.current.send(JSON.stringify({type:'select',hero}));
  };
  useEffect(()=>{
    const game=gameRef.current;
    if(Platform.OS!=='web'||typeof window==='undefined')return;
    const key=(e:KeyboardEvent)=>{if(signalRef.current){if(e.type==='keydown'&&!e.repeat){if(e.code==='Escape'||e.code==='KeyL'){e.preventDefault();signalRef.current=false;setSignalOpen(false);}else if(['Digit1','Digit2','Digit3','Digit4'].includes(e.code)){e.preventDefault();sendSignalRef.current((Number(e.code.slice(-1))-1) as CoopSignal);}}return;}if(e.code==='KeyL'&&e.type==='keydown'&&!e.repeat&&!menuRef.current){e.preventDefault();openSignalRef.current();return;}if(e.code==='ShiftLeft'||e.code==='ShiftRight'){if(e.type==='keyup')game.keys.delete(e.code);else if(!e.repeat&&sprintAllowedRef.current()){e.preventDefault();game.keys.add(e.code);}return;}if(mapRef.current){if(e.type==='keydown'&&!e.repeat&&(e.code==='KeyK'||e.code==='Escape')){e.preventDefault();mapRef.current=false;setMapOpen(false);}return;}if(e.code==='KeyK'&&e.type==='keydown'&&!e.repeat&&menuRef.current&&slot.current!==null){e.preventDefault();mapRef.current=true;setMapOpen(true);return;}if(e.code==='KeyJ'&&e.type==='keydown'&&!e.repeat&&slot.current!==null&&menuRef.current){e.preventDefault();villageActionRef.current();return;}if(e.code==='KeyO'&&e.type==='keydown'&&!e.repeat&&slot.current!==null&&!menuRef.current){e.preventDefault();lookoutActionRef.current();return;}if(e.code==='KeyM'&&e.type==='keydown'&&!e.repeat&&slot.current!==null&&!menuRef.current){e.preventDefault();practiceActionRef.current();return;}if(e.code==='KeyN'&&e.type==='keydown'&&!e.repeat&&slot.current!==null&&!menuRef.current){e.preventDefault();retryActionRef.current();return;}if(e.code==='KeyC'&&e.type==='keydown'&&!e.repeat&&slot.current!==null&&!menuRef.current){e.preventDefault();focusPeerRef.current();return;}if(e.code==='KeyX'&&e.type==='keydown'&&!e.repeat&&slot.current!==null&&!menuRef.current){e.preventDefault();rotorActionRef.current();return;}if(e.code==='KeyB'&&e.type==='keydown'&&!e.repeat&&slot.current!==null&&!menuRef.current){e.preventDefault();restActionRef.current();return;}if(e.code==='KeyP'&&e.type==='keydown'&&!e.repeat&&slot.current!==null&&!menuRef.current){e.preventDefault();pingActionRef.current();return;}if(e.code==='KeyH'&&e.type==='keydown'&&!e.repeat&&slot.current!==null&&!menuRef.current){e.preventDefault();rescueActionRef.current();return;}if((e.code==='Space'||e.code==='KeyY')&&e.type==='keydown'&&!e.repeat&&slot.current!==null&&!menuRef.current){e.preventDefault();jumpActionRef.current(e.code==='KeyY');return;}if((e.code==='KeyF'||e.code==='KeyE'||e.code==='KeyR'||e.code==='KeyG'||e.code==='KeyT'||e.code==='KeyV'||e.code==='KeyQ'||e.code==='KeyU')&&e.type==='keydown'&&!e.repeat&&slot.current!==null&&!menuRef.current){e.preventDefault();if(e.code==='KeyE'||e.code==='KeyR'||e.code==='KeyG')castRef.current(e.code==='KeyG'?2:e.code==='KeyR'?1:0);else if(e.code==='KeyT')windActionRef.current();else if(e.code==='KeyV')surveyActionRef.current();else if(e.code==='KeyQ'||e.code==='KeyU')prayerStartRef.current(e.code==='KeyU');else attackRef.current();return;}if(e.type==='keyup')game.keys.delete(e.code);else if(slot.current!==null&&!menuRef.current&&!motionRef.current&&!jumpRef.current&&['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();game.keys.add(e.code);}};
    const blur=()=>resetInputs();
    const hidden=()=>{if(document.hidden)resetInputs();};
    window.addEventListener('keydown',key);window.addEventListener('keyup',key);window.addEventListener('blur',blur);window.addEventListener('resize',blur);document.addEventListener('visibilitychange',hidden);
    return ()=>{window.removeEventListener('keydown',key);window.removeEventListener('keyup',key);window.removeEventListener('blur',blur);window.removeEventListener('resize',blur);document.removeEventListener('visibilitychange',hidden);};
  },[resetInputs]);
  useEffect(()=>{
    const sub=AppState.addEventListener('change',state=>{foreground.current=state==='active';if(state!=='active'){resetInputs();clearRetryTimer();if(ticket.current?.deadline){operation.current++;clearConnectTimer();const old=sock.current;sock.current=null;old?.close();setBusy(false);setReconnectPhase('waiting');}}else if(ticket.current?.deadline&&sock.current===null)scheduleReconnectRef.current();});
    return ()=>sub.remove();
  },[resetInputs]);
  useEffect(()=>()=>{if(signalTimer.current!==null)clearTimeout(signalTimer.current);clearRetryTimer();clearConnectTimer();ticket.current=null;stop.current();const old=sock.current;sock.current=null;old?.close();},[]);
  // Joining the training room mounts its own GL context. The save picker
  // has no active simulation/renderer, and disconnect disposes it.
  useEffect(()=>{if(id===null){stop.current();stop.current=()=>{};}},[id]);
  const renderScene=(gl:ExpoWebGLRenderingContext)=>{
    if(slot.current===null)return;
    const game=gameRef.current;
    stop.current();try{
      const scene=renderer(gl);let raf=0,last=0;
      const frame=(now:number)=>{
        if(last===0)last=now;
        const dt=Math.max(.001,Math.min(.05,(now-last)/1000));last=now;
        if(slot.current!==null&&!menuRef.current){if(ownHpRef.current>0&&!motionRef.current&&!jumpRef.current){game.update(dt);game.hp=ownHpRef.current;}else game.time+=dt;}
        const model=foeModel.current,target=foeState.current;
        if(model&&target){const a=1-Math.exp(-dt*14);model.x+=(target.x-model.x)*a;model.z+=(target.z-model.z)*a;model.face+=Math.atan2(Math.sin(target.face-model.face),Math.cos(target.face-model.face))*a;}
        smoothPeer.current=approachPeer(smoothPeer.current,peerRef.current,dt);
        castImpacts.current=castImpacts.current.filter(c=>game.time-c.time<.72);
        const visuals:CoopActorCastVisual[]=[...prayersRef.current.map(p=>({serial:p.serial,actor:p.actor,hero:1 as const,kind:p.mode,origin:p.origin,center:p.center,angle:p.angle,phase:'charge' as const,progress:1-p.remainingMs/(p.mode==='domain'?8000:5000)})),...activeCasts.current.map(c=>({...c,phase:'charge' as const,progress:1-c.remainingMs/c.windupMs})),...castImpacts.current.map(c=>({...c.visual,progress:(game.time-c.time)/.72}))];
        basicImpacts.current=basicImpacts.current.filter(c=>game.time-c.time<.72);
        const basicVisuals:CoopBasicVisual[]=[...activeBasics.current.map(c=>({...c,phase:'charge' as const,progress:1-c.remainingMs/c.windupMs})),...basicImpacts.current.map(c=>({...c.visual,progress:(game.time-c.time)/.72}))];
        // Feed the authored charged pose to rendering only. Game.update
        // never receives a local heavy action, so no client lunge or hit.
        const motion=motionRef.current;
        if(motion&&!motion.done){game.heavyAngle=motion.angle;game.heavyLeft=Math.max(.001,1.05-motion.elapsedMs/1000);game.counterMode=false;}
        const canonical={x:game.x,y:game.y,z:game.z};
        if(jumpRef.current&&jumpDraw.current){const d=jumpDraw.current,a=jumpRef.current.done?1:1-Math.exp(-dt*20);d.x+=(game.x-d.x)*a;d.y+=(game.y-d.y)*a;d.z+=(game.z-d.z)*a;game.x=d.x;game.y=d.y;game.z=d.z;}
        try{scene.draw(game,{width,height:screenH},smoothPeer.current,foeModel.current,visuals,basicVisuals,target?.hp===0?windRef.current:null,slot.current as 0|1|null,surveyRef.current,dt,pingsRef.current,rotorRef.current);}
        finally{if(motion)game.heavyLeft=0;game.x=canonical.x;game.y=canonical.y;game.z=canonical.z;}
        raf=requestAnimationFrame(frame);
      };raf=requestAnimationFrame(frame);setReady(true);stop.current=()=>{cancelAnimationFrame(raf);scene.dispose();};
    }catch{setStatus('Ошибка WebGL');}
  };
  const canLook=()=>slot.current!==null&&ownHpRef.current>0&&!menuRef.current&&!signalRef.current;
  const canMove=()=>canLook()&&!motionRef.current&&!jumpRef.current;
  const applyTouch=(intent:CoopStick|CoopLook|null)=>{
    if(!intent)return;
    const game=gameRef.current;
    if(intent.kind==='stick'){
      // Release is unconditional even when a host-lock arrives mid-contact.
      const current=canMove()?intent:NEUTRAL_COOP_STICK;
      game.stickX=current.x;game.stickY=current.y;
      setKnob({x:current.knobX,y:current.knobY});
    }else if(canLook()){
      const camera=dragCamera(game.yaw,game.pitch,intent.dx,intent.dy,cameraInverted,cameraSensitivity,cameraVertical);
      game.yaw=camera.yaw;game.pitch=camera.pitch;setPeerGuide(coopPeerGuide(peerRef.current,game,game.yaw)?.label??null);
    }
  };
  const beginTouch=(kind:'stick'|'camera',id:number,x:number,y:number,cx:number,cy:number)=>{
    if(kind==='stick'){if(canMove()){const anchor=touchStickAnchor(stickOrigin,x,y,cx,cy);applyTouch(touchContacts.current.beginStick(id,x,y,anchor.x,anchor.y));}}
    else if(canLook())touchContacts.current.beginCamera(id,x,y);
  };
  const moveTouch=(id:number,x:number,y:number)=>applyTouch(touchContacts.current.move(id,x,y));
  const endTouch=(id:number)=>applyTouch(touchContacts.current.end(id));
  const surveyMarkVisible=!!survey?.unlocked&&survey.stage!==2&&!!surveyGuide?.near&&id!==null&&!survey.ready[id]&&!menu&&ownHp>0;
  const activeLookout=lookout?.visited?lookoutSouth:lookout;
  const lookoutMarkVisible=!!activeLookout&&!activeLookout.visited&&!!lookoutGuide?.near&&id!==null&&!activeLookout.ready[id]&&!menu&&ownHp>0;
  const waitingForPartner=id!==null&&!menu&&ownHp>0&&(!!survey?.unlocked&&survey.stage!==2&&survey.ready[id]||!!activeLookout&&!activeLookout.visited&&activeLookout.ready[id]);
  const practiceVisible=!!practice&&!menu&&(practice.active||practiceNear);
  const rescueHintVisible=!!peer?.connected&&peer.hp===0&&ownHp>0&&!menu&&!rescue;
  const restVisible=foe?.hp===0&&restSite>=0&&ownHp>0&&ownHp<5&&!menu&&!ownCombat&&!rescue;
  const pingVisible=foe?.hp===0&&!!peer?.connected&&peer.hp>0&&ownHp>0&&!menu&&!ownCombat&&!rescue;
  const restHint=foe?.hp===0&&ownHp>0&&ownHp<5&&!rescue&&restSite<0;
  // Keep the centre clear while lining up with a wheel. Restore the route
  // panel on departure, and never displace an active co-op objective.
  const atRotors=!!rotorHint&&!menu&&!surveyMarkVisible&&!lookoutMarkVisible&&!waitingForPartner&&!practiceVisible;
  const trainingVisible=!!foe&&(rotorHint||showObjectives||foe.hp>0||surveyMarkVisible||lookoutMarkVisible||waitingForPartner||practiceVisible||rescue||rescueHintVisible||pingGuide||rendezvous||restVisible||pingVisible||restHint||battle);
  const toggleObjectiveHud=()=>{const value=!showObjectives;setShowObjectives(value);saveObjectiveHud(value);if(!value)setBattle('');};
  return <View style={styles.root}>
    {id!==null&&<GLView style={StyleSheet.absoluteFill} onContextCreate={renderScene}/>}
    {id!==null&&!menu&&<CoopTouchSurface kind='camera' testID='coop-camera' accessibilityLabel='Смахни для поворота камеры' style={StyleSheet.absoluteFill} onContactStart={beginTouch} onContactMove={moveTouch} onContactEnd={endTouch} onContactCancel={resetInputs}/>}
    <View style={styles.top}>
      <CoopButton label='← Главное меню' onPress={returnToMain} testID='coop-solo'/>
      <Text testID={signalToast?'coop-signal-notice':undefined} numberOfLines={1} style={[styles.title,{flex:1,fontSize:signalToast?13:15,color:signalToast?'#173643':'#eef8fb',backgroundColor:signalToast?'#e4dcb3':undefined,padding:signalToast?5:0,borderRadius:6}]}>{signalToast||'LAN • тренировка 2/2'}</Text>
      {id!==null&&peer?.connected&&!menu&&<CoopButton label='Связь • L' onPress={openSignal} testID='coop-signal-open'/>}
      <Text testID="coop-status" style={styles.status}>{status}</Text>
    </View>
    {id===null?<ScrollView style={[styles.join,{maxHeight:screenH-76},roomMode==='host'&&width>=600&&{width:440,top:50,maxHeight:screenH-62,padding:10}]} contentContainerStyle={{gap:roomMode==='host'?6:8}} keyboardShouldPersistTaps='handled'>
      <Text style={styles.title}>Локальная комната</Text>
      {(reconnectPhase==='waiting'||reconnectPhase==='trying')&&<View testID='coop-reconnect-panel' style={{gap:6}}>
        <Text style={styles.title}>Связь прервалась</Text><Text style={styles.note}>Возвращаем твоего героя на прежнее место. Новое сохранение не создаётся.</Text>
        {reconnectPhase==='waiting'&&<CoopButton label='Повторить сейчас' onPress={()=>scheduleReconnect(true)} testID='coop-reconnect-now'/>}
        <CoopButton label='Отменить' onPress={disconnect} testID='coop-reconnect-cancel'/>
      </View>}
      {reconnectPhase==='expired'&&<Text testID='coop-reconnect-expired' style={styles.note}>Старое место недоступно. Новое подключение только по твоему нажатию.</Text>}
      {reconnectPhase!=='waiting'&&reconnectPhase!=='trying'&&!hostInfo&&<View style={{flexDirection:'row',gap:6}}>
        <CoopButton label={roomMode==='join'?'✓ Подключиться':'Подключиться'} onPress={()=>{if(!busy)setRoomMode('join');}} testID='coop-mode-join'/>
        <CoopButton label={roomMode==='host'?'✓ Мои сохранения':'Мои сохранения'} onPress={showHost} testID='coop-mode-host'/>
      </View>}
      {reconnectPhase!=='waiting'&&reconnectPhase!=='trying'&&roomMode==='join'&&!hostInfo&&<>
        <Text style={styles.note}>Введи адрес и код хозяина. Учебная зона: общие испытания и дозор. Монеты и задания одиночной игры недоступны; прогресс комнаты хранится у хозяина.</Text>
        <TextInput testID="coop-address" value={addr} onChangeText={setAddr} style={styles.input} placeholder="192.168.1.5:8765" autoCapitalize="none" autoCorrect={false}/>
        <TextInput testID="coop-code" value={code} onChangeText={setCode} style={styles.input} placeholder="Код комнаты" keyboardType="number-pad" maxLength={6}/>
        <CoopButton label={busy?'Подключение…':'Присоединиться'} onPress={()=>{if(!busy)void connect();}} testID='coop-join'/>
      </>}
      {reconnectPhase!=='waiting'&&reconnectPhase!=='trying'&&roomMode==='host'&&!hostInfo&&<>
        <Text style={styles.title}>Сохранения хозяина</Text>
        <Text style={styles.note}>{nativeLanAvailable?'Сохраняются учебный дух, печати и дозор. Монеты и задания одиночной игры здесь недоступны.':Platform.OS==='web'?'На компьютере сохранения хранит локальный сервер, не браузер.':'Создание комнаты на Android требует отдельной сборки с WindLan. Можно подключиться к локальному серверу, если соединение разрешено.'}</Text>
        <View style={{gap:4,flexDirection:width>=600?'row':'column'}}>{COOP_SAVE_SLOTS.map(n=>{
          const info=saveSlots.find(s=>s.slot===n),r=info?.record;
          const detail=nativeLanAvailable?(info?.status==='empty'?'Новое сохранение':info?.status==='corrupt'?'Повреждено • защищено':r?(r.progress.foeHp===0?'Дух побеждён':'Дух '+r.progress.foeHp+'/6')+(r.progress.relayCompleted?' • Печать пройдена':'')+(r.progress.survey?' • Дозор '+r.progress.survey+'/2':'')+' • '+new Date(r.updatedAt).toLocaleDateString('ru-RU'):'Недоступно'):Platform.OS==='web'?'Слот сервера':'Недоступно без сборки';
          return <Pressable key={n} testID={'coop-save-slot-'+n} accessibilityRole="button" accessibilityState={{selected:n===saveSlot}} onPress={()=>{if(!busy)setSaveSlot(n);}} style={[styles.button,{borderWidth:1,borderColor:n===saveSlot?'#b9e8e2':'#456273',paddingVertical:5,flex:width>=600?1:undefined}]}>
            <Text style={styles.buttonText}>{n===saveSlot?'✓ ':''}Сохранение {n}</Text><Text style={{fontSize:10,color:'#263e49'}}>{detail}</Text>
          </Pressable>;
        })}</View>
        {nativeLanAvailable?<View style={{gap:4}}>
          {hostIps.length>0?<View style={{flexDirection:'row',flexWrap:'wrap',gap:4}}>{hostIps.map(ip=><Text key={ip} onPress={()=>setHostIp(ip)} style={[styles.note,{padding:4,borderColor:hostIp===ip?'#b9e8e2':'#456273',borderWidth:1,borderRadius:4}]}>{ip}</Text>)}</View>:<Text style={styles.note}>Подключись к Wi-Fi или включи точку доступа.</Text>}
          <View style={{flexDirection:'row',justifyContent:'space-between',gap:4}}><CoopButton label='Обновить IP' onPress={()=>void refreshIps()} testID='coop-refresh-ip'/>
            {saveSlots.find(s=>s.slot===saveSlot)?.status!=='corrupt'&&saveSlots.length===3&&<CoopButton label={saveSlots.find(s=>s.slot===saveSlot)?.status==='ready'?'Продолжить мир':'Создать мир'} onPress={()=>void hostRoom()} testID='coop-host'/>}
          </View>
        </View>:Platform.OS==='web'?<View style={{gap:3}}>
          <Text testID='coop-desktop-command' style={styles.note}>npm run coopHost -- --slot {saveSlot} --create</Text>
          <Text style={styles.note}>Для продолжения замени --create на --resume. После запуска подключись по адресу и коду.</Text>
        </View>:null}
        {!!saveError&&<Text testID='coop-save-error' style={styles.note}>{saveError}</Text>}
      </>}
      {hostInfo&&<CoopButton label='Закрыть комнату' onPress={disconnect} testID='coop-stop-host'/>}

    </ScrollView>:<>
      {!ready&&<Text style={[styles.note,{position:'absolute',top:44,alignSelf:'center'}]}>Подготовка мира…</Text>}
      <View testID='coop-own-card' style={[styles.own,compactHud&&styles.ownCompact]}>
        <View style={[styles.ownHeading,compactHud&&styles.ownHeadingCompact]}>
          <View style={compactHud?styles.compactPortrait:styles.fullPortrait}><Portrait index={ownHero}/></View>
          <View style={[styles.ownLabels,compactHud&&styles.ownLabelsCompact]}><Text testID="coop-own" style={styles.title}>Ты • {heroes[ownHero].name}</Text><Text testID='coop-own-hp' style={styles.note}>HP {ownHp}/5</Text></View>
        </View>
        <CoopButton label={ownHp<=0?'Выведен из боя':ownCombat?'После боя':'Мой герой'} onPress={openMenu} testID='coop-own-menu'/>
      </View>
      <View style={[styles.remote,compactHud&&styles.remoteCompact]} testID="coop-peer">
        <View style={[styles.ownHeading,compactHud&&styles.ownHeadingCompact]}>
          <View style={[compactHud?styles.compactPortrait:styles.fullPortrait,{opacity:peer?.connected?1:.4}]}><Portrait index={peer?.hero??(ownHero===0?1:0)}/></View>
          <View style={[styles.ownLabels,compactHud&&styles.ownLabelsCompact]}>
            <Text testID="coop-peer-state" style={styles.title}>{peer?.connected?'Игрок 2 • '+heroes[peer.hero].name:peer?'Переподключение…':'Ожидание игрока'}</Text>
            <Text testID="coop-peer-hp" style={styles.note}>{peer?.connected?'HP '+peer.hp+'/5':'—'}</Text>
          </View>
        </View>
        <View style={[styles.peerActions,compactHud&&styles.peerActionsCompact]}>
          {peerGuide&&peer?.connected&&<Pressable testID='coop-peer-guide' accessibilityRole='button' accessibilityLabel={'Напарник: '+peerGuide+'. Повернуть камеру, C'} disabled={menu||ownHp<=0||casting||!!prayer||!!jump||peerGuide.startsWith('Рядом')} onPress={focusPeer} style={{paddingVertical:4,paddingHorizontal:5,borderRadius:5,backgroundColor:'#31566c'}}>
            <Text style={{fontSize:12,color:'#d4f1ef',fontWeight:'600'}}>{peerGuide}</Text><Text style={{fontSize:10,color:'#b9e8e2'}}>К напарнику • C</Text>
          </Pressable>}
          {compactHud&&<CoopButton label='Выйти' onPress={disconnect} testID='coop-leave'/>}
        </View>
        {hostInfo&&(compactHud?<View style={styles.hostCompact}>
          <Text style={styles.note}>{hostInfo.address}</Text><Text style={styles.note}>Код {hostInfo.code} · Слот {hostInfo.saveSlot}</Text>{!!saveError&&<Text testID='coop-save-error' style={styles.note}>{saveError}</Text>}
        </View>:<><Text style={styles.note}>{hostInfo.address}</Text><Text style={styles.title}>Код {hostInfo.code}</Text><Text style={styles.note}>Сохранение {hostInfo.saveSlot}</Text>{!!saveError&&<Text testID='coop-save-error' style={styles.note}>{saveError}</Text>}</>)}
        {!compactHud&&<CoopButton label='Выйти' onPress={disconnect} testID='coop-leave'/>}
      </View>
      {!menu&&ownHp>0&&<View style={styles.controls} pointerEvents='box-none'>
        <View style={{flexDirection:'row',alignItems:'flex-end',gap:9}} pointerEvents='box-none'>
          <CoopTouchSurface kind='stick' testID='coop-joystick' accessibilityLabel='Джойстик движения' style={styles.joystick} onContactStart={beginTouch} onContactMove={moveTouch} onContactEnd={endTouch} onContactCancel={resetInputs}>
            <View pointerEvents='none' style={styles.joyRing}/>
            {[0,90,180,270].map(deg=><View key={deg} pointerEvents='none' style={[styles.joyMark,{transform:[{rotate:deg+'deg'},{translateY:-45}]}]}/>)}
            <View testID='coop-joystick-thumb' pointerEvents='none' style={[styles.joyThumb,{transform:[{translateX:knob.x},{translateY:knob.y}]}]}/>
          </CoopTouchSurface>
          <View style={{gap:5,alignItems:'stretch'}} pointerEvents='box-none'>{foe?.hp===0&&<Pressable testID='coop-sprint' accessibilityRole='button' accessibilityState={{selected:sprint,disabled:!!jump||ownCombat}} disabled={!!jump||ownCombat} onPress={toggleSprint} style={[styles.button,sprint&&{backgroundColor:'#78cda9'}]}><Text style={styles.buttonText}>{sprint?'Бег ✓':'Бег'}</Text></Pressable>}<CoopButton label={jump&&!jump.done?'В воздухе':'Прыжок'} onPress={()=>jumpAction()} testID='coop-jump'/></View>
        </View>
        <Text style={styles.note} pointerEvents='none'>WASD / стрелки · Shift · Пробел · F / E / R{ownHero===1?' / G / Q / U':''} / T / H / P / B / M</Text>
      </View>}
      {foe&&trainingVisible&&<View style={styles.training} testID='coop-training'>
        {!atRotors&&(showObjectives||foe.hp>0)&&(survey?.unlocked&&foe.hp===0?<>
          <Text testID='coop-foe-hp' style={styles.note}>Дух побеждён!</Text>
          <Text testID='coop-survey-state' style={styles.title}>Дозор двух ветров · {survey.stage}/2</Text>
          {survey.stage!==2&&surveyGuide&&<>
            <Text testID='coop-survey-target' style={styles.note}>{surveyGuide.arrow} {SURVEY_POSTS[survey.stage].name} · {Math.round(surveyGuide.distance)} м</Text>
            <Text testID='coop-survey-ready' style={styles.note}>Ты {survey.ready[id]?'✓':'○'} · <Text testID='coop-survey-partner'>Напарник: {coopSurveyPartner(survey,peer)}</Text></Text>
            {surveyGuide.near&&!survey.ready[id]&&!menu&&ownHp>0?<CoopButton label='Отметиться • V' onPress={surveyAction} testID='coop-survey-mark'/>:<Text style={styles.note}>{survey.ready[id]?'Дождись напарника на посту':'Доберитесь вместе и остановитесь'}</Text>}
          </>}
          {survey.stage===2&&<><Text testID='coop-survey-complete' style={styles.note}>Оба поста исследованы</Text>
            {lookout&&<><Text testID='coop-lookout-state' style={styles.note}>{lookout.visited?'Бухту посетили вместе ✓':'Восточная бухта · по желанию'}</Text>
              {lookoutSouth&&<Text testID='coop-lookout-south-state' style={styles.note}>{lookoutSouth.visited?'Южный вид посетили вместе ✓':'Южный вид · по желанию'}</Text>}
              {lookoutGuide&&activeLookout&&<><Text testID='coop-lookout-guide' style={styles.note}>{lookoutGuide.arrow} {lookout.visited?'Южный':'Северный'} вид · {Math.round(lookoutGuide.distance)} м</Text>
                <Text testID='coop-lookout-ready' style={styles.note}>Ты {activeLookout.ready[id]?'✓':'○'} · Напарник {activeLookout.ready[id===0?1:0]?'✓':'○'}</Text>
                {lookoutGuide.near&&!activeLookout.ready[id]&&!menu&&ownHp>0&&<CoopButton label='Посмотреть вместе • O' onPress={lookoutAction} testID='coop-lookout-mark'/>}</>}
              <Text testID='coop-lookout-session' style={styles.note}>Только в комнате · без награды</Text></>}
          </>}
        </>:<>
          <Text style={styles.title} testID='coop-foe-hp'>{foe.hp>0?(practice?.active?'Спарринг • ':'Учебный дух • ')+foe.hp+'/'+foe.maxHp:'Дух побеждён!'}</Text>
          <View style={styles.hpTrack}><View style={[styles.hpFill,{width:(foe.hp/foe.maxHp*100)+'%'}]}/></View>
          <Text testID='coop-foe-phase' style={styles.note}>{foe.hp>0?(foe.stun>0?'Дух оглушён':foe.windup>0?'Дух готовит удар!':foe.target!==null?'Дух преследует':'Дух ожидает'):'Победа'}</Text>
        </>)}
        {!showObjectives&&foe.hp===0&&surveyMarkVisible&&<CoopButton label='Отметиться • V' onPress={surveyAction} testID='coop-survey-mark'/>}
        {!showObjectives&&foe.hp===0&&lookoutMarkVisible&&<CoopButton label='Посмотреть вместе • O' onPress={lookoutAction} testID='coop-lookout-mark'/>}
        {!showObjectives&&waitingForPartner&&<Text testID='coop-objective-awaiting-peer' style={styles.note}>Отмечено ✓ · Ждём напарника</Text>}
        {practice?.active&&!menu&&<CoopButton label='Прервать • M' onPress={practiceAction} testID='coop-practice-stop'/>}
        {practice&&!practice.active&&practiceNear&&!menu&&<><Text testID='coop-practice-state' style={styles.note}>{practice.ready[id]?'Ожидаем напарника':practice.ready[id===0?1:0]?'Напарник готов':'Спарринг без награды'}</Text><CoopButton label={practice.ready[id]?'Отменить • M':'Спарринг • M'} onPress={practiceAction} testID='coop-practice'/></>}
        {rescue&&<Text testID='coop-rescue-progress' style={styles.note}>{rescue.actor===id?'Помогаешь напарнику':'Напарник помогает'} · {(rescue.remainingMs/1000).toFixed(1)}с</Text>}
        {peer?.connected&&peer.hp===0&&ownHp>0&&!menu&&!rescue&&(rescueReady?<CoopButton label='Помочь • H' onPress={rescueAction} testID='coop-rescue'/>:<Text testID='coop-rescue-hint' style={styles.note}>Подойди к напарнику и остановись</Text>)}
        {rendezvous&&meetingGuide&&foe.hp===0&&!menu&&<Text testID='coop-rendezvous-guide' style={styles.note}>{rendezvous.complete?'Встреча состоялась ✓':meetingGuide.arrow+' Встреча: '+coopMapInviteLabel(rendezvous.marker)+' · '+Math.round(meetingGuide.distance)+' м · '+rendezvous.ready.filter(Boolean).length+'/2 · '+Math.ceil(rendezvous.remainingMs/1000)+'с'}</Text>}
        {pingGuide&&foe.hp===0&&<Text testID='coop-ping-guide' style={styles.note}>{pingGuide.arrow} Метка напарника · {Math.round(pingGuide.distance)} м · {Math.ceil(pingGuide.remainingMs/1000)}с</Text>}
        {!!rotorHint&&!menu&&<Text testID='coop-rotor-state' style={styles.note}>{rotorHint}</Text>}
        {rotorNear!==-1&&!menu&&!ownCombat&&ownHp>0&&!rescue?
          <CoopButton label={'Ротор '+(rotorNear+1)+' • X'} onPress={rotorAction} testID='coop-rotor'/>:
          foe.hp===0&&restSite>=0&&ownHp>0&&ownHp<5&&!menu&&!ownCombat&&!rescue?<CoopButton label='Отдохнуть • B' onPress={restAction} testID='coop-rest'/>:foe.hp===0&&peer?.connected&&peer.hp>0&&ownHp>0&&!menu&&!ownCombat&&!rescue&&<CoopButton label={pings.some(p=>p.actor===id)?'Снять метку • P':'Позвать • P'} onPress={pingAction} testID='coop-ping'/>}
        {(!atRotors||restHint)&&(showObjectives||foe.hp>0||restHint||battle)&&<Text testID='coop-battle' style={styles.note}>{restHint?'Отдых: чайная или приют':battle||(survey?.unlocked?'Исследование вдвоём':'Один противник для двоих')}</Text>}
      </View>}
      {foe&&foe.hp>0&&ownHp>0&&!menu&&ownHero===1&&<View style={styles.prayer}><CoopButton label={prayer?.mode==='prayer'?'Молитва '+prayer.picks.length+'/2 · '+Math.ceil(prayer.remainingMs/1000)+'с':'Молитва '+prayerGauge+'/4 • Q'} onPress={()=>prayerStart()} testID='coop-prayer'/>
        <CoopButton label={prayer?.mode==='domain'?'Область '+prayer.picks.length+'/3 · '+Math.ceil(prayer.remainingMs/1000)+'с':'Ульта '+domainCharge+'/3 • U'} onPress={()=>prayerStart(true)} testID='coop-domain'/></View>}
      {foe&&foe.hp>0&&ownHp>0&&!menu&&<View style={styles.attack}><View style={styles.attackAction}><Text style={styles.note}>{TRAINING_BASICS[ownHero][nextBasicStep(ownHero,basicStep)-1].range} м{basicCooldown>0?' · '+(basicCooldown/1000).toFixed(1)+'с':''}</Text><CoopButton label={'Удар '+nextBasicStep(ownHero,basicStep)+'/'+TRAINING_BASICS[ownHero].length} onPress={attack} testID='coop-attack'/></View>
        <View style={styles.attackAction}><Text style={styles.note}>Навык • {TRAINING_ABILITIES[ownHero].range} м</Text>
        <CoopButton label={prayer?'Выбор: Луч':casting?'Подготовка…':abilityCooldown>0?TRAINING_ABILITIES[ownHero].name+' '+(abilityCooldown/1000).toFixed(1)+'с':TRAINING_ABILITIES[ownHero].name} onPress={()=>cast()} testID='coop-cast'/></View>
        <View style={styles.attackAction}><Text style={styles.note}>Навык • {TRAINING_ALTERNATE_ABILITIES[ownHero].range} м</Text><CoopButton label={prayer?'Выбор: Перо':casting?'Подготовка…':altCooldown>0?TRAINING_ALTERNATE_ABILITIES[ownHero].name+' '+(altCooldown/1000).toFixed(1)+'с':TRAINING_ALTERNATE_ABILITIES[ownHero].name} onPress={()=>cast(1)} testID='coop-cast-alt'/></View>{ownHero===1&&<View style={styles.attackAction}><Text style={styles.note}>Навык • {TRAINING_FIELD.range} м</Text><CoopButton label={prayer?'Выбор: Поле':casting?'Подготовка…':fieldCooldown>0?'Поле '+(fieldCooldown/1000).toFixed(1)+'с':'Поле'} onPress={()=>cast(2)} testID='coop-cast-field'/></View>}</View>}
      {foe?.hp===0&&wind&&ownHp>0&&!menu&&coopWindNotice(showObjectives,mapOwn,wind)&&<View style={[styles.attack,{flexDirection:'column',alignItems:'stretch',maxWidth:180}]}>
        <Text testID='coop-wind-state' style={styles.title}>{wind.openMs>0?'Ветер открыт · '+Math.ceil(wind.openMs/1000)+'с':'Печати ветра · '+wind.pads.filter(p=>p!==null).length+'/2'}</Text>
        <Text style={styles.note}>{wind.openMs>0?(!wind.used?'Вместе открыли проход':wind.used[id]?'Порыв использован':'Один порыв со своей печати'):wind.pads.includes(id)?'Оставайся на печати':'По одному игроку на печать'}</Text>
        {windLeapReady&&!menu&&<CoopButton label='Порыв • Y' onPress={()=>jumpAction(true)} testID='coop-wind-leap'/>}
        {wind.openMs===0&&!wind.pads.includes(id)&&<CoopButton label={ownCombat?'После боя':'Зарядить • T'} onPress={windAction} testID='coop-wind'/>}
      </View>}
      {ownHp<=0&&<View style={[styles.attack,{flexDirection:'column'}]}><Text style={styles.title}>Ты выведен из боя</Text>{retry?<><Text testID='coop-retry-state' style={styles.note}>{peer?.connected?(retry.ready[id]?'Ты готов — ожидаем напарника':retry.ready[id===0?1:0]?'Напарник готов':'Оба героя выведены из боя'):'Можно вернуться самостоятельно'}</Text><CoopButton label={retry.ready[id]?'Отменить • N':'В приют • N'} onPress={retryAction} testID='coop-retry'/></>:<Text style={styles.note}>{peer&&!peer.connected?'Ожидание переподключения…':'Напарник может помочь подняться'}</Text>}</View>}
      {menu&&!mapOpen&&<View style={styles.join}><Text style={styles.title}>Свой персонаж</Text><Text style={styles.note}>Место второго игрока не изменяется.</Text>
        {([0,1] as const).map(h=><Pressable testID={'coop-select-'+h} key={h} style={styles.button} onPress={()=>selectHero(h)}><Text style={styles.buttonText}>{heroes[h].name}{ownHero===h?' ✓':''}</Text></Pressable>)}<View style={{flexDirection:'row',justifyContent:'center',gap:6}}>{villageReady&&<CoopButton label='В деревню • J' onPress={villageAction} testID='coop-village-return'/>}<CoopButton label='Продолжить' onPress={closeMenu} testID='coop-menu-close'/></View><View style={{flexDirection:'row',justifyContent:'center',gap:6}}><CoopButton label='Карта • K' onPress={toggleMap} testID='coop-map-open'/><Pressable testID='coop-objective-hud-toggle' accessibilityRole='switch' accessibilityLabel='Цели на экране' accessibilityState={{checked:showObjectives}} aria-checked={showObjectives} onPress={toggleObjectiveHud} style={styles.button}><Text style={styles.buttonText}>Цели · {showObjectives?'ВКЛ':'ВЫКЛ'}</Text></Pressable></View></View>}
      {signalOpen&&<View testID='coop-signal-overlay' style={styles.signalBackdrop}><View style={styles.signalPanel}><Text style={styles.title}>Сигнал напарнику</Text><Text style={styles.note}>Игра продолжается. Выбери короткое сообщение.</Text><View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>{COOP_SIGNAL_LABELS.map((label,i)=><Pressable key={i} testID={'coop-signal-'+i} accessibilityRole='button' onPress={()=>sendSignal(i as CoopSignal)} style={[styles.button,{width:'48%'}]}><Text style={styles.buttonText}>{i+1} · {label}</Text></Pressable>)}</View><CoopButton label='Закрыть • L' onPress={closeSignal} testID='coop-signal-close'/></View></View>}
      {menu&&mapOpen&&<CoopRouteMap width={width} height={screenH} own={mapOwn} peer={peer} foe={foe} wind={wind} survey={survey} lookout={lookout} lookoutSouth={lookoutSouth} rotors={rotorMapState} pings={pings} mapOffers={mapOffers} rendezvous={rendezvous} onAcceptInvite={acceptInviteAction} onDismissInvite={mapInviteDismiss?dismissInviteAction:undefined} onCancelRendezvous={cancelRendezvousAction} onInvite={mapInvites?mapInviteAction:undefined} onClose={closeMap}/>}
    </>}
  </View>;
}
type ContactKind='stick'|'camera';
type CoopTouchSurfaceProps=ViewProps&{
  kind:ContactKind;
  onContactStart:(kind:ContactKind,id:number,x:number,y:number,cx:number,cy:number)=>void;
  onContactMove:(id:number,x:number,y:number)=>void;
  onContactEnd:(id:number)=>void;
  onContactCancel:()=>void;
};
function CoopTouchSurface({kind,onContactStart,onContactMove,onContactEnd,onContactCancel,style,children,...rest}:CoopTouchSurfaceProps){
  const touchStyle=Platform.OS==='web'?({touchAction:'none'} as ViewStyle):undefined;
  const input:ViewProps=Platform.OS==='web'?{
    onPointerDown:e=>{
      if(e.nativeEvent.button!==0)return;
      const element=e.currentTarget as unknown as Element,rect=element.getBoundingClientRect();
      onContactStart(kind,e.nativeEvent.pointerId,e.nativeEvent.pageX,e.nativeEvent.pageY,rect.left+window.scrollX+rect.width/2,rect.top+window.scrollY+rect.height/2);
      try{element.setPointerCapture(e.nativeEvent.pointerId);}catch{/* Cancel/blur still release the contact. */}
    },
    onPointerMove:e=>onContactMove(e.nativeEvent.pointerId,e.nativeEvent.pageX,e.nativeEvent.pageY),
    onPointerUp:e=>onContactEnd(e.nativeEvent.pointerId),
    onPointerCancel:e=>onContactEnd(e.nativeEvent.pointerId),
    onLostPointerCapture:e=>onContactEnd(e.nativeEvent.pointerId),
  }:{
    onTouchStart:e=>{
      for(const t of e.nativeEvent.changedTouches){
        // Use the touch target's local coordinates (thumb art is pointer-inert).
        onContactStart(kind,t.identifier,t.pageX,t.pageY,t.pageX-t.locationX+COOP_STICK_SIZE/2,t.pageY-t.locationY+COOP_STICK_SIZE/2);
      }
    },
    onTouchMove:(e:GestureResponderEvent)=>{for(const t of e.nativeEvent.changedTouches)onContactMove(t.identifier,t.pageX,t.pageY);},
    onTouchEnd:(e:GestureResponderEvent)=>{for(const t of e.nativeEvent.changedTouches)onContactEnd(t.identifier);},
    onTouchCancel:()=>onContactCancel(),
  };
  return <View {...rest} style={[style,touchStyle]} {...input}>{children}</View>;
}
function CoopButton({label,onPress,testID}:{label:string;onPress:()=>void;testID:string}){return <Pressable testID={testID} accessibilityRole="button" onPress={onPress} style={styles.button}><Text style={styles.buttonText}>{label}</Text></Pressable>}
const styles=StyleSheet.create({
 signalBackdrop:{position:'absolute',top:0,bottom:0,left:0,right:0,zIndex:110,elevation:110,backgroundColor:'#122c3e66',alignItems:'center',justifyContent:'center'},signalPanel:{width:300,maxWidth:'94%',padding:12,borderRadius:10,backgroundColor:'#19374bf8',gap:7},
 root:{flex:1,backgroundColor:'#18283c'},top:{position:'absolute',top:10,left:12,right:12,flexDirection:'row',alignItems:'center',gap:10},title:{color:'#eef8fb',fontWeight:'700',fontSize:15},status:{marginLeft:'auto',color:'#b8eee6',fontWeight:'600',backgroundColor:'#183348da',padding:8,borderRadius:8},
 join:{position:'absolute',alignSelf:'center',top:64,width:260,maxWidth:'90%',backgroundColor:'#19374bf5',borderColor:'#84bdbb',borderWidth:1,borderRadius:12,padding:12,gap:8},
 note:{color:'#b6d2dd',fontSize:11},input:{color:'#effafe',backgroundColor:'#0b2335',borderWidth:1,borderColor:'#5a8e9f',borderRadius:8,padding:8},button:{backgroundColor:'#b9e8e2',borderRadius:8,padding:8,alignItems:'center'},buttonText:{color:'#173643',fontWeight:'700',fontSize:13},
 own:{position:'absolute',top:62,left:12,backgroundColor:'#19374be8',borderRadius:10,padding:8,alignItems:'center',gap:5},ownCompact:{top:52,padding:6,gap:5},ownHeading:{alignItems:'center',gap:5},ownHeadingCompact:{flexDirection:'row',gap:6},ownLabels:{alignItems:'center',gap:5},ownLabelsCompact:{alignItems:'flex-start',gap:2},compactPortrait:{width:32,height:32},fullPortrait:{width:56,height:56},remote:{position:'absolute',top:62,right:12,backgroundColor:'#19374be8',borderRadius:10,padding:8,alignItems:'center',gap:5},remoteCompact:{top:52,padding:6,gap:5},peerActions:{alignItems:'center',gap:5},peerActionsCompact:{flexDirection:'row',gap:6},hostCompact:{alignItems:'center',gap:2,maxWidth:168},
 training:{position:'absolute',top:54,alignSelf:'center',backgroundColor:'#19374bdc',borderRadius:9,padding:7,gap:4,minWidth:160,alignItems:'center'},hpTrack:{height:5,width:130,backgroundColor:'#0b2335',borderRadius:3,overflow:'hidden'},hpFill:{height:5,backgroundColor:'#70dbc9'},attack:{position:'absolute',right:12,bottom:12,flexDirection:'row',alignItems:'center',gap:8,backgroundColor:'#19374bdc',borderRadius:10,padding:8},attackAction:{alignItems:'center',gap:4,minWidth:74},
 prayer:{position:'absolute',right:12,bottom:84,flexDirection:'row',gap:4,backgroundColor:'#19374bdc',borderRadius:10,padding:4},controls:{position:'absolute',bottom:12,left:12,gap:5,alignItems:'flex-start'},joystick:{width:COOP_STICK_SIZE,height:COOP_STICK_SIZE,borderRadius:COOP_STICK_SIZE/2,borderWidth:1,borderColor:'#9ee4dcbb',backgroundColor:'#19374b99',alignItems:'center',justifyContent:'center'},joyRing:{position:'absolute',width:84,height:84,borderRadius:42,borderWidth:1,borderColor:'#a5e0dc55'},joyMark:{position:'absolute',width:3,height:9,borderRadius:2,backgroundColor:'#b9e8e299'},joyThumb:{width:40,height:40,borderRadius:20,backgroundColor:'#b9e8e2c9',borderWidth:1,borderColor:'#e4f9f4',shadowColor:'#102b39',shadowOpacity:.35,shadowRadius:3,elevation:2},
});
