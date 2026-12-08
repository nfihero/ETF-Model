// Finance-course formulas (ASU FIN 302 / FIN 361), kept separate from the
// dashboard's daily-return metrics so each can be checked against the
// lectures' worked examples (see test/course.test.js).
//
// Conventions follow the lectures:
//   - realized (past) performance uses the geometric average (FIN 361 L8)
//   - expected returns use the arithmetic average (FIN 361 L8)
//   - variance is the sample variance, dividing by T - 1 (FIN 361 L8)
//   - beta and alpha come from regressing excess returns,
//       (Ri - rf) = alpha + beta (RM - rf) + e   (FIN 361 L10)

export const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);

export function sampleVariance(xs) {
  if (xs.length < 2) return NaN;
  const m = mean(xs);
  return xs.reduce((a, x) => a + (x - m) ** 2, 0) / (xs.length - 1);
}
export const sampleSD = (xs) => Math.sqrt(sampleVariance(xs));

function sampleCov(xs, ys) {
  const n = Math.min(xs.length, ys.length);
  if (n < 2) return NaN;
  const mx = mean(xs.slice(0, n));
  const my = mean(ys.slice(0, n));
  let s = 0;
  for (let i = 0; i < n; i++) s += (xs[i] - mx) * (ys[i] - my);
  return s / (n - 1);
}

export function correlation(xs, ys) {
  const d = Math.sqrt(sampleVariance(xs) * sampleVariance(ys));
  return d > 0 ? sampleCov(xs, ys) / d : NaN;
}

// ------------------------------------------------------------ returns (L8)

// Percentage return with a cash flow: (P1 - P0 + Div) / P0.
export const periodReturn = (p0, p1, div = 0) => (p1 - p0 + div) / p0;

// Holding-period (compound) return: (1+r1)(1+r2)...(1+rT) - 1.
export const holdingPeriodReturn = (returns) => returns.reduce((acc, r) => acc * (1 + r), 1) - 1;

// Geometric average per period.
export const geometricMean = (returns) => (1 + holdingPeriodReturn(returns)) ** (1 / returns.length) - 1;

// Expected return and volatility of a discrete probability distribution.
export function distributionStats(outcomes) {
  const er = outcomes.reduce((a, o) => a + o.p * o.r, 0);
  const variance = outcomes.reduce((a, o) => a + o.p * (o.r - er) ** 2, 0);
  return { expected: er, variance, sd: Math.sqrt(variance) };
}

// Sample skewness and excess kurtosis (0 for a normal distribution).
export function skewness(xs) {
  const m = mean(xs);
  const sd = Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / xs.length);
  return sd > 0 ? mean(xs.map((x) => ((x - m) / sd) ** 3)) : NaN;
}
export function excessKurtosis(xs) {
  const m = mean(xs);
  const sd = Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / xs.length);
  return sd > 0 ? mean(xs.map((x) => ((x - m) / sd) ** 4)) - 3 : NaN;
}

// "With a normal distribution the realized return will be within
// mean ± 2 × volatility 95% of the time" (L8).
export const range95 = (m, sd) => ({ low: m - 2 * sd, high: m + 2 * sd });

// ------------------------------------------------------------ CAPM (L5, L10)

// beta = Cov(Ri, RM) / Var(RM) = Corr(Ri, RM) × SD(Ri) / SD(RM)
export const betaFromCorrelation = (corr, sdI, sdM) => (corr * sdI) / sdM;

// E[Ri] = rf + beta × (E[RM] - rf)
export const capmExpectedReturn = (rf, beta, mrp) => rf + beta * mrp;

// Least-squares fit of excess returns. rf is the per-period risk-free rate,
// either a number or an array aligned with the returns.
export function excessRegression(ri, rm, rf = 0) {
  const n = Math.min(ri.length, rm.length);
  const rfAt = (i) => (Array.isArray(rf) ? rf[i] : rf);
  const y = [];
  const x = [];
  for (let i = 0; i < n; i++) { y.push(ri[i] - rfAt(i)); x.push(rm[i] - rfAt(i)); }
  const vx = sampleVariance(x);
  const beta = vx > 0 ? sampleCov(y, x) / vx : NaN;
  const alpha = mean(y) - beta * mean(x);
  const corr = correlation(y, x);
  return { beta, alpha, r2: corr * corr, correlation: corr, n };
}

// Total risk splits into systematic (beta × market SD) and idiosyncratic
// (diversifiable) parts: SD² = (beta·SD_M)² + SD_e².
export function riskSplit(sd, r2) {
  return {
    total: sd,
    systematic: sd * Math.sqrt(Math.max(0, r2)),
    idiosyncratic: sd * Math.sqrt(Math.max(0, 1 - r2)),
    systematicShare: r2,
  };
}

// ------------------------------------------------------- cost of capital (L10)

// Asset (unlevered) beta: E/(E+D) × beta_E + D/(E+D) × beta_D.
export function unleveredBeta({ equity, debt, betaE, betaD = 0 }) {
  const v = equity + debt;
  return (equity / v) * betaE + (debt / v) * betaD;
}

// Asset (unlevered) cost of capital: E/(E+D) × rE + D/(E+D) × rD.
export function unleveredCost({ equity, debt, rE, rD }) {
  const v = equity + debt;
  return (equity / v) * rE + (debt / v) * rD;
}

// ------------------------------------------------- dividend discount model (L7)

// Constant-growth DDM: P0 = Div1 / (rE - g).
export const ddmPrice = (div1, rE, g) => div1 / (rE - g);

// Backed-out equity cost of capital: rE = Div1 / P0 + g.
export const ddmCostOfEquity = (div1, p0, g) => div1 / p0 + g;

// Growth the price implies at a given rE, solving rE = D0(1+g)/P0 + g for g.
export const ddmImpliedGrowth = (div0, p0, rE) => (rE - div0 / p0) / (1 + div0 / p0);

// g = retention ratio × return on new investment.
export const sustainableGrowth = (retention, roe) => retention * roe;

// ------------------------------------------------------ portfolios (FIN 361)

// weights: fractions summing to 1; vols: SDs; corr: correlation matrix;
// betas: per-asset betas. A cash position is an asset with vol 0 and beta 0.
export function portfolioStats(weights, vols, corr, betas = []) {
  const n = weights.length;
  const cov = (i, j) => vols[i] * vols[j] * (i === j ? 1 : corr[i][j]);
  let variance = 0;
  const covWithP = new Array(n).fill(0); // Cov(Ri, Rp)
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) covWithP[i] += weights[j] * cov(i, j);
    variance += weights[i] * covWithP[i];
  }
  const sd = Math.sqrt(Math.max(0, variance));
  const weightedVol = weights.reduce((a, w, i) => a + w * vols[i], 0);
  return {
    beta: weights.reduce((a, w, i) => a + w * (betas[i] ?? 0), 0),
    sd,
    weightedVol,
    diversificationBenefit: weightedVol - sd,
    // Share of portfolio variance from each position; sums to 1.
    riskShare: weights.map((w, i) => (variance > 0 ? (w * covWithP[i]) / variance : 0)),
  };
}

// ------------------------------------------------------------ resampling

// Monday of the ISO week containing an ISO date (YYYY-MM-DD).
function weekKey(iso) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}
const monthKey = (iso) => iso.slice(0, 7);

// Last observation of each week/month: dates and values arrays in, period-end
// dates and values out.
export function resample(dates, values, freq) {
  const key = freq === 'week' ? weekKey : monthKey;
  const outDates = [];
  const outValues = [];
  for (let i = 0; i < dates.length; i++) {
    const k = key(dates[i]);
    if (outDates.length && key(outDates[outDates.length - 1]) === k) {
      outDates[outDates.length - 1] = dates[i];
      outValues[outValues.length - 1] = values[i];
    } else {
      outDates.push(dates[i]);
      outValues.push(values[i]);
    }
  }
  return { dates: outDates, values: outValues };
}

export const simpleReturns = (values) => values.slice(1).map((v, i) => v / values[i] - 1);
