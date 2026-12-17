
'use client';

import Link from 'next/link';
import {useEffect,useState} from 'react';
import {heightCm} from '@/components/builder/catalog';
import {treePresentation} from '@/lib/shop/catalog';
import {importLegacyTree,writeTrees,type SavedTree} from '@/lib/shop/saved';

export function SavedTrees() {
  const [trees,setTrees] = useState<SavedTree[]>([]);
  const [editing,setEditing] = useState<string|null>(null);
  const [name,setName] = useState('');
  const [message,setMessage] = useState('');
  const [ready,setReady] = useState(false);
  useEffect(()=>{setTrees(importLegacyTree());setReady(true)},[]);
  function rename(id:string) {
    const next = trees.map(tree=>tree.id===id?{...tree,name:name.trim()}:tree);
    if (!writeTrees(next)) {setMessage('Não foi possível renomear a árvore neste navegador.');return;}
    setTrees(next);setEditing(null);setMessage('Árvore renomeada.');
  }
  return <section className="shop-wrap shop-page">
    <div className="shop-page-heading"><p className="shop-eyebrow">Sua decoração de Natal</p><h1>Árvores salvas</h1><p>Suas composições ficam neste navegador.</p></div>
    {!ready ? <p role="status">Carregando árvores…</p> : !trees.length ? <div className="shop-empty">
      <h2>Nenhuma árvore salva</h2><Link className="shop-btn" href="/builder" prefetch={false}>Montar minha árvore</Link>
    </div> : <div className="shop-grid">{trees.map(tree=>{
      const product = treePresentation(tree.creation);
      return <article className="shop-product shop-saved" key={tree.id}>
        <Link href={'/builder?saved='+encodeURIComponent(tree.id)} prefetch={false} className="shop-product-image">
          <img src={product.image} alt={product.name} width={480} height={480}/>
        </Link>
        <div className="shop-product-text"><h2>{tree.name}</h2><p>{product.name} · {heightCm(tree.creation.height)} cm</p>
          <p>{tree.creation.decorations.length} {tree.creation.decorations.length===1?'enfeite':'enfeites'}</p>
          {editing===tree.id ? <form className="shop-rename" onSubmit={event=>{event.preventDefault();if(name.trim())rename(tree.id)}}>
            <input aria-label="Nome da árvore" value={name} onChange={event=>setName(event.target.value)} required maxLength={60} autoFocus/>
            <button className="shop-btn">Salvar nome</button><button type="button" className="shop-quiet" onClick={()=>setEditing(null)}>Cancelar</button>
          </form> : <div className="shop-saved-actions">
            <Link className="shop-text-link" href={'/builder?saved='+encodeURIComponent(tree.id)} prefetch={false}>Continuar montagem</Link>
            <button className="shop-quiet" onClick={()=>{setEditing(tree.id);setName(tree.name)}}>Renomear</button>
          </div>}
        </div>
      </article>;
    })}</div>}
    <p className="shop-message" role="status">{message}</p>
  </section>;
}

