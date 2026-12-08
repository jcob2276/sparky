

export function computeCryptoValuePln(amount: number, pricePln: number): number {
  if (!Number.isFinite(amount) || !Number.isFinite(pricePln)) return 0;
  return Math.max(0, amount * pricePln);
}
