// Course-style statistics for one fund (used on its detail page) and the
// cross-fund "Course Lens" payload: SML, risk split, cost of capital, DDM,
// correlation matrix and the inputs the browser needs for the holdings panel.
//
// Estimation follows FIN 361 L10: beta from weekly returns over two years
// (headline) and monthly returns over five years, against the S&P 500.

import {
  COMPARABLES, ETFS, LONG_RATE_SYMBOL, MARKET_PROXIES, RISK_FREE_SYMBOL, THIN_VOLUME_USD,
} from './config.js';
import { getSeries } from './data.js';
import * as C from './course.js';
import { alignSeries } from './metrics.js';

const WEEKS_2Y = 104;
const MIN_WEEKS = 52;    // shortest history that still gets a (short-sample) beta
const MONTHS_5Y = 60;
const MIN_MONTHS = 24;   // shortest history for the return distribution

const finite = (x) => (Number.isFinite(x) ? x : null);
const r6 = (x) => (Number.isFinite(x) ? Math.round(x * 1e6) / 1e6 : null);

// Per-period risk-free rate at each date (forward-filled from ^IRX, in %).
function rfLookup(rfSeries) {
  const pts = rfSeries.points;
  return (date, periodsPerYear) => {
    let lo = 0; let hi = pts.length - 1;
    if (date < pts[0].date) return pts[0].close / 100 / periodsPerYear;
    while (lo < hi) { // last point with p.date <= date
      const mid = (lo + hi + 1) >> 1;
      if (pts[mid].date <= date) lo = mid; else hi = mid - 1;
    }
    return pts[lo].close / 100 / periodsPerYear;
  };
}

// Period returns of a fund and the market on common period-end dates.
function periodReturns(fund, market, freq) {
  const { dates, left, right } = alignSeries(fund.points, market.points);
  const f = C.resample(dates, left, freq);
  const m = C.resample(dates, right, freq);
  return { dates: f.dates.slice(1), fund: C.simpleReturns(f.values), market: C.simpleReturns(m.values) };
}

function fit(series, rfAt, periodsPerYear, want, min) {
  const n = series.fund.length;
  if (n < min) return null;
  const take = Math.min(want, n);
  const fund = series.fund.slice(-take);
  const market = series.market.slice(-take);
  const dates = series.dates.slice(-take);
  const rf = dates.map((d) => rfAt(d, periodsPerYear));
  const reg = C.excessRegression(fund, market, rf);
  const k = periodsPerYear;
  return {
    beta: r6(reg.beta),
    alpha: r6(reg.alpha * k), // annualised intercept
    r2: r6(reg.r2),
    correlation: r6(reg.correlation),
    n: take,
    from: dates[0],
    shortSample: take < want,
    // Annualised from the same returns: arithmetic (expected) and geometric (realised).
    arithmetic: r6(C.mean(fund) * k),
    geometric: r6((1 + C.geometricMean(fund)) ** k - 1),
    volatility: r6(C.sampleSD(fund) * Math.sqrt(k)),
    marketArithmetic: r6(C.mean(market) * k),
    marketVolatility: r6(C.sampleSD(market) * Math.sqrt(k)),
    riskFree: r6(C.mean(rf) * k),
  };
}

// Monthly-return distribution over (up to) five years.
function distribution(fundSeries) {
  const pts = fundSeries.points;
  const mo = C.resample(pts.map((p) => p.date), pts.map((p) => p.close), 'month');
  const all = C.simpleReturns(mo.values);
  if (all.length < MIN_MONTHS) return null;
  const rs = all.slice(-MONTHS_5Y);
  const m = C.mean(rs);
  const sd = C.sampleSD(rs);
  const annual = { mean: m * 12, sd: sd * Math.sqrt(12) };
  return {
    returns: rs.map(r6),
    n: rs.length,
    shortSample: rs.length < MONTHS_5Y,
    mean: r6(m),
    sd: r6(sd),
    range95: { low: r6(m - 2 * sd), high: r6(m + 2 * sd) },
    annual: { mean: r6(annual.mean), sd: r6(annual.sd), low: r6(annual.mean - 2 * annual.sd), high: r6(annual.mean + 2 * annual.sd) },
    skewness: r6(C.skewness(rs)),
    excessKurtosis: r6(C.excessKurtosis(rs)),
    // How often a month actually fell outside mean ± 2 SD (normal: ~5%).
    outside95: r6(rs.filter((r) => r < m - 2 * sd || r > m + 2 * sd).length / rs.length),
  };
}

const daysBefore = (iso, days) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
};

// Trailing-12-month dividends per share, its yield and its 5-year growth.
function dividendInfo(fundSeries) {
  const divs = fundSeries.dividends || [];
  const last = fundSeries.points.at(-1);
  const sumBetween = (from, to) => divs.filter((d) => d.date > from && d.date <= to).reduce((a, d) => a + d.amount, 0);
  const d0 = sumBetween(daysBefore(last.date, 365), last.date);
  if (!(d0 > 0)) return null;
  const then = daysBefore(last.date, 5 * 365);
  const coversThen = fundSeries.points[0].date <= daysBefore(then, 365);
  const dThen = coversThen ? sumBetween(daysBefore(then, 365), then) : 0;
  return {
    d0: r6(d0),
    price: r6(last.raw),
    yield: r6(d0 / last.raw),
    growth5y: dThen > 0 ? r6((d0 / dThen) ** (1 / 5) - 1) : null,
  };
}

// Inception, length of history and trading liquidity.
export function listingInfo(fundSeries) {
  const pts = fundSeries.points;
  const recent = pts.slice(-63).filter((p) => p.volume != null);
  const avgDollarVolume = recent.length
    ? recent.reduce((a, p) => a + p.volume * p.raw, 0) / recent.length : null;
  const first = pts[0].date;
  const inception = fundSeries.inception && fundSeries.inception > first ? fundSeries.inception : first;
  return {
    inception,
    // Yahoo serves 10 years of daily bars, so older funds start at that cap.
    historyCapped: !fundSeries.inception || fundSeries.inception < first,
    historyDays: pts.length - 1,
    avgDollarVolume: finite(avgDollarVolume),
    thin: avgDollarVolume != null && avgDollarVolume < THIN_VOLUME_USD,
  };
}

// Course statistics for one fund against one market proxy.
export function courseStats(fundSeries, marketSeries, rfSeries) {
  const rfAt = rfLookup(rfSeries);
  const weekly = periodReturns(fundSeries, marketSeries, 'week');
  const monthly = periodReturns(fundSeries, marketSeries, 'month');
  return {
    market: marketSeries.symbol,
    weekly2y: fit(weekly, rfAt, 52, WEEKS_2Y, MIN_WEEKS),
    monthly5y: fit(monthly, rfAt, 12, MONTHS_5Y, MONTHS_5Y),
  };
}

export function fundCourseSection(fundSeries, marketSeries, rfSeries, longRateSeries) {
  return {
    ...courseStats(fundSeries, marketSeries, rfSeries),
    longRate: r6(longRateSeries.points.at(-1).close / 100),
    distribution: distribution(fundSeries),
    dividend: dividendInfo(fundSeries),
  };
}

// Historical market risk premium: average annual excess return of the market
// over T-bills, from monthly returns over all available history (L10).
function historicalMrp(marketSeries, rfSeries) {
  const rfAt = rfLookup(rfSeries);
  const pts = marketSeries.points;
  const mo = C.resample(pts.map((p) => p.date), pts.map((p) => p.close), 'month');
  const rs = C.simpleReturns(mo.values);
  const excess = rs.map((r, i) => r - rfAt(mo.dates[i + 1], 12));
  return { value: r6(C.mean(excess) * 12), years: r6(rs.length / 12), from: mo.dates[0] };
}

// Pairwise correlations of weekly returns over the last two years.
function correlationMatrix(seriesList) {
  const weekly = seriesList.map((s) => {
    const pts = s.points;
    const w = C.resample(pts.map((p) => p.date), pts.map((p) => p.close), 'week');
    const rs = C.simpleReturns(w.values);
    return new Map(w.dates.slice(1).map((d, i) => [d, rs[i]]).slice(-WEEKS_2Y));
  });
  const vols = weekly.map((m) => r6(C.sampleSD([...m.values()]) * Math.sqrt(52)));
  const matrix = weekly.map((a, i) => weekly.map((b, j) => {
    if (i === j) return 1;
    const xs = []; const ys = [];
    for (const [d, r] of a) if (b.has(d)) { xs.push(r); ys.push(b.get(d)); }
    return xs.length >= MIN_WEEKS / 2 ? r6(C.correlation(xs, ys)) : 0;
  }));
  return { vols, matrix };
}

export async function buildCourseLens() {
  const funds = [
    ...ETFS.map((e) => ({ ...e, group: 'watchlist' })),
    ...COMPARABLES.filter((c) => !ETFS.some((e) => e.symbol === c.symbol)).map((e) => ({ ...e, group: 'comparable' })),
  ];
  const symbols = [...new Set([RISK_FREE_SYMBOL, LONG_RATE_SYMBOL, ...MARKET_PROXIES, ...funds.map((f) => f.symbol)])];
  const data = Object.fromEntries(await Promise.all(symbols.map(async (s) => [s, await getSeries(s)])));
  const rf = data[RISK_FREE_SYMBOL];
  const long = data[LONG_RATE_SYMBOL];

  const corr = correlationMatrix(funds.map((f) => data[f.symbol]));
  const rows = funds.map((f, i) => {
    const s = data[f.symbol];
    return {
      symbol: f.symbol,
      name: f.name || s.name,
      category: f.category || '',
      group: f.group,
      source: s.source,
      price: r6(s.points.at(-1).raw),
      listing: listingInfo(s),
      volatility: corr.vols[i],
      dividend: dividendInfo(s),
      byMarket: Object.fromEntries(MARKET_PROXIES.map((m) => [m, courseStats(s, data[m], rf)])),
    };
  });

  const sources = new Set(symbols.map((s) => data[s].source));
  return {
    generatedAt: new Date().toISOString(),
    dataSource: sources.size === 1 ? [...sources][0] : 'mixed',
    markets: MARKET_PROXIES,
    riskFree: { tbill: r6(rf.points.at(-1).close / 100), tenYear: r6(long.points.at(-1).close / 100) },
    historicalMrp: Object.fromEntries(MARKET_PROXIES.map((m) => [m, historicalMrp(data[m], rf)])),
    // The market's own 2-year weekly statistics, for the SML line.
    marketStats: Object.fromEntries(MARKET_PROXIES.map((m) => [m, courseStats(data[m], data[m], rf).weekly2y])),
    funds: rows,
    correlation: { symbols: funds.map((f) => f.symbol), matrix: corr.matrix },
  };
}
