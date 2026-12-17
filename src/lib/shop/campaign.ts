export const campaignTitle = 'Queima de Estoque de Natal';
export const campaignRibbonLabel = 'Até acabar o estoque · 1 pedido por CPF';
export const campaignLimitHeading = 'Você precisa reduzir o pedido para continuar';
export const campaignOrderLimit = 10_000;
export const campaignLimitLabel = `Pedido máximo de R$ ${campaignOrderLimit/100}`;

export function campaignLimitInstruction(amount: string, canAdjustShipping = false) {
  return canAdjustShipping
    ? `Reduza pelo menos ${amount} nos itens ou no frete para continuar.`
    : `Remova pelo menos ${amount} em produtos para continuar.`;
}
