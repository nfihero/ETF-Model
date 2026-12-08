// Adds a ticker to etfs.json after checking Yahoo Finance has data for it.
//   node scripts/add-etf.js JEPI            (benchmark defaults to SPY)
//   node scripts/add-etf.js JEPI SPY "Income"
// Run by the "Add ETF" workflow in GitHub Actions; works locally too.
import { readFile, writeFile } from 'node:fs/promises';
import { yahooMeta } from '../src/data.js';

const SYMBOL_RE = /^[A-Z0-9^.=-]{1,12}$/;
const file = new URL('../etfs.json', import.meta.url);

const [symbolArg = '', benchArg = '', categoryArg = ''] = process.argv.slice(2);
const symbol = symbolArg.trim().toUpperCase();
const benchmark = (benchArg.trim() || 'SPY').toUpperCase();
const category = categoryArg.trim().slice(0, 40);

function fail(message) {
  console.error(`::error::${message}`);
  process.exit(1);
}

if (!SYMBOL_RE.test(symbol)) fail(`"${symbolArg}" is not a valid ticker`);
if (!SYMBOL_RE.test(benchmark)) fail(`"${benchArg}" is not a valid benchmark ticker`);

const lists = JSON.parse(await readFile(file, 'utf8'));
const existing = [...lists.watchlist, ...(lists.comparables || [])].find((e) => e.symbol === symbol);
if (lists.watchlist.some((e) => e.symbol === symbol)) fail(`${symbol} is already on the watchlist`);

async function check(sym) {
  try {
    const meta = await yahooMeta(sym);
    if (!meta.bars) throw new Error('no recent prices');
    return meta;
  } catch (err) {
    return fail(`Yahoo Finance has no usable data for ${sym} (${err.message}). Check the ticker.`);
  }
}

const meta = await check(symbol);
if (benchmark !== symbol) await check(benchmark);
if (meta.type && meta.type !== 'ETF') {
  console.log(`::warning::${symbol} is listed as ${meta.type}, not an ETF. Adding it anyway.`);
}

const entry = {
  symbol,
  name: meta.name || existing?.name || symbol,
  category: category || existing?.category || (meta.type === 'ETF' ? 'ETF' : meta.type || 'Custom'),
  benchmark,
};
lists.watchlist.push(entry);
if (lists.comparables) lists.comparables = lists.comparables.filter((e) => e.symbol !== symbol);

// One fund per line keeps diffs readable.
const block = (arr) => `[\n${arr.map((e) => `    ${JSON.stringify(e)}`).join(',\n')}\n  ]`;
await writeFile(file, `{\n  "watchlist": ${block(lists.watchlist)},\n  "comparables": ${block(lists.comparables || [])}\n}\n`);

console.log(`Added ${symbol} (${entry.name}), benchmark ${benchmark}, first traded ${meta.inception || 'unknown'}.`);
