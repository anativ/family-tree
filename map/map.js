(() => {
const $ = id => document.getElementById(id);
const {people, get, he, yearOf} = Family;
const stage = $('stage'), sea = $('sea'), ctx = sea.getContext('2d'), marks = $('marks'), panel = $('panel'), card = $('card');
const small = matchMedia('(max-width: 760px)'), calm = matchMedia('(prefers-reduced-motion: reduce)');
const FIRST = 1800, LAST = 2026, HOME = 'ארץ ישראל';
const FAMILIES = ['bromberg-halpin', 'kuker', 'nativ-halevi', 'dain-kogan'];

function el(tag, props = {}, ...kids) {
  const {data, ...rest} = props, e = Object.assign(document.createElement(tag), rest);
  Object.assign(e.dataset, data);
  e.append(...kids.flat().filter(k => k != null && k !== false && k !== ''));
  return e;
}
const icon = name => { const t = document.createElement('template'); t.innerHTML = `<svg class="symbol" aria-hidden="true"><use href="#i-${name}"/></svg>`; return t.content.firstChild; };
const ltr = s => `\u2066${s}\u2069`;
const many = (n, one, more) => n === 1 ? one : `${n} ${more}`;

// ——— הטלה: Natural Earth, סביב קו אורך 30 מזרח. זהה ל־build-world.js ———
const RAD = Math.PI / 180, SCALE = 400;
function project(lat, lon) {
  let l = lon - 30; if (l < -180) l += 360; if (l > 180) l -= 360;
  l *= RAD; const p = lat * RAD, a = p * p, b = a * a;
  return [SCALE * l * (.8707 - .131979 * a + b * (-.013791 + b * (.003971 * a - .001529 * b))),
    -SCALE * p * (1.007226 + a * (.015085 + b * (-.044475 + .028874 * a - .005916 * b)))];
}
const land = new Path2D(WORLD.land), borders = new Path2D(WORLD.borders);
const places = new Map(Object.entries(PLACES).map(([id, [name, lat, lon, country, note]]) => {
  const [x, y] = project(lat, lon);
  return [id, {id, name, country, note, x, y, home: country === 'ישראל' || id === 'hebron'}];
}));
const lands = LANDS.map(([name, lat, lon, from]) => { const [x, y] = project(lat, lon); return {name, x, y, from}; });

// ——— המסלולים ———
const trips = new Map();
function readRoutes() {
  for (const [tree, list] of Object.entries(ROUTES)) for (const [raw, text] of Object.entries(list)) {
    const p = get(`${tree}/${raw}`);
    if (!p) continue;
    const stops = text.split(', ').map(s => {
      const [, id, sign, year] = s.match(/^(\w+) ([*~?]*)(\d+)$/);
      return {place: places.get(id), year: +year, about: sign.includes('~'), hidden: sign.includes('?'), guess: sign.includes('*')};
    });
    const lost = p.holocaust || p.records.some(r => r.facts.some(f => f.kind === 'killed'));
    // גורל לא ידוע: מי שהקשר איתו אבד במזרח אירופה לא מופיע אחרי 1939
    const vanished = !p.death && !lost && stops[0].year > 1865 && ['פולין', 'בלארוס'].includes(stops.at(-1).place.country);
    const end = +yearOf(p.death) || (lost ? 1942 : vanished ? 1939 : Math.max(stops.at(-1).year + 25, (+yearOf(p.birth) || stops[0].year) + 70));
    // ענפי קוקר, דיסקין וסגל רשומים גם בעץ ברומברג, אבל אלה אבות של משפחת קוקר
    const tone = p.trees.includes('kuker') && p.tone === 'bromberg-halpin' || /^bromberg-halpin\/(kels|knch|kydk|ksha|kmos|kmh|kish)$/.test(p.id) ? 'kuker' : p.tone;
    trips.set(p.id, {p, stops, end: Math.min(end, LAST), lost, tone});
  }
}
const at = (t, year) => {   // איפה היה האדם בשנה מסוימת
  if (year < t.stops[0].year || year > t.end) return null;
  let s = null; for (const x of t.stops) if (x.year <= year) s = x;
  return s.place;
};
const when = s => s.hidden ? '' : s.about ? `בערך ${s.year}` : String(s.year);

// הענפים שנמשכים היום: אנשים בלי תאריך פטירה, לפי הארץ שבה חיו הוריהם. רק מספר, בלי שמות ובלי מקום מגורים.
function countToday() {
  const memo = new Map();
  const base = (id, seen = new Set()) => {
    if (memo.has(id)) return memo.get(id);
    if (seen.has(id)) return null;
    seen.add(id);
    const p = get(id), t = trips.get(p.id);
    let r = t ? (t.stops.at(-1).place.home ? 'il' : 'out') : null;
    if (!r) { const near = [...p.parents, ...p.spouses].map(i => base(i, seen)); r = near.includes('il') ? 'il' : near.find(Boolean) || null; }
    if (seen.size < 2 || r) memo.set(id, r);
    return r;
  };
  let home = 0;
  for (const p of people.values()) {
    const b = +yearOf(p.birth);
    // מי שלאחד מילדיו או מבני זוגו יש מסלול ישן שייך לדור קודם, גם אם תאריך הפטירה שלו לא רשום
    if ([...p.children, ...p.spouses].some(i => trips.get(i)?.stops[0].year < 1915)) continue;
    if (!trips.has(p.id) && !p.death && !p.fate && !(b && b < 1930) && base(p.id) === 'il') home++;
  }
  return home;
}

// ——— מצב ———
let view = {mode: 'all', fam: '', year: LAST, chapter: 0, person: null, place: null};
let cam = {x: 0, y: 0, k: 1}, W = 0, H = 0, spots = [], arcs = [], today = 0, me = null;
const inFam = t => !view.fam || t.tone === view.fam;

function ancestors(id) {   // דור אחר דור, כולל האדם עצמו
  const gens = [[get(id).id]], seen = new Set(gens[0]);
  while (gens.at(-1).length) {
    const next = [];
    for (const x of gens.at(-1)) for (const q of get(x).parents) if (!seen.has(q)) { seen.add(q); next.push(q); }
    gens.push(next);
  }
  gens.pop();
  return gens;
}

// מי על המפה עכשיו, ואילו מעברים להראות
function cast() {
  const count = new Map(), moves = [];
  const put = (place, id) => { if (!count.has(place)) count.set(place, new Set()); count.get(place).add(id); };
  const hop = (t, i, strong) => moves.push({a: t.stops[i - 1].place, b: t.stops[i].place, tone: t.tone, id: t.p.id, strong, guess: t.stops[i].guess || t.stops[i - 1].guess});
  if (view.mode === 'time') {
    const c = CHAPTERS[view.chapter], who = new Set(view.free ? [] : c.who || []);
    for (const t of trips.values()) {
      if (!inFam(t)) continue;
      const here = at(t, view.year);
      if (here) put(here, t.p.id);
      t.stops.forEach((s, i) => {
        if (!i || s.year > view.year) return;
        const strong = view.free ? view.year - s.year < 9 : who.has(t.p.id) && s.year >= c.from;
        if (strong || view.year - s.year < 40 || c.today) hop(t, i, strong);
      });
    }
    // המקום שממנו יצאו נשאר על המפה גם כשלא נשאר בו איש
    for (const m of moves) if (m.strong) for (const p of [m.a, m.b]) if (!count.has(p)) count.set(p, new Set());
    if (c.today && !view.free) {   // כל הדרכים שהובילו לכאן, והארץ כעיגול אחד
      const il = places.get('israel');
      for (const m of moves) { if (m.a.home) m.a = il; if (m.b.home) m.b = il; count.set(m.a, new Set()).set(m.b, new Set()); }
      if (!view.fam) count.set(il, Object.assign(new Set(), {today}));
    }
  } else {
    const chosen = view.person ? new Set(ancestors(view.person).flat()) : null;
    for (const t of trips.values()) {
      if (chosen ? !chosen.has(t.p.id) : !inFam(t)) continue;
      t.stops.forEach((s, i) => { put(s.place, t.p.id); if (i) hop(t, i, !!chosen); });
    }
  }
  return {count, moves};
}

// ——— עיגולים וקשתות ———
let shown = {count: new Map(), moves: []}, madeAt = 0;
const radius = n => n ? Math.min(33, 9 + Math.sqrt(n) * 2.7) : 5;
const chief = list => { const n = {}; for (const x of list) n[x] = (n[x] || 0) + 1; return Object.keys(n).sort((a, b) => n[b] - n[a])[0]; };
function layout() {
  madeAt = cam.k; dirty = true;
  const size = p => { const s = shown.count.get(p); return s.today ?? s.size; };
  const queue = [...shown.count.keys()].sort((a, b) => (a.note === 'vague') - (b.note === 'vague') || size(b) - size(a));
  spots = [];
  for (const p of queue) {
    const ids = shown.count.get(p), r = radius(size(p));
    const host = spots.find(s => Math.hypot(s.x - p.x, s.y - p.y) * cam.k < (s.r + r) * .9);
    if (host) { host.members.push(p); for (const i of ids) host.ids.add(i); host.today = host.today ?? ids.today; host.r = radius(host.today ?? host.ids.size); }
    else spots.push({id: p.id, x: p.x, y: p.y, r, members: [p], ids: new Set(ids), today: ids.today});
  }
  const spotOf = new Map(spots.flatMap(s => s.members.map(p => [p, s])));
  for (const s of spots) {
    const first = s.members[0], countries = new Set(s.members.map(p => p.home ? HOME : p.country));
    s.name = s.members.length === 1 ? first.name : first.home ? HOME : countries.size === 1 && s.members.length > 2 ? [...countries][0]
      : s.members.length === 2 ? `${first.name} ו${s.members[1].name}` : `${first.name} והסביבה`;
    s.tone = chief([...s.ids].map(i => trips.get(i).tone)) || 'joint';
    s.vague = s.members.every(p => p.note);
  }
  const pairs = new Map();
  for (const m of shown.moves) {
    const a = spotOf.get(m.a), b = spotOf.get(m.b);
    if (!a || !b || a === b) continue;
    const touch = !!view.place && (view.picked.includes(m.a.id) || view.picked.includes(m.b.id)), key = a.id + '>' + b.id + (touch ? '!' : '');
    if (!pairs.has(key)) pairs.set(key, {a, b, tones: [], touch, ids: new Set(), strong: false, guess: true});
    const e = pairs.get(key);
    e.tones.push(m.tone); e.ids.add(m.id); e.strong ||= m.strong; e.guess &&= m.guess;
  }
  arcs = [...pairs.values()].map((e, i) => {
    const {a, b} = e, dx = b.x - a.x, dy = b.y - a.y, back = (pairs.has(b.id + '>' + a.id) || pairs.has(b.id + '>' + a.id + '!')) && a.id > b.id;
    let nx = -dy, ny = dx; if (ny > 0) { nx = -nx; ny = -ny; }   // הקשת תמיד נוטה צפונה
    const lift = back ? .34 : .17;
    return {...e, tone: chief(e.tones), cx: (a.x + b.x) / 2 + nx * lift, cy: (a.y + b.y) / 2 + ny * lift, phase: (i * .37) % 1};
  }).sort((x, y) => x.touch - y.touch || x.strong - y.strong || y.ids.size - x.ids.size);
  drawMarks();
}

function drawMarks() {
  const old = new Map([...marks.children].map(e => [e.dataset.id, e]));
  for (const s of spots) {
    let e = old.get(s.id);
    if (!e) {
      e = el('button', {type: 'button', className: 'mark', data: {id: s.id}}, el('i'), el('span'));
      marks.append(e);
    }
    old.delete(s.id);
    const n = s.today ?? s.ids.size;
    e.dataset.tone = s.today != null ? 'joint' : s.tone;
    e.classList.toggle('vague', s.vague && s.today == null);
    e.classList.toggle('none', !n); e.dataset.tone ||= 'joint';
    e.classList.toggle('on', s.members.some(p => p.id === view.place));
    e.style.setProperty('--r', s.r + 'px');
    e.firstChild.textContent = n > 1 ? n : '';
    e.lastChild.textContent = s.today != null ? HOME : s.name;
    e.setAttribute('aria-label', `${s.today != null ? HOME : s.name}, ${n ? many(n, 'אדם אחד', 'אנשים') : 'אין איש'}`);
    e.onclick = () => pick(s);
    s.el = e;
  }
  for (const e of old.values()) e.remove();
  // שמות: מהעיגול הגדול לקטן, ורק אם יש מקום
  const boxes = spots.map(s => ({s, x0: s.x * cam.k - s.r, x1: s.x * cam.k + s.r, y0: s.y * cam.k - s.r, y1: s.y * cam.k + s.r}));
  for (const s of [...spots].sort((a, b) => (b.today != null) - (a.today != null) || b.ids.size - a.ids.size)) {
    const w = s.el.lastChild.offsetWidth / 2 + 3, x = s.x * cam.k, y = s.y * cam.k + s.r;
    const spotsFor = [[y + 1, y + 23, ''], [y - 2 * s.r - 23, y - 2 * s.r - 1, 'up']];
    const free = spotsFor.find(([y0, y1]) => !boxes.some(b => b.s !== s && b.x0 < x + w && b.x1 > x - w && b.y0 < y1 && b.y1 > y0));
    s.el.classList.toggle('mute', !free);
    s.el.classList.toggle('up', free?.[2] === 'up');
    if (free) boxes.push({s, x0: x - w, x1: x + w, y0: free[0], y1: free[1]});
  }
  place();
}
const place = () => { for (const s of spots) s.el.style.transform = `translate(${s.x * cam.k + cam.x}px,${s.y * cam.k + cam.y}px)`; };

// ——— ציור ———
let ink = {};
function readInk() {
  const s = getComputedStyle(document.body), probe = el('i', {style: 'position:absolute;visibility:hidden'});
  document.body.append(probe);
  const c = v => { probe.style.color = v; return getComputedStyle(probe).color; };
  ink = {sea: c('var(--sea)'), land: c('var(--land)'), line: c('var(--shore)'), border: c('var(--border)'), text: c('var(--muted)'), font: s.fontFamily};
  for (const t of [...FAMILIES, 'joint']) ink[t] = c(`var(--${t})`);
  probe.remove();
}
const point = (e, t) => { const u = 1 - t; return [u * u * e.a.x + 2 * u * t * e.cx + t * t * e.b.x, u * u * e.a.y + 2 * u * t * e.cy + t * t * e.b.y]; };
function draw(now = 0) {
  const d = Math.min(devicePixelRatio || 1, 2), k = cam.k;
  ctx.setTransform(d, 0, 0, d, 0, 0);
  ctx.fillStyle = ink.sea; ctx.fillRect(0, 0, W, H);
  ctx.setTransform(d * k, 0, 0, d * k, d * cam.x, d * cam.y);
  ctx.lineJoin = 'round';
  ctx.fillStyle = ink.land; ctx.strokeStyle = ink.line; ctx.lineWidth = 1.2 / k;
  ctx.fill(land, 'evenodd'); ctx.stroke(land);
  ctx.strokeStyle = ink.border; ctx.lineWidth = 1 / k; ctx.stroke(borders);
  ctx.setTransform(d, 0, 0, d, 0, 0);
  ctx.fillStyle = ink.text; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.globalAlpha = .62;
  ctx.font = `600 ${small.matches ? 13 : 15}px ${ink.font}`;
  for (const l of lands) if (k >= l.from) {
    const x = l.x * k + cam.x, y = l.y * k + cam.y;
    if (x > -60 && x < W + 60 && y > 0 && y < H && !spots.some(s => Math.abs(s.x * k + cam.x - x) < s.r + 34 && Math.abs(s.y * k + cam.y + 8 - y) < s.r + 20)) ctx.fillText(l.name, x, y);
  }
  ctx.lineCap = 'round';
  const dim = view.mode === 'time' && arcs.some(e => e.strong) ? .2 : .5;
  for (const e of arcs) {
    const touch = e.touch;
    const alpha = view.place ? touch ? .95 : .13 : e.strong ? .95 : dim;
    const w = (e.strong || touch ? 2.4 : 1.6) + Math.sqrt(e.ids.size) * .8;
    ctx.globalAlpha = alpha; ctx.strokeStyle = ctx.fillStyle = ink[e.tone]; ctx.lineWidth = w;
    ctx.setLineDash(e.guess ? [2, w + 5] : []);
    ctx.beginPath(); ctx.moveTo(e.a.x * k + cam.x, e.a.y * k + cam.y);
    ctx.quadraticCurveTo(e.cx * k + cam.x, e.cy * k + cam.y, e.b.x * k + cam.x, e.b.y * k + cam.y); ctx.stroke();
    ctx.setLineDash([]);
    const len = Math.hypot(e.a.x - e.b.x, e.a.y - e.b.y) * k;
    if (len < 46 || alpha < .3) continue;
    // חץ באמצע הדרך, ונקודה שנוסעת לאורכה
    const [x0, y0] = point(e, .53), [x1, y1] = point(e, .57), g = Math.atan2(y1 - y0, x1 - x0), h = 4 + w * 1.25;
    ctx.save(); ctx.translate(x1 * k + cam.x, y1 * k + cam.y); ctx.rotate(g);
    ctx.beginPath(); ctx.moveTo(h, 0); ctx.lineTo(-h * .8, -h * .85); ctx.lineTo(-h * .8, h * .85); ctx.fill(); ctx.restore();
    if (!calm.matches && !touring) {
      const t = (now / Math.max(2600, Math.min(7000, len * 14)) + e.phase) % 1, [x, y] = point(e, t);
      ctx.globalAlpha = alpha * Math.min(1, 6 * t, 6 * (1 - t));
      ctx.beginPath(); ctx.arc(x * k + cam.x, y * k + cam.y, w * .9 + 2, 0, 7); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}
let touring = false, dirty = true;
function loop(now) {
  if (glide) step(now);
  if (dirty || !calm.matches && arcs.length && !document.hidden) { draw(now); dirty = false; }
  requestAnimationFrame(loop);
}

// ——— מצלמה ———
let glide = null, dockH = 0;
const lowest = () => Math.min(W / 2250, H / 1150), highest = 130;
function free() {   // השטח שלא מכוסה
  const top = $('bar').offsetHeight + $('tones').offsetHeight + 14, open = !panel.hidden;
  return {left: open && !small.matches ? panel.offsetWidth : 0, top, bottom: dockH + (open && small.matches ? panel.offsetHeight : 0) + 14, right: 0};
}
function clamp() {
  const m = 1250 * cam.k, n = 620 * cam.k;
  cam.x = Math.max(W / 2 - m, Math.min(W / 2 + m, cam.x)); cam.y = Math.max(H / 2 - n, Math.min(H / 2 + n, cam.y));
}
function moved() { clamp(); dirty = true; if (Math.abs(Math.log(cam.k / madeAt)) > .07) layout(); else place(); }
function flyTo(points, {pad = 60, max = 26, quick} = {}) {
  if (!points.length) return;
  const f = free(), w = Math.max(80, W - f.left - 2 * pad), h = Math.max(80, H - f.top - f.bottom - 2 * Math.min(pad, 44));
  const xs = points.map(p => p.x), ys = points.map(p => p.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const k = Math.max(lowest(), Math.min(max, w / (x1 - x0 || 1), h / (y1 - y0 || 1)));
  const to = {k, x: f.left + (W - f.left) / 2 - k * (x0 + x1) / 2, y: f.top + (H - f.top - f.bottom) / 2 - k * (y0 + y1) / 2};
  if (quick || calm.matches) { cam = to; glide = null; return moved(); }
  glide = {from: {...cam}, to, start: 0, time: 1100};
}
function step(now) {   // הזזה והגדלה יחד, סביב אותה נקודה בעולם
  glide.start ||= now;
  const {from, to, start, time} = glide, r = Math.min(1, (now - start) / time), e = r < .5 ? 4 * r ** 3 : 1 - (-2 * r + 2) ** 3 / 2;
  const k = from.k * (to.k / from.k) ** e, q = Math.abs(to.k - from.k) < 1e-6 ? e : (k - from.k) / (to.k - from.k);
  const mid = c => [(W / 2 - c.x) / c.k, (H / 2 - c.y) / c.k], [ax, ay] = mid(from), [bx, by] = mid(to);
  // כשמתקרבים, המרכז זז מהר יותר בהתחלה, וכך היעד לא בורח מהמסך
  const s = Math.abs(to.k - from.k) < 1e-6 ? e : q * to.k / k;
  cam = {k, x: W / 2 - k * (ax + (bx - ax) * s), y: H / 2 - k * (ay + (by - ay) * s)};
  if (r === 1) { cam = {...to}; glide = null; }
  dirty = true;
  if (Math.abs(Math.log(cam.k / madeAt)) > .07 || !glide) layout(); else place();
}
function zoomAt(x, y, f) {
  const k = Math.max(lowest(), Math.min(highest, cam.k * f)), r = k / cam.k;
  cam = {k, x: x - (x - cam.x) * r, y: y - (y - cam.y) * r}; glide = null; moved();
}
const fingers = new Map(); let travel = 0;
stage.addEventListener('pointerdown', e => {
  if (e.button) return;
  fingers.set(e.pointerId, [e.clientX, e.clientY]); glide = null; if (fingers.size === 1) travel = 0;
});
addEventListener('pointermove', e => {
  const was = fingers.get(e.pointerId); if (!was) return;
  const other = [...fingers].find(([id]) => id !== e.pointerId)?.[1], [x, y] = [e.clientX, e.clientY];
  travel += Math.hypot(x - was[0], y - was[1]);
  if (travel < 5) return;
  stage.classList.add('drag');
  if (!other) { cam.x += x - was[0]; cam.y += y - was[1]; moved(); }
  else {
    const mx = (x + other[0]) / 2, my = (y + other[1]) / 2;
    cam.x += (x - was[0]) / 2; cam.y += (y - was[1]) / 2;
    zoomAt(mx, my, Math.hypot(x - other[0], y - other[1]) / Math.max(1, Math.hypot(was[0] - other[0], was[1] - other[1])));
  }
  fingers.set(e.pointerId, [x, y]);
});
const lift = e => { fingers.delete(e.pointerId); if (!fingers.size) setTimeout(() => stage.classList.remove('drag')); };
addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
marks.addEventListener('click', e => { if (travel >= 5 && e.detail) { e.stopPropagation(); e.preventDefault(); } }, true);
stage.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * (e.ctrlKey ? .01 : e.deltaMode ? .05 : .0016))); }, {passive: false});
stage.addEventListener('dblclick', e => { if (!e.target.closest('.mark')) zoomAt(e.clientX, e.clientY, 2); });
for (const b of document.querySelectorAll('#zoom [data-zoom]')) b.onclick = () => zoomAt((W + free().left) / 2, H / 2, +b.dataset.zoom);
$('whole').onclick = () => flyTo([{x: -950, y: -430}, {x: 950, y: 330}], {pad: 4});

// ——— כרטיסים ———
const given = p => p.short;
function face(p) {
  const e = el('span', {className: 'face', ariaHidden: 'true', data: {tone: trips.get(p.id)?.tone || p.tone}});
  if (!p.face) { e.innerHTML = p.sex ? `<svg viewBox="0 0 64 64"><use href="#cameo-${p.sex}"/></svg>` : '<svg class="symbol" viewBox="0 0 24 24"><use href="#i-me"/></svg>'; return e; }
  const [file, x, y, zoom] = p.face, img = new Image();
  e.classList.add('photo'); e.style.position = 'relative'; img.alt = ''; img.src = '../' + file;
  img.onload = () => {
    const w = zoom * 100, h = w * img.naturalHeight / img.naturalWidth, fix = (v, max) => Math.min(0, Math.max(100 - max, v));
    img.style.cssText = `position:absolute;max-width:none;width:${w}%;height:${h}%;left:${fix(50 - w * x / 100, w)}%;top:${fix(50 - h * y / 100, h)}%`;
  };
  e.append(img); return e;
}
function row(p, act, sub) {
  const b = el('button', {type: 'button', className: 'row'}, face(p), el('span', {}, el('b', {textContent: p.name}), sub && el('small', {textContent: sub})));
  b.onclick = act; return b;
}
const short = stops => stops.map(s => s.place.name).filter((n, i, a) => n !== a[i - 1]);
const way = t => { const n = short(t.stops); return (n.length > 4 ? [n[0], n[1], '…', n.at(-1)] : n).join(' ← '); };
const lifeOf = (p, t) => t?.lost ? he(p, 'נספה בשואה', 'נספתה בשואה') : p.life;
function show(...kids) {
  panel.hidden = false; card.replaceChildren(...kids.flat().filter(Boolean)); card.scrollTop = 0;
}
const act = (text, fn, name) => { const b = el('button', {type: 'button'}, name && icon(name), text); b.onclick = fn; return b; };
const treeLink = p => el('a', {className: 'go', href: `../explore/index.html#${p.id}`, textContent: 'הכרטיס המלא בעץ המאוחד'});
const longList = (items, n = 12) => {
  if (items.length <= n + 3) return items;
  const more = act(`עוד ${items.length - n}`, () => more.replaceWith(...items.slice(n))); more.className = 'more-rows';
  return [...items.slice(0, n), more];
};

function introCard() {
  const routes = [...trips.values()], used = new Set(routes.flatMap(t => t.stops.map(s => s.place)));
  show(el('h2', {textContent: 'מאיפה באנו'}),
    el('p', {className: 'text', textContent: 'כל עיגול הוא מקום שבו חיה המשפחה, וכל קשת היא דרך שמישהו עבר. לחיצה על מקום מראה מי היה בו ולאן המשיך.'}),
    el('div', {className: 'acts'}, act('הסיפור לפי שנים', () => { go({mode: 'time', chapter: 0}); play(true); }, 'play')),
    el('h3', {textContent: 'מאיפה באו האבות שלכם?'}),
    el('p', {textContent: 'חפשו את עצמכם למעלה, והמפה תראה רק את הדרכים שהובילו אליכם.'}),
    el('p', {className: 'fine', textContent: `${routes.length} אנשים ו־${used.size} מקומות, לפי מה שכתוב בעצים. קו מקווקו: המקום לא מאומת. עיגול מקווקו: מיקום משוער, או שידועה רק המדינה. הגבולות במפה הם של היום. מקום המגורים של אנשים חיים לא מופיע כאן.`}));
}

function placeCard(spot) {
  const kids = [];
  const members = spot.members.filter(p => [...trips.values()].some(t => spot.ids.has(t.p.id) && t.stops.some(s => s.place === p)));
  kids.push(el('h2', {textContent: spot.name}));
  const countries = [...new Set(spot.members.map(p => p.country).filter(Boolean))].join(', ');
  const all = [...spot.ids].map(i => trips.get(i)), lost = all.filter(t => t.lost && spot.members.includes(t.stops.at(-1).place)).length;
  kids.push(el('p', {className: 'life', textContent: [countries !== spot.name && countries, many(all.length, 'אדם אחד מהמשפחה', 'אנשים מהמשפחה')].filter(Boolean).join(' · ')}));
  if (spot.vague) kids.push(el('p', {className: 'fine', textContent: spot.members[0].note === 'vague' ? 'בעץ כתובה רק המדינה, ולכן העיגול עומד באמצע שלה.' : 'המיקום במפה משוער.'}));
  if (lost) kids.push(el('p', {className: 'tie', textContent: many(lost, 'אחד מהם נספה בשואה', 'מהם נספו בשואה')}));
  const flow = (title, dir) => {
    const n = new Map();
    for (const t of all) t.stops.forEach((s, i) => { const o = t.stops[i + dir]; if (o && spot.members.includes(s.place) && !spot.members.includes(o.place)) { if (!n.has(o.place)) n.set(o.place, new Set()); n.get(o.place).add(t.p.id); } });
    if (!n.size) return [];
    return [el('p', {className: 'flow'}, el('b', {textContent: title}), ...[...n].sort((a, b) => b[1].size - a[1].size).map(([p, ids]) => {
      const b = el('button', {type: 'button', textContent: ids.size > 1 ? `${p.name} (${ids.size})` : p.name}); b.onclick = () => openPlace(p.id); return b; }))];
  };
  kids.push(...flow('מאיפה הגיעו', -1), ...flow('לאן המשיכו', 1));
  if (spot.members.length > 1) kids.push(el('div', {className: 'acts'}, act('להתקרב', () => flyTo(spot.members, {pad: 90, max: highest}), 'plus')));
  for (const p of members) {
    const list = all.filter(t => t.stops.some(s => s.place === p)).sort((a, b) => a.stops.find(s => s.place === p).year - b.stops.find(s => s.place === p).year);
    if (members.length > 1) kids.push(el('h3', {textContent: p.name}));
    else kids.push(el('h3', {textContent: 'מי היה כאן'}));
    kids.push(...longList(list.map(t => row(t.p, () => go({mode: 'all', person: t.p.id, place: null}), [t.stops.length > 1 ? way(t) : '', lifeOf(t.p, t)].filter(Boolean).join(' · ')))));
  }
  show(kids);
}

const GENS = ['', 'ההורים', 'הסבים והסבתות', 'דור הסבים רבא', 'חמישה דורות אחורה', 'שישה דורות אחורה', 'שבעה דורות אחורה', 'שמונה דורות אחורה', 'תשעה דורות אחורה', 'עשרה דורות אחורה'];
function personCard() {
  const p = get(view.person), t = trips.get(p.id), gens = ancestors(p.id).slice(1);
  const kids = [el('h2', {textContent: p.name}), el('p', {className: 'life', textContent: lifeOf(p, t)})];
  if (t) kids.push(el('ol', {className: 'route', data: {tone: t.tone}}, t.stops.map(s => {
    const b = el('button', {type: 'button', textContent: s.place.name}); b.onclick = () => flyTo([s.place], {max: 9});
    return el('li', {}, b, el('small', {textContent: [when(s), s.guess && 'לא מאומת'].filter(Boolean).join(' · ')}));
  })));
  const roots = new Map();
  for (const id of gens.flat()) { const a = trips.get(id); if (a && !a.stops[0].place.home) { const s = a.stops[0].place; roots.set(s, (roots.get(s) || 0) + 1); } }
  if (roots.size) kids.push(el('p', {className: 'tie'}, 'אבות מ', el('em', {textContent: [...roots.keys()].slice(0, 7).map(x => x.name).join(', ')}), roots.size > 7 ? ' ועוד' : ''));
  kids.push(el('div', {className: 'acts'}, me !== p.id && act('זה אני', () => { me = p.id; try { localStorage.setItem('family-tree-me', me); } catch {} $('mine').hidden = false; personCard(); }, 'me'), act('כל המשפחה', () => go({mode: 'all'}))));
  gens.forEach((ids, i) => {
    const known = ids.map(get).filter(a => trips.has(a.id)), dark = ids.length - known.length;
    kids.push(el('h3', {textContent: GENS[i + 1] || 'עוד אחורה'}));
    kids.push(...known.map(a => row(a, () => go({mode: 'all', person: a.id}), way(trips.get(a.id)))));
    if (dark) kids.push(el('p', {className: 'fine', textContent: (known.length ? 'ועוד: ' : '') + ids.map(get).filter(a => !trips.has(a.id)).map(given).join(', ') + '. המקום לא רשום בעץ, או לא מוצג.'}));
  });
  if (!gens.length) kids.push(el('p', {className: 'text', textContent: 'ההורים לא רשומים בעץ.'}));
  kids.push(treeLink(p)); show(kids);
}

function chapterCard() {
  const c = CHAPTERS[view.chapter];
  if (view.free) {
    const now = [...trips.values()].filter(t => inFam(t) && t.stops.some((s, i) => i && s.year <= view.year && view.year - s.year < 9));
    return show(el('p', {className: 'step', textContent: 'איפה היו'}), el('h2', {textContent: `שנת ${view.year}`}),
      now.length ? el('h3', {textContent: 'בדרך, או הגיעו לא מזמן'}) : el('p', {className: 'text', textContent: 'לא ידוע על מעברים בשנים האלה.'}),
      ...longList(now.map(t => row(t.p, () => go({mode: 'all', person: t.p.id}), way(t)))));
  }
  let text = c.text;
  if (c.lost) text += ` בעצים רשומים ${[...trips.values()].filter(t => t.lost).length} בני משפחה שנספו.`;
  if (c.today) text = `הענפים שהגיעו לארץ נמשכים היום עם ${today} בני משפחה ובני זוג שלא רשום להם תאריך פטירה. ענפים אחרים הגיעו לארצות הברית, לאוסטרליה, לאנגליה ולאיטליה.`;
  const who = (!c.who || c.lost ? [] : c.who).map(id => trips.get(get(id)?.id)).filter(Boolean);
  show(el('p', {className: 'step', textContent: `פרק ${view.chapter + 1} מתוך ${CHAPTERS.length}`}), el('h2', {textContent: c.title}), el('p', {className: 'text', textContent: text}),
    c.today && el('p', {className: 'fine', textContent: 'איפה גר כל אחד היום לא כתוב בעצים, ולכן זה מספר אחד לכל הארץ.'}),
    who.length > 0 && el('h3', {textContent: 'מי יצא לדרך'}), ...who.map(t => row(t.p, () => go({mode: 'all', person: t.p.id}), way(t))));
}

function pick(spot) {
  if (view.mode === 'time') stop();
  if (spot.today != null) return flyTo([...places.values()].filter(p => p.country === 'ישראל'), {pad: 90, max: highest});
  view.place = spot.members[0].id; view.picked = spot.members.map(p => p.id); placeCard(spot);
  layout(); save();
  // בטלפון הכרטיס עולה מלמטה, ולכן מזיזים את המקום אל השטח הפנוי
  const f = free(), x = spot.x * cam.k + cam.x, y = spot.y * cam.k + cam.y;
  if (x < f.left + 40 || x > W - 40 || y < f.top + 30 || y > H - f.bottom - 40) flyTo([spot], {max: cam.k, pad: 20});
}
function openPlace(id) {
  if (!places.has(id)) return;
  if (view.mode !== 'all' || !spots.some(s => s.members.some(p => p.id === id))) go({mode: 'all'}, true);
  view.place = id; view.picked = [id]; layout();
  const p = places.get(id), near = [...shown.moves].flatMap(m => m.a === p ? [m.b] : m.b === p ? [m.a] : []);
  placeCard({...spots.find(s => s.members.includes(p)), name: p.name, members: [p], vague: !!p.note, ids: shown.count.get(p)});
  flyTo([p, ...near.filter(q => Math.hypot(p.x - q.x, p.y - q.y) < 330)], {pad: 70, max: 16}); dirty = true; save();
}

// ——— מעבר בין מצבים ———
let playing = 0, sweep = 0;
function save() {
  const h = view.person ? view.person : view.place && view.mode === 'all' ? '@' + view.place : view.mode === 'time' && !view.free ? '!' + (view.chapter + 1) : '';
  if (h !== location.hash.slice(1)) history.replaceState(null, '', h ? '#' + h : location.pathname + location.search);
}
function refresh() {
  shown = cast(); layout(); dirty = true;
  const time = view.mode === 'time';
  $('m-all').setAttribute('aria-pressed', !time); $('m-time').setAttribute('aria-pressed', time);
  $('time').hidden = !time;
  for (const b of $('tones').children) b.setAttribute('aria-pressed', b.dataset.fam === view.fam);
  $('tones').hidden = !!view.person;
  $('year').value = view.year; $('now').textContent = CHAPTERS[view.chapter].today && !view.free ? 'היום' : view.year;
  $('year').setAttribute('aria-valuetext', view.free ? view.year : `${view.year}, ${CHAPTERS[view.chapter].title}`);
  $('prev').disabled = !view.free && !view.chapter; $('next').disabled = !view.free && view.chapter === CHAPTERS.length - 1;
}
const regional = () => { const near = [...shown.count.keys()].filter(p => p.x > -230 && p.x < 60 && p.y < -190); return near.length ? near : [...shown.count.keys()]; };
function go(next, quiet) {
  if (next.mode !== 'time') stop();
  cancelAnimationFrame(sweep); touring = false;
  const from = view.year, was = view.mode;
  view = {fam: view.fam, year: view.year, chapter: view.chapter, person: null, place: null, picked: [], free: false, ...next};
  if (view.person) { view.person = get(view.person).id; view.fam = ''; }
  if (view.mode === 'time' && !view.free) {
    const c = CHAPTERS[view.chapter], to = c.year;
    view.year = to;
    refresh(); chapterCard(); measure();
    flyTo(c.view.map(i => places.get(i)), {pad: small.matches ? 34 : 80, max: 8});
    if (was === 'time' && !calm.matches && Math.abs(from - to) > 1) {   // הציר רץ אל השנה של הפרק, והעיגולים איתו
      const start = performance.now();
      touring = true;
      const run = now => {
        const r = Math.min(1, (now - start) / 1100), y = Math.round(from + (to - from) * r);
        if (y !== view.year || r === 1) { view.year = y; shown = cast(); layout(); $('year').value = y; $('now').textContent = r === 1 && c.today ? 'היום' : y; }
        if (r < 1) sweep = requestAnimationFrame(run); else touring = false;
      };
      sweep = requestAnimationFrame(run);
    }
    $('live').textContent = `${c.title}. ${card.querySelector('.text').textContent}`;
  } else {
    refresh();
    if (quiet) return;
    if (view.person) personCard(); else if (view.mode === 'time') chapterCard(); else introCard();
    measure();
    if (view.mode === 'all') { const on = [...shown.count.keys()]; flyTo(on.length ? regional() : [...places.values()].filter(p => p.home), {pad: small.matches ? 30 : 60, max: 14}); }
  }
  save();
}
function stop() { clearTimeout(playing); playing = 0; setPlay(); }
function setPlay() { $('play').replaceChildren(icon(playing ? 'pause' : 'play')); $('play').setAttribute('aria-label', playing ? 'עצירה' : 'הפעלה'); }
function play(fresh) {
  if (playing && !fresh) return stop();
  if (!fresh) go({mode: 'time', chapter: view.free ? near(view.year) : view.chapter === CHAPTERS.length - 1 ? 0 : view.chapter});
  const next = () => {
    if (view.chapter >= CHAPTERS.length - 1) return stop();
    go({mode: 'time', chapter: view.chapter + 1}); wait();
  };
  const wait = () => { clearTimeout(playing); playing = setTimeout(next, 5000 + card.querySelector('.text').textContent.length * 45); setPlay(); };
  wait();
}
const near = year => { let i = 0; CHAPTERS.forEach((c, j) => { if (c.year <= year) i = j; }); return i; };
$('m-all').onclick = () => go({mode: 'all'});
$('m-time').onclick = () => { if (view.mode !== 'time') { view.year = CHAPTERS[0].year; go({mode: 'time', chapter: 0}); } };
$('play').onclick = () => play();
$('next').onclick = () => { stop(); go({mode: 'time', chapter: view.free ? Math.min(CHAPTERS.length - 1, near(view.year) + 1) : view.chapter + 1}); };
$('prev').onclick = () => { stop(); go({mode: 'time', chapter: view.free ? near(view.year) : view.chapter - 1}); };
Object.assign($('year'), {min: FIRST, max: LAST});
$('year').addEventListener('input', e => {
  stop(); cancelAnimationFrame(sweep); touring = false;
  view = {...view, year: +e.target.value, free: true, place: null, person: null}; view.chapter = near(view.year);
  refresh(); chapterCard(); save();
});
$('panel-close').onclick = () => { if (view.place) { view.place = null; view.picked = []; if (view.person) return personCard(), refresh(), save(); } panel.hidden = true; measure(); layout(); save(); };
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !e.target.closest('.picker') && !panel.hidden) $('panel-close').click(); });
$('mine').onclick = () => go({mode: 'all', person: me});

// ——— חיפוש ———
const plain = s => s.toLowerCase().replace(/[\u0591-\u05bd'״׳"()]/g, '').replace(/[-־]/g, ' ').trim();
function search() {
  const box = $('search'), input = box.querySelector('input'), hits = box.querySelector('.hits');
  const done = fn => () => { input.value = ''; hits.hidden = true; input.blur(); fn(); };
  const render = () => {
    const q = plain(input.value), words = q.split(/\s+/);
    hits.replaceChildren(); hits.scrollTop = 0; hits.hidden = !q; if (!q) return;
    for (const p of places.values()) if (plain(p.name).startsWith(q) && [...trips.values()].some(t => t.stops.some(s => s.place === p))) {
      const b = el('button', {type: 'button', className: 'row'}, el('span', {className: 'face', data: {tone: 'joint'}}, icon('world')), el('span', {}, el('b', {textContent: p.name}), el('small', {textContent: 'מקום במפה'})));
      b.onclick = done(() => openPlace(p.id)); hits.append(b);
    }
    const rank = p => plain(p.name) === q ? 0 : plain(p.name).startsWith(q) ? 1 : 2;
    const found = [...people.values()].filter(p => { const all = p.records.map(r => plain(r.name)).join(' '); return words.every(w => all.includes(w)); }).sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name, 'he'));
    for (const p of found.slice(0, 30)) hits.append(row(p, done(() => go({mode: 'all', person: p.id})), [`משפחת ${TREES[p.trees[0]]}`, p.life || (p.parents.length ? 'הורים: ' + p.parents.map(i => get(i).short).join(' ו') : '')].filter(Boolean).join(' · ')));
    if (!hits.children.length) hits.append(el('p', {textContent: 'לא נמצא שם כזה. נסו רק שם פרטי או רק שם משפחה.'}));
  };
  input.addEventListener('input', render); input.addEventListener('focus', render);
  box.addEventListener('keydown', e => {
    const rows = [...hits.querySelectorAll('.row')], i = rows.indexOf(document.activeElement);
    if (e.key === 'Escape') { input.focus(); hits.hidden = true; }
    if (e.key === 'Enter' && e.target === input && !hits.hidden) { e.preventDefault(); rows[0]?.click(); }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); (rows[i + (e.key === 'ArrowDown' ? 1 : -1)] || input).focus(); }
  });
  document.addEventListener('pointerdown', e => { if (!box.contains(e.target)) hits.hidden = true; });
}

// ——— התחלה ———
function measure() {
  dockH = $('dock').offsetHeight + (small.matches ? 0 : 18);
  document.documentElement.style.setProperty('--dock', $('dock').offsetHeight + 'px');
}
function size() {
  const cx = (W / 2 - cam.x) / cam.k, cy = (H / 2 - cam.y) / cam.k, first = !W, d = Math.min(devicePixelRatio || 1, 2);
  W = stage.clientWidth; H = stage.clientHeight; sea.width = W * d; sea.height = H * d; measure();
  if (!first) { cam.x = W / 2 - cx * cam.k; cam.y = H / 2 - cy * cam.k; moved(); }
}
function start(files) {
  Family.load(files); readRoutes(); today = countToday(); $('wait').remove(); readInk(); size();
  for (const fam of ['', ...FAMILIES]) {
    const b = el('button', {type: 'button', data: {fam, ...(fam && {tone: fam})}}, fam && el('i'), fam ? TREES[fam] : 'כל המשפחות');
    b.onclick = () => {
      view.fam = fam;
      if (view.mode === 'time') { refresh(); if (view.free) chapterCard(); } else go({mode: 'all'});
    };
    $('tones').append(b);
  }
  $('ticks').append(...CHAPTERS.map((c, i) => { const t = el('button', {type: 'button', tabIndex: -1, title: c.title}); t.style.setProperty('--at', (c.year - FIRST) / (LAST - FIRST)); t.onclick = () => { stop(); go({mode: 'time', chapter: i}); }; return t; }));
  search();
  try { me = localStorage.getItem('family-tree-me'); } catch {}
  if (me && get(me)) $('mine').hidden = false;
  addEventListener('resize', size); new ResizeObserver(measure).observe($('dock'));
  new MutationObserver(() => { readInk(); dirty = true; }).observe(document.documentElement, {attributeFilter: ['data-theme']});
  document.fonts?.ready.then(() => layout());
  read(true); requestAnimationFrame(loop);
  addEventListener('hashchange', () => read());
}
function read(first) {
  let h = ''; try { h = decodeURIComponent(location.hash.slice(1)); } catch {}
  if (first) { cam.k = W / 1500; cam.x = W / 2; cam.y = H; }
  if (h[0] === '@' && places.has(h.slice(1))) { go({mode: 'all'}); openPlace(h.slice(1)); }
  else if (h[0] === '!' && CHAPTERS[h.slice(1) - 1]) go({mode: 'time', chapter: h.slice(1) - 1});
  else if (h && get(h)) go({mode: 'all', person: h});
  else go({mode: 'all'});
  if (first && glide) { cam = {...glide.to}; glide = null; moved(); }
}
(async () => {
  try {
    const trees = Object.keys(TREES);
    const files = window.TREE_DATA || Object.fromEntries(await Promise.all(trees.map(async t => { const r = await fetch(`../${t}/data.json`); if (!r.ok) throw r.status; return [t, await r.json()]; })));
    start(files);
  } catch (e) { console.error(e); if ($('wait')) $('wait').textContent = 'המפה לא נטענה. נסו לרענן את העמוד.'; }
})();
})();
