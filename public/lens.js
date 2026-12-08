// Course Lens — the dashboard read through ASU FIN 302 / FIN 361.
// Renders the cross-fund page (#/lens) and the "course view" section of each
// ETF page. Shared helpers (formatting, SVG, tooltip, storage) come from
// app.js through `ctx` so both files draw charts the same way.

export const DEFAULT_MRP = 0.05; // the market risk premium in the lectures' examples

// ------------------------------------------------------------ course notes
// Each 📘 button opens one of these: formula, plain explanation, lecture.
export const NOTES = {
  beta: {
    title: 'Beta (systematic risk)',
    formula: 'β = Cov(Rᵢ, R_M) / Var(R_M) = Corr × SDᵢ / SD_M',
    body: 'How much the fund moves with the market. Estimated as the slope of a regression of the fund’s weekly excess returns on the market’s over two years. The monthly five-year estimate is shown for comparison. The two differ more when a fund has little history or trades thinly.',
    ref: 'FIN 361 L10 · Estimating beta · FIN 302 L5',
  },
  alpha: {
    title: 'Alpha (Jensen’s alpha)',
    formula: '(Rᵢ − r_f) = α + β(R_M − r_f) + ε',
    body: 'The intercept of the beta regression, annualised. Positive alpha means the fund did better than CAPM predicts for its beta. On the SML chart it is the vertical distance between the fund and the line.',
    ref: 'FIN 361 L10 · Alpha: distance above / below the SML',
  },
  sml: {
    title: 'Security Market Line',
    formula: 'E[Rᵢ] = r_f + βᵢ (E[R_M] − r_f)',
    body: 'The line uses the market’s actual average return and the average T-bill rate over the same two years. The market sits exactly on it. A fund above the line earned more than its beta required (positive alpha). A fund below earned less.',
    ref: 'FIN 302 L5 · FIN 361 L10',
  },
  r2: {
    title: 'R² and diversifiable risk',
    formula: 'SD² = (β·SD_M)² + SD_ε²   ·   R² = Corr²',
    body: 'R² is the share of a fund’s variance explained by the market. The rest, 1 − R², is idiosyncratic risk that diversification removes, so investors are not paid for bearing it.',
    ref: 'FIN 302 L5 · Systematic vs idiosyncratic risk',
  },
  pricedRisk: {
    title: 'Only market risk is priced',
    formula: 'Total risk → volatility   ·   Market risk → beta',
    body: 'The Wal-Mart vs J&J example: Wal-Mart was more volatile, but J&J had the higher beta and so the higher cost of capital. Volatility you can diversify away earns no premium.',
    ref: 'FIN 361 L10 · In-class example',
  },
  costOfCapital: {
    title: 'Cost of capital (CAPM)',
    formula: 'r = r_f + β × MRP',
    body: 'The return investors require for this much market risk. Used with a pure-play fund, it is the discount rate for a project in that industry: “the cost of capital of any investment opportunity equals the expected return of available investments with the same beta.”',
    ref: 'FIN 361 L10 · The equity cost of capital',
  },
  comparable: {
    title: 'Pure-play comparables and unlevering',
    formula: 'β_A = E/(D+E)·β_E + D/(D+E)·β_D',
    body: 'A sector ETF holds levered companies, so its beta is an equity beta. To price an unlevered (all-equity) project, unlever it with the sector’s debt ratio. Debt betas are near 0 for investment-grade debt (“A and above < 0.05”).',
    ref: 'FIN 361 L10 · A project’s cost of capital',
  },
  mrp: {
    title: 'Market risk premium',
    formula: 'MRP = E[R_M] − r_f',
    body: 'Practitioners estimate it from the historical average excess return of the market over Treasuries. The lecture examples use 5%. The figure from the data here covers only ~10 years and is pushed up by a strong decade, which is why the slider defaults to 5%.',
    ref: 'FIN 361 L10 · The market risk premium',
  },
  rfLong: {
    title: 'Risk-free rate for cost of capital',
    formula: 'r_f = 10-year Treasury yield',
    body: '“Surveys suggest most practitioners use 10- to 30-year treasuries” for cost of capital. Sharpe ratios and alpha use the 13-week T-bill, which matches the short holding periods they measure.',
    ref: 'FIN 361 L10 · Determining the risk-free rate',
  },
  ddm: {
    title: 'Dividend discount model',
    formula: 'P₀ = Div₁ / (r_E − g)   ⇒   r_E = Div₁/P₀ + g',
    body: 'Rearranged, a price and a growth forecast imply a cost of equity. The historical g is the trailing-12-month dividend’s growth over five years. The lecture warns the model is “highly inaccurate for an individual firm, but more reasonable at market level”, which suits broad ETFs.',
    ref: 'FIN 361 L10 · Cost of equity using DCF · FIN 302 L7',
  },
  impliedG: {
    title: 'Growth priced in',
    formula: 'g = (r_E − D₀/P₀) / (1 + D₀/P₀)',
    body: 'The dividend growth rate that makes the DDM agree with the CAPM cost of equity. If it is well above the fund’s historical dividend growth, the price is assuming faster growth than the dividends have delivered.',
    ref: 'FIN 361 L10 · FIN 302 L7',
  },
  arithGeo: {
    title: 'Arithmetic vs geometric average',
    formula: 'Geometric: [(1+r₁)…(1+r_T)]^(1/T) − 1   ·   Arithmetic: Σr/T',
    body: '“If you need to evaluate returns in the past, use compound returns or the geometric average … If you want to know what investors should expect in the future, calculate a simple arithmetic average.” The gap between them (volatility drag) grows with volatility, roughly σ²/2.',
    ref: 'FIN 361 L8 · General rule',
  },
  range95: {
    title: '95% range',
    formula: 'mean ± 2 × volatility',
    body: 'With normally distributed returns, the realised return lands in this range 95% of the time. The lecture’s S&P example: 8.7% ± 2 × 19.5% gives −30% to +48%.',
    ref: 'FIN 361 L8 · What does volatility mean?',
  },
  tails: {
    title: 'Skewness and kurtosis',
    formula: 'Skew = E[(R−μ)³]/σ³   ·   Excess kurtosis = E[(R−μ)⁴]/σ⁴ − 3',
    body: 'Negative skew means losses are larger than gains of the same frequency. Positive excess kurtosis (fat tails) means extreme months happen more often than a normal distribution predicts, so the ±2σ range understates the risk.',
    ref: 'FIN 361 L8 · Other risk measures',
  },
  correlation: {
    title: 'Correlation and diversification',
    formula: 'Var(R_P) = Σᵢ Σⱼ wᵢ wⱼ σᵢ σⱼ ρᵢⱼ',
    body: 'Portfolio risk depends on how assets move together. The lower the correlation, the more of each fund’s risk cancels out. Weekly returns over the last two years.',
    ref: 'FIN 302 L5 · FIN 361 portfolio algebra',
  },
  portfolio: {
    title: 'Portfolio algebra',
    formula: 'β_P = Σ wᵢ βᵢ   ·   σ_P = √(Σ Σ wᵢ wⱼ σᵢ σⱼ ρᵢⱼ)   ·   E[R_P] = Σ wᵢ E[Rᵢ]',
    body: 'Weights come from the market value of each holding. Cash is the risk-free asset (β = 0, σ = 0, earns the T-bill rate). Expected returns are CAPM: 10-year rate + β × MRP.',
    ref: 'FIN 361 final review · CAPM, portfolio algebra',
  },
  divBenefit: {
    title: 'Diversification benefit',
    formula: 'Σ wᵢ σᵢ − σ_P',
    body: 'How much less volatile the portfolio is than the weighted average of its holdings. That gap is idiosyncratic risk cancelling out. In dollars: the drop in a typical one-standard-deviation year.',
    ref: 'FIN 302 L5 · Diversification',
  },
  riskShare: {
    title: 'Share of portfolio risk',
    formula: 'wᵢ · Cov(Rᵢ, R_P) / Var(R_P)',
    body: 'Each holding’s contribution to total portfolio variance; the column sums to 100%. A position can be a small share of value but a large share of risk if it is volatile and correlated with the rest.',
    ref: 'FIN 302 L5 · Beta as contribution to portfolio risk',
  },
  shortSample: {
    title: 'Short-sample estimate',
    formula: 'Needs 104 weekly returns; has fewer',
    body: 'L10 estimates beta from two years of weekly (or five of monthly) returns. This fund is younger, so its beta uses all the weekly history it has (at least a year). Treat it as a rougher estimate.',
    ref: 'FIN 361 L10 · Beta estimation',
  },
  thin: {
    title: 'Thinly traded',
    formula: 'Average daily dollar volume < $1M',
    body: 'When a fund trades rarely, its price often doesn’t change from one day to the next. Those flat days make it look less volatile and less tied to the market than it is, so its beta is probably too low.',
    ref: 'Estimation caveat',
  },
};

export const noteBtn = (key) => `<button class="note-btn" type="button" data-note="${key}" aria-label="Course note: ${NOTES[key].title}" title="Course note">📘</button>`;

let openNote = null;
function closeNote() { openNote?.remove(); openNote = null; }
export function installNotes(esc) {
  document.addEventListener('click', (ev) => {
    const btn = ev.target.closest('.note-btn');
    if (!btn) { if (!ev.target.closest('.note-pop')) closeNote(); return; }
    ev.preventDefault();
    ev.stopPropagation();
    const same = openNote?.dataset.for === btn.dataset.note && openNote.anchor === btn;
    closeNote();
    if (same) return;
    const n = NOTES[btn.dataset.note];
    const pop = document.createElement('div');
    pop.className = 'note-pop';
    pop.setAttribute('role', 'dialog');
    pop.dataset.for = btn.dataset.note;
    pop.anchor = btn;
    pop.innerHTML = `<div class="note-title">${esc(n.title)}</div><div class="note-formula">${esc(n.formula)}</div>
      <p>${esc(n.body)}</p><div class="note-ref">${esc(n.ref)}</div>`;
    document.body.append(pop);
    const r = btn.getBoundingClientRect();
    const w = pop.offsetWidth;
    pop.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + scrollX}px`;
    pop.style.top = `${r.bottom + 6 + scrollY}px`;
    openNote = pop;
  });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') closeNote(); });
  addEventListener('hashchange', closeNote);
}

// ------------------------------------------------------------ settings
export function lensSettings(store) {
  const mrp = store.get('mrp', DEFAULT_MRP);
  return {
    mrp: Number.isFinite(mrp) && mrp > 0 && mrp < 0.2 ? mrp : DEFAULT_MRP,
    market: store.get('lensMarket', 'SPY'),
  };
}

// Holdings: { shares: { SYM: n }, cash: $ }, saved only in this browser.
export function loadHoldings(store) {
  const h = store.get('holdings', null);
  return { shares: h?.shares && typeof h.shares === 'object' ? h.shares : {}, cash: Number(h?.cash) || 0 };
}

export function encodeHoldings(h) {
  const parts = Object.entries(h.shares).filter(([, n]) => n > 0).map(([s, n]) => `${s}:${n}`);
  if (h.cash > 0) parts.push(`cash:${h.cash}`);
  return parts.join(',');
}
export function decodeHoldings(text) {
  const out = { shares: {}, cash: 0 };
  for (const part of text.split(',')) {
    const [k, v] = part.split(':');
    const n = Number(v);
    if (!k || !Number.isFinite(n) || n < 0) continue;
    if (k.toLowerCase() === 'cash') out.cash = n;
    else if (/^[A-Z0-9^.=-]{1,12}$/.test(k)) out.shares[k] = n;
  }
  return out;
}

// ------------------------------------------------------------ math
const capm = (rf, beta, mrp) => rf + beta * mrp;
const impliedG = (d0, p0, rE) => (rE - d0 / p0) / (1 + d0 / p0);
const fit = (f, market) => f.byMarket[market]?.weekly2y || null;
// Watchlist funds have their own page; comparables appear only here.
const rowAttr = (f, esc, extra = '') => (f.group === 'watchlist'
  ? `data-symbol="${esc(f.symbol)}" class="${extra}"` : `class="static ${extra}"`);

function portfolio(lens, holdings, market, mrp) {
  const rows = lens.funds.map((f, i) => {
    const shares = Number(holdings.shares[f.symbol]) || 0;
    return { f, i, shares, value: shares * f.price, beta: fit(f, market)?.beta ?? null };
  });
  const cash = Math.max(0, holdings.cash || 0);
  const invested = rows.reduce((a, r) => a + r.value, 0);
  const total = invested + cash;
  if (!(total > 0)) return { rows, total: 0, cash };
  const held = rows.filter((r) => r.value > 0);
  const w = (r) => r.value / total;
  const corr = lens.correlation.matrix;
  // Variance and each holding's covariance with the portfolio (cash adds 0).
  let variance = 0;
  const covP = new Map();
  for (const a of held) {
    let c = 0;
    for (const b of held) c += w(b) * a.f.volatility * b.f.volatility * (a.i === b.i ? 1 : corr[a.i][b.i]);
    covP.set(a.i, c);
    variance += w(a) * c;
  }
  const sd = Math.sqrt(Math.max(0, variance));
  const weightedVol = held.reduce((acc, r) => acc + w(r) * r.f.volatility, 0);
  const missingBeta = held.filter((r) => r.beta == null).map((r) => r.f.symbol);
  const beta = held.reduce((acc, r) => acc + w(r) * (r.beta ?? 0), 0);
  const rf10 = lens.riskFree.tenYear;
  const er = held.reduce((acc, r) => acc + w(r) * capm(rf10, r.beta ?? 0, mrp), 0) + (cash / total) * lens.riskFree.tbill;
  for (const r of rows) {
    r.weight = w(r);
    r.riskShare = r.value > 0 && variance > 0 ? (w(r) * covP.get(r.i)) / variance : 0;
    r.er = r.beta == null ? null : capm(rf10, r.beta, mrp);
  }
  return { rows, total, cash, invested, beta, sd, weightedVol, benefit: weightedVol - sd, er, missingBeta, cashWeight: cash / total };
}

// The lecture's Wal-Mart vs J&J contrast, found in the current data: a fund
// that is more volatile yet has the lower beta (and cost of capital).
function pricedRiskPair(lens, market) {
  let best = null;
  for (const a of lens.funds) {
    for (const b of lens.funds) {
      const fa = fit(a, market); const fb = fit(b, market);
      if (!fa || !fb || a === b) continue;
      if (a.volatility > b.volatility * 1.15 && fa.beta < fb.beta - 0.2) {
        const s = (a.volatility / b.volatility) * (fb.beta - fa.beta);
        if (!best || s > best.s) best = { a, b, s };
      }
    }
  }
  return best;
}

// ------------------------------------------------------------ the lens page
export function renderLensPage(view, lens, ctx) {
  const { esc, fmtPct, fmtNum, store } = ctx;
  if (!lens) { view.innerHTML = '<div class="placeholder"></div>'; return; }
  if (lens.error) { view.innerHTML = `<div class="panel empty"><h2>Couldn’t load the Course Lens</h2><p class="muted">${esc(lens.error)}</p></div>`; return; }
  const settings = lensSettings(store);
  if (!lens.markets.includes(settings.market)) settings.market = lens.markets[0];
  const { market } = settings;
  const hist = lens.historicalMrp[market];
  document.title = 'Course Lens · ETF Pulse';

  view.innerHTML = `
    <section class="etf-hero lens-hero">
      <div class="etf-id">
        <div class="eyebrow">ASU FIN 302 · FIN 361</div>
        <h2 class="etf-title">Course Lens <span>ETFs through CAPM, cost of capital and portfolio algebra</span></h2>
      </div>
    </section>

    <div class="panel lens-inputs">
      <div class="input-group">
        <div class="k">Market portfolio ${noteBtn('beta')}</div>
        <div class="segmented" id="lens-market" role="radiogroup" aria-label="Market proxy">
          ${lens.markets.map((m) => `<button role="radio" aria-checked="${m === market}" data-market="${m}">${m}</button>`).join('')}
        </div>
      </div>
      <div class="input-group grow">
        <div class="k">Market risk premium ${noteBtn('mrp')}</div>
        <div class="slider-row">
          <input type="range" id="mrp" min="0.02" max="0.16" step="0.0025" value="${settings.mrp}" aria-label="Market risk premium">
          <strong class="num" id="mrp-value">${fmtPct(settings.mrp, 2, false)}</strong>
          <button class="link-btn" id="mrp-reset" type="button">Course 5%</button>
          ${hist?.value != null ? `<button class="link-btn" id="mrp-hist" type="button" title="Average monthly excess return of ${esc(market)} over T-bills since ${esc(hist.from)}, annualised">Historical ${fmtPct(hist.value, 1, false)} (${Math.round(hist.years)} yrs)</button>` : ''}
        </div>
      </div>
      <div class="input-group">
        <div class="k">Risk-free ${noteBtn('rfLong')}</div>
        <div class="rates"><span>10-yr <strong class="num">${fmtPct(lens.riskFree.tenYear, 2, false)}</strong></span>
          <span class="muted">T-bill ${fmtPct(lens.riskFree.tbill, 2, false)}</span></div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-head"><div><h3>Security Market Line ${noteBtn('sml')}</h3>
        <p class="muted">Average annual return vs beta to ${esc(market)}, weekly returns over the last two years. Distance from the line is alpha ${noteBtn('alpha')}</p></div>
        <div class="legend"><span class="key"><i class="dot-key" style="background:var(--series-1)"></i>Watchlist</span>
          <span class="key"><i class="dot-key" style="background:var(--series-3)"></i>Sector comparables</span>
          <span class="key"><i class="dot-key hollow"></i>Short sample</span></div></div>
      <svg class="chart" id="sml-chart" role="img" aria-label="Security market line"></svg>
      <div id="sml-table"></div>
    </div>

    <div class="panel">
      <div class="panel-head"><div><h3>Total risk vs market risk ${noteBtn('r2')}</h3>
        <p class="muted">Volatility splits into a market part (priced) and a diversifiable part (not priced)</p></div></div>
      <div id="priced-callout"></div>
      <div id="risk-table"></div>
    </div>

    <div class="panel">
      <div class="panel-head"><div><h3>Cost of capital ${noteBtn('costOfCapital')}</h3>
        <p class="muted">r = 10-yr Treasury + β × MRP. A sector fund is a pure-play comparable for a project in that industry</p></div></div>
      <div id="coc-table"></div>
      <div class="unlever">
        <div class="unlever-head"><strong>Unlever a comparable</strong> ${noteBtn('comparable')}</div>
        <div class="unlever-inputs">
          <label>Comparable <select id="ul-fund">${lens.funds.filter((f) => fit(f, market)).map((f) =>
            `<option value="${esc(f.symbol)}"${f.symbol === store.get('ulFund', 'XLK') ? ' selected' : ''}>${esc(f.symbol)} · ${esc(f.category)}</option>`).join('')}</select></label>
          <label>Debt / (Debt + Equity) <span class="input-suffix"><input id="ul-dv" type="number" min="0" max="95" step="1" value="${store.get('ulDv', 20)}">%</span></label>
          <label>Debt beta β<sub>D</sub> <input id="ul-bd" type="number" min="0" max="1" step="0.01" value="${store.get('ulBd', 0)}"></label>
        </div>
        <div id="ul-out" class="unlever-out"></div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-head"><div><h3>Implied cost of equity ${noteBtn('ddm')}</h3>
        <p class="muted">The dividend discount model, backed out from each fund’s price and dividends, against CAPM</p></div></div>
      <div id="ddm-table"></div>
    </div>

    <div class="panel">
      <div class="panel-head"><div><h3>Correlation matrix ${noteBtn('correlation')}</h3>
        <p class="muted">Weekly returns over the last two years. Blue moves together, red moves opposite</p></div></div>
      <div id="corr-table"></div>
    </div>

    <div class="panel" id="holdings-panel">
      <div class="panel-head"><div><h3>Your holdings ${noteBtn('portfolio')}</h3>
        <p class="muted">Enter the shares you own. Saved only in this browser; nothing is sent anywhere</p></div>
        <div class="holdings-actions">
          <button class="link-btn" id="h-export" type="button">Export link</button>
          <button class="link-btn" id="h-clear" type="button">Clear</button>
        </div></div>
      <div id="h-summary" class="summary h-summary"></div>
      <div id="h-table"></div>
      <p class="muted small" id="h-note"></p>
    </div>

    <p class="muted small footnote">Course references: FIN 302 L5–L7, L9 and FIN 361 L7, L8, L10, final review. Returns include dividends. This is an analytical tool, not investment advice.</p>`;

  const h = { lens, ctx, settings, holdings: loadHoldings(store) };
  drawSml(h);
  renderHoldingsTable(h);
  renderDependent(h);
  renderCorrelation(h);
  wireLens(view, h);
}

// Everything that changes with the MRP slider.
function renderDependent(h) {
  renderRiskTable(h);
  renderCostTable(h);
  renderUnlever(h);
  renderDdm(h);
  renderHoldings(h);
}

function wireLens(view, h) {
  const { store, rerender } = h.ctx;
  view.querySelector('#lens-market').addEventListener('click', (ev) => {
    const m = ev.target.closest('button')?.dataset.market;
    if (!m || m === h.settings.market) return;
    store.set('lensMarket', m);
    rerender();
  });
  const slider = view.querySelector('#mrp');
  const setMrp = (v) => {
    h.settings.mrp = v;
    slider.value = v;
    view.querySelector('#mrp-value').textContent = h.ctx.fmtPct(v, 2, false);
    store.set('mrp', v);
    renderDependent(h);
  };
  slider.addEventListener('input', () => setMrp(Number(slider.value)));
  view.querySelector('#mrp-reset').addEventListener('click', () => setMrp(DEFAULT_MRP));
  view.querySelector('#mrp-hist')?.addEventListener('click', () => setMrp(Math.min(0.16, Math.max(0.02, h.lens.historicalMrp[h.settings.market].value))));

  for (const id of ['ul-fund', 'ul-dv', 'ul-bd']) {
    view.querySelector(`#${id}`).addEventListener('input', () => {
      store.set('ulFund', view.querySelector('#ul-fund').value);
      store.set('ulDv', Number(view.querySelector('#ul-dv').value) || 0);
      store.set('ulBd', Number(view.querySelector('#ul-bd').value) || 0);
      renderUnlever(h);
    });
  }

  view.querySelector('#h-table').addEventListener('input', (ev) => {
    const input = ev.target.closest('input[data-hold]');
    if (!input) return;
    const v = Math.max(0, Number(input.value) || 0);
    if (input.dataset.hold === 'cash') h.holdings.cash = v;
    else if (v > 0) h.holdings.shares[input.dataset.hold] = v;
    else delete h.holdings.shares[input.dataset.hold];
    store.set('holdings', h.holdings);
    renderHoldings(h);
  });
  view.querySelector('#h-clear').addEventListener('click', () => {
    if (!confirm('Clear all holdings saved in this browser?')) return;
    h.holdings = { shares: {}, cash: 0 };
    store.set('holdings', h.holdings);
    renderHoldingsTable(h);
    renderHoldings(h);
  });
  view.querySelector('#h-export').addEventListener('click', async (ev) => {
    const code = encodeHoldings(h.holdings);
    if (!code) { ev.target.textContent = 'Nothing to export'; return; }
    const url = `${location.origin}${location.pathname}#/lens?h=${encodeURIComponent(code)}`;
    try {
      await navigator.clipboard.writeText(url);
      ev.target.textContent = 'Link copied';
    } catch {
      prompt('Copy this link. Anyone who opens it sees these holdings:', url);
    }
    setTimeout(() => { ev.target.textContent = 'Export link'; }, 2500);
  });
}

// ------------------------------------------------------------ SML
function drawSml(h) {
  const { lens, ctx, settings } = h;
  const { el, chartFrame, yAxis, niceTicks, fmtPct, fmtNum, esc, showTooltip, hideTooltip } = ctx;
  const svg = document.getElementById('sml-chart');
  const ms = lens.marketStats[settings.market];
  const pts = lens.funds.map((f) => ({ f, s: fit(f, settings.market) })).filter((p) => p.s);
  const line = (b) => ms.riskFree + b * (ms.marketArithmetic - ms.riskFree);

  const height = 360;
  const m = { top: 14, right: 18, bottom: 36, left: 56 };
  const { width, iw, ih } = chartFrame(svg, height, m);
  const betas = pts.map((p) => p.s.beta);
  let x0 = Math.min(-0.1, ...betas) - 0.1;
  let x1 = Math.max(1.6, ...betas) + 0.15;
  const ys = pts.map((p) => p.s.arithmetic).concat([line(x0), line(x1), ms.riskFree]);
  let y0 = Math.min(...ys); let y1 = Math.max(...ys);
  const py = (y1 - y0) * 0.08 || 0.02; y0 -= py; y1 += py;
  const X = (b) => m.left + ((b - x0) / (x1 - x0)) * iw;
  const Y = (v) => m.top + (1 - (v - y0) / (y1 - y0)) * ih;

  yAxis(svg, { min: y0, max: y1, y: Y, m, iw, fmt: (v) => `${Math.round(v * 100)}%`, baseline: 0 });
  for (const t of niceTicks(x0, x1, width < 500 ? 4 : 7)) {
    svg.append(el('line', { class: Math.abs(t) < 1e-9 ? 'baseline' : 'grid-line', x1: X(t), x2: X(t), y1: m.top, y2: m.top + ih, opacity: 0.6 }));
    const label = el('text', { x: X(t), y: height - 18, 'text-anchor': 'middle' });
    label.textContent = fmtNum(t, 1);
    svg.append(label);
  }
  const xl = el('text', { x: m.left + iw, y: height - 3, 'text-anchor': 'end' });
  xl.textContent = `Beta (β) to ${settings.market}`;
  svg.append(xl);

  // The SML itself.
  svg.append(el('line', { x1: X(x0), y1: Y(line(x0)), x2: X(x1), y2: Y(line(x1)), class: 'sml-line' }));
  const ll = el('text', { x: X(x1) - 4, y: Y(line(x1)) - 8, 'text-anchor': 'end', class: 'end-label' });
  ll.textContent = 'SML';
  svg.append(ll);

  // Alpha stems, then points, then labels (labels nudged apart vertically).
  for (const { s } of pts) {
    svg.append(el('line', { x1: X(s.beta), x2: X(s.beta), y1: Y(line(s.beta)), y2: Y(s.arithmetic), class: `alpha-stem ${s.alpha >= 0 ? 'pos' : 'neg'}` }));
  }
  // Anchors: risk-free (β = 0) and the market (β = 1).
  for (const [b, v, name] of [[0, ms.riskFree, 'r_f'], [1, ms.marketArithmetic, 'M']]) {
    svg.append(el('rect', { x: X(b) - 4, y: Y(v) - 4, width: 8, height: 8, class: 'anchor', transform: `rotate(45 ${X(b)} ${Y(v)})` }));
    const t = el('text', { x: X(b) + 8, y: Y(v) + 14, class: 'anchor-label' });
    t.textContent = name;
    svg.append(t);
  }
  const labels = [];
  for (const { f, s } of pts) {
    const color = f.group === 'comparable' ? 'var(--series-3)' : 'var(--series-1)';
    svg.append(el('circle', {
      cx: X(s.beta), cy: Y(s.arithmetic), r: 5.5,
      fill: s.shortSample ? 'var(--surface)' : color, stroke: color, 'stroke-width': 2,
    }));
    labels.push({ x: X(s.beta) + 8, y: Y(s.arithmetic) + 4, text: `${f.symbol}${f.listing.thin ? ' ⚠' : ''}` });
  }
  labels.sort((a, b) => a.y - b.y);
  for (let i = 1; i < labels.length; i++) {
    const prev = labels.slice(0, i).reverse().find((l) => Math.abs(l.x - labels[i].x) < 44);
    if (prev && labels[i].y - prev.y < 12) labels[i].y = prev.y + 12;
  }
  for (const l of labels) {
    const t = el('text', { x: l.x, y: l.y, class: 'point-label' });
    t.textContent = l.text;
    svg.append(t);
  }

  // Hover: nearest point.
  const hit = el('rect', { x: m.left, y: m.top, width: iw, height: ih, fill: 'transparent' });
  svg.append(hit);
  const onMove = (ev) => {
    const r = svg.getBoundingClientRect();
    const px = ((ev.clientX - r.left) / r.width) * width;
    const pyy = ((ev.clientY - r.top) / r.height) * height;
    let best = null; let bd = 24 ** 2;
    for (const p of pts) {
      const d = (X(p.s.beta) - px) ** 2 + (Y(p.s.arithmetic) - pyy) ** 2;
      if (d < bd) { bd = d; best = p; }
    }
    if (!best) return hideTooltip();
    const { f, s } = best;
    showTooltip(ev.clientX, ev.clientY, `<div class="t-date">${esc(f.symbol)} · ${esc(f.category)}</div>
      <div class="t-row"><span>Beta</span><strong>${fmtNum(s.beta)}</strong></div>
      <div class="t-row"><span>Avg return</span><strong>${fmtPct(s.arithmetic)}</strong></div>
      <div class="t-row"><span>SML requires</span><strong>${fmtPct(line(s.beta))}</strong></div>
      <div class="t-row"><span>Alpha</span><strong>${fmtPct(s.alpha)}</strong></div>
      <div class="t-row"><span>R²</span><strong>${fmtNum(s.r2)}</strong></div>
      ${s.shortSample ? `<div class="t-row"><span>Short sample</span><strong>${s.n} wks</strong></div>` : ''}`);
  };
  hit.addEventListener('pointermove', onMove);
  hit.addEventListener('pointerdown', onMove);
  hit.addEventListener('pointerleave', hideTooltip);

  const rows = pts.slice().sort((a, b) => b.s.alpha - a.s.alpha);
  document.getElementById('sml-table').innerHTML = `<details class="more-table"><summary>Show the numbers</summary>
    <div class="scroll-x"><table class="data">
    <thead><tr><th>ETF</th><th>Beta</th><th>Avg return</th><th>SML requires</th><th>Alpha</th><th>R²</th><th>Weeks</th></tr></thead>
    <tbody>${rows.map(({ f, s }) => `<tr ${rowAttr(f, esc)}><td><strong>${esc(f.symbol)}</strong> ${f.listing.thin ? noteBtn('thin') : ''}${s.shortSample ? noteBtn('shortSample') : ''}</td>
      <td>${fmtNum(s.beta)}</td><td>${ctx.pctCell(s.arithmetic)}</td><td>${fmtPct(line(s.beta))}</td><td>${ctx.pctCell(s.alpha)}</td><td>${fmtNum(s.r2)}</td><td>${s.n}</td></tr>`).join('')}
    </tbody></table></div>
    <p class="muted small">Line: r<sub>f</sub> ${fmtPct(ms.riskFree, 2, false)} (average T-bill) + β × ${fmtPct(ms.marketArithmetic - ms.riskFree, 1, false)} (${esc(settings.market)}’s average excess return over the same two years).</p></details>`;
}

// ------------------------------------------------------------ risk split
function renderRiskTable(h) {
  const { lens, ctx, settings } = h;
  const { esc, fmtPct, fmtNum } = ctx;
  const rows = lens.funds.map((f) => ({ f, s: fit(f, settings.market) })).filter((r) => r.s)
    .sort((a, b) => a.s.r2 - b.s.r2);
  const pair = pricedRiskPair(lens, settings.market);
  const coc = (s) => capm(lens.riskFree.tenYear, s.beta, settings.mrp);
  if (pair) {
    const fa = fit(pair.a, settings.market); const fb = fit(pair.b, settings.market);
    document.getElementById('priced-callout').innerHTML = `<div class="callout">${noteBtn('pricedRisk')}
      <div><strong>${esc(pair.a.symbol)} is more volatile than ${esc(pair.b.symbol)}</strong> (${fmtPct(pair.a.volatility, 1, false)} vs ${fmtPct(pair.b.volatility, 1, false)}),
      but has the lower beta (${fmtNum(fa.beta)} vs ${fmtNum(fb.beta)}), so its cost of capital is lower: <strong>${fmtPct(coc(fa), 1, false)} vs ${fmtPct(coc(fb), 1, false)}</strong>.
      The same lesson as Wal-Mart vs J&J: only market risk is priced.</div></div>`;
  }
  document.getElementById('risk-table').innerHTML = `<div class="scroll-x"><table class="data">
    <thead><tr><th>ETF</th><th>Volatility</th><th>Beta</th><th>R²</th><th>Market risk (β·σ<sub>M</sub>)</th><th>Diversifiable</th><th style="text-align:left;min-width:160px">Diversifiable share</th></tr></thead>
    <tbody>${rows.map(({ f, s }) => {
      const sys = Math.sqrt(Math.max(0, s.r2)) * s.volatility;
      const idio = Math.sqrt(Math.max(0, 1 - s.r2)) * s.volatility;
      return `<tr ${rowAttr(f, esc)}><td><strong>${esc(f.symbol)}</strong> <span class="muted small">${esc(f.category)}</span></td>
        <td>${fmtPct(s.volatility, 1, false)}</td><td>${fmtNum(s.beta)}</td><td>${fmtNum(s.r2)}</td>
        <td>${fmtPct(sys, 1, false)}</td><td>${fmtPct(idio, 1, false)}</td>
        <td style="text-align:left"><div class="share-bar" title="${fmtPct(1 - s.r2, 0, false)} of variance is diversifiable"><i style="width:${Math.round((1 - s.r2) * 100)}%"></i><span>${fmtPct(1 - s.r2, 0, false)}</span></div></td></tr>`;
    }).join('')}</tbody></table></div>
    <p class="muted small">Variance shares: R² is explained by the market; 1 − R² is idiosyncratic. Weekly returns, two years.</p>`;
}

// ------------------------------------------------------------ cost of capital
function renderCostTable(h) {
  const { lens, ctx, settings } = h;
  const { esc, fmtPct, fmtNum } = ctx;
  const rf = lens.riskFree.tenYear;
  const rows = lens.funds.map((f) => ({ f, s: fit(f, settings.market), mo: f.byMarket[settings.market]?.monthly5y }))
    .filter((r) => r.s).sort((a, b) => b.s.beta - a.s.beta);
  document.getElementById('coc-table').innerHTML = `<div class="scroll-x"><table class="data">
    <thead><tr><th>ETF</th><th>Beta · weekly 2Y</th><th>Beta · monthly 5Y</th><th>Cost of capital</th><th style="text-align:left">Use as</th></tr></thead>
    <tbody>${rows.map(({ f, s, mo }) => `<tr ${rowAttr(f, esc, f.group === 'comparable' ? 'comparable' : '')}>
      <td><strong>${esc(f.symbol)}</strong> ${s.shortSample ? noteBtn('shortSample') : ''}${f.listing.thin ? noteBtn('thin') : ''}</td>
      <td>${fmtNum(s.beta)}</td><td>${mo ? fmtNum(mo.beta) : '<span class="muted">needs 5Y</span>'}</td>
      <td><strong>${fmtPct(capm(rf, s.beta, settings.mrp), 1, false)}</strong></td>
      <td class="wrap">${esc(f.category.startsWith('Sector') ? `Discount rate for a ${f.category.replace('Sector: ', '').toLowerCase()} project` : f.category)}</td></tr>`).join('')}
    </tbody></table></div>
    <p class="muted small">${fmtPct(rf, 2, false)} + β × ${fmtPct(settings.mrp, 2, false)}. These are equity (levered) costs of capital; unlever below for an all-equity project.</p>`;
}

function renderUnlever(h) {
  const { lens, ctx, settings } = h;
  const { fmtPct, fmtNum, esc } = ctx;
  const sym = document.getElementById('ul-fund').value;
  const f = lens.funds.find((x) => x.symbol === sym);
  const s = f && fit(f, settings.market);
  if (!s) return;
  const dv = Math.min(0.95, Math.max(0, (Number(document.getElementById('ul-dv').value) || 0) / 100));
  const bd = Math.max(0, Number(document.getElementById('ul-bd').value) || 0);
  const bA = (1 - dv) * s.beta + dv * bd;
  const rf = lens.riskFree.tenYear;
  document.getElementById('ul-out').innerHTML = `
    <div class="mini"><div class="k">Equity beta β<sub>E</sub></div><div class="v num">${fmtNum(s.beta)}</div></div>
    <div class="mini"><div class="k">Asset beta β<sub>A</sub></div><div class="v num">${fmtNum(bA)}</div></div>
    <div class="mini"><div class="k">r<sub>E</sub> (levered)</div><div class="v num">${fmtPct(capm(rf, s.beta, settings.mrp), 1, false)}</div></div>
    <div class="mini"><div class="k">r<sub>A</sub> (project, all equity)</div><div class="v num">${fmtPct(capm(rf, bA, settings.mrp), 1, false)}</div></div>
    <p class="muted small formula">β<sub>A</sub> = ${fmtPct(1 - dv, 0, false)} × ${fmtNum(s.beta)} + ${fmtPct(dv, 0, false)} × ${fmtNum(bd)} = ${fmtNum(bA)} · r<sub>A</sub> = ${fmtPct(rf, 2, false)} + ${fmtNum(bA)} × ${fmtPct(settings.mrp, 2, false)}. Enter the debt ratio of ${esc(f.symbol)}’s industry; it isn’t in Yahoo’s data.</p>`;
}

// ------------------------------------------------------------ DDM
function renderDdm(h) {
  const { lens, ctx, settings } = h;
  const { esc, fmtPct, fmtPrice } = ctx;
  const rf = lens.riskFree.tenYear;
  // Bond and cash funds pay interest, not growing dividends: the DDM doesn't apply.
  const rows = lens.funds.filter((f) => f.dividend && fit(f, settings.market) && !/bond|cash|treasur/i.test(f.category)).map((f) => {
    const d = f.dividend;
    const rCapm = capm(rf, fit(f, settings.market).beta, settings.mrp);
    const rDdm = d.growth5y == null ? null : (d.d0 * (1 + d.growth5y)) / d.price + d.growth5y;
    return { f, d, rCapm, rDdm, gImplied: impliedG(d.d0, d.price, rCapm) };
  }).sort((a, b) => b.d.yield - a.d.yield);
  document.getElementById('ddm-table').innerHTML = `<div class="scroll-x"><table class="data">
    <thead><tr><th>ETF</th><th>Price P₀</th><th>Dividends D₀ (12m)</th><th>Yield</th><th>Dividend growth · 5Y</th><th>r<sub>E</sub> · DDM</th><th>r<sub>E</sub> · CAPM</th><th>Growth priced in ${noteBtn('impliedG')}</th></tr></thead>
    <tbody>${rows.map(({ f, d, rCapm, rDdm, gImplied }) => `<tr ${rowAttr(f, esc)}>
      <td><strong>${esc(f.symbol)}</strong> <span class="muted small">${esc(f.category)}</span></td>
      <td>${fmtPrice(d.price)}</td><td>${fmtPrice(d.d0)}</td><td>${fmtPct(d.yield, 2, false)}</td>
      <td>${d.growth5y == null ? '<span class="muted">—</span>' : ctx.pctCell(d.growth5y)}</td>
      <td>${rDdm == null ? '—' : fmtPct(rDdm, 1, false)}</td><td>${fmtPct(rCapm, 1, false)}</td><td>${ctx.pctCell(gImplied)}</td></tr>`).join('')}
    </tbody></table></div>
    <p class="muted small">DDM: r<sub>E</sub> = D₀(1+g)/P₀ + g with the 5-year dividend growth as g. Equity funds only: bond funds pay interest rather than growing dividends, and gold pays nothing.</p>`;
}

// ------------------------------------------------------------ correlation
function renderCorrelation(h) {
  const { lens, ctx } = h;
  const { esc } = ctx;
  const { symbols, matrix } = lens.correlation;
  const cell = (v, i, j) => {
    if (i === j) return '<td class="hm diag">1</td>';
    const k = Math.min(1, Math.abs(v));
    const pct = Math.round(10 + k * 75);
    const pole = v >= 0 ? 'var(--div-pos)' : 'var(--div-neg)';
    return `<td class="hm${pct > 55 ? ' strong' : ''}" style="background:color-mix(in srgb, ${pole} ${pct}%, var(--div-mid))" title="${esc(symbols[i])} / ${esc(symbols[j])}: ${v.toFixed(2)}">${v.toFixed(2).replace('0.', '.')}</td>`;
  };
  document.getElementById('corr-table').innerHTML = `<div class="scroll-x"><table class="data heatmap corr">
    <thead><tr><th></th>${symbols.map((s) => `<th>${esc(s)}</th>`).join('')}</tr></thead>
    <tbody>${matrix.map((row, i) => `<tr class="static"><td><strong>${esc(symbols[i])}</strong></td>${row.map((v, j) => cell(v, i, j)).join('')}</tr>`).join('')}</tbody>
  </table></div>`;
}

// ------------------------------------------------------------ holdings
function renderHoldingsTable(h) {
  const { lens, ctx, holdings } = h;
  const { esc, fmtPrice } = ctx;
  document.getElementById('h-table').innerHTML = `<div class="scroll-x"><table class="data holdings">
    <thead><tr><th>ETF</th><th>Shares</th><th>Price</th><th>Value</th><th>Weight</th><th>Beta</th><th>E[R] · CAPM</th><th>Share of risk ${noteBtn('riskShare')}</th></tr></thead>
    <tbody>${lens.funds.map((f) => `<tr class="static" data-row="${esc(f.symbol)}">
      <td><strong>${esc(f.symbol)}</strong> <span class="muted small">${esc(f.name)}</span></td>
      <td><input class="shares" type="number" min="0" step="any" inputmode="decimal" data-hold="${esc(f.symbol)}" value="${holdings.shares[f.symbol] ?? ''}" placeholder="0" aria-label="Shares of ${esc(f.symbol)}"></td>
      <td>${fmtPrice(f.price)}</td><td data-c="value"></td><td data-c="weight"></td><td data-c="beta"></td><td data-c="er"></td><td data-c="risk"></td></tr>`).join('')}
      <tr class="static cash-row" data-row="cash"><td><strong>Cash</strong> <span class="muted small">risk-free, earns the T-bill rate</span></td>
        <td><span class="input-prefix">$<input class="shares" type="number" min="0" step="any" inputmode="decimal" data-hold="cash" value="${holdings.cash || ''}" placeholder="0" aria-label="Cash in dollars"></span></td>
        <td></td><td data-c="value"></td><td data-c="weight"></td><td>0.00</td><td>${ctx.fmtPct(lens.riskFree.tbill, 1, false)}</td><td>0%</td></tr>
    </tbody></table></div>`;
}

function renderHoldings(h) {
  const { lens, ctx, settings, holdings } = h;
  const { fmtPct, fmtNum, esc } = ctx;
  const usd = (x, d = 0) => (x == null ? '—' : new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: d }).format(x));
  const p = portfolio(lens, holdings, settings.market, settings.mrp);
  const table = document.getElementById('h-table');
  const cashRow = table?.querySelector('tr[data-row="cash"]');
  if (!cashRow) return;
  for (const r of p.rows) {
    const tr = table.querySelector(`tr[data-row="${CSS.escape(r.f.symbol)}"]`);
    if (!tr) continue;
    const on = r.value > 0 && p.total > 0;
    tr.classList.toggle('held', on);
    tr.querySelector('[data-c="value"]').textContent = on ? usd(r.value) : '';
    tr.querySelector('[data-c="weight"]').textContent = on ? fmtPct(r.weight, 1, false) : '';
    tr.querySelector('[data-c="beta"]').textContent = r.beta == null ? 'n/a' : fmtNum(r.beta);
    tr.querySelector('[data-c="er"]').textContent = r.er == null ? '—' : fmtPct(r.er, 1, false);
    tr.querySelector('[data-c="risk"]').innerHTML = on
      ? `<div class="share-bar risk"><i style="width:${Math.max(0, Math.min(100, Math.round(r.riskShare * 100)))}%"></i><span>${fmtPct(r.riskShare, 0, false)}</span></div>` : '';
  }
  cashRow.querySelector('[data-c="value"]').textContent = p.cash > 0 ? usd(p.cash) : '';
  cashRow.querySelector('[data-c="weight"]').textContent = p.cash > 0 && p.total > 0 ? fmtPct(p.cashWeight, 1, false) : '';

  const sum = document.getElementById('h-summary');
  const note = document.getElementById('h-note');
  if (!(p.total > 0)) {
    sum.innerHTML = '<div class="tile wide"><div class="label">Portfolio</div><div class="hint">Enter shares below to see your portfolio’s beta, risk and diversification.</div></div>';
    note.textContent = '';
    return;
  }
  const lo = p.er - 2 * p.sd;
  const hi = p.er + 2 * p.sd;
  const tile = (label, value, hint, key) => `<div class="tile"><div class="label">${label} ${key ? noteBtn(key) : ''}</div><div class="value num">${value}</div><div class="hint">${hint}</div></div>`;
  sum.innerHTML = [
    tile('Total value', usd(p.total), `${usd(p.invested)} in ETFs · ${usd(p.cash)} cash`),
    tile('Portfolio beta', fmtNum(p.beta), `to ${esc(settings.market)} · Σ wᵢβᵢ`, 'portfolio'),
    tile('Volatility', fmtPct(p.sd, 1, false), `weighted average ${fmtPct(p.weightedVol, 1, false)}`, 'correlation'),
    tile('Diversification benefit', fmtPct(p.benefit, 1, false), `≈ ${usd(p.benefit * p.total)} less swing in a 1σ year`, 'divBenefit'),
    tile('Expected return · CAPM', fmtPct(p.er, 1, false), `≈ ${usd(p.er * p.total)} / yr at MRP ${fmtPct(settings.mrp, 1, false)}`, 'costOfCapital'),
    tile('95% one-year range', `${usd(lo * p.total)} to ${usd(hi * p.total)}`, `${fmtPct(lo)} to ${fmtPct(hi)} · mean ± 2σ`, 'range95'),
  ].join('');
  note.innerHTML = `Volatility and correlations from weekly returns over two years; prices as of the last update.${p.missingBeta.length ? ` Beta treats ${esc(p.missingBeta.join(', '))} as 0 (under a year of history).` : ''}
    The ±2σ range assumes normal returns; real markets have fatter tails (see each ETF’s course view).`;
}

// ------------------------------------------------------------ ETF page section
export function renderCourseSection(container, d, e, ctx) {
  const { esc, fmtPct, fmtNum, store } = ctx;
  const c = d?.course;
  if (!c) { container.innerHTML = ''; return; }
  const { mrp } = lensSettings(store);
  const w = c.weekly2y;
  const mo = c.monthly5y;
  const dist = c.distribution;
  const tile = (k, v, hint = '', note = '') => `<div class="mini"><div class="k">${k} ${note ? noteBtn(note) : ''}</div><div class="v num">${v}</div>${hint ? `<div class="hint">${hint}</div>` : ''}</div>`;
  const rE = w ? capm(c.longRate, w.beta, mrp) : null;
  const div = c.dividend;
  const rDdm = div && div.growth5y != null ? (div.d0 * (1 + div.growth5y)) / div.price + div.growth5y : null;

  container.innerHTML = `
    <div class="section-title"><h3>Course view</h3><span class="muted small">FIN 302 · FIN 361 — against ${esc(c.market)}, the course’s market portfolio · <a href="#/lens">Open the Course Lens →</a></span></div>
    <div class="mini-row course-tiles">
      ${tile('Beta · weekly 2Y', w ? fmtNum(w.beta) : 'n/a', w ? `${w.n} weeks${w.shortSample ? ' · short sample' : ''}` : 'needs a year of history', w?.shortSample ? 'shortSample' : 'beta')}
      ${tile('Beta · monthly 5Y', mo ? fmtNum(mo.beta) : 'n/a', mo ? '60 months' : 'needs 5 years', 'beta')}
      ${tile('Alpha (CAPM)', w ? fmtPct(w.alpha) : 'n/a', 'per year, weekly 2Y', 'alpha')}
      ${tile('R² · diversifiable', w ? `${fmtNum(w.r2)} · ${fmtPct(1 - w.r2, 0, false)}` : 'n/a', 'share of variance', 'r2')}
      ${tile('Cost of equity', rE == null ? 'n/a' : fmtPct(rE, 1, false), `${fmtPct(c.longRate, 2, false)} + β × ${fmtPct(mrp, 1, false)}`, 'costOfCapital')}
      ${tile('Arithmetic · geometric', w ? `${fmtPct(w.arithmetic)} · ${fmtPct(w.geometric)}` : 'n/a', w ? `drag ${fmtPct(w.arithmetic - w.geometric, 1, false)}/yr` : '', 'arithGeo')}
      ${div ? tile('Yield · DDM r<sub>E</sub>', `${fmtPct(div.yield, 2, false)} · ${rDdm == null ? '—' : fmtPct(rDdm, 1, false)}`, div.growth5y == null ? 'no 5Y dividend history' : `g = ${fmtPct(div.growth5y)} (5Y)`, 'ddm') : tile('Dividend yield', '—', 'pays no dividends', 'ddm')}
    </div>
    <div class="panel">
      <div class="panel-head"><div><h3>Distribution of monthly returns ${noteBtn('range95')}</h3>
        <p class="muted">${dist ? `${dist.n} months${dist.shortSample ? ' (all available)' : ', last five years'}. Dashed lines: mean ± 2σ, where 95% of months should fall if returns were normal` : 'Needs at least two years of history'}</p></div>
        ${dist ? `<div class="legend"><span class="key"><i style="background:var(--series-1)"></i>Within ±2σ</span><span class="key"><i style="background:var(--critical)"></i>Outside</span></div>` : ''}</div>
      ${dist ? `<div class="dist-wrap"><svg class="chart" id="dist-chart" role="img" aria-label="Histogram of monthly returns"></svg>
        <table class="data dist-stats"><tbody>
          <tr class="static"><td>Mean · month</td><td>${fmtPct(dist.mean, 2)}</td></tr>
          <tr class="static"><td>Volatility · month</td><td>${fmtPct(dist.sd, 2, false)}</td></tr>
          <tr class="static"><td>95% range · month</td><td>${fmtPct(dist.range95.low)} to ${fmtPct(dist.range95.high)}</td></tr>
          <tr class="static"><td>95% range · year</td><td>${fmtPct(dist.annual.low)} to ${fmtPct(dist.annual.high)}</td></tr>
          <tr class="static"><td>Months outside ±2σ</td><td>${fmtPct(dist.outside95, 0, false)} <span class="muted small">(normal ≈ 5%)</span></td></tr>
          <tr class="static"><td>Skewness ${noteBtn('tails')}</td><td>${fmtNum(dist.skewness)}</td></tr>
          <tr class="static"><td>Excess kurtosis</td><td>${fmtNum(dist.excessKurtosis)}</td></tr>
        </tbody></table></div>` : ''}
    </div>`;
  if (dist) histogram(document.getElementById('dist-chart'), dist, ctx);
}

function histogram(svg, dist, ctx) {
  const { el, chartFrame, yAxis, fmtPct, showTooltip, hideTooltip } = ctx;
  const rs = dist.returns;
  // Domain covers the data and the ±2σ lines.
  const lo = Math.min(...rs, dist.range95.low); const hi = Math.max(...rs, dist.range95.high);
  const span = hi - lo || 0.01;
  const step = [0.005, 0.01, 0.02, 0.025, 0.05, 0.1].find((s) => span / s <= 16) || 0.1;
  const b0 = Math.floor(lo / step) * step;
  const nb = Math.max(1, Math.ceil((hi - b0) / step + 1e-9));
  const counts = new Array(nb).fill(0);
  for (const r of rs) counts[Math.min(nb - 1, Math.floor((r - b0) / step))]++;

  const height = 220;
  const m = { top: 10, right: 10, bottom: 26, left: 40 };
  const { iw, ih } = chartFrame(svg, height, m);
  const maxC = Math.max(...counts);
  const X = (v) => m.left + ((v - b0) / (nb * step)) * iw;
  const Y = (c) => m.top + (1 - c / (maxC * 1.1)) * ih;
  yAxis(svg, { min: 0, max: maxC * 1.1, y: Y, m, iw, fmt: (v) => (Number.isInteger(v) ? String(v) : ''), baseline: 0 });
  const lo2 = dist.range95.low; const hi2 = dist.range95.high;
  counts.forEach((c, i) => {
    if (!c) return;
    const from = b0 + i * step; const to = from + step;
    const mid = (from + to) / 2;
    const outside = mid < lo2 || mid > hi2;
    const bar = el('rect', { x: X(from) + 1, y: Y(c), width: Math.max(1, X(to) - X(from) - 2), height: Y(0) - Y(c), rx: 2, fill: outside ? 'var(--critical)' : 'var(--series-1)' });
    bar.addEventListener('pointermove', (ev) => showTooltip(ev.clientX, ev.clientY,
      `<div class="t-date">${fmtPct(from)} to ${fmtPct(to)}</div><div class="t-row"><span>Months</span><strong>${c}</strong></div>`));
    bar.addEventListener('pointerleave', hideTooltip);
    svg.append(bar);
  });
  for (const [v, cls] of [[lo2, 'band'], [hi2, 'band'], [dist.mean, 'mean']]) {
    if (v < b0 || v > b0 + nb * step) continue;
    svg.append(el('line', { x1: X(v), x2: X(v), y1: m.top, y2: m.top + ih, class: `dist-line ${cls}` }));
  }
  const ticks = [b0, b0 + (nb * step) / 2, b0 + nb * step];
  ticks.forEach((t, k) => {
    const label = el('text', { x: X(t), y: height - 6, 'text-anchor': k === 0 ? 'start' : k === 2 ? 'end' : 'middle' });
    label.textContent = fmtPct(t, 0);
    svg.append(label);
  });
}
