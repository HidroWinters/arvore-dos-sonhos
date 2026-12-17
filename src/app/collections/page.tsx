
import {Collection} from '@/components/shop/Collection';
import {categories,products} from '@/lib/shop/catalog';
import {HolidayPromotion} from '@/components/shop/HolidayPromotion';
import {storefront} from '@/lib/shop/commercial-http';
import {pausedShopSkus} from '@/lib/shop/holiday-storefront';

export const metadata = {title:'Coleção de Natal'};
export default async function Page({searchParams}:{searchParams:Promise<{categoria?:string}>}) {
  const {categoria} = await searchParams;
  const category = categories.find(item=>item.id===categoria)?.id ?? 'all';
  const {accepting,phase}=storefront();
  const paused=accepting?await pausedShopSkus(products.flatMap(product=>product.variants.map(option=>option.sku))):null;
  return <><HolidayPromotion/><Collection key={category} initialCategory={category} phase={phase} paused={paused?[...paused]:null}/></>;
}

