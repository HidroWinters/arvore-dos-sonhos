import {CommercialAdmin} from '@/components/shop/CommercialAdmin';
import {isShopAdmin} from '@/lib/shop/commercial-admin';
import {saleMode} from '@/lib/shop/commercial';

export const dynamic='force-dynamic';
export const metadata={title:'Painel de pedidos',robots:{index:false,follow:false}};
export default async function Page() {
  return <CommercialAdmin signedIn={await isShopAdmin()} preview={saleMode()==='preview'}/>;
}
