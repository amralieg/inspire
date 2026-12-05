const fs = require('node:fs');
const path = require('node:path');

const BASE = 'USD';
const SERIES_URL = 'https://api.frankfurter.dev/v1';
const OUT = path.join(__dirname, '..', 'lib', 'fxAverages.json');
const PEGGED_PER_USD = { AED: 3.6725, SAR: 3.75, QAR: 3.64, OMR: 0.3845, BHD: 0.376, JOD: 0.709 };
const PEG_SOURCE = 'official peg to the US dollar, central rate';

function previousFullYear(today = new Date()) {
  const year = today.getUTCFullYear() - 1;
  return { year, from: `${year}-01-01`, to: `${year}-12-31` };
}

async function fetchSeries(from, to) {
  const res = await fetch(`${SERIES_URL}/${from}..${to}?base=${BASE}`, { signal: AbortSignal.timeout(60000), headers: { accept: 'application/json' } });
  if (!res.ok) throw new Error(`the ECB series answered ${res.status} for ${from}..${to}`);
  return res.json();
}

function averagesOf(series) {
  const sums = {};
  const counts = {};
  for (const day of Object.values(series.rates || {})) {
    for (const [code, rate] of Object.entries(day)) {
      if (!Number.isFinite(rate) || rate <= 0) continue;
      sums[code] = (sums[code] || 0) + rate;
      counts[code] = (counts[code] || 0) + 1;
    }
  }
  const perUsd = {};
  for (const code of Object.keys(sums).sort()) perUsd[code] = Math.round((sums[code] / counts[code]) * 1e6) / 1e6;
  perUsd[BASE] = 1;
  return { perUsd, days: Object.keys(series.rates || {}).length, counts };
}

const WB_URL = 'https://api.worldbank.org/v2/country';
const WB_SOURCE = 'World Bank, official exchange rate, annual period average (PA.NUS.FCRF)';
const CBC_URL = 'https://cpx.cbc.gov.tw/API/DataAPI/Get?FileName=BP01M01';
const CBC_SOURCE = 'Central Bank of the Republic of China (Taiwan), monthly NTD per USD, mean of the 12 months';
const WORLD_BANK_ISO3 = { CLP: 'CHL', COP: 'COL', RUB: 'RUS', PEN: 'PER', ARS: 'ARG', KWD: 'KWT', EGP: 'EGY', NGN: 'NGA', PKR: 'PAK', VND: 'VNM', BDT: 'BGD', KZT: 'KAZ', MAD: 'MAR', UAH: 'UKR' };
const round6 = (n) => Math.round(n * 1e6) / 1e6;

async function getJson(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(60000), headers: { accept: 'application/json' } });
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
  return res.json();
}

async function worldBankRate(iso3, year) {
  const body = await getJson(`${WB_URL}/${iso3}/indicator/PA.NUS.FCRF?date=${year - 5}:${year}&format=json&per_page=10`);
  const rows = (body[1] || []).filter((r) => Number.isFinite(r.value) && r.value > 0).sort((a, b) => b.date - a.date);
  if (!rows.length) throw new Error(`World Bank has no PA.NUS.FCRF value for ${iso3} up to ${year}`);
  return { rate: round6(rows[0].value), year: Number(rows[0].date), source: WB_SOURCE };
}

async function cbcTaiwanRate(year) {
  for (let y = year; y > year - 5; y--) {
    const rows = (await getJson(CBC_URL)).data.dataSets.filter((r) => r[0].startsWith(`${y}M`));
    const values = rows.map((r) => Number(r[1])).filter((v) => Number.isFinite(v) && v > 0);
    if (values.length === 12) return { rate: round6(values.reduce((a, b) => a + b, 0) / 12), year: y, source: CBC_SOURCE };
  }
  throw new Error(`the CBC has no full year of NTD rates up to ${year}`);
}

// Second source: codes the ECB series lacks. Each records its own source and year; the ECB entries are left as they are.
async function addOfficialRates(out, year) {
  const found = { TWD: await cbcTaiwanRate(year) };
  for (const [code, iso3] of Object.entries(WORLD_BANK_ISO3)) found[code] = await worldBankRate(iso3, year);
  const codes = {};
  for (const code of Object.keys(found).sort()) {
    if (out.per_usd[code] !== undefined) throw new Error(`${code} is already in the ECB series`);
    out.per_usd[code] = found[code].rate;
    codes[code] = { year: found[code].year, source: found[code].source };
  }
  const usd = out.per_usd.USD;
  delete out.per_usd.USD;
  out.per_usd = { ...Object.fromEntries(Object.entries(out.per_usd).sort(([a], [b]) => (a < b ? -1 : 1))), USD: usd };
  out.official = { note: 'currencies the ECB series lacks; units of each currency per 1 USD', codes };
  return out;
}

async function main() {
  if (process.argv.includes('--official-only')) {
    const out = await addOfficialRates(JSON.parse(fs.readFileSync(OUT, 'utf8')), previousFullYear().year);
    fs.writeFileSync(OUT, `${JSON.stringify(out, null, 2)}\n`);
    process.stdout.write(`added ${Object.keys(out.official.codes).length} official rates to ${OUT}\n`);
    return;
  }
  const { year, from, to } = previousFullYear();
  const series = await fetchSeries(from, to);
  const { perUsd, days } = averagesOf(series);
  for (const code of Object.keys(PEGGED_PER_USD)) if (perUsd[code] !== undefined) throw new Error(`${code} is in the ECB series and must not be pegged`);
  const out = {
    base: BASE,
    period: { from, to, days },
    source: `European Central Bank reference rates, daily, ${year}, via the Frankfurter API`,
    generated_at: new Date().toISOString(),
    method: 'arithmetic mean of the daily rates published in the period, units of each currency per 1 USD',
    per_usd: perUsd,
    pegged: { source: PEG_SOURCE, per_usd: PEGGED_PER_USD },
  };
  await addOfficialRates(out, year);
  fs.writeFileSync(OUT, `${JSON.stringify(out, null, 2)}\n`);
  process.stdout.write(`wrote ${Object.keys(perUsd).length} currencies for ${from}..${to} (${days} publishing days) to ${OUT}\n`);
}

if (require.main === module) {
  main().catch((err) => {
    process.stderr.write(`${err.message}\n`);
    process.exit(1);
  });
}

module.exports = { averagesOf, previousFullYear };
