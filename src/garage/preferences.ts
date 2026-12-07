export const defaultCurrencySymbol = "₹";

const amounts = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });

export function formatLogCost(amount: number, symbol = defaultCurrencySymbol) {
  const separator = /^[a-z0-9]/i.test(symbol.at(-1) ?? "") ? " " : "";
  return `${symbol}${separator}${amounts.format(amount)}`;
}

export function isCurrencySymbol(value: string) {
  return value.trim().length > 0 && [...value.trim()].length <= 8 && !/[\r\n\t]/.test(value);
}
