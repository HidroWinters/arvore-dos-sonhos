
import {variantBySku,subtotal,MAX_PACKAGES,packageLimitMessage,type SaleLine} from './catalog.ts';

export const deliveryScenarios = {
  sp: {label:'São Paulo · 01001-000', days:'5–8 dias úteis', price:2490},
  pe: {label:'Recife · 50010-000', days:'9–14 dias úteis', price:4290},
  unavailable: {label:'Cenário sem entrega · 69980-000', days:'', price:null},
} as const;
export const demoPostalCodes = {'01001000':'sp','50010000':'pe','69980000':'unavailable'} as const;
export type Destination = keyof typeof deliveryScenarios;
export type Quote = {lines:SaleLine[]; destination:Destination; subtotal:number; shipping:number; total:number};
export type Receipt = Quote & {reference:string};

export function isDestination(value: unknown): value is Destination {
  return typeof value === 'string' && Object.hasOwn(deliveryScenarios,value);
}

export function normalizeSaleLines(input: unknown): SaleLine[] | {error:string} {
  if (!Array.isArray(input) || !input.length || input.length > 128) return {error:'A sacola precisa ter itens válidos.'};

  const quantities = new Map<string,number>();
  for (const line of input) {
    if (!line || typeof line.sku !== 'string' || !variantBySku.has(line.sku) || !Number.isInteger(line.quantity) || line.quantity < 1) {
      return {error:'Existe uma variante ou quantidade inválida na sacola.'};
    }
    const quantity = (quantities.get(line.sku) ?? 0) + line.quantity;
    if (quantity > MAX_PACKAGES) return {error:packageLimitMessage};
    quantities.set(line.sku,quantity);
  }

  return Array.from(quantities, ([sku,quantity]) => ({sku,quantity})).sort((a,b) => a.sku.localeCompare(b.sku));
}

export function quoteOrder(input: unknown, destination: unknown): Quote | {error:string} {
  if (!isDestination(destination)) return {error:'Escolha um destino de teste.'};
  const shipping = deliveryScenarios[destination].price;
  if (shipping === null) return {error:'Entrega indisponível para este destino de teste.'};
  const lines = normalizeSaleLines(input);
  if ('error' in lines) return lines;
  const amount = subtotal(lines);
  return {lines,destination,subtotal:amount,shipping,total:amount+shipping};
}

