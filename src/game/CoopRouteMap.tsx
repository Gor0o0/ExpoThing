import {useState} from 'react';
import {View,Text,Pressable,StyleSheet,ScrollView} from 'react-native';
import Svg,{Circle,Rect,Path,Text as SvgText,G} from 'react-native-svg';
import {COOP_EAST_ROUTE,COOP_EAST_SOUTH_ROUTE,COOP_ROTOR_ROUTE,COOP_MAP_CORRIDORS,coopEastMapMarkers,coopRotorMapMarkers,coopMapBounds,coopMapActorLabel,coopMapInviteLabel,coopMapMarkers,coopMapPosition,type CoopMapRegion} from './coop-map';
import type {CoopPeer,CoopEnemy,CoopWind,CoopSurvey,CoopPing,CoopLookout,CoopRotors,CoopMapOffers,CoopRendezvous} from './coop';
import {heroes} from './hero';
import {ROTOR_COURT_JUMP_BOUNDS} from './coopRoom';
type Props={width:number;height:number;own:CoopPeer|null;peer:CoopPeer|null;foe:CoopEnemy|null;wind:CoopWind|null;survey:CoopSurvey|null;lookout:CoopLookout|null;lookoutSouth?:CoopLookout|null;rotors?:CoopRotors;pings:CoopPing[];mapOffers?:CoopMapOffers;rendezvous?:CoopRendezvous|null;onAcceptInvite?:(serial:number)=>void;onDismissInvite?:(serial:number)=>void;onCancelRendezvous?:(serial:number)=>void;onInvite?:(marker:string)=>void;onClose:()=>void};
const OWN='#a8e9ff',PEER='#ffd68c';
const EAST_PATH=COOP_EAST_ROUTE.map(([x,z],i)=>{const p=coopMapPosition({x,z},'east');return `${i?'L':'M'}${p.x},${p.z}`;}).join(' ');
const EXTENDED_EAST_PATH=COOP_EAST_ROUTE.map(([x,z],i)=>{const p=coopMapPosition({x,z},'east',true);return `${i?'L':'M'}${p.x},${p.z}`;}).join(' ');
const SOUTH_PATH=COOP_EAST_SOUTH_ROUTE.map(([x,z],i)=>{const p=coopMapPosition({x,z},'east',true);return `${i?'L':'M'}${p.x},${p.z}`;}).join(' ');
const ROTOR_PATH=COOP_ROTOR_ROUTE.map(([x,z],i)=>{const p=coopMapPosition({x,z},'rotors');return `${i?'L':'M'}${p.x},${p.z}`;}).join(' ');
export function CoopRouteMap({width,height,own,peer,foe,wind,survey,lookout,lookoutSouth,rotors,pings,mapOffers,rendezvous,onAcceptInvite,onDismissInvite,onCancelRendezvous,onInvite,onClose}:Props){
 // Prefer the local hero's detailed area when already travelling east.
 // The tab itself is local and never sends an intent or writes a save.
 const [selected,setSelected]=useState<CoopMapRegion>(()=>own&&coopMapPosition(own).outside?(rotors&&!coopMapPosition(own,'rotors').outside?'rotors':lookout&&!coopMapPosition(own,'east',!!lookoutSouth).outside?'east':'west'):'west');
 const region:CoopMapRegion=selected==='east'&&lookout?'east':selected==='rotors'&&rotors?'rotors':'west',east=region==='east',rotorRegion=region==='rotors',extended=east&&!!lookoutSouth&&!!lookout?.visited,bounds=coopMapBounds(region,extended);
 const markers=east?coopEastMapMarkers(lookout,lookoutSouth??null):rotorRegion?coopRotorMapMarkers(rotors):coopMapMarkers(foe,wind,survey),compact=height<=360;
 const [inviteMarker,setInviteMarker]=useState<string|null>(null);
 const invite=onInvite&&!!own?.connected&&own.hp>0&&!!peer?.connected&&peer.hp>0?onInvite:undefined;
 const selectedInvite=invite?markers.find(m=>m.id===inviteMarker):undefined;
 const incoming=own&&peer?.connected&&own.hp>0&&peer.hp>0&&!rendezvous?mapOffers?.[own.id===0?1:0]:null;
 const outgoing=own?.connected&&peer?.connected&&own.hp>0&&peer.hp>0?mapOffers?.[own.id]:null;
 const ownInviteMs=outgoing&&own?pings.find(p=>p.actor===own.id)?.remainingMs:undefined;
 const incomingMs=incoming&&peer?pings.find(p=>p.actor===peer.id)?.remainingMs:undefined;
 const rendezvousAt=rendezvous?coopMapPosition(rendezvous,region,extended):null;
 const tabs:CoopMapRegion[]=['west',...(lookout?['east' as const]:[]),...(rotors?['rotors' as const]:[])];
 const mapW=bounds.maxX-bounds.minX,mapH=bounds.maxZ-bounds.minZ,step=east?10:5;
 const visiblePings=pings.filter(p=>!coopMapPosition(p,region,extended).outside),outsidePings=pings.length-visiblePings.length;
 const portrait=width<500,legendW=portrait?0:Math.min(190,width*.31);
 const canvasW=Math.max(100,width-legendW-34),canvasH=Math.max(96,height-(portrait?180:68));
 const actor=(p:CoopPeer|null,color:string,id:string)=>{
  if(!p?.connected)return null;
  const at=coopMapPosition(p,region,extended);
  return <G key={id} x={at.x} y={at.z} testID={'coop-map-'+id} opacity={at.outside?.65:1}>
   <Circle r="1.15" fill="#192d3a" stroke={color} strokeWidth=".2"/>
   <Path d="M0 -0.84L.55 .50L0 .22L-.55 .50Z" fill={color} rotation={180-p.face*180/Math.PI} origin="0,0"/>
   <SvgText y="-.02" x="1.35" fontSize="1.28" fill={color} stroke="#173040" strokeWidth=".04">{id==='own'?'Ты':'2'}</SvgText>
  </G>;
 };
 return <View style={styles.overlay} testID="coop-route-map">
  <View style={styles.header}><View style={{flex:1}}><Text style={styles.title}>Схема кооператива</Text><Text style={styles.note}>{east||rotorRegion?'Север ↑ · проверенный пеший маршрут':'Север ↑ · известные места учебной области'}</Text></View>{tabs.length>1&&<View style={styles.tabs}>{tabs.map(v=><Pressable testID={'coop-map-tab-'+v} key={v} accessibilityRole='tab' accessibilityState={{selected:region===v}} onPress={()=>setSelected(v)} style={[styles.tab,region===v&&styles.tabSelected]}><Text style={[styles.tabText,region===v&&styles.tabTextSelected]}>{v==='west'?'Запад':v==='east'?'Восток':'Роторы'}</Text></Pressable>)}</View>}<Pressable testID="coop-map-close" accessibilityRole="button" onPress={onClose} style={styles.button}><Text style={styles.buttonText}>Назад • K</Text></Pressable></View>
  <View style={[styles.body,{flexDirection:portrait?'column':'row'}]}>
   <View style={[styles.canvas,{width:canvasW,height:canvasH}]} pointerEvents="none">
    <Svg testID={east?"coop-east-map-canvas":rotorRegion?"coop-rotor-map-canvas":"coop-west-map-canvas"} width="100%" height="100%" viewBox={`-1 -1 ${mapW+2} ${mapH+2}`}>
      <Rect x="0" y="0" width={mapW} height={mapH} rx="1" fill="#203c40" stroke="#416b69" strokeWidth=".25"/>
      {Array.from({length:Math.ceil(mapW/step)},(_,i)=><Path key={'x'+i} d={`M${i*step},0V${mapH}`} stroke="#527773" strokeOpacity=".24" strokeWidth=".08"/>)}
      {Array.from({length:Math.ceil(mapH/step)},(_,i)=><Path key={'z'+i} d={`M0,${i*step}H${mapW}`} stroke="#527773" strokeOpacity=".24" strokeWidth=".08"/>)}
      {rotorRegion&&<Rect testID="coop-map-rotor-jump-zone" x={ROTOR_COURT_JUMP_BOUNDS.minX-bounds.minX} y={ROTOR_COURT_JUMP_BOUNDS.minZ-bounds.minZ} width={ROTOR_COURT_JUMP_BOUNDS.maxX-ROTOR_COURT_JUMP_BOUNDS.minX} height={ROTOR_COURT_JUMP_BOUNDS.maxZ-ROTOR_COURT_JUMP_BOUNDS.minZ} fill="#466f63" stroke="#658c76" strokeWidth=".1" rx=".18"/>}
      {east||rotorRegion?<Path testID={east?"coop-map-east-route":"coop-map-rotor-route"} d={east?extended?EXTENDED_EAST_PATH:EAST_PATH:ROTOR_PATH} stroke="#86dcc7" strokeWidth=".32" strokeDasharray=".6 .25" strokeLinejoin="round" fill="none"/>:COOP_MAP_CORRIDORS.map((r,i)=><Rect key={i} x={r.minX-bounds.minX} y={r.minZ-bounds.minZ} width={r.maxX-r.minX} height={r.maxZ-r.minZ} fill="#466f63" stroke="#658c76" strokeWidth=".1" rx=".18"/>)}
      {extended&&<Path testID="coop-map-east-south-route" d={SOUTH_PATH} stroke="#86dcc7" strokeWidth=".32" strokeDasharray=".6 .25" strokeLinejoin="round" fill="none"/>}
      {markers.map((m,i)=>{const p=coopMapPosition(m.point,region,extended);return <G key={m.id} x={p.x} y={p.z} testID={'coop-map-marker-'+m.id}><Circle r=".9" fill={m.color} stroke="#203c40" strokeWidth=".15"/><SvgText fontSize="1.07" y=".39" textAnchor="middle" fill="#173643">{i+1}</SvgText></G>;})}
      {visiblePings.map(p=>{const q=coopMapPosition(p,region,extended);return <Circle key={p.actor} testID={'coop-map-ping-'+p.actor} cx={q.x} cy={q.z} r="1.55" stroke={p.actor===own?.id?OWN:PEER} strokeWidth=".17" strokeDasharray=".4 .22" fill="none"/>;})}
      {rendezvousAt&&!rendezvousAt.outside&&<Circle testID='coop-map-rendezvous-pin' cx={rendezvousAt.x} cy={rendezvousAt.z} r='1.8' fill='none' stroke='#e8f4a1' strokeWidth='.3' strokeDasharray='.25 .14'/>}
      {actor(own,OWN,'own')}{actor(peer,PEER,'peer')}
      <Path d="M2.1 3.2L2.1 .9M1.5 1.6L2.1 .9L2.7 1.6" stroke="#daede7" strokeWidth=".18" fill="none"/>
      <Path d={`M2 ${mapH-1.6}h5m-5 -.3v.6m5 -.6v.6`} stroke="#daede7" strokeWidth=".13" fill="none"/>
      <SvgText x="4.5" y={mapH-.6} fontSize="1" fill="#daede7" textAnchor="middle">5 м</SvgText>
    </Svg>
   </View>
   <ScrollView style={{width:portrait?canvasW:legendW,maxHeight:portrait?112:canvasH}} contentContainerStyle={styles.legend}>
    <Text testID="coop-map-own-status" style={[styles.note,{color:OWN}]}>Ты · {own?heroes[own.hero].name:''} · {coopMapActorLabel(own,region,extended)}</Text>
    <Text testID="coop-map-peer-status" style={[styles.note,{color:PEER}]}>Игрок 2 · {peer?heroes[peer.hero].name+' · ':''}{coopMapActorLabel(peer,region,extended)}</Text>
    {rendezvous&&<View style={styles.invitePanel}>
      <Text testID='coop-map-meeting-state' style={styles.note}>{rendezvous.complete?'Встреча состоялась ✓':'Встреча: '+coopMapInviteLabel(rendezvous.marker)+' · '+rendezvous.ready.filter(Boolean).length+'/2 · '+Math.ceil(rendezvous.remainingMs/1000)+'с'}</Text>
      {rendezvousAt?.outside&&!rendezvous.complete&&<Text style={styles.note}>В другой области схемы</Text>}
      {!rendezvous.complete&&onCancelRendezvous&&<Pressable testID='coop-map-cancel-meeting' accessibilityRole='button' onPress={()=>onCancelRendezvous(rendezvous.serial)} style={styles.inviteButton}><Text style={styles.buttonText}>Отменить встречу</Text></Pressable>}
    </View>}
    {incoming&&onAcceptInvite&&<View style={styles.invitePanel}>
      <Text testID='coop-map-incoming-invite' style={styles.note}>Напарник зовёт: {coopMapInviteLabel(incoming.marker)}</Text>
      {onDismissInvite&&incomingMs!==undefined&&<Text testID='coop-map-incoming-time' style={styles.note}>Осталось {Math.ceil(incomingMs/1000)} с</Text>}
      <Pressable testID='coop-map-accept-invite' accessibilityRole='button' onPress={()=>onAcceptInvite(incoming.serial)} style={styles.inviteButton}><Text style={styles.buttonText}>Принять встречу</Text></Pressable>
      {onDismissInvite&&<Pressable testID='coop-map-decline-invite' accessibilityRole='button' onPress={()=>onDismissInvite(incoming.serial)} style={[styles.inviteButton,styles.secondaryInvite]}><Text style={styles.secondaryText}>Отклонить</Text></Pressable>}
    </View>}
    {outgoing&&onDismissInvite&&<View style={styles.invitePanel}>
      <Text testID='coop-map-outgoing-invite' style={styles.note}>Приглашение: {coopMapInviteLabel(outgoing.marker)}{ownInviteMs===undefined?'':' · '+Math.ceil(ownInviteMs/1000)+' с'}</Text>
      <Pressable testID='coop-map-withdraw-invite' accessibilityRole='button' onPress={()=>onDismissInvite(outgoing.serial)} style={[styles.inviteButton,styles.secondaryInvite]}><Text style={styles.secondaryText}>Отозвать</Text></Pressable>
    </View>}
    {invite&&<View style={styles.invitePanel}>
      {selectedInvite?<><Text style={styles.note} testID="coop-map-invite-selected">Куда: {selectedInvite.name}</Text><Pressable testID="coop-map-invite" accessibilityRole="button" onPress={()=>invite(selectedInvite.id)} style={styles.inviteButton}><Text style={styles.buttonText}>Позвать сюда</Text></Pressable></>:<Text style={styles.note}>Выбери место в списке, чтобы позвать напарника на 20 с.</Text>}
    </View>}
    {markers.map((m,i)=>{
      const contents=<><View style={{width:14,height:14,borderRadius:7,backgroundColor:m.color,alignItems:'center',justifyContent:'center'}}><Text style={{fontSize:10,color:'#173643',fontWeight:'700'}}>{i+1}</Text></View><Text style={styles.note}>{m.name}{(!compact||east||rotorRegion)&&m.state?' · '+m.state:''}</Text></>;
      return invite?<Pressable key={m.id} testID={'coop-map-invite-choice-'+m.id} accessibilityRole="button" accessibilityState={{selected:inviteMarker===m.id}} onPress={()=>setInviteMarker(m.id)} style={[styles.marker,styles.inviteChoice,inviteMarker===m.id&&styles.inviteSelected]}>{contents}</Pressable>:<View key={m.id} style={styles.marker}>{contents}</View>;
    })}
    {outsidePings>0&&<Text testID="coop-map-pings-outside" style={styles.note}>Метки за пределами схемы: {outsidePings}</Text>}
    <Text style={styles.note}>{rotorRegion?"Пунктир: пеший путь. Зелёная площадка: зона прыжка перед роторами.":east?"Пунктир: проверенный пеший путь, не зона прыжка. Остальной мир не показан.":"Зелёный путь: проверенная зона прыжка. Другие территории не показаны."}</Text>
   </ScrollView>
  </View>
 </View>;
}
const styles=StyleSheet.create({overlay:{position:'absolute',top:0,bottom:0,left:0,right:0,backgroundColor:'#172f3efc',zIndex:100,elevation:100,padding:12,gap:8},header:{flexDirection:'row',alignItems:'center',gap:12},title:{color:'#e4f3ef',fontWeight:'700',fontSize:16},note:{color:'#c4dbda',fontSize:11},button:{backgroundColor:'#b9e8e2',padding:9,borderRadius:8},buttonText:{color:'#173643',fontWeight:'700',fontSize:13},tabs:{flexDirection:'row',gap:4},tab:{paddingHorizontal:6,paddingVertical:6,borderRadius:6,backgroundColor:'#416173'},tabSelected:{backgroundColor:'#78c9c4'},tabText:{fontSize:12,color:'#eff8f5',fontWeight:'700'},tabTextSelected:{color:'#173643'},body:{flex:1,alignItems:'center',justifyContent:'center',gap:8},canvas:{backgroundColor:'#142c35',borderRadius:8},legend:{gap:4},marker:{flexDirection:'row',alignItems:'center',gap:6},invitePanel:{gap:3,padding:4,borderRadius:6,backgroundColor:'#294858'},inviteButton:{padding:6,borderRadius:5,backgroundColor:'#b9e8e2',alignItems:'center'},secondaryInvite:{backgroundColor:'#3c656a'},secondaryText:{color:'#e4f3ef',fontWeight:'700',fontSize:13},inviteChoice:{paddingVertical:4,paddingHorizontal:3,borderRadius:4},inviteSelected:{backgroundColor:'#3c656a'}});
