import * as THREE from 'three';
import {useFrame} from '@react-three/fiber';
import {useRef} from 'react';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const gold = new THREE.MeshStandardMaterial({color:'#d9ab55',metalness:.74,roughness:.35});
const white = new THREE.MeshStandardMaterial({color:'#ece9df',metalness:.22,roughness:.38});
const silver = new THREE.MeshStandardMaterial({color:'#c9ced2',metalness:.56,roughness:.38});
const red = new THREE.MeshStandardMaterial({color:'#9c1525',roughness:.64});
const pine = new THREE.MeshStandardMaterial({color:'#65422e',roughness:.93});
const pineEdge = new THREE.MeshStandardMaterial({color:'#a77d55',roughness:.89});
const green = new THREE.MeshStandardMaterial({color:'#264d31',roughness:.64});
const berry = new THREE.MeshStandardMaterial({color:'#a51e29',roughness:.32});
const bud = new THREE.MeshStandardMaterial({color:'#c49b45',roughness:.49,metalness:.35});
const bead = new THREE.SphereGeometry(1,12,8);
const scalePetal = new THREE.SphereGeometry(1,8,6);
const loop = new THREE.TorusGeometry(.039,.0045,5,18);
const bell = new THREE.LatheGeometry([
  [.019,.102],[.052,.098],[.067,.075],[.08,.026],[.095,-.038],[.121,-.072],
  [.138,-.089],[.137,-.106],[.123,-.109],[.109,-.087],[.077,-.041],[.062,.026],[.054,.071],
].map(([x,y])=>new THREE.Vector2(x,y)),24);

function planePetal(width:number,length:number) {
  const shape=new THREE.Shape();
  shape.moveTo(0,0);
  shape.bezierCurveTo(width*.74,length*.19,width*.6,length*.71,0,length);
  shape.bezierCurveTo(-width*.6,length*.71,-width*.74,length*.19,0,0);
  const geometry=new THREE.ExtrudeGeometry(shape,{depth:.009,bevelEnabled:true,bevelSize:.003,bevelThickness:.003,bevelSegments:1,curveSegments:6});
  return geometry;
}

const ribbonLoop = planePetal(.09,.09);
const leaf = planePetal(.065,.14);
const snowArm = new THREE.BoxGeometry(.018,.125,.008);
const rod = new THREE.CylinderGeometry(.003,.003,1,6);

const woodDisk = new THREE.CylinderGeometry(.145,.147,.027,40);
const woodFront = new THREE.CircleGeometry(.139,40);
const bark = new THREE.MeshStandardMaterial({color:'#775033',roughness:1});
const hemp = new THREE.MeshStandardMaterial({color:'#b09a7b',roughness:1});
let woodMap:THREE.CanvasTexture|undefined;

export function WoodDisc(){
  if(!woodMap){
    const canvas=document.createElement('canvas');
    canvas.width=256;
    canvas.height=256;
    const paint=canvas.getContext('2d')!;
    paint.fillStyle='#d9ab76';
    paint.fillRect(0,0,256,256);
    paint.strokeStyle='#ba8a59';
    for(let radius=30;radius<180;radius+=12){
      paint.beginPath();
      paint.ellipse(109,145,radius,radius*.79,.28,0,Math.PI*2);
      paint.stroke();
    }
    paint.fillStyle='#704023';
    paint.textAlign='center';
    paint.font='bold 38px sans-serif';
    paint.fillText('FELIZ',128,121);
    paint.fillText('NATAL',128,161);
    paint.font='23px sans-serif';
    paint.fillText('✦   ✦   ✦',128,187);
    woodMap=new THREE.CanvasTexture(canvas);
    woodMap.colorSpace=THREE.SRGBColorSpace;
  }
  return <group dispose={null}>
    <mesh rotation-x={Math.PI/2} geometry={woodDisk} material={bark}/>
    <mesh position-z={.014} geometry={woodFront}><meshStandardMaterial map={woodMap} roughness={.89}/></mesh>
    <mesh position-y={.159} geometry={loop} material={hemp} scale={[.37,.87,.65]}/>
  </group>;
}

const houseRoof=new THREE.MeshStandardMaterial({color:'#52623e',roughness:.89});
const houseRoofShade=new THREE.MeshStandardMaterial({color:'#3f5032',roughness:.91});
const houseDoor=new THREE.MeshStandardMaterial({color:'#2e3022',roughness:.97});
const houseBodyGeometry=new THREE.CylinderGeometry(.056,.073,.103,14);
const houseRoofGeometry=new THREE.ConeGeometry(.088,.192,16);
const houseChimney=new THREE.CylinderGeometry(.018,.021,.068,10);

export function MossHouse(){
  return <group dispose={null}>
    <mesh position-y={-.075} geometry={houseBodyGeometry} material={houseRoofShade}/>
    <mesh position-y={.047} geometry={houseRoofGeometry} material={houseRoof}/>
    {Array.from({length:5},(_,row)=>Array.from({length:8},(_,leaf)=>{
      const angle=(leaf+row*.34)*Math.PI/4;
      const radius=.076-row*.014;
      return <mesh key={row*8+leaf} geometry={scalePetal} material={leaf%3?houseRoof:houseRoofShade}
        position={[Math.cos(angle)*radius,-.038+row*.036,Math.sin(angle)*radius]}
        rotation={[0,-angle,.34]} scale={[.021,.030,.014]}/>;
    }))}
    <mesh position={[.052,.065,.011]} geometry={houseChimney} material={houseRoofShade}/>
    <mesh position={[0,-.073,.063]} geometry={bead} material={houseDoor} scale={[.030,.039,.011]}/>
    <mesh position={[0,-.075,.074]} geometry={loop} material={houseRoof} scale={[.79,1.01,.38]}/>
    <mesh position-y={.162} geometry={loop} material={hemp} scale={[.40,.56,.6]}/>
  </group>;
}

function Filigree({points,material}:{points:readonly (readonly [number,number])[];material:THREE.Material}) {
  return points.slice(1).map(([x,y],index)=>{
    const [prevX,prevY]=points[index];
    const dx=x-prevX,dy=y-prevY;
    return <mesh key={index} geometry={rod} material={material}
      position={[(x+prevX)/2,(y+prevY)/2,0]} rotation-z={Math.atan2(-dx,dy)} scale-y={Math.hypot(dx,dy)}/>;
  });
}

function MiniRibbon({material=red}:{material?:THREE.Material}) {
  return <group position={[0,.103,.083]}>
    <mesh geometry={ribbonLoop} material={material} rotation-z={-1.18}/>
    <mesh geometry={ribbonLoop} material={material} rotation-z={1.18}/>
    <mesh geometry={ribbonLoop} material={material} rotation-z={2.67} scale={[.52,.87,1]}/>
    <mesh geometry={ribbonLoop} material={material} rotation-z={-2.67} scale={[.52,.87,1]}/>
    <mesh geometry={bead} material={material} scale={[.024,.016,.013]}/>
  </group>;
}

export function MiniBell() {
  return <group dispose={null}>
    <mesh geometry={bell} material={gold}/>
    <mesh geometry={bead} material={gold} position={[0,-.105,0]} scale={.03}/>
    <mesh geometry={loop} material={gold} position={[0,.155,0]}/>
    <MiniRibbon material={gold}/>
  </group>;
}

export function PineCone({ribbon=true}:{ribbon?:boolean}) {
  return <group dispose={null}>
    <mesh geometry={bead} material={pine} scale={[.077,.136,.077]}/>
    {Array.from({length:6},(_,row)=>Array.from({length:7},(_,index)=>{
      const angle=index*2*Math.PI/7+row*.44;
      const radius=.047+Math.sin((row+.7)/7*Math.PI)*.032;
      return <mesh key={row*7+index} geometry={scalePetal} material={(row+index)%3?pineEdge:pine}
        position={[Math.cos(angle)*radius,.101-row*.038,Math.sin(angle)*radius]}
        rotation={[0,Math.PI/2-angle,-.42]} scale={[.033,.023,.018]}/>;
    }))}
    {ribbon&&<><mesh geometry={loop} material={gold} position={[0,.152,0]}/><MiniRibbon/></>}
  </group>;
}

export function Snowflake() {
  return <group dispose={null}>
    {Array.from({length:6},(_,index)=><group key={index} rotation-z={index*Math.PI/3}>
      <mesh geometry={snowArm} material={white} position={[0,.079,0]}/>
      {[.053,.096].map(height=><group key={height} position={[0,height,0]}>
        <mesh geometry={snowArm} material={white} position={[.022,.013,0]} scale={[.7,.46,1]} rotation-z={-.83}/>
        <mesh geometry={snowArm} material={white} position={[-.022,.013,0]} scale={[.7,.46,1]} rotation-z={.83}/>
      </group>)}
      <Filigree material={white} points={[[0,.031],[.029,.049],[.047,.079],[.026,.065],[0,.062]]}/>
    </group>)}
  </group>;
}

const petalOutline=[[0,0],[-.031,.035],[-.025,.052],[-.048,.07],[-.021,.091],[-.026,.112],[0,.15],
  [.026,.112],[.021,.091],[.048,.07],[.025,.052],[.031,.035],[0,0]] as const;
const flowerPaths:readonly (readonly (readonly [number,number])[])[] = [
  petalOutline,[[0,0],[0,.15]],[[0,.041],[.047,.07],[0,.088],[.024,.113]],
  [[0,.041],[-.047,.07],[0,.088],[-.024,.113]],
];
const flowerParts=Array.from({length:12},(_,petalIndex)=>flowerPaths.flatMap(points=>
  points.slice(1).map(([x,y],index)=>{
    const [prevX,prevY]=points[index];
    const dx=x-prevX,dy=y-prevY;
    const piece=rod.clone().scale(1,Math.hypot(dx,dy),1).rotateZ(Math.atan2(-dx,dy))
      .translate((x+prevX)/2,(y+prevY)/2,0);
    if(petalIndex>=6) piece.scale(.7,.7,.7);
    return piece.rotateZ(petalIndex*Math.PI/3+(petalIndex<6?0:.48)).translate(0,0,petalIndex<6?0:.017);
  }))).flat();
const silverFlower=mergeGeometries(flowerParts);
flowerParts.forEach(part=>part.dispose());

export function Poinsettia() {
  return <group dispose={null}>
    <mesh geometry={silverFlower} material={silver}/>
    {Array.from({length:7},(_,index)=><mesh key={index} geometry={bead} material={silver}
      position={[Math.sin(index)*.026,Math.cos(index)*.026,.029]} scale={.013}/>)}
  </group>;
}

export function Holly() {
  return <group dispose={null}>
    <mesh geometry={rod} material={pine} position={[.008,-.086,-.005]} scale={[1.4,.38,1.4]}/>
    {[-1.32,-.67,0,.67,1.32,2.3,3.3].map((angle,index)=>
      <mesh key={angle} geometry={leaf} material={green} rotation-z={angle} position-z={index%2*.013}/>)}
    {Array.from({length:6},(_,index)=><mesh key={index} geometry={bead} material={berry}
      position={[Math.sin(index)*.043,Math.cos(index)*.045,.039]} scale={.023}/>)}
    <group position={[.014,-.068,.023]} scale={.48}><PineCone ribbon={false}/></group>
  </group>;
}

const plushWhite=new THREE.MeshStandardMaterial({color:'#e8e4d9',roughness:.97});
const plushBrown=new THREE.MeshStandardMaterial({color:'#98704e',roughness:.93});
const black=new THREE.MeshStandardMaterial({color:'#271e20',roughness:.81});
const skin=new THREE.MeshStandardMaterial({color:'#d6ab87',roughness:.9});
const sequins=new THREE.MeshStandardMaterial({color:'#9c122c',roughness:.42,metalness:.32});
const body=new THREE.BoxGeometry(.108,.111,.037,2,2,2);
const hatCone=new THREE.ConeGeometry(.041,.068,12);
const hatBrim=new THREE.CylinderGeometry(.045,.045,.007,16);

export function PlushFigure({piece}:{piece:number}) {
  const type=piece%4;
  const headMaterial=type===3?plushBrown:type===2?skin:plushWhite;
  return <group dispose={null}>
    <mesh geometry={loop} material={gold} position={[0,.167,0]} scale={.64}/>
    <mesh geometry={body} material={sequins} position={[0,-.048,0]}/>
    {Array.from({length:12},(_,index)=><mesh key={index} geometry={bead} material={index%3===0?red:sequins}
      position={[(index%4-1.5)*.025,Math.floor(index/4)*.027-.086,.020]} scale={[.011,.01,.004]}/>)}
    {[-1,1].map(side=><group key={side}>
      <mesh geometry={bead} material={black} position={[side*.027,-.116,.008]} scale={[.024,.014,.027]}/>
      <mesh geometry={bead} material={plushWhite} position={[side*.055,.026,.01]} rotation-z={side*.58} scale={[.026,.013,.011]}/>
      <mesh geometry={bead} material={black} position={[side*.012,.071,.035]} scale={.004}/>
      {type===0&&<Filigree material={plushWhite} points={[[side*.024,.093],[side*.04,.146],[side*.052,.155],[side*.045,.136],[side*.061,.135]]}/>}
      {type===3&&<mesh geometry={bead} material={plushBrown} position={[side*.031,.09,0]} scale={.016}/>}
    </group>)}
    <mesh geometry={bead} material={headMaterial} position={[0,.065,0]} scale={[.037,.037,.032]}/>
    <mesh geometry={bead} material={type===0?red:plushWhite} position={[0,.052,.031]} scale={type===2?[.028,.02,.013]:[.013,.008,.011]}/>
    {type===1?<><mesh geometry={hatBrim} material={black} position={[0,.095,0]}/><mesh geometry={body} material={black} position={[0,.111,0]} scale={[.48,.26,1.3]}/></>
      :type!==0&&<mesh geometry={hatCone} material={red} position={[.012,.119,0]} rotation-z={-.38}/>}
    <group position={[0,-.033,.021]} scale={.31}><MiniRibbon material={type===0||type===2?green:pineEdge}/></group>
    <mesh geometry={bead} material={bud} position={[0,-.054,.027]} scale={[.012,.012,.004]}/>
  </group>;
}

const starShape=new THREE.Shape();
function starPath(path:THREE.Path,scale:number) {
  for(let point=0;point<10;point++){
    const angle=Math.PI/2+point*Math.PI/5;
    const radius=scale*(point%2?.176:.34);
    const x=Math.cos(angle)*radius, y=Math.sin(angle)*radius;
    if(point===0) path.moveTo(x,y);
    else path.lineTo(x,y);
  }
  path.closePath();
}
starPath(starShape,1);
const opening=new THREE.Path();
starPath(opening,.78);
starShape.holes.push(opening);
const starFrame=new THREE.ExtrudeGeometry(starShape,{depth:.025,bevelEnabled:true,bevelSize:.01,bevelThickness:.009,bevelSegments:1});
const redGlitter=new THREE.MeshStandardMaterial({color:'#b11427',metalness:.49,roughness:.39});
const topperStem=new THREE.CylinderGeometry(.021,.023,.14,12);

export function RibbonStar({red=false}:{red?:boolean}) {
  const frame=red?redGlitter:gold;
  return <group dispose={null} scale={.88}>
    <mesh geometry={topperStem} material={frame} position={[0,-.25,0]}/>
    <mesh geometry={starFrame} material={frame}/>
    <mesh geometry={starFrame} material={gold} scale={.76} position-z={.016}/>
    <mesh geometry={starFrame} material={frame} scale={.53} position-z={.025}/>
    <group scale={.94} position={[0,-.132,.022]}><MiniRibbon material={gold}/></group>
  </group>;
}

const ivoryIcing=new THREE.MeshStandardMaterial({color:'#f5e9db',roughness:.66});
const cookieDough=new THREE.MeshStandardMaterial({color:'#ac6c3e',roughness:.94});
const parcel=new THREE.BoxGeometry(.26,.26,.26);
const tape=new THREE.BoxGeometry(.046,.235,.235);
const wrapping=['#c0c9d0','#19875c','#dda74e','#bf2933'].map(color=>new THREE.MeshPhysicalMaterial({color,metalness:.77,roughness:.27,clearcoat:.54}));
const drumShell=new THREE.CylinderGeometry(.114,.114,.225,24);
const drumRim=new THREE.TorusGeometry(.115,.011,7,24);
const drumHead=new THREE.CircleGeometry(.11,24);
const drumFoil=new THREE.MeshPhysicalMaterial({color:'#c7d3dc',metalness:.77,roughness:.24,iridescence:.72,iridescenceThicknessRange:[140,360]});
const canePath=new THREE.CurvePath<THREE.Vector3>();
canePath.add(new THREE.LineCurve3(new THREE.Vector3(-.043,-.137,0),new THREE.Vector3(-.043,.045,0)));
canePath.add(new THREE.CubicBezierCurve3(new THREE.Vector3(-.043,.045,0),new THREE.Vector3(-.043,.165,0),
  new THREE.Vector3(.121,.168,0),new THREE.Vector3(.103,.054,0)));
const cane=new THREE.TubeGeometry(canePath,60,.023,10,false);
const caneIndices:number[][]=[[],[]];
for(let segment=0;segment<60;segment++){
  for(let offset=0;offset<60;offset++) caneIndices[Math.floor(segment/4)%2].push(cane.index!.getX(segment*60+offset));
}
cane.setIndex(caneIndices.flat());
cane.clearGroups();
cane.addGroup(0,caneIndices[0].length,0);
cane.addGroup(caneIndices[0].length,caneIndices[1].length,1);

export function CandyCane(){
  return <group dispose={null}>
    <mesh geometry={cane} material={[red,ivoryIcing]}/>
    <group position={[-.043,-.074,-.041]} scale={.55}><MiniRibbon material={red}/></group>
  </group>;
}

export function GiftBox({piece}:{piece:number}){
  return <group dispose={null}>
    <mesh geometry={parcel} material={wrapping[piece%4]}/>
    <mesh geometry={tape} material={gold} scale={[.6,1.12,1.12]}/>
    <mesh geometry={tape} material={gold} scale={[.6,1.12,1.12]} rotation-y={Math.PI/2}/>
    <group position={[0,.143,0]} rotation-x={-Math.PI/2} scale={.64}><MiniRibbon material={gold}/></group>
  </group>;
}

export function MiniDrum(){
  return <group dispose={null}>
    <mesh geometry={drumShell} material={drumFoil}/>
    {[-.115,.115].map(y=><group key={y} position-y={y} rotation-x={-Math.PI/2}>
      <mesh geometry={drumRim} material={silver}/>
      <mesh geometry={drumHead} material={silver} rotation-y={y<0?Math.PI:0}/>
    </group>)}
    {Array.from({length:8},(_,i)=><group key={i} rotation-y={i*Math.PI/4}>
      <mesh geometry={rod} material={silver} position={[0,0,.114]} rotation-z={i%2?.29:-.29} scale={[1.65,.226,1.65]}/>
    </group>)}
  </group>;
}

const gingerbreadShape=new THREE.Shape();
gingerbreadShape.moveTo(0,.145);
gingerbreadShape.bezierCurveTo(.072,.145,.079,.073,.049,.041);
gingerbreadShape.bezierCurveTo(.135,.063,.161,.01,.116,-.011);
gingerbreadShape.lineTo(.052,-.034);
gingerbreadShape.bezierCurveTo(.1,-.136,.063,-.163,.029,-.124);
gingerbreadShape.lineTo(0,-.082);
gingerbreadShape.lineTo(-.029,-.124);
gingerbreadShape.bezierCurveTo(-.063,-.163,-.1,-.136,-.052,-.034);
gingerbreadShape.lineTo(-.116,-.011);
gingerbreadShape.bezierCurveTo(-.161,.01,-.135,.063,-.049,.041);
gingerbreadShape.bezierCurveTo(-.079,.073,-.072,.145,0,.145);
const cookie=new THREE.ExtrudeGeometry(gingerbreadShape,{depth:.025,bevelEnabled:true,bevelSize:.006,bevelThickness:.006,bevelSegments:2});

const overalls=new THREE.Shape();
overalls.moveTo(-.037,.018);overalls.lineTo(.037,.018);
overalls.lineTo(.071,-.092);overalls.quadraticCurveTo(.049,-.108,.023,-.103);
overalls.lineTo(0,-.075);overalls.lineTo(-.023,-.103);overalls.quadraticCurveTo(-.049,-.108,-.071,-.092);overalls.closePath();
const gingerbreadOveralls=new THREE.ExtrudeGeometry(overalls,{depth:.009,bevelEnabled:true,bevelSize:.003,bevelThickness:.004,bevelSegments:1});
const redVelvet=new THREE.MeshPhysicalMaterial({color:'#831429',roughness:.93,sheen:.75,sheenColor:'#a63b4e'});
export function Gingerbread(){
  return <group dispose={null}>
    <mesh geometry={cookie} material={cookieDough} position-z={-.012}/>
    <mesh geometry={gingerbreadOveralls} material={redVelvet} position-z={.014}/>
    <mesh geometry={loop} material={ivoryIcing} position={[0,.157,0]} scale={.31}/>
    <mesh geometry={loop} material={ivoryIcing} position={[0,.087,.018]} scale={[1.42,1.43,1]}/>
    <group position-z={.021}>
      <Filigree material={ivoryIcing} points={[[-.024,.061],[-.011,.051],[.009,.051],[.024,.061]]}/>
      {[-1,1].map(side=><mesh key={side} geometry={bead} material={black} position={[side*.022,.101,0]} scale={.006}/>)}
      <mesh geometry={bead} material={red} position={[0,.078,0]} scale={.01}/>
      {[-.024,-.056].map(y=><mesh key={y} geometry={bead} material={ivoryIcing} position={[0,y,.006]} scale={[.01,.01,.004]}/>)}
      <group position={[0,-.004,-.026]} scale={.36}><MiniRibbon material={green}/></group>
    </group>
  </group>;
}

const deer=new THREE.Shape();
const deerOutline=[[-.095,.082],[-.125,.067],[-.138,.047],[-.105,.031],[-.078,.039],[-.051,.008],[-.006,.017],
  [.064,.02],[.11,.005],[.134,.025],[.139,-.005],[.107,-.027],[.133,-.063],[.089,-.09],[.067,-.079],[.094,-.052],
  [.069,-.041],[.018,-.042],[-.021,-.067],[-.073,-.123],[-.101,-.119],[-.101,-.108],[-.055,-.053],[-.073,-.056],
  [-.119,-.097],[-.138,-.081],[-.091,-.029],[-.072,.005],[-.106,.028]];
deerOutline.forEach(([x,y],i)=>i===0?deer.moveTo(x,y):deer.lineTo(x,y));
deer.closePath();
const deerBody=new THREE.ExtrudeGeometry(deer,{depth:.017,bevelEnabled:true,bevelSize:.004,bevelThickness:.004,bevelSegments:1});
export function Reindeer(){
  return <group dispose={null}>
    <mesh geometry={deerBody} material={gold} position-z={-.008}/>
    <Filigree material={gold} points={[[-.091,.062],[-.073,.105],[-.086,.141],[-.073,.105],[-.048,.121],[-.04,.151]]}/>
    <Filigree material={gold} points={[[-.104,.067],[-.119,.104],[-.133,.117],[-.119,.104],[-.11,.139]]}/>
  </group>;
}

const dropProfile=new THREE.SplineCurve([[0,-.146],[.004,-.102],[.012,-.055],[.027,-.002],[.035,.043],
  [.027,.082],[.012,.114],[.009,.132],[.007,.145]].map(([x,y])=>new THREE.Vector2(x,y)));
const dropModels=[4,9,6,16].map((ribs,design)=>{
  const g=new THREE.LatheGeometry(dropProfile.getPoints(26),48);
  const positions=g.attributes.position;
  const colors=[];
  const fir=new THREE.Color('#1f8154');
  const wine=new THREE.Color('#aa3738');
  for(let i=0;i<positions.count;i++){
    const x=positions.getX(i),y=positions.getY(i),z=positions.getZ(i);
    const angle=Math.atan2(z,x);
    const spiral=(design===3?0:(y+.146)*14*(design===1?-1:1));
    const ridge=1+.13*Math.cos(ribs*(angle+spiral));
    positions.setXYZ(i,x*ridge,y,z*ridge);
    const tint=fir.clone().lerp(wine,THREE.MathUtils.smoothstep(Math.cos(angle+(design%2)*Math.PI),-.35,.35));
    colors.push(tint.r,tint.g,tint.b);
  }
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();
  return g;
});
const dropMaterial=new THREE.MeshPhysicalMaterial({vertexColors:true,metalness:.45,roughness:.27,clearcoat:.73});
export function SpiralDrop({piece}:{piece:number}){
  return <group dispose={null}>
    <mesh geometry={dropModels[piece%4]} material={dropMaterial}/>
    <mesh geometry={loop} material={gold} position={[0,.152,0]} scale={.28}/>
  </group>;
}

const angelGown=new THREE.ConeGeometry(.24,.52,24,1,true);
const angelWing=planePetal(.16,.35);
const angelHalo=new THREE.TorusGeometry(.095,.009,8,24);
export function AngelTopper(){
  return <group dispose={null} position-y={.28}>
    <mesh geometry={angelGown} material={redVelvet} position-y={-.14}/>
    <mesh geometry={bead} material={skin} scale={.095} position={[0,.16,.013]}/>
    <mesh geometry={bead} material={pineEdge} scale={[.109,.11,.071]} position={[0,.169,-.045]}/>
    <mesh geometry={angelHalo} material={gold} position={[0,.258,-.005]} rotation-x={Math.PI/2}/>
    {[-1,1].map(side=><group key={side}>
      {[0,1,2].map(feather=><mesh key={feather} geometry={angelWing} material={plushWhite} position={[side*.055,-.018,-.055]}
        rotation-z={-side*(.76+feather*.32)} scale={1-feather*.13}/>)}
      <mesh geometry={angelWing} material={green} position={[side*.09,-.26,.15]} rotation-z={side*.19} scale={[.77,1.16,1]}/>
      <mesh geometry={bead} material={redVelvet} position={[side*.103,-.012,.09]} scale={[.065,.037,.035]}/>
      <mesh geometry={bead} material={skin} position={[side*.055,-.016,.123]} scale={.022}/>
    </group>)}
    <group position={[0,-.08,.077]} scale={.47}><MiniRibbon material={gold}/></group>
  </group>;
}

const litShell=new THREE.MeshPhysicalMaterial({color:'#d9ebfa',transparent:true,opacity:.53,metalness:.19,roughness:.24,clearcoat:1});
const litOutline=new THREE.Shape();
starPath(litOutline,1);
const litStar=new THREE.ExtrudeGeometry(litOutline,{depth:.035,bevelEnabled:true,bevelSize:.02,bevelThickness:.018,bevelSegments:1});
const topperBulbs=['#61a9ff','#ff7cdb','#5cfeb8','#ffdf91'].map(color=>new THREE.MeshBasicMaterial({color,toneMapped:false}));
export function IlluminatedTopper({reduced}:{reduced:boolean}){
  const lights=useRef<THREE.Group>(null);
  useFrame(({clock})=>{if(lights.current)lights.current.visible=reduced||Math.floor(clock.elapsedTime*2.7)%3!==2;});
  return <group dispose={null} position-y={.27}>
    <mesh geometry={litStar} material={litShell} position-z={-.028}/>
    <mesh geometry={topperStem} material={litShell} position-y={-.33}/>
    <group ref={lights} visible>{Array.from({length:10},(_,i)=>{
      const angle=Math.PI/2+i*Math.PI/5;
      const radius=i%2?.16:.30;
      return <mesh key={i} geometry={bead} material={topperBulbs[i%4]} position={[radius*Math.cos(angle),radius*Math.sin(angle),.036]} scale={.025}/>;
    })}</group>
  </group>;
}
