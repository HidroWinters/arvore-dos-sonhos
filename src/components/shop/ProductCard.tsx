
import Link from 'next/link';
import {ArrowUpRight} from '@phosphor-icons/react/dist/ssr';
import {coverPhoto,decorateTreeHref,money,treeOnlyLabel,type Product,type Variant} from '@/lib/shop/catalog';
import type {DeliveryPhase} from '@/lib/shop/delivery-window';
import {DeliveryCampaignTag} from './CommerceClient';

export function ProductCard({product,variant,suggested=false,phase='off'}:{product:Product;variant?:Variant;suggested?:boolean;phase?:DeliveryPhase}) {
  const first = variant??product.variants[0];
  const photo = coverPhoto(first);
  const lowest = variant?.price??Math.min(...product.variants.map(option=>option.price));
  const href='/product/'+product.slug+(variant?'?sku='+encodeURIComponent(variant.sku):'');
  const tree=product.category==='trees';
  const chosen=variant??(product.variants.length===1?first:undefined);
  const treeSizes=chosen?[chosen.label]:[...new Set(product.variants.map(option=>option.label))];
  return <article className={tree?'shop-product shop-tree-card':'shop-product'}>
    <Link href={href} className="shop-product-link" prefetch={suggested?false:undefined}>
      <div className="shop-product-image">
        {photo ? <img src={photo.thumbnail} alt="" width={480} height={480} loading="lazy" decoding="async"/> : <span className="shop-photo-pending">Foto do produto em preparação</span>}
      </div>
      <div className="shop-product-text">
        <div className="shop-product-title"><h3>{product.name}</h3><ArrowUpRight size={16} aria-hidden="true"/></div>
        {tree?<p className="shop-tree-sizes">{treeSizes.map(label=><span key={label}>{label}</span>)}</p>:<p>{variant?.label??product.finish}</p>}
        <div><strong>{!variant&&product.variants.length>1 ? 'A partir de ' : ''}{money(lowest)}</strong>{(variant||product.variants.every(option=>option.units===first.units))&&first.units>1&&<span>Pacote com {first.units}</span>}</div>
        {phase!=='off'&&<DeliveryCampaignTag phase={phase} total={lowest}/>}
      </div>
    </Link>
    {tree&&!suggested&&<div className="shop-tree-card-offer">
      <p className="tree-offer-label">{treeOnlyLabel}</p>
      <Link className="shop-tree-card-action" href={chosen?.asset?decorateTreeHref(chosen.sku):href+'#tamanho'} prefetch={false}
        aria-label={'Enfeitar agora: '+product.name}>Enfeitar agora <ArrowUpRight size={15} aria-hidden="true"/></Link>
    </div>}
  </article>;
}

