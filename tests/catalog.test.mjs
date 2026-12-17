import {test} from 'node:test';
import assert from 'node:assert/strict';
import {roomOptions,rooms,stageSupport,treeHeightRatios,treeStage} from '../src/components/builder/stage.ts';
import {moveTreeView} from '../src/components/builder/tree-gestures.ts';
import {adjust,changeTree,effectiveLightMode,initial,LIGHTS,ornamentLimit,orderLines,parseCreation,TREES,TREE_SCALE,ornamentPosition} from '../src/components/builder/catalog.ts';

test('pinching around a point keeps it under the fingers and one remaining finger pans',()=>{
  const frame={width:400,height:300,headroom:46,treeHeight:180,roomZoom:1,support:.81};
  const view={zoom:1,zone:'Copa',yaw:0};
  const pinch=moveTreeView(view,frame,[{x:100,y:130},{x:150,y:130}],[{x:75,y:130},{x:175,y:130}]);
  assert.equal(pinch.zoom,2);
  assert.equal(pinch.origin.x,(125+(200-125)*2)/400);
  assert.equal(pinch.origin.y,(130+(243-130)*2)/300);
  const pan=moveTreeView(pinch,frame,[{x:75,y:130}],[{x:95,y:140}]);
  assert.equal(pan.zoom,2);
  assert.ok(Math.abs((pan.origin.x-pinch.origin.x)*400-20)<1e-9);
  assert.ok(Math.abs((pan.origin.y-pinch.origin.y)*300-10)<1e-9);
  assert.equal(moveTreeView(pan,frame,[{x:75,y:130},{x:175,y:130}],[{x:120,y:130},{x:130,y:130}]).origin,undefined);
  assert.equal(moveTreeView(pan,frame,[{x:75,y:130},{x:175,y:130}],[{x:0,y:130},{x:400,y:130}]).zoom,4);
});

test('comparison keeps one floor line and linear height at both viewport limits',()=>{
  for(const room of roomOptions){
    assert.deepEqual(stageSupport(room,60,false),{surface:'table',anchor:rooms[room].table});
    assert.deepEqual(stageSupport(room,90,false),stageSupport(room,60,false));
    assert.deepEqual(stageSupport(room,120,false),{surface:'floor',anchor:treeStage.floor});
    for(const height of [60,90,120,150,180,210,240]){
      assert.deepEqual(stageSupport(room,height,true),{surface:'floor',anchor:treeStage.floor});
    }
  }
  const small=treeHeightRatios(60);
  const medium=treeHeightRatios(90);
  for(const axis of Object.keys(small))assert.ok(Math.abs(medium[axis]/small[axis]-1.5)<1e-9);
  assert.ok(treeStage.floor-treeHeightRatios(264)['--tree-height-ratio']>.10);
});

test('mixed ornaments, tree, and topper appear in the bag at the correct total',()=>{
  let creation={...changeTree(initial,'snowy','6 FT'),star:'silver'};
  creation=adjust(adjust(creation,'emerald',1),'santa',1);
  assert.equal(orderLines(creation).reduce((sum,line)=>sum+line.quantity*line.price,0),25180);
  assert.ok(orderLines(creation).some(line=>line.name==='Classic Santa'&&line.quantity===1));
});

test('old saves migrate, current anchor choices persist, and invalid saves are rejected',()=>{
  const legacy=parseCreation({height:'6 FT',ruby:2,gold:3,bows:1,lights:true,topper:false});
  assert.equal(legacy.decorations.length,6);
  assert.equal(legacy.star,null);
  assert.deepEqual(legacy.lights,[{slot:0,sku:'warm',mode:'steady',variantSku:'fio-fada-5-branco-quente'}]);
  assert.deepEqual(parseCreation({...initial,lights:false}).lights,[]);
  const original=adjust(initial,'santa',1);
  const edited=adjust(adjust(original,'ruby',-1),'silver',1);
  assert.equal(edited.decorations.length,original.decorations.length);
  assert.deepEqual(edited.decorations.find(item=>item.sku==='santa'),original.decorations.find(item=>item.sku==='santa'));
  assert.deepEqual(parseCreation(JSON.parse(JSON.stringify(edited))),edited);
  const invalid=[...initial.decorations];
  invalid[1]={...invalid[1],anchor:invalid[0].anchor};
  assert.equal(parseCreation({...initial,decorations:invalid}),null);
});

test('all tree models and sizes handle empty, mixed and dense bauble compositions',()=>{
  for(const tree of Object.keys(TREES))for(const height of Object.keys(TREE_SCALE)){
    assert.equal(changeTree({...initial,decorations:[]},tree,height).decorations.length,0);
    const mixed=changeTree(adjust(initial,'santa',1),tree,height);
    assert.equal(mixed?.decorations.length,25,tree+' '+height);
    let full={...initial,tree,height,decorations:[]};
    for(let i=0;i<72;i++)full=adjust(full,'ruby',1);
    assert.ok(full.decorations.length>=50,tree+' '+height);
    assert.equal(new Set(full.decorations.map(item=>item.anchor)).size,full.decorations.length);
    for(const [i,item] of full.decorations.entries()){
      const a=ornamentPosition(item,tree,height);
      for(const other of full.decorations.slice(i+1)){
        const b=ornamentPosition(other,tree,height);
        assert.ok(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)*TREE_SCALE[height]>=.4);
      }
    }
    const capped={...full,decorations:Array.from({length:ornamentLimit(full)},(_,id)=>({id,sku:'santa'}))};
    assert.equal(adjust(capped,'ruby',1),capped);
  }
});

test('legacy single cords retain their mode and reduced motion keeps animation steady',()=>{
  for(const sku of Object.keys(LIGHTS))for(const mode of ['off','steady','twinkle']){
    const creation={...initial,lights:{sku,mode}};
    const saved=parseCreation(JSON.parse(JSON.stringify(creation)));
    assert.deepEqual(saved?.lights,[{slot:0,sku,mode}]);
    assert.deepEqual(orderLines(saved).filter(line=>line.id==='lights'),[
      {id:'lights',name:LIGHTS[sku].name+' string lights',quantity:1,price:LIGHTS[sku].price},
    ]);
    assert.equal(effectiveLightMode(mode,false),mode);
    assert.equal(effectiveLightMode(mode,true),mode==='twinkle'?'steady':mode);
  }
  assert.equal(orderLines({...initial,lights:[]}).some(line=>line.id==='lights'),false);
});
