
'use client';
import {useSearchParams} from 'next/navigation';
import Image from 'next/image';
import {MagnifyingGlass,X} from '@phosphor-icons/react';
import {categories,normalizeSearch,products,type Category} from '@/lib/shop/catalog';
import type {DeliveryPhase} from '@/lib/shop/delivery-window';
import {ProductCard} from './ProductCard';

const heights=[...new Set(products.flatMap(product=>product.variants.flatMap(variant=>variant.height?[variant.height]:[])))].sort((a,b)=>a-b);

export function Collection({initialCategory,phase,paused}:{initialCategory:Category|'all';phase:DeliveryPhase;paused:string[]|null}) {
  const params=useSearchParams();
  const category=categories.find(item=>item.id===params.get('categoria'))?.id??(params.has('categoria')?'all':initialCategory);
  const query=params.get('busca')??'';
  const sort=params.get('ordem')??'';
  const height=category==='trees'&&heights.includes(Number(params.get('altura')))?Number(params.get('altura')):0;
  function filter(changes:Record<string,string>) {
    const next=new URLSearchParams(window.location.search);
    for(const [key,value] of Object.entries(changes)){
      if(value) next.set(key,value);
      else next.delete(key);
    }
    window.history.replaceState(null,'',window.location.pathname+(next.size?'?'+next.toString():''));
  }
  const normalized = normalizeSearch(query);
  const visible = products.filter(product=>(category==='all'||category===product.category)&&(!height||product.variants.some(variant=>variant.height===height))
    && normalizeSearch([
      product.name,product.finish,categories.find(item=>item.id===product.category)?.name,
      ...product.variants.map(variant=>variant.label),
    ].join(' ')).includes(normalized)).map(product=>{
      const matching=height?product.variants.filter(option=>option.height===height):[];
      const variant=matching.length===1?matching[0]:undefined;
      return {product,variant,price:variant?.price??Math.min(...product.variants.map(option=>option.price))};
    });
  if(sort==='menor'||sort==='maior')visible.sort((a,b)=>sort==='menor'?a.price-b.price:b.price-a.price);

  return <section className="shop-wrap shop-page collection-page">
    <div className="shop-page-heading collection-heading">
      <div><h1>Árvores e enfeites</h1><p>Escolha um pinheiro ou encontre as peças para decorar a árvore que você já tem.</p></div>
      <div className="collection-heading-image"><Image src="/images/editorial-baubles.jpg" alt="" fill sizes="(max-width: 760px) 100vw, 38vw"/></div>
    </div>
    <div className="shop-filter">
      <div role="group" aria-label="Filtrar por categoria" className="shop-filter-tabs">
        <button aria-pressed={category==='all'} onClick={()=>filter({categoria:'tudo',altura:''})}>Tudo</button>
        {categories.map(item=><button key={item.id} aria-pressed={category===item.id} onClick={()=>filter({categoria:item.id,altura:''})}>{item.name}</button>)}
      </div>
      <div className="shop-search">
        <MagnifyingGlass size={19} aria-hidden="true"/>
        <input type="search" maxLength={80} aria-label="Buscar produtos" placeholder="Buscar produtos" value={query} onChange={event=>filter({busca:event.target.value})}/>
        {query&&<button type="button" aria-label="Limpar busca" onClick={event=>{
          event.currentTarget.parentElement?.querySelector('input')?.focus();
          filter({busca:''});
        }}><X size={16}/></button>}
      </div>
    </div>
    <div className="collection-results">
      <p className="shop-result-count" role="status">{visible.length} {visible.length===1?'produto':'produtos'}</p>
      <div className="collection-selects">
        {category==='trees'&&<label>Altura<select value={height||''} onChange={event=>filter({altura:event.target.value})}>
          <option value="">Todas</option>{heights.map(value=><option key={value} value={value}>{value} cm</option>)}</select></label>}
        <label>Ordenar<select value={sort==='menor'||sort==='maior'?sort:''} onChange={event=>filter({ordem:event.target.value})}>
          <option value="">Destaques</option><option value="menor">Menor preço</option><option value="maior">Maior preço</option></select></label>
      </div>
    </div>
    {visible.length ? <div className="shop-grid">{visible.map(({product,variant})=>
      <ProductCard key={product.slug} product={product} variant={variant}
        phase={paused&&(variant?[variant]:product.variants).every(option=>!paused.includes(option.sku))?phase:'off'}/>)}</div>
      : <div className="shop-empty"><h2>Nenhum produto encontrado</h2><p>Tente outro nome ou limpe os filtros.</p><button className="shop-btn shop-btn-outline" onClick={()=>filter({categoria:'tudo',busca:'',ordem:'',altura:''})}>Limpar filtros</button></div>}
  </section>;
}

