export function usage(stock: number, amount: number) {
  const delta = -Math.min(stock, amount);
  return { delta, balance: stock + delta, missing: amount + delta };
}
