// Leichte SVG-Diagramme mit Hover-Tooltip (Linie, Balken, Ring)
import { esc, fmt } from './ui.js';

function niceRange(min, max, pad = 0.08) {
  if (min === max) { min -= 1; max += 1; }
  const p = (max - min) * pad;
  return [min - p, max + p];
}

function ticks(min, max, n = 4) {
  const step = (max - min) / n;
  return Array.from({ length: n + 1 }, (_, i) => min + i * step);
}

function attachHover(el, svg, points, W, render) {
  const tip = document.createElement('div');
  tip.className = 'tooltip hidden';
  el.appendChild(tip);
  const hl = svg.querySelector('.hover-line');
  const hm = svg.querySelector('.hover-marker');
  const move = (clientX) => {
    const r = svg.getBoundingClientRect();
    const x = ((clientX - r.left) / r.width) * W;
    let best = points[0], bd = Infinity;
    for (const p of points) { const d = Math.abs(p.x - x); if (d < bd) { bd = d; best = p; } }
    if (!best) return;
    tip.classList.remove('hidden');
    tip.innerHTML = render(best);
    tip.style.left = `${(best.x / W) * r.width}px`;
    tip.style.top = `${(best.y / svg.viewBox.baseVal.height) * r.height}px`;
    if (hl) { hl.setAttribute('x1', best.x); hl.setAttribute('x2', best.x); hl.style.display = ''; }
    if (hm) { hm.setAttribute('cx', best.x); hm.setAttribute('cy', best.y); hm.style.display = ''; }
  };
  const leave = () => { tip.classList.add('hidden'); if (hl) hl.style.display = 'none'; if (hm) hm.style.display = 'none'; };
  svg.addEventListener('pointermove', (e) => move(e.clientX));
  svg.addEventListener('pointerdown', (e) => move(e.clientX));
  svg.addEventListener('pointerleave', leave);
}

// data: [{x: label/date, y: number}], opts: {unit, target, height, decimals, color}
export function lineChart(el, data, { unit = '', target = null, targetLabel = 'Ziel', height = 180, decimals = 1, color = null, dateLabels = true } = {}) {
  el.classList.add('chart');
  if (!data.length) { el.innerHTML = '<div class="empty small">Noch keine Daten – trage deine ersten Werte ein.</div>'; return; }
  const W = Math.max(260, Math.round(el.clientWidth || 600)), H = height, PL = 40, PR = 12, PT = 12, PB = 24;
  const ys = data.map((d) => d.y).concat(target != null ? [target] : []);
  const [min, max] = niceRange(Math.min(...ys), Math.max(...ys));
  const sx = (i) => PL + (data.length === 1 ? (W - PL - PR) / 2 : (i / (data.length - 1)) * (W - PL - PR));
  const sy = (v) => PT + (1 - (v - min) / (max - min)) * (H - PT - PB);
  const pts = data.map((d, i) => ({ x: sx(i), y: sy(d.y), d }));
  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join('');
  const area = `${path}L${pts.at(-1).x},${H - PB}L${pts[0].x},${H - PB}Z`;
  const tk = ticks(min, max, 3);
  const labelIdx = data.length <= 6 ? data.map((_, i) => i) : [0, Math.floor((data.length - 1) / 2), data.length - 1];
  const stroke = color ? `style="stroke:${color}"` : '';
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Verlauf">
    <defs><linearGradient id="areaGrad" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${color || '#22c55e'}" stop-opacity=".22"/><stop offset="1" stop-color="${color || '#22c55e'}" stop-opacity="0"/></linearGradient></defs>
    ${tk.map((t) => `<line class="grid-line" x1="${PL}" x2="${W - PR}" y1="${sy(t)}" y2="${sy(t)}"/><text class="axis-label" x="${PL - 6}" y="${sy(t) + 4}" text-anchor="end">${fmt.n(t, max - min < 5 ? 1 : 0)}</text>`).join('')}
    ${target != null ? `<line class="target-line" x1="${PL}" x2="${W - PR}" y1="${sy(target)}" y2="${sy(target)}"/><text class="axis-label" x="${W - PR}" y="${sy(target) - 5}" text-anchor="end">${esc(targetLabel)} ${fmt.n(target, decimals)}${esc(unit)}</text>` : ''}
    <path class="area" d="${area}"/>
    <path class="series" d="${path}" ${stroke}/>
    ${pts.length <= 40 ? pts.map((p) => `<circle class="marker" cx="${p.x}" cy="${p.y}" r="4" ${color ? `style="fill:${color}"` : ''}/>`).join('') : ''}
    ${labelIdx.map((i) => `<text class="axis-label" x="${pts[i].x}" y="${H - 6}" text-anchor="${i === 0 && data.length > 1 ? 'start' : i === data.length - 1 && data.length > 1 ? 'end' : 'middle'}">${esc(dateLabels ? fmt.short(data[i].x) : data[i].x)}</text>`).join('')}
    <line class="hover-line" x1="0" x2="0" y1="${PT}" y2="${H - PB}" style="display:none"/>
    <circle class="marker hover-marker" r="6" style="display:none"/>
    <rect x="${PL}" y="0" width="${W - PL - PR}" height="${H}" fill="transparent"/>
  </svg>`;
  attachHover(el, el.querySelector('svg'), pts, W, (p) => `<b>${fmt.n(p.d.y, decimals)} ${esc(unit)}</b><br><span class="muted">${esc(dateLabels ? fmt.date(p.d.x) : p.d.x)}</span>`);
}

// data: [{x, y, label}], opts: {target, unit}
export function barChart(el, data, { unit = '', target = null, height = 170, decimals = 0, dateLabels = true, overIsBad = true } = {}) {
  el.classList.add('chart');
  if (!data.length) { el.innerHTML = '<div class="empty small">Noch keine Daten.</div>'; return; }
  const W = Math.max(260, Math.round(el.clientWidth || 600)), H = height, PL = 40, PR = 10, PT = 12, PB = 24;
  const max = Math.max(...data.map((d) => d.y), target || 0) * 1.1 || 1;
  const bw = (W - PL - PR) / data.length;
  const sy = (v) => PT + (1 - v / max) * (H - PT - PB);
  const tk = ticks(0, max, 3);
  const pts = data.map((d, i) => ({ x: PL + bw * i + bw / 2, y: sy(d.y), d }));
  const barW = Math.max(3, Math.min(28, bw - 4));
  const labelIdx = data.length <= Math.floor(W / 70) ? data.map((_, i) => i) : [0, Math.floor(data.length / 2), data.length - 1];
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Balkendiagramm">
    ${tk.map((t) => `<line class="grid-line" x1="${PL}" x2="${W - PR}" y1="${sy(t)}" y2="${sy(t)}"/><text class="axis-label" x="${PL - 6}" y="${sy(t) + 4}" text-anchor="end">${fmt.n(t)}</text>`).join('')}
    ${pts.map((p) => { const h = Math.max(0, H - PB - p.y); const over = overIsBad && target && p.d.y > target * 1.05; return `<path class="bar-rect ${over ? 'over' : ''}" d="M${p.x - barW / 2},${H - PB}V${p.y + Math.min(4, h)}q0,-4 4,-4h${barW - 8}q4,0 4,4V${H - PB}Z"/>`; }).join('')}
    ${target ? `<line class="target-line" x1="${PL}" x2="${W - PR}" y1="${sy(target)}" y2="${sy(target)}"/><text class="axis-label" x="${W - PR}" y="${sy(target) - 5}" text-anchor="end">Ziel ${fmt.n(target)}${esc(unit)}</text>` : ''}
    ${labelIdx.map((i) => `<text class="axis-label" x="${pts[i].x}" y="${H - 6}" text-anchor="middle">${esc(dateLabels ? fmt.short(data[i].x) : data[i].x)}</text>`).join('')}
    <rect x="${PL}" y="0" width="${W - PL - PR}" height="${H}" fill="transparent"/>
  </svg>`;
  attachHover(el, el.querySelector('svg'), pts, W, (p) => `<b>${fmt.n(p.d.y, decimals)} ${esc(unit)}</b><br><span class="muted">${esc(p.d.label || (dateLabels ? fmt.date(p.d.x) : p.d.x))}</span>`);
}

export function ring(value, max, { size = 120, stroke = 10, color = 'var(--accent)', label = '', sub = '' } = {}) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, max ? value / max : 0));
  const over = max && value > max * 1.05;
  return `<div class="ring" style="width:${size}px;height:${size}px">
    <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true" style="transform:rotate(-90deg)">
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--card-2)" stroke-width="${stroke}"/>
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${over ? 'var(--warn)' : color}" stroke-width="${stroke}" stroke-linecap="round"
        stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - pct)}" style="transition:stroke-dashoffset .6s ease"/>
    </svg>
    <div class="ring-label">${label}${sub ? `<div class="tiny muted">${sub}</div>` : ''}</div></div>`;
}

export function progressBar(value, max, color) {
  const pct = Math.max(0, Math.min(100, max ? (value / max) * 100 : 0));
  return `<div class="bar ${max && value > max * 1.05 ? 'over' : ''}"><i style="width:${pct}%;${color ? `background:${color}` : ''}"></i></div>`;
}

export function macroBlock(totals, targets) {
  const m = [['protein', 'Eiweiss', 'var(--c-protein)'], ['carbs', 'Kohlenhydrate', 'var(--c-carbs)'], ['fat', 'Fett', 'var(--c-fat)']];
  return `<div class="macro-row">${m.map(([k, n, c]) => `<div class="macro">
    <div class="label"><span class="dot" style="background:${c}"></span>${n}</div>
    <div class="num" style="font-weight:750;margin:3px 0 6px">${fmt.n(totals[k])}<span class="muted small"> / ${fmt.n(targets?.[k])} g</span></div>
    ${progressBar(totals[k], targets?.[k], c)}</div>`).join('')}</div>`;
}
