import Link from 'next/link';
import {ArrowRight} from '@phosphor-icons/react/dist/ssr';
import {ReviewGallery} from '@/components/shop/ReviewGallery';
import {storefront} from '@/lib/shop/commercial-http';
import {availableHolidayKits} from '@/lib/shop/holiday-storefront';
import {arrivalPromise,kitHasFreeExpress} from '@/lib/shop/delivery-window';
import {pairsFor} from '@/lib/shop/promotions';
import {money} from '@/lib/shop/catalog';
import {campaignName} from '@/lib/shop/campaign';
import {readyTreeContentsAlt,readyTreeImage,readyTreePath,readyTrees,resolveReadyTree} from '@/lib/shop/ready-trees';
import {fitsHeight,kitPieces,leadKitSlug,readyTreeCards,readyTreeHeightLabel,readyTreeHeights,showcaseOrder} from '@/lib/shop/ready-tree-display';
import {featuredKitReviews,reviewedProducts,reviewEntriesFor,reviewOrigin} from '@/lib/shop/selected-reviews';
export const dynamic='force-dynamic';

export const metadata = {
  title:'Achadinhos de Natal: árvores completas',
  description:'Árvore, enfeites e luzes que já combinam, num kit só. Frete grátis para todo o Brasil.',
};

export default async function ReadyTreesPage({searchParams}:{searchParams:Promise<{altura?:string|string[]}>}) {
  const {altura} = await searchParams;
  const heightRange = readyTreeHeights.find(range=>range.id===altura);
  const {accepting}=storefront();
  const eligible=accepting?await availableHolidayKits():null;
  const all=readyTreeCards(eligible);
  const cards=showcaseOrder(all).filter(card=>!heightRange||fitsHeight(card.height,heightRange));
  const prices=all.filter(card=>card.available).map(card=>card.total);
  const now=new Date();
  const reviews=featuredKitReviews(reviewEntriesFor(reviewedProducts,new Set(readyTrees.flatMap(kit=>kit.packages.map(([sku])=>sku))))
    .filter(review=>review.photos.length>0&&review.rating===5));
  return <section className="shop-wrap shop-page kits-page">
    <div className="kits-header">
      <h1><span>{campaignName}:</span> árvore completa{prices.length>0&&<> a partir de {money(Math.min(...prices))}</>}</h1>
      <p>Árvore, enfeites e luzes no mesmo kit, já combinando. <strong>Frete grátis para todo o Brasil.</strong></p>
      {accepting&&<p className="kits-arrival">{arrivalPromise(now).full}.</p>}
    </div>
    <nav className="kits-filter" aria-label="Filtrar por altura">
      <Link href="/arvores-prontas" aria-current={heightRange?undefined:'true'} scroll={false}>Todas</Link>
      {readyTreeHeights.map(({id,label})=><Link key={id} href={'/arvores-prontas?altura='+id} scroll={false}
        aria-current={heightRange?.id===id?'true':undefined}>{label}</Link>)}
    </nav>
    <ul className="kits-grid">{cards.map(({look,available,total,height},index)=>{
      const lead=look.slug===leadKitSlug&&available&&!heightRange;
      const pair=available&&eligible?pairsFor(look,eligible).find(({second})=>second===look):undefined;
      const pieces=available?kitPieces(resolveReadyTree(look)!.lines):[];
      return <li key={look.slug} className={lead?'kit-card kit-card-lead':'kit-card'}>
        <Link href={readyTreePath(look.slug)} prefetch={false}>
          <div className="kit-card-photos">
            <figure className="kit-photo-box">
              <img src={readyTreeImage(look.slug,'card')} width={640} height={640} alt={readyTreeContentsAlt(look)}
                loading={index>3?'lazy':undefined} fetchPriority={index<2?'high':undefined} decoding="async"/>
              {lead&&<figcaption>Chega assim</figcaption>}
            </figure>
            {lead&&<figure className="kit-photo-room">
              <img src={readyTreeImage(look.slug,'card','decorated')} width={640} height={800} alt={look.alt} loading="lazy" decoding="async"/>
              <figcaption>Fica assim</figcaption>
            </figure>}
          </div>
          <div className="kit-card-copy">
            <h2>{look.name}</h2>
            <p>{height!==undefined&&<>{readyTreeHeightLabel(height)}{pieces.length>0&&', '}</>}{pieces.join(', ')}</p>
            <strong className="kit-card-price">{available?money(total):'Indisponível'}</strong>
            {available&&accepting&&<small>{kitHasFreeExpress(total)?'Expresso grátis. ':'Frete grátis. '}{arrivalPromise(now,kitHasFreeExpress(total)).short}</small>}
            {pair&&<span className="kit-card-pair">Leve 2 por {money(pair.price)}</span>}
            <span className="shop-btn">{lead?'Quero ver este kit':'Ver kit'} <ArrowRight size={17} aria-hidden="true"/></span>
          </div>
        </Link>
      </li>;
    })}</ul>
    <p className="kits-photo-note">Imagens ilustrativas. Você recebe as peças e quantidades listadas na página de cada kit.</p>
    {reviews.length>0&&<section className="kits-section" aria-labelledby="fotos-compradores">
      <h2 id="fotos-compradores">Fotos reais de compradores</h2>
      <p>{reviewOrigin}</p>
      <ReviewGallery entries={reviews} headingLevel={3}/>
      <Link className="shop-text-link" href="/avaliacoes">Ver todas as avaliações</Link>
    </section>}
    <section className="kits-section kits-answers" aria-labelledby="antes-de-comprar">
      <h2 id="antes-de-comprar">Antes de comprar</h2>
      <div>
        <details open><summary>Quando chega?</summary><p>Frete grátis em até 5 dias corridos depois do Pix, ou expresso em até 3 dias. Pagando em 20 ou 21/12, a entrega expressa é grátis para chegar antes do Natal. A data aparece antes de você pagar.</p></details>
        <details><summary>Por que o preço é baixo?</summary><p>O pagamento é só por Pix, então não há taxa de cartão no preço. Você recebe as peças e quantidades listadas no kit.</p></details>
        <details><summary>A árvore já vem montada?</summary><p>Não. Árvore, enfeites e luzes chegam separados, e você monta em casa.</p></details>
        <details><summary>E se vier com defeito ou faltar peça?</summary><p>Fale com a loja e mande uma foto. Você tem a garantia legal. <Link href="/ajuda/trocas-e-devolucoes">Ver como funciona</Link></p></details>
        <details><summary>Como faço o pedido?</summary><p>Escolha o kit, informe o endereço de entrega e pague com Pix. Na confirmação você recebe o link para acompanhar o envio.</p></details>
        <details><summary>E se eu não gostar?</summary><p>Você tem 7 dias depois de receber para desistir, com devolução sem custo e o dinheiro de volta. <Link href="/ajuda/trocas-e-devolucoes">Ver como funciona</Link></p></details>
        <details><summary>Com quem eu falo?</summary><p>Os dados do vendedor e o e-mail de atendimento estão na <Link href="/ajuda/contato">página de contato</Link>.</p></details>
      </div>
    </section>
  </section>;
}
