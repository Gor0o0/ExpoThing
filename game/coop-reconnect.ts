// A reconnect is always the exact prior room and host-issued token, never a
// fresh seat. Budget is shorter than the host's default 12s reservation.
export const COOP_RECONNECT_WINDOW_MS=10500;
export const COOP_RECONNECT_ATTEMPT_MS=2300;
const delays=[450,850,1600,2400] as const;
export type CoopTicket={address:string;url:string;code:string;token:string;id:0|1;deadline:number;attempts:number};
export function beginCoopReconnect(ticket:CoopTicket,now:number):CoopTicket{
 return ticket.deadline===0?{...ticket,deadline:now+COOP_RECONNECT_WINDOW_MS,attempts:0}:ticket;
}
export function nextCoopReconnect(ticket:CoopTicket,now:number,immediate=false){
 if(ticket.deadline<=now||ticket.attempts>=delays.length)return null;
 const delay=immediate?0:delays[ticket.attempts];
 if(now+delay>=ticket.deadline)return null;
 return {delay,attempt:{...ticket,attempts:ticket.attempts+1},timeout:Math.min(COOP_RECONNECT_ATTEMPT_MS,ticket.deadline-now-delay)};
}
export function sameCoopTicket(ticket:CoopTicket,url:string,code:string){return ticket.url===url&&ticket.code===code;}
export function welcomeMatchesTicket(ticket:CoopTicket,m:{token:string;id:0|1}){return ticket.token===m.token&&ticket.id===m.id;}
