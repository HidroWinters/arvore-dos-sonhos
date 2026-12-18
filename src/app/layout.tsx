
import type {Metadata} from 'next';
import Link from 'next/link';
import {connection} from 'next/server';
import {ShopProvider} from '@/components/shop/ShopState';
import {Navigation} from '@/components/shop/Navigation';
import {Brand} from '@/components/shop/Brand';
import {Pixel} from '@/components/shop/Pixel';
import {campaignName,metaPixelId} from '@/lib/shop/campaign';
import {brand} from '@/lib/shop/brand';
import {supportLinks} from '@/lib/shop/support';
import {pilotOnly,saleMode} from '@/lib/shop/commercial';
import {storefront} from '@/lib/shop/commercial-http';
import './globals.css';
import './shop.css';
import './commerce.css';
import './kits.css';
import './achadinhos.css';

export const metadata:Metadata = {
  title:{default:`${brand.name} | ${brand.signature}`,template:`%s | ${brand.name}`},
  description:'Escolha sua árvore de Natal, encontre seus enfeites e experimente a composição em 3D.',
  robots:{index:saleMode()==='live'&&!pilotOnly(),follow:saleMode()==='live'&&!pilotOnly()},
  other:{'page-type':'product','site-kind':'other'},
};

export default async function Layout({children}:{children:React.ReactNode}) {
  await connection();
  const {phase}=storefront();
  return <html lang="pt-BR" data-type="product"><body>
    <ShopProvider>
      <a className="skip" href="#main">Ir para o conteúdo</a>
      <Navigation phase={phase}/>
      <main id="main">{children}</main>
      <footer className="shop-footer">
        <div className="shop-wrap shop-footer-inner">
          <div><Brand/><p>Frete grátis para todo o Brasil</p><p>{campaignName} é a campanha de Natal da {brand.name}.</p></div>
          <nav aria-labelledby="footer-shop"><h2 id="footer-shop">A loja</h2><ul>
            <li><Link href="/collections">Explorar a coleção</Link></li>
            <li><Link href="/arvores-prontas" prefetch={false}>Árvores prontas</Link></li>
            <li><Link href="/builder" prefetch={false}>Montar minha árvore</Link></li>
            <li><Link href="/saved-trees">Árvores salvas</Link></li>
            <li><Link href="/avaliacoes" prefetch={false}>Avaliações</Link></li>
            <li><Link href="/ajuda/sobre">Sobre a loja</Link></li>
          </ul></nav>
          <nav aria-labelledby="footer-help"><h2 id="footer-help">Atendimento</h2><ul>
            {supportLinks.filter(({slug}) => slug !== 'sobre').map(({slug,title}) =>
              <li key={slug}><Link href={`/ajuda/${slug}`}>{title}</Link></li>)}
          </ul></nav>
          <p className="shop-footer-credit">Fotografias de referência e editoriais licenciadas pelo <a href="https://www.pexels.com/license/">Pexels</a>.</p>
        </div>
      </footer>
    </ShopProvider>
    {saleMode()==='live'&&<Pixel id={metaPixelId}/>}
  </body></html>;
}



