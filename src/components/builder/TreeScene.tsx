'use client';
import { Canvas, createPortal, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Environment, Lightformer, ContactShadows, useGLTF, useTexture } from '@react-three/drei';
import { Suspense, useEffect, useMemo, useRef, useLayoutEffect, useState, type ReactNode } from 'react';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type { OrbitControls as Controls } from 'three-stdlib';

import { availableLightModes, baseAsset, resolveVariant, treePresentation, variantBySku, type Asset, type BaseAsset, type Variant } from '@/lib/shop/catalog';
import {rooms,treeStage,type SceneLighting} from './stage';
import type {Point} from './tree-gestures';

import { branchRadius, branchTip, effectiveLightMode, LIGHTS, ORNAMENTS, ornamentPosition, ornamentSize, STARS, TREES, treeScale, type Creation, type Decoration, type LightSet, type LightSku, type Ornament, type Star as StarId, type Tree } from './catalog';
import {AngelTopper,CandyCane,GiftBox,Gingerbread,Holly,IlluminatedTopper,MiniBell,MiniDrum,MossHouse,PineCone,PlushFigure,Poinsettia,Reindeer,RibbonStar,Snowflake,SpiralDrop,WoodDisc} from './DecorativeModels';

function Foliage({tree,compact}:{tree:Tree;compact:boolean}){
 const needleMesh=useRef<THREE.InstancedMesh>(null);
 const branchMesh=useRef<THREE.InstancedMesh>(null);
 const blade=useMemo(()=>{
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute([
   0,-.5,0, -.85,-.19,0, .85,-.19,0, 0,-.14,.56, -.42,.23,.1, .42,.23,.1, 0,.5,.55,
  ],3));
  geometry.setIndex([0,3,1,0,2,3,1,3,4,3,2,5,4,3,6,3,5,6]);
  geometry.computeVertexNormals();
  return geometry;
 },[]);
 useEffect(()=>()=>blade.dispose(),[blade]);
 const data=useMemo(()=>{
  const needles:{start:THREE.Vector3;direction:THREE.Vector3;length:number;roll:number;width:number;tone:number;frost:number}[]=[];
  const branches:{start:THREE.Vector3;end:THREE.Vector3;thickness:number}[]=[];
  let seed=43;
  const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
  const twigCount=(compact?7:10)+(tree==='dense'||tree==='tippiSnow'||tree==='fullGreen'?2:tree==='burlap'||tree==='fir120'||tree==='compactGreen'?-3:0);
  const needlesPerTwig=compact||tree==='dense'?10:14;
  for(let tier=0;tier<16;tier++)for(let index=0;index<14;index++){
   const tip=branchTip(tree,tier,index);
   const end=new THREE.Vector3(tip.x,tip.y,tip.z);
   const start=new THREE.Vector3(0,tip.y+.12,0);
   const side=new THREE.Vector3(-Math.sin(tip.angle),0,Math.cos(tip.angle));
   const out=new THREE.Vector3(Math.cos(tip.angle),0,Math.sin(tip.angle));
   const crownScale=.46+.54*Math.min(1,Math.hypot(tip.x,tip.z)/.8);
   const droop=(tree==='alpine'?.17:.095)*(.68+random()*.72);
   const center=start.clone().lerp(end,.6);
   center.y-=droop*.68;
   branches.push({start,end:center,thickness:.016},{start:center,end,thickness:.009});
   for(let k=0;k<twigCount;k++){
    const t=.15+(k+.22+random()*.56)*(.84/twigCount);
    const foot=start.clone().lerp(end,t);
    foot.y-=Math.sin(Math.PI*t)*droop;
    for(const sign of [-1,1]){
     const width=(.19+.30*random())*(1-t*.60)*crownScale;
     const twig=out.clone().multiplyScalar((.14+.14*random())*crownScale).addScaledVector(side,sign*width);
     twig.y=(-.09+random()*.31)*(1-t*.42);
     branches.push({start:foot,end:foot.clone().add(twig),thickness:.004});
     const across=new THREE.Vector3(-twig.z,0,twig.x).normalize();
     for(let j=0;j<needlesPerTwig;j++){
      const f=(j+.35)/needlesPerTwig;
      for(const edge of [-1,1]){
       const root=foot.clone().addScaledVector(twig,f+edge*.017);
       const direction=twig.clone().normalize().multiplyScalar(.52+random()*.20)
        .addScaledVector(across,edge*(.32+random()*.44));
       direction.y=-.18+random()*.69;
       const length=(.081+random()*.14)*(1-f*.29)*(tree==='dense'?1.24:tree==='classic'?1.09:1);
       const frost=TREES[tree].frost&&t>.29&&direction.y>.10?Math.min(1,(t-.25)*1.38+random()*.34):0;
       needles.push({start:root,direction:direction.normalize(),length,roll:random()*Math.PI,width:.0044+random()*.0046,tone:random()*.64+t*.36,frost});
      }
     }
    }
   }
  }
  // Build the crown above the final suspension tier without moving any anchors.
  for(let k=0;k<48;k++){
   const t=k/47;
   const angle=k*2.39996;
   const start=new THREE.Vector3(0,5.27+t*.51,0);
   const radius=(1-t)*.32+.018;
   const twig=new THREE.Vector3(Math.cos(angle)*radius,.13*(1-t)+.017,Math.sin(angle)*radius);
   branches.push({start,end:start.clone().add(twig),thickness:.003});
   for(let j=0;j<(compact?10:16);j++){
    const f=(j+.2)/(compact?10:16);
    const turn=angle+(j%2===0?1:-1)*(.45+random()*.8);
    const direction=new THREE.Vector3(Math.cos(turn)*(1-t*.67),.25+random()*.62,Math.sin(turn)*(1-t*.67)).normalize();
    needles.push({start:start.clone().addScaledVector(twig,f),direction,length:(.066+random()*.068)*(1-t*.56),
     roll:random()*Math.PI,width:.0042+random()*.003,tone:.32+random()*.52,frost:TREES[tree].frost?.36+random()*.44:0});
   }
  }
  return {needles,branches};
 },[tree,compact]);
 useLayoutEffect(()=>{
  const obj=new THREE.Object3D();
  const up=new THREE.Vector3(0,1,0);
  const roll=new THREE.Quaternion();
  const model=TREES[tree];
  const color=new THREE.Color();
  const frost=new THREE.Color('#dfe6e4');
  data.needles.forEach((needle,i)=>{
   obj.position.copy(needle.start).addScaledVector(needle.direction,needle.length*.5);
   obj.quaternion.setFromUnitVectors(up,needle.direction).multiply(roll.setFromAxisAngle(up,needle.roll));
   const width=needle.width*(tree==='white'?1.2:tree==='dense'?1.26:1);
   obj.scale.set(width,needle.length,width);
   obj.updateMatrix();
   needleMesh.current?.setMatrixAt(i,obj.matrix);
   color.setHSL(model.hue-.015+needle.tone*.043,.34+needle.tone*.17,.151+needle.tone*.237,THREE.SRGBColorSpace);
   if(tree==='white')color.setHSL(.11,.10,.70+needle.tone*.24,THREE.SRGBColorSpace);
   else if(needle.frost)color.lerp(frost,tree==='tippiSnow'?Math.min(.88,needle.frost+.15):needle.frost*needle.frost);
   needleMesh.current?.setColorAt(i,color);
  });
  data.branches.forEach((branch,i)=>{
   const direction=branch.end.clone().sub(branch.start);
   obj.position.copy(branch.start).lerp(branch.end,.5);
   obj.quaternion.setFromUnitVectors(up,direction.clone().normalize());
   obj.scale.set(branch.thickness,direction.length(),branch.thickness);
   obj.updateMatrix();
   branchMesh.current?.setMatrixAt(i,obj.matrix);
  });
  for(const mesh of [needleMesh.current,branchMesh.current]){
   if(!mesh)continue;
   mesh.instanceMatrix.needsUpdate=true;
   if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
   mesh.computeBoundingSphere();
  }
 },[data,tree]);
 return <group>
  <instancedMesh ref={branchMesh} args={[undefined,undefined,data.branches.length]}><cylinderGeometry args={[.43,1,1,5]}/><meshStandardMaterial color={tree==='white'?'#d6d1c8':'#352c22'} roughness={.93}/></instancedMesh>
  <instancedMesh ref={needleMesh} args={[undefined,undefined,data.needles.length]} geometry={blade}>
   <meshStandardMaterial side={THREE.DoubleSide} roughness={.78} envMapIntensity={.28}
    emissive={tree==='white'?'#dce4ed':'#000000'} emissiveIntensity={tree==='white'?.20:0}/>
  </instancedMesh>
 </group>
}

function WireStar(){
 const geometry=useMemo(()=>{
  const points=Array.from({length:10},(_,index)=>{
   const angle=Math.PI/2+index*Math.PI/5;
   const radius=index%2?.205:.395;
   return new THREE.Vector3(Math.cos(angle)*radius*.92,Math.sin(angle)*radius+.48,0);
  });
  const outline=[...points,points[0]];
  const wires=outline.slice(1).flatMap((end,index)=>{
   const start=outline[index];
   return [
    new THREE.TubeGeometry(new THREE.LineCurve3(start,end),1,.006,5,false),
    ...Array.from({length:9},(_,strand)=>{
     const anchor=start.clone().lerp(end,(strand+1)/10);
     const middle=anchor.clone().lerp(new THREE.Vector3(0,.48,0),.52);
     middle.z=.042*Math.sin((strand+1)*Math.PI/10);
     return new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0,.48,0),middle,anchor),5,.0037,5,false);
    }),
   ];
  });
  const spring=Array.from({length:65},(_,index)=>{
   const t=index/64, angle=t*Math.PI*14, radius=.072*(1-t)+.014;
   return new THREE.Vector3(Math.cos(angle)*radius,t*.20,Math.sin(angle)*radius);
  });
  wires.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spring),96,.005,5,false));
  wires.push(new THREE.TubeGeometry(new THREE.LineCurve3(spring.at(-1)!,new THREE.Vector3(0,.32,0)),1,.005,5,false));
  const merged=mergeGeometries(wires);
  for(const wire of wires)wire.dispose();
  return merged;
 },[]);
 useEffect(()=>()=>geometry.dispose(),[geometry]);
 return <mesh geometry={geometry}><meshStandardMaterial color={STARS.wireGold.color} metalness={.65} roughness={.32}/></mesh>;
}

function Star({sku,reduced=true}:{sku:StarId;reduced?:boolean}){
 const product=STARS[sku];
 const geometry=useMemo(()=>{
  const vertices:number[]=[],indices:number[]=[];
  for(let i=0;i<product.points*2;i++){
   const a=Math.PI/2+i*Math.PI/product.points;
   const r=i%2?product.inner:sku==='silver'&&i%4===2?.31:.43;
   vertices.push(Math.cos(a)*r,Math.sin(a)*r,0);
  }
  const front=vertices.length/3;
  vertices.push(0,0,.15,0,0,-.10);
  for(let i=0;i<front;i++){const j=(i+1)%front;indices.push(front,i,j,front+1,j,i)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);
  const faceted=g.toNonIndexed();g.dispose();faceted.computeVertexNormals();return faceted;
 },[product,sku]);
 useEffect(()=>()=>geometry.dispose(),[geometry]);
 if(sku==='angel') return <AngelTopper/>;
 if(sku==='illuminated') return <IlluminatedTopper reduced={reduced}/>;
 if(sku==='wireGold') return <WireStar/>;
 if(sku==='redRibbon'||sku==='goldRibbon') return <RibbonStar red={sku==='redRibbon'}/>;
 if(sku==='silverGlitter') return <group position-y={.31}>
  <mesh geometry={geometry}><meshStandardMaterial map={patternMap('glitter',product.color)} metalness={.68} roughness={.42}/></mesh>
  <mesh position-y={-.37}><cylinderGeometry args={[.024,.032,.18,12]}/><meshStandardMaterial color={product.color} metalness={.55}/></mesh>
 </group>;
 return <mesh geometry={geometry}><meshStandardMaterial color={product.color} metalness={.88} roughness={.28} envMapIntensity={1.16}/></mesh>;
}

const glassFinish={metalness:.13,roughness:.19,clearcoat:.92,clearcoatRoughness:.16,ior:1.48};
const brushedFinish={metalness:.79,roughness:.30,clearcoat:.19};
const pearlFinish={metalness:.04,roughness:.33,clearcoat:.41,iridescence:.14};
const matteFinish={metalness:0,roughness:.82,sheen:.85,sheenRoughness:.76};
const kitFinishes=[brushedFinish,{...pearlFinish,roughness:.55},{...brushedFinish,roughness:.14}];
const threeFinishes=['matte','glitter','mirror'] as const;

function makeBaubleGeometry(shape:string){
  if(shape==='finial'){
   const profile=new THREE.SplineCurve([[0,-.25],[.036,-.18],[.086,-.11],[.137,-.025],[.123,.06],[.079,.118],[.025,.163],[0,.167]].map(([x,y])=>new THREE.Vector2(x,y)));
   return new THREE.LatheGeometry(profile.getPoints(34).map(p=>new THREE.Vector2(Math.max(0,p.x),p.y)),48);
  }
  if(shape==='filigree'){
   const loops=Array.from({length:18},(_,index)=>{
    const ring=Math.floor(index/6);
    const origin=(index%6)*Math.PI/3+ring*.37;
    const points=Array.from({length:28},(_,step)=>{
     const phase=step/27*Math.PI*2;
     const latitude=(ring-1)*.71+.38*Math.sin(phase);
     const longitude=origin+.51*Math.cos(phase)+.18*Math.sin(phase*2);
     return new THREE.Vector3(.145*Math.cos(latitude)*Math.cos(longitude),.145*Math.sin(latitude),.145*Math.cos(latitude)*Math.sin(longitude));
    });
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),30,.006,5,false);
   });
   const geometry=mergeGeometries(loops);
   loops.forEach(loop=>loop.dispose());
   return geometry;
  }
  const sphere=new THREE.SphereGeometry(.146,32,20);
  if(shape==='ribbed'){
   const p=sphere.attributes.position;
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i);
    const scale=1+.09*Math.cos(12*Math.atan2(z,x));
    p.setXYZ(i,x*scale,p.getY(i)*1.07,z*scale);
   }
   sphere.computeVertexNormals();
  }
  return sphere;
}
const baubleGeometry={plain:makeBaubleGeometry('plain'),ribbed:makeBaubleGeometry('ribbed'),finial:makeBaubleGeometry('finial'),filigree:makeBaubleGeometry('filigree')};
const baubleCap=new THREE.CylinderGeometry(.031,.042,.029,16);
const baubleRim=new THREE.TorusGeometry(.039,.0025,5,16);
const baubleLoop=new THREE.TorusGeometry(.017,.0034,6,16);
const capMetal=new THREE.MeshStandardMaterial({color:'#bf965c',metalness:.89,roughness:.33});
const hanger=new THREE.CylinderGeometry(.006,.006,1,6);
const hangerMetal=new THREE.MeshStandardMaterial({color:'#ad8a4e',metalness:.38,roughness:.45});
const ballMaterials=new Map<string,THREE.MeshPhysicalMaterial>();

type Pattern = 'glitter'|'ribbons'|'bands'|'stars'|'lattice'|'pearls'|'trim';
const patternMaps=new Map<string,THREE.DataTexture>();
function patternMap(pattern:Pattern,color:string) {
 const key=pattern+color;
 const cached=patternMaps.get(key);
 if(cached) return cached;
 const size=128;
 const data=new Uint8Array(size*size*4);
 const tint=new THREE.Color(color).convertLinearToSRGB();
 const trim=new THREE.Color('#d2aa56').convertLinearToSRGB();
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x/size,v=y/size;
  const noise=((x*73+y*151+x*y*83)%181)/180;
  const mark=pattern==='ribbons' ? Math.sin(u*4*Math.PI)>.34
    : pattern==='bands' ? Math.abs(v-.36)<.054||Math.abs(v-.64)<.054
    : pattern==='stars' ? Math.abs(Math.sin(u*24*Math.PI)*Math.sin(v*14*Math.PI))<.18
    : pattern==='lattice' ? Math.min(Math.abs(Math.sin((u+v)*24*Math.PI)),Math.abs(Math.sin((u-v)*24*Math.PI)))<.24
    : pattern==='pearls' ? Math.sin((u+v)*14*Math.PI)>.94&&Math.cos((u-v)*52*Math.PI)>.14
    : noise>.88;
  const amount=mark?(pattern==='ribbons'||pattern==='pearls'?.75:.48):-.08+noise*.15;
  const base=pattern==='trim'&&(Math.abs(u-.18)<.07||Math.abs(u-.82)<.07)?trim:tint;
  const offset=(y*size+x)*4;
  [base.r,base.g,base.b].forEach((channel,i)=>{data[offset+i]=Math.round(255*THREE.MathUtils.clamp(channel+(1-channel)*amount,0,1));});
  data[offset+3]=255;
 }
 const texture=new THREE.DataTexture(data,size,size);
 texture.colorSpace=THREE.SRGBColorSpace;
 texture.minFilter=THREE.LinearMipmapLinearFilter;
 texture.magFilter=THREE.LinearFilter;
 texture.generateMipmaps=true;
 texture.needsUpdate=true;
 patternMaps.set(key,texture);
 return texture;
}

const assorted:Partial<Record<Ornament,readonly (Pattern|'matte'|'mirror'|'ribbed'|'filigree')[]>>={
 redSmall:['matte','ribbed','glitter','mirror'],
 goldSmall:['matte','ribbed','glitter','mirror'],
 festiveSmall:['glitter','stars','mirror','ribbons','lattice','bands'],
 champagnePearls:['glitter','lattice','pearls'],
 circusGold:['ribbons','glitter','matte','glitter','ribbons','ribbons'],
 navyBalls:threeFinishes,
 wineBalls:threeFinishes,
 crimsonBalls:threeFinishes,
 lilacMix:['ribbed','filigree','glitter','lattice'],
};

function Bauble({sku,piece=0}:{sku:Decoration['sku'];piece?:number}){
 const product=ORNAMENTS[sku];
 const designs=assorted[sku];
 const index=piece%(designs?.length??3);
 const design=designs?.[index];
 const geometry=product.shape==='finial'?baubleGeometry.finial
   :product.shape==='filigree'||design==='filigree'?baubleGeometry.filigree
   :product.shape==='ribbed'||design==='ribbed'?baubleGeometry.ribbed:baubleGeometry.plain;
 const key=sku+':'+index;
 let material=ballMaterials.get(key);
 if(!material){
  const tint=sku==='festiveSmall'&&index%2===0?'#d6ab54':product.color;
  const pattern=design&&design!=='matte'&&design!=='mirror'&&design!=='ribbed'&&design!=='filigree'?design:undefined;
  const finish=product.shape==='mirror'?kitFinishes[2]:product.shape==='smooth'?kitFinishes[index]:design==='matte'?matteFinish
    :design==='mirror'?kitFinishes[2]:pattern||design==='ribbed'||product.shape==='ribbed'?brushedFinish
    :sku==='pearl'||product.shape==='pearlescent'?pearlFinish:sku==='blush'||product.shape==='velvet'?matteFinish
    :product.shape==='filigree'||design==='filigree'?brushedFinish
    :product.shape==='iridescent'?{...glassFinish,transparent:true,opacity:.52,iridescence:1,iridescenceIOR:1.35,iridescenceThicknessRange:[140,430] as [number,number]}
    :glassFinish;
  material=new THREE.MeshPhysicalMaterial({color:pattern?'#ffffff':tint,sheenColor:tint,
    map:pattern?patternMap(pattern,tint):null,envMapIntensity:1.13,...finish});
  ballMaterials.set(key,material);
 }
 return <group dispose={null}>
  <mesh geometry={geometry} material={material}/>
  <mesh position={[0,.160,0]} geometry={baubleCap} material={capMetal}/>
  <mesh position={[0,.146,0]} rotation={[Math.PI/2,0,0]} geometry={baubleRim} material={capMetal}/>
  <mesh position={[0,.191,0]} geometry={baubleLoop} material={capMetal}/>
 </group>;
}

function Santa({color}:{color:string}){
 const {scene}=useGLTF('/models/santa.glb');
 const cloth=useTexture('/models/velour-normal.jpg');
 const {model,coat}=useMemo(()=>{
  const model=scene.clone(true);
  let coat:THREE.MeshStandardMaterial|undefined;
  model.traverse(object=>{
   if(object instanceof THREE.Mesh && object.material.name==='Coat fabric'){
    coat??=object.material.clone() as THREE.MeshStandardMaterial;
    coat.color.set(color);
    coat.normalMap=cloth;
    coat.normalScale.set(.18,.18);
    coat.roughness=.91;
    object.material=coat;
   }
  });
  return {model,coat};
 },[scene,color,cloth]);
 useEffect(()=>()=>coat?.dispose(),[coat]);
 return <primitive object={model}/>;
}

let sharedRibbon:THREE.BufferGeometry|undefined;
function Bow({gold=false,glitter=false,trim=false}:{gold?:boolean;glitter?:boolean;trim?:boolean}){
 const velvet=useTexture('/models/velour-normal.jpg');
 const ribbon=useMemo(()=>{
  if(sharedRibbon) return sharedRibbon;
  const positions:number[]=[];
  const uv:number[]=[];
  const indices:number[]=[];
  for(let strip=0;strip<4;strip++){
   const side=strip%2===0?1:-1;
   const start=positions.length/3;
   for(let step=0;step<=32;step++){
    const t=step/32;
    const loop=strip<2;
    const x=loop?Math.sin(t*Math.PI)*.235:.021+.082*t+.021*Math.sin(t*Math.PI*2);
    const y=loop?.056*Math.sin(t*Math.PI)+.035*Math.sin(t*Math.PI*2):-.021-.201*t;
    const z=loop?.063*Math.sin(t*Math.PI*2):.045*Math.sin(t*5);
    const width=loop?.017+.049*Math.sin(t*Math.PI):.033+.005*t;
    for(let edge=-1;edge<=1;edge++){
     positions.push(side*(x+(loop?0:edge*width)),y+(loop?edge*width:0),z+edge*edge*.009);
     uv.push((edge+1)*.5,t);
    }
    if(step===0)continue;
    const k=start+step*3;
    for(let edge=0;edge<2;edge++)indices.push(k+edge-3,k+edge,k+edge+1,k+edge-3,k+edge+1,k+edge-2);
   }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  sharedRibbon=geometry;
  return geometry;
 },[]);
 return <group>
  <mesh><primitive attach="geometry" object={ribbon}/><meshPhysicalMaterial side={THREE.DoubleSide} color={gold?'#cda34e':glitter||trim?'#ffffff':'#651326'} map={glitter?patternMap('glitter','#721025'):trim?patternMap('trim','#a61d2e'):null} normalMap={velvet} normalScale={[.34,.28]} roughness={gold||glitter?.45:.86} metalness={gold||glitter?.48:0} sheen={.72} sheenColor={gold?'#e3c374':'#a94350'} sheenRoughness={.82}/></mesh>
  <mesh scale={[.043,.048,.033]}><sphereGeometry args={[1,16,12]}/><meshPhysicalMaterial color={gold?'#cda34e':'#79152b'} metalness={gold?.48:0} roughness={gold?.45:.76} sheen={.8} sheenColor={gold?'#e3c374':'#c15269'}/></mesh>
 </group>;
}

function ProductOrnament({sku,piece}:{sku:Ornament;piece?:number}){
 const product=ORNAMENTS[sku];
 if(product.shape==='santa')return <Suspense fallback={null}><Santa color={product.color}/></Suspense>;
 if(product.shape==='bow')return <Suspense fallback={null}><Bow gold={sku==='goldRibbon'} glitter={sku==='wineBow'||sku==='wineBowLarge'} trim={sku==='velvetTrimBow'}/></Suspense>;
 if(product.shape==='bell')return <MiniBell/>;
 if(product.shape==='cone')return <PineCone/>;
 if(product.shape==='snowflake')return <Snowflake/>;
 if(product.shape==='flower')return <Poinsettia/>;
 if(product.shape==='holly')return <Holly/>;
 if(product.shape==='plush')return <PlushFigure piece={piece??0}/>;
 if(product.shape==='candy')return <CandyCane/>;
 if(product.shape==='gift')return <GiftBox piece={piece??0}/>;
 if(product.shape==='drum')return <MiniDrum/>;
 if(product.shape==='gingerbread')return <Gingerbread/>;
 if(product.shape==='reindeer')return <Reindeer/>;
 if(product.shape==='drop')return <SpiralDrop piece={piece??0}/>;
 if(product.shape==='woodDisc')return <WoodDisc/>;
 if(product.shape==='mossHouse')return <MossHouse/>;
 return <Bauble sku={sku} piece={piece}/>;
}

function ornamentTransform(item:Decoration,tree:Tree,height:Creation['height']){
 const pos=ornamentPosition(item,tree,height);
 const top=new THREE.Vector3(pos.tip.x,pos.tip.y,pos.tip.z);
 const ornament=ORNAMENTS[item.sku];
 const {shape}=ornament;
 const modelSize=shape==='bow'?.47:shape==='holly'?.42:.292;
 const size=ornamentSize(item.sku,item.finishIndex??item.id);
 const scale = size ? size*.032/modelSize/treeScale(height)
   : item.sku==='goldRibbon' ? .35/treeScale(height) : shape==='smooth' ? .89/treeScale(height) : 1;
 const ringHeight=(shape==='santa'?.261:shape==='bow'?.09:.204)*scale;
 const ring=new THREE.Vector3(pos.x,pos.y+ringHeight,pos.z);
 const middle=top.clone().lerp(ring,.5);
 const wire=ring.clone().sub(top);
 const orientation=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),wire.clone().normalize());
 return {pos,scale,middle,orientation,length:wire.length()};
}

function OrnamentModel({item,tree,height}:{item:Decoration;tree:Tree;height:Creation['height']}){
 const {pos,scale,middle,orientation,length}=ornamentTransform(item,tree,height);
 return <>
  <mesh position={middle} quaternion={orientation} scale-y={length} geometry={hanger} material={hangerMetal} dispose={null}/>
  <group position={[pos.x,pos.y,pos.z]} rotation={[0,Math.PI/2-pos.angle,0]} scale={scale} name={item.sku}><ProductOrnament sku={item.sku} piece={item.finishIndex??item.id}/></group>
 </>;
}

function OrnamentBatch({items,tree,height}:{items:Decoration[];tree:Tree;height:Creation['height']}){
 const prototype=useRef<THREE.Group>(null);
 const output=useRef<THREE.Group>(null);
 const invalidate=useThree(state=>state.invalidate);
 const first=items[0];
 useLayoutEffect(()=>{
  const source=prototype.current;
  const destination=output.current;
  if(!source||!destination)return;
  source.updateWorldMatrix(true,true);
  const inverse=source.matrixWorld.clone().invert();
  const transforms=items.map(item=>ornamentTransform(item,tree,height));
  const instanceMatrices=transforms.map(({pos,scale})=>new THREE.Matrix4().compose(
    new THREE.Vector3(pos.x,pos.y,pos.z),
    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.PI/2-pos.angle),
    new THREE.Vector3(scale,scale,scale)));
  const batches:THREE.InstancedMesh[]=[];
  const instance=(geometry:THREE.BufferGeometry,material:THREE.Material|THREE.Material[],matrices:THREE.Matrix4[])=>{
    const mesh=new THREE.InstancedMesh(geometry,material,matrices.length);
    matrices.forEach((matrix,index)=>mesh.setMatrixAt(index,matrix));
    mesh.instanceMatrix.needsUpdate=true;
    mesh.computeBoundingSphere();
    batches.push(mesh);
    destination.add(mesh);
  };
  source.traverse(object=>{
    if(!(object instanceof THREE.Mesh))return;
    const relative=inverse.clone().multiply(object.matrixWorld);
    instance(object.geometry,object.material,instanceMatrices.map(matrix=>matrix.clone().multiply(relative)));
  });
  if(ORNAMENTS[first.sku].shape!=='holly')instance(hanger,hangerMetal,transforms.map(({middle,orientation,length})=>
    new THREE.Matrix4().compose(middle,orientation,new THREE.Vector3(1,length,1))));
  invalidate();
  return ()=>{for(const mesh of batches){destination.remove(mesh);mesh.dispose();}};
 },[items,tree,height,first.sku,invalidate]);
 return <group dispose={null}><group visible={false} ref={prototype}>
   <ProductOrnament sku={first.sku} piece={first.finishIndex??first.id}/>
 </group><group ref={output}/></group>;
}

function Ornaments({decorations,tree,height}:{decorations:Decoration[];tree:Tree;height:Creation['height']}){
 const {batches,individual}=useMemo(()=>{
  const batches=new Map<string,Decoration[]>();
  const individual:Decoration[]=[];
  for(const item of decorations){
   const shape=ORNAMENTS[item.sku].shape;
   if(shape==='santa'||shape==='bow'||shape==='iridescent'){individual.push(item);continue;}
   const designs=assorted[item.sku]?.length??(shape==='plush'||shape==='gift'||shape==='drop'?4:shape==='smooth'?3:1);
   const key=item.sku+':'+(item.finishIndex??item.id)%designs;
   const batch=batches.get(key);
   if(batch)batch.push(item);
   else batches.set(key,[item]);
  }
  return {batches,individual};
 },[decorations]);
 return <>
  {[...batches].map(([key,items])=><OrnamentBatch key={key} items={items} tree={tree} height={height}/>)}
  {individual.map(item=><OrnamentModel key={item.id} item={item} tree={tree} height={height}/>)}
 </>;
}

function LightWire({lights,slot=0,tree,scale=1,compact,reduced}:{lights:LightSet;slot?:number;tree?:Tree;scale?:number;compact:boolean;reduced:boolean}){
 const bulbs=useRef<THREE.InstancedMesh>(null);
 const model=LIGHTS[lights.sku];
 const globe='globe' in model&&model.globe;
 const variant=resolveVariant(`lights:${lights.sku}`,lights.variantSku)?.variant;
 const cableLength=variant?.lightSpecs?.length??('length' in model?model.length:10);
 const cable=useMemo(()=>{
  const turns=Math.max(1,Math.min(18,cableLength/(2.22*scale*(tree?TREES[tree].width:1))));
  const points=Array.from({length:241},(_,i)=>{
   const t=i/240;
   if(!tree){
    const angle=t*Math.PI*6;
    return new THREE.Vector3(Math.cos(angle)*(.32+t*.29),Math.sin(angle)*(.26+t*.23),.16*Math.cos(angle*.43));
   }
   const y=.56+slot*.09+t*(4.95-slot*.12);
   const angle=t*Math.PI*2*turns+slot*Math.PI/2;
   const radius=branchRadius(y,tree)*(1+.052*Math.sin(angle*3+t*12))+.052+slot*.024;
   return new THREE.Vector3(Math.cos(angle)*radius,y+.042*Math.sin(angle*2.4),Math.sin(angle)*radius);
  });
  return new THREE.CatmullRomCurve3(points);
 },[cableLength,scale,slot,tree]);
 const bulbCount=variant?.lightSpecs?.bulbs??('bulbs' in model?model.bulbs:tree?174:42);
 const count=Math.min(bulbCount,compact?144:240);
 const palette=model.colors;
 const colors=useMemo(()=>palette.map(color=>new THREE.Color(color)),[palette]);
 const workingColor=useMemo(()=>new THREE.Color(),[]);
 const allowed=availableLightModes(variant);
 const mode=effectiveLightMode(allowed.includes(lights.mode)?lights.mode:allowed[1],reduced);
 useLayoutEffect(()=>{
  if(!bulbs.current)return;
  const marker=new THREE.Object3D();
  for(let i=0;i<count;i++){
   marker.position.copy(cable.getPointAt(i/Math.max(1,count-1)));
   marker.updateMatrix();
   bulbs.current.setMatrixAt(i,marker.matrix);
   workingColor.copy(colors[i%colors.length]).multiplyScalar(mode==='off'?.28:1.07);
   bulbs.current.setColorAt(i,workingColor);
  }
  bulbs.current.instanceMatrix.needsUpdate=true;
  if(bulbs.current.instanceColor)bulbs.current.instanceColor.needsUpdate=true;
  bulbs.current.computeBoundingSphere();
 },[cable,colors,count,mode,workingColor]);
 useFrame(({clock})=>{
  if(mode!=='twinkle'||!bulbs.current?.instanceColor)return;
  for(let i=0;i<count;i++){
   const wave=variant?.lightBehavior==='flash'?(Math.sin(clock.elapsedTime*5+slot*.41)>0?1:.12)
     :lights.sku==='effects'?(Math.sin(clock.elapsedTime*2.4+(i%2)*Math.PI)>0?1:0)
     :(1+Math.sin(clock.elapsedTime*1.8+i*2.39996))*.5;
   bulbs.current.setColorAt(i,workingColor.copy(colors[i%colors.length]).multiplyScalar(variant?.lightBehavior==='flash'?wave:.52+wave*.62));
  }
  bulbs.current.instanceColor.needsUpdate=true;
 });
 return <group>
  <mesh><tubeGeometry args={[cable,tree?(compact?144:260):160,tree?.008:.014,5,false]}/><meshStandardMaterial color={variant?.lightSpecs?.wire??('wire' in model?model.wire:'#203b2c')} roughness={.77}/></mesh>
  <instancedMesh ref={bulbs} args={[undefined,undefined,count]}>
   {cableLength===20||variant?.lightSpecs?.bulbShape==='capsule'?<capsuleGeometry args={[.014/scale,.032/scale,3,7]}/>:<sphereGeometry args={[globe?.065/scale:tree?.025:.046,10,7]}/>}
   {mode==='off'?<meshStandardMaterial roughness={.37} metalness={.09}/>:<meshBasicMaterial toneMapped={false}/>}
  </instancedMesh>
 </group>;
}

function DecorativeCord({spec,beads,tree,slot,scale,compact}:{
 spec:NonNullable<Variant['garlandSpecs']>;beads:boolean;tree:Tree;slot:number;scale:number;compact:boolean;
}){
 const fibers=useRef<THREE.InstancedMesh>(null);
 const diameter=spec.diameter*.032/scale;
 const count=beads?Math.min(compact?360:750,Math.round(spec.length*100/spec.diameter))
   :Math.min(compact?460:1000,Math.round(spec.length*(compact?190:400)));
 const curve=useMemo(()=>{
  const targetLength=spec.length/(.32*scale);
  let remaining=targetLength;
  const points:THREE.Vector3[]=[];
  for(let i=0;i<=320;i++){
   const turn=i/36;
   const angle=turn*Math.PI*2+slot*Math.PI/2+.37;
   const y=.82+Math.min(4.05,turn*.8)+slot*.18+.065*Math.sin(angle);
   const radius=branchRadius(y,tree)+diameter*.24+.024+slot*.03;
   const point=new THREE.Vector3(Math.cos(angle)*radius,y,Math.sin(angle)*radius);
   const previous=points.at(-1);
   if(previous){
    const segment=point.distanceTo(previous);
    if(segment>=remaining){points.push(previous.clone().lerp(point,remaining/segment));break;}
    remaining-=segment;
   }
   points.push(point);
  }
  return new THREE.CatmullRomCurve3(points);
 },[spec.length,scale,tree,slot,diameter]);
 useLayoutEffect(()=>{
  if(!fibers.current)return;
  const marker=new THREE.Object3D();
  const up=new THREE.Vector3(0,1,0);
  const direction=new THREE.Vector3();
  const tone=new THREE.Color(spec.color);
  const white=new THREE.Color('#f4f3e7');
  for(let i=0;i<count;i++){
   const t=i/Math.max(1,count-1);
   marker.position.copy(curve.getPointAt(t));
   if(!beads){
    const angle=i*2.39996;
    direction.set(Math.cos(angle),Math.sin(angle*.77)*.65,Math.sin(angle)).normalize();
    marker.position.addScaledVector(direction,diameter*.22);
    marker.quaternion.setFromUnitVectors(up,direction);
    marker.scale.y=.75+(i%7)*.07;
   }
   marker.updateMatrix();
   fibers.current.setMatrixAt(i,marker.matrix);
   fibers.current.setColorAt(i,spec.frost&&i%5<2?white:tone);
  }
  fibers.current.instanceMatrix.needsUpdate=true;
  fibers.current.instanceColor!.needsUpdate=true;
  fibers.current.computeBoundingSphere();
 },[beads,count,curve,diameter,spec.color,spec.frost]);
 return <group>
  <mesh><tubeGeometry args={[curve,compact?90:160,beads?.013:diameter*.12,5,false]}/><meshStandardMaterial color={spec.color} roughness={.65}/></mesh>
  <instancedMesh ref={fibers} args={[undefined,undefined,count]}>
   {beads?<sphereGeometry args={[diameter*.53,8,6]}/>:<cylinderGeometry args={[diameter*.027,diameter*.04,diameter*.65,3]}/>}
   <meshStandardMaterial roughness={beads?.29:.53} metalness={spec.metallic?.49:.04}/>
  </instancedMesh>
 </group>;
}

function SnowCover({radius,compact}:{radius:number;compact:boolean}){
 const flakes=useRef<THREE.InstancedMesh>(null);
 const count=compact?250:520;
 useLayoutEffect(()=>{
  if(!flakes.current)return;
  const marker=new THREE.Object3D();
  for(let i=0;i<count;i++){
   const angle=i*2.39996;
   const distance=radius*(.59+.44*Math.sqrt(i/count)+.04*Math.sin(i*7));
   marker.position.set(Math.cos(angle)*distance,.047+(i%5)*.003,Math.sin(angle)*distance);
   marker.rotation.y=i*.89;
   const size=.65+(i%13)*.078;
   marker.scale.set(size,size*.28,size*.78);
   marker.updateMatrix();
   flakes.current.setMatrixAt(i,marker.matrix);
  }
  flakes.current.instanceMatrix.needsUpdate=true;
  flakes.current.computeBoundingSphere();
 },[count,radius]);
 return <instancedMesh ref={flakes} args={[undefined,undefined,count]}>
  <sphereGeometry args={[.039,5,4]}/>
  <meshStandardMaterial color="#f1f4f7" roughness={.87}/>
 </instancedMesh>;
}

function Camera({zoom,rotate,reduced,support,compare,headroom,focusHeight,origin,yaw}:{zoom:number;rotate:boolean;reduced:boolean;support:number;compare:boolean;headroom:number;focusHeight?:number;origin?:Point;yaw:number}){
 const ref=useRef<Controls>(null);
 const previousYaw=useRef(yaw);
 const size=useThree(state=>state.size);
 const invalidate=useThree(state=>state.invalidate);
 const framingZoom=Math.min(Math.max(1,size.height-headroom)/treeStage.verticalSpan,size.width/treeStage.horizontalSpan);
 const center=framingZoom>0?(support-.5)*size.height/framingZoom/Math.cos(treeStage.tilt):0;
 const angle=Math.PI/2-treeStage.tilt;
 useLayoutEffect(()=>{
  const controls=ref.current;
  if(!controls)return;
  const camera=controls.object as THREE.OrthographicCamera;
  camera.zoom=framingZoom;
  if(compare)camera.position.set(0,center+Math.sin(treeStage.tilt)*15,Math.cos(treeStage.tilt)*15);
  else camera.position.y+=center-controls.target.y;
  controls.target.y=center;
  camera.updateProjectionMatrix();
  controls.update();
  invalidate();
 },[framingZoom,center,compare,invalidate]);
 useEffect(()=>{invalidate()},[invalidate,zoom,focusHeight,origin,yaw]);
 useFrame((_,dt)=>{
  const controls=ref.current;
  if(!controls||framingZoom<=0)return;
  const camera=controls.object as THREE.OrthographicCamera;
  const desired=framingZoom*zoom;
  const targetCenter=focusHeight??center/zoom;
  const rotation=compare?0:yaw-previousYaw.current;
  previousYaw.current=yaw;
  if(rotation){
   camera.position.sub(controls.target).applyAxisAngle(camera.up,rotation).add(controls.target);
  }
  if(origin&&!compare){
   camera.zoom=desired;
   camera.position.y+=targetCenter-controls.target.y;
   controls.target.y=targetCenter;
   camera.setViewOffset(size.width,size.height,(.5-origin.x)*size.width,(support-origin.y)*size.height,size.width,size.height);
   controls.update();
   return;
  }
  if(camera.view?.enabled)camera.clearViewOffset();
  if(Math.abs(camera.zoom-desired)<.01&&Math.abs(controls.target.y-targetCenter)<.002){
   if(rotation)controls.update();
   return;
  }
  const nextZoom=THREE.MathUtils.damp(camera.zoom,desired,10,dt);
  const smoothCenter=THREE.MathUtils.damp(controls.target.y,targetCenter,10,dt);
  camera.zoom=reduced||Math.abs(nextZoom-desired)<.01?desired:nextZoom;
  const nextCenter=reduced||Math.abs(smoothCenter-targetCenter)<.002?targetCenter:smoothCenter;
  camera.position.y+=nextCenter-controls.target.y;
  controls.target.y=nextCenter;
  camera.updateProjectionMatrix();
  controls.update();
  if(camera.zoom!==desired||nextCenter!==targetCenter)invalidate();
 });
 return <OrbitControls ref={ref} enablePan={false} enableZoom={false} enableRotate={!compare} minPolarAngle={angle} maxPolarAngle={angle}
  autoRotate={rotate&&!reduced&&!compare} autoRotateSpeed={.48} enableDamping={!reduced&&!compare}/>;
}

function TreeSkirt({width,style}:{width:number;style:'plush'|'printed'}){
 const cloth=useTexture('/models/velour-normal.jpg');
 const printed=useTexture(style==='printed'?'/models/natal-skirt.webp':'/models/velour-normal.jpg');
 if(style==='printed')printed.colorSpace=THREE.SRGBColorSpace;
 const plush=style==='plush';
 const geometry=useMemo(()=>{
  const vertices:number[]=[],uv:number[]=[],indices:number[]=[];
  for(let band=0;band<=12;band++){
   const t=band/12;
   for(let i=0;i<=80;i++){
    const a=i/80*Math.PI*2;
    const fold=Math.sin(a*13+.47*t)+.38*Math.sin(a*21-t*2);
    const radius=(.13+t*(1.72*width-.13))*(1+.026*t*fold);
    vertices.push(Math.cos(a)*radius,.052+.096*(1-t)+Math.sin(Math.PI*t)*fold*.035,Math.sin(a)*radius);
    const uvRadius=(.13+t*(1.72*width-.13))/(1.72*width)*.5;
    uv.push(.5+Math.cos(a)*uvRadius,.5-Math.sin(a)*uvRadius);
    if(band&&i){
     const k=band*81+i;
     indices.push(k-82,k,k-81,k-82,k-1,k);
    }
   }
  }
  const mesh=new THREE.BufferGeometry();
  mesh.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  mesh.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  mesh.setIndex(indices);mesh.computeVertexNormals();
  return mesh;
 },[width]);
 useEffect(()=>()=>geometry.dispose(),[geometry]);
 return <mesh geometry={geometry}><meshPhysicalMaterial color={style==='printed'?'#ffffff':'#eee8df'}
  map={style==='printed'?printed:null} side={THREE.DoubleSide} roughness={.96} normalMap={cloth} normalScale={plush?[.65,.58]:[.22,.22]}
  sheen={plush?.7:.21} sheenColor={plush?'#ffffff':'#622034'} sheenRoughness={.88}/></mesh>;
}

const burlapSack=new THREE.LatheGeometry([[.32,.04],[.46,.07],[.53,.14],[.55,.28],[.49,.42],
  [.34,.54],[.28,.62],[.43,.70],[.4,.75]].map(([x,y])=>new THREE.Vector2(x,y)),24);
const burlapCord=new THREE.TorusGeometry(.294,.032,7,24);
function BurlapBase(){
 const weave=useTexture('/models/velour-normal.jpg');
 return <group dispose={null}>
  <mesh geometry={burlapSack}><meshStandardMaterial color="#ae8c60" normalMap={weave} normalScale={[.65,.68]} roughness={1} side={THREE.DoubleSide}/></mesh>
  <mesh geometry={burlapCord} position-y={.6} rotation-x={Math.PI/2}><meshStandardMaterial color="#96764c" roughness={1}/></mesh>
 </group>;
}

function TreeModel({tree,compact,base}:{tree:Tree;compact:boolean;base?:{width:number;style:BaseAsset}}){
 const white=tree==='white';
 const tabletop=tree==='burlap';
 const plasticStand=tree==='fir120'||tree==='compactGreen';
 return <group>
  <Foliage tree={tree} compact={compact}/>
  <mesh position={[0,2.7,0]}><cylinderGeometry args={[.032,.13,5.2,10]}/><meshStandardMaterial color={white?'#c4bfb3':'#3b3025'} roughness={.92}/></mesh>
  {tabletop?<Suspense fallback={null}><BurlapBase/></Suspense>
   :(plasticStand?[0,1,2]:[0,1]).map(index=><group key={index} rotation-y={index*(plasticStand?Math.PI*2/3:Math.PI/2)}>
    <mesh position={[plasticStand?.55:0,.104,0]}><boxGeometry args={[plasticStand?1.1:1.4,.065,.092]}/><meshStandardMaterial color={white?'#d1d0c8':plasticStand?'#243d31':'#252a27'} roughness={.64} metalness={plasticStand?0:.47}/></mesh>
   </group>)}
  {base&&<Suspense fallback={null}><TreeSkirt width={base.width}
    style={base.style==='base:printed'?'printed':'plush'}/></Suspense>}
 </group>;
}

export type PreviewAsset = Asset;

function PreviewModel({asset}:{asset:PreviewAsset}){
 if(asset.startsWith('tree:'))return <TreeModel tree={asset.slice(5) as Tree} compact={false}/>;
 if(asset.startsWith('star:'))return <Star sku={asset.slice(5) as StarId}/>;
 if(asset.startsWith('lights:'))return <LightWire lights={{sku:asset.slice(7) as LightSku,mode:'steady'}} compact reduced/>;
 if(asset==='base:plush'||asset==='base:printed')return <TreeSkirt width={1.44/1.72} style={asset==='base:plush'?'plush':'printed'}/>;
 if(asset==='snow:flakes')return <SnowCover radius={1} compact/>;
 if(asset.startsWith('garland:'))return <DecorativeCord spec={{length:2,diameter:asset==='garland:beads'?.6:7,color:'#cbb780'}} beads={asset==='garland:beads'} tree="classic" slot={0} scale={1} compact/>;
 return <ProductOrnament sku={asset.slice(9) as Ornament}/>;
}

const captureSize=640;

function Capture({asset,onImage}:{asset:PreviewAsset;onImage:(key:PreviewAsset,url:string)=>void}){
 const stage=useMemo(()=>new THREE.Scene(),[]);
 const camera=useMemo(()=>new THREE.OrthographicCamera(-1,1,1,-1,.01,60),[]);
 const target=useMemo(()=>new THREE.WebGLRenderTarget(captureSize,captureSize,{depthBuffer:true}),[]);
 const {scene}=useThree();
 const finished=useRef(false);
 const age=useRef(0);
 const group=useRef<THREE.Group>(null);
 useEffect(()=>()=>target.dispose(),[target]);
 useFrame(({gl,invalidate})=>{
  if(finished.current)return;
  invalidate();
  if(!group.current||!scene.environment)return;
  // The GLB and instanced foliage may resolve after this portal mounts.
  if(++age.current<3)return;
  const box=new THREE.Box3().setFromObject(group.current,true);
  if(box.isEmpty())return;
  const center=box.getCenter(new THREE.Vector3());
  const bounds=box.getSize(new THREE.Vector3());
  const span=Math.max(bounds.x,bounds.y,bounds.z)*.68;
  camera.left=-span;camera.right=span;camera.top=span;camera.bottom=-span;
  camera.position.copy(center).add(new THREE.Vector3(.25,.15,1).multiplyScalar(Math.max(2,span*4)));
  camera.lookAt(center);
  camera.updateProjectionMatrix();
  stage.environment=scene.environment;
  stage.background=new THREE.Color('#eee7d9');
  target.texture.colorSpace=THREE.SRGBColorSpace;
  const previous=gl.getRenderTarget();
  const pixels=new Uint8Array(captureSize*captureSize*4);
  try{
   gl.setRenderTarget(target);
   gl.clear();
   gl.render(stage,camera);
   gl.readRenderTargetPixels(target,0,0,captureSize,captureSize,pixels);
  }finally{gl.setRenderTarget(previous)}
  const raster=document.createElement('canvas');
  raster.width=captureSize;raster.height=captureSize;
  const context=raster.getContext('2d');
  if(!context)return;
  const image=context.createImageData(captureSize,captureSize);
  const stride=captureSize*4;
  for(let y=0;y<captureSize;y++)image.data.set(pixels.subarray((captureSize-y-1)*stride,(captureSize-y)*stride),y*stride);
  context.putImageData(image,0,0);
  finished.current=true;
  onImage(asset,raster.toDataURL('image/webp',.91));
 });
 return createPortal(<>
  <hemisphereLight color="#f8f3ea" groundColor="#4b3c2e" intensity={.65}/>
  <directionalLight position={[4,7,4]} intensity={2.6} color="#fff0dc"/>
  <directionalLight position={[-3,5,-3]} intensity={1.08} color="#e1ebdf"/>
  <directionalLight position={[-4,2,4]} intensity={.36} color="#e7eff5"/>
  <group ref={group}><PreviewModel asset={asset}/></group>
 </>,stage);
}

export default function TreeScene({config,zoom,rotate,reduced,compact,room='sala',support=treeStage.floor,compare=false,headroom=0,focus,origin,yaw=0,preview,onImage,onContextChange,fallback}:{config:Creation;zoom:number;rotate:boolean;reduced:boolean;compact:boolean;room?:SceneLighting;support?:number;compare?:boolean;headroom?:number;focus?:number;origin?:Point;yaw?:number;preview?:PreviewAsset;onImage?:(key:PreviewAsset,url:string)=>void;onContextChange?:(lost:boolean)=>void;fallback?:ReactNode}){
 const [contextLost,setContextLost]=useState(false);
 const animated=!preview&&!reduced&&((rotate&&!compare)||config.lights.some(cord=>cord.mode==='twinkle')||config.star==='illuminated');
 const scale=treeScale(config.height);
 const skirtAsset=config.baseSku?baseAsset(config.baseSku):undefined;
 const skirt=skirtAsset?resolveVariant(skirtAsset,config.baseSku):undefined;
 const base=skirt&&skirtAsset?{style:skirtAsset,width:(skirt.variant.baseDiameter??90)*.016/(1.72*scale)}:undefined;
 const topper=config.star?STARS[config.star]:undefined;
 const topperScale=topper&&'size' in topper?topper.size*.032/(.80*scale):1;
 const lighting=rooms[room];
 return <Canvas orthographic frameloop={animated?'always':'demand'} dpr={preview?1:compact?[1,1.35]:[1,1.75]} camera={{position:[0,Math.sin(treeStage.tilt)*15,Math.cos(treeStage.tilt)*15],near:.01,far:60}} gl={{alpha:true,antialias:true}}
  fallback={fallback??<div className="tree-static"><img src={treePresentation(config).image} alt="Árvore de Natal"/><p>Visualização estática</p></div>}
  onCreated={({gl})=>{gl.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();setContextLost(true);onContextChange?.(true)});gl.domElement.addEventListener('webglcontextrestored',()=>{setContextLost(false);onContextChange?.(false)})}}>
  <hemisphereLight color="#f9f5eb" groundColor="#82725c" intensity={.83}/>
  <directionalLight position={[-5,7,4]} intensity={lighting.intensity} color={lighting.key}/>
  <directionalLight position={[-3,5,-3]} intensity={lighting.bounce} color={lighting.fill}/>
  <directionalLight position={[4,3,5]} intensity={.57} color="#eef4ed"/>
  {compact?<Environment resolution={64} environmentIntensity={.75}><Lightformer intensity={3} position={[1,4,5]} scale={[3,6,1]}/><Lightformer intensity={1.3} position={[-4,2,1]} rotation={[0,Math.PI/2,0]} scale={[2,5,1]}/></Environment>:<Suspense fallback={null}><Environment files="/models/studio-1k.hdr" environmentIntensity={.79}/></Suspense>}
  {!preview&&<><group scale={scale}>
   <TreeModel tree={config.tree} compact={compact} base={base}/>
   {config.star&&<group position={[0,config.star==='wireGold'?5.74:5.83,0]} scale={topperScale}><Star sku={config.star} reduced={reduced}/></group>}
   {config.lights.map(cord=><LightWire key={cord.slot} lights={cord} slot={cord.slot} tree={config.tree} scale={scale} compact={compact} reduced={reduced}/>)}
   {(config.garlands??[]).map(item=>{
    const variant=variantBySku.get(item.variantSku)?.variant;
    return variant?.garlandSpecs?<DecorativeCord key={item.slot} spec={variant.garlandSpecs} beads={variant.asset==='garland:beads'} tree={config.tree}
      slot={item.slot} scale={scale} compact={compact}/>:null;
   })}
   <Ornaments decorations={config.decorations} tree={config.tree} height={config.height}/>
  </group>
 {config.snowSku&&<SnowCover radius={Math.max(.88,scale*1.15,(skirt?.variant.baseDiameter??0)*.021)} compact={compact}/>}
  <ContactShadows key={config.tree+config.height+config.baseSku} position={[0,.024,0]} opacity={lighting.shadow*(compact?.65:1)} scale={7} blur={compact?3.1:2.6} far={4} resolution={compact?96:256} frames={1}/>
  <Camera zoom={zoom} rotate={rotate} reduced={reduced} support={support} compare={compare} headroom={headroom} origin={origin} yaw={yaw}
    focusHeight={focus===undefined?undefined:focus*treeStage.referenceHeight*scale}/></>}
  {preview&&onImage&&!contextLost&&<Capture key={preview} asset={preview} onImage={onImage}/>}
 </Canvas>;
}


