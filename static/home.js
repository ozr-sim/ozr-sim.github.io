// Home page: map of the core with the rods as recorded at 01:22:30, and the АЗ-5 replay.
{
const T = window.T, { fuel, rods } = window.CORE, $ = (id) => document.getElementById(id);
const cv = $('core'), tip = $('tip'), clock = $('clock'), btn = $('az5'), log = $('log');
const N = 48, PAD = 1.5, STROKE = 700;   // cells across, margin in cells, rod travel in cm
const SPEED = STROKE / 18.5;             // cm/s: full travel in 18 to 20 s (INSAG-7)
const JAM = 7;                           // s after АЗ-5 when the rods stop, 2.5 to 3 m in
const AT = [-4, 0, 3, 6, 7, 9, 20];      // s from 01:23:40, one per T.events
const COLOUR = { green: '#4fae78', red: '#d8483b', yellow: '#dcbf45', blue: '#6fa8ef' };
const put = (s, kv) => s.replace(/\{(\w+)\}/g, (_, k) => kv[k]);
const time = (s) => `01:${String(23 + Math.floor((40 + s) / 60)).padStart(2, '0')}:${String((40 + s) % 60).padStart(2, '0')}`;
let hover = null, t = null, t0 = 0, next = 0;

const depth = ([, , kind, cm]) => {      // insertion in cm at time t of the replay
  if (t === null || kind === 'yellow' || kind === 'blue') return Math.max(cm, 0);
  return Math.min(STROKE, Math.max(cm, 0) + SPEED * Math.min(Math.max(t, 0), JAM));
};

function draw() {
  const size = cv.clientWidth, dpr = devicePixelRatio || 1, g = cv.getContext('2d');
  cv.width = cv.height = Math.round(size * dpr);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const c = size / (N + 2 * PAD), at = (i) => (i + PAD + 0.5) * c, s = c * 1.5;
  g.fillStyle = '#39434a';
  for (const [x, y] of fuel) g.fillRect(at(x) - c * 0.36, at(y) - c * 0.36, c * 0.72, c * 0.72);
  for (const r of rods) {
    const [x, y, kind] = r, x0 = at(x) - s / 2, y0 = at(y) - s / 2, f = depth(r) / STROKE;
    g.fillStyle = '#14181b'; g.fillRect(x0 - 1, y0 - 1, s + 2, s + 2);
    if (kind === 'blue') {
      g.strokeStyle = COLOUR.blue; g.lineWidth = 1.5;
      g.beginPath(); g.arc(at(x), at(y), s * 0.36, 0, 7); g.stroke();
    } else {                             // the absorber is a bar entering the cell
      g.fillStyle = COLOUR[kind];
      g.globalAlpha = 0.3; g.fillRect(x0, y0, s, s); g.globalAlpha = 1;
      g.fillRect(x0, kind === 'yellow' ? y0 + s * (1 - f) : y0, s, s * f);
    }
    if (r === hover) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(x0 - 2, y0 - 2, s + 4, s + 4); }
  }
}

function describe() {
  if (!hover) { tip.textContent = T.point; return; }
  const [x, y, kind] = hover, cm = Math.round(depth(hover));
  const m = (cm / 100).toLocaleString(document.documentElement.lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  tip.textContent = put(T.cell, { x, y, role: T.role[kind], pos: kind === 'blue' ? '' : cm > 0 ? put(T.into, { m }) : T.out });
}

function pick(e) {
  const b = cv.getBoundingClientRect(), c = b.width / (N + 2 * PAD);
  const gx = (e.clientX - b.left) / c - PAD - 0.5, gy = (e.clientY - b.top) / c - PAD - 0.5;
  const near = rods.map((r) => [Math.hypot(r[0] - gx, r[1] - gy), r]).sort((p, q) => p[0] - q[0])[0];
  hover = near[0] < 2.2 ? near[1] : null;
  describe(); draw();
}

function frame(now) {
  t = AT[0] + (now - t0) / 1000;
  for (; next < AT.length && t >= AT[next]; next++) {
    const li = document.createElement('li'), b = document.createElement('b'), p = document.createElement('span');
    b.textContent = time(AT[next]); p.textContent = T.events[next];
    li.append(b, p); log.append(li);
  }
  clock.textContent = time(Math.max(AT[0], Math.min(20, Math.floor(t))));
  describe(); draw();
  if (t < 20) return requestAnimationFrame(frame);
  btn.disabled = false; btn.className = 'back'; btn.textContent = T.again;
}

btn.onclick = () => {
  if (t === null) {
    btn.disabled = true; btn.className = 'down';
    t0 = performance.now();
    return requestAnimationFrame(frame);
  }
  t = null; next = 0; log.replaceChildren(); clock.textContent = '01:22:30';
  btn.className = ''; btn.textContent = 'АЗ-5';
  describe(); draw();
};
cv.onpointermove = cv.onpointerdown = pick;
cv.onpointerleave = () => { hover = null; describe(); draw(); };
const fit = new ResizeObserver(draw);
fit.observe(cv);
describe();
}
