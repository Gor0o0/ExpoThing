import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { journalEntries, TRACK_OPTIONS, type JournalProgress, type JournalQuest, type SideTrack } from './journal';

type Props={progress:JournalProgress;tracking:SideTrack;onTrack:(track:SideTrack)=>void;onClose:()=>void;compact:boolean};
export function QuestJournal({progress,tracking,onTrack,onClose,compact}:Props){
  const [hint,setHint]=useState<JournalQuest|null>(null);
  return <View testID="quest-journal" accessibilityLabel="Журнал заданий" style={[styles.card,compact&&styles.compact]}>
    <View style={styles.header}>
      <View><Text style={styles.title}>Журнал заданий</Text><Text style={styles.kicker}>Основная цель и необязательные просьбы</Text></View>
      <Pressable testID="journal-close" accessibilityRole="button" accessibilityLabel="Закрыть журнал" style={styles.close} onPress={onClose}><Text style={styles.closeText}>Закрыть</Text></Pressable>
    </View>
    <View style={styles.tracker}>
      <Text style={styles.trackerTitle}>На экране</Text>
      <View style={styles.segment}>{TRACK_OPTIONS.map(o=><Pressable testID={'track-'+o.id} key={o.id} accessibilityRole="button" accessibilityState={{selected:tracking===o.id}} accessibilityLabel={'Отслеживать: '+o.label} style={[styles.choice,tracking===o.id&&styles.selected]} onPress={()=>onTrack(o.id)}>
        <Text style={[styles.choiceText,tracking===o.id&&styles.selectedText]}>{o.label}</Text>
      </Pressable>)}</View>
    </View>
    <ScrollView style={{maxHeight:compact?196:300}} contentContainerStyle={styles.rows} showsVerticalScrollIndicator>{journalEntries(progress).map(entry=><View key={entry.id} testID={'journal-'+entry.id} style={[styles.row,compact&&styles.rowCompact,entry.done&&styles.done]}>
      <View style={styles.rowTop}>
        <View style={styles.details}><Text style={styles.kind}>{entry.kind}</Text><Text style={styles.name}>{entry.title}</Text></View>
        <Text style={[styles.status,entry.done&&styles.doneStatus]}>{entry.status}</Text>
        {!entry.done?<Pressable testID={'hint-'+entry.id} accessibilityRole="button" accessibilityLabel={'Подсказка: '+entry.title} accessibilityState={{expanded:hint===entry.id}} style={[styles.hint,compact&&styles.hintCompact,hint===entry.id&&styles.hintOn]} onPress={()=>setHint(hint===entry.id?null:entry.id)}><Text style={styles.hintButton}>{hint===entry.id?'×':'?'}</Text></Pressable>:<Text style={styles.check}>✓</Text>}
      </View>
      {hint===entry.id&&entry.hint?<Text testID={'hint-text-'+entry.id} style={styles.hintText}>{entry.hint}</Text>:null}
    </View>)}</ScrollView>
  </View>;
}
const styles=StyleSheet.create({
  card:{width:'94%',maxWidth:540,padding:14,gap:9,borderRadius:22,backgroundColor:'#153351fa',borderWidth:1,borderColor:'#b9e8e1'},
  compact:{padding:10,gap:6,borderRadius:16},
  header:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:8},
  title:{fontSize:21,fontWeight:'800',color:'#fff6da'},kicker:{fontSize:10,color:'#b9dbe5'},
  close:{paddingVertical:8,paddingHorizontal:13,borderRadius:12,backgroundColor:'#ffe4a8'},closeText:{color:'#183451',fontWeight:'800',fontSize:12},
  tracker:{flexDirection:'row',alignItems:'center',gap:9},trackerTitle:{fontSize:11,fontWeight:'700',color:'#d2e7fb'},
  segment:{flex:1,flexDirection:'row',backgroundColor:'#0b2840',borderRadius:10,padding:3,gap:3},
  choice:{flex:1,minHeight:31,justifyContent:'center',alignItems:'center',borderRadius:7},choiceText:{fontSize:12,color:'#bbd8e6',fontWeight:'700'},selected:{backgroundColor:'#a5e8df'},selectedText:{color:'#123d4c'},
  rows:{gap:5},row:{paddingHorizontal:10,paddingVertical:6,borderRadius:11,borderWidth:1,borderColor:'#a2c6c32c',backgroundColor:'#214657'},rowCompact:{paddingVertical:4},done:{borderColor:'#74c89c88'},
  rowTop:{flexDirection:'row',alignItems:'center',gap:8},details:{flex:1},kind:{fontSize:9,color:'#afd5d7',fontWeight:'700'},name:{fontSize:14,color:'#fff6da',fontWeight:'800'},
  status:{fontSize:11,color:'#ffdb92',fontWeight:'700',flexShrink:1,textAlign:'right'},doneStatus:{color:'#94efbc'},
  hint:{width:34,height:34,borderRadius:9,borderWidth:1,borderColor:'#bde4dc77',alignItems:'center',justifyContent:'center'},hintCompact:{width:29,height:29},hintOn:{backgroundColor:'#37706f'},hintButton:{fontSize:18,color:'#d9fff4',fontWeight:'800'},
  hintText:{fontSize:11,color:'#e6fcf3',paddingTop:5,lineHeight:14},check:{width:34,textAlign:'center',fontSize:19,color:'#94efbc',fontWeight:'800'},
});
