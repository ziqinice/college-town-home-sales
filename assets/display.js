export const el = id => document.getElementById(id);
const int = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const precise = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 });
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const usdExact = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export const money = value => value == null ? '—' : usd.format(value);
export const price = value => value == null || Number.isInteger(value) ? money(value) : usdExact.format(value);
export const num = value => value == null ? '—' : precise.format(value);
export const pct = ratio => num(100 * ratio) + '%';
export const sales = n => int.format(n) + (n === 1 ? ' sale' : ' sales');
export const days = n => num(n) + (n === 1 ? ' day' : ' days');
export const miles = n => num(n) + (n === 1 ? ' mile' : ' miles');
export const list = items => new Intl.ListFormat('en').format(items);

export function esc(value) {
  return String(value).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
}

const universities = {
  'University of California, Davis': 'UC Davis',
  'University of Florida': 'Florida',
  'University of Georgia': 'Georgia',
  'The University of Iowa': 'Iowa',
  'University of Illinois Urbana-Champaign': 'Illinois Urbana-Champaign',
  'Purdue University': 'Purdue',
  'University of Michigan': 'Michigan',
  'The University of North Carolina at Chapel Hill': 'UNC Chapel Hill',
  'The Pennsylvania State University': 'Penn State',
  'University of Virginia': 'Virginia',
  'University of Wisconsin-Madison': 'Wisconsin–Madison'
};
export const shortName = name => universities[name] || name;

const paths = {
  moon: 'M20.6 14.6A9 9 0 0 1 9.4 3.4a9 9 0 1 0 11.2 11.2Z',
  sun: 'M12 4V2m0 20v-2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
  link: 'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l2-2',
  reset: 'M3 4v6h6 M3 10a9 9 0 1 1 1 7',
  sliders: 'M3 7h4m4 0h10M7 5h4v4H7zM3 17h11m4 0h3M14 15h4v4h-4z',
  globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 2c-5 4-5 16 0 20 5-4 5-16 0-20M2 12h20',
  home: 'M2 11 12 3l10 8M5 10v11h5v-7h4v7h5V10',
  tag: 'M3 3h9l10 10-9 9L3 12V3Zm6 5a1 1 0 1 1-2 0 1 1 0 0 1 2 0',
  size: 'M3 3h18v18H3zM7 13v4h4M17 11V7h-4M7 17 17 7',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l4 3',
  download: 'M12 3v13m-5-5 5 5 5-5M4 16v5h16v-5',
  next: 'M9 5l7 7-7 7', prev: 'M15 5l-7 7 7 7',
  sort: 'M8 8l4-4 4 4M8 16l4 4 4-4',
  up: 'M6 11l6-6 6 6M12 5v14',
  down: 'M6 13l6 6 6-6M12 5v14',
  pin: 'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Zm-5 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  calendar: 'M3 5h18v16H3zM7 3v4m10-4v4M3 10h18',
  college: 'M2 9 12 3l10 6H2zM5 12v6m5-6v6m5-6v6m5-6v6M3 21h18',
  plus: 'M5 12h14M12 5v14', minus: 'M5 12h14',
  check: 'M4 12l6 6L20 6'
};
export function icon(name) {
  return `<svg class="icon" viewBox="0 0 24 24" width="20" height="20" stroke="currentColor"
    stroke-linejoin="round" stroke-linecap="round" stroke-width="1.7" fill="none" aria-hidden="true">
    <path d="${paths[name]}"/></svg>`;
}

export function options(id, values, all) {
  const items = values.map(value => {
    const option = new Option(shortName(value), value);
    option.title = value;
    return option;
  });
  if (all) items.unshift(new Option(all, ''));
  el(id).replaceChildren(...items);
}

export function bars(items, axis, measure, format = num, field = 'value') {
  const maximum = Math.max(...items.map(d => d[field])) || 1;
  return `<div class="bar-heading"><span>${axis}</span><span>${measure}</span></div>` +
    items.map(d => {
      const value = d[field];
      const kind = d.button ? 'button' : 'div';
      const name = esc(shortName(d.name));
      const attributes = d.button ? `data-name="${esc(d.name)}"` : '';
      return `<${kind} ${attributes} class="bar-row ${d.accent || ''}">
        <span class="place" title="${esc(d.name)}">${name}</span>
        <span class="track ${value === 0 ? 'zero' : ''}">${value === null ? '' :
          `<span class="fill" style="width:${100 * value / maximum}%"></span>`}</span>
        <strong>${value === null ? '—' : format(value)}</strong>
        ${d.detail ? `<small>${d.detail}</small>` : ''}
      </${kind}>`;
    }).join('');
}

export function columns(counts, labels, xAxis, yAxis, highlighted, marker = null) {
  const maximum = Math.max(...counts, 1);
  const bins = counts.map((n, i) => `
    <div class="bin ${highlighted(i) ? 'accent' : ''}">
      <div class="pile" style="--h:${100 * n / maximum}%">
        <strong>${num(n)}</strong>
      </div>
      <span>${labels[i]}</span>
    </div>`).join('');
  return `<div class="axis">${yAxis}</div>
    <div class="columns">${bins}${marker == null ? '' :
      `<div class="median-line" style="left:${marker * 100}%"></div>`}
    </div><div class="axis centered">${xAxis}</div>`;
}
