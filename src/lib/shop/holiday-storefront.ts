import 'server-only';
import {rows} from './commercial-db';
import {saleMode} from './commercial';
import {salesEnd} from './delivery-window';
import {readyTrees} from './ready-trees';

export async function pausedShopSkus(skus: string[]): Promise<Set<string> | null> {
  if (saleMode() === 'off' || skus.length === 0) return new Set();
  try {
    const paused = await rows<{sku:string}>('shop_paused', {in:{sku:skus}});
    return new Set(paused.map(item => item.sku));
  } catch {
    return null;
  }
}

export async function availableHolidayKits():Promise<string[]> {
  if(Date.now()>=salesEnd||saleMode()==='off')return [];
  const kits=readyTrees;
  const skus=[...new Set(kits.flatMap(look=>look.packages.map(([sku])=>sku)))];
  const paused = await pausedShopSkus(skus);
  return paused ? kits.filter(look => look.packages.every(([sku]) => !paused.has(sku))).map(look => look.slug) : [];
}
