'use client';

import {usePathname} from 'next/navigation';
import {useEffect} from 'react';

type Fbq={(...args:unknown[]):void;callMethod?:(...args:unknown[])=>void;queue:unknown[][];push:unknown;loaded:boolean;version:string;disablePushState:boolean;allowDuplicatePageViews:boolean};
type PixelWindow=Window&{fbq?:Fbq;_fbq?:Fbq};
type EventName='ViewContent'|'InitiateCheckout'|'AddPaymentInfo'|'Purchase';

// Order tracking links carry a private code in the URL, and the admin area is never measured.
const isPrivate=(path:string)=>path.startsWith('/admin')||path.startsWith('/ajuda/rastrear-pedido');

// The layout only renders the meta tag in live mode, so previews never report anything.
function pixel():Fbq|undefined {
  const id=document.querySelector<HTMLMetaElement>('meta[name="meta-pixel"]')?.content;
  if(!id||isPrivate(location.pathname))return undefined;
  const target=window as PixelWindow;
  if(target.fbq)return target.fbq;
  const fbq:Fbq=Object.assign((...args:unknown[])=>{if(fbq.callMethod)fbq.callMethod(...args);else fbq.queue.push(args)},
    {queue:[] as unknown[][],push:undefined as unknown,loaded:true,version:'2.0',disablePushState:true,allowDuplicatePageViews:true});
  fbq.push=fbq;
  target.fbq=target._fbq=fbq;
  const script=document.createElement('script');
  script.async=true;
  script.src='https://connect.facebook.net/en_US/fbevents.js';
  document.head.append(script);
  // Only the events below are sent: no automatic clicks or page views.
  fbq('set','autoConfig',false,id);
  fbq('init',id);
  return fbq;
}

export function trackPixel(name:EventName,id:string,cents:number,once=false) {
  const fbq=pixel();
  if(!fbq)return;
  if(once) {
    const key='pixel:'+name+':'+id;
    try {if(sessionStorage.getItem(key))return;sessionStorage.setItem(key,'1')} catch {}
  }
  fbq('track',name,{content_type:'product',content_ids:[id],value:cents/100,currency:'BRL'},{eventID:name+':'+id+(once?'':':'+Date.now())});
}

export function PixelEvent({name,id,value}:{name:EventName;id:string;value:number}) {
  useEffect(()=>{trackPixel(name,id,value)},[name,id,value]);
  return null;
}

export function Pixel({id}:{id:string}) {
  const pathname=usePathname();
  useEffect(()=>{pixel()?.('track','PageView')},[pathname]);
  return <meta name="meta-pixel" content={id}/>;
}
