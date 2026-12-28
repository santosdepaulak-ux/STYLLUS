export function cardPurchaseMessage(productName: string) {
  return `Olá, gostaria de comprar o item ${productName} com a opção de pagamento cartão`;
}

export function pixPaidMessage(productName: string) {
  return `Olá, comprei o item ${productName} com a forma de pagamento PIX e já foi pago!`;
}

export function planCardMessage(planName: string) {
  return `Olá, gostaria de assinar o plano ${planName} com a opção de pagamento cartão`;
}

export function planPixPaidMessage(planName: string) {
  return `Olá, assinei o plano ${planName} com a forma de pagamento PIX e já foi pago!`;
}
