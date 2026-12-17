export const treeSizes = {
  'pinheiro-verde-150': {tree:'classic',height:150,branches:450},
  'pinheiro-verde-180': {tree:'classic',height:180,branches:600},
  'pinheiro-canadense-150': {tree:'classic',height:150,branches:450},
  'pinheiro-canadense-210': {tree:'classic',height:210,branches:1200},
  'pinheiro-slim-210': {tree:'slim',height:210,branches:800},
  'pinheiro-nevado-150': {tree:'snowy',height:150,branches:300},
  'pinheiro-mesa-60': {tree:'table',height:60,branches:40},
  'pinheiro-compacto-nevado-90': {tree:'tableSnow',height:90,branches:70},
  'pinheiro-branco-150-220': {tree:'white',height:150,branches:220},
  'pinheiro-luxor-juta-60': {tree:'burlap',height:60,branches:undefined},
  'pinheiro-denso-luvinco-240': {tree:'dense',height:240,branches:1500},
  'pinheiro-ex-decor-verde-120': {tree:'fir120',height:120,branches:120},
  'pinheiro-tippi-nevado-210': {tree:'tippiSnow',height:210,branches:1150},
  'pinheiro-365-verde-90': {tree:'compactGreen',height:90,branches:90},
  'pinheiro-searchupunk-180-1000': {tree:'fullGreen',height:180,branches:1000},
} as const;

export const DEFAULT_CAPACITY = 200;
export function treeSize(sku?:string) {
  return sku && Object.hasOwn(treeSizes,sku) ? treeSizes[sku as keyof typeof treeSizes] : undefined;
}

export function sizeCapacity(branches?:number) {
  return branches===undefined ? DEFAULT_CAPACITY : Math.floor(branches/2);
}
