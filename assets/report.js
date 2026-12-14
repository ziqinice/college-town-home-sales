import { bedroomPrices, timeByPrice, monthlySales, campusDistance } from './data.js';
import { el, esc, num, money, price, sales, days, miles, pct, shortName, list, icon, bars, columns } from './display.js';

export const titles = [
  'City prices', 'Mean vs. median', 'Price rankings', 'Annual change', 'Time on market',
  'Property taxes', 'Price by bedrooms', 'Time by budget', 'Monthly sales', 'Distance to campus'
];
const questions = [
  'Which city has the highest median sale price?',
  'Where does the mean exceed the median by the largest percentage?',
  'Which cities change rank when we limit sale prices?',
  'Which campus areas saw prices rise or fall from 2024 to 2025?',
  'Where do homes go under contract fastest and slowest?',
  'Where is the property tax burden highest and lowest?',
  'Which city has the lowest median price for this bedroom count?',
  'Which city has the shortest time on market in this price range?',
  'Which month recorded the most sales?',
  'How far from campus are homes that meet these requirements?'
];
const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const scope = 'Includes prices from $10,000 through $5,000,000.';
const time = 'Days run from listing to contract. Only sales with both dates count.';
const bold = value => `<b>${value}</b>`;
const desc = (items, field) => items.slice().sort((a, b) => b[field] - a[field]);
const names = items => list(items.map(c => shortName(c.name)));
const most = (items, field) => items.filter(c => c[field] === items[0][field]);
const input = id => el(id).valueAsNumber;

function chart(title, body, legend = '') {
  return `<div class="chart-title"><h3>${title}</h3>${legend && `<div class="legend">${legend}</div>`}</div>${body}`;
}

function meanChart(items) {
  const scale = Math.max(...items.map(c => Math.max(c.rawMedian, c.rawMean)));
  return `<div class="row-head means"><span>City</span><span>Price (USD)</span>
      <span>Median</span><span>Mean</span><span>Gap</span></div>` +
    items.map(c => `<div class="means series ${c.gap === items[0].gap ? 'accent' : ''}">
        <span>${esc(c.name)}</span>
        <span class="connect" style="--a:${100 * c.rawMedian / scale}%;--b:${100 * c.rawMean / scale}%"></span>
        <span data-label="Median">${price(c.rawMedian)}</span>
        <span data-label="Mean">${money(c.rawMean)}</span>
        <b>${pct(c.gap)}</b></div>`).join('');
}

function movement(c) {
  const move = c.rawMeanRank - c.meanRank;
  if (move === 0) return 'Same';
  return (move > 0 ? 'Up ' : 'Down ') + Math.abs(move);
}

function rankChart(items) {
  const position = rank => 100 * (rank - 1) / (items.length - 1);
  return `<div class="row-head ranks"><span>City</span><span>Rank 1 to ${items.length}</span>
      <span>All prices</span><span>In range</span><span>Move</span></div>` +
    items.map(c => `<div class="ranks series ${c.meanRank !== c.rawMeanRank ? 'accent' : ''}">
        <span>${esc(c.name)}</span>
        <span class="connect" style="--a:${position(c.rawMeanRank)}%;--b:${position(c.meanRank)}%"></span>
        <span data-label="All">#${c.rawMeanRank} <small>${money(c.rawMean)}</small></span>
        <span data-label="In range">#${c.meanRank} <small>${money(c.mean)}</small></span>
        <b>${movement(c)}</b></div>`).join('');
}

function changeChart(items) {
  const max = Math.max(...items.map(c => Math.abs(c.change)));
  return `<div class="row-head annual"><span>Campus area</span><span>Change (%)</span>
      <span>2024</span><span>2025</span><span>Change</span></div>` +
    items.map(c => {
      const size = 50 * Math.abs(c.change) / max;
      const kind = c.change < 0 ? 'loss' : c.change === items[0].change ? 'accent' : '';
      return `<div class="annual series ${kind}"><span title="${esc(c.name)}">${shortName(c.name)}</span>
          <span class="diverge"><span class="fill" style="width:${size}%;left:${c.change < 0 ? 50-size : 50}%"></span></span>
          <span data-label="2024">${price(c.before)}</span><span data-label="2025">${price(c.after)}</span>
          <b>${c.change > 0 ? '+' : ''}${pct(c.change)}</b></div>`;
    }).join('');
}

function monthlyChart(values) {
  const max = Math.max(...values);
  const points = values.map((v, i) => [(i + .5) * 100 / 12, 100 - v * 100 / (max || 1)]);
  const dots = points.map(([x,y], i) =>
    `<span class="month-dot ${values[i] === max && max ? 'accent' : ''}" style="left:${x}%;top:${y}%">
      <span class="sr">${months[i]} </span><strong>${values[i]}</strong></span>`
  ).join('');
  return `<div class="axis">Number of sales</div>
    <div class="trend">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <polyline points="${points.join(' ')}" fill="none" stroke="currentColor"
          vector-effect="non-scaling-stroke" stroke-width="2.5"/>
      </svg>${dots}
    </div>
    <div class="month-names" aria-hidden="true">${months.map(m => `<span>${m.slice(0,3)}</span>`).join('')}</div>
    <div class="axis centered">Month of closing</div>`;
}

function extremeChart(items, field, format, detail, lowLabel, highLabel) {
  const sorted = desc(items, field);
  const high = most(sorted, field);
  const low = most(sorted.slice().reverse(), field);
  const summary = `${bold(names(high))} ${highLabel} at ${bold(format(high[0][field]))}.
    <span class="other">${bold(names(low))} ${lowLabel} at ${bold(format(low[0][field]))}.</span>`;
  const data = sorted.map(c => ({
    name: c.name, value: c[field], detail: detail(c),
    accent: high.includes(c) ? 'accent' : low.includes(c) ? 'loss' : ''
  }));
  return { summary, data };
}

function minimumChart(data, field, format, label, measure) {
  const sorted = data.sort((a,b) => (a[field] ?? Infinity) - (b[field] ?? Infinity));
  const winners = most(sorted, field).filter(d => d.count > 0);
  const summary = winners.length
    ? `${label} is ${bold(format(winners[0][field]))} in ${list(winners.map(c => bold(c.name) + ' (' + sales(c.count) + ')'))}.`
    : 'No sales meet these conditions. Try a different selection.';
  for (const d of sorted) {
    d.accent = winners.includes(d) ? 'accent' : '';
    d.detail = sales(d.count);
  }
  return { summary, graphic: bars(sorted, 'City · sales used', measure, format, field) };
}

const legendPair = (left, right) => `<span class="key open">${left}</span><span class="key">${right}</span>`;

function evaluateQuestion(q, m) {
  switch (q) {
    case 1: {
      const sorted = desc(m.cities, 'median');
      const winners = most(sorted, 'median');
      const data = sorted.map(c => ({
        name: c.name, value: c.median, detail: sales(c.rows.length), accent: winners.includes(c) ? 'accent' : ''
      }));
      return [
        `The highest median is ${bold(price(sorted[0].median))}, in ${bold(names(winners))}.`,
        chart('Median sale price by city', bars(data, 'City · sales', 'Median price (USD)', price)), scope
      ];
    }
    case 2: {
      const sorted = desc(m.cities, 'gap');
      const city = sorted[0];
      const top = city.raw.reduce((a, r) => Math.max(a, r.price), 0);
      return [
        `${bold(names(most(sorted, 'gap')))} has the widest gap. Its mean of ${money(city.rawMean)} is ${bold(pct(city.gap))} above its ${price(city.rawMedian)} median. Extreme recorded prices, including ${money(top)}, pull the mean up because every dollar enters the total. The median depends on the middle sales.`,
        chart('Sale prices and the gap relative to the median', meanChart(sorted), legendPair('Median', 'Mean')),
        'All prices included. Gap = (mean − median) ÷ median, expressed as a percentage.'
      ];
    }
    case 3: {
      const sorted = desc(m.cities, 'rawMean');
      const movers = sorted.filter(c => c.rawMeanRank !== c.meanRank);
      return [
        movers.map(c => `${bold(c.name)} moves ${movement(c).toLowerCase()} ${Math.abs(c.rawMeanRank-c.meanRank) === 1 ? 'place' : 'places'} (#${c.rawMeanRank} to #${c.meanRank}).`).join(' '),
        chart('Rank by mean price before and after the price rule', rankChart(sorted), legendPair('All prices', 'In range')),
        'Rank 1 is the highest mean. In range means $10,000–$5,000,000 inclusive. Means are displayed to the nearest dollar.'
      ];
    }
    case 4: {
      const sorted = desc(m.campuses, 'change');
      const top = most(sorted, 'change');
      const declines = sorted.filter(c => c.change < 0);
      return [
        `${bold(names(top))} recorded the largest increase at ${bold(pct(sorted[0].change))}. <span class="other">Prices fell in ${list(declines.map(c => bold(shortName(c.name)) + ' (' + pct(c.change) + ')'))}.</span>`,
        chart('Change in median sale price by campus area', changeChart(sorted)),
        scope + ' Percent change is relative to the 2024 median. Years follow the closing date.'
      ];
    }
    case 5: {
      const { summary, data } = extremeChart(m.campuses, 'days', days, c => sales(c.daysCount), 'tie for fastest', 'is slowest');
      return [summary, chart('Median time to contract by campus area', bars(data, 'Campus area · sales used', 'Median days', days)), scope + ' ' + time];
    }
    case 6: {
      const { summary, data } = extremeChart(m.campuses, 'burden', pct, c => sales(c.taxCount), 'has the lowest burden', 'has the highest burden');
      const totals = `<details class="tax"><summary>Check the two totals for each area</summary>
          ${desc(m.campuses, 'burden').map(c => `<p><b>${shortName(c.name)}</b>
            <span>${price(c.tax)} tax</span><span>${price(c.base)} sale value</span></p>`).join('')}
        </details>`;
      return [summary, chart('Annual tax as a share of sale price', bars(data, 'Campus area · sales used', 'Tax burden (%)', pct) + totals),
        scope + ' Total annual tax ÷ total price for the same sales. Each tax is positive and strictly below 10% of the price.'];
    }
    case 7: {
      const beds = input('q7beds');
      if (!Number.isInteger(beds) || beds < 0) return ['Enter a whole number of bedrooms.', '', scope];
      const result = minimumChart(bedroomPrices(m, beds), 'median', price, `For exactly ${beds} ${beds === 1 ? 'bedroom' : 'bedrooms'}, the lowest median`, 'Median price (USD)');
      return [result.summary, chart(`Sale prices for ${beds}-bedroom homes`, result.graphic), scope + ' Bedroom count must match exactly.'];
    }
    case 8: {
      const low = input('q8min');
      const high = input('q8max');
      if (!(low <= high)) return ['Enter both prices, with the minimum at or below the maximum.', '', scope];
      const result = minimumChart(timeByPrice(m, low, high), 'days', days, 'The shortest median time', 'Median days');
      return [result.summary, chart(`Time on market from ${price(low)} to ${price(high)}`, result.graphic), scope + ' ' + time];
    }
    case 9: {
      const city = el('q9city').value;
      const year = el('q9year').value;
      const counts = monthlySales(m, city, year);
      const peak = Math.max(...counts);
      const best = months.filter((m,i) => counts[i] === peak);
      const sentence = peak
        ? `${bold(list(best))} recorded the most closings with ${bold(sales(peak))}${best.length > 1 ? ' each' : ''}.`
        : 'There were zero recorded closings in every month.';
      return [sentence, chart(`Monthly closings in ${esc(city)} · ${year}`, monthlyChart(counts)),
        'Includes every dated sale at any price. The dataset covers parts of 2023 and 2026. Zero means no closings were recorded.'];
    }
    case 10: {
      const campus = el('q10campus').value;
      const budget = input('q10budget');
      const beds = input('q10beds');
      if (!Number.isFinite(budget) || !Number.isInteger(beds) || beds < 0)
        return ['Enter a budget and a whole number of bedrooms.', '', scope];
      const { count, distance, counts } = campusDistance(m, campus, budget, beds);
      const labels = counts.map((n,i) => `${i*2}–${i*2+2}`);
      const summary = count
        ? `Across ${bold(sales(count))} in the ${bold(shortName(campus))} area, the median distance to campus is ${bold(miles(distance))}.`
        : '0 sales meet these conditions. There is no median distance. Try raising the budget or lowering the bedroom minimum.';
      const graph = columns(counts, labels, 'Distance (miles)', 'Number of sales',
        i => count && i === Math.floor(distance / 2), count ? distance / (2 * counts.length) : null);
      return [summary, chart(`Distance to campus · ${sales(count)}`, graph,
        count ? `<span class="key line">Median ${miles(distance)}</span>` : ''),
        scope + ' Budget and bedroom limits are inclusive. Each bar includes its lower endpoint and stops just below its upper endpoint.'];
    }
  }
}

export function updateAnswer(q, market) {
  const [answer, graphic, rule] = evaluateQuestion(q, market);
  el('answer').innerHTML = answer;
  el('q-chart').innerHTML = graphic;
  el('q-rule').textContent = rule;
}

export function showQuestion(q, market) {
  if (!el('questions').childElementCount) {
    el('questions').innerHTML = titles.map((title, i) => {
      const section = i === 0 ? 'Full market' : i === 6 ? 'Your selection' : '';
      return `${section && `<strong class="kicker">${section}</strong>`}
        <a href="#q${i+1}" aria-label="Q${i+1} ${title}"><b>Q${i+1}</b><span>${title}</span>${icon('next')}</a>`;
    }).join('');
  }
  for (const a of el('questions').querySelectorAll('a')) {
    if (a.hash === '#q'+q) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  el('question').innerHTML = `<span>Q${q}</span> ${questions[q-1]}`;
  for (const group of el('question-filters').children) group.hidden = Number(group.dataset.for) !== q;
  const prev = q > 1 ? `<a href="#q${q-1}">${icon('prev')}Q${q-1}</a>` : '<span></span>';
  const next = q < 10 ? `<a href="#q${q+1}">Q${q+1} ${icon('next')}</a>` : `<a href="#insights">Insights ${icon('next')}</a>`;
  el('q-page').innerHTML = prev + next;
  el('report-link').href = '#q' + q;
  updateAnswer(q, market);
}
