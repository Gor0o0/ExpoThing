import {explorationOverview,knownActivities,visibleExplorationMarkers,type KnownCount} from './exploration-overview';
import type {TravelZone} from './travel';
import {activeMapWaypoint,waypointEligible,waypointLabel,waypointGuidance,waypointTargetRows} from './waypoint';
import {CUSTOM_WAYPOINT_ID,customWaypointAt,customWaypointFromMap,type CustomWaypoint} from './custom-waypoint';
import {WorldActionPressable} from './WorldActionPressable';
import {defaultMapView,mapViewBox,zoomMap,panMap,pinchMap,centerMapPlayer,mapMarkerScale,frameMapRegion,mapCanvasSize,MAP_EXTENT,MAP_MAX_ZOOM,MAP_ZOOM_STEP,type MapView} from './map-view';
import {useEffect,useRef,useState,type ComponentRef} from 'react';
import {Keyboard,Platform,Pressable,ScrollView,StyleSheet,Text,TextInput,View,type ViewProps,type ViewStyle} from 'react-native';
import Svg, { Circle, Path, G, Rect, Text as SvgText, TSpan } from 'react-native-svg';
import { MAP_FILTERS, mapX, mapY, regionMapGeometry, mainTrailPath, windTrailPath, trialPath, mapLandmarks, explorationMarkers, type MapFilters, type ExplorationState, type MapMarker } from './exploration-map';

import {regionForPosition} from './world-regions';
import {REST_WAYPOINTS} from './rest-waypoint';
import {ALL_MAP_CATEGORIES,mapFilterMask,mapFiltersFromMask} from './map-filters';
import {readMapFilters,saveMapFilters} from './map-filter-preference';
import {routeTrailPath,routeTrailReview,routeTrailClearSummary,TRAIL_MAX_POINTS,type TrailSnapshot} from './route-trail';
import {PLACE_LIMIT,PLACE_NAME_LIMIT,samePlace,placeLabel,placeRegion,reviewPersonalPlace,type PersonalPlace,type PlaceAddStatus} from './personal-places';

type Props={world:ExplorationState&{travelZone:TravelZone};width:number;height:number;onClose:()=>void;waypointId:string|null;onWaypoint:(id:string|null)=>void;customPoint:CustomWaypoint|null;onCustomPoint:(point:CustomWaypoint)=>void;hideCompleted:boolean;onHideCompleted:(hide:boolean)=>void;trail:TrailSnapshot;onTrailRecording:()=>void;onTrailVisibility:()=>void;onTrailClear:()=>void;places:readonly PersonalPlace[];placesVisible:boolean;onPlacesVisible:(visible:boolean)=>void;onAddPlace:(point:CustomWaypoint)=>PlaceAddStatus;onRemovePlace:(id:number)=>void;onRenamePlace:(id:number,name:string)=>void};
const colors={objective:'#1266b8',crystal:'#14afc1',npc:'#b98229',spirit:'#774595',done:'#4f9d79',ready:'#fff5c8'};
function MapMarkerGlyph({marker:m,selected,onSelect,scale,interactive}:{marker:MapMarker;selected:boolean;onSelect:()=>void;scale:number;interactive:boolean}){
  const fill=m.state==='done'?colors.done:m.state==='ready'?colors.ready:m.category==='objectives'?colors.objective:m.category==='crystals'?colors.crystal:m.category==='npc'?colors.npc:colors.spirit;
  return <G id={'map-marker-'+m.id} onPress={interactive&&Platform.OS!=='web'&&waypointEligible(m)?onSelect:undefined} accessibilityLabel={waypointLabel(m)} transform={`translate(${mapX(m.x)} ${mapY(m.z)}) scale(${scale})`}>
    {m.kind==='crystal'?<Path d="M0 -2.2L1.7 0 0 2.2 -1.7 0Z" fill={fill} stroke={m.state==='done'?'#d8f6dd':'#f6fff4'} strokeWidth=".65"/>:
    m.kind==='shrine'?<Path d="M0 -3.4L3.4 0 0 3.4 -3.4 0Z M0 -1.7L1.7 0 0 1.7 -1.7 0Z" fill={fill} stroke="#f9ffec" strokeWidth=".7"/>:
    m.kind==='station'?<G><Circle r="2.7" fill={fill} stroke="#fff8e4" strokeWidth=".6"/><Path d="M-1.3 -1.3L1.3 1.3M-1.3 1.3L1.3 -1.3" stroke={m.state==='ready'?'#185978':'#fff'} strokeWidth=".85" strokeLinecap="round"/></G>:
    m.kind==='puzzle'?<G><Circle r="2.05" fill={fill} stroke="#fff9dd" strokeWidth=".55"/><Path d="M0 -1.35L.58 -.42 1.35 0 .58 .42 0 1.35 -.58 .42 -1.35 0 -.58 -.42Z" fill="#e9f4d0" stroke="#286c76" strokeWidth=".23"/></G>:
    m.kind==='amber-camp'?<G><Circle r="2.1" fill={m.state==='done'?'#75b98a':'#ffe6a4'} stroke="#fff9dc" strokeWidth=".55"/><Path d="M-1 .9L0 -1.15 1 .9Z M0 -.4V.9" fill="#795539" stroke="#795539" strokeWidth=".3"/></G>:
    m.kind==='amber-satchel'?<G><Circle r="2.1" fill="#ffe6a4" stroke="#fff9dc" strokeWidth=".55"/><Path d="M-1 -.5H1V1H-1ZM-.55 -.5V-1.1H.55V-.5" fill="#795539" stroke="#795539" strokeWidth=".3"/></G>:
    m.kind==='terrace-wind'?<G><Circle r="2.35" fill="#9ee3d6" stroke="#fff9dc" strokeWidth=".55"/><Path d="M-.85 1.15V-.2L0 -1.2 .85 -.2V1.15M-.45 .25L0 -.25 .45 .25" fill="none" stroke="#286c76" strokeWidth=".55" strokeLinecap="round" strokeLinejoin="round"/></G>:
    m.kind==='east-lantern'?<G><Circle r="2.05" fill={m.state==='done'?'#75b98a':'#ffe6a4'} stroke="#fff9dc" strokeWidth=".55"/><Path d="M0 -1.35L.85 .18 0 .95 -.85 .18Z" fill="#286c76"/></G>:
    m.kind==='islet-vane'?<G transform={`rotate(${(m.heading??0)*90})`}><Circle r="1.72" fill={m.state==='done'?'#75b98a':'#e9bc65'} stroke="#fff9dc" strokeWidth=".5"/><Path d="M0 -1.35L.9 .1H.35V1.25H-.35V.1H-.9Z" fill="#315e65"/></G>:
    m.kind==='wind-cache'?<G><Circle r="2.35" fill={m.state==='done'?'#75b98a':m.state==='ready'?'#ffde99':'#63a9aa'} stroke="#fff9dc" strokeWidth=".55"/><Path d="M-1.3 .6Q-.4 -1.65 1.3 -.5M-.8 1.0Q.0 -.2 1.15 .5" fill="none" stroke="#1b5b67" strokeWidth=".55" strokeLinecap="round"/></G>:
    m.kind==='wind-cache-target'?<G><Circle r="2.6" fill="none" stroke="#fff4b8" strokeWidth=".8"/><Circle r="1.15" fill="#6ce2dc" stroke="#effffb" strokeWidth=".48"/></G>:
    m.kind==='combat-trial'?<G><Circle r="2.55" fill={m.state==='ready'?'#ffde99':m.state==='done'?'#75b98a':'#d89b67'} stroke="#fff9dc" strokeWidth=".55"/><Path d="M-1.25 -1.35L1.23 1.15M1.25 -1.35L-1.23 1.15M-.5 .3L-1.2 1.0M.5 .3L1.2 1.0" fill="none" stroke="#573d49" strokeWidth=".58" strokeLinecap="round"/></G>:
    m.kind==='trial'?<G><Circle r="2.15" fill={m.state==='ready'?'#ffde99':m.state==='done'?'#75b98a':'#d0b77e'} stroke="#fff9dc" strokeWidth=".55"/><Path d="M-.7 1.15V-1.25M-.7 -1.25L1.05 -.78 -.7 -.25" fill="none" stroke="#315e65" strokeWidth=".56" strokeLinecap="round" strokeLinejoin="round"/></G>:
    m.kind==='travel'?<G><Circle r="2.55" fill={m.state==='ready'?'#d8fbef':'#8fa6a1'} stroke="#fff9dc" strokeWidth=".57"/><Path d="M-1.1 1.15V-.15A1.1 1.1 0 0 1 1.1 -.15V1.15M-.6 1.15V-.15A.6 .6 0 0 1 .6 -.15V1.15" fill="none" stroke="#246372" strokeWidth=".39" strokeLinecap="round"/></G>:
    m.kind==='observation'?<G><Circle r="2.15" fill={m.state==='done'?'#75b98a':'#ffe6a4'} stroke="#fff9dc" strokeWidth=".55"/><Path d="M-1.0 .85L0 -1.3 1 .85M-1 -.1H1" fill="none" stroke="#315e65" strokeWidth=".48" strokeLinecap="round"/></G>:
    m.kind==='sentry'?<G><Circle r="2.7" fill={m.state==='ready'?'#ffde99':'#438d78'} stroke="#ffe8bb" strokeWidth=".8"/><Path d="M0 -1.6L1.5 0 0 1.6 -1.5 0Z" fill="#c4f4cf" stroke="#325f66" strokeWidth=".36"/></G>:
    m.kind==='spirit'?<G><Circle r="2.3" fill={fill} stroke="#f8e9ff" strokeWidth=".55"/><Circle r=".95" fill="#dbbaff"/></G>:
    <G><Circle r="2.65" fill={fill} stroke="#fff9e0" strokeWidth=".6"/>
      {m.kind==='observer'?<Path d="M-1.15 1.15L0 -1.3 1.25 1.15" fill="none" stroke={m.state==='ready'?'#5e3d1a':'#fff'} strokeWidth=".65" strokeLinecap="round"/>:m.kind==='keeper'?<Path d="M-1.2 1.3L0 -1.4 1.2 1.3M-.7 .2H.7" fill="none" stroke={m.state==='ready'?'#5e3d1a':'#fff'} strokeWidth=".65" strokeLinecap="round"/>:<Path d="M-1.4 1.3V-1.3L0 .1 1.4 -1.3V1.3" fill="none" stroke={m.state==='ready'?'#5e3d1a':'#fff'} strokeWidth=".65" strokeLinecap="round"/>}
    </G>}
    {m.state==='done'&&m.kind!=='islet-vane'?<Path d="M-.8 .1L-.15 .8 1.1 -.7" stroke="#e9ffec" strokeWidth=".58" fill="none" strokeLinecap="round"/>:null}
    {selected?<Circle r="3.5" stroke="#fff4b8" strokeWidth="1.1" fill="none"/>:null}
    {waypointEligible(m)?<Circle r="3.0" fill="transparent"/>:null}
  </G>;
}
function CountRow({label,data,id,onOpen}:{label:string;data:KnownCount;id:string;onOpen?:()=>void}){
  const content=<>
    <View style={styles.overviewLine}><Text style={styles.overviewText}>{label}{onOpen?' ›':''}</Text><Text style={styles.overviewNumber}>{data.known?data.done+' / '+data.known:'—'}</Text></View>
    <View style={styles.progressTrack}><View style={[styles.progressFill,{width:`${data.known?data.done/data.known*100:0}%`}]}/></View>
  </>;
  return onOpen?<WorldActionPressable testID={'overview-'+id} accessibilityRole="button" accessibilityLabel={`${label}: ${data.done} из ${data.known}. Открыть список`} onAction={onOpen} style={[styles.overviewRow,styles.activityCount]}>{content}</WorldActionPressable>:<View style={styles.overviewRow} testID={'overview-'+id}>{content}</View>;
}
export function ExplorationMap({world,width,height,onClose,waypointId,onWaypoint,customPoint,onCustomPoint,hideCompleted,onHideCompleted,trail,onTrailRecording,onTrailVisibility,onTrailClear,places,placesVisible,onPlacesVisible,onAddPlace,onRemovePlace,onRenamePlace}:Props){
  const [filters,setFilters]=useState(readMapFilters),[legend,setLegend]=useState(false),[list,setList]=useState(false),[overviewOpen,setOverviewOpen]=useState(false),[zone,setZone]=useState<TravelZone>(world.travelZone);
  const [nearestTargets,setNearestTargets]=useState(false);
  const filtersRef=useRef(filters);
  const updateFilters=(next:MapFilters)=>{filtersRef.current=next;setFilters(next);saveMapFilters(next);};
  const categoryMask=mapFilterMask(filters);
  const [activitiesOpen,setActivitiesOpen]=useState(false);
  const [regionsOpen,setRegionsOpen]=useState(false),[restOpen,setRestOpen]=useState(false),[trailOpen,setTrailOpen]=useState(false),[placesOpen,setPlacesOpen]=useState(false);
  const [trailClearPending,setTrailClearPending]=useState(false);
  const closeTrail=()=>{setTrailClearPending(false);setTrailOpen(false);};
  const trailClearSummary=trailOpen?routeTrailClearSummary(trail):null;
  const confirmTrailClear=()=>{if(trailOpen&&trailClearPending&&trailClearSummary){onTrailClear();setTrailClearPending(false);}};
  const [removePlaceId,setRemovePlaceId]=useState<number|null>(null),[placeMessage,setPlaceMessage]=useState('');
  const [previewPlaceId,setPreviewPlaceId]=useState<number|null>(null);
  const previewPlace=placesOpen?places.find(p=>p.id===previewPlaceId):undefined;
  const [renamePlaceId,setRenamePlaceId]=useState<number|null>(null),[nameDraft,setNameDraft]=useState('');
  const renamingPlace=places.find(p=>p.id===renamePlaceId);
  const cancelRename=()=>{if(renamePlaceId!==null)Keyboard.dismiss();setRenamePlaceId(null);setNameDraft('');};
  const saveRename=()=>{if(renamingPlace){onRenamePlace(renamingPlace.id,nameDraft);cancelRename();setPlaceMessage('Название сохранено.');}};
  const openRename=(p:PersonalPlace)=>{setPlaceMessage('');setRemovePlaceId(null);setNameDraft(p.name??'');setRenamePlaceId(p.id);};
  const [placingPlace,setPlacingPlace]=useState(false);
  const [placing,setPlacing]=useState(false),[candidate,setCandidate]=useState<CustomWaypoint|null>(null),[invalidPoint,setInvalidPoint]=useState(false);
  const placingRef=useRef(false);
  const manualSelected=waypointId===CUSTOM_WAYPOINT_ID?customPoint:null;
  const openPlacement=(forPlace=false)=>{setPreviewPlaceId(null);setPlacingPlace(forPlace);setPlaceMessage('');setPlacesOpen(false);setRemovePlaceId(null);cancelRename();closeTrail();setRegionsOpen(false);setList(false);setLegend(false);setOverviewOpen(false);setActivitiesOpen(false);placingRef.current=true;setPlacing(true);setCandidate(null);setInvalidPoint(false);};
  const closePlacement=()=>{placingRef.current=false;setPlacing(false);setCandidate(null);setInvalidPoint(false);};
  const placeFeedback=(status:PlaceAddStatus)=>status==='duplicate'?'Это место уже сохранено.':status==='full'?'Список заполнен.':status==='invalid'?'Здесь место сохранить нельзя.':'Место сохранено.';
  const savePlace=(point:CustomWaypoint)=>{const status=onAddPlace(point);setPlaceMessage(placeFeedback(status));return status;};
  const confirmPlacement=()=>{if(candidate){
    if(placingPlace){if(savePlace(candidate)==='added'){closePlacement();setPlacesOpen(true);}}
    else{onCustomPoint(candidate);closePlacement();}
  }};
  const cancelPlacement=()=>{closePlacement();setPlaceMessage('');if(placingPlace)setPlacesOpen(true);};
  const here=customWaypointAt(world.x,world.z,world.mainComplete);
  const herePoint=here?.zone===world.travelZone?here:null;
  const vertical=width<500;
  const size=mapCanvasSize(width,height),compactRail=size<210;
  const markers=visibleExplorationMarkers(explorationMarkers(world,filters),hideCompleted);
  const targetRows=list?waypointTargetRows(world,markers,nearestTargets):[];
  const overview=overviewOpen?explorationOverview(world,zone):null;
  const activities=overview&&activitiesOpen?knownActivities(world,zone):[];
  const baseActive=activeMapWaypoint(world,waypointId,customPoint);
  const activePlaceName=manualSelected?places.find(p=>samePlace(p,manualSelected))?.name:undefined;
  const active=baseActive&&activePlaceName?{...baseActive,label:activePlaceName}:baseActive;
  const hiddenActive=active&&!manualSelected&&!markers.some(m=>m.id===waypointId)?active:null;
  const choose=(id:string)=>{if(!placingRef.current)onWaypoint(id===waypointId?null:id);};

  const [view,setView]=useState(defaultMapView),viewRef=useRef(view);
  const canvasRef=useRef<ComponentRef<typeof View>>(null);
  const canvasPage=useRef<{x:number;y:number;width:number;height:number}|null>(null);
  const measureCanvas=()=>{
    if(Platform.OS==='web'){
      const rect=(canvasRef.current as unknown as HTMLElement|null)?.getBoundingClientRect();
      if(rect&&rect.width>0&&rect.height>0)canvasPage.current={x:rect.left+window.scrollX,y:rect.top+window.scrollY,width:rect.width,height:rect.height};
    }else canvasRef.current?.measure((_x,_y,width,height,x,y)=>{
      if(width>0&&height>0&&Number.isFinite(x+y))canvasPage.current={x,y,width,height};
    });
  };
  const pickPoint=(u:number,v:number,at=viewRef.current)=>{
    if(!placingRef.current)return;
    const point=customWaypointFromMap(at,u,v,world.mainComplete);setCandidate(point);setInvalidPoint(!point);setPlaceMessage('');
  };
  const pointers=useRef(new Map<number,{x:number;y:number;marker?:string}>());
  const dragging=useRef(false),suppress=useRef(false);
  const suppressTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const clearSuppress=()=>{if(suppressTimer.current!==null)clearTimeout(suppressTimer.current);suppressTimer.current=null;suppress.current=false;};
  const guardNativeTap=()=>{suppress.current=true;if(suppressTimer.current!==null)clearTimeout(suppressTimer.current);suppressTimer.current=setTimeout(()=>{suppress.current=false;suppressTimer.current=null;},350);};
  useEffect(()=>()=>{if(suppressTimer.current!==null)clearTimeout(suppressTimer.current);},[]);
  const updateView=(op:(v:MapView)=>MapView)=>{
    const next=op(viewRef.current);viewRef.current=next;setView(next);
  };
  const zoom=(factor:number)=>updateView(v=>zoomMap(v,factor));
  const recentre=()=>updateView(v=>centerMapPlayer(v,mapX(world.x),mapY(world.z)));
  const reset=()=>updateView(defaultMapView);
  const showRegions=()=>{setRestOpen(false);closePlacement();setPlacesOpen(false);setRemovePlaceId(null);cancelRename();closeTrail();setList(false);setLegend(false);setOverviewOpen(false);setActivitiesOpen(false);setRegionsOpen(v=>!v);};
  const showTrail=()=>{setTrailClearPending(false);closePlacement();setPlacesOpen(false);setRemovePlaceId(null);cancelRename();setRegionsOpen(false);setList(false);setLegend(false);setOverviewOpen(false);setActivitiesOpen(false);setTrailOpen(v=>!v);};
  const showPlaces=()=>{setPreviewPlaceId(null);closePlacement();cancelRename();setRemovePlaceId(null);setPlaceMessage('');setRegionsOpen(false);closeTrail();setList(false);setLegend(false);setOverviewOpen(false);setActivitiesOpen(false);setPlacesOpen(v=>!v);};
  const focusRegion=(bounds:{minX:number;maxX:number;minZ:number;maxZ:number})=>{updateView(()=>frameMapRegion(mapX(bounds.minX),mapY(bounds.minZ),mapX(bounds.maxX),mapY(bounds.maxZ)));};
  const focusWaypoint=()=>{if(active&&!placingRef.current)updateView(v=>centerMapPlayer(v,mapX(active.x),mapY(active.z)));};
  const focusPlace=(place:PersonalPlace)=>{
    const review=reviewPersonalPlace(viewRef.current,world,place);
    if(!review)return;
    updateView(()=>review.view);setPreviewPlaceId(place.id);
    setPlaceMessage('Только обзор. Навигационная метка не изменилась.');
  };
  const start=(id:number,x:number,y:number,marker?:string)=>{
    if(!Number.isFinite(x+y)||pointers.current.has(id)||pointers.current.size>=2)return;
    if(!pointers.current.size){dragging.current=false;clearSuppress();measureCanvas();}
    pointers.current.set(id,{x,y,marker});
    if(pointers.current.size===2){dragging.current=true;guardNativeTap();measureCanvas();}
  };
  const move=(id:number,x:number,y:number)=>{
    const old=pointers.current.get(id);if(!old||!Number.isFinite(x+y))return false;
    const dx=x-old.x,dy=y-old.y,other=[...pointers.current].find(([key])=>key!==id)?.[1];
    if(!dragging.current&&Math.hypot(dx,dy)<7)return false;
    dragging.current=true;guardNativeTap();pointers.current.set(id,{x,y});
    if(other){
      const bounds=canvasPage.current;
      if(bounds){
        const local=(point:{x:number;y:number})=>({x:point.x-bounds.x,y:point.y-bounds.y});
        const a=local(old),b=local(other),next=local({x,y});
        updateView(v=>pinchMap(v,a,b,next,b,bounds.width,bounds.height));
      }else{
        // Native measurement may not have returned for the first packet.
        // Fall back to the existing center pinch instead of guessing origin.
        const before=Math.hypot(old.x-other.x,old.y-other.y),after=Math.hypot(x-other.x,y-other.y);
        if(before>8&&after>8)updateView(v=>zoomMap(panMap(v,dx*.5,dy*.5,size),after/before));
      }
    }else updateView(v=>panMap(v,dx,dy,size));
    return true;
  };
  const end=(id:number)=>{
    if(!pointers.current.delete(id))return;
    if(dragging.current)guardNativeTap();
    if(!pointers.current.size)dragging.current=false;
  };
  const webMarker=(target:unknown)=>{
    const node=target as Element|null;
    const id=node?.closest?.('[id^="map-marker-"]')?.id;
    return id?.slice('map-marker-'.length);
  };
  const canvasInput:ViewProps=Platform.OS==='web'?{
    onPointerDown:e=>{if(e.nativeEvent.button!==0)return;start(e.nativeEvent.pointerId,e.nativeEvent.pageX,e.nativeEvent.pageY,webMarker(e.target));},
    onPointerMove:e=>{
      if(move(e.nativeEvent.pointerId,e.nativeEvent.pageX,e.nativeEvent.pageY)){
        const target=e.currentTarget as unknown as Element;if(!target.hasPointerCapture(e.nativeEvent.pointerId))target.setPointerCapture(e.nativeEvent.pointerId);
      }
    },
    onPointerUp:e=>{
      const id=e.nativeEvent.pointerId,contact=pointers.current.get(id),marker=webMarker(e.target);
      // React Native SVG click may be swallowed by browser capture after a
      // previous drag. A confirmed release on the same visible glyph is the
      // one authoritative pointer activation on web; no second SVG onPress.
      const tap=contact&&pointers.current.size===1&&!dragging.current&&contact.marker===marker&&
        Math.hypot(e.nativeEvent.pageX-contact.x,e.nativeEvent.pageY-contact.y)<7;
      end(id);
      if(tap&&placingRef.current){
        const bounds=(canvasRef.current as unknown as HTMLElement|null)?.getBoundingClientRect();
        if(bounds?.width&&bounds.height)pickPoint((e.nativeEvent.clientX-bounds.left)/bounds.width,(e.nativeEvent.clientY-bounds.top)/bounds.height);
      }else if(tap&&marker&&markers.some(m=>m.id===marker&&waypointEligible(m)))choose(marker);
    },
    onPointerCancel:e=>end(e.nativeEvent.pointerId),
    onPointerLeave:e=>{if(!dragging.current)end(e.nativeEvent.pointerId);},
  }:{
    onTouchStart:e=>{for(const t of e.nativeEvent.changedTouches)start(t.identifier,t.pageX,t.pageY);},
    onTouchMove:e=>{for(const t of e.nativeEvent.changedTouches)move(t.identifier,t.pageX,t.pageY);},
    onTouchEnd:e=>{for(const t of e.nativeEvent.changedTouches){
      const contact=pointers.current.get(t.identifier),tap=contact&&pointers.current.size===1&&!dragging.current&&Math.hypot(t.pageX-contact.x,t.pageY-contact.y)<7;
      end(t.identifier);
      if(tap&&placingRef.current){
        const at=viewRef.current,px=t.pageX,py=t.pageY;
        canvasRef.current?.measure((_x,_y,w,h,pX,pY)=>{if(w>0&&h>0)pickPoint((px-pX)/w,(py-pY)/h,at);});
      }
    }},
    onTouchCancel:()=>{pointers.current.clear();dragging.current=false;guardNativeTap();},
  };
  useEffect(()=>{
    if(Platform.OS!=='web')return;
    const element=canvasRef.current as unknown as HTMLElement|null;if(!element)return;
    const wheel=(event:WheelEvent)=>{
      event.preventDefault();
      const bounds=element.getBoundingClientRect();
      if(bounds.width<=0||bounds.height<=0||!Number.isFinite(event.deltaY))return;
      const factor=Math.exp(-Math.max(-120,Math.min(120,event.deltaY))*.003);
      updateView(v=>zoomMap(v,factor,(event.clientX-bounds.left)/bounds.width,(event.clientY-bounds.top)/bounds.height));
    };
    const keyboard=(event:KeyboardEvent)=>{
      if(event.target!==element)return;
      const keys:Record<string,[number,number]>={ArrowLeft:[size*.16,0],ArrowRight:[-size*.16,0],ArrowUp:[0,size*.16],ArrowDown:[0,-size*.16]};
      if(keys[event.key]){event.preventDefault();const [dx,dy]=keys[event.key];updateView(v=>panMap(v,dx,dy,size));}
      else if(event.key==='+'||event.key==='='){event.preventDefault();zoom(MAP_ZOOM_STEP);}
      else if(event.key==='-'){event.preventDefault();zoom(1/MAP_ZOOM_STEP);}
      else if(event.key==='Home'){event.preventDefault();recentre();}
      else if(event.key==='End'){event.preventDefault();focusWaypoint();}
      else if(event.key==='0'){event.preventDefault();reset();}
    };
    element.addEventListener('wheel',wheel,{passive:false});
    element.addEventListener('keydown',keyboard);
    const clear=()=>{pointers.current.clear();dragging.current=false;clearSuppress();};
    window.addEventListener('blur',clear);
    return ()=>{element.removeEventListener('wheel',wheel);element.removeEventListener('keydown',keyboard);window.removeEventListener('blur',clear);};
  // The keyboard target follows the currently active waypoint, even when
  // its source category is hidden; viewing a target never clears it.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[size,world.x,world.z,active?.x,active?.z]);
  const box=mapViewBox(view),glyphScale=mapMarkerScale(view),region=regionForPosition(world.travelZone,world.x,world.z);
  const trailPath=trail.visible?routeTrailPath(trail.points):'',trailWidth=Math.max(.4,1.9*box.span/size);
  const trailStart=trail.visible&&trail.points.length>1?trail.points[0]:undefined;
  const trailEnd=trail.visible?trail.points[trail.points.length-1]:undefined;
  const trailReview=trailOpen?routeTrailReview(trail.points):null;
  return <View testID="exploration-map" accessibilityLabel="Карта мира" style={[styles.card,vertical&&styles.vertical]}>
    <View style={styles.header}><View><Text style={styles.title}>Карта мира</Text><Text testID="map-current-region" style={styles.subtitle}>{region.name}</Text></View><View style={styles.headerActions}>{!vertical?<WorldActionPressable testID="map-places-open" accessibilityRole="button" accessibilityLabel="Мои места" accessibilityState={{expanded:placesOpen}} aria-expanded={placesOpen} style={[styles.overviewButton,placesOpen&&styles.enabled]} onAction={showPlaces}><Text style={[styles.legendButtonText,placesOpen&&styles.enabledText]}>Места</Text></WorldActionPressable>:null}<WorldActionPressable testID="map-trail-open" accessibilityRole="button" accessibilityLabel="Мой след на карте" accessibilityState={{expanded:trailOpen}} aria-expanded={trailOpen} style={[styles.overviewButton,trailOpen&&styles.enabled]} onAction={showTrail}><Text style={[styles.legendButtonText,trailOpen&&styles.enabledText]}>{trail.recording?'● След':'След'}</Text></WorldActionPressable><Pressable testID="map-overview-open" accessibilityRole="button" accessibilityState={{expanded:overviewOpen}} aria-expanded={overviewOpen} style={[styles.overviewButton,overviewOpen&&styles.enabled]} onPress={()=>{closePlacement();setPlacesOpen(false);setRemovePlaceId(null);cancelRename();closeTrail();setRegionsOpen(false);setOverviewOpen(v=>!v);setActivitiesOpen(false);setList(false);setLegend(false);}}><Text style={[styles.legendButtonText,overviewOpen&&styles.enabledText]}>{overviewOpen?'Фильтры':'Прогресс'}</Text></Pressable><Pressable testID="map-close" accessibilityRole="button" accessibilityLabel="Закрыть карту" style={styles.close} onPress={onClose}><Text style={styles.closeText}>Закрыть</Text></Pressable></View></View>
    <View style={[styles.body,vertical&&styles.bodyVertical]}>
      <View style={styles.mapAndRail}>
      <View testID="map-canvas" style={{width:size,height:size,borderRadius:12,overflow:'hidden'}}>
        <View ref={canvasRef} onLayout={measureCanvas} testID="map-gesture" accessibilityLabel="Карта: перетяни для обзора, плюс и минус для масштаба, Home — на себя, End — на метку" tabIndex={0} style={[StyleSheet.absoluteFill,Platform.OS==='web'&&({touchAction:'none'} as ViewStyle)]} {...canvasInput}>
        <Svg width="100%" height="100%" viewBox={`${box.x} ${box.y} ${box.span} ${box.span}`}>
          <Rect width={MAP_EXTENT} height={MAP_EXTENT} fill="#4d91a9"/>
          {Array.from({length:Math.ceil(MAP_EXTENT/14)},(_,i)=>7+i*14).map(v=><Path key={v} d={`M${v} 0V${MAP_EXTENT}M0 ${v}H${MAP_EXTENT}`} stroke="#b2e0e5" strokeWidth=".21" opacity=".55"/>)}
          {regionMapGeometry.map(({region,coast,trail})=><G key={region.id}>
            <Path id={`map-${region.id}`} d={coast} fill={region.id==='west-valley'?'#b9c77c':region.id==='north-terraces'?'#b9bd87':region.id==='east-range'?'#92c58b':'#9ecb80'} stroke="#f4dda9" strokeWidth={region.id==='wind-island'?1.7:1.25} strokeLinejoin="round"/>
            {trail?<Path d={trail} fill="none" stroke="#f2dfa5" strokeWidth="1.05" strokeLinecap="round" strokeLinejoin="round"/>:null}
          </G>)}
          <Circle cx={mapX(mapLandmarks.satelliteLift.x)} cy={mapY(mapLandmarks.satelliteLift.z)} r="1.15" fill="#a5e8df" stroke="#fff9dc" strokeWidth=".45"/>
          <Path d={mainTrailPath} fill="none" stroke="#f4eed1" strokeWidth="1.6" strokeLinecap="round"/>
          <Path d={windTrailPath} fill="none" stroke="#eace91" strokeWidth="1.25" strokeDasharray="1.5 1" strokeLinecap="round"/>
          <Path d={trialPath} fill="none" stroke="#d7bb84" strokeWidth="1.1" strokeDasharray="1.3 1" strokeLinecap="round" opacity=".82"/>
          {mapLandmarks.trees.map(({x,z},i)=><Circle key={'tree'+i} cx={mapX(x)} cy={mapY(z)} r="1.15" fill="#58986a" opacity=".8"/>)}
          {mapLandmarks.houses.map(({x,z},i)=><Rect key={'house'+i} x={mapX(x)-1.2} y={mapY(z)-1.2} width="2.4" height="2.4" rx=".4" fill="#b78453" stroke="#e3cc98" strokeWidth=".38"/>)}
          {mapLandmarks.mills.map(({x,z},i)=><G key={'mill'+i} transform={`translate(${mapX(x)} ${mapY(z)})`}><Circle r="1.35" fill="#baa46c"/><Path d="M-1.8 0H1.8M0 -1.8V1.8" stroke="#f8efd5" strokeWidth=".6"/></G>)}
          {mapLandmarks.platforms.map(({x,z,r},i)=><Circle key={'platform'+i} cx={mapX(x)} cy={mapY(z)} r={r*.75} fill="#ccf1e4" stroke="#528c97" strokeWidth=".55"/>)}
          <Circle cx={mapX(mapLandmarks.restNook.x)} cy={mapY(mapLandmarks.restNook.z)} r="2" fill="#e2d4a2" stroke="#a88b56" strokeWidth=".45"/>
          <Rect x={mapX(mapLandmarks.hubPlaza.x)-2.15} y={mapY(mapLandmarks.hubPlaza.z)-2.15} width="4.3" height="4.3" rx=".65" fill="#d9d3a9" stroke="#907b57" strokeWidth=".6"/>
          {trailPath?<G pointerEvents="none"><Path d={trailPath} fill="none" stroke="#fff8db" strokeWidth={trailWidth+1.15} strokeLinecap="round" strokeLinejoin="round" opacity=".8"/><Path id="map-trail-line" d={trailPath} fill="none" stroke="#6551a7" strokeWidth={trailWidth} strokeDasharray={`${trailWidth*2.7} ${trailWidth*1.35}`} strokeLinecap="round" strokeLinejoin="round"/></G>:null}
          {trailStart?<Circle pointerEvents="none" id="map-trail-start" cx={mapX(trailStart.x)} cy={mapY(trailStart.z)} r={Math.max(.7,trailWidth*.8)} fill="#fff8db" stroke="#6551a7" strokeWidth={.45}/>:null}
          {trailEnd?<Circle pointerEvents="none" id="map-trail-end" cx={mapX(trailEnd.x)} cy={mapY(trailEnd.z)} r={Math.max(.7,trailWidth*.8)} fill="#6551a7" stroke="#fff8db" strokeWidth={.4}/>:null}
          {regionMapGeometry.map(({region:r})=>{
            // Keep the established overview anchors, but wrap the names
            // and keep lettering useful at both overview and detail scale.
            const p=view.zoom===1?r.fullMapLabel??r.label:r.label;
            const font=Math.min(4.5,Math.max(1,9*box.span/size));
            const words=view.zoom<1.6?r.name.split(' '):[r.name];
            return <SvgText key={r.id} id={`map-region-label-${r.id}`} x={mapX(p.x)} y={mapY(p.z)} fill="#214f58" fontSize={font} fontWeight={r.id===region.id?'bold':'normal'} textAnchor="middle">
              {words.map((word,i)=><TSpan key={i} x={mapX(p.x)} dy={i===0?-(words.length-1)*font*.49:font*1.05}>{word}</TSpan>)}
            </SvgText>;
          })}
          {markers.map(marker=><MapMarkerGlyph key={marker.id} marker={marker} selected={marker.id===waypointId} scale={glyphScale} interactive={!placing} onSelect={()=>{if(!dragging.current&&!suppress.current)choose(marker.id);}}/>)}
          {hiddenActive?<G id="map-hidden-active-pin" pointerEvents="none" transform={`translate(${mapX(hiddenActive.x)} ${mapY(hiddenActive.z)}) scale(${glyphScale})`}><Circle r="3.5" stroke="#fff4b8" strokeWidth="1.1" fill="#163743" fillOpacity=".45"/><Path d="M0 -1.6L1.3 0 0 1.6 -1.3 0Z" fill="#fff4b8"/></G>:null}
          {placesVisible?places.map(p=><G key={p.id} id={'map-place-'+p.id} pointerEvents="none" transform={`translate(${mapX(p.x)} ${mapY(p.z)}) scale(${glyphScale})`}><Circle r="2.75" fill="#6f508f" stroke="#fff1c8" strokeWidth=".65"/><SvgText y="1.15" fontSize="3.3" fontWeight="bold" textAnchor="middle" fill="#fff4d5">{p.id}</SvgText></G>):null}
          {previewPlace?<G id="map-place-preview" pointerEvents="none" transform={`translate(${mapX(previewPlace.x)} ${mapY(previewPlace.z)}) scale(${glyphScale})`}><Circle r="4.3" stroke="#fff4b8" strokeWidth="1.1" fill="#6f508f" fillOpacity=".42"/><SvgText y="1.15" fontSize="3.3" fontWeight="bold" textAnchor="middle" fill="#fff4d5">{previewPlace.id}</SvgText></G>:null}
          {manualSelected?<G id="map-custom-pin" pointerEvents="none" transform={`translate(${mapX(manualSelected.x)} ${mapY(manualSelected.z)}) scale(${glyphScale})`}><Path d="M0 3.8L-2.7 -.2A2.8 2.8 0 1 1 2.7 -.2Z" fill="#e8627c" stroke="#fff4dd" strokeWidth=".7"/><Circle cy="-.9" r="1" fill="#fff4dd"/></G>:null}
          {placing&&candidate?<G id="map-custom-preview" pointerEvents="none" transform={`translate(${mapX(candidate.x)} ${mapY(candidate.z)}) scale(${glyphScale})`}><Circle r="3.7" fill="#28445c" fillOpacity=".42" stroke="#ffedaa" strokeWidth=".8"/><Path d="M-5 0H5M0 -5V5" stroke="#ffedaa" strokeWidth=".65" strokeLinecap="round"/></G>:null}
          <G id="map-player" transform={`translate(${mapX(world.x)} ${mapY(world.z)}) rotate(${(Math.PI-world.face)*180/Math.PI}) scale(${glyphScale})`}>
            <Circle r="3.4" fill="#f2fff9" opacity=".88"/><Path d="M0 -3.3L2.4 2.2 0 1.2 -2.4 2.2Z" fill="#173f59" stroke="#fff" strokeWidth=".48" strokeLinejoin="round"/>
          </G>
          {view.zoom===1?<G transform={`translate(${mapX(0)} 3.7)`}><Path d="M0 -2.2L1.4 1.1 0 .4 -1.4 1.1Z" fill="#fff8d9"/><Path d="M0 1.4V3.3" stroke="#fff8d9" strokeWidth=".5"/></G>:null}
        </Svg>
        </View>
      </View>
      <View testID="map-control-rail" style={[styles.controlRail,compactRail&&styles.controlRailCompact]}>
        <WorldActionPressable testID="map-zoom-in" accessibilityRole="button" accessibilityLabel="Приблизить карту" accessibilityState={{disabled:view.zoom>=MAP_MAX_ZOOM-.001}} disabled={view.zoom>=MAP_MAX_ZOOM-.001} style={[styles.railButton,compactRail&&styles.railButtonCompact,view.zoom>=MAP_MAX_ZOOM-.001&&styles.zoomDisabled]} onAction={()=>zoom(MAP_ZOOM_STEP)}><Text style={styles.zoomSign}>＋</Text></WorldActionPressable>
        <Text testID="map-zoom-level" pointerEvents="none" style={styles.zoomLevel}>{view.zoom.toFixed(1)}×</Text>
        <WorldActionPressable testID="map-zoom-out" accessibilityRole="button" accessibilityLabel="Отдалить карту" accessibilityState={{disabled:view.zoom<=1.001}} disabled={view.zoom<=1.001} style={[styles.railButton,compactRail&&styles.railButtonCompact,view.zoom<=1.001&&styles.zoomDisabled]} onAction={()=>zoom(1/MAP_ZOOM_STEP)}><Text style={styles.zoomSign}>−</Text></WorldActionPressable>
        <View style={styles.railSeparator}/>
        <WorldActionPressable testID="map-recenter" accessibilityRole="button" accessibilityLabel="Показать себя на карте" style={[styles.railButton,compactRail&&styles.railButtonCompact]} onAction={recentre}><Text style={[styles.railGlyph,compactRail&&styles.railGlyphCompact]}>◎</Text><Text style={styles.positionLabel}>Я</Text></WorldActionPressable>
        <WorldActionPressable testID="map-reset-view" accessibilityRole="button" accessibilityLabel="Вся карта" style={[styles.railButton,compactRail&&styles.railButtonCompact]} onAction={reset}><Text style={[styles.railGlyph,compactRail&&styles.railGlyphCompact]}>▣</Text><Text style={styles.positionLabel}>Всё</Text></WorldActionPressable>
        <WorldActionPressable testID="map-regions-open" accessibilityRole="button" accessibilityLabel="Обзор регионов" accessibilityState={{expanded:regionsOpen}} aria-expanded={regionsOpen} style={[styles.railButton,compactRail&&styles.railButtonCompact,regionsOpen&&styles.enabled]} onAction={showRegions}><Text style={[styles.railGlyph,compactRail&&styles.railGlyphCompact,regionsOpen&&styles.enabledText]}>≋</Text><Text style={[styles.positionLabel,regionsOpen&&styles.enabledText]}>Регионы</Text></WorldActionPressable>
      </View>
      </View>
      <View style={styles.sidebar}>
        {placesOpen?<View testID="map-places-panel" style={[styles.overview,{gap:5}]}>
          <View style={styles.overviewLine}><Text style={styles.section}>Мои места · {places.length}/{PLACE_LIMIT}</Text><WorldActionPressable testID="map-places-close" accessibilityRole="button" accessibilityLabel="Закрыть мои места" style={styles.activityBack} onAction={()=>{setPreviewPlaceId(null);setPlacesOpen(false);setRemovePlaceId(null);cancelRename();}}><Text style={styles.legendButtonText}>‹ Назад</Text></WorldActionPressable></View>
          {renamingPlace?<View testID="map-place-rename-panel" style={{gap:6}}>
            <Text style={styles.note}>Название для места {renamingPlace.id}. Пустое поле оставит номер.</Text>
            <TextInput testID="map-place-name-input" accessibilityLabel="Название места" value={nameDraft} placeholder={'Место '+renamingPlace.id} placeholderTextColor="#97bcc9" autoCorrect={false} autoCapitalize="sentences" maxLength={PLACE_NAME_LIMIT*2} returnKeyType="done" onChangeText={value=>setNameDraft(Array.from(value).slice(0,PLACE_NAME_LIMIT).join(''))} onSubmitEditing={saveRename} onKeyPress={e=>{if(e.nativeEvent.key==='Escape')cancelRename();}} style={styles.placeNameInput}/>
            <Text style={styles.note}>{Array.from(nameDraft).length} / {PLACE_NAME_LIMIT}</Text>
            <View style={styles.mapTools}><WorldActionPressable testID="map-place-rename-cancel" accessibilityRole="button" style={[styles.legendButton,{flex:1}]} onAction={cancelRename}><Text style={styles.legendButtonText}>Отмена</Text></WorldActionPressable><WorldActionPressable testID="map-place-rename-confirm" accessibilityRole="button" style={[styles.legendButton,styles.enabled,{flex:1}]} onAction={saveRename}><Text style={[styles.legendButtonText,styles.enabledText]}>Сохранить</Text></WorldActionPressable></View>
          </View>:removePlaceId!==null?<View testID="map-place-delete-confirmation" style={{gap:6}}>
            <Text style={styles.note}>Убрать {places.find(p=>p.id===removePlaceId)?.name?'«'+places.find(p=>p.id===removePlaceId)?.name+'»':('место '+removePlaceId)} из списка? Текущая навигационная метка не изменится.</Text>
            <View style={styles.mapTools}><WorldActionPressable testID="map-place-delete-cancel" accessibilityRole="button" style={[styles.legendButton,{flex:1}]} onAction={()=>setRemovePlaceId(null)}><Text style={styles.legendButtonText}>Отмена</Text></WorldActionPressable><WorldActionPressable testID="map-place-delete-confirm" accessibilityRole="button" style={[styles.legendButton,{flex:1,borderColor:'#efb99b'}]} onAction={()=>{if(previewPlaceId===removePlaceId)setPreviewPlaceId(null);onRemovePlace(removePlaceId);setRemovePlaceId(null);setPlaceMessage('Место убрано.');}}><Text style={[styles.legendButtonText,{color:'#ffd1bb'}]}>Убрать</Text></WorldActionPressable></View>
          </View>:<>
          <View style={styles.mapTools}><WorldActionPressable testID="map-place-here" accessibilityRole="button" accessibilityLabel="Сохранить место, где я нахожусь" disabled={!herePoint||places.length>=PLACE_LIMIT} style={[styles.legendButton,{flex:1},(!herePoint||places.length>=PLACE_LIMIT)&&{opacity:.42}]} onAction={()=>{if(herePoint)savePlace(herePoint);}}><Text style={styles.legendButtonText}>＋ Здесь</Text></WorldActionPressable><WorldActionPressable testID="map-place-pick" accessibilityRole="button" accessibilityLabel="Сохранить точку на карте" disabled={places.length>=PLACE_LIMIT} style={[styles.legendButton,{flex:1},places.length>=PLACE_LIMIT&&{opacity:.42}]} onAction={()=>openPlacement(true)}><Text style={styles.legendButtonText}>＋ На карте</Text></WorldActionPressable></View>
          <WorldActionPressable testID="map-places-visibility" accessibilityRole="switch" accessibilityLabel="Показывать мои места на карте" accessibilityState={{checked:placesVisible}} aria-checked={placesVisible} style={[styles.legendButton,{paddingVertical:4},placesVisible&&styles.enabled]} onAction={()=>onPlacesVisible(!placesVisible)}><Text style={[styles.legendButtonText,placesVisible&&styles.enabledText]}>{placesVisible?'✓ Показывать на карте':'Показывать на карте'}</Text></WorldActionPressable>
          <ScrollView testID="map-place-rows" style={{maxHeight:Math.max(58,Math.min(154,size-140))}} nestedScrollEnabled keyboardShouldPersistTaps="handled">
            {places.length===0?<Text style={styles.note}>Сохрани любимую поляну, вид или удобный путь.</Text>:places.map(p=>{const selected=!!manualSelected&&samePlace(manualSelected,p),review=reviewPersonalPlace(view,world,p),previewing=previewPlaceId===p.id;return <View key={p.id} testID={'map-place-row-'+p.id} style={[styles.regionRow,selected&&styles.currentRegion]}><WorldActionPressable testID={'map-place-focus-'+p.id} accessibilityRole="button" accessibilityLabel={'Показать '+placeLabel(p)+' на карте без смены метки'} accessibilityState={{selected:previewing,disabled:!review}} disabled={!review} style={({pressed})=>[{flex:1,minWidth:0,gap:1},pressed&&{opacity:.8}]} onAction={()=>focusPlace(p)}><Text numberOfLines={1} style={[styles.regionName,previewing&&{color:'#fff4b8'}]}>{placeLabel(p)} ⌖</Text><Text numberOfLines={1} testID={'map-place-distance-'+p.id} style={styles.note}>{review?(review.throughGate?'До врат: ':'')+review.distance+' м':'Недоступно'} · {placeRegion(p)}</Text></WorldActionPressable><WorldActionPressable testID={'map-place-select-'+p.id} accessibilityRole="button" accessibilityLabel={'Выбрать '+placeLabel(p)+' для навигации'} accessibilityState={{selected}} style={[styles.activityPin,selected&&styles.enabled]} onAction={()=>{setPreviewPlaceId(null);onCustomPoint({x:p.x,z:p.z,zone:p.zone});updateView(v=>centerMapPlayer(v,mapX(p.x),mapY(p.z)));setPlaceMessage('Место выбрано для навигации.');}}><Text style={[styles.legendButtonText,selected&&styles.enabledText]}>{selected?'◆':'◇'}</Text></WorldActionPressable><WorldActionPressable testID={'map-place-rename-'+p.id} accessibilityRole="button" accessibilityLabel={'Переименовать '+placeLabel(p)} style={styles.activityPin} onAction={()=>openRename(p)}><Text style={styles.legendButtonText}>✎</Text></WorldActionPressable><WorldActionPressable testID={'map-place-delete-'+p.id} accessibilityRole="button" accessibilityLabel={'Убрать '+placeLabel(p)} style={styles.activityPin} onAction={()=>{cancelRename();setRemovePlaceId(p.id);setPlaceMessage('');}}><Text style={styles.legendButtonText}>×</Text></WorldActionPressable></View>;})}
          </ScrollView>
          <Text testID="map-place-feedback" style={styles.note}>{placeMessage||'Название — обзор без смены метки; ◇ — выбрать для навигации.'}</Text>
          </>}
        </View>:trailOpen?<View testID="map-trail-panel" style={styles.overview}>
          <View style={styles.overviewLine}><Text style={styles.section}>Мой след</Text><WorldActionPressable testID="map-trail-close" accessibilityRole="button" accessibilityLabel="Закрыть панель следа" style={styles.activityBack} onAction={closeTrail}><Text style={styles.legendButtonText}>‹ Назад</Text></WorldActionPressable></View>
          <Text testID="map-trail-status" style={styles.status}>{trail.recording?'● Запись включена':'Запись выключена'}</Text>
          <Text testID="map-trail-point-count" style={styles.note}>Точек: {trail.points.length} / {TRAIL_MAX_POINTS}{trailReview?' · ≈ '+Math.round(trailReview.distance)+' м':''}</Text>
          {trailClearPending&&trailClearSummary?<View testID="map-trail-clear-confirmation" style={{gap:6}}>
            <Text style={styles.note}>{trailClearSummary}</Text>
            <View style={styles.mapTools}><WorldActionPressable testID="map-trail-clear-cancel" accessibilityRole="button" accessibilityLabel="Отменить очистку следа" style={[styles.legendButton,{flex:1}]} onAction={()=>setTrailClearPending(false)}><Text style={styles.legendButtonText}>Отмена</Text></WorldActionPressable><WorldActionPressable testID="map-trail-clear-confirm" accessibilityRole="button" accessibilityLabel="Подтвердить очистку следа" style={[styles.legendButton,{flex:1,borderColor:'#efb99b'}]} onAction={confirmTrailClear}><Text style={[styles.legendButtonText,{color:'#ffd1bb'}]}>Удалить след</Text></WorldActionPressable></View>
          </View>:<>
          <WorldActionPressable testID="map-trail-record" accessibilityRole="button" accessibilityLabel={trail.recording?'Приостановить запись следа':'Начать запись следа'} onAction={onTrailRecording} style={[styles.legendButton,trail.recording&&styles.enabled]}><Text style={[styles.legendButtonText,trail.recording&&styles.enabledText]}>{trail.recording?'Ⅱ Пауза записи':'▶ Записать след'}</Text></WorldActionPressable>
          <View style={styles.mapTools}><WorldActionPressable testID="map-trail-visibility" accessibilityRole="switch" accessibilityLabel="Показывать записанный след" accessibilityState={{checked:trail.visible}} aria-checked={trail.visible} onAction={onTrailVisibility} style={[styles.legendButton,{flex:1},trail.visible&&styles.enabled]}><Text style={[styles.legendButtonText,trail.visible&&styles.enabledText]}>{trail.visible?'Скрыть':'Показать'}</Text></WorldActionPressable><WorldActionPressable testID="map-trail-fit" accessibilityRole="button" accessibilityLabel="Показать весь сохранённый след на карте" disabled={!trailReview} style={[styles.legendButton,{flex:1,paddingHorizontal:5},!trailReview&&{opacity:.4}]} onAction={()=>{if(trailReview){if(!trail.visible)onTrailVisibility();updateView(()=>trailReview.view);}}}><Text numberOfLines={1} style={styles.legendButtonText}>Весь след</Text></WorldActionPressable><WorldActionPressable testID="map-trail-clear" accessibilityRole="button" accessibilityLabel="Очистить след и остановить запись" disabled={!trailClearSummary} onAction={()=>setTrailClearPending(true)} style={[styles.legendButton,{flex:1},!trailClearSummary&&{opacity:.4}]}><Text style={styles.legendButtonText}>Очистить</Text></WorldActionPressable></View>
          <Text style={styles.note}>Расстояние приблизительное, по сохранённым точкам. Светлый круг — начало; переносы не соединяются. След хранится до выхода.</Text></>}
        </View>:regionsOpen?<View testID="map-regions" style={styles.overview}>
          <View style={styles.overviewLine}><Text style={styles.section}>{restOpen?'Места отдыха':'Регионы мира'}</Text><View style={styles.mapTools}>
            <WorldActionPressable testID="map-rest-open" accessibilityRole="button" accessibilityLabel={restOpen?'Вернуться к регионам':'Места отдыха'} accessibilityState={{expanded:restOpen}} style={[styles.activityBack,styles.regionRestTab,restOpen&&styles.enabled]} onAction={()=>setRestOpen(v=>!v)}><Text style={[styles.legendButtonText,restOpen&&styles.enabledText]}>Отдых</Text></WorldActionPressable>
            <WorldActionPressable testID="map-regions-close" accessibilityRole="button" accessibilityLabel="Закрыть список регионов" style={styles.activityBack} onAction={()=>{setRestOpen(false);setRegionsOpen(false);}}><Text style={styles.legendButtonText}>‹ Назад</Text></WorldActionPressable>
          </View></View>
          {restOpen?<View testID="map-rest-panel" style={{gap:4}}>
            {REST_WAYPOINTS.map(rest=>{
              const guide=waypointGuidance({...world,yaw:0},rest.id),selected=waypointId===rest.id;
              return <WorldActionPressable key={rest.id} testID={'map-rest-select-'+rest.id} accessibilityRole="button" accessibilityLabel={(selected?'Снять метку: ':'Поставить метку: ')+rest.label} accessibilityState={{selected,disabled:!guide}} disabled={!guide} style={[styles.regionRow,selected&&styles.currentRegion,!guide&&styles.zoomDisabled]} onAction={()=>{if(guide){choose(rest.id);if(!selected)updateView(v=>centerMapPlayer(v,mapX(rest.x),mapY(rest.z)));}}}>
                <View style={{flex:1,minWidth:0,gap:2}}><Text style={styles.regionName}>{rest.label}</Text><Text testID={'map-rest-distance-'+rest.id} style={styles.note}>{guide?(guide.throughGate?'До врат: ':'')+guide.distance+' м':'Недоступно'}</Text></View>
                <Text style={styles.regionHint}>{selected?'◆':'◇'}</Text>
              </WorldActionPressable>;
            })}
            <Text style={styles.note}>По желанию: здесь можно восстановить здоровье вне боя. Метка укажет направление, не перенесёт героя.</Text>
          </View>:<>
            <ScrollView testID="map-region-rows" style={{maxHeight:Math.max(95,Math.min(204,size-55))}} nestedScrollEnabled keyboardShouldPersistTaps="handled">
              {regionMapGeometry.map(({region:r})=><WorldActionPressable key={r.id} testID={'map-region-focus-'+r.id} accessibilityRole="button" accessibilityLabel={'Показать регион: '+r.name} onAction={()=>focusRegion(r.mapBounds)} style={[styles.regionRow,r.id===region.id&&styles.currentRegion]}><Text style={styles.regionName}>{r.name}</Text><Text style={styles.regionHint}>{r.id===region.id?'● Ты здесь':r.zone==='islet'&&!world.mainComplete?'Закрыт':'Показать'}</Text></WorldActionPressable>)}
            </ScrollView>
            <Text style={styles.note}>Только обзор карты. Герой остаётся на месте.</Text>
          </>}
        </View>:placing?<View testID="map-custom-placement" style={styles.overview}>
          <Text style={styles.section}>{placingPlace?'Сохранить место':'Своя метка'}</Text>
          <Text style={styles.note}>Коснись суши на карте. Перетаскивание и масштаб не ставят метку.</Text>
          <Text testID="map-custom-status" style={styles.status}>{placeMessage&&placingPlace?placeMessage:candidate?'Точка выбрана':invalidPoint?'Здесь метку поставить нельзя':'Выбери точку'}</Text>
          <WorldActionPressable testID="map-custom-center" accessibilityRole="button" onAction={()=>pickPoint(.5,.5)} style={styles.legendButton}><Text style={styles.legendButtonText}>Выбрать центр карты</Text></WorldActionPressable>
          <WorldActionPressable testID="map-custom-confirm" accessibilityRole="button" disabled={!candidate} style={[styles.legendButton,candidate?styles.enabled:{opacity:.4}]} onAction={confirmPlacement}><Text style={[styles.legendButtonText,candidate&&styles.enabledText]}>{placingPlace?'Сохранить место':'Поставить метку'}</Text></WorldActionPressable>
          <WorldActionPressable testID="map-custom-cancel" accessibilityRole="button" style={styles.legendButton} onAction={cancelPlacement}><Text style={styles.legendButtonText}>Отмена</Text></WorldActionPressable>
        </View>:overview?<View testID="map-overview" style={styles.overview}>
          <Text style={styles.section}>Открыто на карте</Text>
          <View style={styles.zoneTabs}>{(['mainland',...(world.mainComplete?['islet']:[])] as TravelZone[]).map(id=><Pressable key={id} testID={'overview-zone-'+id} accessibilityRole="button" accessibilityState={{selected:zone===id}} aria-pressed={zone===id} style={[styles.zoneTab,zone===id&&styles.enabled]} onPress={()=>setZone(id)}><Text style={[styles.zoneText,zone===id&&styles.enabledText]}>{id===world.travelZone?'● ':''}{id==='mainland'?'Главный остров':'Южный островок'}</Text></Pressable>)}</View>
          {activitiesOpen?<View testID="map-activities" style={styles.activityList}>
            <View style={styles.overviewLine}><WorldActionPressable testID="map-activities-back" accessibilityRole="button" accessibilityLabel="Назад к прогрессу" onAction={()=>setActivitiesOpen(false)} style={styles.activityBack}><Text style={styles.legendButtonText}>‹ Прогресс</Text></WorldActionPressable><Text style={styles.overviewNumber}>{overview.activities.done} / {overview.activities.known}</Text></View>
            <ScrollView key={zone} testID="map-activity-rows" style={{maxHeight:Math.max(80,Math.min(190,size-96))}} nestedScrollEnabled keyboardShouldPersistTaps="handled">
              {activities.length===0?<Text style={styles.note}>Нет известных активностей.</Text>:activities.map(a=><View key={a.id} testID={"map-activity-"+a.id} style={[styles.activityRow,a.done&&styles.activityDone]}>
                <View style={styles.activitySummary}><Text style={styles.activityTitle}>{a.title}</Text><Text testID={"map-activity-status-"+a.id} style={[styles.note,a.done&&{color:'#94efbc'}]}>{a.status}</Text></View>
                {a.target?<WorldActionPressable testID={"map-activity-pin-"+a.id} accessibilityRole="button" accessibilityLabel={(a.target.id===waypointId?'Снять метку: ':'Поставить метку: ')+waypointLabel(a.target)} accessibilityState={{selected:a.target.id===waypointId}} onAction={()=>choose(a.target!.id)} style={[styles.activityPin,a.target.id===waypointId&&styles.enabled]}><Text style={[styles.legendButtonText,a.target.id===waypointId&&styles.enabledText]}>{a.target.id===waypointId?'◆':'◇'}</Text></WorldActionPressable>:a.done?<Text style={styles.activityCheck}>✓</Text>:null}
              </View>)}
            </ScrollView>
            <Text style={styles.note}>Только уже открытые на карте активности.</Text>
          </View>:<>
            <CountRow id="crystals" label="Кристаллы" data={overview.crystals}/>
            <CountRow id="quests" label="Задания" data={overview.quests}/>
            <CountRow id="activities" label="Активности" data={overview.activities} onOpen={()=>setActivitiesOpen(true)}/>
            <View style={styles.overviewLine}><Text style={styles.overviewText}>Духи сейчас</Text><Text testID="overview-spirits" style={styles.overviewNumber}>{overview.livingSpirits}</Text></View>
            <Text style={styles.note}>Выполнено / открыто на карте. Ненайденные секреты не учитываются.</Text>
          </>}
        </View>:list?<><View style={styles.mapTools}>
          <WorldActionPressable testID="waypoint-list-close" onAction={()=>setList(false)} accessibilityRole="button" style={[styles.legendButton,{flex:1,minWidth:0}]}><Text numberOfLines={1} style={styles.legendButtonText}>‹ Фильтры карты</Text></WorldActionPressable>
          <WorldActionPressable testID="waypoint-list-nearest" accessibilityRole="switch" accessibilityState={{checked:nearestTargets}} aria-checked={nearestTargets} accessibilityLabel="Сначала ближайшие цели здесь" onAction={()=>setNearestTargets(v=>!v)} style={[styles.legendButton,styles.targetSort,nearestTargets&&styles.enabled]}><Text style={[styles.legendButtonText,nearestTargets&&styles.enabledText]}>{nearestTargets?'✓ Ближе':'По карте'}</Text></WorldActionPressable>
          </View><Text style={styles.note}>Расстояние по прямой; для другого острова — до врат.{nearestTargets?' Сначала цели здесь.':''}</Text>
          <ScrollView key={String(nearestTargets)} testID="waypoint-list" style={{maxHeight:Math.max(74,Math.min(144,height-175))}} nestedScrollEnabled keyboardShouldPersistTaps="handled">
            {!targetRows.length?<Text testID="map-no-visible-targets" style={styles.note}>Нет видимых целей. Включи нужные категории в фильтрах.</Text>:null}
            {targetRows.map(row=><WorldActionPressable key={row.id} testID={'waypoint-option-'+row.id} accessibilityRole="button" accessibilityState={{selected:row.id===waypointId}} onAction={()=>choose(row.id)} style={[styles.waypointOption,row.id===waypointId&&styles.enabled]}><Text numberOfLines={1} style={[styles.legendButtonText,{flex:1,minWidth:0},row.id===waypointId&&styles.enabledText]}>{row.label}</Text><Text testID={'waypoint-option-distance-'+row.id} style={[styles.targetDistance,row.id===waypointId&&styles.enabledText]}>{row.throughGate?'До врат: ':''}{row.distance} м</Text></WorldActionPressable>)}
          </ScrollView></>:<>
        <View style={styles.overviewLine}><Text style={styles.section}>Отображать</Text><View style={styles.categoryPresets}>
          <WorldActionPressable testID="map-categories-none" accessibilityRole="button" accessibilityLabel="Скрыть все категории меток" disabled={categoryMask===0} style={[styles.categoryPreset,categoryMask===0&&styles.zoomDisabled]} onAction={()=>updateFilters(mapFiltersFromMask(0))}><Text style={styles.legendButtonText}>Чистая</Text></WorldActionPressable>
          <WorldActionPressable testID="map-categories-all" accessibilityRole="button" accessibilityLabel="Показать все категории меток" disabled={categoryMask===ALL_MAP_CATEGORIES} style={[styles.categoryPreset,categoryMask===ALL_MAP_CATEGORIES&&styles.zoomDisabled]} onAction={()=>updateFilters(mapFiltersFromMask(ALL_MAP_CATEGORIES))}><Text style={styles.legendButtonText}>Все метки</Text></WorldActionPressable>
        </View></View>
        <View style={styles.filters}>{MAP_FILTERS.map(f=><WorldActionPressable key={f.id} testID={'map-filter-'+f.id} accessibilityRole="switch" accessibilityState={{checked:filters[f.id]}} aria-checked={filters[f.id]} accessibilityLabel={f.label} onAction={()=>updateFilters({...filtersRef.current,[f.id]:!filtersRef.current[f.id]})} style={[styles.filter,filters[f.id]&&styles.enabled]}><Text style={[styles.filterText,filters[f.id]&&styles.enabledText]}>{f.label}</Text></WorldActionPressable>)}</View>
        <Text testID="map-status" style={styles.status}>Кристаллы: {world.collected.toString(2).split('1').length-1} · Духи: {world.enemyMarkers.length}</Text>
        <View style={styles.mapTools}><Pressable testID="map-legend" accessibilityRole="button" accessibilityState={{expanded:legend}} accessibilityLabel="Условные обозначения" style={[styles.legendButton,{flex:1}]} onPress={()=>setLegend(v=>!v)}><Text style={styles.legendButtonText}>Обозначения {legend?'−':'+'}</Text></Pressable><Pressable testID="map-hide-completed" accessibilityRole="switch" accessibilityState={{checked:hideCompleted}} aria-checked={hideCompleted} accessibilityLabel="Скрыть выполненные метки" style={[styles.legendButton,{flex:1},hideCompleted&&styles.enabled]} onPress={()=>onHideCompleted(!hideCompleted)}><Text style={[styles.legendButtonText,hideCompleted&&styles.enabledText]}>{hideCompleted?'✓ Скрыты':'Скрыть ✓'}</Text></Pressable></View>
        {legend?<View testID="map-legend-content" style={styles.legend}>
          <Text style={styles.legendText}><Text style={{color:'#7ebaff'}}>◆</Text> Цели / святилище</Text>
          <Text style={styles.legendText}><Text style={{color:'#ffdd87'}}>●</Text> А — Аля, М — Миро, Л — Лея</Text>
          <Text style={styles.legendText}><Text style={{color:'#9ce9e7'}}>◆</Text> Кристалл · ⨯ станция</Text>
          <Text style={styles.legendText}><Text style={{color:'#ca9cff'}}>●</Text> Дух · <Text style={{color:'#a9e3bc'}}>◆</Text> Страж · <Text style={{color:'#98e4bd'}}>✓</Text> выполнено</Text>
          <Text style={styles.legendText}>□ Площадь у развилки · ✧ Ветровая загадка · ⚑ Забег · ⚔ Бой · △ Флюгер · ⌂ Врата · ○ Тайник · ↑ Поток</Text>
        </View>:<View style={styles.mapTools}><Pressable testID="waypoint-list-open" accessibilityRole="button" onPress={()=>setList(true)} style={[styles.legendButton,{flex:1}]}><Text style={styles.legendButtonText}>Выбрать цель ▸</Text></Pressable><WorldActionPressable testID="map-custom-open" accessibilityRole="button" onAction={()=>openPlacement()} style={[styles.legendButton,{flex:1}]}><Text style={styles.legendButtonText}>＋ Своя метка</Text></WorldActionPressable></View>}
        {vertical?<WorldActionPressable testID="map-places-open" accessibilityRole="button" accessibilityLabel="Мои места" onAction={showPlaces} style={styles.legendButton}><Text style={styles.legendButtonText}>Мои места</Text></WorldActionPressable>:null}
        </>}
        {active&&!overviewOpen&&!placing&&!regionsOpen&&!trailOpen&&!placesOpen?<View testID="map-active-waypoint" style={styles.waypointSelected}>
          <View style={styles.waypointSummary}><Text numberOfLines={1} style={styles.waypointSelectedText}>◈ {active.label}</Text><Text testID="map-waypoint-distance" style={styles.waypointDistance}>{active.throughGate?'До врат: ':''}{active.distance} м</Text></View>
          <WorldActionPressable testID="map-waypoint-focus" accessibilityRole="button" accessibilityLabel="Показать метку на карте" onAction={focusWaypoint} style={styles.waypointControl}><Text style={styles.legendButtonText}>Показать</Text></WorldActionPressable>
          <WorldActionPressable testID="waypoint-clear-map" accessibilityRole="button" accessibilityLabel="Снять метку" onAction={()=>onWaypoint(null)} style={styles.waypointControl}><Text style={styles.legendButtonText}>×</Text></WorldActionPressable>
        </View>:!overviewOpen&&!legend&&!list&&!placing&&!regionsOpen&&!trailOpen&&!placesOpen?<Text style={styles.note}>{categoryMask===0?'Категории скрыты. Личные точки и путь остаются.':'Коснись открытой цели. Метка укажет направление, не маршрут.'}</Text>:null}
      </View>
    </View>
  </View>;
}
const styles=StyleSheet.create({
  mapAndRail:{flexDirection:'row',gap:6,alignItems:'flex-start'},
  controlRail:{width:44,gap:5,alignItems:'center',paddingTop:1},
  controlRailCompact:{gap:3},
  railButton:{width:44,height:40,alignItems:'center',justifyContent:'center',backgroundColor:'#163743',borderRadius:8,borderWidth:1,borderColor:'#9acbc8'},
  railButtonCompact:{height:28},
  zoomSign:{fontSize:21,color:'#fff4da',fontWeight:'700'},zoomDisabled:{opacity:.4},zoomLevel:{fontSize:11,color:'#ffdb92',fontWeight:'800'},
  railSeparator:{height:1,width:34,backgroundColor:'#9acbc84d',marginVertical:1},
  railGlyphCompact:{fontSize:13,lineHeight:14},railGlyph:{fontSize:17,lineHeight:19,fontWeight:'800',color:'#fff4da'},positionLabel:{color:'#fff4da',fontSize:10,fontWeight:'800'},
  regionRestTab:{width:58,alignItems:'center'},
  regionRow:{minHeight:32,paddingHorizontal:7,paddingVertical:5,borderRadius:7,marginBottom:4,backgroundColor:'#0b2840',borderWidth:1,borderColor:'#9acbc833',flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:4},currentRegion:{borderColor:'#a5e8df'},regionName:{fontSize:12,fontWeight:'800',color:'#e4f6f7',flex:1},regionHint:{fontSize:10,color:'#ffdb92',fontWeight:'700'},
  card:{width:'94%',maxWidth:672,borderRadius:19,padding:10,gap:6,backgroundColor:'#153351fa',borderWidth:1,borderColor:'#b9e8e1'},vertical:{maxWidth:420},header:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  title:{fontSize:20,fontWeight:'800',color:'#fff6da'},subtitle:{fontSize:10,color:'#b9dbe5'},close:{paddingVertical:8,paddingHorizontal:14,borderRadius:11,backgroundColor:'#ffe4a8'},closeText:{color:'#183451',fontWeight:'800',fontSize:12},
  headerActions:{flexDirection:'row',alignItems:'center',gap:6},overviewButton:{paddingVertical:8,paddingHorizontal:9,borderRadius:10,borderWidth:1,borderColor:'#9acbc8'},mapTools:{flexDirection:'row',gap:5},
  overview:{gap:8},zoneTabs:{flexDirection:'row',gap:5},zoneTab:{flex:1,minHeight:31,borderWidth:1,borderColor:'#83b5c466',borderRadius:8,backgroundColor:'#0b2840',alignItems:'center',justifyContent:'center',paddingHorizontal:4},zoneText:{color:'#bedbe5',fontWeight:'700',fontSize:11,textAlign:'center'},overviewRow:{gap:4},overviewLine:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:5},overviewText:{fontSize:12,color:'#d7fff4',fontWeight:'700'},overviewNumber:{fontSize:12,color:'#ffdb92',fontWeight:'800'},progressTrack:{height:4,borderRadius:3,backgroundColor:'#0b2840',overflow:'hidden'},progressFill:{height:4,borderRadius:3,backgroundColor:'#a5e8df'},
  activityCount:{borderWidth:1,borderColor:'#9acbc888',borderRadius:8,padding:5},activityList:{gap:5},activityBack:{borderRadius:6,borderWidth:1,borderColor:'#a5e8df77',paddingVertical:6,paddingHorizontal:8},activityRow:{flexDirection:'row',alignItems:'center',gap:5,paddingHorizontal:7,paddingVertical:5,borderRadius:8,backgroundColor:'#0b2840',borderWidth:1,borderColor:'#a5e8df22',marginBottom:4},activityDone:{borderColor:'#74c89c88'},activitySummary:{flex:1,minWidth:0,gap:1},activityTitle:{fontSize:12,fontWeight:'800',color:'#fff6da'},activityPin:{width:32,height:31,alignItems:'center',justifyContent:'center',borderRadius:6,borderWidth:1,borderColor:'#ffdb9288'},activityCheck:{color:'#94efbc',fontSize:16,fontWeight:'800',width:32,textAlign:'center'},
  body:{flexDirection:'row',gap:12,alignItems:'flex-start'},bodyVertical:{flexDirection:'column',alignItems:'center'},sidebar:{flex:1,minWidth:135,gap:7,alignSelf:'stretch'},section:{fontSize:12,fontWeight:'800',color:'#c7f1e9'},
  placeNameInput:{minHeight:38,borderWidth:1,borderColor:'#9acbc8',borderRadius:8,paddingHorizontal:9,paddingVertical:6,backgroundColor:'#0b2840',color:'#f9edc9',fontSize:14},
  categoryPresets:{flexDirection:'row',gap:4},categoryPreset:{borderWidth:1,borderColor:'#9acbc888',backgroundColor:'#0b2840',borderRadius:6,paddingHorizontal:7,paddingVertical:5},
  filters:{flexDirection:'row',flexWrap:'wrap',gap:5},filter:{width:'47%',minHeight:32,borderWidth:1,borderColor:'#83b5c466',borderRadius:8,alignItems:'center',justifyContent:'center',backgroundColor:'#0b2840'},enabled:{backgroundColor:'#a5e8df',borderColor:'#baf6eb'},filterText:{color:'#bedbe5',fontWeight:'700',fontSize:12},enabledText:{color:'#123d4c'},
  targetSort:{width:80,flexShrink:0,alignItems:'center',justifyContent:'center'},targetDistance:{color:'#ffdb92',fontWeight:'700',fontSize:10},waypointOption:{paddingVertical:8,paddingHorizontal:7,borderRadius:7,marginBottom:3,backgroundColor:'#0b2840',flexDirection:'row',alignItems:'center',gap:6},waypointSelected:{flexDirection:'row',alignItems:'center',gap:5,borderRadius:8,borderWidth:1,borderColor:'#ffdb92',padding:4},waypointSummary:{flex:1,minWidth:0,gap:1},waypointSelectedText:{fontSize:11,color:'#ffdb92',fontWeight:'700'},waypointDistance:{fontSize:10,color:'#cce2e5',fontWeight:'700'},waypointControl:{minWidth:32,minHeight:31,paddingHorizontal:5,justifyContent:'center',alignItems:'center',borderRadius:6,borderWidth:1,borderColor:'#a5e8df77'},
  status:{fontSize:11,color:'#ffdb92',fontWeight:'700'},legendButton:{paddingVertical:7,paddingHorizontal:8,borderRadius:8,borderWidth:1,borderColor:'#a5e8df77'},legendButtonText:{fontSize:11,color:'#d7fff4',fontWeight:'800'},legend:{gap:3},legendText:{fontSize:11,color:'#e4f6f7',lineHeight:13},note:{fontSize:11,color:'#c2dfe5',lineHeight:14},
});
