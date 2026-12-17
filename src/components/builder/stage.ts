export const treeStage = {floor:.81, verticalSpan:12.2, horizontalSpan:6.2, referenceHeight:5.9, tilt:.065} as const;
export const heightMarks = [0,60,90,120,150,180,210,240];
export const maxTreeZoom = 4;
export const treeDetailZones = {Topo:.85,Copa:.52,Base:.15} as const;

export function treeWorldHeight(height:number) {
  return treeStage.referenceHeight*height/180;
}

export function treeHeightRatios(height:number,zoom=1) {
  const projectedHeight=treeWorldHeight(height)*Math.cos(treeStage.tilt)*zoom;
  return {
    '--tree-height-ratio':projectedHeight/treeStage.verticalSpan,
    '--tree-width-ratio':projectedHeight/treeStage.horizontalSpan,
  };
}

export const rooms = {
  sala: {name:'Sala de Natal', color:'#cfb48c', table:.807, key:'#fff1df', fill:'#edf2ec', intensity:3.1, bounce:1.12, shadow:.48},
  lareira: {name:'Lareira de Véspera', color:'#b88b61', table:.796, key:'#ffe0b6', fill:'#f1e0d3', intensity:2.85, bounce:1.04, shadow:.55},
  varanda: {name:'Varanda Iluminada', color:'#a18162', table:.752, key:'#ffe9d2', fill:'#e0eef4', intensity:2.84, bounce:1.23, shadow:.43},
  compare: {name:'Comparar alturas', color:'#f1ede5', table:treeStage.floor, key:'#fff4e6', fill:'#eef4f0', intensity:3, bounce:1.1, shadow:.43},
} as const;
export const roomOptions = ['sala','lareira','varanda'] as const;
export type Room = typeof roomOptions[number];
export type SceneLighting = Room|'compare';
export type Surface = 'floor'|'table';

export function stageSupport(room:Room,height:number,compare:boolean) {
  const surface:Surface=!compare&&height<=90?'table':'floor';
  return {surface,anchor:surface==='table'?rooms[room].table:treeStage.floor};
}

export const roomImage = (room:Room,surface:Surface,format:'wide'|'mobile'|'thumb')=>
  '/images/ambientes-natal-v2/'+room+'-'+surface+'-'+format+'.webp';
