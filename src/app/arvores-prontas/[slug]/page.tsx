import Link from 'next/link';
import {notFound} from 'next/navigation';
import {ArrowRight,ArrowUUpLeft,EnvelopeSimple,MapPin,WhatsappLogo,Wrench} from '@phosphor-icons/react/dist/ssr';
import {heightCm} from '@/components/builder/catalog';
import {ReadyTreeGallery,ReadyTreePurchase} from '@/components/shop/ReadyTreeActions';
import {ReadyTreeCards} from '@/components/shop/ReadyTreeCards';
import {ReviewGallery} from '@/components/shop/ReviewGallery';
import {PixelEvent} from '@/components/shop/Pixel';
import {supportWhatsapp} from '@/lib/shop/commercial-http';
import {storefrontForViewer} from '@/lib/shop/commercial-admin';
import {money,variantBySku} from '@/lib/shop/catalog';
import {readyTreeImage,readyTrees,resolveReadyTree} from '@/lib/shop/ready-trees';
import {pairsFor,readyKitDiscount} from '@/lib/shop/promotions';
import {availableHolidayKits} from '@/lib/shop/holiday-storefront';
import {arrivalPromise,kitHasFreeExpress} from '@/lib/shop/delivery-window';
import {kitPieces,readyTreeHeightLabel} from '@/lib/shop/ready-tree-display';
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
  const {accepting,closed}=await storefrontForViewer();
  const eligibleSlugs=accepting?await availableHolidayKits():null;
  const eligible=!eligibleSlugs||eligibleSlugs.includes(slug);
  const offer=eligible?resolveReadyTree(look):null;
  const discount=offer?readyKitDiscount(look,offer.total):0;
  const finalPrice=offer?offer.total-discount:0;
  const freeExpress=accepting&&kitHasFreeExpress(finalPrice);
  const tree = variantBySku.get(look.packages[0][0]);
  const width = Number(tree?.variant.specs.dimensions.match(/(\d+) cm de (?:largura máxima|diâmetro de copa)/)?.[1]);
  const lights = (offer?.lines??[]).map(({sku})=>variantBySku.get(sku)!)
    .filter(({product,variant})=>product.category==='lights'||variant.asset==='star:illuminated');
  const height=readyTreeHeightLabel(tree?.variant.height??heightCm(offer?.creation.height??0));
  const whatsapp=supportWhatsapp();
  const pairs=offer&&accepting&&eligibleSlugs?pairsFor(look,eligibleSlugs).slice(0,3):[];
  const pieces=offer?kitPieces(offer.lines):[];
  const arrival=arrivalPromise(new Date(),freeExpress);
  return <section className="shop-wrap shop-page ready-detail">
    {accepting&&offer&&<PixelEvent name="ViewContent" id={slug} value={finalPrice}/>}
    <div className="shop-breadcrumb"><Link href="/arvores-prontas">Árvores prontas</Link></div>
    <div className="ready-detail-grid">
      <div className="ready-detail-heading">
        <h1>{look.name}</h1>
        <p className="ready-assembly">{offer?['Árvore de '+height,...pieces].join(', '):'Kit completo para montar em casa'}</p>
      </div>
      <ReadyTreeGallery slug={slug} alt={look.alt}/>
      <div className="ready-offer">
        {offer ? <>
          <div className="ready-price"><strong>{money(finalPrice)}</strong></div>
          <p className="kit-arrival">{accepting?<>{freeExpress?'Frete expresso grátis. ':'Frete grátis. '}{arrival.full}.</>:'Frete grátis para todo o Brasil.'}</p>
        </> : <p role="status">Esta composição está temporariamente indisponível.</p>}
      </div>
      {offer&&<div className="ready-order">
        <ReadyTreePurchase slug={slug} creation={offer.creation} accepting={accepting} canAdd={!closed} total={finalPrice}>
          {pairs.length>0&&<section className="kit-pairs" aria-labelledby="leve-duas">
            <h2 id="leve-duas">Leve duas e pague menos</h2>
            <p>Uma para a sala, outra para a varanda ou para presente. Tudo num Pix só, com frete grátis.</p>
            <ul>{pairs.map(({second,price,savings})=><li key={second.slug}>
              <Link href={'/checkout?kit='+slug+'&com='+second.slug} prefetch={false}>
                <img src={readyTreeImage(second.slug,'card','decorated')} width={64} height={80} alt="" loading="lazy"/>
                <span><strong>{second===look?'Mais uma igual':'+ '+second.name}</strong>As duas por <b>{money(price)}</b><small>Você economiza {money(savings)}</small></span>
                <ArrowRight size={20} aria-hidden="true"/>
              </Link>
            </li>)}</ul>
          </section>}
          <ul className="kit-assurances">
            <li><MapPin size={20} aria-hidden="true"/><span><strong>Primeiro o endereço, depois o Pix.</strong> Você vê a data de entrega antes de pagar e recebe um link para acompanhar.</span></li>
            <li><Wrench size={20} aria-hidden="true"/><span><strong>Veio com defeito ou faltou peça?</strong> Mande uma foto para a loja. Você tem a garantia legal.</span></li>
            <li><ArrowUUpLeft size={20} aria-hidden="true"/><span><strong>Não gostou ao ver de perto?</strong> Você tem 7 dias depois de receber para <Link href="/ajuda/trocas-e-devolucoes">devolver sem custo</Link> e receber tudo de volta.</span></li>
            {whatsapp
              ?<li><WhatsappLogo size={20} aria-hidden="true"/><span><strong>Quer falar com alguém antes?</strong> <a href={'https://wa.me/'+whatsapp+'?text='+encodeURIComponent('Oi! Tenho uma dúvida sobre o kit '+look.name+'.')} target="_blank" rel="noreferrer">Chame no WhatsApp</a>.</span></li>
              :<li><EnvelopeSimple size={20} aria-hidden="true"/><span><strong>Ficou com dúvida?</strong> <Link href="/ajuda/contato">Veja quem vende e fale com a loja</Link>.</span></li>}
          </ul>
        </ReadyTreePurchase>
      </div>}
      <div className="ready-detail-buy">
        <p className="ready-tree-spec">{look.description} {width>0&&<>A árvore tem {height} de altura por {readyTreeHeightLabel(width)} de largura: meça o cantinho antes de escolher.</>}</p>
        {offer&&<section className="ready-content" aria-labelledby="ready-content-title">
          <h2 id="ready-content-title">Tudo o que vem no kit</h2>
          <ul>{offer.lines.map(line=>{
            const {product,variant} = variantBySku.get(line.sku)!;
            return <li key={line.sku}>
              <div><strong>{product.name}</strong><span>{variant.label}</span></div>
              <span>{line.quantity*variant.units} {line.quantity*variant.units===1?'unidade':'unidades'}</span>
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
              <summary>A árvore já vem montada?</summary>
              <p>Não. Você recebe a árvore, os enfeites e as luzes separados e monta em casa do jeito da foto ou do seu.</p>
            </details>
            <details>
              <summary>Como o kit é entregue?</summary>
              <p>A árvore, os enfeites e as luzes do kit chegam juntos, prontos para montar em casa.</p>
            </details>
          </div>
          <Link className="shop-text-link" href={'/builder?look='+slug} prefetch={false}>Trocar enfeites no montador 3D <ArrowRight size={18} aria-hidden="true"/></Link>
        </section>}
      </div>
    </div>
    {featuredReviews.length>0&&<section className="ready-kit-reviews" aria-labelledby="avaliacoes-das-pecas">
      <h2 id="avaliacoes-das-pecas" tabIndex={-1}>O que dizem os compradores</h2>
      <p className="reviews-origin">{reviewOrigin}</p>
      <ReviewGallery entries={featuredReviews} headingLevel={3}/>
      {reviews.length>featuredReviews.length&&<Link className="shop-text-link" href={'/avaliacoes?kit='+encodeURIComponent(slug)}>
        Ver todas as avaliações das peças
      </Link>}
    </section>}
    {!closed&&<ReadyTreeCards suggestions={{excludeSlug:slug,eligibleSlugs}}/>}
  </section>;
}
