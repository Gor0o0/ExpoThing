import {useState} from 'react';
import {Platform,Pressable,ScrollView,StyleSheet,Text,View} from 'react-native';
import {WorldActionPressable} from './WorldActionPressable';
import {COMBAT_HELP_HEROES,combatHelpRows,initialCombatHelpHero} from './combat-help';

const sections=[
  {id:'movement',title:'Движение',rows:[
    {title:'Движение и бег',touch:'Левый джойстик; отведи палец дальше для бега. «Стик · Палец» (в главном меню «Джойстик · Касание») начинает отсчёт движения от первого касания внутри зоны джойстика, даже если палец не по центру. «Центр» — обычное управление. В настройках «Бег · Лёгкий» он включается у края джойстика, а малое отклонение остаётся ходьбой. «Бег · По кнопке» добавляет переключатель БЕГ рядом с джойстиком: включи его для бега при движении, нажми снова для ходьбы.',key:'WASD / стрелки; Shift + движение'},
    {title:'Камера',touch:'Свайп по свободному полю. В настройках «Инверсия X» отвечает за горизонталь, «Инверсия Y» — за вертикаль. «Как X» сохраняет старое общее направление. Значок камеры возвращает вид за героем вне боя и движения.',key:'Мышь; X — вид за героем'},
    {title:'Прыжок и планер',touch:'Нажми «Прыжок»; удерживай для планера в воздухе. В настройках режим «Нажать»: при снижении коснись для раскрытия, повторно — для складывания.',key:'Space; удерживать Space или нажать при снижении (режим «Нажать»)'},
    {title:'Кувырок / скольжение',touch:'«Кувырок» на земле; на бегу — «Скольж.».',key:'Z'},
    {title:'Бег по стене',touch:'Прыгни к подходящей стене и удерживай направление к ней: начнётся боковой бег. В настройках «Вдоль стены» боковой бег начинается только по боковому вводу. Меняй направление вдоль стены и нажми прыжок один раз для отталкивания.',key:'Space + движение к стене или вдоль неё; Space'},
  ]},
  {id:'combat',title:'Бой',rows:[]},
  {id:'exploration',title:'Исследование',rows:[
    {title:'Взаимодействие',touch:'Подойди к персонажу или объекту и нажми появившуюся карточку. Аля предложит первое задание. Указатели дают необязательные подсказки о тропах.',key:'T'},
    {title:'Фоторежим',touch:'Открой фоторежим в паузе вне боя. Свайп вращает камеру, сведи или разведи два пальца либо используй − / + для масштаба. Нажми значение, чтобы вернуть 1×. Коснись свободного поля, чтобы скрыть меню.',key:'Стрелки; + / −; 0 — обычный масштаб; H — скрыть меню'},
    {title:'Отдых',touch:'В чайной и приюте путника можно добровольно восстановить здоровье команды, когда поблизости нет боя или испытания. Карта → Регионы → Отдых позволяет поставить метку на выбранное укрытие.',key:'T рядом с укрытием'},
    {title:'Мои места',touch:'Открой карту → Места. Сохрани до пяти личных точек здесь или на карте; значок карандаша меняет название. Выбери сохранённое место для навигации. Само сохранение точки не меняет текущую метку.',key:'M → Места'},
    {title:'Мой след',touch:'Открой карту → След → Записать. Фиолетовая линия покажет последние точки твоего пути. Запись можно приостановить, скрыть или очистить. «Весь след» покажет все сохранённые точки; длина приблизительная, переносы не учитываются. Запись не сохраняется после выхода.',key:'M → След'},
    {title:'Карта',touch:'Миникарта или «Карта» в паузе. Фиолетовые метки — духи. В списке целей можно показать ближайшие в текущем регионе первыми, с расстоянием по прямой или до врат. Категории карты запоминаются; «Чистая» скрывает их, а личные точки и путь остаются. Своя метка и постоянная цель сохраняются при перезапуске; духи и временные цели — нет.',key:'M'},
    {title:'Журнал заданий',touch:'Открой «Журнал заданий» в меню паузы.',key:'J'},
    {title:'Пауза',touch:'Значок настроек; «Продолжить» возвращает в игру.',key:'Escape'},
  ]},
] as const;
export function ControlHelp({height,onClose,rite=false}:{height:number;onClose:()=>void;rite?:boolean}){
  const [section,setSection]=useState(0);
  // This is a local page selection, independent of formation, save and active
  // actor. Opening the panel anew starts from the currently controlled hero.
  const [combatHero,setCombatHero]=useState(()=>initialCombatHelpHero(rite));
  const rows=section===1?combatHelpRows(combatHero):sections[section].rows;
  return <View testID="controls-help-panel" accessibilityLabel="Справка по управлению" style={[styles.card,{maxHeight:Math.max(190,height-18)}]}>
    <View style={styles.header}><View style={{flex:1}}><Text style={styles.title}>Управление</Text><Text style={styles.note}>Игра на паузе</Text></View>
      <WorldActionPressable testID="controls-help-close" accessibilityRole="button" accessibilityLabel="Закрыть справку" style={styles.close} onAction={onClose}><Text style={styles.closeLabel}>Назад</Text></WorldActionPressable>
    </View>
    <View style={styles.tabs}>{sections.map((s,i)=><Pressable key={s.id} testID={'controls-help-'+s.id} accessibilityRole="button" accessibilityState={{selected:section===i}} onPress={()=>setSection(i)} style={[styles.tab,section===i&&styles.selected]}><Text numberOfLines={1} style={[styles.tabText,section===i&&styles.selectedText]}>{s.title}</Text></Pressable>)}</View>
    {section===1?<View style={styles.heroHelp} testID="controls-help-heroes">
      <Text style={styles.heroHelpNote}>Только справка · герой не меняется</Text>
      <View style={styles.tabs}>{COMBAT_HELP_HEROES.map(hero=><WorldActionPressable key={hero.id} testID={'controls-help-hero-'+hero.id} accessibilityRole="button" accessibilityLabel={'Боевые приёмы: '+hero.label} accessibilityState={{selected:combatHero===hero.id}} aria-pressed={combatHero===hero.id} onAction={()=>setCombatHero(hero.id)} style={[styles.tab,combatHero===hero.id&&styles.selected]}><Text numberOfLines={1} style={[styles.tabText,combatHero===hero.id&&styles.selectedText]}>{hero.label}</Text></WorldActionPressable>)}</View>
    </View>:null}
    <ScrollView key={section===1?'combat-'+combatHero:section} testID="controls-help-rows" style={styles.scroll} contentContainerStyle={styles.rows} nestedScrollEnabled keyboardShouldPersistTaps="handled">
      {rows.map(row=><View key={row.title} style={styles.row}><Text style={styles.rowTitle}>{row.title}</Text><Text style={styles.rowText}>{row.touch}</Text>{Platform.OS==='web'?<Text style={styles.keyText}>{row.key}</Text>:null}</View>)}
    </ScrollView>
  </View>;
}
const styles=StyleSheet.create({
  card:{width:'94%',maxWidth:550,flexShrink:1,borderRadius:18,padding:10,gap:8,backgroundColor:'#153351fa',borderWidth:1,borderColor:'#b9e8e1'},
  header:{flexDirection:'row',alignItems:'center',gap:10},
  title:{fontSize:21,fontWeight:'800',color:'#fff6da'},note:{fontSize:11,color:'#bedbe5'},close:{borderRadius:10,backgroundColor:'#ffe4a8',paddingHorizontal:14,paddingVertical:9},closeLabel:{fontSize:12,color:'#183451',fontWeight:'800'},
  tabs:{flexDirection:'row',gap:5},tab:{flex:1,minHeight:32,minWidth:0,borderRadius:8,borderWidth:1,borderColor:'#83b5c466',backgroundColor:'#0b2840',alignItems:'center',justifyContent:'center',paddingHorizontal:4},tabText:{fontSize:12,color:'#bedbe5',fontWeight:'800'},selected:{backgroundColor:'#a5e8df',borderColor:'#baf6eb'},selectedText:{color:'#123d4c'},
  heroHelp:{gap:3},heroHelpNote:{fontSize:10,color:'#bedbe5'},
  scroll:{flexShrink:1},rows:{gap:5,paddingBottom:3},row:{backgroundColor:'#0b2840',borderRadius:8,paddingHorizontal:9,paddingVertical:6,gap:2},rowTitle:{fontSize:12,color:'#fff6da',fontWeight:'800'},rowText:{fontSize:11,color:'#d7fff4',lineHeight:14},keyText:{fontSize:11,color:'#ffdb92',fontWeight:'700'},
});
