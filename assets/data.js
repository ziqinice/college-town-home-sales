// Aggregates start from the full set of records. Each view chooses its own scope.
export const minPrice = 10000;
export const maxPrice = 5000000;

export function parseCSV(text) {
  const sales = [];
  let headers;
  let row = [];
  let field = '';
  let quoted = false;

  function finishRow() {
    row.push(field);
    if (!headers) headers = row;
    else if (row.length > 1) {
      const sale = {};
      headers.forEach((key, i) => { sale[key] = row[i] ?? ''; });
      sales.push(prepare(sale));
    }
    row = [];
    field = '';
  }

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (quoted && text[i + 1] === '"') {
        field += '"';
        i++;
      } else quoted = !quoted;
    } else if (!quoted && c === ',') {
      row.push(field);
      field = '';
    } else if (!quoted && (c === '\n' || c === '\r')) {
      if (c === '\r' && text[i + 1] === '\n') i++;
      finishRow();
    } else field += c;
  }
  if (row.length || field) finishRow();
  return sales;
}

function numeric(value) {
  return value === '' || value == null ? null : Number(value);
}

function prepare(sale) {
  sale.place = sale.city + ', ' + sale.state;
  sale.year = sale.sale_date.slice(0, 4);
  sale.price = numeric(sale.sale_price);
  sale.area = numeric(sale.living_area_sqft);
  sale.distance = numeric(sale.miles_to_campus);
  sale.tax = numeric(sale.tax_annual_amount);
  sale.ppsf = sale.area > 0 ? sale.price / sale.area : null;
  sale.days = sale.list_date && sale.contract_date
    ? (Date.parse(sale.contract_date) - Date.parse(sale.list_date)) / 86400000
    : null;
  return sale;
}

export function eligible(sale) {
  return sale.price >= minPrice && sale.price <= maxPrice;
}

export function median(values) {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  const n = sorted.length;
  if (n === 0) return null;
  return (sorted[Math.floor((n - 1) / 2)] + sorted[Math.floor(n / 2)]) / 2;
}

const middle = (rows, field) => median(rows.map(r => r[field]));
const sum = (rows, field) => rows.reduce((acc, r) => acc + r[field], 0);

function groupBy(rows, field) {
  const groups = new Map();
  for (const row of rows) {
    const key = row[field];
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }
  return groups;
}

export function summary(rows) {
  return {
    count: rows.length,
    median: middle(rows, 'price'),
    ppsf: middle(rows, 'ppsf'),
    days: middle(rows, 'days'),
    distance: middle(rows, 'distance'),
    daysCount: rows.filter(s => s.days !== null).length,
    areaCount: rows.filter(s => s.ppsf !== null).length
  };
}

function rank(groups, key) {
  const sorted = groups.slice().sort((a, b) => b[key] - a[key]);
  sorted.forEach((g, i) => {
    const prev = sorted[i - 1];
    g[key + 'Rank'] = prev && g[key] === prev[key] ? prev[key + 'Rank'] : i + 1;
  });
}

export function buildMarket(all) {
  const scoped = all.filter(eligible);
  const byCity = groupBy(all, 'place');
  const byCampus = groupBy(scoped, 'university');
  const cities = Array.from(byCity, ([name, raw]) => {
    const rows = raw.filter(eligible);
    const rawMedian = middle(raw, 'price');
    const rawMean = sum(raw, 'price') / raw.length;
    return {
      name, rows, raw, rawMedian, rawMean,
      gap: (rawMean - rawMedian) / rawMedian,
      mean: sum(rows, 'price') / rows.length,
      median: middle(rows, 'price')
    };
  }).sort((a, b) => a.name.localeCompare(b.name));
  rank(cities, 'rawMean');
  rank(cities, 'mean');

  const campuses = Array.from(byCampus, ([name, rows]) => {
    const before = middle(rows.filter(r => r.year === '2024'), 'price');
    const after = middle(rows.filter(r => r.year === '2025'), 'price');
    const taxed = rows.filter(r => r.tax > 0 && r.tax < r.price / 10);
    const tax = sum(taxed, 'tax');
    const base = sum(taxed, 'price');
    return {
      name, rows, before, after, tax, base,
      taxCount: taxed.length,
      burden: tax / base,
      change: (after - before) / before,
      ...summary(rows)
    };
  });
  const years = [...new Set(all.map(r => r.year).filter(Boolean))].sort();
  const beds = [...new Set(all.map(r => r.beds))].sort((a, b) => a - b);
  const maxDistance = scoped.reduce((max, s) => Math.max(max, s.distance), 0);
  return { all, scoped, cities, campuses, years, beds, maxDistance };
}

export function filter(rows, filters) {
  const { campus, city, beds, year, priceLow, priceHigh, near, far, basement } = filters;
  return rows.filter(s =>
    (!campus || s.university === campus) &&
    (!city || s.place === city) &&
    (!year || s.year === year) &&
    (!beds || s.beds === beds) &&
    (!basement || (s.has_basement || 'unknown') === basement) &&
    s.price >= priceLow && s.price <= priceHigh &&
    s.distance >= near && s.distance <= far
  );
}

export function cityPrices(rows) {
  return Array.from(groupBy(rows, 'place'), ([name, sales]) => ({
    name, count: sales.length, median: middle(sales, 'price')
  })).sort((a, b) => b.median - a.median);
}

export function bedroomPrices(market, beds) {
  return market.cities.map(city => {
    const rows = city.rows.filter(s => Number(s.beds) === beds);
    return { name: city.name, count: rows.length, median: middle(rows, 'price') };
  });
}

export function timeByPrice(market, low, high) {
  return market.cities.map(city => {
    const rows = city.rows.filter(s => s.price >= low && s.price <= high && s.days !== null);
    return { name: city.name, count: rows.length, days: middle(rows, 'days') };
  });
}

export function monthlySales(market, city, year) {
  const months = Array(12).fill(0);
  for (const row of market.cities.find(c => c.name === city).raw) {
    if (row.year === year) months[Number(row.sale_date.slice(5, 7)) - 1]++;
  }
  return months;
}

export function campusDistance(market, campus, budget, minBeds) {
  const { rows } = market.campuses.find(c => c.name === campus);
  const selected = rows.filter(s => s.price <= budget && Number(s.beds) >= minBeds);
  const counts = Array(Math.floor(market.maxDistance / 2) + 1).fill(0);
  for (const sale of selected) counts[Math.floor(sale.distance / 2)]++;
  return { count: selected.length, distance: middle(selected, 'distance'), counts };
}
