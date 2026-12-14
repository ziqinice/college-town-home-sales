import * as D from './data.js';
import { el, esc, price, money, num, sales, days, miles, shortName, icon, options, bars, columns } from './display.js';
import { setupTable, displaySales, tableParams } from './table.js';
import { drawMap } from './map.js';
import { showQuestion, updateAnswer, titles } from './report.js';
import { writeNotes } from './insights.js';

const explorer = ['campus','city','year','beds','priceLow','priceHigh','near','far','basement'];
const questions = ['q7beds','q8min','q8max','q9city','q9year','q10campus','q10budget','q10beds'];
const defaultIllinois = 'University of Illinois Urbana-Champaign';
const defaults = {};
let market;
let setMap;
let currentQuery;
let filterTimer;

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const label = 'Switch to ' + (theme === 'light' ? 'dark' : 'light') + ' mode';
  el('theme').setAttribute('aria-label', label);
  el('theme').title = label;
  el('theme').innerHTML = icon(theme === 'light' ? 'moon' : 'sun');
}

function setupHeader() {
  let saved = 'light';
  try { saved = localStorage.getItem('campus-theme') || 'light'; } catch {}
  setTheme(saved);
  el('theme').onclick = () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    try { localStorage.setItem('campus-theme', next); } catch {}
  };
  document.querySelectorAll('[data-icon]').forEach(i => i.innerHTML = icon(i.dataset.icon));
  document.querySelector('.skip').onclick = e => {
    e.preventDefault();
    el('main').focus();
  };
  let hideNotice;
  el('share').onclick = async () => {
    if (filterTimer) refresh();
    try {
      await navigator.clipboard.writeText(location.href);
      el('notice').textContent = 'View link copied';
    } catch {
      el('notice').textContent = 'Copy the address in your browser to share this view.';
    }
    clearTimeout(hideNotice);
    hideNotice = setTimeout(() => { el('notice').textContent = ''; }, 3200);
  };
}

function saveView() {
  const params = new URLSearchParams();
  for (const [id, initial] of Object.entries(defaults)) {
    if (el(id).value !== initial) params.set(id, el(id).value);
  }
  tableParams(params);
  const url = new URL(location.href);
  url.search = params.toString();
  if (location.search !== url.search) history.replaceState(null, '', url);
  currentQuery = location.search;
}

function setValue(id, value) {
  const field = el(id);
  if (field.options && !Array.from(field.options).some(o => o.value === value)) return;
  field.value = value;
}

function cityList() {
  const campus = el('campus').value;
  const cities = market.cities.filter(c => !campus || c.raw.some(row => row.university === campus));
  options('city', cities.map(c => c.name), 'All cities');
}

function compareChoices() {
  const campuses = el('level').value === 'campus';
  const values = (campuses ? market.campuses : market.cities).map(c => c.name);
  options('left', values);
  options('right', values);
  setValue('left', campuses ? defaultIllinois : 'Champaign, IL');
  setValue('right', campuses ? 'Purdue University' : 'Urbana, IL');
}

function prepareChoices() {
  const areas = market.campuses.map(c => c.name);
  options('campus', areas, 'All campuses');
  cityList();
  options('year', market.years, 'All years');
  options('beds', market.beds, 'Any number');
  options('q9city', market.cities.map(c => c.name));
  options('q9year', market.years);
  options('q10campus', areas);
  el('q9city').value = 'Champaign, IL';
  el('q9year').value = '2025';
  el('q10campus').value = defaultIllinois;
  for (const id of ['near','far','near-slider','far-slider']) el(id).max = market.maxDistance;
  el('near').value = 0;
  el('far').value = market.maxDistance;
  compareChoices();
  for (const id of [...explorer, ...questions, 'level', 'left', 'right']) defaults[id] = el(id).value;
}

function restoreView() {
  const params = new URLSearchParams(location.search);
  for (const [id, value] of Object.entries(defaults)) {
    setValue(id, params.get(id) ?? value);
    if (id === 'campus') cityList();
    if (id === 'level') compareChoices();
  }
  syncSliders();
  renderExplore(params);
  setExtra(Boolean(el('applied').textContent));
  renderComparison();
  currentQuery = location.search;
}

function showPage() {
  if (currentQuery !== location.search) restoreView();
  const hash = location.hash.slice(1).toLowerCase();
  const q = /^q([1-9]|10)$/.test(hash) ? Number(hash.slice(1)) : null;
  const section = q ? 'report' : ['insights','methodology','compare'].includes(hash) ? hash : 'explorer';
  if (q) showQuestion(q, market);
  document.querySelectorAll('[data-page]').forEach(p => p.hidden = p.dataset.page !== section);
  for (const link of el('nav').children) {
    if (link.hash === '#' + (q ? hash : section)) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  const title = q ? 'Q' + q + ' · ' + titles[q-1] : document.querySelector('[data-page]:not([hidden]) h1').textContent;
  document.title = title + ' | Campus & Keys';
  window.scrollTo(0,0);
}

const readNumber = (id, fallback) => el(id).value === '' ? fallback : el(id).valueAsNumber;
function readFilters() {
  return {
    campus: el('campus').value,
    city: el('city').value,
    year: el('year').value,
    beds: el('beds').value,
    basement: el('basement').value,
    priceLow: readNumber('priceLow', D.minPrice),
    priceHigh: readNumber('priceHigh', D.maxPrice),
    near: readNumber('near', 0),
    far: readNumber('far', market.maxDistance)
  };
}

function setExtra(open) {
  el('more').hidden = !open;
  el('toggle-more').setAttribute('aria-expanded', open);
}

function syncSliders() {
  for (const id of ['near','far']) {
    const slider = el(id+'-slider');
    const value = el(id).value || defaults[id];
    slider.step = Number.isInteger(Number(value) * 10) ? '0.1' : 'any';
    slider.value = value;
    el('range').style.setProperty('--'+id, (100*slider.value / market.maxDistance) + '%');
  }
  el('near-slider').style.zIndex = Number(el('near-slider').value) > market.maxDistance / 2 ? '1' : '';
}

function renderMetrics(s) {
  const items = [
    ['tag', 'Median sale price', price(s.median), 'Per home · USD'],
    ['home', 'Completed sales', num(s.count), 'Of ' + num(market.all.length) + ' records'],
    ['clock', 'Median days on market', num(s.days), sales(s.daysCount) + ' with both dates'],
    ['size', 'Median price / sq ft', money(s.ppsf), sales(s.areaCount) + ' with area']
  ];
  el('metrics').innerHTML = items.map(([symbol, title, value, note]) =>
    `<div class="metric">${icon(symbol)}<div><span>${title}</span><strong>${value}</strong><small>${note}</small></div></div>`
  ).join('');
}

function renderDistribution(rows) {
  const starts = [10000,250000,500000,750000,1000000,1250000,1500000,2000000];
  const labels = ['10k','250k','500k','750k','1m','1.25m','1.5m','2m'];
  const counts = starts.map(() => 0);
  for (const r of rows) counts[starts.findLastIndex(x => x <= r.price)]++;
  const percent = rows.length ? Math.round(1000 * (counts[0]+counts[1]) / rows.length)/10 : 0;
  el('price-summary').textContent = rows.length
    ? `${num(percent)}% sold below $500,000. Each band stops before the next. The last includes $5,000,000.`
    : 'Try widening your filters to see the distribution.';
  el('distribution').innerHTML = rows.length
    ? columns(counts, labels, 'Sale price in USD · band starts at', 'Number of sales', i => counts[i] === Math.max(...counts))
    : '';
}

function renderExplore(params, resetMap) {
  const f = readFilters();
  const allLocations = D.filter(market.scoped, { ...f, city: '', campus: '' });
  const selected = f.city || f.campus ? D.filter(allLocations, f) : allLocations;
  const stats = D.summary(selected);
  const extra = Number(f.priceLow !== D.minPrice || f.priceHigh !== D.maxPrice) +
    Number(f.near !== 0 || f.far !== market.maxDistance) + Number(Boolean(f.basement));
  el('applied').textContent = extra || '';
  const location = f.city || shortName(f.campus);
  const parts = [
    location, f.year, f.beds && f.beds + ' beds',
    f.basement && 'Basement · ' + el('basement').selectedOptions[0].text,
    (f.near || f.far !== market.maxDistance) && `${num(f.near)}–${num(f.far)} mi`,
    (f.priceLow !== D.minPrice || f.priceHigh !== D.maxPrice) && `${price(f.priceLow)}–${price(f.priceHigh)}`
  ].filter(Boolean);
  el('status').textContent = selected.length ? parts.join(' · ')
    : 'No sales match. Check the range endpoints or reset the filters.';
  renderMetrics(stats);
  const campus = f.campus || market.cities.find(c => c.name === f.city)?.raw[0].university || '';
  setMap?.(campus, allLocations, resetMap);
  const groups = D.cityPrices(selected);
  const data = groups.map(g => ({
    name: g.name, value: g.median, detail: sales(g.count), button: true, accent: g.median === groups[0].median ? 'accent' : ''
  }));
  el('city-chart').innerHTML = groups.length
    ? bars(data, 'City · sales', 'Median (USD)', price) : '<p class="note">No sales in this selection.</p>';
  renderDistribution(selected);
  displaySales(selected, params);
}

function refresh(resetMap = false) {
  clearTimeout(filterTimer);
  filterTimer = null;
  renderExplore(undefined, resetMap);
  saveView();
}

function pickCampus(name) {
  el('campus').value = el('campus').value === name && !el('city').value ? '' : name;
  cityList();
  refresh(!name);
}

function bindExplore() {
  el('toggle-more').onclick = () => setExtra(el('more').hidden);
  el('reset').onclick = () => {
    for (const id of explorer) el(id).value = defaults[id];
    cityList();
    syncSliders();
    refresh(true);
  };
  el('all-locations').onclick = () => pickCampus('');
  el('city-chart').onclick = e => {
    const key = e.target.closest('button')?.dataset.name;
    if (key) {
      el('city').value = el('city').value === key ? '' : key;
      refresh();
    }
  };
  el('explore-filters').oninput = e => {
    const input = e.target;
    if (input.id === 'campus') cityList();
    if (input.type === 'range') {
      const snapped = Math.round(input.valueAsNumber * 10) / 10;
      if (input.id === 'near-slider') el('near').value = Math.min(snapped, el('far-slider').value);
      else el('far').value = Math.max(snapped, el('near-slider').value);
    }
    syncSliders();
    clearTimeout(filterTimer);
    filterTimer = setTimeout(refresh, 130);
  };
  for (const id of ['near','far']) el(id).onchange = () => {
    el(id).value = el(id+'-slider').value;
    if (el('near').valueAsNumber > el('far').valueAsNumber) {
      el(id === 'near' ? 'far' : 'near').value = el(id).value;
    }
    syncSliders();
    refresh();
  };
}

function renderComparison() {
  const cities = el('level').value === 'city';
  const choices = cities ? market.cities : market.campuses;
  const pair = ['left','right'].map(id => {
    const group = choices.find(c => c.name === el(id).value);
    return cities ? { ...D.summary(group.rows), name: group.name } : group;
  });
  const labels = [
    ['Median sale price', 'median', price],
    ['Completed sales', 'count', num],
    ['Median time to contract', 'days', days],
    ['Median distance to campus', 'distance', miles],
    ['Median price per square foot', 'ppsf', money]
  ];
  const [high, low] = pair.slice().sort((a,b) => b.median - a.median);
  const gap = high.median - low.median;
  const conclusion = gap
    ? `The median price in ${esc(shortName(high.name))} was <b>${price(gap)} higher</b> than in ${esc(shortName(low.name))}.`
    : 'Both selections have the same median price.';
  el('compare-result').innerHTML = `<div class="twins">${pair.map(d => `<h2>${esc(d.name)}</h2>`).join('')}</div>` +
    labels.map(([label, key, format]) => {
      const maximum = Math.max(...pair.map(d => d[key]));
      return `<h3>${label}</h3><div class="twins">` + pair.map(d =>
        `<div><strong>${format(d[key])}</strong><span class="track"><span class="fill"
          style="width:${100 * d[key] / maximum}%"></span></span></div>`
      ).join('') + '</div>';
    }).join('') + `<p class="difference">${conclusion}</p>`;
}

async function load() {
  setupHeader();
  const geography = fetch('assets/states-10m.json').then(response => response.json()).catch(() => null);
  const response = await fetch('data/college_town_home_sales.csv');
  if (!response.ok) throw new Error('Sales file unavailable');
  market = D.buildMarket(D.parseCSV(await response.text()));
  market.campuses.sort((a,b) => shortName(a.name).localeCompare(shortName(b.name)));
  el('coverage').innerHTML = `<span>${icon('college')}${market.campuses.length} campuses</span>
    <span>${icon('pin')}${market.cities.length} cities</span>
    <span>${icon('calendar')}${market.years[0]}–${market.years.at(-1)}</span>`;
  const states = await geography;
  if (states) setMap = drawMap(states, market, pickCampus);
  else el('map-note').textContent = 'The map could not load. Select a campus in the filters above.';
  prepareChoices();
  setupTable(saveView);
  bindExplore();
  writeNotes(market);
  el('question-filters').oninput = event => {
    updateAnswer(Number(event.target.closest('[data-for]').dataset.for), market);
    saveView();
  };
  el('comparison').onchange = event => {
    if (event.target.id === 'level') compareChoices();
    renderComparison();
    saveView();
  };
  window.addEventListener('hashchange', showPage);
  showPage();
  el('loader').hidden = true;
}

load().catch(error => {
  el('loader').innerHTML = 'Unable to load the sales data. Reload the page or <a href="data/college_town_home_sales.csv">download the CSV</a>.';
  console.error(error);
});
