import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { journalTargetRows, toggleJournalWaypoint } from './journal-waypoint';
import { waypointLabel } from './waypoint';
import {WorldActionPressable} from './WorldActionPressable';
import type { ExplorationState } from './exploration-map';
import type {TravelZone} from './travel';
import {journalFilterCounts,filterJournal,JOURNAL_FILTERS,type JournalFilter,journalEntries,TRACK_OPTIONS, type JournalProgress, type JournalQuest, type SideTrack } from './journal';

type Props={progress:JournalProgress&ExplorationState&{travelZone:TravelZone};waypointId:string|null;onWaypoint:(id:string|null)=>void;tracking:SideTrack;onTrack:(track:SideTrack)=>void;onClose:()=>void;compact:boolean;height:number};
export function QuestJournal({progress,waypointId,onWaypoint,tracking,onTrack,onClose,compact,height}:Props){
  const [hint,setHint]=useState<JournalQuest|null>(null);
  const [filter,setFilter]=useState<JournalFilter>('all');
  const [nearby,setNearby]=useState(false);
  const entries=journalEntries(progress),counts=journalFilterCounts(entries),rows=journalTargetRows(progress,filterJournal(entries,filter),nearby);
  const chooseFilter=(next:JournalFilter)=>{if(next!==filter){setFilter(next);setHint(null);}};
  const toggleNearby=()=>{setNearby(v=>!v);setHint(null);};
  // Keep the journal header at the same screen coordinates while filters
  // switch between short and long lists; a release/click must never land
  // on a different tracker button after the centered card relayouts.
  const maxRowsHeight=Math.max(100,Math.min(compact?196:300,height-(compact?154:180)));
  return <View testID="quest-journal" accessibilityLabel="Журнал заданий" style={[styles.card,compact&&styles.compact]}>
    <View style={styles.header}>
      <View style={styles.headerLabel}><Text style={styles.title}>Журнал заданий</Text><Text style={styles.kicker}>{nearby?'Расстояние: по прямой / до врат':'◇ Метка · ? Подсказка'}</Text></View>
      <View style={styles.headerActions}><WorldActionPressable testID="journal-nearby" accessibilityRole="switch" accessibilityState={{checked:nearby}} aria-checked={nearby} accessibilityLabel="Сначала ближайшие известные цели" accessibilityHint="По прямой; для другого острова расстояние до врат" style={[styles.nearby,nearby&&styles.selected]} onAction={toggleNearby}><Text numberOfLines={1} style={[styles.nearbyText,nearby&&styles.selectedText]}>{nearby?'✓ Ближе':'По списку'}</Text></WorldActionPressable>
      <Pressable testID="journal-close" accessibilityRole="button" accessibilityLabel="Закрыть журнал" style={styles.close} onPress={onClose}><Text style={styles.closeText}>Закрыть</Text></Pressable></View>
    </View>
    <View style={styles.tracker}>
      <Text style={styles.trackerTitle}>На экране</Text>
      <View style={styles.segment}>{TRACK_OPTIONS.map(o=><Pressable testID={'track-'+o.id} key={o.id} accessibilityRole="button" accessibilityState={{selected:tracking===o.id}} accessibilityLabel={'Отслеживать: '+o.label} style={[styles.choice,tracking===o.id&&styles.selected]} onPress={()=>onTrack(o.id)}>
        <Text style={[styles.choiceText,tracking===o.id&&styles.selectedText]}>{o.label}</Text>
      </Pressable>)}</View>
    </View>
    <View style={styles.tracker} testID="journal-filters">
      <Text style={styles.trackerTitle}>Задания</Text>
      <View style={styles.segment}>{JOURNAL_FILTERS.map(o=><WorldActionPressable key={o.id} testID={'journal-filter-'+o.id} accessibilityRole="button" accessibilityState={{selected:filter===o.id}} aria-pressed={filter===o.id} accessibilityLabel={o.label+': '+counts[o.id]} style={[styles.choice,styles.filterChoice,filter===o.id&&styles.selected]} onAction={()=>chooseFilter(o.id)}>
        <Text style={[styles.filterText,filter===o.id&&styles.selectedText]}>{o.label} {counts[o.id]}</Text>
      </WorldActionPressable>)}</View>
    </View>
    <ScrollView key={filter+'-'+nearby} testID="journal-results" style={{height:maxRowsHeight}} contentContainerStyle={styles.rows} showsVerticalScrollIndicator>
    {!rows.length?<Text testID="journal-filter-empty" style={styles.empty}>{JOURNAL_FILTERS.find(o=>o.id===filter)?.empty}</Text>:null}
    {rows.map(({entry,target,distance,throughGate})=>{const pinned=target?.id===waypointId;const togglePin=()=>onWaypoint(toggleJournalWaypoint(target,waypointId));return <View key={entry.id} testID={'journal-'+entry.id} style={[styles.row,compact&&styles.rowCompact,entry.done&&styles.done]}>
      <View style={styles.rowTop}>
        <View style={styles.details}><Text style={styles.kind}>{entry.kind}</Text><Text style={styles.name}>{entry.title}</Text></View>
        <View style={styles.statusGroup}><Text style={[styles.status,entry.done&&styles.doneStatus]}>{entry.status}</Text>{nearby&&distance!==null?<Text testID={'journal-distance-'+entry.id} style={styles.distance}>{throughGate?'До врат: ':''}{distance} м</Text>:null}</View>
        {target?<WorldActionPressable testID={'journal-quick-pin-'+entry.id} accessibilityRole="button" accessibilityLabel={(pinned?'Снять метку: ':'Поставить метку: ')+waypointLabel(target)} accessibilityState={{selected:pinned}} aria-pressed={pinned} style={[styles.directPin,compact&&styles.directPinCompact,pinned&&styles.directPinOn]} onAction={togglePin}>
          <Text style={[styles.directPinIcon,pinned&&styles.directPinIconOn]}>{pinned?'◆':'◇'}</Text>
        </WorldActionPressable>:null}
        {!entry.done?<Pressable testID={'hint-'+entry.id} accessibilityRole="button" accessibilityLabel={'Подсказка: '+entry.title} accessibilityState={{expanded:hint===entry.id}} style={[styles.hint,compact&&styles.hintCompact,hint===entry.id&&styles.hintOn]} onPress={()=>setHint(hint===entry.id?null:entry.id)}><Text style={styles.hintButton}>{hint===entry.id?'×':'?'}</Text></Pressable>:<Text style={styles.check}>✓</Text>}
      </View>
      {hint===entry.id&&entry.hint?<View><Text testID={'hint-text-'+entry.id} style={styles.hintText}>{entry.hint}</Text>
        {target?<Pressable testID={'journal-waypoint-'+entry.id} accessibilityRole="button" accessibilityLabel={(pinned?'Снять метку: ':'Поставить метку: ')+waypointLabel(target)} accessibilityState={{selected:pinned}} style={[styles.pin,pinned&&styles.pinOn]} onPress={togglePin}>
          <Text style={styles.pinText}>{pinned?'✓ Снять метку':'◇ Поставить метку'} · {waypointLabel(target)}</Text>
        </Pressable>:null}</View>:null}
    </View>})}</ScrollView>
  </View>;
}
const styles=StyleSheet.create({
  card:{width:'94%',maxWidth:540,padding:14,gap:9,borderRadius:22,backgroundColor:'#153351fa',borderWidth:1,borderColor:'#b9e8e1'},
  compact:{padding:10,gap:6,borderRadius:16},
  header:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:8},
  headerLabel:{flex:1,minWidth:0},headerActions:{flexDirection:'row',gap:6,alignItems:'center'},nearby:{minWidth:80,minHeight:31,justifyContent:'center',alignItems:'center',borderRadius:8,borderWidth:1,borderColor:'#9fded7',backgroundColor:'#173c50',paddingHorizontal:6},nearbyText:{fontSize:11,color:'#c7f1e9',fontWeight:'800'},
  title:{fontSize:21,fontWeight:'800',color:'#fff6da'},kicker:{fontSize:10,color:'#b9dbe5'},
  close:{paddingVertical:8,paddingHorizontal:13,borderRadius:12,backgroundColor:'#ffe4a8'},closeText:{color:'#183451',fontWeight:'800',fontSize:12},
  tracker:{flexDirection:'row',alignItems:'center',gap:9},trackerTitle:{fontSize:11,fontWeight:'700',color:'#d2e7fb'},
  segment:{flex:1,flexDirection:'row',backgroundColor:'#0b2840',borderRadius:10,padding:3,gap:3},
  choice:{flex:1,minHeight:31,justifyContent:'center',alignItems:'center',borderRadius:7},choiceText:{fontSize:12,color:'#bbd8e6',fontWeight:'700'},selected:{backgroundColor:'#a5e8df'},selectedText:{color:'#123d4c'},
  filterChoice:{minHeight:27},filterText:{fontSize:11,color:'#bbd8e6',fontWeight:'700'},empty:{color:'#b9dbe5',fontSize:12,textAlign:'center',paddingVertical:16},
  rows:{gap:5},row:{paddingHorizontal:10,paddingVertical:6,borderRadius:11,borderWidth:1,borderColor:'#a2c6c32c',backgroundColor:'#214657'},rowCompact:{paddingVertical:4},done:{borderColor:'#74c89c88'},
  rowTop:{flexDirection:'row',alignItems:'center',gap:8},details:{flex:1},kind:{fontSize:9,color:'#afd5d7',fontWeight:'700'},name:{fontSize:14,color:'#fff6da',fontWeight:'800'},
  statusGroup:{flexShrink:1,alignItems:'flex-end',gap:1},distance:{fontSize:10,color:'#a5e8df',fontWeight:'700'},
  status:{fontSize:11,color:'#ffdb92',fontWeight:'700',flexShrink:1,textAlign:'right'},doneStatus:{color:'#94efbc'},
  hint:{width:34,height:34,borderRadius:9,borderWidth:1,borderColor:'#bde4dc77',alignItems:'center',justifyContent:'center'},hintCompact:{width:29,height:29},hintOn:{backgroundColor:'#37706f'},hintButton:{fontSize:18,color:'#d9fff4',fontWeight:'800'},
  directPin:{width:34,height:34,borderRadius:9,borderWidth:1,borderColor:'#d0b77a88',alignItems:'center',justifyContent:'center',backgroundColor:'#173c50'},directPinCompact:{width:30,height:29},directPinOn:{backgroundColor:'#ffdf9a',borderColor:'#fff2d6'},directPinIcon:{fontSize:18,color:'#ffdf9a',fontWeight:'800'},directPinIconOn:{color:'#183451'},
  pin:{alignSelf:'flex-start',paddingHorizontal:10,minHeight:30,justifyContent:'center',marginTop:5,borderWidth:1,borderColor:'#9fded7',borderRadius:8,backgroundColor:'#173c50'},pinOn:{backgroundColor:'#386963'},pinText:{fontSize:11,fontWeight:'800',color:'#f9e6b2'},
  hintText:{fontSize:11,color:'#e6fcf3',paddingTop:5,lineHeight:14},check:{width:34,textAlign:'center',fontSize:19,color:'#94efbc',fontWeight:'800'},
});
