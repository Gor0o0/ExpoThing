import {useEffect,useState} from 'react';
import {BackHandler,Platform,Pressable,ScrollView,StyleSheet,Text,View,useWindowDimensions} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Gem} from './art';
import {SoloSession,slotSummary,type SoloSlotId,type SlotView,type SoloSlotStore} from './solo-slots';
import {readQuality,saveQuality} from './quality-preference';
import {readCameraInversion,readCameraSensitivity,saveCameraInversion,saveCameraSensitivity,readCameraVertical,saveCameraVertical} from './camera-preference';
import {CAMERA_SENSITIVITY_LABEL,nextCameraSensitivity,CAMERA_VERTICAL_LABEL,nextCameraVertical} from './camera-input';
import {readGliderControl,saveGliderControl} from './glider-preference';
import {GLIDER_CONTROL_LABEL,nextGliderControl} from './glider-control';
import {readWallRunControl,saveWallRunControl} from './wall-run-preference';
import {WALL_RUN_CONTROL_LABEL,nextWallRunControl} from './wall-run-control';
import {readTouchSprint,saveTouchSprint} from './touch-sprint-preference';
import {TOUCH_SPRINT_LABEL,nextTouchSprint} from './touch-sprint';
import {readTouchStickOrigin,saveTouchStickOrigin} from './touch-stick-preference';
import {TOUCH_STICK_ORIGIN_LABEL,nextTouchStickOrigin} from './touch-stick-origin';
import {readObjectiveHud,saveObjectiveHud} from './objective-hud-preference';
import {readSoundLevel,saveSoundLevel} from './sound-preference';
import {menuBackCommand} from './keyboard-ui-activation';

type Screen='home'|'solo'|'settings'|'exit';
const menuDate=(time:number)=>new Date(time).toLocaleString('ru-RU',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'});
function MenuButton({id,title,sub,action,disabled=false,danger=false,secondary=false,slotAction=false,compact=false}:{id:string;title:string;sub?:string;action:()=>void;disabled?:boolean;danger?:boolean;secondary?:boolean;slotAction?:boolean;compact?:boolean}){
  return <Pressable testID={id} accessibilityRole="button" accessibilityLabel={title} accessibilityState={{disabled}} disabled={disabled} onPress={action} style={({pressed})=>[styles.button,secondary&&styles.secondary,danger&&styles.danger,slotAction&&styles.slotAction,slotAction&&compact&&styles.slotActionCompact,disabled&&styles.disabled,pressed&&styles.pressed]}>
    <Text style={[styles.buttonLabel,danger&&styles.dangerLabel]}>{title}</Text>{sub?<Text style={styles.detail}>{sub}</Text>:null}
  </Pressable>;
}
function GameSettings(){
  const [quality,setQuality]=useState(readQuality),[inverted,setInverted]=useState(readCameraInversion),[sensitivity,setSensitivity]=useState(readCameraSensitivity),[vertical,setVertical]=useState(readCameraVertical),[glider,setGlider]=useState(readGliderControl),[wallRun,setWallRun]=useState(readWallRunControl),[touchSprint,setTouchSprint]=useState(readTouchSprint),[stickOrigin,setStickOrigin]=useState(readTouchStickOrigin),[objectives,setObjectives]=useState(readObjectiveHud),[audio,setAudio]=useState(readSoundLevel);
  return <View style={styles.settings}>
    <MenuButton id="main-setting-quality" title={'Графика · '+(quality==='high'?'Высокое':'Сбаланс.')} action={()=>{const v=quality==='high'?'balanced':'high';setQuality(v);saveQuality(v);}}/>
    <MenuButton id="main-setting-invert" title={'Инверсия X · '+(inverted?'ВКЛ':'ВЫКЛ')} action={()=>{setInverted(!inverted);saveCameraInversion(!inverted);}}/>
    <MenuButton id="main-setting-vertical" title={'Инверсия Y · '+CAMERA_VERTICAL_LABEL[vertical]} action={()=>{const v=nextCameraVertical(vertical);setVertical(v);saveCameraVertical(v);}}/>
    <MenuButton id="main-setting-sensitivity" title={'Чувств. камеры · '+CAMERA_SENSITIVITY_LABEL[sensitivity]} action={()=>{const v=nextCameraSensitivity(sensitivity);setSensitivity(v);saveCameraSensitivity(v);}}/>
    <MenuButton id="main-setting-glider" title={'Планер · '+GLIDER_CONTROL_LABEL[glider]} action={()=>{const v=nextGliderControl(glider);setGlider(v);saveGliderControl(v);}}/>
    <MenuButton id="main-setting-wall-run" title={'Бег по стене · '+WALL_RUN_CONTROL_LABEL[wallRun]} action={()=>{const v=nextWallRunControl(wallRun);setWallRun(v);saveWallRunControl(v);}}/>
    <MenuButton id="main-setting-touch-sprint" title={'Бег джойстиком · '+TOUCH_SPRINT_LABEL[touchSprint]} action={()=>{const v=nextTouchSprint(touchSprint);setTouchSprint(v);saveTouchSprint(v);}}/>
    <MenuButton id="main-setting-stick-origin" title={'Джойстик · '+TOUCH_STICK_ORIGIN_LABEL[stickOrigin]} action={()=>{const v=nextTouchStickOrigin(stickOrigin);setStickOrigin(v);saveTouchStickOrigin(v);}}/>
    <MenuButton id="main-setting-objectives" title={'Цели на экране · '+(objectives?'ВКЛ':'ВЫКЛ')} action={()=>{setObjectives(!objectives);saveObjectiveHud(!objectives);}}/>
    <MenuButton id="main-setting-sound" title={'Эффекты · '+Math.round(audio*100)+'%'} action={()=>{const v=audio===1?.5:audio===.5?0:1;setAudio(v);saveSoundLevel(v);}}/>
  </View>;
}
export function MainMenu({store,onPlay,onCoop}:{store:SoloSlotStore;onPlay:(session:SoloSession)=>void;onCoop:()=>void}){
  const [screen,setScreen]=useState<Screen>('home'),[slots,setSlots]=useState<SlotView[]>([]),[removeId,setRemoveId]=useState<SoloSlotId|null>(null),[error,setError]=useState('');
  const {width,height}=useWindowDimensions(),safe=useSafeAreaInsets();
  const compact=height<390,columns=width>=580;
  const back=()=>{if(removeId){setRemoveId(null);return;}setScreen('home');setError('');};
  useEffect(()=>{
    const goBack=()=>{if(removeId||screen!=='home'){setRemoveId(null);setScreen(removeId?screen:'home');setError('');return true;}return false;};
    const native=Platform.OS==='android'?BackHandler.addEventListener('hardwareBackPress',goBack):null;
    const key=(e:KeyboardEvent)=>{const command=menuBackCommand(e.code,e.repeat,removeId!==null||screen!=='home');if(command==='ignore')return;e.preventDefault();if(command==='back')goBack();};
    if(Platform.OS==='web')window.addEventListener('keydown',key);
    return ()=>{native?.remove();if(Platform.OS==='web')window.removeEventListener('keydown',key);};
  },[screen,removeId]);
  const open=(s:Screen)=>{setScreen(s);setError('');if(s==='solo')setSlots(store.list());};
  const select=(slot:SlotView)=>{
    let view=slot.status==='empty'?store.create(slot.id):slot;
    if(!view||view.status==='damaged'||!view.record?.payload){setError('Не удалось открыть сохранение. Данные не изменены.');setSlots(store.list());return;}
    // Attempt the migration one more time before opening the retained legacy
    // backup. If it cannot be saved, the game keeps changes in memory.
    if(view.status==='legacy')view=store.inspect(view.id);
    if(!view.record?.payload){setError('Не удалось открыть сохранение.');return;}
    onPlay(new SoloSession(store,view));
  };
  const remove=()=>{if(removeId===null)return;if(!store.remove(removeId,true))setError('Не удалось удалить сохранение. Данные не изменены.');else setError('');setRemoveId(null);setSlots(store.list());};
  return <View testID="main-menu" style={[styles.root,{paddingTop:safe.top+8,paddingBottom:safe.bottom+8,paddingLeft:safe.left+12,paddingRight:safe.right+12}]}>
    <View pointerEvents="none" style={styles.sun}/><View pointerEvents="none" style={styles.horizon}/><View pointerEvents="none" style={styles.land}/>
    <ScrollView contentContainerStyle={[styles.scroll,compact&&{paddingVertical:6}]} keyboardShouldPersistTaps="handled">
      <View style={[styles.panel,columns&&{maxWidth:760},compact&&{padding:10,gap:6},columns&&compact&&{width:Math.min(600,width-safe.left-safe.right-24)}]}>
        <View style={styles.header}><View style={styles.titleGroup}><Gem/><View><Text style={styles.kicker}>ВЕТЕР · ПУТЕШЕСТВИЕ</Text><Text style={[styles.title,compact&&{fontSize:25}]}>Остров ветров</Text></View></View>{screen!=='home'?<MenuButton id="main-back" title="‹ Назад" secondary action={back}/>:null}</View>
        {removeId!==null?<View testID="slot-delete-confirmation" style={styles.section}>
          <Text style={styles.heading}>Удалить сохранение {removeId}?</Text><Text style={styles.body}>Этот мир и его прогресс будут удалены из списка. Остальные слоты и общие настройки останутся. Отменить удаление нельзя.</Text>
          <View style={styles.row}><MenuButton id="slot-delete-cancel" title="Отмена" action={()=>setRemoveId(null)}/><MenuButton id="slot-delete-confirm" title="Удалить" danger action={remove}/></View>
        </View>:screen==='home'?<View testID="main-home" style={styles.section}>
          <Text style={styles.subtitle}>Выбери своё приключение.</Text>
          <View style={[styles.homeGrid,columns&&styles.homeGridWide]}>
            <MenuButton id="main-solo" title="Одиночная игра" sub="Сохранённые миры" action={()=>open('solo')}/>
            <MenuButton id="main-coop" title="Кооператив" sub="Локальная тренировка" action={onCoop}/>
            <MenuButton id="main-settings" title="Настройки" sub="Графика, звук, управление" action={()=>open('settings')}/>
            <MenuButton id="main-exit" title="Выход" action={()=>open('exit')}/>
          </View>
        </View>:screen==='solo'?<View testID="solo-slot-list" style={[styles.section,compact&&{gap:5}]}>
          <Text style={styles.heading}>Одиночная игра</Text><Text style={styles.subtitle}>Три независимых мира. Монеты, задания и команда хранятся отдельно.</Text>
          <View style={[styles.slotGrid,columns&&styles.slotGridWide]}>
            {slots.map(slot=>{const s=slotSummary(slot),damaged=slot.status==='damaged';return <View key={slot.id} testID={'solo-slot-'+slot.id} style={[styles.slot,compact&&styles.slotCompact]}>
              <Text style={styles.slotTitle}>Сохранение {slot.id}</Text>
              {s?<><Text style={styles.progress}>Кристаллы {s.main}/3 · ◉ {s.coins}</Text><Text style={styles.detail}>{s.unlocked?'Главное святилище открыто':'Путь к святилищу'}</Text><Text style={styles.date}>{s.imported?'Из прежней версии · ':''}Обновлено: {menuDate(s.updatedAt)}</Text></>:<Text style={styles.body}>{damaged?'Невозможно прочитать данные':'Свободный слот'}</Text>}
              {slot.status==='legacy'||slot.recovered?<Text style={styles.warning}>{slot.status==='legacy'?'Резервная копия: перенос пока не сохранён.':'Восстановлена предыдущая запись.'}</Text>:null}
              <View style={styles.slotActions}><MenuButton slotAction compact={compact} id={'solo-slot-play-'+slot.id} title={damaged?'Недоступно':s?'Продолжить':'Новый мир'} disabled={damaged} action={()=>select(slot)}/>
              {slot.status!=='empty'?<MenuButton slotAction compact={compact} id={'solo-slot-delete-'+slot.id} title="Удалить" danger secondary action={()=>{setRemoveId(slot.id);setError('');}}/>:null}</View>
            </View>;})}
          </View>
        </View>:screen==='settings'?<View testID="main-settings-panel" style={styles.section}><Text style={styles.heading}>Настройки</Text><Text style={styles.subtitle}>Общие для всех миров.</Text><GameSettings/></View>:<View testID="main-exit-confirmation" style={styles.section}><Text style={styles.heading}>Выйти из игры?</Text><Text style={styles.body}>{Platform.OS==='android'?'Приложение закроется. Сохранённые миры останутся.':'Браузер не позволяет приложению закрывать открытую вручную вкладку. Можешь закрыть её самостоятельно.'}</Text><View style={styles.row}><MenuButton id="main-exit-cancel" title="Назад" action={back}/>{Platform.OS==='android'?<MenuButton id="main-exit-confirm" title="Выйти" danger action={()=>BackHandler.exitApp()}/>:null}</View></View>}
        {error?<Text testID="main-menu-error" style={styles.warning}>{error}</Text>:null}
      </View>
    </ScrollView>
  </View>;
}
const styles=StyleSheet.create({
 root:{flex:1,backgroundColor:'#244e64',overflow:'hidden'},
 sun:{position:'absolute',right:'12%',top:'8%',width:142,height:142,borderRadius:71,backgroundColor:'#f6ddac',opacity:.36},
 horizon:{position:'absolute',width:'120%',height:'60%',bottom:'-14%',left:'-10%',borderTopLeftRadius:250,borderTopRightRadius:250,backgroundColor:'#518d91',transform:[{rotate:'-7deg'}]},
 land:{position:'absolute',width:'122%',height:'38%',bottom:'-17%',left:'-12%',borderTopLeftRadius:210,borderTopRightRadius:170,backgroundColor:'#183f42',transform:[{rotate:'5deg'}]},
 scroll:{flexGrow:1,justifyContent:'center',alignItems:'center',paddingVertical:12},
 panel:{width:'100%',maxWidth:500,borderRadius:18,backgroundColor:'#153643ed',borderWidth:1,borderColor:'#9bc2b5',padding:18,gap:12},
 header:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:12},
 titleGroup:{flexDirection:'row',alignItems:'center',gap:10,flexShrink:1},
 kicker:{fontSize:9,color:'#a0c8bd',fontWeight:'900',letterSpacing:2},
 title:{fontSize:30,fontWeight:'900',color:'#f9edc9'},
 subtitle:{fontSize:12,color:'#bedad4'},heading:{fontSize:20,color:'#f9edc9',fontWeight:'900'},
 body:{fontSize:12,color:'#ddede6',lineHeight:17},section:{gap:8},
 homeGrid:{gap:7},homeGridWide:{flexDirection:'row',flexWrap:'wrap'},
 button:{flexGrow:1,flexShrink:1,alignItems:'center',justifyContent:'center',paddingVertical:9,paddingHorizontal:12,borderRadius:10,backgroundColor:'#23616a',borderColor:'#84bdb3',borderWidth:1,gap:3,minWidth:110},
 secondary:{flexGrow:0,paddingVertical:6,minWidth:64,backgroundColor:'#203f4b',borderColor:'#648a8b'},
 danger:{backgroundColor:'#3c4652',borderColor:'#ae8281'},dangerLabel:{color:'#fed5ca'},
 buttonLabel:{fontSize:13,fontWeight:'900',color:'#f3f5dc',textAlign:'center'},detail:{fontSize:10,color:'#a6c8c7',lineHeight:13,textAlign:'center'},
 disabled:{opacity:.45},pressed:{opacity:.74},
 row:{flexDirection:'row',gap:8},settings:{flexDirection:'row',flexWrap:'wrap',gap:7},
 slotGrid:{gap:8},slotGridWide:{flexDirection:'row'},slot:{flex:1,gap:6,borderRadius:12,padding:10,backgroundColor:'#244955',borderColor:'#608985',borderWidth:1},
 slotCompact:{padding:7,gap:4},slotActions:{marginTop:'auto',gap:5},slotAction:{flexGrow:0,flexShrink:0,minWidth:0},slotActionCompact:{paddingVertical:6,paddingHorizontal:6},
 slotTitle:{fontSize:14,fontWeight:'900',color:'#f7eed4',textAlign:'center'},progress:{fontSize:13,fontWeight:'800',color:'#ffe5a0',textAlign:'center'},date:{fontSize:10,color:'#cde2d9',textAlign:'center'},warning:{fontSize:11,color:'#ffcaad',textAlign:'center'},
});
