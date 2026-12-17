'use client';

import {useEffect,useId,useState} from 'react';
import {money,type SaleLine} from '@/lib/shop/catalog';
import {formatCep,shippingCepStorage,validCep,type ShippingQuote} from '@/lib/shop/shipping';

type Result = ShippingQuote | {error:string};
const deliveryDate = (date:string) => date.split('-').reverse().join('/');

export function ShippingCalculator({lines,id}:{lines:SaleLine[];id?:string}) {
  const inputId = useId();
  const [input,setInput] = useState('');
  const [selection,setSelection] = useState<{cep:string;attempt:number}|null>(null);
  const [error,setError] = useState('');
  const [result,setResult] = useState<{key:string;attempt:number;quote:Result}|null>(null);

  const key = selection ? JSON.stringify({cep:selection.cep,lines}) : '';
  const attempt = selection?.attempt??0;
  const showingSelection = Boolean(selection && validCep(input)===selection.cep);
  const quote = showingSelection && result?.key===key && result.attempt===attempt ? result.quote : null;
  const pending = showingSelection && !quote;

  useEffect(()=>{
    try {
      const cep = validCep(sessionStorage.getItem(shippingCepStorage));
      if (cep) {
        setInput(formatCep(cep));
        setSelection({cep,attempt:1});
      }
    } catch {}
  },[]);

  useEffect(()=>{
    if (!key) return;
    const controller = new AbortController();
    async function calculate() {
      let quote:Result;
      try {
        const response = await fetch('/api/shipping-quote',{
          method:'POST',headers:{'Content-Type':'application/json'},
          body:key,signal:controller.signal,
        });
        quote = await response.json();
      } catch {
        quote = {error:'Não foi possível consultar o frete. Tente novamente.'};
      }
      if (!controller.signal.aborted) setResult({key,attempt,quote});
    }
    void calculate();
    return ()=>controller.abort();
  },[key,attempt]);

  return <section className="shipping-calculator" id={id} aria-labelledby={inputId+'-title'}>
    <form onSubmit={event=>{
      event.preventDefault();
      const cep = validCep(input);
      if (!cep) {
        setError('Digite um CEP válido de 8 dígitos.');
        return;
      }
      setError('');
      try {sessionStorage.setItem(shippingCepStorage,cep)} catch {}
      setSelection(previous=>({cep,attempt:(previous?.attempt??0)+1}));
    }}>
      <h2 id={inputId+'-title'}>Calcular frete e prazo</h2>
      <div className="shipping-form-row">
        <label htmlFor={inputId}>CEP</label>
        <input id={inputId} name="cep" value={input} type="text" inputMode="numeric" autoComplete="postal-code"
          placeholder="00000-000" aria-invalid={error?true:undefined} aria-describedby={inputId+'-status'}
          onChange={event=>{
            setInput(formatCep(event.target.value.replace(/\D/g,'').slice(0,8)));
            setError('');
          }}/>
        <button className="shop-btn shop-btn-outline" type="submit" disabled={pending}>Consultar</button>
      </div>
    </form>
    <div className="shipping-status" id={inputId+'-status'} role="status" aria-atomic="true">
      {error ? <p>{error}</p> : pending ? <p>Consultando o frete…</p> : quote && (
        'error' in quote ? <p>{quote.error}</p> : <>
          {(quote.status==='simulation'||quote.status==='unavailable'&&quote.simulation)&&<span className="shipping-simulation">Simulação</span>}
          {quote.status==='simulation'&&<p><strong>{money(quote.price)}</strong> · {quote.days}</p>}
          {quote.status==='estimated'&&<p><strong>{money(quote.price)}</strong> · entrega estimada até {deliveryDate(quote.deliveryBy)}</p>}
          {quote.status==='partial'&&<p>Cotação parcial para {formatCep(selection!.cep)}. Frete consultado para {quote.covered} de {quote.requested} embalagens. O total depende da confirmação das demais.</p>}
          {quote.status==='unavailable'&&<p>Frete indisponível para o CEP {formatCep(selection!.cep)}.</p>}
        </>
      )}
    </div>
  </section>;
}
