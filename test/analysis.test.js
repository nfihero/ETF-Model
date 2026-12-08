import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.DATA_SOURCE = 'demo';
const { buildDashboard } = await import('../src/analysis.js');

test('dashboard builds for every range with demo data', async () => {
  for (const range of ['1M', '3M', '6M', 'YTD', '1Y', '3Y', '5Y']) {
    const d = await buildDashboard({ range, extra: [{ symbol: 'TSLA', benchmark: 'QQQ', category: 'Custom' }] });
    assert.equal(d.dataSource, 'demo');
    assert.deepEqual(d.errors, []);
    assert.equal(d.etfs.length, 11);
    for (const e of d.etfs) {
      assert.ok(e.composite.score >= 0 && e.composite.score <= 100);
      assert.equal(e.chart.etf[0], 100);
      assert.equal(e.chart.dates.length, e.chart.bench.length);
      assert.equal(e.signals.length, 8);
      assert.ok(Number.isFinite(e.quote.price));
    }
  }
});

test('1Y window spans 252 daily moves', async () => {
  const d = await buildDashboard({ range: '1Y' });
  assert.equal(d.etfs[0].chart.dates.length, 253);
});

test('ETF detail has history, trailing returns and alt-benchmark scorecards', async () => {
  const { buildEtfDetail } = await import('../src/analysis.js');
  const d = await buildEtfDetail({ symbol: 'QQQ' });
  assert.equal(d.benchmark, 'SPY');
  assert.equal(d.history.dates.length, d.history.price.length);
  assert.equal(d.history.sma200.length, d.history.price.length);
  assert.deepEqual(d.trailing.map((t) => t.range), ['1M', '3M', '6M', 'YTD', '1Y', '3Y', '5Y']);
  assert.ok(d.trailing.find((t) => t.range === '5Y').annualized);
  assert.ok(d.monthly.every((row) => row.months.length === 12));
  assert.equal(d.rollingExcess.dates.length, d.rollingExcess.values.length);
  // Primary benchmark first, then the shared yardsticks, never the ETF itself.
  const syms = d.scorecards['1Y'].map((s) => s.symbol);
  assert.deepEqual(syms, ['SPY', 'VT', 'AGG', 'BIL']);
  assert.ok(d.scorecards['1Y'][0].isPrimary);
});

test('custom benchmark override is respected', async () => {
  const { buildEtfDetail } = await import('../src/analysis.js');
  const d = await buildEtfDetail({ symbol: 'TSLA', benchmark: 'QQQ' });
  assert.equal(d.benchmark, 'QQQ');
  assert.equal(d.scorecards['1Y'][0].symbol, 'QQQ');
});

// A synthetic fund launched ~14 months ago with thin trading.
function youngFund(market, days = 300, dollarVolume = 200_000) {
  const pts = market.points.slice(-days).map((p, i) => {
    const price = p.close * (1 + 0.0005 * Math.sin(i));
    return { date: p.date, close: price, raw: price, volume: dollarVolume / price };
  });
  return { symbol: 'NEWX', source: 'demo', name: 'New fund', inception: pts[0].date, points: pts, dividends: [] };
}

test('a fund younger than the window gets no verdict, and a thin-trading flag', async () => {
  const { analyze } = await import('../src/analysis.js');
  const { getSeries } = await import('../src/data.js');
  const spy = await getSeries('SPY');
  const rf = await getSeries('^IRX');
  const fund = youngFund(spy);
  const etf = { symbol: 'NEWX', benchmark: 'SPY' };

  const fiveY = analyze(etf, fund, spy, rf, '5Y', spy);
  assert.equal(fiveY.coverage.filled, false);
  assert.equal(fiveY.composite.verdict, 'insufficient');
  assert.equal(fiveY.composite.score, null);
  assert.equal(fiveY.coverage.days, 299);

  const oneY = analyze(etf, fund, spy, rf, '1Y', spy);
  assert.equal(oneY.coverage.filled, true);
  assert.notEqual(oneY.composite.verdict, 'insufficient');

  assert.equal(oneY.listing.thin, true);
  assert.equal(oneY.listing.inception, fund.points[0].date);
});

test('course betas: short-sample weekly beta after a year, none below 52 weeks', async () => {
  const { courseStats } = await import('../src/lens.js');
  const { getSeries } = await import('../src/data.js');
  const spy = await getSeries('SPY');
  const rf = await getSeries('^IRX');

  const year = courseStats(youngFund(spy, 300), spy, rf);
  assert.ok(year.weekly2y.shortSample);
  assert.ok(year.weekly2y.n >= 52 && year.weekly2y.n < 104);
  assert.equal(year.monthly5y, null);

  const baby = courseStats(youngFund(spy, 150), spy, rf);
  assert.equal(baby.weekly2y, null);

  const full = courseStats(await getSeries('QQQ'), spy, rf);
  assert.equal(full.weekly2y.n, 104);
  assert.equal(full.weekly2y.shortSample, false);
  assert.equal(full.monthly5y.n, 60);
  // SPY against itself: beta 1, alpha 0, R² 1.
  const self = courseStats(spy, spy, rf).weekly2y;
  assert.ok(Math.abs(self.beta - 1) < 1e-9 && Math.abs(self.alpha) < 1e-9 && Math.abs(self.r2 - 1) < 1e-9);
});

test('course lens covers watchlist and comparables with a symmetric correlation matrix', async () => {
  const { buildCourseLens } = await import('../src/lens.js');
  const lens = await buildCourseLens();
  const syms = lens.funds.map((f) => f.symbol);
  assert.equal(syms.length, 15);
  assert.ok(['XLU', 'XLV', 'XLF', 'XLE', 'XLP'].every((s) => syms.includes(s)));
  assert.deepEqual(lens.markets, ['SPY', 'VT']);
  assert.ok(lens.riskFree.tenYear > 0 && lens.riskFree.tbill > 0);
  const { matrix } = lens.correlation;
  assert.equal(matrix.length, 15);
  for (let i = 0; i < 15; i++) {
    assert.equal(matrix[i][i], 1);
    for (let j = 0; j < 15; j++) assert.equal(matrix[i][j], matrix[j][i]);
  }
  for (const f of lens.funds) {
    assert.ok(f.price > 0 && f.volatility > 0);
    for (const m of lens.markets) assert.ok(Number.isFinite(f.byMarket[m].weekly2y.beta));
  }
  const schd = lens.funds.find((f) => f.symbol === 'SCHD');
  assert.ok(schd.dividend.yield > 0.02 && schd.dividend.growth5y != null);
  assert.equal(lens.funds.find((f) => f.symbol === 'GLD').dividend, null);
});

test('ETF detail has a course section', async () => {
  const { buildEtfDetail } = await import('../src/analysis.js');
  const d = await buildEtfDetail({ symbol: 'XLU' });
  assert.equal(d.category, 'Sector: Utilities');
  assert.equal(d.course.market, 'SPY');
  assert.equal(d.course.distribution.n, 60);
  assert.ok(d.course.longRate > 0);
  const w = d.course.weekly2y;
  // Geometric average never exceeds the arithmetic one (volatility drag).
  assert.ok(w.geometric <= w.arithmetic + 1e-9);
});
