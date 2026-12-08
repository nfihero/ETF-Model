# ETF Pulse

A live ETF dashboard. It scores each fund against its category benchmark and the risk-free rate, then labels it **Favorable**, **Neutral** or **Unfavorable**.

**▶ Open the dashboard: https://nfihero.github.io/ETF-Model/**

The published page is rebuilt by GitHub Actions about every 15 minutes during US market hours. To get prices that refresh every 60 seconds and to add your own tickers, run it locally.

There are no dependencies to install. You need Node 18 or newer.

```bash
npm start            # live data from Yahoo Finance → http://localhost:3000
npm run demo         # synthetic data, works offline
npm test
npm run build        # static site → dist/ (what GitHub Pages serves)
```

## What you get

- **Cards** for each ETF show the live price, today's move, a sparkline against its benchmark, the verdict with its score, and a strip showing which of the 8 benchmark tests passed (green), were neutral (amber) or failed (red).
- **A full analysis page for each ETF.** Click a card or a table row, or link straight to one, e.g. `#/etf/QQQ`. It shows:
  - price with 50- and 200-day moving averages
  - growth of 100 and drawdown, each against the benchmark
  - every benchmark test with its result
  - the same tests re-run against other yardsticks: the S&P 500, global stocks, bonds and cash
  - trailing returns from 1 month to 5 years
  - risk/return stats
  - calendar-year returns
  - rolling 3-month excess return
  - a monthly returns heatmap
- **A Course Lens page** (`#/lens`) reads the ETFs through ASU FIN 302 and FIN 361. Each figure has a 📘 note with its formula and the lecture it comes from. See [Course Lens](#course-lens).
- **A course view on each ETF page:** beta from weekly returns over 2 years and monthly returns over 5 years, CAPM alpha, R², cost of equity, arithmetic vs geometric average, dividend discount model, and a histogram of monthly returns with the ±2σ range, skewness and kurtosis.
- **New and thinly traded funds are flagged.** A fund younger than the selected window gets **Too new** instead of a score computed on less history than its label says. A fund trading under $1M a day gets a **Thinly traded** badge, because its beta and volatility are probably understated.
- **Comparison table** lists price, return, excess return, volatility, Sharpe, Sortino, alpha, beta, information ratio, max drawdown and RSI. Click a column header to sort.
- **Look-back windows** are 1M, 3M, 6M, YTD, 1Y, 3Y and 5Y. Prices refresh every 60 seconds.
- **Add any ticker** with its own benchmark (for example `TSLA` vs `QQQ`). Your list, chosen window and theme are saved in the browser. There are light and dark themes.

## The score

Each test scores +1, 0 or −1. The weighted mean is mapped onto 0–100: **65 or above** is Favorable and **35 or below** is Unfavorable.

| Test | Compared against | Weight |
|---|---|---|
| Total return beats the benchmark by more than 1 pt | Category benchmark | 2 |
| Sharpe ratio beats the benchmark's by more than 0.10 | Benchmark Sharpe | 2 |
| Sharpe ≥ 0.75 passes, < 0.25 fails | 13-week T-bill (`^IRX`) | 1.5 |
| CAPM (Jensen's) alpha beyond ±1%/yr | Market: S&P 500 (SPY) | 1.5 |
| Information ratio beyond ±0.3 | Benchmark | 1 |
| Max drawdown at least 2 pts shallower | Benchmark drawdown | 1 |
| Price more than 1% above its 200-day average | 200-day SMA | 1 |
| 3-month return beats the benchmark by more than 1 pt | Benchmark | 1 |

Returns use adjusted closes, so dividends are counted. The thresholds and weights are in `src/scoring.js`.

## Course Lens

Built from the FIN 302 (L5–L7, L9) and FIN 361 (L7, L8, L10, final review) lecture notes. It uses the S&P 500 as the market portfolio, as L10 recommends; you can switch to VT. Inputs are the market risk premium (a slider, default 5% as in the lecture examples, with the ~10-year historical figure next to it) and the 10-year Treasury yield as the risk-free rate for cost of capital.

| Section | What it shows |
|---|---|
| Security Market Line | Each fund's beta and average return over 2 years of weekly returns, with the line r<sub>f</sub> + β(R<sub>M</sub> − r<sub>f</sub>). The vertical distance from the line is alpha. |
| Total vs market risk | Volatility split into market risk (β·σ<sub>M</sub>) and diversifiable risk, plus the "Wal-Mart vs J&J" contrast found in the current data |
| Cost of capital | r<sub>f</sub> + β × MRP for every fund. Five sector SPDRs (XLU, XLV, XLF, XLE, XLP) serve as pure-play comparables, with a calculator to unlever their beta |
| Implied cost of equity | r<sub>E</sub> = D₁/P₀ + g from each fund's dividends, against CAPM, and the growth rate the price implies |
| Correlation matrix | Weekly returns, 2 years |
| Your holdings | Enter the shares you own (and cash). Shows value, weights, portfolio beta, volatility, diversification benefit, each holding's share of risk, CAPM expected return and the 95% one-year range. Saved only in your browser. **Export link** makes a link that carries them to another device; anyone you send it to sees the holdings. |

`test/course.test.js` reproduces the lectures' worked examples (GameStop's beta, J&J vs Wal-Mart, Lululemon as a comparable, P&G unlevered, the DDM questions, Wal-Mart's holding-period return, the S&P 2002–2014 average and volatility) to check the formulas.

## Adding ETFs

The watchlist is `etfs.json`: `watchlist` funds appear on the dashboard, and `comparables` appear only on the Course Lens. Two ways to add one:

- **From GitHub (no code):** **Actions → Add ETF → Run workflow**, then type the ticker and optionally a benchmark (default SPY) and a category. The workflow checks that Yahoo Finance has data for it, fills in the fund's name, commits the change to `main` and republishes the site.
- **By hand:** add a line to `etfs.json`, or run `node scripts/add-etf.js JEPI SPY "Income"` locally.

Small and new funds work. A fund with less than 2 years of history gets a beta from all its weekly data, marked "short sample", as long as it has at least 52 weeks. Under a year it gets none.

## Publishing (GitHub Pages)

`.github/workflows/pages.yml` runs the tests and builds a static copy of the site with `npm run build`. The build fetches prices and writes JSON snapshots for every window and every ETF into `dist/`, then deploys it to GitHub Pages. It runs:

- on every push to `main`
- every 15 minutes during US market hours, plus once after the close
- on demand: **Actions → Publish dashboard → Run workflow**

**One-time setup:**
1. Go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
2. Go to **Settings → Environments → github-pages → Deployment branches** and make sure `main` is allowed.

GitHub can delay scheduled runs at busy times. It also pauses them after 60 days without commits; re-enable them from the Actions tab. The published page can only show the ETFs in `etfs.json`, because fetching other tickers needs the local server. Use the **Add ETF** workflow to add more.

## Configuration

- **Watchlist and benchmarks:** `etfs.json`. Any Yahoo Finance symbol works. Market proxies, rates and thresholds are in `src/config.js`.
- **`PORT`:** defaults to 3000.
- **`DATA_SOURCE`:** `live` (the default) or `demo`. In live mode, any symbol Yahoo can't serve falls back to synthetic data. When that happens, the header pill reads **Demo data** or **Partly demo data**, so fake numbers are never shown as live ones.

## Layout

```
etfs.json          Watchlist and Course Lens comparables
server.js          HTTP server: static files, GET /api/dashboard?range=1Y&add=TSLA:QQQ,
                   GET /api/etf/QQQ?benchmark=SPY, GET /api/lens
scripts/build-site.js  Static build for GitHub Pages (dist/)
scripts/add-etf.js     Validates a ticker on Yahoo and adds it to etfs.json
src/data.js        Yahoo Finance fetch (prices, dividends, volume), caching, demo generator
src/metrics.js     Return / risk statistics (pure functions)
src/course.js      FIN 302 / FIN 361 formulas (CAPM, DDM, unlevering, portfolio algebra)
src/lens.js        Course statistics per fund and the Course Lens payload
src/scoring.js     Benchmark tests + composite verdict
src/analysis.js    Builds the dashboard and ETF payloads
public/            Front end (vanilla JS, hand-drawn SVG charts); lens.js is the Course Lens
test/              node:test suites
```

*An analytical tool, not investment advice.*
