// Pages of the wiki: contents, search, tick boxes kept in the browser, pictures, dial converter.
{
const T = window.T;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const store = {
  get(k) { try { return localStorage.getItem('ozr-' + k); } catch { return null; } },
  set(k, v) { try { v ? localStorage.setItem('ozr-' + k, v) : localStorage.removeItem('ozr-' + k); } catch { /* private window */ } },
};

const num = (v, d) => v.toLocaleString(document.documentElement.lang, { maximumFractionDigits: d, minimumFractionDigits: d });
const unit = (u) => T.units[u] || u;

// ---- contents
const side = $('#side'), menu = $('#menu'), here = $('[aria-current]', side);
menu.onclick = () => {
  side.style.setProperty('--under', $('header').getBoundingClientRect().bottom + 'px');
  menu.setAttribute('aria-expanded', side.classList.toggle('open'));
  document.documentElement.classList.toggle('held', side.classList.contains('open'));
};
if (here) side.scrollTop = here.offsetTop - side.clientHeight / 2;

// ---- search: every section of every page (window.SEARCH)
const fold = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const parts = window.SEARCH.map(([id, page, title, text]) => ({ id, page, title, text, t: fold(title), b: fold(text) }));
const find = $('#find'), hits = $('#hits');
function search() {
  const words = fold(find.value).split(/\s+/).filter((w) => w.length > 1);
  hits.hidden = !words.length;
  if (!words.length) return;
  const found = parts.filter((x) => words.every((w) => x.t.includes(w) || x.b.includes(w)))
    .map((x) => ({ x, s: words.reduce((s, w) => s + (x.t.includes(w) ? 20 : 0) + Math.min(9, x.b.split(w).length - 1), 0) }))
    .sort((a, b) => b.s - a.s).slice(0, 14);
  hits.replaceChildren(...(found.length ? found.map(({ x }) => hit(x, words[0])) : [Object.assign(document.createElement('p'), { textContent: T.none })]));
}
function hit(x, w) {
  const a = document.createElement('a'), b = document.createElement('b');
  a.href = x.id;
  b.textContent = x.title === x.page ? x.page : x.page + T.sep + x.title;
  a.append(b);
  const i = x.b.indexOf(w);
  if (i >= 0 && x.b.length === x.text.length) {
    const m = document.createElement('mark');
    m.textContent = x.text.slice(i, i + w.length);
    const from = i > 40 ? x.text.indexOf(' ', i - 40) + 1 : 0;
    const end = x.text.lastIndexOf(' ', i + 80);
    a.append(x.text.slice(Math.min(from, i), i), m, x.text.slice(i + w.length, Math.max(end, i + w.length)));
  }
  return a;
}
find.oninput = search;
find.onfocus = search;
find.onkeydown = (e) => {
  const all = $$('a', hits), i = all.findIndex((a) => a.classList.contains('on'));
  if (e.key === 'Escape') { hits.hidden = true; return; }
  if (e.key === 'Enter' && all.length) { location.href = (all[i] || all[0]).href; hits.hidden = true; find.blur(); return; }
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  e.preventDefault();
  all[i]?.classList.remove('on');
  const n = all[(i + (e.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length];
  n?.classList.add('on'); n?.scrollIntoView({ block: 'nearest' });
};
document.addEventListener('click', (e) => { if (!e.target.closest('.find') || e.target.closest('#hits a')) hits.hidden = true; });

// ---- tick boxes
const p = $('article'), boxes = $$('input[type=checkbox]', p);
for (const b of boxes) { b.checked = !!store.get(b.id); b.onchange = () => store.set(b.id, b.checked ? '1' : ''); }
if (boxes.length) {
  const r = Object.assign(document.createElement('button'), { className: 'reset', textContent: T.untick });
  r.onclick = () => boxes.forEach((b) => { b.checked = false; store.set(b.id, ''); });
  $('.near', p).before(r);
}

// ---- pictures full size
const big = $('#big');
document.addEventListener('click', (e) => {
  if (e.target.matches('figure img')) { $('img', big).src = e.target.src; $('img', big).alt = e.target.alt; big.showModal(); }
  else if (e.target.closest('#big')) big.close();
});

// ---- dial converter: needle <-> value
const DIALS = {
  temp: { needle: (v) => v / 3, value: (n) => n * 3, u: '°C', d: 0 },
  arm: { needle: (v) => v / 0.06, value: (n) => n * 0.06, u: unit('% du nominal'), d: 2 },
  speed: { needle: (v) => v / 36, value: (n) => n * 36, u: unit('tr/min'), d: 0 },
  flow: { needle: (v) => v / 100, value: (n) => n * 100, u: unit('m³/h'), d: 0 },
};
const dial = $('#dial'), needle = $('#needle');
if (dial) {
  const read = () => {
    const d = DIALS[dial.value], n = Math.min(100, Math.max(0, +needle.value || 0));
    $('#dial-out').textContent = num(d.value(n), d.d) + ' ' + d.u;
    $('#dial-i').style.left = n + '%';
  };
  dial.onchange = needle.oninput = read; read();
  // saturation of water, kgf/cm² (ata) -> °C: the simulator's own steam table
  const kgf = $('#kgf'), sat = window.WIKI.sat;
  const press = () => {
    const p = Math.min(90, Math.max(1, +kgf.value || 1)), i = Math.max(1, sat.findIndex((r) => r[0] >= p));
    const [a, b] = [sat[i - 1], sat[i]], k = Math.log(p / a[0]) / Math.log(b[0] / a[0]);
    const t = a[1] + k * (b[1] - a[1]);
    $('#kgf-out').textContent = T.press.replace('{mpa}', num(p * 0.0980665, 2)).replace('{t}', num(t, 0)).replace('{n}', num(t / 3, 0));
  };
  kgf.oninput = press; press();
}
}
