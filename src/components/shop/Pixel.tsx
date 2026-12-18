'use client';

import Script from 'next/script';
import {usePathname} from 'next/navigation';
import {useEffect} from 'react';

type PixelWindow=Window&{fbq?:(...args:unknown[])=>void};
type EventName='ViewContent'|'InitiateCheckout'|'AddPaymentInfo'|'Purchase';
const pixelId=process.env.NEXT_PUBLIC_META_PIXEL_ID;
const validId=pixelId&&/^\d{6,20}$/.test(pixelId)?pixelId:undefined;

export function trackPixel(name:EventName,id:string,cents:number,once=false) {
  const fbq=(window as PixelWindow).fbq;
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

export function Pixel() {
  const pathname=usePathname();
  // The admin area is never measured.
  if(!validId||pathname.startsWith('/admin'))return null;
  return <Script id="meta-pixel" strategy="beforeInteractive">{`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${validId}');fbq('track','PageView');`}</Script>;
}
