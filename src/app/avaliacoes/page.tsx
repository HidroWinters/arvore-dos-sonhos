import Link from 'next/link';
import {ReviewGallery} from '@/components/shop/ReviewGallery';
import {productBySlug} from '@/lib/shop/catalog';
import {readyTrees} from '@/lib/shop/ready-trees';
import {reviewedProducts,reviewEntriesFor,reviewOrigin,selectedReviewsFor} from '@/lib/shop/selected-reviews';

export const metadata = {title:'Avaliações'};

export default async function ReviewsPage({searchParams}:{
  searchParams:Promise<{produto?:string|string[];kit?:string|string[]}>
}) {
  const {produto,kit} = await searchParams;
  const kitSelection=readyTrees.find(look=>look.slug===kit);
  const kitSkus=new Set(kitSelection?.packages.map(([sku])=>String(sku)));
  const selected=typeof produto==='string'?productBySlug.get(produto):undefined;
  const choices=reviewedProducts.filter(product=>!kitSelection||product.variants.some(variant=>
    kitSkus.has(variant.sku)&&selectedReviewsFor(variant.sku).length));
  const entries=reviewEntriesFor(selected?[selected]:choices,kitSelection?kitSkus:undefined);

  return <section className="shop-wrap shop-page buyer-reviews-page">
    <div className="shop-page-heading">
      <h1>O que os compradores disseram</h1>
      {kitSelection&&<p>Peças do kit <Link className="shop-text-link" href={'/arvores-prontas/'+kitSelection.slug}>{kitSelection.name}</Link></p>}
    </div>
    <p className="reviews-origin">{reviewOrigin}</p>
    <form className="buyer-review-filter" action="/avaliacoes">
      {kitSelection&&<input type="hidden" name="kit" value={kitSelection.slug}/>}
      <label className="shop-field">Filtrar por produto
        <select name="produto" defaultValue={selected?.slug??''}>
          <option value="">Todos os produtos</option>
          {selected&&!choices.includes(selected)&&<option value={selected.slug}>{selected.name}</option>}
          {choices.map(product=><option key={product.slug} value={product.slug}>{product.name}</option>)}
        </select>
      </label>
      <button className="shop-btn shop-btn-outline">Filtrar</button>
      {(selected||kitSelection)&&<Link className="shop-text-link" href="/avaliacoes">Ver todas</Link>}
    </form>
    {entries.length?<ReviewGallery entries={entries}/>:<p className="shop-empty">Ainda não há avaliações selecionadas para esta busca.</p>}
  </section>;
}
