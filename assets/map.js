import { median } from './data.js';
import { el, esc, shortName, price, sales, icon } from './display.js';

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

// Change the view box so pins, boundaries and click targets share a coordinate system.
function enableZoom(svg, height, places, selected) {
  const levels = [1, 1.65, 2.6, 4];
  let level = 0;
  let center = [450, height/2];
  const clamp = (n, low, high) => Math.max(low, Math.min(n, high));
  function redraw() {
    const zoom = levels[level];
    const w = 936 / zoom;
    const h = (height + 36) / zoom;
    const x = clamp(center[0] - w/2, -18, 918 - w);
    const y = clamp(center[1] - h/2, -18, height + 18 - h);
    center = [x + w/2, y + h/2];
    svg.setAttribute('viewBox', [x,y,w,h].join(' '));
    svg.classList.toggle('zoomed', level > 0);
    svg.style.setProperty('--pin-scale', 1 / Math.sqrt(zoom));
    el('zoom-out').disabled = level === 0;
    el('zoom-in').disabled = level === levels.length - 1;
  }
  el('zoom-in').onclick = () => {
    if (!level) center = places.get(selected()) || [
      median([...places.values()].map(p => p[0])), median([...places.values()].map(p => p[1]))
    ];
    level++;
    redraw();
  };
  el('zoom-out').onclick = () => {
    level--;
    redraw();
  };
  let drag = null;
  svg.onpointerdown = event => {
    if (level && event.isPrimary && event.button === 0) {
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, center };
    }
  };
  svg.onpointermove = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = drag.x - e.clientX;
    const dy = drag.y - e.clientY;
    if (Math.hypot(dx,dy) < 4) return;
    svg.setPointerCapture(e.pointerId);
    const scale = svg.viewBox.baseVal.width / svg.clientWidth;
    center = [drag.center[0] + dx * scale, drag.center[1] + dy * scale];
    redraw();
  };
  svg.onpointerup = svg.onpointercancel = svg.onpointerleave = () => { drag = null; };
  svg.onfocusin = event => {
    const point = places.get(event.target.dataset.campus);
    if (level && point && !drag && event.target.matches(':focus-visible')) {
      center = point;
      redraw();
    }
  };
  redraw();
  return campus => {
    if (campus) center = places.get(campus);
    else level = 0;
    redraw();
  };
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
    const left = ['WI','IA','IL','GA'].includes(place.state);
    return `<g class="pin" data-campus="${esc(place.campus)}" role="button" tabindex="0"
       aria-label="${esc(place.campus)}" transform="translate(${x} ${y})">
       <g class="pin-mark"><circle class="hit" r="13"/><circle class="dot" r="9"/>
       <text x="${left ? -15 : 15}" y="6" text-anchor="${left ? 'end' : 'start'}">${place.state}</text></g></g>`;
  }).join('');

  const map = el('map');
  const coords = new Map(places.map(p => [p.campus, xy(p.point)]));
  map.innerHTML = `<svg id="atlas" viewBox="-18 -18 936 ${h + 36}" role="group" aria-label="US campus areas">${statePaths}${pins}</svg>
    <div class="zoom">
      <button aria-label="Zoom in" title="Zoom in" id="zoom-in">${icon('plus')}</button>
      <button aria-label="Zoom out" title="Zoom out" id="zoom-out">${icon('minus')}</button>
    </div>
    <div id="tip" aria-hidden="true" hidden></div>`;
  const campusAt = e => e.target.closest('[data-campus]')?.dataset.campus;
  map.onclick = e => { if (campusAt(e)) select(campusAt(e)); };
  map.onkeydown = e => {
    if (campusAt(e) && (e.key === ' ' || e.key === 'Enter')) {
      e.preventDefault();
      select(campusAt(e));
    }
  };

  let current = '';
  const moveTo = enableZoom(el('atlas'), h, coords, () => current);
  const labels = new Map();
  const tip = el('tip');
  const hide = () => { tip.hidden = true; };
  function showTip(e) {
    const name = campusAt(e);
    if (!name || e.pointerType === 'touch' || e.buttons) return hide();
    const point = new DOMPoint(...coords.get(name)).matrixTransform(el('atlas').getScreenCTM());
    const bounds = map.getBoundingClientRect();
    tip.innerHTML = `<b>${shortName(name)}</b>${labels.get(name)}`;
    tip.hidden = false;
    const left = point.x - bounds.left - tip.offsetWidth/2;
    const top = Math.max(0, Math.min(bounds.height, point.y - bounds.top));
    tip.style.left = Math.max(0, Math.min(left, bounds.width - tip.offsetWidth)) + 'px';
    tip.style.top = (top > tip.offsetHeight + 16 ? top - tip.offsetHeight - 16 : top + 16) + 'px';
  }
  map.onpointerover = map.onfocusin = showTip;
  map.onpointerleave = map.onpointerdown = map.onfocusout = hide;

  return (selected, regionRows, reset) => {
    hide();
    if (current !== selected || reset) moveTo(selected);
    current = selected;
    const summaries = new Map(places.map(p => [p.campus, []]));
    for (const s of regionRows) summaries.get(s.university).push(s.price);
    for (const [name, prices] of summaries) {
      const detail = prices.length ? price(median(prices)) + ' median · ' + sales(prices.length) : 'No sales';
      labels.set(name, detail);
    }
    for (const region of map.querySelectorAll('[data-campus]')) {
      const active = selected === region.dataset.campus;
      region.classList.toggle('chosen', active);
      region.classList.toggle('muted', !summaries.get(region.dataset.campus).length);
      if (region.matches('.pin')) region.setAttribute('aria-pressed', active);
    }
    el('map-note').innerHTML = selected
      ? `<b>${shortName(selected)} area</b> · ${labels.get(selected)}`
      : 'Campus area <span>Zoom in to drag the map</span>';
  };
}
