extends Control
# Logical canvas 960 x 480, expanded to the real aspect ratio.
const INK=Color("102136")
const PANEL=Color("0c2435f1")
const BLUE=Color("1c4458")
const FAINT=Color("80bec755")
const MILK=Color("fffae9")
const GOLD=Color("ffdb8c")
const SEA=Color("6fefd3")
const SILVER=Color("bed6dc")
const BUTTON=Color("0d2539bf")
const RITES=[Color("ff9289"),Color("ffdc74"),Color("80dafe")]
var ip=LineEdit.new()
var pin_field=LineEdit.new()
var game
var zones=[]
var journal_index=0
var hint=false
var fm
var w=960.0
var h=480.0
var layers=[true,true,true,true]
var local_land=[]
var local_trails=[]
var local_origin=Vector2.INF
var coast=JSON.parse_string(FileAccess.get_file_as_string("res://coast.wind"))
var map_center:Vector2
var scale_map:float
var zoom=1.0
var middle=Vector2(-10,0)
var cursor=Vector2.ZERO
var pan=Vector2.ZERO
var map_pressed=Vector2.ZERO
var map_offset=Vector2.ZERO
var map_moved=false
var map_bounds=Rect2()
var help_page=0
var net_choice=0
func _ready():
 for entry in [ip,pin_field]:
  add_child(entry)
  entry.visible=false
  entry.size=Vector2(257,47)
  entry.virtual_keyboard_type=LineEdit.KEYBOARD_TYPE_NUMBER if entry==pin_field else LineEdit.KEYBOARD_TYPE_NUMBER_DECIMAL
  entry.max_length=6 if entry==pin_field else 15
  entry.placeholder_text="Код комнаты" if entry==pin_field else "192.168.1.2"
 fm=ThemeDB.fallback_font
 mouse_filter=Control.MOUSE_FILTER_IGNORE
func changed():
 local_origin=Vector2.INF
 hint=false
 ip.visible=game.page=="network"
 pin_field.visible=ip.visible
 zones.clear()
 queue_redraw()
func hit(p):
 for i in range(zones.size()-1,-1,-1):
  var z=zones[i]
  if z[1] is Rect2:
   if z[1].has_point(p):return z[0]
  elif z[1].distance_to(p)<z[2]:return z[0]
 return ""
func label(value,x,y,fs=16,col=MILK,alignment=0,width=-1,shadow=false):
 var p=Vector2(x,y)
 var s=str(value)
 if alignment:p.x-=fm.get_string_size(s,0,-1,fs).x*(.5 if alignment==1 else 1.0)
 if shadow:draw_string_outline(fm,p,s,0,width,fs,4,Color("081a2cc2"))
 draw_string(fm,p,s,0,width,fs,col)
func words(value,x,y,width,fs=15,col=SILVER):
 draw_multiline_string(fm,Vector2(x,y),value,HORIZONTAL_ALIGNMENT_LEFT,width,fs,5,col,TextServer.BREAK_MANDATORY|TextServer.BREAK_WORD_BOUND|TextServer.BREAK_ADAPTIVE)
func line(a,b,col=FAINT,thick=1.0):
 draw_line(a,b,col,thick,true)
func box(x,y,b,d,col=PANEL,edge=Color.TRANSPARENT,r=10):
 var s=StyleBoxFlat.new()
 s.bg_color=col
 s.set_corner_radius_all(r)
 if edge.a>0.0:
  s.set_border_width_all(1)
  s.border_color=edge
 draw_style_box(s,Rect2(x,y,b,d))
func diamond(p,r,col):
 draw_colored_polygon(PackedVector2Array([p+Vector2.UP*r,p+Vector2.RIGHT*r*.78,p+Vector2.DOWN*r,p+Vector2.LEFT*r*.78]),col)
func btn(id,title,x,y,b,d=40,active=false,fs=15):
 box(x,y,b,d,GOLD if active else Color("1b4054ee"),GOLD if active else FAINT,10)
 label(title,x+b*.5,y+d*.5+fs*.34,fs,INK if active else MILK,1,b-6)
 zones.append([id,Rect2(x,y,b,d)])
func round_btn(id,title,p,r=25,color=MILK,code=""):
 var down=game.held.has(id) or (id=="run" and game.manual_run)
 draw_circle(p,r,GOLD if down else BUTTON,true,-1,true)
 draw_arc(p,r-2,0,TAU,52,color,1.5,true)
 var tint=INK if down else color
 if id in ["attack","skill0","skill1","skill2","ult","jump","dash"]:
  var center=p+Vector2(0,-r*.16)
  var q=r/29.0
  draw_set_transform(center,0.0,Vector2(q,q))
  match id:
   "attack":
    if game.state.hero:
     for i in 4:
      var a=Vector2(0,-1).rotated(i*PI*.5)
      line(a*3,a*15,tint,2.7)
      diamond(a*11,3.4,tint)
     draw_arc(Vector2.ZERO,7,0,TAU,24,tint,1.4,true)
    else:
     draw_colored_polygon(PackedVector2Array([Vector2(-8,4),Vector2(6,-11),Vector2(14,-14),Vector2(11,-6),Vector2(-4,8)]),tint)
     line(Vector2(-13,0),Vector2(1,13),tint,2.4)
     line(Vector2(-13,13),Vector2(-6,6),tint,3.3)
   "jump":
    for side in [-1,1]:
     for j in 3:
      line(Vector2(side*(2+j*2),7-j*4),Vector2(side*(10+j*3),1-j*5),tint,3.0)
    diamond(Vector2(0,-5),5.5,tint)
   "dash":
    for j in 3:
     var y=(j-1)*6
     var x=9-absf(y)
     line(Vector2(-14+4*j,y),Vector2(x,y),tint,2.4)
     draw_arc(Vector2(x,y-3),3,-PI*.5,PI*.5,12,tint,2.3,true)
   "ult":
    for i in 5:
     var a=Vector2(0,-1).rotated(i*TAU/5)
     var b=a.rotated(.72)
     draw_colored_polygon(PackedVector2Array([a*3,a*16,b*9]),tint)
    diamond(Vector2.ZERO,3.7,tint)
   _:
    var count=3+int(id.right(1))
    for i in count:
     var a=Vector2.UP.rotated(i*TAU/count)
     var b=Vector2.UP.rotated((i+1)*TAU/count)
     line(a*13,b*13,tint,1.6)
     line(a*13,-a*5,tint,1.7)
     diamond(a*13,2.5,tint)
    diamond(Vector2.ZERO,5,tint)
  draw_set_transform(Vector2.ZERO)
  label(title,p.x,p.y+r*.66,13 if title.length()<6 else 11,tint,1,-1,true)
 else:label(title,p.x,p.y+5,14 if title.length()<=4 else 12,tint,1)
 if code!="":label(code,p.x,p.y-r+1,10,color,1,-1,true)
 zones.append([id,p,r+4])
func _draw():
 if not game or game.state.is_empty():return
 w=size.x
 h=size.y
 zones.clear()
 match game.page:
  "home":home()
  "":hud(game.state)
  "photo":
   if game.photo_visible:
    btn("resume","Выйти",20,18,135,44)
    btn("zoom_out","−",w*.5-105,h-68,54,46)
    btn("zoom_in","+",w*.5+51,h-68,54,46)
    label(str(game.LENSES[game.photo_index])+"×",w*.5,h-39,19,MILK,1,-1,true)
    label("Коснись, чтобы скрыть панель",w-22,45,15,MILK,2,-1,true)
   return
  _:
   draw_rect(Rect2(0,0,w,h),Color("07182793"))
   menu()
 if game.toast_left>0 and game.page in ["","home","network","party","map","journal"] and game.state.meta.stage<0 and game.state.phase!="finish":
  var b=fm.get_string_size(game.toast,0,-1,16).x+44
  var ty=h-63 if game.page=="" else h-39
  box((w-b)*.5,ty,b,36,INK,FAINT)
  label(game.toast,w*.5,ty+24,16,GOLD,1)
func home():
 var x=maxf(32,w*.045)
 var y=h*.5-194
 for i in 145:
  var t=i/144.0
  draw_rect(Rect2(floor(i*(x+399)/145),0,floor((i+1)*(x+399)/145)-floor(i*(x+399)/145),h),Color(.026,.107,.17,.97*(1-smoothstep(.32,1,t))))
 diamond(Vector2(x+7,y+5),7,GOLD)
 line(Vector2(x+18,y+5),Vector2(x+46,y+5),GOLD)
 label("В Е Т Р О Л Е С Ь Е",x+56,y+10,13,GOLD)
 label("Остров",x,y+73,55,MILK)
 label("ветров",x,y+124,55,MILK)
 label("Приключение в архипелаге",x+2,y+157,17,SILVER)
 var s=game.slot()
 btn("play","В путь" if s.is_empty() else "Продолжить",x,y+196,258,50,true,19)
 btn("party","Выбрать героя",x,y+255,258,42)
 btn("slots","Мир "+str(game.config.slot+1),x,y+306,124)
 btn("settings","Настройки",x+134,y+306,124)
 btn("help","Помощь",x,y+355,124,38)
 btn("network","Вдвоём",x+134,y+355,124,38)
 label("GODOT   /   0.2.0",w-24,h-18,11,MILK,2,-1,true)
func hud(s):
 if game.room:
  var net=s.get("net",{})
  if not net.get("connected") or game.room.reconnect:
   box(w*.5-146,h*.5-32,292,85)
   label("Соединение…",w*.5,h*.5,18,GOLD,1)
   btn("home","Выйти",w*.5-67,h*.5+7,134,38)
   return
  if not net.other or not net.other.connected:
   box(w*.5-141,9,282,56,BUTTON)
   label(game.room.endpoint+"   ·   "+game.room.code,w*.5,32,16,GOLD,1)
   label("Ждём напарника",w*.5,52,13,MILK,1)
  elif net.foe.hp>0:
   label("Дух   %d / 6"%net.foe.hp,w*.5,86,16,GOLD,1,-1,true)
  else:
   label("Ветер   ·   роторы %d / 2"%net.rotors.filter(func(o):return o!=null).size() if net.rotors else "Тренировка",w*.5,32,15,GOLD,1,-1,true)
  if net.other:label("Напарник   %d / 5"%net.other.hp,19,93,15,SEA,0,-1,true)
 var locked=s.meta.stage>=0 or s.phase=="finish"
 if locked:
  if s.meta.fx.cinema>.01:
   var d=s.meta.fx.cinema*h*.083
   draw_rect(Rect2(0,0,w,d),Color.BLACK)
   draw_rect(Rect2(0,h-d,w,d),Color.BLACK)
  return
 var hero="Юки" if s.hero else "Лисса"
 box(16,14,183,53,BUTTON,FAINT,13)
 label(hero,29,36,17,MILK)
 label(str(int(s.coins))+"  ◉",185,35,15,GOLD,2)
 for i in 5:
  box(29+i*32,45,28,7,Color("10212f"),Color.TRANSPARENT,3)
  var portion=clampf(s.hp-i,0,1)
  if portion>0:box(29+i*32,45,portion*28,7,Color("ff9383"),Color.TRANSPARENT,3)
 for i in 3:diamond(Vector2(34+i*19,63),6,GOLD if s.charge>i else BLUE)
 if s.hero:label("Молитва  "+str(int(s.gauge))+"/4",190,64,11,SEA,2,-1,true)
 if not game.room and game.info.get("party",{}).get("members",[]).size()==2:round_btn("swap","Юки" if not s.hero else "Лисса",Vector2(229,40),24,GOLD,"E")
 round_btn("journal","Карта" if game.room else "Цели",Vector2(286,40),23,MILK,"J")
 round_btn("pause","II",Vector2(w-32,33),21)
 minimap(s,Vector2(w-119,74))
 if game.config.goals and not game.room:
  label("Святилище ветра   "+("готово" if s.complete else str(int(s.count))+" / 3"),20,96,15,MILK,0,-1,true)
  label(game.info.get("region","")+"   ·   ◆ %d / 23"%s.gems,20,115,13,GOLD,0,-1,true)
 if s.st<100:
  box(w*.5-79,h-31,158,8,BUTTON)
  box(w*.5-78,h-30,156*s.st*.01,6,SEA)
 if s.trial or s.battle or s.cache>0:
  var description="Кольца  %d    ·    %d с"%s.trial if s.trial else ("Волна  %d    ·    осталось %d"%s.battle if s.battle else "Поток   %d с"%s.cache)
  label(description,w*.5,40,17,GOLD,1,-1,true)
 if game.waypoint.size()==2:
  var offset=vec(game.waypoint)-Vector2(s.x,s.z)
  var angle=wrapf(offset.angle()+PI*.5-s.yaw,-PI,PI)
  if game.guidance.get("throughGate",false):angle=wrapf(deg_to_rad(game.guidance.angle),-PI,PI)
  var cx=w*.5+clampf(angle,-1,1)*w*.18
  diamond(Vector2(cx,63),7,GOLD)
  label(("Врата   ·   %d м"%game.guidance.distance) if game.guidance.get("throughGate",false) else str(roundi(offset.length()))+" м",cx,84,13,GOLD,1,-1,true)
 var c=game.stick_base if game.owners.values().has("stick") else Vector2(103,h-101)
 draw_circle(c,59,Color("10273a41"))
 draw_arc(c,55,0,TAU,64,Color("ffffff96"),1.5,true)
 draw_circle(c+game.stick*43,22,Color("fffaf095"),true,-1,true)
 round_btn("run","Бег",Vector2(193,h-67),24,SEA,"Shift")
 if not game.room:round_btn("parkour","Трюк",Vector2(48,h-187),23,MILK,"Z")
 round_btn("attack","Ответ" if s.counter else "Удар",Vector2(w-98,h-91),40,MILK,"F")
 round_btn("jump","Крылья" if s.glide else ("Стена" if s.wall else "Прыжок"),Vector2(w-39,h-151),29,MILK,"Space")
 round_btn("dash","Молитва" if s.gauge>=4 and s.hero else "Рывок",Vector2(w-46,h-36),28,SEA,"Q")
 var domain=s.phase=="domain"
 var prayer=s.phase=="prayer"
 var ends=domain and s.picks.size()>0 and not game.room
 if not game.room or s.hero:round_btn("ult","Клятва" if ends else ("Область" if s.hero else "Разрез"),Vector2(w-114,h-188),32,GOLD if s.charge==3 or ends else SILVER,"R")
 if s.hero:
  for i in 3:
   var t=["Луч","Перо","Поле"][i]
   if not domain and not prayer and s.cool[i]>.01:t="%.1f"%s.cool[i]
   round_btn("skill"+str(i),t,Vector2(w-196-62*i,h-53),28,RITES[i],str(i+1))
  if domain or prayer:
   var title=("Клятва   ·   %d урона   ·   %.1f м"%[3+s.picks.size(),7+1.9*s.picks.size()] if ends else "Выбери до трёх навыков") if domain else "Два навыка для молитвы"
   box(w*.5-154,12,308,61,BUTTON,FAINT)
   label(title,w*.5,35,16,GOLD,1)
   for i in (3 if domain else 2):
    diamond(Vector2(w*.5-25+i*25,54),9,RITES[int(s.picks[i])] if s.picks.size()>i else SILVER)
   label("%.1f"%maxf(s.until,0),w*.5+127,58,14,MILK,2)
 else:
  round_btn("skill0","Печать" if s.seal<.01 else "%.1f"%s.seal,Vector2(w-181,h-59),30,SEA,"C")
  round_btn("skill1","Натиск",Vector2(w-203,h-129),28,GOLD,"V")
 if s.action:
  btn("use","T   ·   "+s.action,w*.5-121,h-115,242,42,true)
 if s.sign:
  box(w*.5-205,70,410,115,PANEL,FAINT)
  label(s.sign.title,w*.5,98,17,GOLD,1)
  words(s.sign.text,w*.5-187,125,374)
 if s.wallHint:label("Прыжок к стене   ·   повторный прыжок для отталкивания",w*.5,h-24,14,GOLD,1,-1,true)
func vec(v):return Vector2(v[0],v[1])
func minimap(s,p):
 draw_circle(p,59,Color("143e49d8"),true,-1,true)
 var where=Vector2(s.x,s.z)
 if local_origin.distance_to(where)>.28:
  local_land.clear()
  local_trails.clear()
  local_origin=where
  var rim=PackedVector2Array()
  for i in 44:rim.append(p+Vector2.from_angle(i*TAU/44.0)*56)
  map_center=p
  middle=where
  scale_map=1.52
  for r in coast.regions:
   for polygon in Geometry2D.intersect_polygons(poly(r[2]),rim):
    if polygon.size()>=3 and Geometry2D.triangulate_polygon(polygon).size()>0:local_land.append(polygon)
   for path in r[3]:local_trails.append_array(Geometry2D.intersect_polyline_with_polygon(poly(path),rim))
  for path in coast.paths:local_trails.append_array(Geometry2D.intersect_polyline_with_polygon(poly(path),rim))
 for shape in local_land:draw_colored_polygon(shape,Color("486f58d0"))
 for trail in local_trails:
  if trail.size()>1:draw_polyline(trail,Color("fad794a0"),1.45,true)
 draw_arc(p,58,0,TAU,68,GOLD,1.4,true)
 label("С",p.x,p.y-48,11,MILK,1,-1,true)
 zones.append(["map",p,62])
 for m in game.info.get("markers",[]):
  if m.state=="done":continue
  var d=Vector2(m.x-s.x,m.z-s.z)*1.52
  if d.length()<50:diamond(p+d,3.7,marker_color(m))
 if game.waypoint.size()==2:diamond(p+((vec(game.waypoint)-Vector2(s.x,s.z))*1.52).limit_length(51),6,GOLD)
 arrow(p,s.yaw)
func arrow(p,yaw):
 var pts=PackedVector2Array()
 for d in [Vector2(0,-10),Vector2(7,8),Vector2(0,5),Vector2(-7,8)]:pts.append(p+d.rotated(yaw))
 draw_colored_polygon(pts,MILK)
func marker_color(m):
 if m.state=="done":return Color("5f827e")
 return [GOLD,SEA,Color("71bdff"),Color("fc8686")][["objectives","npc","crystals","spirits"].find(m.category)]
func menu():
 var c=w*.5
 var x=c-342
 var y=h*.5-214
 box(x,y,684,428,PANEL,FAINT,19)
 var pages={"slots":"Сохранённые миры","pause":"Привал","settings":"Настройки","help":"Управление","party":"Отряд","confirm":"Сбросить выбранный мир?","journal":"Журнал","map":"Архипелаг","network":"Сетевая игра"}
 label(pages.get(game.page,""),x+28,y+46,25,MILK)
 btn("back","Назад",x+563,y+16,98,37)
 line(Vector2(x+25,y+66),Vector2(x+658,y+66))
 var cfg=game.config
 match game.page:
  "network":
   label("Создать комнату",x+32,y+112,20,GOLD)
   label("Присоединиться",x+362,y+112,20,GOLD)
   words("Подключите оба устройства к одной доверенной сети Wi-Fi.",x+32,y+151,280)
   btn("host","Новая тренировка",x+32,y+227,270,44,true)
   if FileAccess.file_exists("user://training-room-v1.json"):btn("host_resume","Продолжить тренировку",x+32,y+283,270)
   ip.position=Vector2(x+362,y+138)
   pin_field.position=Vector2(x+362,y+202)
   btn("join","Войти",x+362,y+278,257,44,true)
   words("Хозяин играет за Лиссу, гость за Юки. Общие испытания и роторы не влияют на одиночный мир.",x+32,y+367,603,15)
  "pause":
   if game.room:
    label(game.room.endpoint+"     ·     "+game.room.code,x+32,y+100,18,GOLD)
    var keys=["resume","map","signal0","signal1","signal2","signal3","ping","practice","change","returnVillage"]
    var names=["Продолжить","Карта","Готов","Подожди","Помоги","Сюда","Метка здесь","Спарринг","Сменить героя","В деревню"]
    for i in keys.size():btn(keys[i],names[i],x+30+(i%2)*319,y+118+int(i/2)*48,303,40,i==0)
    btn("home","Покинуть комнату",x+30,y+366,622)
    return
   for i in 6:btn(["resume","map","journal","settings","photo","help"][i],["Продолжить","Карта","Журнал","Настройки","Фоторежим","Управление"][i],x+26+i%2*321,y+89+int(i/2)*59,311,47,i==0,17)
   btn("party","Отряд",x+26,y+267,308)
   if game.state.trial or game.state.battle:btn("cancel","Прервать испытание",x+343,y+267,315)
   elif not game.state.blocked:btn("return","Вернуться в деревню",x+343,y+267,315)
   btn("home","Сохранить и выйти в меню",x+26,y+347,632,50)
  "slots":
   for i in 3:
    var s=cfg.slots[i]
    var title="Мир %d     ·     "%(i+1)+("Свободно" if s.is_empty() else "%d / 3 кристаллов     ·     %d монет"%[s.count,s.coins])
    btn("slot"+str(i),title,x+28,y+87+67*i,627,53,cfg.slot==i,17)
   if not game.slot().is_empty():btn("reset_slot","Очистить выбранный мир",x+28,y+336,627)
  "confirm":
   words("В этом мире будут потеряны все достижения. Остальные миры сохранятся.",x+30,y+125,605,18)
   btn("erase","Сбросить",x+30,y+290,300)
   btn("back","Отмена",x+352,y+290,300,40,true)
  "party":
   label("Кто поведёт отряд?",x+30,y+111,19,GOLD)
   for i in 2:
    var left=x+30+i*320
    box(left,y+137,303,201,BLUE,FAINT)
    diamond(Vector2(left+39,y+170),13,GOLD if not i else SEA)
    label(["Лисса","Юки"][i],left+68,y+179,24,MILK)
    words(["Меч и ветер. Серия ударов, рывок, печать и разрыв пространства.","Кристаллы и свет. Три знака, Молитва, Область и Клятва."][i],left+21,y+213,263,16)
    if game.started:
     var party=game.info.party
     var member=party.members.has(float(i))
     btn("remove"+str(i),"Убрать" if member else "Добавить",left+12,y+280,126,42)
     if member:btn("lead"+str(i),"Ведущий" if party.active==i else "Назначить",left+145,y+280,146,42,party.active==i)
    else:btn(["lissa","yuki"][i],"Начать путь",left+21,y+280,260,42,true)
   label("Менять состав можно в покое, вне боя." if game.started and game.state.partyLock else "Касание имени или клавиша E меняет героя в пути.",c,y+382,16,SILVER,1)
  "settings":
   var keys=["balanced","sound","sprint","glider","wall","invert","sensitivity","goals"]
   var values=["Баланс" if game.balanced else "Высокая",cfg.sound,cfg.sprint,"Нажать" if cfg.glider=="toggle" else "Держать","Авто" if cfg.wall=="auto" else "Вдоль",cfg.invert,["Медленно","Обычно","Быстро"][int(cfg.sensitivity)],cfg.goals]
   for i in keys.size():
    var value=values[i]
    if value is bool:value="Вкл" if value else "Выкл"
    var name_=["Графика","Звуки","Автобег","Планер","Бег по стене","Инверсия","Камера","Цель на экране"][i]
    btn(keys[i],name_+"    ·    "+value,x+28+320*(i%2),y+90+int(i/2)*68,307,53)
  "help":
   for i in 3:btn("ui:help"+str(i),["В пути","Лисса","Юки"][i],x+26+i*212,y+81,202,39,i==help_page)
   var sections=[
    ["Стик или WASD двигают героя. Свайп, стрелки или правая кнопка мыши поворачивают камеру, X возвращает её за спину.",
    "Space прыгает. В падении удерживай для планера. Прыгни к стене для бега вдоль неё и ещё раз для отталкивания. Shift ускоряет, Z даёт перекат или скольжение.",
    "T для взаимодействия, E меняет героя, M открывает карту, J журнал. Метки и подсказки по желанию. Esc открывает меню.",
    "P включает фоторежим. Сведи или разведи пальцы для зума. Касание или H скрывает панель. Клавиши − и = меняют объектив."],
    ["Нажимай «Удар», F или левую кнопку мыши для серии из четырёх ударов. Удерживай F или нажми V для силового выпада.",
    "Q даёт рывок. Уклонение перед самым попаданием открывает «Ответ». Действуй до исчезновения подсказки.",
    "Печать на C и четвёртая атака призывают тени меча. Удар из прыжка возвращает их к цели.",
    "Попадания наполняют три заряда. Нажми R, когда Разрез готов. В одиночном мире E меняет героя между атаками."],
    ["F наводится на ближайшего доступного духа до 10 м. Без цели удар направлен вперёд до 6,5 м. Луч, Перо и Поле на 1, 2, 3. Перо переносит по движению.",
    "Четыре обычных атаки или навыка наполнят Молитву. На земле удерживай Q или нажми дважды. Два одинаковых навыка дают Чистоту, разные дают Хаос.",
    "Три заряда открывают Область на R. За восемь секунд выбери от одного до трёх навыков. R после первого или второго завершает Клятву раньше.",
    "После третьего выбора Клятва срабатывает сама. Каждый выбор увеличивает урон и радиус. Точка удара фиксируется при открытии Области."]]
   for i in 4:words(sections[help_page][i],x+30,y+154+65*i,625,14,MILK)
  "journal":journal(x,y)
  "map":atlas(x,y)
func journal(x,y):
 var entries=game.info.journal
 journal_index=mini(journal_index,entries.size()-1)
 for i in entries.size():
  btn("ui:quest"+str(i),entries[i].title,x+24,y+83+i*49,255,42,i==journal_index,14)
 var entry=entries[journal_index]
 label(entry.kind,x+301,y+110,14,GOLD)
 label(entry.title,x+301,y+151,21,MILK)
 words(entry.status,x+301,y+191,348,17,SEA)
 if not entry.done:btn("quest_pin","Указать цель",x+301,y+357,345,40,true)
 if entry.hint:
  btn("ui:hint","Скрыть подсказку" if hint else "Нужна подсказка",x+301,y+240,345)
  if hint:words(entry.hint,x+301,y+306,338,14)
func select(key):
 if key.begins_with("ui:help"):help_page=int(key.right(1))
 elif key=="ui:zoom_in":zoom=minf(4,zoom*2)
 elif key=="ui:zoom_out":
  zoom=maxf(1,zoom*.5)
  if zoom==1:pan=Vector2.ZERO
 elif key=="ui:here":
  zoom=2.0
  pan=Vector2(game.state.x+10,game.state.z)
 elif key=="ui:prev":net_choice-=1
 elif key=="ui:next":net_choice+=1
 elif key.begins_with("ui:quest"):journal_index=int(key.right(1));hint=false
 elif key=="ui:hint":hint=not hint
 elif key.begins_with("ui:layer"):
  var i=int(key.right(1))
  layers[i]=not layers[i]
func cart(p):return map_center+(p-middle)*scale_map
func poly(path):
 var a=PackedVector2Array()
 for p in path:a.append(cart(vec(p)))
 return a
func atlas(x,y):
 var limit=82.0-82.0/zoom
 pan=pan.clamp(Vector2(-limit,-limit),Vector2(limit,limit))
 middle=Vector2(-10,0)+pan
 scale_map=2.04*zoom
 map_center=Vector2(x+197,y+247)
 map_bounds=Rect2(x+23,y+76,348,342)
 box(x+23,y+76,348,342,Color("0c3e52"),FAINT)
 var bounds=map_bounds.grow(-5)
 var rim=PackedVector2Array([bounds.position,Vector2(bounds.end.x,bounds.position.y),bounds.end,Vector2(bounds.position.x,bounds.end.y)])
 for r in coast.regions:
  var shape=poly(r[2])
  for part in Geometry2D.intersect_polygons(shape,rim):
   if part.size()>=3 and Geometry2D.triangulate_polygon(part).size()>0:draw_colored_polygon(part,Color("43836c"))
  clipped(shape,rim,Color("9ec392"),1.5)
  for trail in r[3]:clipped(poly(trail),rim,Color("dac486"),1.2)
 for path in coast.paths:clipped(poly(path),rim,GOLD,1.3)
 var net=game.state.get("net",{})
 var markers=game.info.get("markers",[])
 for m in markers:
  if not game.room and not layers[["objectives","npc","crystals","spirits"].find(m.category)]:continue
  var p=cart(Vector2(m.x,m.z))
  if not bounds.has_point(p):continue
  diamond(p,6,INK)
  diamond(p,4.4,marker_color(m))
 var s=game.state
 var player=cart(Vector2(s.x,s.z))
 if bounds.has_point(player):arrow(player,s.yaw)
 zones.append(["map_area",map_bounds])
 if game.waypoint.size()==2:highlight(vec(game.waypoint))
 btn("ui:zoom_out","−",x+391,y+81,56,40)
 btn("ui:here","К герою",x+454,y+81,123,40)
 btn("ui:zoom_in","+",x+584,y+81,64,40)
 if game.room:
  lan_atlas(net,markers,x+391,y+135)
  return
 label(game.info.get("region",""),x+394,y+152,16,GOLD)
 for i in 4:
  btn("ui:layer"+str(i),["Цели","Жители","Кристаллы","Духи"][i],x+394,y+163+i*42,252,36,layers[i])
 if game.waypoint.size()>0:
  label(game.guidance.get("label","Моя точка"),x+394,y+353,15,GOLD)
  btn("unpin","Убрать метку",x+394,y+370,252,37)
 else:words("Выбери цель или коснись суши. При увеличении карту можно двигать.",x+394,y+353,249,14)
func clipped(shape,rim,color,width):
 if shape.size()<2:return
 for path in Geometry2D.intersect_polyline_with_polygon(shape,rim):
  if path.size()>1:draw_polyline(path,color,width,true)
func highlight(world):
 var p=cart(world)
 if not map_bounds.grow(-9).has_point(p):return
 draw_arc(p,9,0,TAU,32,GOLD,2,true)
 diamond(p,4,GOLD)
func lan_atlas(net,markers,x,y):
 var targets=markers.filter(func(m):return m.has("title"))
 if not net.get("invites") or targets.size()==0:
  words("После победы над духом здесь можно договориться о месте встречи.",x,y+42,249)
  return
 net_choice=posmod(net_choice,targets.size())
 var sel=targets[net_choice]
 highlight(Vector2(sel.x,sel.z))
 btn("ui:prev","‹",x,y,39)
 btn("ui:next","›",x+219,y,39)
 label(sel.title,x+129,y+25,13,MILK,1,171)
 var own=net.offers[int(net.id)]
 var other=net.offers[1-int(net.id)]
 if net.meeting:
  var meet=net.meeting
  highlight(Vector2(meet.x,meet.z))
  words(("Вместе у цели" if meet.complete else "Встреча   ·   "+str(ceili(meet.remainingMs/1000))+" с")+"\n"+meet.title,x,y+82,250,16,GOLD)
  if not meet.complete:btn("cancelMeet:"+str(int(meet.serial)),"Отменить встречу",x,y+139,256)
  return
 if own:btn("decline:"+str(int(own.serial)),"Отозвать приглашение",x,y+49,258)
 else:btn("invite:"+sel.id,"Пригласить сюда",x,y+49,258,40,true)
 if other:
  label("Тебя зовут",x,y+130,14,SEA)
  label(other.title,x,y+156,16,GOLD)
  btn("accept:"+str(int(other.serial)),"Принять",x,y+175,123,42,true)
  btn("decline:"+str(int(other.serial)),"Отклонить",x+133,y+175,124,42)
 else:words("Выбери место на карте или стрелками. Приглашение не перемещает игроков.",x,y+134,250,14)
func map_down(pos):
 map_pressed=pos
 map_offset=pan
 map_moved=false
func map_drag(pos):
 if pos.distance_to(map_pressed)>7:map_moved=true
 if map_moved:pan=map_offset+(map_pressed-pos)/scale_map
func map_release(pos):
 if map_moved or not map_bounds.has_point(pos):return
 var mark=(pos-map_center)/scale_map+middle
 var dist=18.0
 var best=null
 var targets=game.info.markers
 if game.room:targets=targets.filter(func(m):return m.has("title"))
 for m in targets:
  if not game.room and (not m.select or not layers[["objectives","npc","crystals","spirits"].find(m.category)]):continue
  var d=cart(Vector2(m.x,m.z)).distance_to(pos)
  if d<dist:dist=d;best=m
 if game.room:
  if best:net_choice=targets.find(best)
 elif best:game.pick({"id":best.id})
 else:game.pick({"point":[mark.x,mark.y]})
