
import {notFound} from 'next/navigation';
import {CommercialCheckout,type CheckoutSelection} from '@/components/shop/CommercialCheckout';
import {automaticOrderMail,saleMode} from '@/lib/shop/commercial';
import {storefrontForViewer} from '@/lib/shop/commercial-admin';
import {MAX_PACKAGES,variantBySku} from '@/lib/shop/catalog';
import {readyTrees,resolveReadyTree} from '@/lib/shop/ready-trees';
import {availableHolidayKits} from '@/lib/shop/holiday-storefront';
import {kitPair,readyKitDiscount} from '@/lib/shop/promotions';
export const metadata = {title:'Finalizar pedido',robots:{index:false,follow:false}};
export default async function Page({searchParams}:{searchParams:Promise<{kit?:string|string[];com?:string|string[];sku?:string|string[];quantidade?:string|string[]}>}){
  const {kit:slug,com,sku,quantidade}=await searchParams;
  if(Array.isArray(slug)||Array.isArray(sku)||Array.isArray(quantidade)||slug!==undefined&&(sku!==undefined||quantidade!==undefined)) notFound();
  const preview=saleMode()==='preview';
  const eligible=await availableHolidayKits();
  let selection:CheckoutSelection|undefined;
  if(slug!==undefined) {
    const look=readyTrees.find(item=>item.slug===slug);
    const offer=look?resolveReadyTree(look):null;
    if(!look||!offer) notFound();
    const discount=readyKitDiscount(look,offer.total);
    const second=readyTrees.find(item=>item.slug===com);
    const pair=second&&kitPair(look,second);
    if(com!==undefined&&!pair) notFound();
    if(pair)selection={key:look.slug+'+'+pair.second.slug,name:pair.name,lines:pair.lines,
      total:pair.price,href:'/arvores-prontas/'+look.slug,kit:look.slug,pair:pair.second.slug};
    else selection={key:look.slug,name:look.name,lines:offer.lines,total:offer.total-discount,href:'/arvores-prontas/'+look.slug,kit:look.slug};
  } else if(sku!==undefined) {
    const item=variantBySku.get(sku);
    const quantity=quantidade===undefined?1:Number(quantidade);
    if(!item||quantidade!==undefined&&!/^\d+$/.test(quantidade)||!Number.isSafeInteger(quantity)||quantity<1||quantity>MAX_PACKAGES) notFound();
    const {product,variant}=item;
    selection={key:'sku:'+sku+':'+quantity,name:quantity+' × '+product.name+' · '+variant.label,lines:[{sku,quantity}],
      total:quantity*variant.price,href:'/product/'+product.slug+'?sku='+encodeURIComponent(sku)};
  } else if(quantidade!==undefined) notFound();
  const {accepting}=await storefrontForViewer();
  return <CommercialCheckout key={selection?.key??'cart'} preview={preview} accepting={accepting}
    emailEnabled={automaticOrderMail()} selection={selection} eligibleHolidayKits={eligible}/>;
}

