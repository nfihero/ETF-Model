// Each test reproduces a worked example from the FIN 302 / FIN 361 lecture
// slides, so the formulas behind the Course Lens match the course's answers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/course.js';

const near = (actual, expected, tol, msg) =>
  assert.ok(Math.abs(actual - expected) <= tol, `${msg}: got ${actual}, expected ${expected} ± ${tol}`);

test('FIN 361 L8: Wal-Mart dollar and percentage return', () => {
  // 100 shares bought at $25, $20 of dividends, now $30.
  near(C.periodReturn(25, 30, 0.2), 0.208, 1e-12, 'percentage return');
});

test('FIN 361 L8: holding-period return over four years is 44.21%', () => {
  near(C.holdingPeriodReturn([0.10, -0.05, 0.20, 0.15]), 0.4421, 1e-4, 'HPR');
});

test('FIN 361 L8: BFI and AMC expected return and volatility', () => {
  const bfi = C.distributionStats([{ p: 0.25, r: 0.40 }, { p: 0.5, r: 0.10 }, { p: 0.25, r: -0.20 }]);
  near(bfi.expected, 0.10, 1e-12, 'BFI E[R]');
  near(bfi.variance, 0.045, 1e-12, 'BFI Var');
  near(bfi.sd, 0.212, 1e-3, 'BFI SD');
  const amc = C.distributionStats([{ p: 0.6, r: 0.45 }, { p: 0.4, r: -0.25 }]);
  near(amc.expected, 0.17, 1e-12, 'AMC E[R]');
  near(amc.sd, 0.3429, 1e-4, 'AMC SD');
});

test('FIN 361 L8: S&P 500 2002-2014 average 8.7%, volatility 19.5%, 95% range -30% to +48%', () => {
  const sp = [-0.221, 0.287, 0.109, 0.049, 0.158, 0.055, -0.370, 0.265, 0.151, 0.021, 0.160, 0.324, 0.137];
  near(C.mean(sp), 0.087, 5e-4, 'mean');
  near(C.sampleVariance(sp), 0.038, 5e-4, 'variance');
  near(C.sampleSD(sp), 0.195, 1e-3, 'volatility');
  const r = C.range95(0.087, 0.195);
  near(r.low, -0.303, 1e-9, 'low');
  near(r.high, 0.477, 1e-9, 'high');
});

test('FIN 361 L8: ABC stock realized returns, mean and volatility', () => {
  const prices = [100, 120, 135, 130];
  const rs = prices.slice(1).map((p, i) => C.periodReturn(prices[i], p, 5));
  near(rs[0], 0.25, 1e-12, '2020');
  near(rs[1], 0.16667, 1e-5, '2021');
  near(rs[2], 0, 1e-12, '2022');
  near(C.mean(rs), 0.13889, 1e-5, 'mean');
  near(C.sampleVariance(rs), 0.01620, 1e-5, 'variance');
  near(C.sampleSD(rs), 0.1273, 1e-4, 'volatility');
});

test('FIN 361 final review: GameStop beta 1.34 and expected return 9.7%', () => {
  const beta = C.betaFromCorrelation(0.85, 0.30, 0.19);
  near(beta, 1.34, 5e-3, 'beta');
  near(C.capmExpectedReturn(0.03, beta, 0.08 - 0.03), 0.097, 5e-4, 'E[R]');
});

test('FIN 361 L10: J&J has the higher cost of capital despite lower volatility', () => {
  near(C.capmExpectedReturn(0.04, 0.54, 0.08), 0.0832, 1e-12, 'J&J');
  near(C.capmExpectedReturn(0.04, 0.20, 0.08), 0.056, 1e-12, 'Wal-Mart');
});

test('FIN 361 L10: Lululemon as an all-equity comparable gives a 9% project cost of capital', () => {
  const beta = C.betaFromCorrelation(0.6, 0.30, 0.15);
  near(beta, 1.2, 1e-12, 'beta');
  near(C.capmExpectedReturn(0.03, beta, 0.05), 0.09, 1e-12, 'r_project');
});

test('FIN 361 L10: P&G unlevered beta 0.453 and asset cost of capital 5.29%', () => {
  near(C.unleveredBeta({ equity: 144, debt: 37, betaE: 0.57, betaD: 0 }), 0.453, 1e-3, 'beta_A');
  const rE = C.capmExpectedReturn(0.03, 0.57, 0.05);
  near(rE, 0.0585, 1e-12, 'r_E');
  near(C.unleveredCost({ equity: 144, debt: 37, rE, rD: 0.031 }), 0.0529, 1e-4, 'r_A');
});

test('FIN 361 final review: dividend discount model prices', () => {
  near(C.ddmPrice(2.0, 0.13, 0.05), 25, 1e-9, 'Von Bora');
  const g = C.sustainableGrowth((3 - 1.5) / 3, 0.15);
  near(g, 0.075, 1e-12, 'KTI growth');
  near(C.ddmPrice(1.5, 0.12, g), 33.33, 5e-3, 'KTI price');
  // Backing rE out of the price returns the original rate.
  near(C.ddmCostOfEquity(2.0, 25, 0.05), 0.13, 1e-12, 'rE = Div1/P0 + g');
});

test('implied dividend growth inverts the DDM', () => {
  const d0 = 1.9; const p0 = 50; const rE = 0.09;
  const g = C.ddmImpliedGrowth(d0, p0, rE);
  near(C.ddmCostOfEquity(d0 * (1 + g), p0, g), rE, 1e-12, 'round trip');
});

test('excess-return regression recovers alpha and beta', () => {
  const rm = [0.01, -0.02, 0.03, 0.005, -0.01, 0.02, 0.015, -0.005];
  const rf = 0.001;
  const ri = rm.map((r) => rf + 0.002 + 1.5 * (r - rf));
  const fit = C.excessRegression(ri, rm, rf);
  near(fit.beta, 1.5, 1e-12, 'beta');
  near(fit.alpha, 0.002, 1e-12, 'alpha');
  near(fit.r2, 1, 1e-12, 'R²');
});

test('portfolio: two-asset volatility, diversification benefit and risk shares', () => {
  const p = C.portfolioStats([0.5, 0.5], [0.2, 0.3], [[1, 0.4], [0.4, 1]], [0.8, 1.4]);
  near(p.sd, Math.sqrt(0.0445), 1e-12, 'SD');
  near(p.weightedVol, 0.25, 1e-12, 'weighted vol');
  near(p.diversificationBenefit, 0.25 - Math.sqrt(0.0445), 1e-12, 'benefit');
  near(p.beta, 1.1, 1e-12, 'beta');
  near(p.riskShare[0] + p.riskShare[1], 1, 1e-12, 'risk shares sum to 1');
  // Cash: zero volatility and beta scales risk down linearly.
  const withCash = C.portfolioStats([0.5, 0.5], [0.2, 0], [[1, 0], [0, 1]], [1, 0]);
  near(withCash.sd, 0.1, 1e-12, 'half cash halves SD');
  near(withCash.beta, 0.5, 1e-12, 'half cash halves beta');
});

test('weekly and monthly resampling keep the last close of each period', () => {
  const dates = ['2026-01-05', '2026-01-07', '2026-01-09', '2026-01-12', '2026-02-02'];
  const values = [1, 2, 3, 4, 5];
  assert.deepEqual(C.resample(dates, values, 'week'), {
    dates: ['2026-01-09', '2026-01-12', '2026-02-02'], values: [3, 4, 5],
  });
  assert.deepEqual(C.resample(dates, values, 'month').values, [4, 5]);
});
