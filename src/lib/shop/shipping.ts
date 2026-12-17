export const shippingCepStorage = 'arvore-shipping-cep';

export function validCep(value:unknown):string|null {
  if (typeof value !== 'string' || !/^\d{5}-?\d{3}$/.test(value.trim())) return null;
  const digits = value.trim().replace('-','');
  return digits === '00000000' ? null : digits;
}

export const formatCep = (digits:string) => digits.length > 5 ? digits.slice(0,5)+'-'+digits.slice(5) : digits;

export type ShippingQuote =
  | {status:'simulation';price:number;days:string;separate:boolean}
  | {status:'estimated';price:number;deliveryBy:string;separate:boolean}
  | {status:'partial';covered:number;requested:number;separate:boolean}
  | {status:'unavailable';simulation:boolean};
