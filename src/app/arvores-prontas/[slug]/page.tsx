import Link from 'next/link';
import {notFound} from 'next/navigation';
import {heightCm} from '@/components/builder/catalog';
import {ReadyTreeGallery,ReadyTreePurchase} from '@/components/shop/ReadyTreeActions';
import {ReadyTreeCards} from '@/components/shop/ReadyTreeCards';
import {ReviewGallery} from '@/components/shop/ReviewGallery';
import {DeliveryOffer} from '@/components/shop/CommerceClient';
import {HolidayPopup} from '@/components/shop/HolidayPopup';
import {storefrontForViewer} from '@/lib/shop/commercial-admin';
import {kitLabel,money,variantBySku} from '@/lib/shop/catalog';
import {readyTreeImage,readyTrees,resolveReadyTree} from '@/lib/shop/ready-trees';
import {readyKitDiscount} from '@/lib/shop/promotions';
import {availableHolidayKits} from '@/lib/shop/holiday-storefront';
import {kitHasFreeExpress} from '@/lib/shop/delivery-window';
import {readyTreeHeightLabel} from '@/lib/shop/ready-tree-display';
import {featuredKitReviews,reviewedProducts,reviewEntriesFor,reviewOrigin} from '@/lib/shop/selected-reviews';

type Props = {params:Promise<{slug:string}>};
export const dynamicParams = false;
export const dynamic='force-dynamic';
export const generateStaticParams = () => readyTrees.map(({slug})=>({slug}));

export async function generateMetadata({params}:Props) {
  const {slug} = await params;
  const look = readyTrees.find(item=>item.slug===slug);
  if(!look)return {};
  return {title:look.name,description:look.description,
    metadataBase:new URL(process.env.ARVORE_SITE_URL||process.env.URL||(process.env.VERCEL_URL?'https://'+process.env.VERCEL_URL:'http://127.0.0.1:3013')),
    openGraph:{title:look.name,description:look.description,images:[readyTreeImage(slug,'card')]}};
}

export default async function ReadyTreePage({params}:Props) {
  const {slug} = await params;
  const look = readyTrees.find(item=>item.slug===slug);
  if(!look)notFound();
  const reviews=reviewEntriesFor(reviewedProducts,new Set(look.packages.map(([sku])=>sku)));
  const featuredReviews=featuredKitReviews(reviews);
  const {accepting,closed,phase}=await storefrontForViewer();
  const eligibleSlugs=accepting?await availableHolidayKits():null;
  const eligible=!eligibleSlugs||eligibleSlugs.includes(slug);
  const offer=eligible?resolveReadyTree(look):null;
  const discount=offer?readyKitDiscount(look,offer.total):0;
  const finalPrice=offer?offer.total-discount:0;
  const freeExpress=accepting&&kitHasFreeExpress(finalPrice);
  const tree = variantBySku.get(look.packages[0][0]);
  const width = Number(tree?.variant.specs.dimensions.match(/(\d+) cm de (?:largura máxima|diâmetro de copa)/)?.[1]);
  const cords = offer?.creation.lights.length??0;
  const lights = (offer?.lines??[]).map(({sku})=>variantBySku.get(sku)!)
    .filter(({product,variant})=>product.category==='lights'||variant.asset==='star:illuminated');
  let balls = 0;
  let ornaments = 0;
  for (const {sku,quantity} of offer?.lines??[]) {
    const {product,variant} = variantBySku.get(sku)!;
    if (product.category==='baubles') balls+=quantity*variant.units;
    if (product.category==='figures'||product.category==='stars') ornaments+=quantity*variant.units;
  }
  const contents = [
    slug==='natal-classico'?'Árvore com base metálica de quatro pés':'Árvore com base',
    balls>0&&(balls===1?'1 bola':balls+' bolas'),
    ornaments>0&&(ornaments===1?'1 enfeite':ornaments+' enfeites'),
    cords>0&&(cords===1?'1 cordão de luz':cords+' cordões de luz'),
  ].filter(Boolean).join(' · ');
  return <section className="shop-wrap shop-page ready-detail">
    {accepting&&offer&&<HolidayPopup phase={phase} direct offers={[{slug,name:look.name,price:finalPrice,discount,image:readyTreeImage(slug,'card','decorated')}]}/>}
    <div className="shop-breadcrumb"><Link href="/arvores-prontas">Árvores prontas</Link></div>
    <div className="ready-detail-grid">
      <div className="ready-detail-heading">
        <h1>{look.name}</h1>
        <p className="ready-assembly">Kit completo para montar em casa</p>
      </div>
      <ReadyTreeGallery slug={slug} alt={look.alt}/>
      <div className="ready-offer">
        {offer ? <>
          <div className="ready-price"><strong>{money(finalPrice)}</strong></div>
          {discount>0&&<p className="holiday-discount">{money(discount)} de desconto extra no kit</p>}
          <ul className="ready-offer-facts">
            <li><strong>{readyTreeHeightLabel(tree?.variant.height??heightCm(offer.creation.height))} de altura{width>0&&' × '+readyTreeHeightLabel(width)+' de largura'}</strong></li>
            <li>{contents}</li>
          </ul>
        </> : <p role="status">Esta composição está temporariamente indisponível.</p>}
        {featuredReviews.length>0&&<a className="shop-text-link ready-parts-review" href="#avaliacoes-das-pecas">Ver avaliações das peças</a>}
      </div>
      {offer&&<div className="ready-order">
        <ReadyTreePurchase slug={slug} creation={offer.creation} accepting={accepting} canAdd={!closed} total={finalPrice}>
          <DeliveryOffer phase={phase} buy total={finalPrice} freeExpress={freeExpress} addressAfterPix/>
        </ReadyTreePurchase>
      </div>}
      <div className="ready-detail-buy">
        <p className="ready-tree-spec">{look.description}</p>
        {offer&&<section className="ready-content" aria-labelledby="ready-content-title">
          <h2 id="ready-content-title">O que chega na caixa?</h2>
          <ul>{offer.lines.map(line=>{
            const {product,variant} = variantBySku.get(line.sku)!;
            return <li key={line.sku}>
              <div><strong>{product.name}</strong><span>{variant.label}</span></div>
              <span>{variant.units>1
                ? <>{kitLabel(line.quantity)}<small>{line.quantity*variant.units} peças na entrega</small></>
                : line.quantity+' '+(line.quantity===1?'unidade':'unidades')}</span>
            </li>;
          })}</ul>
          <div className="ready-questions">
            {lights.length>0&&<details>
              <summary>Como as luzes são alimentadas?</summary>
              {lights.map(({product,variant})=><div key={variant.sku}>
                <p><strong>{product.name} · {variant.label}</strong></p>
                <p>{variant.lightSpecs?.power??variant.specs.setup}</p>
                <p>{variant.specs.package}</p>
              </div>)}
            </details>}
            <details>
              <summary>Como o kit é entregue?</summary>
              <p>A árvore, os enfeites e as luzes do kit chegam juntos, prontos para montar em casa.</p>
            </details>
          </div>
        </section>}
      </div>
    </div>
    {featuredReviews.length>0&&<section className="ready-kit-reviews" aria-labelledby="avaliacoes-das-pecas">
      <h2 id="avaliacoes-das-pecas" tabIndex={-1}>Avaliações das peças deste kit</h2>
      <p className="reviews-origin">{reviewOrigin}</p>
      <ReviewGallery entries={featuredReviews} headingLevel={3}/>
      {reviews.length>featuredReviews.length&&<Link className="shop-text-link" href={'/avaliacoes?kit='+encodeURIComponent(slug)}>
        Ver todas as avaliações das peças
      </Link>}
    </section>}
    {!closed&&<ReadyTreeCards suggestions={{excludeSlug:slug,eligibleSlugs}}/>}
  </section>;
}
