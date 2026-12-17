
import {Cart} from '@/components/shop/Cart';
import {storefrontForViewer} from '@/lib/shop/commercial-admin';
import {availableHolidayKits} from '@/lib/shop/holiday-storefront';
export const metadata = {title:'Sacola'};
export const dynamic='force-dynamic';
export default async function Page(){
  const [storefront,eligibleHolidayKits]=await Promise.all([storefrontForViewer(),availableHolidayKits()]);
  return <Cart {...storefront} eligibleHolidayKits={eligibleHolidayKits}/>;
}

