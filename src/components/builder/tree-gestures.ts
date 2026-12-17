import {useRef,type PointerEvent,type Dispatch,type SetStateAction} from 'react';
import {maxTreeZoom,treeDetailZones,treeStage,treeWorldHeight} from './stage.ts';

export type Point = {x:number;y:number};
export type TreeView = {
  zoom:number;
  zone:keyof typeof treeDetailZones;
  origin?:Point;
  yaw:number;
};
type Frame = {width:number;height:number;headroom:number;treeHeight:number;roomZoom:number;support:number};
const clamp = (value:number,min:number,max:number)=>Math.max(min,Math.min(max,value));
const midpoint = (a:Point,b:Point)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
const distance = (a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);

export function moveTreeView(view:TreeView,frame:Frame,before:Point[],after:Point[]):TreeView {
  const [start,otherStart]=before;
  const [end,otherEnd]=after;
  if(!start||!end||frame.width<=0||frame.height<=0)return view;
  if(!otherStart||!otherEnd){
    if(view.zoom===1)return {...view,yaw:view.yaw-(end.x-start.x)*Math.PI/frame.width};
  }
  const from=otherStart?midpoint(start,otherStart):start;
  const to=otherEnd?midpoint(end,otherEnd):end;
  const ratio=otherStart&&otherEnd?distance(end,otherEnd)/Math.max(1,distance(start,otherStart)):1;
  const zoom=clamp(view.zoom*ratio,1,maxTreeZoom);
  if(zoom===1)return view.zoom===1?view:{...view,zoom,origin:undefined};

  const {width,height,headroom,treeHeight,roomZoom,support}=frame;
  const fit=Math.min((height-headroom)/treeStage.verticalSpan,width/treeStage.horizontalSpan);
  const renderedHeight=treeWorldHeight(treeHeight)*Math.cos(treeStage.tilt)*Math.max(0,fit)*roomZoom;
  const x=(view.origin?.x??.5)*width;
  const y=(view.origin?.y??(view.zoom===1?support:.5+renderedHeight*view.zoom*treeDetailZones[view.zone]/height))*height;
  const scale=zoom/view.zoom;
  const overlap=Math.min(36,renderedHeight*zoom/2,height/3);
  const sideSpace=renderedHeight*zoom*.16;
  return {...view,zoom,origin:{
    x:clamp(to.x+(x-from.x)*scale,12-sideSpace,width-12+sideSpace)/width,
    y:clamp(to.y+(y-from.y)*scale,overlap,height+renderedHeight*zoom-overlap)/height,
  }};
}

export function useTreeGestures(enabled:boolean,frame:Omit<Frame,'width'|'height'>,setView:Dispatch<SetStateAction<TreeView>>) {
  const contacts=useRef(new Map<number,Point>());
  function onPointerDownCapture(event:PointerEvent<HTMLDivElement>){
    if(!enabled||event.pointerType!=='touch')return;
    event.stopPropagation();
    if(contacts.current.size>=2)return;
    contacts.current.set(event.pointerId,{x:event.clientX,y:event.clientY});
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function onPointerMoveCapture(event:PointerEvent<HTMLDivElement>){
    if(!contacts.current.has(event.pointerId))return;
    event.stopPropagation();
    const rect=event.currentTarget.getBoundingClientRect();
    const points=()=>Array.from(contacts.current.values(),point=>({x:point.x-rect.left,y:point.y-rect.top}));
    const before=points();
    contacts.current.set(event.pointerId,{x:event.clientX,y:event.clientY});
    if(!enabled)return;
    const after=points();
    setView(view=>moveTreeView(view,{...frame,width:rect.width,height:rect.height},before,after));
  }
  function end(event:PointerEvent<HTMLDivElement>){
    if(contacts.current.delete(event.pointerId))event.stopPropagation();
  }
  return {onPointerDownCapture,onPointerMoveCapture,onPointerUpCapture:end,onPointerCancelCapture:end,onLostPointerCapture:end};
}
