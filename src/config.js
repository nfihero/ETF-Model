import { readFileSync } from 'node:fs';

// The watchlist lives in etfs.json so it can be edited in GitHub's web editor
// or extended by the "Add ETF" workflow (scripts/add-etf.js).
//   watchlist   — shown on the dashboard, each scored against its own benchmark
//   comparables — extra funds shown only on the Course Lens page (sector
//                 "pure plays" for the cost-of-capital comparison)
// Any Yahoo Finance symbol works for both `symbol` and `benchmark`.
const lists = JSON.parse(readFileSync(new URL('../etfs.json', import.meta.url), 'utf8'));
export const ETFS = lists.watchlist;
export const COMPARABLES = lists.comparables || [];

// Market portfolio proxies for CAPM (FIN 361 L10: practitioners use the
// S&P 500). The first is the default and the one the score's alpha test uses.
export const MARKET_PROXIES = ['SPY', 'VT'];

// 13-week US Treasury bill yield (annualised %), used as the risk-free rate.
export const RISK_FREE_SYMBOL = '^IRX';
// 10-year Treasury yield (%), the long-term risk-free rate L10 says
// practitioners use for the cost of capital.
export const LONG_RATE_SYMBOL = '^TNX';
// Below this average daily dollar volume an ETF is flagged as thinly traded.
export const THIN_VOLUME_USD = 1_000_000;

// Look-back windows the UI can choose from, in trading days.
export const RANGES = {
  '1M': 21,
  '3M': 63,
  '6M': 126,
  'YTD': 'ytd',
  '1Y': 252,
  '3Y': 756,
  '5Y': 1260,
};
export const DEFAULT_RANGE = '1Y';

export const PORT = Number(process.env.PORT) || 3000;
// "live" (Yahoo Finance, falls back to demo per symbol on failure) or "demo".
export const DATA_SOURCE = (process.env.DATA_SOURCE || 'live').toLowerCase();
export const HISTORY_TTL_MS = 60 * 60 * 1000; // daily bars change slowly
export const QUOTE_TTL_MS = 30 * 1000;        // intraday price
