import expo.modules.windlan.LanTransport;
import java.io.*;
import java.util.Base64;
import java.nio.charset.StandardCharsets;
public final class NativeLanHarness {
  static String decode(String s){return new String(Base64.getDecoder().decode(s),StandardCharsets.UTF_8);}
  static synchronized void emit(String kind,int id,String data){System.out.println(kind+"\t"+id+"\t"+Base64.getEncoder().encodeToString(data.getBytes(StandardCharsets.UTF_8)));System.out.flush();}
  public static void main(String[] args)throws Exception{
    LanTransport t=new LanTransport(NativeLanHarness::emit);
    if(LanTransport.privateIP("0.0.0.0")||LanTransport.privateIP("8.8.8.8")||LanTransport.privateIP("192.168.01.1"))throw new AssertionError("public/noncanonical IP");
    try{t.start("0.0.0.0",0);throw new AssertionError("wildcard accepted");}catch(IOException expected){}
    try{t.connect(98,"ws://8.8.8.8:8765");throw new AssertionError("public connection accepted");}catch(IOException expected){}
    int port=t.start("127.0.0.1",0);emit("started",port,t.code());
    try(BufferedReader br=new BufferedReader(new InputStreamReader(System.in))){
      String line;while((line=br.readLine())!=null){String[] p=line.split("\t",-1);int id=Integer.parseInt(p[1]);String data=p.length>2?decode(p[2]):"";
        switch(p[0]){
          case "send":t.send(id,data);break;
          case "close":t.close(id,Integer.parseInt(p[3]),data);break;
          case "connect":t.connect(id,data);break;
          case "clientSend":t.clientSend(id,data);break;
          case "clientClose":t.clientClose(id);break;
          case "token":emit("token",id,t.token());break;
          case "stop":t.stopAll();emit("stopped",0,"");return;
        }
      }
    }finally{t.stopAll();}
  }
}
