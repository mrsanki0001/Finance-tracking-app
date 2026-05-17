export const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: "$", EUR: "€", GBP: "£", JPY: "¥", CAD: "CA$",
  AUD: "A$", CHF: "Fr", INR: "₹", BRL: "R$", MXN: "MX$",
};

export function getCurrencySymbol(code: string): string {
  return CURRENCY_SYMBOLS[code] ?? code;
}

export function formatWithCurrency(amount: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

// ---------------------------------------------------------------------------
// Live exchange rates (base USD, free API – no key required)
// ---------------------------------------------------------------------------

let _rateCache: { rates: Record<string, number>; fetchedAt: number } | null = null;

export async function fetchRates(): Promise<Record<string, number>> {
  const now = Date.now();
  // Cache for 1 hour
  if (_rateCache && now - _rateCache.fetchedAt < 3_600_000) {
    return _rateCache.rates;
  }
  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD");
    if (!res.ok) throw new Error("Rate fetch failed");
    const json = (await res.json()) as { rates: Record<string, number> };
    _rateCache = { rates: json.rates, fetchedAt: now };
    return json.rates;
  } catch {
    // Return identity rates as fallback (no conversion)
    return {};
  }
}

/**
 * Convert `amount` from `fromCurrency` to `toCurrency`.
 * If rates are unavailable the original amount is returned unchanged.
 */
export async function convertAmount(
  amount: number,
  fromCurrency: string,
  toCurrency: string,
): Promise<number> {
  if (fromCurrency === toCurrency || amount === 0) return amount;
  const rates = await fetchRates();
  const fromRate = rates[fromCurrency];
  const toRate = rates[toCurrency];
  if (!fromRate || !toRate) return amount;
  const inUSD = amount / fromRate;
  return Math.round(inUSD * toRate * 100) / 100;
}
