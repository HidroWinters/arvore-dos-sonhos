'use client';

import Link from 'next/link';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {ArrowRight,Bag,MagnifyingGlassPlus,X} from '@phosphor-icons/react';
import type {Creation} from '@/components/builder/catalog';
import {MAX_PACKAGES,money,packageLimitMessage} from '@/lib/shop/catalog';
import {readyTreeContentsAlt,readyTreeGroupId,readyTreeImage,readyTrees,type ReadyTreeView} from '@/lib/shop/ready-trees';
import {kitHasFreeExpress} from '@/lib/shop/delivery-window';
import {bagLines,useShop} from './ShopState';

const minimumBuyTouchHeight=44;

export function ReadyTreePurchase({slug,creation,accepting,canAdd,total,children}:{
  slug:string;creation:Creation;accepting:boolean;canAdd:boolean;total:number;children?:ReactNode;
}) {
  const {data,ready,update} = useShop();
  const [message,setMessage] = useState('');
  const buy=useRef<HTMLAnchorElement>(null);
  const [buyVisible,setBuyVisible]=useState(false);
  useEffect(()=>{
    const button=buy.current;
    if(!button)return;
    let observer:IntersectionObserver|undefined;
    const observe=()=>{
      observer?.disconnect();
      const height=button.getBoundingClientRect().height;
      if(height<minimumBuyTouchHeight){
        setBuyVisible(false);
        return;
      }
      observer=new IntersectionObserver(([entry])=>{
        setBuyVisible(entry.isIntersecting&&entry.intersectionRect.height>=minimumBuyTouchHeight);
      },{threshold:minimumBuyTouchHeight/height});
      observer.observe(button);
    };
    observe();
    const resize=new ResizeObserver(observe);
    resize.observe(button);
    return ()=>{resize.disconnect();observer?.disconnect()};
  },[accepting]);
  const id = readyTreeGroupId(slug);
  const added = data.groups.some(group=>group.id===id);

  function add() {
    let error = 'Não foi possível salvar a sacola neste navegador.';
    const ok = update(current=>{
      if(current.groups.some(group=>group.id===id))return current;
      const next = {...current,groups:[...current.groups,{id,creation}]};
      const counts = new Map<string,number>();
      for(const line of bagLines(next)) {
        const count = (counts.get(line.sku)??0)+line.quantity;
        if(count>MAX_PACKAGES) {
          error = packageLimitMessage;
          return null;
        }
        counts.set(line.sku,count);
      }
      return next;
    });
    setMessage(ok?'Composição na sacola.':error);
  }

  return <div className="ready-purchase">
    {accepting&&<>
      <Link className="shop-btn" ref={buy} href={'/checkout?kit='+encodeURIComponent(slug)} prefetch={false}>
        Comprar agora <ArrowRight size={18} aria-hidden="true"/>
      </Link>
      {!buyVisible&&<div className="tree-mobile-buy ready-mobile-buy">
        <div><small>{kitHasFreeExpress(total)?'Frete expresso grátis':'Com frete grátis'}</small><strong>{money(total)}</strong></div>
        <Link className="shop-btn" aria-label="Comprar agora pelo Pix" href={'/checkout?kit='+encodeURIComponent(slug)} prefetch={false}>Comprar agora <ArrowRight size={16} aria-hidden="true"/></Link>
      </div>}
    </>}
    {children}
    {canAdd&&(
      added?<Link className={accepting?'shop-btn shop-btn-outline':'shop-btn'} href="/cart">Ver composição na sacola <Bag size={18} aria-hidden="true"/></Link>
        :<button className={accepting?'shop-btn shop-btn-outline':'shop-btn'} type="button" onClick={add} disabled={!ready}>
          Adicionar à sacola <Bag size={18} aria-hidden="true"/>
        </button>
    )}
    <Link className="shop-text-link" href={'/builder?look='+slug} prefetch={false}>
      Personalizar em 3D <ArrowRight size={18} aria-hidden="true"/>
    </Link>
    <p className="shop-message" role="status" hidden={!message}>{message}</p>
  </div>;
}

export function ReadyTreeGallery({slug,alt}:{slug:string;alt:string}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [enlarged,setEnlarged] = useState(false);
  const [view,setView] = useState<ReadyTreeView>('contents');
  const look = readyTrees.find(kit=>kit.slug===slug)!;
  const description = view==='contents'?readyTreeContentsAlt(look):alt;
  const label = view==='contents'?'Itens do kit':'Árvore decorada';
  const views = [{id:'contents',name:'Itens do kit'},{id:'decorated',name:'Árvore decorada'}] as const;
  return <div className="ready-gallery">
    <button className="ready-cover" type="button" aria-label={'Ampliar '+label.toLowerCase()} onClick={()=>{
      setEnlarged(true);
      dialog.current?.showModal();
    }}>
      <img key={view} src={readyTreeImage(slug,'card',view)} width={640} height={view==='contents'?640:800} alt={description} fetchPriority="high"/>
      <span className="shop-zoom"><MagnifyingGlassPlus size={18} aria-hidden="true"/> <span>Ampliar</span></span>
    </button>
    <div className="ready-gallery-views" role="group" aria-label="Escolher foto do kit">
      {views.map(option=><button key={option.id} type="button" aria-pressed={view===option.id} onClick={()=>setView(option.id)}>
        <img src={readyTreeImage(slug,'card',option.id)} width={64} height={64} alt="" loading="lazy" decoding="async"/>
        <span>{option.name}</span>
      </button>)}
    </div>
    <p className="shop-photo-label">{view==='contents'?'Imagem ilustrativa dos itens incluídos':'Imagem ilustrativa da composição decorada'}</p>
    <dialog className="shop-dialog" aria-label={'Imagem ampliada · '+label} ref={dialog} onClose={()=>setEnlarged(false)}
      onClick={event=>{if(event.target===event.currentTarget)event.currentTarget.close()}}>
      <div>
        <button className="shop-icon-close" type="button" aria-label="Fechar imagem" onClick={()=>dialog.current?.close()}><X size={23}/></button>
        {enlarged&&<img src={readyTreeImage(slug,'detail',view)} width={view==='contents'?2048:1080} height={view==='contents'?2048:1350} alt={description}/>}
      </div>
    </dialog>
  </div>;
}
