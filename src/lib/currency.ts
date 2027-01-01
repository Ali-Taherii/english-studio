// Prices are stored in minor units (schema decision 7); people type whole units.
export const currencies = ["IRR", "USD", "EUR", "GBP", "TRY", "AED"] as const;

export const minorDigits = (currency: string) =>
  new Intl.NumberFormat("en", { style: "currency", currency: currency.trim() }).resolvedOptions().maximumFractionDigits ?? 0;
