import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, G, Rect } from 'react-native-svg';
import { MAP_FILTERS, MAP_CENTER, mapX, mapY, coastPath, satelliteCoastPath, travelCoastPath, mainTrailPath, windTrailPath, trialPath, mapLandmarks, explorationMarkers, defaultMapFilters, type ExplorationState, type MapMarker } from './exploration-map';

type Props={world:ExplorationState;width:number;height:number;onClose:()=>void};
const colors={objective:'#1266b8',crystal:'#14afc1',npc:'#b98229',spirit:'#774595',done:'#4f9d79',ready:'#fff5c8'};
function MapMarkerGlyph({marker:m}:{marker:MapMarker}){
  const fill=m.state==='done'?colors.done:m.state==='ready'?colors.ready:m.category==='objectives'?colors.objective:m.category==='crystals'?colors.crystal:m.category==='npc'?colors.npc:colors.spirit;
  return <G id={'map-marker-'+m.id} transform={`translate(${mapX(m.x)} ${mapY(m.z)})`}>
    {m.kind==='crystal'?<Path d="M0 -2.2L1.7 0 0 2.2 -1.7 0Z" fill={fill} stroke={m.state==='done'?'#d8f6dd':'#f6fff4'} strokeWidth=".65"/>:
    m.kind==='shrine'?<Path d="M0 -3.4L3.4 0 0 3.4 -3.4 0Z M0 -1.7L1.7 0 0 1.7 -1.7 0Z" fill={fill} stroke="#f9ffec" strokeWidth=".7"/>:
    m.kind==='station'?<G><Circle r="2.7" fill={fill} stroke="#fff8e4" strokeWidth=".6"/><Path d="M-1.3 -1.3L1.3 1.3M-1.3 1.3L1.3 -1.3" stroke={m.state==='ready'?'#185978':'#fff'} strokeWidth=".85" strokeLinecap="round"/></G>:
    m.kind==='puzzle'?<G><Circle r="2.05" fill={fill} stroke="#fff9dd" strokeWidth=".55"/><Path d="M0 -1.35L.58 -.42 1.35 0 .58 .42 0 1.35 -.58 .42 -1.35 0 -.58 -.42Z" fill="#e9f4d0" stroke="#286c76" strokeWidth=".23"/></G>:
    m.kind==='trial'?<G><Circle r="2.15" fill={m.state==='ready'?'#ffde99':m.state==='done'?'#75b98a':'#d0b77e'} stroke="#fff9dc" strokeWidth=".55"/><Path d="M-.7 1.15V-1.25M-.7 -1.25L1.05 -.78 -.7 -.25" fill="none" stroke="#315e65" strokeWidth=".56" strokeLinecap="round" strokeLinejoin="round"/></G>:
    m.kind==='travel'?<G><Circle r="2.55" fill={m.state==='ready'?'#d8fbef':'#8fa6a1'} stroke="#fff9dc" strokeWidth=".57"/><Path d="M-1.1 1.15V-.15A1.1 1.1 0 0 1 1.1 -.15V1.15M-.6 1.15V-.15A.6 .6 0 0 1 .6 -.15V1.15" fill="none" stroke="#246372" strokeWidth=".39" strokeLinecap="round"/></G>:
    m.kind==='observation'?<G><Circle r="2.15" fill={m.state==='done'?'#75b98a':'#ffe6a4'} stroke="#fff9dc" strokeWidth=".55"/><Path d="M-1.0 .85L0 -1.3 1 .85M-1 -.1H1" fill="none" stroke="#315e65" strokeWidth=".48" strokeLinecap="round"/></G>:
    m.kind==='sentry'?<G><Circle r="2.7" fill="#438d78" stroke="#ffe8bb" strokeWidth=".8"/><Path d="M0 -1.6L1.5 0 0 1.6 -1.5 0Z" fill="#c4f4cf" stroke="#325f66" strokeWidth=".36"/></G>:
    m.kind==='spirit'?<G><Circle r="2.3" fill={fill} stroke="#f8e9ff" strokeWidth=".55"/><Circle r=".95" fill="#dbbaff"/></G>:
    <G><Circle r="2.65" fill={fill} stroke="#fff9e0" strokeWidth=".6"/>
      {m.kind==='observer'?<Path d="M-1.15 1.15L0 -1.3 1.25 1.15" fill="none" stroke={m.state==='ready'?'#5e3d1a':'#fff'} strokeWidth=".65" strokeLinecap="round"/>:m.kind==='keeper'?<Path d="M-1.2 1.3L0 -1.4 1.2 1.3M-.7 .2H.7" fill="none" stroke={m.state==='ready'?'#5e3d1a':'#fff'} strokeWidth=".65" strokeLinecap="round"/>:<Path d="M-1.4 1.3V-1.3L0 .1 1.4 -1.3V1.3" fill="none" stroke={m.state==='ready'?'#5e3d1a':'#fff'} strokeWidth=".65" strokeLinecap="round"/>}
    </G>}
    {m.state==='done'?<Path d="M-.8 .1L-.15 .8 1.1 -.7" stroke="#e9ffec" strokeWidth=".58" fill="none" strokeLinecap="round"/>:null}
  </G>;
}
export function ExplorationMap({world,width,height,onClose}:Props){
  const [filters,setFilters]=useState(defaultMapFilters),[legend,setLegend]=useState(false);
  const vertical=width<500;
  const size=Math.max(150,Math.min(310,vertical?width-55:Math.floor(width*.52),vertical?Math.floor(height*.45):height-72));
  const markers=explorationMarkers(world,filters);
  return <View testID="exploration-map" accessibilityLabel="Карта острова" style={[styles.card,vertical&&styles.vertical]}>
    <View style={styles.header}><View><Text style={styles.title}>Карта острова</Text><Text style={styles.subtitle}>Исследование · живые цели</Text></View><Pressable testID="map-close" accessibilityRole="button" accessibilityLabel="Закрыть карту" style={styles.close} onPress={onClose}><Text style={styles.closeText}>Закрыть</Text></Pressable></View>
    <View style={[styles.body,vertical&&styles.bodyVertical]}>
      <View testID="map-canvas" style={{width:size,height:size,borderRadius:12,overflow:'hidden'}}>
        <Svg width="100%" height="100%" viewBox="0 0 126 126">
          <Rect width="126" height="126" fill="#4d91a9"/>
          {[7,21,35,49,63,77,91,105,119].map(v=><Path key={v} d={`M${v} 0V126M0 ${v}H126`} stroke="#b2e0e5" strokeWidth=".21" opacity=".55"/>)}
          <Path d={coastPath} fill="#9ecb80" stroke="#f4dda9" strokeWidth="1.7" strokeLinejoin="round"/>
          <Path d={satelliteCoastPath} fill="#9ecb80" stroke="#f4dda9" strokeWidth="1.25" strokeLinejoin="round"/>
          <Path d={travelCoastPath} fill="#9ecb80" stroke="#f4dda9" strokeWidth="1.25" strokeLinejoin="round"/>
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
          {markers.map(marker=><MapMarkerGlyph key={marker.id} marker={marker}/>)}
          <G id="map-player" transform={`translate(${mapX(world.x)} ${mapY(world.z)}) rotate(${(Math.PI-world.face)*180/Math.PI})`}>
            <Circle r="3.4" fill="#f2fff9" opacity=".88"/><Path d="M0 -3.3L2.4 2.2 0 1.2 -2.4 2.2Z" fill="#173f59" stroke="#fff" strokeWidth=".48" strokeLinejoin="round"/>
          </G>
          <G transform={`translate(${MAP_CENTER} 3.7)`}><Path d="M0 -2.2L1.4 1.1 0 .4 -1.4 1.1Z" fill="#fff8d9"/><Path d="M0 1.4V3.3" stroke="#fff8d9" strokeWidth=".5"/></G>
        </Svg>
      </View>
      <View style={styles.sidebar}>
        <Text style={styles.section}>Отображать</Text>
        <View style={styles.filters}>{MAP_FILTERS.map(f=><Pressable key={f.id} testID={'map-filter-'+f.id} accessibilityRole="switch" accessibilityState={{checked:filters[f.id]}} accessibilityLabel={f.label} onPress={()=>setFilters(prev=>({...prev,[f.id]:!prev[f.id]}))} style={[styles.filter,filters[f.id]&&styles.enabled]}><Text style={[styles.filterText,filters[f.id]&&styles.enabledText]}>{f.label}</Text></Pressable>)}</View>
        <Text testID="map-status" style={styles.status}>Кристаллы: {world.collected.toString(2).split('1').length-1} · Духи: {world.enemyMarkers.length}</Text>
        <Pressable testID="map-legend" accessibilityRole="button" accessibilityState={{expanded:legend}} accessibilityLabel="Условные обозначения" style={styles.legendButton} onPress={()=>setLegend(v=>!v)}><Text style={styles.legendButtonText}>Обозначения {legend?'−':'+'}</Text></Pressable>
        {legend?<View testID="map-legend-content" style={styles.legend}>
          <Text style={styles.legendText}><Text style={{color:'#7ebaff'}}>◆</Text> Цели / святилище</Text>
          <Text style={styles.legendText}><Text style={{color:'#ffdd87'}}>●</Text> А — Аля, М — Миро, Л — Лея</Text>
          <Text style={styles.legendText}><Text style={{color:'#9ce9e7'}}>◆</Text> Кристалл · ⨯ станция</Text>
          <Text style={styles.legendText}><Text style={{color:'#ca9cff'}}>●</Text> Дух · <Text style={{color:'#a9e3bc'}}>◆</Text> Страж · <Text style={{color:'#98e4bd'}}>✓</Text> выполнено</Text>
          <Text style={styles.legendText}>□ Площадь у развилки · ✧ Ветровая загадка · ⚑ Испытание · △ Флюгер · ⌂ Врата</Text>
        </View>:<Text style={styles.note}>Стрелка — ты. Секреты появятся на карте после находки.</Text>}
      </View>
    </View>
  </View>;
}
const styles=StyleSheet.create({
  card:{width:'94%',maxWidth:672,borderRadius:19,padding:10,gap:6,backgroundColor:'#153351fa',borderWidth:1,borderColor:'#b9e8e1'},vertical:{maxWidth:420},header:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  title:{fontSize:20,fontWeight:'800',color:'#fff6da'},subtitle:{fontSize:10,color:'#b9dbe5'},close:{paddingVertical:8,paddingHorizontal:14,borderRadius:11,backgroundColor:'#ffe4a8'},closeText:{color:'#183451',fontWeight:'800',fontSize:12},
  body:{flexDirection:'row',gap:12,alignItems:'flex-start'},bodyVertical:{flexDirection:'column',alignItems:'center'},sidebar:{flex:1,minWidth:135,gap:7,alignSelf:'stretch'},section:{fontSize:12,fontWeight:'800',color:'#c7f1e9'},
  filters:{flexDirection:'row',flexWrap:'wrap',gap:5},filter:{width:'47%',minHeight:32,borderWidth:1,borderColor:'#83b5c466',borderRadius:8,alignItems:'center',justifyContent:'center',backgroundColor:'#0b2840'},enabled:{backgroundColor:'#a5e8df',borderColor:'#baf6eb'},filterText:{color:'#bedbe5',fontWeight:'700',fontSize:12},enabledText:{color:'#123d4c'},
  status:{fontSize:11,color:'#ffdb92',fontWeight:'700'},legendButton:{paddingVertical:7,paddingHorizontal:8,borderRadius:8,borderWidth:1,borderColor:'#a5e8df77'},legendButtonText:{fontSize:11,color:'#d7fff4',fontWeight:'800'},legend:{gap:3},legendText:{fontSize:11,color:'#e4f6f7',lineHeight:13},note:{fontSize:11,color:'#c2dfe5',lineHeight:14},
});
