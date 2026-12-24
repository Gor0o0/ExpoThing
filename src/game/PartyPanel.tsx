import { Pressable,StyleSheet,Text,View } from 'react-native';
import { Portrait } from './art';
import { heroes } from './hero';
import type { Formation,HeroId,PartyBlocked } from './party';

type Props={formation:Formation;blocked:PartyBlocked;onToggle:(id:HeroId)=>void;onLead:(id:HeroId)=>void;onClose:()=>void};
export function PartyPanel({formation,blocked,onToggle,onLead,onClose}:Props){
  return <View style={s.card} testID="party-panel">
    <View style={s.header}>
      <View><Text style={s.title}>Команда</Text><Text style={s.subtitle}>Выбери 1–2 героев для путешествия</Text></View>
      <View style={s.counter}><Text style={s.counterLabel}>{formation.members.length} / 2</Text></View>
    </View>
    <View style={s.row}>
      {([0,1] as const).map(id=>{
        const selected=formation.members.includes(id),active=formation.active===id;
        const disabled=!!blocked||selected&&formation.members.length===1;
        return <View key={id} style={[s.hero,selected&&s.selected]}>
          <View style={s.identity}><View style={s.portrait}><Portrait index={id}/></View>
            <View style={{flex:1}}><Text style={s.name}>{heroes[id].name}</Text><Text testID={'party-status-'+id} style={s.status}>{active?'Ведущий':selected?'В команде':'В резерве'}</Text></View>
          </View>
          <Pressable testID={'party-toggle-'+id} accessibilityRole="button" accessibilityLabel={(selected?'Убрать ':'Добавить ')+heroes[id].name} accessibilityState={{disabled}} disabled={disabled}
            style={[s.action,selected?s.secondary:s.primary,disabled&&s.disabled]} onPress={()=>onToggle(id)}>
            <Text style={[s.actionLabel,!selected&&s.primaryLabel]}>{selected?'Убрать':'Добавить'}</Text>
          </Pressable>
          <Pressable testID={'party-lead-'+id} accessibilityRole="button" accessibilityLabel={'Выбрать ведущим: '+heroes[id].name}
            accessibilityState={{disabled:!!blocked||!selected||active,selected:active}} disabled={!!blocked||!selected||active}
            style={[s.action,s.secondary,(!selected||active||!!blocked)&&s.disabled]} onPress={()=>onLead(id)}>
            <Text style={s.actionLabel}>{active?'✓ Ведущий':'Сделать ведущим'}</Text>
          </Pressable>
        </View>;
      })}
    </View>
    <Text testID="party-hint" style={[s.hint,blocked&&{color:'#ffe1a0'}]}>{blocked==='combat'?'Состав нельзя менять во время боя. Отойди от духов и дождись окончания боя.':blocked==='movement'?'Изменить состав можно только в безопасном положении, вне испытаний.':'Смена героев в мире доступна и в бою. Выносливость и заряд общие.'}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel="Назад в настройки" testID="party-close" style={s.back} onPress={onClose}><Text style={s.backLabel}>Назад</Text></Pressable>
  </View>;
}
const s=StyleSheet.create({
 card:{width:'90%',maxWidth:420,padding:12,gap:8,borderRadius:22,borderWidth:1,borderColor:'#d8efd1',backgroundColor:'#153351fa'},
 header:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},
 title:{fontSize:23,fontWeight:'800',color:'#fff6da'},subtitle:{fontSize:12,color:'#bbd3e2'},counter:{backgroundColor:'#091f36',borderRadius:11,paddingHorizontal:11,paddingVertical:5},counterLabel:{color:'#a6eeed',fontSize:13,fontWeight:'800'},
 row:{flexDirection:'row',gap:8},hero:{flex:1,borderRadius:13,borderWidth:1,borderColor:'#506882',backgroundColor:'#102b45',padding:8,gap:5},selected:{borderColor:'#90d9d4',backgroundColor:'#214b59'},
 identity:{flexDirection:'row',alignItems:'center',gap:7},portrait:{width:43,height:43},name:{fontSize:16,fontWeight:'800',color:'#fff6da'},status:{fontSize:11,color:'#c8e8ec'},
 action:{minHeight:36,borderRadius:9,alignItems:'center',justifyContent:'center',paddingHorizontal:4},secondary:{borderWidth:1,borderColor:'#91d6d3'},primary:{backgroundColor:'#a5e8df'},disabled:{opacity:.43},
 actionLabel:{fontSize:12,fontWeight:'700',color:'#d7fff4',textAlign:'center'},primaryLabel:{color:'#143748'},
 hint:{fontSize:12,lineHeight:16,color:'#c9deed',textAlign:'center'},back:{alignSelf:'center',backgroundColor:'#ffe4a8',borderRadius:20,paddingVertical:8,paddingHorizontal:28,minHeight:38,justifyContent:'center'},backLabel:{color:'#183451',fontSize:14,fontWeight:'800'},
});
