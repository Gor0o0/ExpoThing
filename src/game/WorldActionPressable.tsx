import { useRef } from 'react';
import { Platform, Pressable, type PressableProps, type ViewProps } from 'react-native';
import { worldActionStart,worldActionMove,worldActionRelease,type WorldActionContact } from './world-action-tap';

type Props=Omit<PressableProps,'onPress'>&{onAction:()=>void;onPointerSettled?:()=>void};
// The in-world camera captures pointer events; on Web a following touch
// sometimes reaches this card's down/up but never generates a click. Handle
// only a fresh confirmed release and suppress a second synthetic activation.
// Keep the usual Pressable keyboard/accessibility action and pressed styling.
export function WorldActionPressable({onAction,onPointerSettled,disabled,accessibilityLabel,testID,...props}:Props){
  const contact=useRef<WorldActionContact|null>(null),pointers=useRef(new Set<number>()),lastPointer=useRef(-Infinity);
  const acceptedPointer=useRef(false);
  const scope=(testID??'')+'|'+(accessibilityLabel??'');
  function start(id:number,x:number,y:number){
    lastPointer.current=Date.now();
    acceptedPointer.current=false;
    if(pointers.current.has(id))return;
    if(pointers.current.size||disabled)contact.current=null;
    else contact.current=worldActionStart(id,x,y,scope);
    pointers.current.add(id);
  }
  function move(id:number,x:number,y:number){
    contact.current=worldActionMove(contact.current,id,x,y);
  }
  function finish(id:number,x:number,y:number,cancelled=false){
    lastPointer.current=Date.now();pointers.current.delete(id);
    const previous=contact.current;
    if(previous?.id!==id)return false;
    contact.current=null;
    return worldActionRelease(previous,id,x,y,scope,!disabled&&!pointers.current.size,cancelled);
  }
  const input:ViewProps=Platform.OS==='web'?{
    onPointerDown:e=>{if(e.nativeEvent.button===0)start(e.nativeEvent.pointerId,e.nativeEvent.pageX,e.nativeEvent.pageY);},
    onPointerMove:e=>move(e.nativeEvent.pointerId,e.nativeEvent.pageX,e.nativeEvent.pageY),
    onPointerUp:e=>{if(finish(e.nativeEvent.pointerId,e.nativeEvent.pageX,e.nativeEvent.pageY)){e.stopPropagation();e.preventDefault();acceptedPointer.current=true;onAction();}},
    onPointerLeave:e=>{finish(e.nativeEvent.pointerId,e.nativeEvent.pageX,e.nativeEvent.pageY,true);},
    onPointerCancel:e=>{finish(e.nativeEvent.pointerId,e.nativeEvent.pageX,e.nativeEvent.pageY,true);},
  }:{
    onTouchStart:e=>{for(const t of e.nativeEvent.changedTouches)start(t.identifier,t.pageX,t.pageY);},
    onTouchMove:e=>{for(const t of e.nativeEvent.changedTouches)move(t.identifier,t.pageX,t.pageY);},
    onTouchEnd:e=>{for(const t of e.nativeEvent.changedTouches)if(finish(t.identifier,t.pageX,t.pageY)){e.stopPropagation();onAction();}},
    onTouchCancel:()=>{pointers.current.clear();contact.current=null;lastPointer.current=Date.now();},
  };
  return <Pressable {...props} {...input} disabled={disabled} accessibilityLabel={accessibilityLabel} testID={testID}
    onPress={e=>{
      if(disabled)return;
      const detail=(e.nativeEvent as unknown as {detail?:number}|undefined)?.detail??(e as unknown as {detail?:number}).detail;
      // Web pointer clicks (detail>0) were already handled/rejected by
      // pointer-up. A keyboard or assistive activation has detail=0.
      if(Platform.OS==='web'&&typeof detail==='number'){
        if(detail===0)onAction();
        else if(acceptedPointer.current&&Date.now()-lastPointer.current<650){
          acceptedPointer.current=false;onPointerSettled?.();
        }
        return;
      }
      if(!pointers.current.size&&!contact.current&&Date.now()-lastPointer.current>650)onAction();
    }}/>;
}
