export const paymentLabels = {
  pending:'Pendente',paid:'Aprovado',refused:'Recusado',cancelled:'Cancelado',refunded:'Reembolsado',
} as const;
export type Payment = keyof typeof paymentLabels;
export const paymentActions:Record<Payment,readonly Payment[]> = {
  pending:['paid','refused','cancelled'],refused:['pending','cancelled'],
  paid:['refunded'],cancelled:[],refunded:[],
};
