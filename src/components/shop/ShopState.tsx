
'use client';

import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
import {parseCreation,type Creation} from '@/components/builder/catalog';
import {composition,compositionLines,MAX_PACKAGES,variantBySku,type SaleLine} from '@/lib/shop/catalog';
import type {Receipt} from '@/lib/shop/checkout';

type Group = {id:string; creation:Creation};
type ShopData = {items:SaleLine[]; groups:Group[]; receipt:Receipt|null};
const empty:ShopData = {items:[],groups:[],receipt:null};
const storageKey = 'mct-shop-br-v1';

function read():ShopData {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
    if (!data || !Array.isArray(data.items) || !Array.isArray(data.groups)) return empty;
    const items = data.items.filter((line:SaleLine) => line && typeof line.sku==='string' && /^[a-z0-9-]{1,100}$/.test(line.sku) && Number.isInteger(line.quantity) && line.quantity >= 1 && line.quantity <= MAX_PACKAGES);
    const groups = data.groups.flatMap((group:Group) => {
      const creation = parseCreation(group?.creation);
      return creation && typeof group.id === 'string' ? [{id:group.id,creation}] : [];
    });
    return {items,groups,receipt:data.receipt ?? null};
  } catch { return empty; }
}

const Context = createContext<{
  data:ShopData; ready:boolean; update:(apply:(data:ShopData)=>ShopData|null)=>boolean;
}>({data:empty,ready:false,update:()=>false});

export function ShopProvider({children}:{children:ReactNode}) {
  const [data,setData] = useState(empty);
  const [ready,setReady] = useState(false);
  const current = useRef(empty);
  useEffect(() => {
    function load() { current.current = read(); setData(current.current); }
    function sync(event:StorageEvent) { if (event.key === storageKey || event.key === null) load(); }
    load();
    setReady(true);
    window.addEventListener('storage',sync);
    return () => window.removeEventListener('storage',sync);
  },[]);
  function update(apply:(data:ShopData)=>ShopData|null) {
    const next = apply(current.current);
    if(!next)return false;
    try { localStorage.setItem(storageKey,JSON.stringify(next)); }
    catch { return false; }
    current.current = next;
    setData(next);
    return true;
  }
  return <Context.Provider value={{data,ready,update}}>{children}</Context.Provider>;
}

export const useShop = () => useContext(Context);
export const bagLines = (data:ShopData) => [
  ...data.items.filter(line=>variantBySku.has(line.sku)),
  ...data.groups.flatMap(group=>compositionLines(group.creation)),
];
export const hasBagIssues = (data:ShopData) => data.items.some(line=>!variantBySku.has(line.sku)) ||
  data.groups.some(group=>composition(group.creation).issues.length>0);

