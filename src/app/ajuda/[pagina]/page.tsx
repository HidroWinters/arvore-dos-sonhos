import Link from 'next/link';
import {notFound} from 'next/navigation';
import {supportLinks} from '@/lib/shop/support';
import {OrderTracking} from '@/components/shop/OrderTracking';
import {automaticOrderMail,saleMode,shippingPromise} from '@/lib/shop/commercial';
import {deliveryMethods,purchasePromise} from '@/lib/shop/delivery-window';
import {sellerInfo} from '@/lib/shop/commercial-http';

type Props = {params: Promise<{pagina: string}>};

export const dynamic='force-dynamic';

export async function generateMetadata({params}: Props) {
  const {pagina} = await params;
  const link = supportLinks.find(({slug}) => slug === pagina);
  return link ? {title:link.title} : {};
}

export default async function Page({params}: Props) {
  const {pagina} = await params;
  const link = supportLinks.find(({slug}) => slug === pagina);
  if (!link) notFound();
  const mode=saleMode();
  const seller=mode==='live'?sellerInfo():null;
  const tracking=pagina==='rastrear-pedido';
  const emailEnabled=automaticOrderMail();

  return <div className="shop-wrap shop-page support-page">
    <div className="shop-breadcrumb"><Link href="/">Início</Link><span aria-hidden="true">/</span><span>Atendimento</span></div>
    <div className="support-grid">
      <article className="support-article">
        <h1>{link.title}</h1>
        {tracking?<><p className="support-intro" id="tracking-instructions">{emailEnabled
          ?'Use o código da confirmação do pagamento ou abra o link recebido no e-mail de despacho.'
          :'Use o código exibido após o pagamento do Pix ou abra o link de acompanhamento que você guardou.'}</p><OrderTracking/></>:
          <CommercialHelp page={pagina} seller={seller} emailEnabled={emailEnabled}/>}
      </article>
      <nav className="support-nav" aria-label="Páginas de atendimento">
        <h2>Atendimento</h2>
        <ul>{supportLinks.map(({slug,title}) => <li key={slug}>
          <Link href={`/ajuda/${slug}`} aria-current={slug === link.slug ? 'page' : undefined}>{title}</Link>
        </li>)}</ul>
      </nav>
    </div>
  </div>;
}

function CommercialHelp({page,seller,emailEnabled}:{page:string;seller:ReturnType<typeof sellerInfo>;emailEnabled:boolean}) {
  if(page==='privacidade') return <><p>Usamos os dados de contato e endereço, incluindo o CEP, para processar e entregar o pedido e enviar atualizações. O Pix é processado pela TichuPay.</p><p>Usamos o pixel da Meta, que grava cookies no navegador, para medir visitas e compras vindas dos nossos anúncios.</p>{seller&&<p className="commerce-policy">{seller.privacy}</p>}</>;
  if(page==='trocas-e-devolucoes') return <>
    {seller?<p className="commerce-policy">{seller.returns}</p>:<p>Para solicitar uma troca ou devolução, tenha em mãos o número do pedido e o e-mail usado na compra.</p>}
    <Link className="shop-text-link" href="/ajuda/contato">Ver canais de atendimento</Link>
  </>;
  if(page==='contato') return <>
    {seller&&<section><h2>Dados do vendedor</h2>
      <address>{seller.name}<br/>{seller.document}<br/>{seller.address}<br/><a href={'mailto:'+seller.email}>{seller.email}</a></address>
    </section>}
    <section id="ajuda-pedido">
      <h2>Precisa de ajuda com um pedido?</h2>
      {emailEnabled&&<p>Confira a caixa de spam se estiver procurando a mensagem de despacho da Árvore dos Sonhos.</p>}
      <p>Se perdeu o link de acompanhamento, informe o número do pedido e o e-mail usado na compra ao atendimento.</p>
      {seller&&<a className="shop-btn" href={'mailto:'+seller.email+'?subject=Ajuda%20com%20meu%20pedido'}>Enviar e-mail ao atendimento</a>}
      <Link className="shop-text-link" href="/ajuda/rastrear-pedido">Acompanhar pedido</Link>
    </section>
  </>;
  if(page==='sobre') return <p>Escolha sua árvore de Natal, monte uma composição em 3D ou encontre um kit com árvore, enfeites e luzes para montar em casa.</p>;
  return <>
    {page==='perguntas-frequentes'&&<>
      <details><summary>O que vem com a árvore?</summary><p>A ficha de cada modelo informa o conteúdo da embalagem. Nas árvores prontas, a lista do kit informa os enfeites e as luzes incluídos.</p></details>
      <details><summary>Como pagar?</summary><p>Revise o pedido e pague com Pix. A confirmação mostra seu código de acompanhamento. {emailEnabled
        ?'Você também recebe o link por e-mail no despacho.'
        :'Guarde o link para acompanhar o envio na loja.'}</p></details>
      <details><summary>Como o kit é entregue?</summary><p>As peças do kit chegam juntas. Use o link de acompanhamento para consultar a entrega.</p></details>
    </>}
    <section><h2>{shippingPromise}</h2><p>{purchasePromise} com o frete padrão. O expresso entrega em até {deliveryMethods.express.days} dias corridos após o Pix e custa R$ 15,00. Para Pix confirmado em 20 ou 21/12, a entrega expressa é grátis em todos os pedidos. Nos kits prontos de mais de R$ 85 até R$ 100, o expresso é grátis. A revisão mostra as opções disponíveis, a data-limite e o total.</p></section>
    <Link className="shop-text-link" href="/ajuda/rastrear-pedido">Acompanhar pedido</Link>
  </>;
}
