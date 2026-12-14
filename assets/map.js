import { median } from './data.js';
import { el, esc, shortName, price, sales } from './display.js';

// Albers equal-area projection with the standard parallels for the contiguous US.
const rad = Math.PI / 180;
const n = (Math.sin(29.5 * rad) + Math.sin(45.5 * rad)) / 2;
const c = Math.cos(29.5 * rad) ** 2 + 2 * n * Math.sin(29.5 * rad);
function project(lon, lat) {
  const radius = Math.sqrt(c - 2 * n * Math.sin(lat * rad)) / n;
  const theta = (lon + 96) * rad * n;
  return [radius * Math.sin(theta), radius * Math.cos(theta)];
}

function stateRings(topology) {
  const { scale, translate } = topology.transform;
  const arcs = topology.arcs.map(arc => {
    let x = 0, y = 0;
    return arc.map(([dx,dy]) => {
      x += dx;
      y += dy;
      return project(x * scale[0] + translate[0], y * scale[1] + translate[1]);
    });
  });
  const states = topology.objects.states.geometries.filter(g =>
    Number(g.id) < 60 && g.id !== '02' && g.id !== '15');
  return states.map(g => {
    const rings = g.type === 'MultiPolygon' ? g.arcs.flat() : g.arcs;
    return {
      id: g.id,
      rings: rings.map(ring => ring.flatMap(i => i < 0 ? arcs[~i].slice().reverse() : arcs[i]))
    };
  });
}

function anchors(cities) {
  const states = new Map();
  for (const city of cities) {
    const state = city.raw[0].state;
    if (!states.has(state) || states.get(state).raw.length < city.raw.length) states.set(state, city);
  }
  return Array.from(states, ([state, city]) => {
    const { raw } = city;
    const lon = median(raw.map(s => Number(s.longitude)));
    const lat = median(raw.map(s => Number(s.latitude)));
    const fips = raw.find(s => s.county_fips)?.county_fips.slice(0,2);
    return { state, fips, campus: raw[0].university, point: project(lon,lat) };
  });
}

export function drawMap(topology, market, select) {
  const states = stateRings(topology);
  const places = anchors(market.cities);
  const points = states.flatMap(s => s.rings.flat());
  const x0 = Math.min(...points.map(p => p[0]));
  const y0 = Math.min(...points.map(p => p[1]));
  const x1 = Math.max(...points.map(p => p[0]));
  const y1 = Math.max(...points.map(p => p[1]));
  const scale = 900 / (x1-x0);
  const xy = ([x,y]) => [Math.round((x-x0)*scale), Math.round((y-y0)*scale)];
  const h = Math.ceil((y1-y0)*scale);

  const statePaths = states.map(s => {
    const place = places.find(p => p.fips === s.id);
    const path = s.rings.map(ring => 'M' + ring.map(xy).join('L') + 'Z').join('');
    const link = place ? `data-campus="${esc(place.campus)}"` : '';
    return `<path d="${path}" ${link} fill-rule="evenodd" vector-effect="non-scaling-stroke" />`;
  }).join('');
  const pins = places.map(place => {
    const [x,y] = xy(place.point);
    return `<g class="pin" data-campus="${esc(place.campus)}" role="button" tabindex="0"
       aria-label="${esc(place.campus)}" transform="translate(${x} ${y})">
       <circle class="hit" r="17"/><circle class="dot" r="10"/></g>`;
  }).join('');

  const map = el('map');
  map.innerHTML = `<svg viewBox="-18 -18 936 ${h + 36}" role="group" aria-label="US campus areas">${statePaths}${pins}</svg>`;
  const campusAt = e => e.target.closest('[data-campus]')?.dataset.campus;
  map.onclick = e => { if (campusAt(e)) select(campusAt(e)); };
  map.onkeydown = e => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      select(campusAt(e));
    }
  };

  let current = '';
  let summaries = new Map();
  function label(name) {
    const area = summaries.get(name);
    el('map-note').textContent = area
      ? `${shortName(name)} · ${sales(area.length)} · ${price(median(area))} median`
      : `${places.length} campus areas · Contiguous United States`;
  }
  map.onpointerover = map.onfocusin = e => label(campusAt(e) || current);
  map.onpointerleave = map.onfocusout = () => label(current);
  return (selected, regionRows) => {
    current = selected;
    summaries = new Map(places.map(p => [p.campus, []]));
    for (const s of regionRows) summaries.get(s.university).push(s.price);
    for (const region of map.querySelectorAll('[data-campus]')) {
      const active = selected === region.dataset.campus;
      region.classList.toggle('chosen', active);
      if (region.matches('.pin')) region.setAttribute('aria-pressed', active);
    }
    label(selected);
  };
}
