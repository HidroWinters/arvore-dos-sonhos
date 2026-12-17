
'use client';

import Link from 'next/link';
import {useState} from 'react';
import {ArrowRight,Minus,Plus} from '@phosphor-icons/react';
import {composition,compositionLines,decorateTreeHref,lineTotal,coverPhoto,kitLabel,MAX_PACKAGES,money,packageLimitMessage,piecesOnTree,removeCompositionItem,subtotal,treeOnlyLabel,treePresentation,variantBySku,type CompositionLine,type SaleLine} from '@/lib/shop/catalog';
import {readyTreeGroupId,readyTrees} from '@/lib/shop/ready-trees';
import {hasFreeExpressKit,holidayGroup,holidayOffers} from '@/lib/shop/promotions';
import type {DeliveryPhase} from '@/lib/shop/delivery-window';
import {heightCm} from '@/components/builder/catalog';
import {bagLines,hasBagIssues,useShop} from './ShopState';
import {DeliveryOffer,OrderLimitNotice} from './CommerceClient';
import {campaignLimitLabel,campaignOrderLimit,campaignTitle} from '@/lib/shop/campaign';

function CartLine({line,remove,adjust}:{line:SaleLine|CompositionLine;remove:()=>void;adjust?:(delta:number)=>void}) {
  const entry = variantBySku.get(line.sku);
  if(!entry) return <li className="shop-cart-line"><div className="shop-cart-line-info">
    <strong>{line.sku.replaceAll('-',' ')}</strong><p>Variante indisponível</p>
  </div><button className="shop-quiet" onClick={remove}>Remover</button></li>;
  const {product,variant} = entry;
  const photo = coverPhoto(variant);
  const href = '/product/'+product.slug+'?sku='+encodeURIComponent(line.sku);
  const standaloneTree = adjust&&product.category==='trees';
  return <li className="shop-cart-line">
    <Link href={href} className="shop-cart-image" aria-label={product.name+' · '+variant.label}>
      {photo?<img src={photo.thumbnail} alt="" width={104} height={104}/>:<span>Foto em preparação</span>}
    </Link>
    <div className="shop-cart-line-info">
      <Link href={href}><strong>{product.name}</strong></Link>
      <p>{variant.label}</p>
      {variant.lightSpecs?.power&&<p>Alimentação {variant.lightSpecs.power}</p>}
      {standaloneTree&&<p className="tree-offer-label">{treeOnlyLabel}</p>}
      {'onTree' in line && variant.units>1 && <p>{kitLabel(line.quantity)} · {piecesOnTree(line.onTree,product.category)} · {money(variant.price)} por kit
        {` · ${line.quantity*variant.units} peças na entrega`}</p>}
      {adjust&&variant.units>1&&<p>{kitLabel(line.quantity)} · {line.quantity*variant.units} peças na entrega</p>}
      {adjust ? <div className="shop-cart-controls"><div className="shop-quantity">
        <button aria-label={'Diminuir '+product.name} disabled={line.quantity===1} onClick={()=>adjust(-1)}><Minus size={16}/></button>
        <output aria-label={'Quantidade de '+product.name}>{line.quantity}</output>
        <button aria-label={'Aumentar '+product.name} onClick={()=>adjust(1)}><Plus size={16}/></button>
      </div>{standaloneTree&&variant.asset&&<Link className="shop-text-link" href={decorateTreeHref(variant.sku,true)} prefetch={false}>Enfeitar agora <ArrowRight size={15}/></Link>}</div>
        : variant.units===1 && <p>{product.category==='lights'
          ? `${line.quantity} ${line.quantity===1?'cordão':'cordões'} · ${money(variant.price)} por cordão`
          : `${line.quantity} × ${money(variant.price)}`}</p>}
    </div>
    <div className="shop-cart-line-end"><strong>{money(lineTotal(line))}</strong><button className="shop-quiet" aria-label={'Remover '+product.name} onClick={remove}>Remover</button></div>
  </li>;
}

export function Cart({accepting,phase,eligibleHolidayKits}:{accepting:boolean;phase:DeliveryPhase;eligibleHolidayKits:string[]}) {
  const {data,ready,update} = useShop();
  const [message,setMessage] = useState('');
  const lines = bagLines(data);
  const productsTotal=subtotal(lines);
  const kits=data.groups.flatMap(group=>{
    const kit=holidayGroup(group.id,group.creation);
    return kit&&eligibleHolidayKits.includes(kit)?[kit]:[];
  });
  const discount=holidayOffers(lines,kits).reduce((sum,item)=>sum+item.cents,0);
  const total=productsTotal-discount;
  const freeExpress=hasFreeExpressKit(lines,kits);
  const excess=Math.max(0,total-campaignOrderLimit);
  const needsReview = hasBagIssues(data);
  function updateBag(apply:Parameters<typeof update>[0]) {
    setMessage(update(apply)?'Sacola atualizada.':'Não foi possível atualizar a sacola neste navegador.');
  }
  return <section className="shop-wrap shop-page">
    <div className="shop-page-heading"><p className="shop-eyebrow">Sua seleção de Natal</p><h1>Sacola</h1></div>
    {!ready ? <p role="status">Carregando a sacola…</p> : !data.items.length&&!data.groups.length ?
      <div className="shop-empty"><h2>Sua sacola está vazia</h2><p>Escolha uma árvore ou adicione as peças da sua composição.</p>
        <Link className="shop-btn" href="/collections">Explorar a coleção <ArrowRight size={18}/></Link></div>
      : <div className="shop-cart-grid">
        {accepting&&excess>0&&<OrderLimitNotice total={total}/>}
        <div id="sacola-itens" className="shop-cart-items" tabIndex={-1}>
          {data.groups.map(group=><section className="shop-cart-group" key={group.id} aria-label="Composição da árvore">
            <div className="shop-cart-group-head"><div><p className="shop-eyebrow">Para montar em casa</p><h2>{readyTrees.find(look=>readyTreeGroupId(look.slug)===group.id)?.name??treePresentation(group.creation).name}</h2>
              <p>{heightCm(group.creation.height)} cm · {group.creation.decorations.length} enfeites</p></div>
              <Link className="shop-text-link" href={'/builder?group='+encodeURIComponent(group.id)} prefetch={false}>Editar árvore <ArrowRight size={17}/></Link></div>
            {composition(group.creation).issues.length>0&&<p>Edite a árvore para revisar as variantes indisponíveis. <button type="button" className="shop-quiet" onClick={()=>updateBag(current=>({...current,groups:current.groups.filter(item=>item.id!==group.id)}))}>Remover composição</button></p>}
            <ul>{compositionLines(group.creation).map(line=><CartLine key={line.sku} line={line} remove={()=>{
              const asset = variantBySku.get(line.sku)!.variant.asset;
              if (!asset) return;
              updateBag(current=>({...current,groups:current.groups.flatMap(item=>{
                if (item.id!==group.id) return [item];
                if (asset.startsWith('tree:')) return [];
                return [{...item,creation:removeCompositionItem(item.creation,asset,line.sku)}];
              })}));
            }}/>)}</ul>
          </section>)}
          {data.items.length>0&&<section className="shop-cart-group"><h2>Produtos avulsos</h2>
            <ul>{data.items.map(line=><CartLine key={line.sku} line={line}
              remove={()=>updateBag(current=>({...current,items:current.items.filter(item=>item.sku!==line.sku)}))}
              adjust={delta=>{
                const units = lines.filter(item=>item.sku===line.sku).reduce((sum,item)=>sum+item.quantity,0);
                if(units+delta>MAX_PACKAGES){setMessage(packageLimitMessage);return;}
                updateBag(current=>({...current,items:current.items.map(item=>item.sku===line.sku?{...item,quantity:Math.max(1,item.quantity+delta)}:item)}));
              }}/>)}</ul>
          </section>}
        </div>
        <aside className="shop-order-summary" aria-label="Resumo da sacola">
          <h2>Resumo</h2><div><span>Produtos</span><strong>{money(productsTotal)}</strong></div>
          {discount>0&&<div className="holiday-discount"><span>Desconto extra nos kits</span><strong>− {money(discount)}</strong></div>}
          <div><span>Total</span><strong>{money(total)}</strong></div>
          {accepting&&excess===0&&<p><strong>{campaignTitle}</strong><br/>{campaignLimitLabel}</p>}
          {!needsReview&&<DeliveryOffer phase={phase} total={total} freeExpress={freeExpress}/>}
          {needsReview&&<p role="status">Revise os itens da sacola antes de continuar.</p>}
          {accepting&&!needsReview&&!excess&&<Link href="/checkout" prefetch={false} className="shop-btn">Revisar pedido <ArrowRight size={18}/></Link>}
          <Link href="/collections" className={accepting?'shop-text-link':'shop-btn shop-btn-outline'}>Continuar escolhendo</Link>
        </aside>
        {accepting&&excess>0?<div className="shop-mobile-summary shop-mobile-summary-limit">
          <div><small>Limite de R$ {campaignOrderLimit/100}</small><strong>{money(total)}</strong></div>
          <a href="#sacola-itens" className="shop-btn">Ajustar itens <ArrowRight size={18}/></a>
        </div>:!needsReview&&accepting&&<div className="shop-mobile-summary"><div><small>{freeExpress?'Frete expresso grátis':'Com frete grátis'}</small><strong>{money(total)}</strong></div>
          <Link href="/checkout" prefetch={false} className="shop-btn">Revisar pedido <ArrowRight size={18}/></Link></div>}
      </div>}
    <p role="status" className="shop-message">{message}</p>
  </section>;
}

