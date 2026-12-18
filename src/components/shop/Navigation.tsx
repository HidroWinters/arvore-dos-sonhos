
'use client';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {Bag} from '@phosphor-icons/react';
import {bagLines,useShop} from './ShopState';
import {Brand,CampaignBrand} from './Brand';
import {DeliveryRibbon} from './CommerceClient';
import type {DeliveryPhase} from '@/lib/shop/delivery-window';

export function Navigation({phase}:{phase:DeliveryPhase}) {
  const pathname = usePathname();
  const campaign = pathname==='/checkout'||pathname==='/arvores-prontas'||pathname.startsWith('/arvores-prontas/');
  const {data} = useShop();
  const count = bagLines(data).reduce((sum,line)=>sum+line.quantity,0);
  return <header className="shop-header">
    {pathname!=='/admin'&&!pathname.startsWith('/admin/')&&<DeliveryRibbon phase={phase}
      linked={pathname!=='/checkout'&&pathname!=='/order-confirmation'}/>}
    <div className="shop-nav">
      {campaign?<CampaignBrand/>:<Brand className="shop-mark"/>}
      {!campaign&&<nav aria-label="Menu principal">
        <Link href="/collections" aria-current={pathname === '/collections' ? 'page' : undefined} data-active={pathname.startsWith('/product/') ? '' : undefined}>Coleção</Link>
        <Link href="/arvores-prontas" prefetch={false}>Árvores prontas</Link>
        <Link href="/builder" prefetch={false} aria-current={pathname === '/builder' ? 'page' : undefined}>Monte em 3D</Link>
        <Link href="/avaliacoes" prefetch={false} aria-current={pathname === '/avaliacoes' ? 'page' : undefined}>Avaliações</Link>
      </nav>}
      {pathname!=='/checkout'&&<Link href="/cart" className="shop-bag" aria-current={pathname === '/cart' ? 'page' : undefined} aria-label={`Sacola, ${count} ${count===1?'embalagem':'embalagens'}`}><Bag size={20}/><span>Sacola</span><b>{count}</b></Link>}
    </div>
  </header>;
}

