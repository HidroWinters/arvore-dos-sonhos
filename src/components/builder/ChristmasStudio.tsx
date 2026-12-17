
'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {Component,useCallback,useEffect,useLayoutEffect,useMemo,useRef,useState,type CSSProperties,type ReactNode,type SetStateAction} from 'react';
import {ArrowClockwise,ArrowLeft,ArrowRight,Bag,Check,CaretDown,CaretUp,CornersOut,ImageSquare,MagnifyingGlass,Minus,Plus,Ruler,X} from '@phosphor-icons/react';
import {changeTree,heightCm,MAX_LIGHT_CORDS,ornamentLimit,parseCreation,type Creation,type LightMode} from './catalog';
import {heightMarks,maxTreeZoom,roomImage,roomOptions,rooms,stageSupport,treeDetailZones,treeHeightRatios,type Room} from './stage';
import {useTreeGestures,type TreeView} from './tree-gestures';
import {treeSize} from './tree-capacity';
import {availableLightModes,builderVariants,categories,composition,garlandLimitMessage,lightCordLimitMessage,lightModes,lineTotal,coverPhoto,kitLabel,MAX_PACKAGES,money,normalizeSearch,packageLimitMessage,piecesOnTree,removeCompositionIssue,removeKit,resolveVariant,selectVariant,subtotal,treePresentation,variantBySku,type BuilderVariant,type Category,type Product} from '@/lib/shop/catalog';
import {importLegacyTree,readTrees,writeTrees} from '@/lib/shop/saved';
import {bagLines,useShop} from '@/components/shop/ShopState';
import {Brand} from '@/components/shop/Brand';
import {rankBuilderVariants} from './recommendations';
import {holidayGroup,holidayOffers} from '@/lib/shop/promotions';

const Scene = dynamic(()=>import('./TreeScene'),{ssr:false,loading:()=> <p className="scene-loading" role="status">Preparando a árvore em 3D…</p>});
const roomPreference = 'mct-studio-room';
const treeFamilies = Map.groupBy(builderVariants.filter(({product})=>product.category==='trees').toSorted(
  (a,b)=>(a.variant.height??0)-(b.variant.height??0)),({product})=>product);
type StudioState = {config:Creation;message:string;messageSku?:string};
const decorationSteps = [
  {id:'baubles', label:'Bolas', short:'Bolas', skip:'Não quero bolas'},
  {id:'figures', label:'Laços e enfeites', short:'Enfeites', skip:'Pular laços e enfeites'},
  {id:'stars', label:'Ponteiras', short:'Ponteiras', skip:'Sem ponteira'},
  {id:'lights', label:'Luzes', short:'Luzes', skip:'Sem luzes'},
] as const;
class SceneBoundary extends Component<{children:ReactNode;fallback:ReactNode},{failed:boolean}> {
  state = {failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  render(){return this.state.failed?this.props.fallback:this.props.children;}
}

export default function ChristmasStudio({seed,startCategory,groupId,savedId,guided=false,fromBagSku,presetId,closed=false,eligibleHolidayKits=[]}:{
  seed:Creation;startCategory:Category;groupId?:string;savedId?:string;guided?:boolean;fromBagSku?:string;presetId?:string;closed?:boolean;eligibleHolidayKits?:string[];
}){
  const [{config,message,messageSku},setStudio] = useState<StudioState>({config:seed,message:''});
  const setConfig = useCallback((action:SetStateAction<Creation>)=>setStudio(current=>({
    ...current,config:typeof action==='function'?action(current.config):action,
  })),[]);
  const setMessage = useCallback((message:string)=>setStudio(current=>({...current,message,messageSku:undefined})),[]);
  const [category,setCategory] = useState(groupId||savedId?'baubles':startCategory);
  const [searches,setSearches] = useState({baubles:'',figures:''});
  const [reviewOpen,setReviewOpen] = useState(false);
  const [view,setView] = useState<TreeView>({zoom:1,zone:'Copa',yaw:0});
  const [room,setRoom] = useState<Room|null>(null);
  const [compare,setCompare] = useState(false);
  const [roomPickerOpen,setRoomPickerOpen] = useState(false);
  const [rotate,setRotate] = useState(false);
  const [expanded,setExpanded] = useState(true);
  const [compact,setCompact] = useState(false);
  const [reduced,setReduced] = useState(false);
  const [webgl,setWebgl] = useState<boolean|null>(null);
  const [detail,setDetail] = useState<{product:Product;variant:BuilderVariant}|null>(null);
  const [name,setName] = useState('');
  const [currentSaved,setCurrentSaved] = useState<string>();
  const [sceneLost,setSceneLost] = useState(false);
  const [identity,setIdentity] = useState(presetId);
  const [sourceMissing,setSourceMissing] = useState(false);
  const initialized = useRef(false);
  const submitted = useRef(false);
  const focusCatalog = useRef(false);
  const scrollPositions = useRef<Partial<Record<Category,number>>>({});
  const [draftSource,setDraftSource] = useState<string>();
  const [draftReady,setDraftReady] = useState(false);
  const draftEntry = (creation:Creation|object) => guided?[creation,'trees',guided,fromBagSku]:[creation,startCategory];
  const draftPrefix = 'mct-builder-draft:';
  const draftKey = draftPrefix+(groupId?'group:'+groupId:savedId?'saved:'+savedId:presetId??JSON.stringify(draftEntry(seed)));
  const legacyLight = seed.lights[0];
  const legacyDraftKey = groupId||savedId||presetId?draftKey:draftPrefix+JSON.stringify(draftEntry({...seed,
    lights:legacyLight?{sku:legacyLight.sku,variantSku:legacyLight.variantSku,mode:legacyLight.mode}:null,
  }));
  const detailDialog = useRef<HTMLDialogElement>(null);
  const roomDialog = useRef<HTMLDialogElement>(null);
  const bagDialog = useRef<HTMLDialogElement>(null);
  const saveDialog = useRef<HTMLDialogElement>(null);
  const productList = useRef<HTMLDivElement>(null);
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const stepsMenu = useRef<HTMLDetailsElement>(null);
  const zoomInButton = useRef<HTMLButtonElement>(null);
  const {data,ready,update} = useShop();
  const router = useRouter();
  const tree = treePresentation(config);
  const height=heightCm(config.height);
  const activeRoom=room??'sala';
  const lighting=compare?'compare':activeRoom;
  const {surface,anchor}=stageSupport(activeRoom,height,compare);
  const {zoom:zoomLevel,zone:detailZone,origin,yaw}=view;
  const closeUp=zoomLevel>1&&!compare;
  const focus=closeUp&&!origin?treeDetailZones[detailZone]:undefined;
  const tableZoom=compact?(height<=60?2.75:2.15):1.62;
  const roomZoom=surface==='table'?tableZoom:1;
  const zoom=compare?1:roomZoom*zoomLevel;
  const headroom=compact&&expanded?46:0;
  const gestures=useTreeGestures(!compare,{headroom,roomZoom,treeHeight:height,support:anchor},setView);

  useEffect(()=>{
    try {
      const stored=localStorage.getItem(roomPreference);
      setRoom(roomOptions.find(option=>option===stored)??'sala');
    } catch {setRoom('sala');}
  },[]);

  useEffect(()=>{
    const screen = window.matchMedia('(max-width: 760px)');
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateSize = ()=>setCompact(screen.matches);
    const updateMotion = ()=>setReduced(motionPreference.matches);
    updateSize();
    updateMotion();
    screen.addEventListener('change',updateSize);
    motionPreference.addEventListener('change',updateMotion);
    const testCanvas = document.createElement('canvas');
    const context = testCanvas.getContext('webgl2');
    setWebgl(!!context);
    context?.getExtension('WEBGL_lose_context')?.loseContext();
    return ()=>{
      screen.removeEventListener('change',updateSize);
      motionPreference.removeEventListener('change',updateMotion);
    };
  },[]);
  useEffect(()=>{
    if(!ready || initialized.current) return;
    initialized.current = true;
    const trees = importLegacyTree();
    const fromBag = data.groups.find(group=>group.id===(groupId??presetId));
    const saved = trees.find(item=>item.id===savedId);
    const original = fromBag??saved;
    const originalSource = original ? JSON.stringify(original.creation) : undefined;
    if(original){
      setConfig(original.creation);
      setIdentity(original.id);
      setDraftSource(originalSource);
      if(saved){setCurrentSaved(saved.id);setName(saved.name);}
    }
    else if(groupId||savedId) setMessage('Esta composição não foi encontrada neste navegador.');
    if(original||(!groupId&&!savedId)){
      try {
        const draft = JSON.parse(sessionStorage.getItem(draftKey) ?? sessionStorage.getItem(legacyDraftKey) ?? 'null');
        const previous = parseCreation(draft?.creation);
        const sourceMatches = draft?.source===originalSource||(originalSource!==undefined&&typeof draft?.source==='string'
          &&JSON.stringify(parseCreation(JSON.parse(draft.source)))===originalSource);
        if(previous&&sourceMatches&&(!guided||!draft.committed)) {
          const committed = draft.committed&&data.groups.find(group=>group.id===draft.identity);
          setConfig(committed?committed.creation:previous);
          if(!original&&typeof draft.identity === 'string') setIdentity(draft.identity);
          const savedDraft = !original&&trees.find(item=>item.id===draft.identity);
          if(savedDraft){setCurrentSaved(savedDraft.id);setName(savedDraft.name);}
          if(categories.some(item=>item.id===draft.category))setCategory(draft.category);
          setSearches({
            baubles:typeof draft.searches?.baubles==='string'?draft.searches.baubles.slice(0,80):'',
            figures:typeof draft.searches?.figures==='string'?draft.searches.figures.slice(0,80):'',
          });
          for(const {id} of categories){
            const position=draft.scrollPositions?.[id];
            if(typeof position==='number'&&Number.isFinite(position)&&position>=0)scrollPositions.current[id]=position;
          }
          setReviewOpen(draft.reviewOpen===true);
        }
      } catch {}
    }
    setDraftReady(true);
  },[data.groups,ready,groupId,savedId,draftKey,legacyDraftKey,guided,presetId]);
  useEffect(()=>{
    if(!draftReady || submitted.current || ((groupId||savedId)&&draftSource===undefined)) return;
    try {
      sessionStorage.setItem(draftKey,JSON.stringify({
        creation:config,identity,category,searches,reviewOpen,scrollPositions:scrollPositions.current,source:draftSource,
      }));
    } catch {}
  },[config,identity,draftReady,draftSource,groupId,savedId,draftKey,category,searches,reviewOpen]);
  useEffect(()=>{if(detail&&!detailDialog.current?.open)detailDialog.current?.showModal();},[detail]);
  useEffect(()=>{if(roomPickerOpen&&!roomDialog.current?.open)roomDialog.current?.showModal();},[roomPickerOpen]);
  useEffect(()=>{if(reviewOpen&&!bagDialog.current?.open)bagDialog.current?.showModal();},[reviewOpen]);
  useLayoutEffect(()=>{
    if(productList.current)productList.current.scrollTop=scrollPositions.current[category]??0;
    if(focusCatalog.current){
      focusCatalog.current=false;
      stepHeading.current?.focus({preventScroll:true});
    }
  },[category,draftReady,expanded]);

  const {lines,issues} = useMemo(()=>composition(config),[config]);
  const capacity=ornamentLimit(config);
  const productsTotal=subtotal(lines);
  const kit=holidayGroup(identity??groupId,config);
  const discount=kit&&eligibleHolidayKits.includes(kit)?holidayOffers(lines,[kit])[0]?.cents??0:0;
  const total=productsTotal-discount;
  const currentTree = resolveVariant(`tree:${config.tree}`,config.treeSku,heightCm(config.height));
  const treePrice = currentTree?.variant.price??0;
  const source = fromBagSku ? variantBySku.get(fromBagSku) : undefined;
  const canReplace = source&&!sourceMissing&&data.items.some(line=>line.sku===fromBagSku&&line.quantity>0);
  const stepIndex = decorationSteps.findIndex(step=>step.id===category);
  const step = decorationSteps[stepIndex];
  const nextStep = decorationSteps[stepIndex+1];
  const previousStep = decorationSteps[stepIndex-1];
  const searchCategory = category==='baubles'||category==='figures' ? category : undefined;
  const query = searchCategory ? normalizeSearch(searches[searchCategory]).trim() : '';
  const hasSelection = category==='stars' ? !!config.star : category==='lights' ? config.lights.length>0
    : lines.some(line=>variantBySku.get(line.sku)?.product.category===category);
  const ordered = useMemo(()=>rankBuilderVariants(category,height,config.tree,config.treeSku),[category,height,config.tree,config.treeSku]);
  const visible = ordered.filter(({product,variant})=>{
    if(product.category!==category) return false;
    if(category!=='trees')return !query||normalizeSearch([product.name,product.finish,variant.label].join(' ')).includes(query);
    const preferred = currentTree?.product.slug===product.slug ? currentTree.variant.sku : product.variants[0].sku;
    return variant.sku===preferred;
  });
  function openCatalog(nextCategory:Category) {
    stepsMenu.current?.removeAttribute('open');
    if(nextCategory===category&&expanded){stepHeading.current?.focus({preventScroll:true});return;}
    if(productList.current&&expanded)scrollPositions.current[category]=productList.current.scrollTop;
    focusCatalog.current=true;
    setCategory(nextCategory);
    setExpanded(true);
    setMessage('');
  }
  function openReview() {
    if(productList.current&&expanded)scrollPositions.current[category]=productList.current.scrollTop;
    setMessage('');
    setReviewOpen(true);
  }
  function togglePreview() {
    if(productList.current&&expanded)scrollPositions.current[category]=productList.current.scrollTop;
    stepsMenu.current?.removeAttribute('open');
    setExpanded(!expanded);
  }

  function resetZoom() {
    setView(current=>({zoom:1,zone:'Copa',yaw:current.yaw}));
  }

  function stepZoom(direction:1|-1) {
    setView(current=>({
      zoom:direction===1?Math.min(maxTreeZoom,Math.floor(current.zoom)+1):Math.max(1,Math.ceil(current.zoom)-1),
      zone:current.zone,yaw:current.yaw,
    }));
  }

  function choose(variant:BuilderVariant) {
    const isTree=variant.asset.startsWith('tree:');
    if(variant.sku===config.treeSku || variant.sku===config.starSku || variant.sku===config.baseSku || variant.sku===config.snowSku) {
      if(isTree)detailDialog.current?.close();
      setMessage('');
      return;
    }
    const next = selectVariant(config,variant);
    if(next){
      setStudio({config:next,message:''});
      if(isTree){
        resetZoom();
        detailDialog.current?.close();
      }
    }
    else {
      const limit=ornamentLimit({tree:variant.asset.slice(5) as Creation['tree'],height:variant.height??config.height,treeSku:variant.sku});
      const message=config.decorations.length>limit
        ? `Esta árvore comporta até ${limit} enfeites. Retire ${config.decorations.length-limit} antes de trocar.`
        : 'Esta árvore não tem espaço para todos os enfeites. Retire algumas peças e tente de novo.';
      setStudio(current=>({...current,message,messageSku:variant.sku}));
    }
  }
  function addCord(variant:BuilderVariant,limitMessage:string) {
    setStudio(current=>{
      const next=selectVariant(current.config,variant);
      return next?{config:next,message:''}:{...current,message:limitMessage,messageSku:variant.sku};
    });
  }
  function changeQuantity(variant:BuilderVariant,delta:1|-1) {
    setStudio(current=>{
      if(delta===-1) return {config:removeKit(current.config,variant),message:''};
      const next=selectVariant(current.config,variant);
      if(next) return {config:next,message:''};
      const limit=ornamentLimit(current.config);
      const item=variant.units>1?'o kit inteiro':'este enfeite';
      return {...current,message:current.config.decorations.length+variant.units>limit
        ? `Adicionar ${item} ultrapassa o limite de ${limit} peças. Retire alguns enfeites.`
        : `Falta espaço nos galhos para ${item}. Retire alguns enfeites ou escolha uma árvore maior.`,
        messageSku:variant.sku};
    });
  }
  function redistribute() {
    const next = changeTree(config,config.tree,config.height,config.treeSku);
    if(!next){setMessage('Não foi possível redistribuir com segurança. A composição foi preservada.');return;}
    setConfig(next);setMessage('Enfeites redistribuídos.');
  }
  function save() {
    if(!name.trim()) return;
    const id = currentSaved ?? identity ?? crypto.randomUUID();
    const trees = readTrees().filter(item=>item.id!==id);
    if(!writeTrees([{id,name:name.trim(),creation:config},...trees])){
      setMessage('Não foi possível salvar neste navegador.');return;
    }
    setCurrentSaved(id);
    setIdentity(id);
    if(id===savedId)setDraftSource(JSON.stringify(config));
    setMessage('Árvore salva neste navegador.');
    saveDialog.current?.close();
  }
  function commit(addAsNew=false) {
    if(closed)return;
    if(submitted.current)return;
    if(issues.length){setMessage('Resolva os itens sem variante disponível antes de continuar.');return;}
    const id = identity ?? crypto.randomUUID();
    let error = 'Não foi possível salvar a sacola neste navegador.';
    let missing = false;
    if(!update(current=>{
      const items = [...current.items];
      if(fromBagSku&&!addAsNew&&!current.groups.some(group=>group.id===id)){
        const index=items.findIndex(line=>line.sku===fromBagSku&&line.quantity>0);
        if(index<0){
          missing=true;
          error='A árvore avulsa saiu da sacola. Sua montagem continua aqui.';
          return null;
        }
        const item=items[index];
        if(item.quantity===1)items.splice(index,1);
        else items[index]={...item,quantity:item.quantity-1};
      }
      const next={...current,items,groups:[...current.groups.filter(group=>group.id!==id),{id,creation:config}]};
      const counts=new Map<string,number>();
      for(const {sku,quantity} of bagLines(next)){
        const count=(counts.get(sku)??0)+quantity;
        if(count>MAX_PACKAGES){error=packageLimitMessage;return null;}
        counts.set(sku,count);
      }
      return next;
    })){
      if(missing)setSourceMissing(true);
      setMessage(error);
      return;
    }
    submitted.current=true;
    try {sessionStorage.removeItem(draftKey);sessionStorage.removeItem(legacyDraftKey);} catch {}
    setIdentity(id);
    bagDialog.current?.close();
    router.push('/cart');
  }
  function control(product:Product,variant:BuilderVariant) {
    const {asset,sku} = variant;
    if(asset.startsWith('lights:'))return <button className="product-select" aria-label={`Adicionar cordão · ${product.name} · ${variant.label}`}
      onClick={()=>addCord(variant,lightCordLimitMessage)}>Adicionar cordão</button>;
    if(asset.startsWith('garland:')){
      const units=(config.garlands??[]).filter(item=>item.variantSku===sku);
      const label=product.name+' · '+variant.label;
      return <div className="atelier-quantity"><div className="quantity">
        <button aria-label={'Retirar embalagem de '+label} disabled={!units.length} onClick={()=>{
          setConfig(current=>{
            const garlands=current.garlands??[];
            const removed=new Set(garlands.filter(item=>item.variantSku===sku).slice(-variant.units).map(item=>item.slot));
            return {...current,garlands:garlands.filter(item=>!removed.has(item.slot))};
          });
          setMessage('');
        }}><Minus size={17}/></button>
        <output aria-label={'Embalagens de '+label}>{Math.ceil(units.length/variant.units)}</output>
        <button aria-label={'Adicionar embalagem de '+label} onClick={()=>addCord(variant,garlandLimitMessage)}><Plus size={17}/></button>
      </div></div>;
    }
    if(asset.startsWith('ornament:')){
      const line=lines.find(item=>item.sku===sku);
      const count=line?.quantity??0;
      const kit=variant.units>1;
      const label=(kit?'um kit de ':'uma unidade de ')+product.name+' · '+variant.label;
      return <div className="atelier-quantity">
        <div className="quantity">
          <button aria-label={'Retirar '+label} disabled={!count} onClick={()=>changeQuantity(variant,-1)}><Minus size={17}/></button>
          <output aria-label={'Quantidade de '+product.name+' · '+variant.label}>{kit?kitLabel(count):count}</output>
          <button aria-label={'Adicionar '+label} onClick={()=>changeQuantity(variant,1)}><Plus size={17}/></button>
        </div>
        {kit&&count>0&&<p className="atelier-pieces">{piecesOnTree(line?.onTree??0,product.category)}</p>}
      </div>;
    }
    const selected = sku===currentTree?.variant.sku || sku===config.starSku || sku===config.baseSku || sku===config.snowSku;
    if(selected&&asset.startsWith('base:')) return <button className="product-select" onClick={()=>setConfig(current=>({...current,baseSku:undefined}))}>Retirar saia</button>;
    if(selected&&asset==='snow:flakes') return <button className="product-select" onClick={()=>setConfig(current=>({...current,snowSku:undefined}))}>Retirar neve</button>;
    return <button className="product-select" aria-pressed={selected} aria-label={(selected?'Selecionado: ':'Selecionar ')+product.name} onClick={()=>choose(variant)}>
      {selected?<><Check size={15} weight="bold"/> Selecionado</>:'Selecionar'}
    </button>;
  }
  function treeOptions(product:Product,scope:'catalog'|'detail') {
    const options=treeFamilies.get(product)??[];
    return <div className="atelier-tree-options" role="group" aria-label={'Tamanhos de '+product.name}>
      {options.map(({variant:option})=>{
        const active=option.sku===currentTree?.variant.sku;
        const branches=treeSize(option.sku)?.branches;
        const optionLabel=option.height+' cm'+(branches===undefined?'':' · '+branches.toLocaleString('pt-BR')+' galhos');
        const blocked=messageSku===option.sku&&Boolean(message);
        const errorId=scope+'-tree-error-'+option.sku;
        return <div key={option.sku}>
          <button type="button" data-tree-sku={option.sku} aria-pressed={active} aria-describedby={blocked?errorId:undefined}
            aria-label={(active?'Selecionada: ':'Selecionar ')+product.name+' · '+optionLabel+' · '+money(option.price)} onClick={()=>choose(option)}>
            <strong>{option.height} cm {active&&<Check size={15} aria-hidden="true"/>}</strong>
            {branches!==undefined&&<span>{branches.toLocaleString('pt-BR')} galhos</span>}
            <span className="atelier-tree-price">{money(option.price)}</span>
            {options.length===1&&<span className="atelier-tree-action">{active?'Árvore selecionada':'Selecionar árvore'}</span>}
          </button>
          {blocked&&<p id={errorId} className="atelier-item-message" role="status">{message}</p>}
        </div>;
      })}
    </div>;
  }

  const selectedDecorations=lines.flatMap(line=>{
    const entry=variantBySku.get(line.sku);
    return entry&&entry.product.category!=='trees'?[{...entry,quantity:line.quantity}]:[];
  });
  const fallback = <div className="tree-static"
    style={{...treeHeightRatios(height,zoom),'--tree-detail-focus':focus,
      '--tree-origin-x':origin?origin.x*100+'%':undefined,'--tree-origin-y':origin?origin.y*100+'%':undefined} as CSSProperties}>
    <span className="tree-static-shadow" aria-hidden="true"/>
    <img className="tree-static-model" src={config.tree==='alpine'?tree.image:'/images/arvores-estaticas/'+config.tree+'.webp'}
      onError={event=>{if(event.currentTarget.getAttribute('src')!==tree.image)event.currentTarget.src=tree.image;}}
      width={480} height={480} alt={tree.name+' sem decoração'}/>
    <p>Visualização estática</p>
    {selectedDecorations.length>0&&<div className="tree-static-selection" role="group"
      aria-label={'Decoração selecionada · '+selectedDecorations.map(({product,variant,quantity})=>quantity+' × '+product.name+' · '+variant.label).join(', ')}>
      {selectedDecorations.slice(0,4).map(({product,variant})=>{
        const photo=coverPhoto(variant);
        return photo?<img key={variant.sku} src={photo.thumbnail} width={30} height={30} alt={product.name}/>:null;
      })}
      <span>{selectedDecorations.length} {selectedDecorations.length===1?'variante selecionada':'variantes selecionadas'}</span>
    </div>}
  </div>;

  return <div className={`studio studio-catalog atelier-shop${expanded?'':' atelier-tree-only'}`}>
    <section className="studio-view" data-compare={compare} data-close-up={closeUp} data-surface={surface} data-room={activeRoom} aria-label="Árvore de Natal interativa"
      style={{'--tree-support':anchor*100+'%','--tree-headroom':headroom+'px','--room-color':rooms[lighting].color} as CSSProperties}>
      <div className="salon atelier-scenery">
        {room&&!compare&&<picture>
          <source media="(max-width: 520px)" srcSet={roomImage(room,surface,'mobile')}/>
          <img src={roomImage(room,surface,'wide')} alt="" fetchPriority="high"/>
        </picture>}
      </div>
      <div className="studio-brand"><Brand caption="Personalizador 3D"/></div>
      <div className="studio-top-links">
        <Link className="studio-store-link" href="/collections" aria-label="Voltar à coleção"><ArrowLeft size={15} aria-hidden="true"/><span>Coleção</span></Link>
        <Link className="studio-store-link studio-bag-link" href="/cart" aria-label="Abrir sacola"><Bag size={19}/></Link>
      </div>
      <div className="tree-stage" {...gestures}>
        {webgl === false ? fallback : webgl ? <SceneBoundary fallback={fallback}>
          <Scene config={config} zoom={zoom} rotate={rotate} reduced={reduced} compact={compact} room={lighting}
            support={anchor} compare={compare} headroom={headroom} focus={focus} origin={origin} yaw={yaw}
            onContextChange={setSceneLost} fallback={fallback}/>
          {sceneLost&&fallback}
        </SceneBoundary> : <p className="scene-loading" role="status">Preparando a árvore em 3D…</p>}
        {compare&&<ol className="atelier-ruler" aria-label="Régua de altura em centímetros">
          {heightMarks.map(mark=><li key={mark} data-current={mark===height} style={treeHeightRatios(mark) as CSSProperties}>
            <span>{mark}{mark===0?' cm':''}</span>
          </li>)}
        </ol>}
      </div>
      {!compare&&<div className="camera-buttons atelier-camera-controls">
        {closeUp&&<div className="atelier-camera-group" role="group" aria-label="Região da árvore">
          {(Object.keys(treeDetailZones) as (keyof typeof treeDetailZones)[]).map(zone=>
            <button key={zone} type="button" aria-pressed={!origin&&zone===detailZone}
              onClick={()=>setView(current=>({...current,zone,origin:undefined}))}>{zone}</button>)}
        </div>}
        <div className="atelier-camera-row">
          <div className="atelier-camera-group" role="group" aria-label="Zoom">
            <button type="button" aria-label="Afastar árvore" disabled={zoomLevel===1} onClick={()=>stepZoom(-1)}><Minus size={18}/></button>
            <output className="atelier-zoom-level" aria-label="Nível de zoom" aria-live={origin?'off':'polite'}>{zoomLevel.toLocaleString('pt-BR',{maximumFractionDigits:1})}×</output>
            <button ref={zoomInButton} type="button" aria-label="Aproximar árvore" disabled={zoomLevel===maxTreeZoom} onClick={()=>stepZoom(1)}><Plus size={18}/></button>
          </div>
          {closeUp&&<button type="button" aria-label="Redefinir zoom" title="Redefinir zoom" onClick={()=>{
            resetZoom();
            requestAnimationFrame(()=>zoomInButton.current?.focus({preventScroll:true}));
          }}><CornersOut size={19}/></button>}
          {webgl&&!sceneLost&&!reduced&&<button type="button" aria-label="Girar árvore automaticamente" title="Girar árvore automaticamente" aria-pressed={rotate} onClick={()=>setRotate(!rotate)}><ArrowClockwise size={19}/></button>}
        </div>
      </div>}
      <div className="atelier-view-footer">
        <div className="atelier-view-options">
          <button className="studio-store-link atelier-view-mode" type="button" aria-pressed={compare} onClick={()=>{
            resetZoom();
            setCompare(!compare);
          }}><Ruler size={17} aria-hidden="true"/> Comparar alturas</button>
          {!compare&&<button className="studio-store-link atelier-room-trigger" type="button" aria-haspopup="dialog"
            onClick={()=>setRoomPickerOpen(true)}><ImageSquare size={17} aria-hidden="true"/> Ambiente</button>}
        </div>
        <div className="tree-caption" title={tree.name}><span className="atelier-tree-name">{tree.name} · </span><strong>{height} cm</strong></div>
      </div>
    </section>

    <section className="ornament-panel catalog-panel">
      <div className="catalog-header atelier-step-header">
        <div className="atelier-step-title">
          <h1 ref={stepHeading} tabIndex={-1}>
            {step&&<small>Etapa {stepIndex+1} de {decorationSteps.length}</small>}
            {step?.label??'Escolha sua árvore'}
          </h1>
          {step&&<button className="atelier-change-tree" type="button" onClick={()=>openCatalog('trees')}>Trocar árvore</button>}
          <details ref={stepsMenu} className="atelier-step-menu" onKeyDown={event=>{
            if(event.key!=='Escape'||!event.currentTarget.open)return;
            event.currentTarget.open=false;
            event.currentTarget.querySelector('summary')?.focus();
          }}>
            <summary>Ver etapas <CaretDown size={14} aria-hidden="true"/></summary>
            <div aria-label="Etapas da montagem" role="group">
              <button type="button" aria-current={!step?'step':undefined} onClick={()=>openCatalog('trees')}>Árvore</button>
              {decorationSteps.map(item=><button key={item.id} type="button" aria-current={category===item.id?'step':undefined}
                onClick={()=>openCatalog(item.id)}>{item.label}</button>)}
            </div>
          </details>
        </div>
      </div>
      <div className="atelier-mobile-actions">
        <button type="button" className="atelier-toggle" aria-expanded={expanded} aria-controls="atelier-browse" onClick={togglePreview}>
          {expanded?<><CaretDown size={17} aria-hidden="true"/> {closeUp?'Expandir visualização':'Ver a árvore inteira'}</>:<><CaretUp size={17} aria-hidden="true"/> {step?'Voltar às opções':'Escolher árvore'}</>}
        </button>
        {(step||!expanded)&&<button type="button" className="atelier-change-tree" onClick={()=>openCatalog('trees')}>Trocar árvore</button>}
      </div>
      <div className="atelier-browse" id="atelier-browse">
        <nav className="atelier-step-tabs" aria-label="Etapas da montagem">
          {decorationSteps.map(item=><button type="button" key={item.id} aria-label={item.label} aria-current={category===item.id?'step':undefined}
            onClick={()=>openCatalog(item.id)}>{item.short}</button>)}
        </nav>
        <div className="catalog-list" ref={productList} aria-label={step?.label??'Árvores'}>
          {searchCategory&&<div className="atelier-search">
            <label><MagnifyingGlass size={17} aria-hidden="true"/>
              <input type="search" maxLength={80} aria-label={'Buscar em '+(step?.label??'').toLowerCase()}
                placeholder={searchCategory==='baubles'?'Buscar bolas':'Buscar enfeites'} value={searches[searchCategory]} onChange={event=>{
                  setSearches({...searches,[searchCategory]:event.target.value});
                  if(productList.current)productList.current.scrollTop=0;
                  scrollPositions.current[searchCategory]=0;
                  setMessage('');
                }}/>
            </label>
            <span role="status">{visible.length} {visible.length===1?'opção':'opções'}</span>
          </div>}
          {category==='lights'&&<div className="atelier-light-settings">
            <p className="atelier-light-count" aria-live="polite">{config.lights.length} de {MAX_LIGHT_CORDS} cordões</p>
            {config.lights.length>0&&<ul className="atelier-light-cords" aria-label="Cordões adicionados">{config.lights.toSorted((a,b)=>a.slot-b.slot).map(cord=>{
              const entry=resolveVariant(`lights:${cord.sku}`,cord.variantSku);
              const number=cord.slot+1;
              return <li key={cord.slot}>
                <strong>{entry?.product.name??'Cordão de luz'} <span>· {number}</span></strong>
                {entry&&<p>{entry.variant.label} · {money(entry.variant.price)}{entry.variant.lightSpecs?.power&&' · '+entry.variant.lightSpecs.power}</p>}
                <div><label className="height-control"><span>Modo</span><select aria-label={'Modo do cordão '+number} value={cord.mode} onChange={event=>{
                  const mode=event.target.value as LightMode;
                  setConfig(current=>({...current,lights:current.lights.map(item=>item.slot===cord.slot?{...item,mode}:item)}));
                }}>
                  {[...new Set([...availableLightModes(entry?.variant),cord.mode])].map(mode=><option key={mode} value={mode}>{lightModes[mode]}</option>)}
                </select></label>
                <button className="catalog-plain" aria-label={'Retirar cordão '+number} onClick={()=>{
                  setConfig(current=>({...current,lights:current.lights.filter(item=>item.slot!==cord.slot)}));setMessage('');
                }}>Retirar</button></div>
              </li>;
            })}</ul>}
            {reduced&&config.lights.some(cord=>cord.mode==='twinkle')&&<p className="catalog-note">Com movimento reduzido, as luzes ficam contínuas.</p>}
          </div>}
          {category==='stars'&&config.star&&<button className="catalog-plain" onClick={()=>setConfig({...config,star:null,starSku:undefined})}>Retirar ponteira</button>}
          {visible.length===0&&<p className="atelier-empty">Nenhum produto encontrado. Tente outro nome, cor ou acabamento.</p>}
          <div className="atelier-grid">
            {visible.map(({product,variant})=>{
              const photo = coverPhoto(variant);
              const isTree=category==='trees';
              return <article className="atelier-card" key={isTree?product.slug:variant.sku} data-selected={isTree&&currentTree?.product.slug===product.slug||undefined}>
                <button className="atelier-thumb" aria-label={'Ver detalhes de '+product.name+' · '+variant.label} onClick={()=>{setMessage('');setDetail({product,variant})}}>
                  {photo?<img src={photo.thumbnail} alt="" width={480} height={480} loading="lazy"/>:<span>Foto em preparação</span>}
                </button>
                <div className="atelier-card-body"><h2>{product.name}</h2>
                  {isTree?treeOptions(product,'catalog'):<><p className="atelier-finish">{variant.label}</p>
                  {variant.lightSpecs?.power&&<p className="catalog-note">{variant.lightSpecs.power}</p>}
                  <p className="atelier-price">{money(variant.price)}{variant.units>1&&<small>Kit com {variant.units} unidades</small>}</p>{control(product,variant)}
                  {messageSku===variant.sku&&message&&<p className="atelier-item-message" role="status">{message}</p>}</>}
                </div>
              </article>;
            })}
          </div>
        </div>
      </div>
      <div className="catalog-footer">
        <dl className="atelier-costs"><div><dt>Árvore</dt><dd>{money(treePrice)}</dd></div><div><dt>Decoração</dt><dd>{money(productsTotal-treePrice)}</dd></div>
          {discount>0&&<div className="holiday-discount"><dt>Desconto extra</dt><dd>− {money(discount)}</dd></div>}</dl>
        <div className="catalog-total atelier-step-total"><div><small>Subtotal da composição</small><strong aria-live="polite">{money(total)}</strong></div>
          {(nextStep||!hasSelection)&&<button className="catalog-plain atelier-review-link" disabled={!ready} onClick={openReview}>Revisar composição <Bag size={16} aria-hidden="true"/></button>}
        </div>
        <div className="atelier-step-actions">
          {previousStep&&<button type="button" className="atelier-step-back" onClick={()=>openCatalog(previousStep.id)} aria-label={'Voltar para '+previousStep.label}>
            <ArrowLeft size={16} aria-hidden="true"/> Voltar
          </button>}
          <button type="button" className="save-button atelier-step-next" disabled={!ready} onClick={()=>nextStep?openCatalog(nextStep.id):openReview()}>
            {step&&!hasSelection?step.skip:nextStep?'Continuar para '+nextStep.label.toLowerCase():'Revisar composição'} <ArrowRight size={16} aria-hidden="true"/>
          </button>
        </div>
        <div className="atelier-tools">
          <p className="atelier-capacity" aria-live="polite">{config.decorations.length} de {capacity} enfeites</p>
          <details><summary>Opções da árvore <CaretUp size={13} aria-hidden="true"/></summary>
            <div className="catalog-save">
              <button onClick={()=>{setMessage('');saveDialog.current?.showModal()}}>Salvar árvore</button>
              <Link href="/saved-trees">Árvores salvas</Link>
              <button disabled={!config.decorations.length} onClick={redistribute}>Redistribuir enfeites</button>
            </div>
          </details>
        </div>
        {issues.length>0&&<p className="preview-note">{issues.length} {issues.length===1?'item precisa':'itens precisam'} de revisão para comprar.</p>}
        <p role="status" className="save-status">{(!messageSku||(compact&&!expanded))&&message}</p>
      </div>
    </section>

    <dialog className="catalog-dialog atelier-room-dialog" ref={roomDialog} aria-labelledby="room-title" onClose={()=>setRoomPickerOpen(false)}
      onClick={event=>{if(event.target===event.currentTarget)event.currentTarget.close()}}>
      {roomPickerOpen&&<section>
        <button className="dialog-close" aria-label="Fechar ambientes" onClick={()=>roomDialog.current?.close()}><X size={23}/></button>
        <h2 id="room-title">Ambiente</h2>
        <div className="atelier-room-options">{roomOptions.map(option=>
          <button key={option} type="button" aria-pressed={option===activeRoom} onClick={()=>{
            setRoom(option);
            try {localStorage.setItem(roomPreference,option);} catch {}
            roomDialog.current?.close();
          }}>
            <img src={roomImage(option,surface,'thumb')} width={240} height={160} alt=""/>
            <span>{rooms[option].name}{option===activeRoom&&<Check size={15} aria-hidden="true"/>}</span>
          </button>)}</div>
      </section>}
    </dialog>
    <dialog className="catalog-dialog" ref={detailDialog} aria-labelledby="detail-title" onClose={()=>setDetail(null)} onClick={event=>{if(event.target===event.currentTarget)event.currentTarget.close()}}>
      {detail&&<section>
        <button className="dialog-close" aria-label="Fechar detalhes" onClick={()=>detailDialog.current?.close()}><X size={23}/></button>
        <h2 id="detail-title">{detail.product.name}</h2>
        <div className="atelier-detail-image">{coverPhoto(detail.variant) ? <img src={coverPhoto(detail.variant)!.detail} alt={detail.product.name} width={480} height={480}/> : <p>Foto do produto em preparação</p>}</div>
        {detail.product.category!=='trees'&&<p>{detail.variant.label}</p>}
        <p className="catalog-note">{detail.variant.units>1 ? 'Pacote com '+detail.variant.units+' unidades' : detail.product.finish}</p>
        {detail.product.category==='trees'?treeOptions(detail.product,'detail'):<>
          <div className="atelier-detail-actions"><strong>{money(detail.variant.price)}{detail.variant.units>1?' por kit':''}</strong>{control(detail.product,detail.variant)}</div>
          <p className="catalog-note" aria-live="polite">{message}</p>
        </>}
      </section>}
    </dialog>
    <dialog className="catalog-dialog" ref={bagDialog} aria-labelledby="bag-title" onClose={()=>setReviewOpen(false)}
      onClick={event=>{if(event.target===event.currentTarget)event.currentTarget.close()}}>
      <section>
        <button className="dialog-close" aria-label="Fechar revisão" onClick={()=>bagDialog.current?.close()}><X size={23}/></button>
        <h2 id="bag-title">Sua composição</h2>
        <ul>{lines.map(line=>{
          const {product,variant} = variantBySku.get(line.sku)!;
          return <li key={line.sku}><span>{product.name}{' · '+variant.label}{variant.units>1
            ? <small>{kitLabel(line.quantity)} · {piecesOnTree(line.onTree,product.category)} · {money(variant.price)} por kit
              {` · ${line.quantity*variant.units} peças na entrega`}</small>
            : product.category==='lights' ? <small>{line.quantity} {line.quantity===1?'cordão':'cordões'} · {money(variant.price)} por cordão</small>
            : line.quantity>1&&' × '+line.quantity}</span><strong>{money(lineTotal(line))}</strong></li>;
        })}</ul>
        {issues.length>0&&<ul aria-label="Itens a revisar">{issues.map(issue=><li key={issue.variantSku??issue.asset}>
          <span>{issue.label}<small>Variante indisponível para compra</small></span>
          <button type="button" className="catalog-plain" onClick={()=>{
            if(issue.asset.startsWith('tree:')){bagDialog.current?.close();openCatalog('trees');setExpanded(true);setMessage('Escolha uma árvore disponível.');}
            else setConfig(current=>removeCompositionIssue(current,issue));
          }}>{issue.asset.startsWith('tree:')?'Escolher árvore':'Retirar da composição'}</button>
        </li>)}</ul>}
        <dl className="atelier-costs"><div><dt>Árvore</dt><dd>{money(treePrice)}</dd></div><div><dt>Decoração</dt><dd>{money(productsTotal-treePrice)}</dd></div>
          {discount>0&&<div className="holiday-discount"><dt>Desconto extra</dt><dd>− {money(discount)}</dd></div>}</dl>
        <div className="catalog-total"><span>{issues.length?'Subtotal dos itens disponíveis':'Subtotal da composição'}</span><strong>{money(total)}</strong></div>
        {source&&<p className="atelier-replacement" aria-live="polite">
          {canReplace?`Esta composição substitui 1 unidade de ${source.product.name} · ${source.variant.label} na sacola.`
            :'A árvore avulsa saiu da sacola. Você pode adicionar a montagem como uma nova composição.'}
        </p>}
        <p className="catalog-note" role="status">{message}</p>
        {closed?<Link className="shop-text-link" href="/arvores-prontas">Ver árvores prontas</Link>:source&&!canReplace ? <div className="atelier-review-actions">
          <button className="save-button" disabled={issues.length>0} onClick={()=>commit(true)}>Adicionar como nova composição</button>
          <button className="catalog-plain" onClick={()=>bagDialog.current?.close()}>Voltar à montagem</button>
        </div> : <button className="save-button" disabled={issues.length>0} onClick={()=>commit()}>{data.groups.some(group=>group.id===identity)?'Atualizar composição na sacola':'Adicionar composição à sacola'}</button>}
      </section>
    </dialog>
    <dialog className="catalog-dialog" ref={saveDialog} aria-labelledby="save-title">
      <form onSubmit={event=>{event.preventDefault();save()}}>
        <button type="button" className="dialog-close" aria-label="Fechar salvamento" onClick={()=>saveDialog.current?.close()}><X size={23}/></button>
        <h2 id="save-title">Salvar árvore</h2>
        <label className="shop-field">Nome da composição<input required maxLength={60} placeholder="Minha árvore de Natal" value={name} onChange={event=>setName(event.target.value)} autoFocus/></label>
        <p className="catalog-note" role="status">{message}</p>
        <button className="save-button">Salvar neste dispositivo</button>
      </form>
    </dialog>
  </div>;
}



