
import {Suspense} from 'react';
import Link from 'next/link';
import {notFound,permanentRedirect} from 'next/navigation';
import {ProductDetail} from '@/components/shop/ProductDetail';
import {ProductSuggestions} from '@/components/shop/ProductSuggestions';
import {storefrontForViewer} from '@/lib/shop/commercial-admin';
import {productAliases,productBySlug,products,retiredProducts} from '@/lib/shop/catalog';
import {pausedShopSkus} from '@/lib/shop/holiday-storefront';

type Props = {params:Promise<{slug:string}>;searchParams:Promise<{sku?:string|string[]}>};
export const generateStaticParams = () => [...products.map(product=>product.slug),...Object.keys(productAliases),...retiredProducts].map(slug=>({slug}));
export async function generateMetadata({params}:Props) {
  const product = productBySlug.get((await params).slug);
  return product ? {title:product.name,description:product.finish} : {};
}
export default async function Page({params,searchParams}:Props) {
  const {slug}=await params;
  const alias=Object.hasOwn(productAliases,slug)?productAliases[slug]:undefined;
  if(alias) permanentRedirect('/product/'+alias.slug+(alias.sku?'?sku='+encodeURIComponent(alias.sku):''));
  const product=productBySlug.get(slug);
  if(!product){
    if(!retiredProducts.some(retired=>retired===slug)) notFound();
    return <section className="shop-wrap shop-page"><div className="shop-empty">
      <h1>Produto indisponível</h1><p>Explore os produtos disponíveis na coleção.</p>
      <Link className="shop-btn" href="/collections">Ver coleção</Link>
    </div></section>;
  }
  const {sku}=await searchParams;
  const availability=await storefrontForViewer();
  const paused=availability.accepting?await pausedShopSkus(product.variants.map(option=>option.sku)):null;
  return <ProductDetail key={slug+(typeof sku==='string'?':'+sku:'')} product={product}
    initialSku={typeof sku==='string'?sku:undefined} {...availability} paused={paused?[...paused]:null}
    suggestions={!availability.closed&&<Suspense fallback={null}><ProductSuggestions current={product}/></Suspense>}/>;
}

