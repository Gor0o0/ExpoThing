extends RefCounted
# LAN only, no discovery server. Host is player zero, with an in-process
# WebSocket-equivalent packet queue using the same protocol and validators.
const PORT=27654
const SAVE="user://training-room-v1.json"
var listener=TCPServer.new()
var guest:WebSocketPeer
var live={}
var accepted={}
var next_id=1
var local=[]
var inbox=[]
var code=""
var endpoint=""
var hosting=false
var init=false
var join=false
var resume=false
var timer=0
var reason=""
var opened=false
var token_known=false
var reconnect=0
var deadline=0
var crypto=Crypto.new()
func private_ip(ip):
 if not ip.is_valid_ip_address() or ip.contains(":"):return false
 var seg=ip.split(".")
 return ip=="127.0.0.1" or seg[0]=="10" or ip.begins_with("192.168.") or (seg[0]=="172" and int(seg[1]) in range(16,32))
func address():
 for ip in IP.get_local_addresses():
  if private_ip(ip) and ip!="127.0.0.1":return ip
 return "127.0.0.1"
func start_host(load_last):
 if listener.listen(PORT,"0.0.0.0")!=OK:return false
 code="%06d"%(crypto.generate_random_bytes(4).decode_u32(0)%1000000)
 endpoint=address()
 hosting=true
 resume=load_last
 init=true
 join=true
 local=[[0,"open"]]
 return true
func start_guest(ip,pin):
 if not private_ip(ip) or pin.length()!=6 or not pin.is_valid_int():return false
 endpoint=ip
 code=pin
 return connect_guest()
func connect_guest():
 guest=WebSocketPeer.new()
 guest.inbound_buffer_size=131072
 guest.max_queued_packets=64
 opened=false
 timer=Time.get_ticks_msec()+4500
 return guest.connect_to_url("ws://"+endpoint+":"+str(PORT))==OK
func drive(kernel,q):
 var now=Time.get_ticks_msec()
 if hosting:
  while listener.is_connection_available():
   var conn=listener.take_connection()
   if live.size()>=4 or not private_ip(conn.get_connected_host()):conn.disconnect_from_host();continue
   var peer=WebSocketPeer.new()
   peer.inbound_buffer_size=16384
   peer.max_queued_packets=12
   if peer.accept_stream(conn)==OK:
    live[next_id]=peer
    accepted[next_id]=now
    next_id+=1
  for id_ in live.keys():
   var peer=live[id_]
   peer.poll()
   match peer.get_ready_state():
    WebSocketPeer.STATE_OPEN:
     if accepted.has(id_):
      accepted.erase(id_)
      local.append([id_,"open"])
     while peer.get_available_packet_count():
      var payload=peer.get_packet()
      if payload.size()>4096 or not peer.was_string_packet():peer.close(1009);break
      local.append([id_,payload.get_string_from_utf8()])
    WebSocketPeer.STATE_CLOSED:
     local.append([id_,null])
     live.erase(id_)
     accepted.erase(id_)
    _:
     if accepted.has(id_) and now-accepted[id_]>3800:
      accepted.erase(id_)
      live.erase(id_)
  var payload={"op":"host","now":now,"tokens":[],"packets":local}
  if init:
   payload.init=code
   if resume and FileAccess.file_exists(SAVE):payload.resume=JSON.parse_string(FileAccess.get_file_as_string(SAVE))
   init=false
  for p in local:
   if p[1] is String and p[1].contains("join"):payload.tokens.append(crypto.generate_random_bytes(24).hex_encode())
  var answer=JSON.parse_string(kernel.call("exchange",JSON.stringify(payload)).get_string_from_utf8())
  local=[]
  if answer==null:reason="Комната недоступна";return
  for row in answer.wire:
   var id_=int(row[0])
   if id_==0:inbox.append(row[1])
   elif live.has(id_):
    if row.size()>2:live[id_].close(int(row[2]))
    else:live[id_].send_text(row[1])
  if answer.checkpoint is Dictionary:
   var f=FileAccess.open(SAVE,FileAccess.WRITE)
   if f:f.store_string(JSON.stringify(answer.checkpoint));f.close()
 else:
  if reconnect:
   if now>=deadline:reason="Комната закрыта";return
   if now>=reconnect:connect_guest();reconnect=0
  else:
   guest.poll()
   if guest.get_ready_state()==WebSocketPeer.STATE_OPEN:
    if not opened:join=true;opened=true
    while guest.get_available_packet_count():
     var bytes=guest.get_packet()
     if bytes.size()<24000 and guest.was_string_packet():inbox.append(bytes.get_string_from_utf8())
   elif guest.get_ready_state()==WebSocketPeer.STATE_CLOSED or now>timer and not opened:
    if token_known and guest.get_close_code() not in [4003,4004,1001]:
     if not deadline:deadline=now+11000
     reconnect=now+600
    else:reason="Нет связи. Проверь адрес и код"
 q.rx=inbox
 q.now=now
 if join:q.join=code;join=false
 inbox=[]
func deliver(net):
 if net.token:token_known=true
 if not hosting and opened and not reconnect and net.connected:deadline=0
 for p in net.out:
  if hosting:local.append([0,p])
  elif guest.get_ready_state()==WebSocketPeer.STATE_OPEN:guest.send_text(p)
func stop():
 if hosting:
  for p in live.values():p.close(1001)
  listener.stop()
  live.clear()
 elif guest!=null:
  if guest.get_ready_state()==WebSocketPeer.STATE_OPEN:guest.send_text('{"type":"leave"}')
  guest.close()
