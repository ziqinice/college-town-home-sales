import { el, esc, price, num, icon, sales } from './display.js';

const fields = [
  ['place', 'City / ID'],
  ['price', 'Price'],
  ['beds', 'Beds'],
  ['area', 'Sq ft'],
  ['distance', 'Miles'],
  ['days', 'Days'],
  ['sale_date', 'Closing date']
];
export const initialOrder = '-sale_date';
const pageSize = 10;
let ordered = [];
let order = initialOrder;
let page = 1;

function value(row, field) {
  if (field === 'beds') return Number(row.beds);
  if (field === 'area' && row.area <= 0) return null;
  return row[field] === '' ? null : row[field];
}

function sort() {
  const key = order.replace(/^-/, '');
  const direction = order.startsWith('-') ? -1 : 1;
  ordered.sort((a,b) => {
    const x = value(a, key);
    const y = value(b, key);
    if (x === y) return a.listing_id.localeCompare(b.listing_id);
    if (x == null) return 1;
    if (y == null) return -1;
    return direction * (x > y ? 1 : -1);
  });
  for (const th of el('headers').children) {
    const active = th.dataset.field === key;
    th.setAttribute('aria-sort', active ? direction === 1 ? 'ascending' : 'descending' : 'none');
    th.querySelector('i').innerHTML = icon(active ? direction === 1 ? 'up' : 'down' : 'sort');
  }
}

function drawPage() {
  const start = (page-1)*pageSize;
  const rows = ordered.slice(start, start + pageSize);
  el('records').innerHTML = rows.length ? rows.map(r => {
    const cells = [
      `${esc(r.place)}<small>${esc(r.listing_id)}</small>`, price(r.price),
      num(r.beds), num(value(r, 'area')), num(r.distance), num(r.days), esc(r.sale_date || '—')
    ];
    return '<tr>' + cells.map((text, i) => `<td data-label="${fields[i][1]}">${text}</td>`).join('') + '</tr>';
  }).join('') : '<tr><td colspan="7">No matching sales. Try a wider range.</td></tr>';
  el('page-label').textContent = rows.length
    ? `${num(start+1)}–${num(start+rows.length)} of ${sales(ordered.length)}` : '0 sales';
  el('download').disabled = !rows.length;
  el('prev').disabled = page === 1;
  el('next').disabled = page * pageSize >= ordered.length;
}

function download() {
  const headers = ['listing_id','city','state','zipcode','university','sale_price','living_area_sqft',
    'miles_to_campus','list_date','contract_date','sale_date','beds','has_basement'];
  const quote = v => '"' + String(v ?? '').replaceAll('"', '""') + '"';
  const lines = ordered.map(r => headers.map(h => quote(r[h])).join(','));
  const blob = new Blob([[headers.join(','), ...lines].join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'campus-and-keys-selection.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export function setupTable(save) {
  el('headers').innerHTML = fields.map(([field, label]) =>
    `<th scope="col" data-field="${field}"><button>${label}<i></i></button></th>`).join('');
  el('headers').onclick = event => {
    const th = event.target.closest('th');
    if (!th) return;
    const key = th.dataset.field;
    order = order === key ? '-' + key : key;
    page = 1;
    sort();
    drawPage();
    save();
  };
  for (const button of ['prev', 'next']) {
    el(button).onclick = () => {
      page += button === 'next' ? 1 : -1;
      drawPage();
      save();
    };
  }
  el('download').onclick = download;
}

export function tableParams(params) {
  if (order !== initialOrder) params.set('sort', order);
  if (page > 1) params.set('page', page);
}

export function displaySales(rows, params) {
  ordered = rows.slice();
  page = 1;
  if (params) {
    const sortKey = params.get('sort') || initialOrder;
    if (fields.some(([key]) => sortKey.replace(/^-/, '') === key)) order = sortKey;
    const target = Number(params.get('page'));
    if (Number.isInteger(target) && target > 0 && target <= Math.ceil(rows.length/pageSize)) page = target;
  }
  sort();
  drawPage();
}
