package expo.modules.windlan;

import org.java_websocket.WebSocket;
import org.java_websocket.WebSocketImpl;
import org.java_websocket.client.WebSocketClient;
import org.java_websocket.drafts.Draft_6455;
import org.java_websocket.handshake.ClientHandshake;
import org.java_websocket.handshake.ServerHandshake;
import org.java_websocket.server.WebSocketServer;
import java.io.IOException;
import java.net.*;
import java.nio.ByteBuffer;
import java.security.SecureRandom;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

/** Native transport only. No gameplay or persistence; room rules run in the shared JS core. */
public final class LanTransport {
  public interface Listener { void event(String kind, int id, String data); }
  private final Listener listener;
  private final ConcurrentHashMap<Integer,WebSocket> connections = new ConcurrentHashMap<>();
  private final ConcurrentHashMap<WebSocket,Integer> ids = new ConcurrentHashMap<>();
  private final ConcurrentHashMap<Integer,WebSocketClient> clients = new ConcurrentHashMap<>();
  private final AtomicInteger nextId = new AtomicInteger(1);
  private final SecureRandom rng = new SecureRandom();
  private volatile WebSocketServer server;
  public LanTransport(Listener listener) { this.listener=listener; }
  public static boolean privateIP(String host) {
    if (host==null || !host.matches("[0-9]{1,3}(\\.[0-9]{1,3}){3}")) return false;
    String[] s=host.split("\\."); int[] n=Arrays.stream(s).mapToInt(Integer::parseInt).toArray();
    if (Arrays.stream(n).anyMatch(v->v>255) || !host.equals(n[0]+"."+n[1]+"."+n[2]+"."+n[3])) return false;
    return host.equals("127.0.0.1")||n[0]==10||n[0]==192&&n[1]==168||n[0]==172&&n[1]>=16&&n[1]<=31;
  }
  public static List<String> addresses() throws SocketException {
    List<String> out=new ArrayList<>();
    Enumeration<NetworkInterface> all=NetworkInterface.getNetworkInterfaces();
    if(all!=null) while(all.hasMoreElements()){
      NetworkInterface ni=all.nextElement();
      if(!ni.isUp()||ni.isLoopback())continue;
      Enumeration<InetAddress> addrs=ni.getInetAddresses();
      while(addrs.hasMoreElements()){String ip=addrs.nextElement().getHostAddress();if(privateIP(ip)&&!out.contains(ip))out.add(ip);}
    }
    out.sort(String::compareTo);return out;
  }
  private static Draft_6455 draft(){return new Draft_6455(Collections.emptyList(),4096);}
  public String token(){byte[] bytes=new byte[24];rng.nextBytes(bytes);StringBuilder out=new StringBuilder();for(byte b:bytes)out.append(String.format(Locale.ROOT,"%02x",b&255));return out.toString();}
  public String code(){return String.format(Locale.ROOT,"%06d",rng.nextInt(1000000));}
  public synchronized int start(String host, int port) throws Exception {
    if(server!=null)throw new IOException("Host already running");
    if(!privateIP(host)||!host.equals("127.0.0.1")&&!addresses().contains(host))throw new IOException("Select a local private IP address");
    if(port<0||port>65535)throw new IOException("Invalid port");
    CountDownLatch started=new CountDownLatch(1);
    CompletableFuture<Integer> ready=new CompletableFuture<>();
    WebSocketServer next=new WebSocketServer(new InetSocketAddress(host,port),1,Collections.singletonList(draft())){
      @Override public void onStart(){ready.complete(getPort());started.countDown();}
      @Override public void onOpen(WebSocket ws,ClientHandshake handshake){
        if(server!=this || connections.size()>=8 || !privateIP(ws.getRemoteSocketAddress().getAddress().getHostAddress())){ws.close(4004,"room unavailable");return;}
        int id=nextId.getAndIncrement();connections.put(id,ws);ids.put(ws,id);listener.event("open",id,"");
      }
      @Override public void onMessage(WebSocket ws,String data){
        Integer id=ids.get(ws);if(id!=null && server==this){if(data.length()>4096)ws.close(1009,"message too large");else listener.event("message",id,data);}
      }
      @Override public void onMessage(WebSocket ws,ByteBuffer data){ws.close(1003,"text only");}
      @Override public void onClose(WebSocket ws,int status,String reason,boolean remote){
        Integer id=ids.remove(ws);if(id!=null){connections.remove(id);listener.event("close",id,reason);}
      }
      @Override public void onError(WebSocket ws,Exception e){
        if(ws==null){ready.completeExceptionally(e);started.countDown();if(server==this)listener.event("serverError",0,"Local host error");}
      }
    };
    next.setDaemon(true);next.setMaxPendingConnections(8);next.setConnectionLostTimeout(20);server=next;
    next.start();
    try {if(!started.await(5,TimeUnit.SECONDS))throw new IOException("Local host start timeout");return ready.get();}
    catch(Exception e){stopHost();throw e;}
  }
  public void send(int id,String raw){WebSocket ws=connections.get(id);if(ws!=null&&ws.isOpen()&&raw.length()<=4096){if(ws instanceof WebSocketImpl && ((WebSocketImpl)ws).outQueue.size()>32)ws.close(4003,"slow peer");else ws.send(raw);}}
  public void close(int id,int code,String reason){WebSocket ws=connections.get(id);if(ws!=null)ws.close(code,reason);}
  public synchronized void stopHost(){
    WebSocketServer previous=server;server=null;
    if(previous!=null)try{previous.stop(500,"host stopped");}catch(InterruptedException e){Thread.currentThread().interrupt();}
    connections.clear();ids.clear();
  }
  // The React Native client uses this same native local-only socket adapter rather than
  // weakening Android cleartext traffic policy for unrelated application networking.
  public void connect(int id,String url) throws Exception {
    URI uri=new URI(url);
    String host=uri.getHost();if("localhost".equals(host))host="127.0.0.1";
    if(!"ws".equals(uri.getScheme())||!privateIP(host)||uri.getPort()<1||uri.getPort()>65535||uri.getRawUserInfo()!=null||uri.getRawQuery()!=null||uri.getRawFragment()!=null||!uri.getRawPath().isEmpty())throw new IOException("Only private LAN endpoints allowed");
    URI safe=new URI("ws://"+host+":"+uri.getPort());
    WebSocketClient c=new WebSocketClient(safe,draft(),Collections.emptyMap(),5000){
      @Override public void onOpen(ServerHandshake handshake){if(clients.get(id)==this)listener.event("clientOpen",id,"");else close(1000,"left before connect");}
      @Override public void onMessage(String data){if(clients.get(id)==this){if(data.length()>4096)close(1009,"too large");else listener.event("clientMessage",id,data);}}
      @Override public void onMessage(ByteBuffer data){close(1003,"text only");}
      @Override public void onClose(int status,String reason,boolean remote){if(clients.remove(id,this))listener.event("clientClose",id,reason);}
      @Override public void onError(Exception e){if(clients.get(id)==this)listener.event("clientError",id,"Local connection failed");}
    };
    c.setConnectionLostTimeout(20);
    if(clients.putIfAbsent(id,c)!=null)throw new IOException("Client already exists");
    c.connect();
  }
  public void clientSend(int id,String data){WebSocketClient c=clients.get(id);if(c!=null&&c.isOpen()&&data.length()<=4096)c.send(data);}
  public void clientClose(int id){WebSocketClient c=clients.remove(id);if(c!=null){c.close();listener.event("clientClose",id,"left");}}
  public void stopAll(){for(int id:clients.keySet())clientClose(id);stopHost();}
}
