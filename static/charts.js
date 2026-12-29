// Curves of the simulator (window.WIKI, docs/wiki/data.js), drawn in every .chart; sentences in window.T.
{
const SAY = window.T;
const fmt = (v, d) => v.toLocaleString(document.documentElement.lang, { maximumFractionDigits: d, minimumFractionDigits: d });
const unit = (u) => SAY.units[u] || u;
const NS = 'http://www.w3.org/2000/svg';
const svg = (n, a, t) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (t !== undefined) e.textContent = t; return e; };
function draw(box) {
  const raw = window.WIKI[box.dataset.chart];
  if (!raw) return;
  const c = { ...raw, unit: unit(raw.unit), series: raw.series.map((s) => ({ ...s, name: SAY.names[s.name] || s.name, unit: unit(s.unit) })) };
  box.replaceChildren();
  const cols = getComputedStyle(box).display === 'grid' ? getComputedStyle(box).gridTemplateColumns.split(' ') : [box.clientWidth];
  const w = parseFloat(cols[0]), L = 52, R = 14, T = 12, B = 22, H = 150;
  const t0 = c.t[0], t1 = c.t.at(-1), x = (t) => L + (t - t0) / (t1 - t0) * (w - L - R);
  const panels = c.series.map((s) => {
    const y = (v) => T + (1 - (v - s.min) / (s.max - s.min)) * (H - T - B);
    const g = svg('svg', { viewBox: `0 0 ${w} ${H}`, role: 'img', 'aria-label': s.name + ', ' + s.unit });
    for (const v of s.ticks) g.append(svg('line', { class: 'grid', x1: L, x2: w - R, y1: y(v), y2: y(v) }), svg('text', { x: L - 8, y: y(v) + 4, 'text-anchor': 'end' }, fmt(v, s.td ?? 0)));
    for (const t of c.ticks) if (w > 560 || c.ticks.indexOf(t) % 2 === 0) g.append(svg('text', { x: x(t), y: H - 4, 'text-anchor': x(t) > w - R - 14 ? 'end' : 'middle' }, t + ' ' + c.unit));
    g.append(svg('path', { class: 'line', pathLength: 1, d: s.v.map((v, i) => (i ? 'L' : 'M') + x(c.t[i]).toFixed(1) + ' ' + y(Math.min(s.max, Math.max(s.min, v))).toFixed(1)).join('') }));
    const cross = svg('line', { class: 'cross', y1: T, y2: H - B, visibility: 'hidden' });
    g.append(cross);
    const h = document.createElement('h3'), o = document.createElement('output');
    h.append(s.name + ', ' + s.unit, o);
    const cell = document.createElement('div');
    cell.className = 'cell';
    cell.append(h, g);
    box.append(cell);
    return { s, g, cross, o };
  });
  const move = (e) => {
    const r = panels[0].g.getBoundingClientRect(), t = t0 + ((e.clientX - r.left) - L) / (w - L - R) * (t1 - t0);
    const i = c.t.reduce((b, v, k) => Math.abs(v - t) < Math.abs(c.t[b] - t) ? k : b, 0);
    for (const p of panels) {
      p.cross.setAttribute('x1', x(c.t[i])); p.cross.setAttribute('x2', x(c.t[i])); p.cross.setAttribute('visibility', 'visible');
      p.o.textContent = fmt(c.t[i], c.td ?? 1) + ' ' + c.unit + SAY.sep + fmt(p.s.v[i], p.s.d) + ' ' + p.s.unit;
    }
  };
  for (const p of panels) { p.g.onpointermove = move; p.g.onpointerdown = move; }
  const d = document.createElement('details'), sum = document.createElement('summary'), wrap = document.createElement('div'), tb = document.createElement('table');
  sum.textContent = SAY.table; wrap.className = 'scroll';
  const row = (cells, tag) => { const tr = document.createElement('tr'); for (const v of cells) tr.append(Object.assign(document.createElement(tag), { textContent: v })); tb.append(tr); };
  row([SAY.time, ...c.series.map((s) => s.name + ', ' + s.unit)], 'th');
  const step = Math.max(1, Math.round(c.t.length / 24));
  c.t.forEach((t, i) => { if (i % step === 0 || i === c.t.length - 1) row([fmt(t, c.td ?? 1) + ' ' + c.unit, ...c.series.map((s) => fmt(s.v[i], s.d))], 'td'); });
  wrap.append(tb); d.append(sum, wrap); box.append(d);
}
for (const c of document.querySelectorAll('.chart')) draw(c);
let last = innerWidth;
const redraw = new ResizeObserver(() => { if (innerWidth !== last) { last = innerWidth; for (const c of document.querySelectorAll('.chart')) draw(c); } });
redraw.observe(document.body);
}
