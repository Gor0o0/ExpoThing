import {useState} from 'react';
import { Pressable,ScrollView,StyleSheet,Text,View } from 'react-native';
import { LISSA_FRAME_ACTIVITIES,YUKI_FRAME_ACTIVITIES,type ActivityStats,type FrameActivity } from './performance';

const labels:Record<FrameActivity,string>={exploration:'Исследование',normal:'Обычные атаки',charge:'Силовой выпад',seal:'Печать',ultimate:'Разрез',mixed:'Смешанные','yuki-exploration':'Исследование','yuki-normal':'Обычные атаки','yuki-red':'Луч','yuki-yellow':'Перо','yuki-blue':'Поле','yuki-prayer':'Молитва','yuki-domain':'Область / Клятва','yuki-mixed':'Смешанные'};
type Props={stats:ActivityStats;quality:'high'|'balanced';onClear:()=>void;onClose:()=>void;rite?:boolean;height?:number};
export function DiagnosticsPanel({stats,quality,onClear,onClose,rite=false,height=390}:Props){
  const [hero,setHero]=useState(rite?1:0);
  const activities=hero===1?YUKI_FRAME_ACTIVITIES:LISSA_FRAME_ACTIVITIES;
  return <View style={[s.card,{maxHeight:Math.max(190,height-8)}]} testID="ability-diagnostics-panel">
    <View style={s.header}><Text style={s.title}>Замеры по действиям</Text><Text style={s.quality}>{quality==='high'?'Высокое':'Сбаланс.'}</Text><View style={s.tabs}>{([0,1] as const).map(i=><Pressable key={i} testID={'ability-diagnostics-hero-'+i} accessibilityRole="button" accessibilityState={{selected:hero===i}} onPress={()=>setHero(i)} style={[s.tab,hero===i&&s.tabOn]}><Text style={[s.tabLabel,hero===i&&s.tabLabelOn]}>{i===0?'Лисса':'Юки'}</Text></Pressable>)}</View></View>
    <Text style={s.note}>Интервалы цикла JS, не FPS дисплея. Только текущая сессия.</Text>
    <View style={[s.row,s.tableHead]}>
      <Text style={[s.label,s.heading]}>Действие</Text>
      <Text style={[s.number,s.heading]}>кадр/с</Text>
      <Text style={[s.number,s.heading]}>P95 мс</Text>
      <Text style={[s.number,s.heading]}> &gt;50 мс</Text>
      <Text style={[s.number,s.heading]}>кадры</Text>
    </View>
    <ScrollView key={hero} testID="ability-diagnostics-rows" style={{flexShrink:1,maxHeight:Math.max(90,Math.min(184,height-172))}} nestedScrollEnabled keyboardShouldPersistTaps="handled">
    {activities.map(activity=>{
      const a=stats[activity],enough=!!a&&a.count>=10;return <View key={activity} testID={'ability-diagnostics-'+activity} style={[s.row,activity==='charge'||activity==='seal'?s.highlight:undefined]}>
        <Text style={s.label}>{labels[activity]}</Text>
        <Text style={s.number}>{enough?(a.rate===0?'<1':a.rate):'—'}</Text>
        <Text style={s.number}>{enough?a.p95>=1000?'≥1000':a.p95:'—'}</Text>
        <Text style={s.number}>{a?.slow??'—'}</Text>
        <Text style={s.number}>{a?.count??'—'}</Text>
      </View>;
    })}
    </ScrollView>
    <Text style={s.note}>FPS/P95 — от 10 кадров (P95: порог 95%). Эффекты после удара учтены, пересечения отдельно. Паузы исключены.</Text>
    <View style={s.actions}>
      <Pressable testID="ability-diagnostics-clear" accessibilityRole="button" accessibilityLabel="Сбросить замеры" style={s.clear} onPress={onClear}><Text style={s.clearText}>Сбросить</Text></Pressable>
      <Pressable testID="ability-diagnostics-close" accessibilityRole="button" accessibilityLabel="Назад в настройки" style={s.close} onPress={onClose}><Text style={s.closeText}>Назад</Text></Pressable>
    </View>
  </View>;
}
const s=StyleSheet.create({
 card:{width:'94%',maxWidth:465,backgroundColor:'#153351fa',borderRadius:20,borderWidth:1,borderColor:'#d8efd1',padding:10,gap:3},
 header:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',alignItems:'center',gap:6},
 tabs:{flexDirection:'row',gap:3},tab:{paddingHorizontal:6,paddingVertical:5,borderRadius:6,borderWidth:1,borderColor:'#9acbc888'},tabOn:{backgroundColor:'#a5e8df'},tabLabel:{fontSize:11,color:'#d7fff4',fontWeight:'800'},tabLabelOn:{color:'#123d4c'},
 title:{fontSize:20,fontWeight:'800',color:'#fff6da'},quality:{fontSize:12,fontWeight:'800',color:'#a6eeed',backgroundColor:'#091f36',paddingHorizontal:7,paddingVertical:4,borderRadius:8},
 note:{fontSize:11,lineHeight:14,color:'#bbd3e2'},row:{flexDirection:'row',alignItems:'center',minHeight:23,paddingHorizontal:4,borderRadius:4,gap:3},
 tableHead:{backgroundColor:'#091f36',minHeight:22},highlight:{backgroundColor:'#214b59'},
 label:{flex:1,fontSize:12,fontWeight:'700',color:'#eff9ff'},number:{width:54,fontSize:12,color:'#d6f5f4',textAlign:'right',fontVariant:['tabular-nums']},
 heading:{fontSize:10,color:'#a2c6dc',fontWeight:'700'},actions:{flexDirection:'row',justifyContent:'center',gap:8,marginTop:3},
 clear:{borderRadius:18,borderWidth:1,borderColor:'#a5e8df',paddingHorizontal:16,paddingVertical:7,minHeight:36,justifyContent:'center'},clearText:{fontSize:13,color:'#d7fff4',fontWeight:'800'},
 close:{borderRadius:18,backgroundColor:'#ffe4a8',paddingHorizontal:22,paddingVertical:7,minHeight:36,justifyContent:'center'},closeText:{fontSize:14,color:'#183451',fontWeight:'800'},
});
