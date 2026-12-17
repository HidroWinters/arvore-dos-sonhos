import {HolidayPopup} from './HolidayPopup';
import {holidayKits,readyKitDiscount} from '@/lib/shop/promotions';
import {availableHolidayKits} from '@/lib/shop/holiday-storefront';
import {readyTreeImage,readyTrees,resolveReadyTree} from '@/lib/shop/ready-trees';
import {storefront} from '@/lib/shop/commercial-http';

export async function HolidayPromotion({home=false,eligibleSlugs}:{home?:boolean;eligibleSlugs?:readonly string[]}) {
  const {accepting,phase}=storefront();
  if(!accepting)return null;
  const eligible=eligibleSlugs??await availableHolidayKits();
  const offers=readyTrees.flatMap(kit=>{
    if(!eligible.includes(kit.slug)||!holidayKits.some(slug=>slug===kit.slug))return [];
    const offer=resolveReadyTree(kit);
    const discount=offer?readyKitDiscount(kit,offer.total):0;
    return offer?[{slug:kit.slug,name:kit.name,price:offer.total-discount,discount,image:readyTreeImage(kit.slug,'card','decorated')}]:[];
  });
  return <HolidayPopup offers={offers} phase={phase} home={home}/>;
}
