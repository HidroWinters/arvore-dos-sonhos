'use client';

import {useEffect,useRef,useState,type ReactNode} from 'react';
import Link from 'next/link';
import {ArrowRight,MagnifyingGlassPlus,X} from '@phosphor-icons/react';
import {categories,decorateTreeHref,MAX_PACKAGES,money,packageLimitMessage,treeOnlyLabel,type Product,type ProductPhoto} from '@/lib/shop/catalog';
import {bagLines,useShop} from './ShopState';

const photoLabels = {cover:'Imagem de estúdio',listing:'Foto do anúncio',review:'Foto de comprador'};

import {DeliveryOffer} from './CommerceClient';
import type {DeliveryPhase} from '@/lib/shop/delivery-window';

export function ProductDetail({product,initialSku,accepting,closed,phase,paused,suggestions}:{product:Product;initialSku?:string;accepting:boolean;closed:boolean;phase:DeliveryPhase;paused:string[]|null;suggestions?:ReactNode}) {
  const [variantIndex,setVariantIndex] = useState(()=>Math.max(0,product.variants.findIndex(option=>option.sku===initialSku)));
  const [imageIndex,setImageIndex] = useState(0);
  const [quantity,setQuantity] = useState(1);
  const [status,setStatus] = useState('');
  const [added,setAdded] = useState(false);
  const [zoomPhoto,setZoomPhoto] = useState<ProductPhoto>();
  const [showMobileBuy,setShowMobileBuy] = useState(true);
  const dialog = useRef<HTMLDialogElement>(null);
  const decorateAction = useRef<HTMLAnchorElement>(null);
  const sizes = useRef<HTMLFieldSetElement>(null);
  const {data,ready,update} = useShop();
  const variant = product.variants[variantIndex];
  const listing = variant.gallery.filter(image=>image.source==='listing');
  const photos = variant.cover ? [variant.cover,...listing] : listing;
  const photo = photos[imageIndex];
  const specs = variant.specs;
  const isTree = product.category==='trees';
  const isJoth = variant.sku==='pinheiro-verde-180';
  const decorateHref = isTree&&variant.asset?decorateTreeHref(variant.sku):undefined;
  const treePhotoNote = 'Enfeites e luzes que aparecem na foto são ilustrativos.';

  useEffect(()=>{
    const action=decorateAction.current;
    if(!action)return;
    const observer=new IntersectionObserver(([entry])=>{
      setShowMobileBuy(!entry.isIntersecting&&entry.boundingClientRect.top>0);
    },{rootMargin:'0px 0px -76px 0px'});
    observer.observe(action);
    return ()=>observer.disconnect();
  },[decorateHref]);

  useEffect(()=>{
    if(location.hash==='#tamanho')sizes.current?.focus({preventScroll:true});
  },[]);

  function zoom(image:ProductPhoto) {
    setZoomPhoto(image);
    dialog.current?.showModal();
  }

  function add() {
    const inBag = bagLines(data).filter(line=>line.sku===variant.sku).reduce((count,line)=>count+line.quantity,0);
    if(inBag+quantity>MAX_PACKAGES){setStatus(packageLimitMessage);setAdded(false);return;}
    const ok = update(current=>{
      const existing = current.items.find(line=>line.sku===variant.sku);
      const items = existing
        ? current.items.map(line=>line.sku===variant.sku?{...line,quantity:line.quantity+quantity}:line)
        : [...current.items,{sku:variant.sku,quantity}];
      return {...current,items};
    });
    setAdded(ok);
    setStatus(ok?'Adicionado à sacola.':'Não foi possível salvar a sacola neste navegador.');
  }

  return <section className="shop-wrap shop-page product-page">
    <div className="shop-breadcrumb"><Link href="/collections">Coleção</Link><span>/</span><Link href={'/collections?categoria='+product.category}>{categories.find(item=>item.id===product.category)?.name}</Link></div>
    <div className="shop-detail-grid">
      <div className="shop-detail-heading">
        <p className="shop-eyebrow">{categories.find(item=>item.id===product.category)?.name}</p>
        <h1>{product.name}</h1>
        <p className="shop-detail-description">{product.finish}.</p>
        {isTree&&<p className="tree-offer-label">{treeOnlyLabel}</p>}
      </div>
      <div className="shop-gallery">
        {photo ? <button className="shop-detail-image" data-cover={photo.source==='cover'||undefined} onClick={()=>zoom(photo)} aria-label={`Ampliar ${product.name} · ${variant.label}`}>
          <img src={photo.thumbnail} alt={photo.alt} width={600} height={600} fetchPriority="high"/>
          <span className="shop-zoom"><MagnifyingGlassPlus size={19}/> Ampliar</span>
        </button> : <div className="shop-detail-image shop-photo-pending">Foto do produto em preparação</div>}
        {photo&&<p className="shop-photo-label">{photoLabels[photo.source]}{photo.source==='cover'&&photo.credit&&' · '+photo.credit}
          {photo.illustrative&&' · Imagem ilustrativa do fornecedor'}</p>}
        {isTree&&photo?.source==='listing'&&<p className="tree-photo-note">{treePhotoNote}</p>}
        {photos.length>1&&<div className="shop-photo-options" role="group" aria-label="Imagem de estúdio e fotos do anúncio">
          {photos.map((image,index)=><button key={image.source+':'+image.thumbnail} type="button" aria-pressed={imageIndex===index}
            aria-label={image.source==='cover'?'Ver imagem de estúdio':`Ver foto do anúncio ${index+1-(variant.cover?1:0)}`} onClick={()=>setImageIndex(index)}>
            <img src={image.thumbnail} alt="" width={72} height={72} loading="lazy"/>
          </button>)}
        </div>}
      </div>
      <div className="shop-detail-copy">
        <strong className="shop-detail-price">{money(variant.price)}</strong>
        {paused&&!paused.includes(variant.sku)&&<DeliveryOffer phase={phase} buy total={variant.price*quantity}/>}
        {product.variants.length>1 ? <fieldset className="shop-variants" id={isTree?'tamanho':undefined}
          ref={sizes} tabIndex={isTree?-1:undefined}><legend>{isTree?'Escolha o tamanho':'Variante'}</legend>
          {product.variants.map((option,index)=><label key={option.sku}><input type="radio" name="variant" checked={index===variantIndex}
            onChange={()=>{setVariantIndex(index);setImageIndex(0);setStatus('');setAdded(false)}}/><span>{option.label}</span></label>)}
        </fieldset> : isJoth ? <ul className="joth-specs" aria-label="Medidas e base">
          <li><strong>180 cm</strong><span>de altura</span></li>
          <li><strong>92 cm</strong><span>de largura de copa</span></li>
          <li><strong>600</strong><span>galhos</span></li>
          <li><strong>Metal</strong><span>material da base</span></li>
        </ul> : <p className="shop-meta">{variant.label}</p>}
        <p className="shop-package">{isTree&&<strong>Na embalagem </strong>}{specs.package}</p>
        {isTree?<div className="shop-tree-actions">
          {decorateHref&&<Link ref={decorateAction} className="shop-btn" href={decorateHref} prefetch={false}>Enfeitar agora <ArrowRight size={18}/></Link>}
        </div>:<p className="shop-meta">{variant.units>1?'Pacote com '+variant.units+' unidades':'Venda por unidade'}</p>}
        {!closed&&<div className="shop-detail-buy"><label className="shop-field">Quantidade<select value={quantity} onChange={event=>setQuantity(Number(event.target.value))}>
          {Array.from({length:10},(_,index)=><option key={index+1}>{index+1}</option>)}</select></label>
          {accepting&&<Link className="shop-btn" href={'/checkout?sku='+encodeURIComponent(variant.sku)+'&quantidade='+quantity} prefetch={false}>
            {isTree?'Comprar só a árvore':'Comprar agora'} <ArrowRight size={18} aria-hidden="true"/>
          </Link>}
          <button className={isTree||accepting?'shop-btn shop-btn-outline':'shop-btn'} disabled={!ready} onClick={add}>{isTree?'Adicionar só a árvore à sacola':'Adicionar à sacola'} <ArrowRight size={18}/></button>
        </div>}
        <div className="shop-actions">{isTree&&<Link className="shop-text-link" href="/ajuda/frete-e-prazos">Frete e prazos <ArrowRight size={16}/></Link>}
          {!isTree&&variant.asset&&<Link className="shop-text-link" href={'/builder?sku='+variant.sku} prefetch={false}>Experimentar na árvore <ArrowRight size={18}/></Link>}
          {added&&<Link className="shop-text-link" href="/cart">Ver sacola <ArrowRight size={18}/></Link>}</div>
        <p className="shop-message" role="status" hidden={!status}>{status}</p>
      </div>
    </div>
    {decorateHref&&showMobileBuy&&<div className="tree-mobile-buy">
      <div><small>{variant.height?variant.height+' cm · ':''}Sem enfeites</small><strong>{money(variant.price)}</strong></div>
      <Link className="shop-btn" href={decorateHref} prefetch={false}>Enfeitar agora <ArrowRight size={17}/></Link>
    </div>}
    <section className="product-specs" aria-labelledby="product-specs-title">
      <div><p className="shop-eyebrow">Ficha técnica</p><h2 id="product-specs-title">Detalhes do produto</h2>
        <p>Medidas, materiais e embalagem informados pelo fornecedor.</p></div>
      <div><dl>
        <div><dt>Medidas</dt><dd>{specs.dimensions}</dd></div>
        <div><dt>Acabamento e material</dt><dd>{specs.material}</dd></div>
        <div><dt>Embalagem</dt><dd>{specs.package}</dd></div>
        <div><dt>{product.category==='trees'?'Montagem':'Como usar'}</dt><dd>{specs.setup}</dd></div>
        {variant.asset&&<div><dt>Personalizador</dt><dd>Visualização 3D da variante selecionada.</dd></div>}
      </dl>{!isTree&&<Link className="shop-text-link" href="/ajuda/frete-e-prazos">Frete e prazos <ArrowRight size={16}/></Link>}</div>
    </section>
    <div className="product-review-link"><Link className="shop-text-link" href={'/avaliacoes?produto='+encodeURIComponent(product.slug)}>
      Ver avaliações <ArrowRight size={16} aria-hidden="true"/>
    </Link></div>
    {suggestions}
    <dialog className="shop-dialog" ref={dialog} aria-label={product.name+' · Imagem ampliada'} onClose={()=>setZoomPhoto(undefined)}
      onClick={event=>{if(event.currentTarget===event.target)event.currentTarget.close()}}>
      <div><button className="shop-icon-close" aria-label="Fechar imagem" onClick={()=>dialog.current?.close()}><X size={23}/></button>
        {zoomPhoto&&<><img src={zoomPhoto.detail} alt={zoomPhoto.alt}/>
          <p>{photoLabels[zoomPhoto.source]}{zoomPhoto.credit&&' · '+zoomPhoto.credit}{zoomPhoto.illustrative&&' · Imagem ilustrativa do fornecedor'}</p>
          {isTree&&zoomPhoto.source!=='cover'&&<p>{treePhotoNote}</p>}</>}
      </div>
    </dialog>
  </section>;
}

