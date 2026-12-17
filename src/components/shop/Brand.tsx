import Link from 'next/link';
import {brand} from '@/lib/shop/brand';

export function Brand({className = '', caption = brand.signature}: {className?: string; caption?: string}) {
  return <Link href="/" className={`shop-brand ${className}`} aria-label={`${brand.name}, início`}>
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <path d="M24 17 15 25m9-8 9 8M24 25 11 35m13-10 13 10M24 33 7 44m17-11 17 11" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
      <path d="M24 2a7 7 0 0 0 7 7 7 7 0 0 0-7 7 7 7 0 0 0-7-7 7 7 0 0 0 7-7Z" fill="var(--brand-star, #93703a)"/>
    </svg>
    <span><strong>{brand.name}</strong><small>{caption}</small></span>
  </Link>;
}
