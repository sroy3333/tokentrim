const usd0 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const usd2 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 });

/** Whole-dollar format for headline numbers. */
export const money = (n: number): string => usd0.format(n);

/** Two-decimal format for per-line and option figures. */
export const money2 = (n: number): string => usd2.format(n);
