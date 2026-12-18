export const campaignName = 'Achadinhos de Natal';
export const campaignTitle = 'Queima de Estoque de Natal';
export const campaignRibbonLabel = 'Frete grátis para todo o Brasil';
export const campaignLimitHeading = 'Você precisa reduzir o pedido para continuar';
export const campaignOrderLimit = 10_000;
export const campaignLimitLabel = `Pedido máximo de R$ ${campaignOrderLimit/100}`;

export function campaignLimitInstruction(amount: string, canAdjustShipping = false) {
  return canAdjustShipping
    ? `Reduza pelo menos ${amount} nos itens ou no frete para continuar.`
    : `Remova pelo menos ${amount} em produtos para continuar.`;
}
export const metaPixelId = '1098820129200084';
