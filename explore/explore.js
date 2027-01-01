(() => {
const $ = id => document.getElementById(id);
const {people, get, kin, step, siblings, he} = Family;
const stage = $('stage'), world = $('world'), lines = $('lines'), labels = $('labels'), nodes = $('nodes'), panel = $('panel'), card = $('card');
const small = matchMedia('(max-width: 760px)'), calm = matchMedia('(prefers-reduced-motion: reduce)');
const store = {
  get: k => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch {} },
};
const ME = 'family-tree-me';
let me = null, view = {mode: ''}, cam = {x: 0, y: 0, k: 1}, spots = new Map(), els = new Map(), panelShown = true;

function el(tag, props = {}, ...kids) {
  const {data, ...rest} = props, e = Object.assign(document.createElement(tag), rest);
  Object.assign(e.dataset, data);
  e.append(...kids.flat().filter(k => k != null && k !== false && k !== ''));
  return e;
}
const icon = name => { const t = document.createElement('template'); t.innerHTML = `<svg class="symbol" aria-hidden="true"><use href="#i-${name}"/></svg>`; return t.content.firstChild; };
const web = url => /^(https?:|\.\.\/)/.test(url || '') ? url : null;

const given = p => p.short.replace(/^(ד״ר|ר׳|הרב)\s+/, '').split(' ')[0];
function face(p, size) {
  const e = el('span', {className: 'face', ariaHidden: 'true', data: {tone: p.tone}});
  if (size) e.style.setProperty('--size', size + 'px');
  if (!p.face) {
    const t = document.createElement('template');
    t.innerHTML = p.sex ? `<svg viewBox="0 0 64 64"><use href="#cameo-${p.sex}"/></svg>` : '<svg class="symbol" viewBox="0 0 24 24"><use href="#i-me"/></svg>';
    e.append(t.content);
    return e;
  }
  const [file, x, y, zoom] = p.face;
  e.classList.add('photo');
  const img = new Image();       // ממקם את הפנים במרכז העיגול
  img.alt = ''; img.draggable = false; img.src = '../' + file;
  img.onload = () => {
    const w = zoom * 100, h = w * img.naturalHeight / img.naturalWidth, clamp = (v, max) => Math.min(0, Math.max(100 - max, v));
    img.style.cssText = `position:absolute;max-width:none;width:${w}%;height:${h}%;left:${clamp(50 - w * x / 100, w)}%;top:${clamp(50 - h * y / 100, h)}%`;
  };
  e.style.position = 'relative';
  e.append(img);
  return e;
}
// הקשר אל מי שבחר ״זה אני״
const toMe = p => { if (!me || p.id === me) return p.id === me ? 'זה המקום שלכם' : ''; const k = kin(me, p.id); return k?.term ? k.term + ' שלכם' : ''; };
// סב רחוק או צאצא רחוק: כמה דורות מפרידים
const far = k => !k?.term || k.u == null || Math.min(k.u, k.d) || Math.max(k.u, k.d) < 4 ? '' : `, ${Math.max(k.u, k.d)} דורות ${k.u ? 'אחורה' : 'קדימה'}`;
const fate = p => p.holocaust ? he(p, 'נספה בשואה', 'נספתה בשואה') : '';
const lifeLine = p => fate(p) || p.life;

// ——— חיפוש ———
const plain = s => s.toLowerCase().replace(/[\u0591-\u05bd'״׳"()]/g, '').replace(/[-־]/g, ' ').trim();
function picker(box, choose) {
  const input = box.querySelector('input'), hits = box.querySelector('.hits');
  const render = () => {
    const q = plain(input.value), words = q.split(/\s+/);
    hits.replaceChildren(); hits.scrollTop = 0; hits.hidden = !q;
    if (!q) return;
    const rank = p => plain(p.name) === q ? 0 : plain(p.name).startsWith(q) ? 1 : 2;
    const found = [...people.values()].filter(p => { const all = p.records.map(r => plain(r.name)).join(' '); return words.every(w => all.includes(w)); })
      .sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name, 'he'));
    if (!found.length) return hits.append(el('p', {textContent: 'לא נמצא שם כזה. נסו רק שם פרטי או רק שם משפחה.'}));
    for (const p of found.slice(0, 40)) hits.append(row(p, () => { input.value = ''; hits.hidden = true; input.blur(); choose(p.id); }, hint(p)));
    if (found.length > 40) hits.append(el('p', {textContent: `ועוד ${found.length - 40}. הוסיפו שם כדי לצמצם.`}));
  };
  input.addEventListener('input', render);
  input.addEventListener('focus', render);
  box.addEventListener('keydown', e => {
    const rows = [...hits.querySelectorAll('.row')], i = rows.indexOf(document.activeElement);
    if (e.key === 'Escape') { hits.hidden = true; input.focus(); hits.hidden = true; e.stopPropagation(); }
    if (e.key === 'Enter' && e.target === input && !hits.hidden) { e.preventDefault(); rows[0]?.click(); }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); (rows[i + (e.key === 'ArrowDown' ? 1 : -1)] || input).focus(); }
  });
  document.addEventListener('pointerdown', e => { if (!box.contains(e.target)) hits.hidden = true; });
  box.addEventListener('focusout', e => { if (e.relatedTarget && !box.contains(e.relatedTarget)) hits.hidden = true; });
  return input;
}
const hint = p => {
  const parents = p.parents.map(i => get(i).short), mates = p.spouses.map(i => get(i).short);
  return [`משפחת ${TREES[p.trees[0]]}`, p.life || (parents.length ? 'הורים: ' + parents.join(' ו') : mates.length ? 'עם ' + mates[0] : '')].filter(Boolean).join(' · ');
};
function row(p, act, sub) {
  const b = el('button', {type: 'button', className: 'row'}, face(p), el('span', {}, el('b', {textContent: p.name}), sub && el('small', {textContent: sub})));
  b.onclick = act;
  return b;
}

// ——— מצלמה ———
function frame() {   // השטח הפנוי בין הסרגל לכרטיס
  const top = $('bar').offsetHeight, open = !panel.hidden && view.mode !== 'all';
  const left = open && !small.matches ? panel.offsetWidth : 0, bottom = small.matches && open ? 84 : 0;
  return {left, top, w: innerWidth - left, h: innerHeight - top - bottom};
}
function apply(glide) {
  stage.classList.toggle('glide', !!glide && !calm.matches);
  world.style.transform = `translate(${cam.x}px,${cam.y}px) scale(${cam.k})`;
  world.style.setProperty('--inv', 1 / cam.k);
  world.classList.toggle('names', view.mode === 'all' && cam.k > 1.75);
}
function lookAt(x, y, k, glide = true, ay = .5) {
  const f = frame();
  cam = {k, x: f.left + f.w / 2 - x * k, y: f.top + f.h * ay - y * k};
  apply(glide);
}
function halt() {   // תופסת את העץ באמצע תנועה
  if (!stage.classList.contains('glide')) return;
  const m = new DOMMatrix(getComputedStyle(world).transform);
  cam = {x: m.e, y: m.f, k: m.a}; apply();
}
function zoomAt(px, py, factor, glide) {
  const k = Math.min(4, Math.max(view.mode === 'all' ? .15 : .3, cam.k * factor)), r = k / cam.k;
  cam = {k, x: px - (px - cam.x) * r, y: py - (py - cam.y) * r};
  apply(glide);
}
function home(glide = true) {
  const f = frame(), all = [...spots.values()];
  if (!all.length) return;
  const xs = all.flatMap(s => [s.x - s.w / 2, s.x + s.w / 2]), ys = all.flatMap(s => [s.y - s.h / 2, s.y + s.h / 2]);
  const box = {l: Math.min(...xs), r: Math.max(...xs), t: Math.min(...ys), b: Math.max(...ys)}, w = box.r - box.l, h = box.b - box.t;
  if (view.mode === 'person') {
    const s = spots.get(view.id);
    if (small.matches) return lookAt(s.x, s.y, Math.min(1, f.w / 546), glide, .53);
    const k = Math.min(1, Math.max(.72, f.h / (h + 60)));
    if (h * k < f.h) return lookAt(s.x, (box.t + box.b) / 2, k, glide);
    const above = (s.y - box.t) * k + 26;     // גבוה מהמסך: מתחילים מהדור העליון, כל עוד האדם במרכז נשאר לעין
    return lookAt(s.x, s.y, k, glide, Math.min(f.h * .6, Math.max(f.h * .42, above)) / f.h);
  }
  const pad = small.matches ? 24 : 70, hello = view.mode === 'all' && !$('hello').hidden, helloW = hello && innerWidth > 1080 ? 420 : 0, helloH = hello && !helloW ? $('hello').offsetHeight : 0;
  const k = Math.min(view.mode === 'path' ? 1 : 1.7, Math.max(view.mode === 'path' ? .64 : .1, Math.min((f.w - helloW - pad) / w, (f.h - helloH - pad) / h)));
  lookAt((box.l + box.r) / 2, (box.t + box.b) / 2, k, glide);
  cam.x -= helloW / 2; cam.y -= helloH / 2;
  if (view.mode === 'path' && w * k > f.w) cam.x = f.left + f.w - (small.matches ? 16 : 84) - box.r * k;   // דרך ארוכה מתחילה מימין
  apply(glide);
}

// ——— צמתים וקווים ———
function node(id) {
  if (els.has(id)) return els.get(id);
  const p = get(id);
  const e = el('button', {type: 'button', className: 'node off', tabIndex: -1, data: {tone: p.tone, id}}, face(p),
    el('span', {className: 'txt'}, el('b', {textContent: p.short}), el('small', {className: 'life', textContent: lifeLine(p)}), el('small', {className: 'with'}), el('small', {className: 'kin'})),
    el('span', {className: 'more'}));
  nodes.append(e); els.set(id, e);
  return e;
}
const mateNames = p => p.spouses.length > 1 ? p.spouses.map(i => given(get(i))).join(', ') : p.spouses.length ? get(p.spouses[0]).short : '';
function place(next, from) {
  for (const id of next.keys()) if (!els.has(id) && from) {      // צומת חדש יוצא מהאדם שנבחר
    const e = node(id); e.style.cssText = `--w:40px;--h:40px;transform:translate(${from.x}px,${from.y}px)`;
  } else if (els.has(id) && from && els.get(id).classList.contains('off') && view.mode !== 'all') {
    const e = els.get(id); e.style.transition = 'none'; e.style.transform = `translate(${from.x}px,${from.y}px)`;
  }
  void nodes.offsetWidth;
  for (const [id, e] of els) if (!next.has(id)) { e.classList.add('off'); e.tabIndex = -1; }
  for (const [id, s] of next) {
    const e = node(id), p = get(id);
    e.style.transition = ''; e.dataset.k = s.kind;
    e.style.setProperty('--w', s.w + 'px'); e.style.setProperty('--h', s.h + 'px');
    e.style.transform = `translate(${s.x}px,${s.y}px)`;
    e.classList.remove('off');
    e.classList.toggle('me', id === me);
    const mates = s.mates || (s.kind === 'pill' && !lifeLine(p) ? mateNames(p) : '');
    e.querySelector('.with').replaceChildren(...mates ? [icon('heart'), mates] : []);
    e.querySelector('.kin').textContent = s.kind === 'focus' ? toMe(p) : '';
    const more = e.querySelector('.more'); more.replaceChildren(); more.classList.toggle('top', s.more === 'up');
    if (s.more === 'up') more.append(icon('up')); else if (s.more) more.append('+' + s.more);
    if (typeof s.more === 'number') more.title = 'ילדים נוספים בעץ';
    e.tabIndex = s.kind === 'focus' ? 0 : -1;
    const tie = view.mode === 'person' && id !== view.id ? kin(view.id, id)?.term : '';
    e.setAttribute('aria-label', [p.name, lifeLine(p), tie && `${tie} של ${get(view.id).short}`].filter(Boolean).join(', '));
    if (s.kind === 'focus') e.setAttribute('aria-current', 'true'); else e.removeAttribute('aria-current');
  }
  if (![...next.values()].some(s => s.kind === 'focus')) els.get(next.has(me) ? me : next.keys().next().value).tabIndex = 0;
  spots = next;
}
let settle;
function draw(paths, words) {
  world.classList.add('lines-off');
  lines.replaceChildren(...paths.map(([d, tone, cls, , width]) => {
    const e = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    e.setAttribute('d', d); e.dataset.tone = tone; if (cls) e.setAttribute('class', cls); if (width) e.style.strokeWidth = width;
    return e;
  }));
  labels.replaceChildren(...words.map(([x, y, text, cls, tone]) => { const e = el('div', {className: 'label ' + cls, data: tone ? {tone} : {}}, /ring|mates/.test(cls) && icon('heart'), text); e.style.left = x + 'px'; e.style.top = y + 'px'; return e; }));
  clearTimeout(settle);
  settle = setTimeout(() => world.classList.remove('lines-off'), calm.matches ? 0 : 520);
}
const branch = (x1, y1, x2, y2) => { const m = (y1 + y2) / 2; return `M${x1} ${y1}C${x1} ${m} ${x2} ${m} ${x2} ${y2}`; };

// ——— אדם אחד והקרובים סביבו ———
function around(id, o) {
  const p = get(id), n = small.matches, S = new Map(), L = [], W = [];
  const put = (i, kind, x, y, extra = {}) => {
    if (S.has(i)) return false;
    const [w, h] = {focus: n ? [184, 226] : [236, 232], card: n ? [142, 134] : [160, 134], wide: [226, 86], pill: n ? [146, 48] : [160, 48]}[kind];
    S.set(i, {x: o.x + x, y: o.y + y, w, h, kind, ...extra}); return true;
  };
  const line = (d, i, cls) => L.push([d, get(i).tone, cls]);
  const X = v => o.x + v, Y = v => o.y + v;
  const kids = i => get(i).children.length, up = i => get(i).parents.length ? 'up' : 0;
  const guess = p.guessParents ? 'guess' : '';
  put(id, 'focus', 0, 0);
  const H = n ? 113 : 116;

  // הורים, סבים, ודור אחד מעליהם
  const pw = n ? 250 : 176, py = -H - (n ? 72 : 60) - (n ? 43 : 67);
  const width = i => Math.max(1, get(i).parents.length), total = p.parents.reduce((s, i) => s + (n ? 1 : width(i)), 0);
  let x = total * pw / 2;
  // זוג: קו בין שני הכרטיסים, לב באמצע, וממנו יורד הענף אל הילדים
  const ring = (x, y, cls = '') => W.push([X(x), Y(y), '', 'ring ' + cls]);
  const couple = (a, b, xa, xb, y, tx, ty, child) => {
    const mid = (xa + xb) / 2;
    L.push([`M${X(xa)} ${Y(y)}H${X(mid)}`, get(a).tone], [`M${X(xb)} ${Y(y)}H${X(mid)}`, get(b).tone]);
    line(mid === tx ? `M${X(mid)} ${Y(y)}V${Y(ty)}` : `M${X(mid)} ${Y(y)}V${Y(y + 62)}` + branch(X(mid), Y(y + 62), X(tx), Y(ty)).replace(/^M\S+ \S+?C/, 'C'), child, get(child).guessParents ? 'guess' : '');
    ring(mid, y);
  };
  const spotsOf = [];
  for (const a of p.parents) {
    const w = (n ? 1 : width(a)) * pw, cx = x - w / 2, gs = get(a).parents;
    if (put(a, n ? 'wide' : 'card', cx, py, {more: gs.length ? 0 : up(a)})) spotsOf.push([a, cx]);
    if (n) {
      const gy = py - 43 - 50;
      gs.forEach((g, i) => { if (put(g, 'pill', cx, gy - i * 56, {more: up(g)})) line(branch(X(cx), Y(gy), X(cx), Y(py - 30)), g, get(a).guessParents ? 'guess' : ''); });
      if (gs.length > 1) ring(cx - 42, gy - 28, 'tiny');
    } else gs.forEach((g, i) => {
      const gx = gs.length === 1 ? cx : cx + (i ? -1 : 1) * pw / 2, gy = py - 182, over = get(g).parents;
      if (!put(g, 'card', gx, gy)) return;
      if (gs.length === 1) line(branch(X(gx), Y(gy + 60), X(cx), Y(py - 60)), g, get(a).guessParents ? 'guess' : '');
      else if (i) couple(gs[0], g, cx + pw / 2, gx, gy, cx, py - 60, a);
      over.forEach((q, j) => { const qy = gy - 67 - 44 - j * 56; if (put(q, 'pill', gx, qy, {more: up(q)})) line(branch(X(gx), Y(gy - 111), X(gx), Y(gy - 60)), q, get(g).guessParents ? 'guess' : ''); });
      if (over.length > 1) ring(gx - 48, gy - 139, 'tiny');
    });
    x -= w;
  }
  if (spotsOf.length === 2) couple(spotsOf[0][0], spotsOf[1][0], spotsOf[0][1], spotsOf[1][1], py, 0, -H, id);
  else for (const [a, cx] of spotsOf) line(branch(X(cx), Y(py), X(0), Y(-H)), a, guess);

  // בני זוג משמאל, אחים ואחיות מימין
  const half = n ? 92 : 118, gapX = n ? 26 : 48, mx = -(half + gapX + (n ? 71 : 80)), mates = p.spouses, tall = mates.length <= 2, from = new Map([['', [0, H]]]);
  mates.forEach((m, i) => {
    const y = (i - (mates.length - 1) / 2) * (tall ? 146 : 56);
    if (put(m, tall ? 'card' : 'pill', mx, y, {more: up(m)})) {
      const rx = -half - gapX / 2 + (mates.length > 1 ? (i ? 7 : -7) : 0), ry = y * .75;
      L.unshift([`M${X(-half)} ${Y(ry)}H${X(mx + 60)}`, get(m).tone]); ring(rx, ry); from.set(m, [rx, ry]);
    }
  });
  const sibs = siblings(p), sw = n ? 146 : 160, sx = half + (n ? 14 : 40) + sw / 2;
  sibs.forEach((s, i) => {
    const col = Math.floor(i / 4), inCol = Math.min(4, sibs.length - col * 4);
    put(s, 'pill', sx + col * (sw + 12), (i % 4 - (inCol - 1) / 2) * 56, {more: kids(s)});
  });
  if (sibs.length) {
    L.unshift([`M${X(half)} ${Y(0)}H${X(sx - 60)}`, p.tone]);
    W.push([X(sx), Y(-(Math.min(4, sibs.length) / 2) * 56 - 14), sibs.length > 1 ? 'אחים ואחיות' : he(get(sibs[0]), 'אח', 'אחות'), 'row-name']);
  }

  // ילדים לפי בני הזוג, ונכדים מתחתיהם
  const groups = new Map();
  for (const c of p.children) { const other = get(c).parents.find(i => i !== id) || ''; groups.set(other, [...groups.get(other) || [], c]); }
  const named = groups.size > 1, order = [...groups];
  let top = H + (named ? 92 : 62) + (mates.length > 1 ? 22 : 0);
  const low = mates.length > 1 ? 146 : H;     // הענף יורד מהלב, בין שני הכרטיסים
  const stem = other => { const [x, y] = from.get(other) || from.get(''); return x ? `M${X(x)} ${Y(y)}V${Y(low)}` : `M${X(0)} ${Y(H)}`; };
  if (n) for (const [other, cs] of order) {
    if (named) { W.push([X(0), Y(top - 22), other ? 'עם ' + get(other).short : 'ילדים נוספים', 'row-name']); top += 6; }
    cs.forEach((c, i) => {
      const last = cs.length % 2 && i === cs.length - 1, cx = last ? 0 : i % 2 ? -119 : 119, cy = top + 43 + Math.floor(i / 2) * 112, [fx] = from.get(other) || [0], down = stem(other) + (fx ? `C${X(fx)} ${Y(low + 24)} ${X(0)} ${Y(low + 4)} ${X(0)} ${Y(low + 34)}` : '');
      if (!put(c, 'wide', cx, cy, {more: kids(c), mates: mateNames(get(c))})) return;
      L.unshift([last ? `${down}V${Y(cy - 30)}` : `${down}V${Y(cy - 26)}Q${X(0)} ${Y(cy)} ${X(Math.sign(cx) * 20)} ${Y(cy)}`, get(c).tone]);
    });
    top += Math.ceil(cs.length / 2) * 112 + 40;
  } else {
    const gap = 48, all = p.children.length * pw + (order.length - 1) * gap;
    let cx = all / 2;
    for (const [other, cs] of order) {
      if (named) W.push([X(cx - cs.length * pw / 2), Y(top - 20), other ? 'עם ' + get(other).short : 'ילדים נוספים', 'row-name']);
      for (const c of cs) {
        const at = cx - pw / 2, cy = top + 67;
        if (put(c, 'card', at, cy, {mates: mateNames(get(c))})) {
          const [fx] = from.get(other) || [0];
          line(stem(other) + branch(X(fx), Y(fx ? low : H), X(at), Y(cy - 60)).replace(/^M[^C]*/, ''), c, get(c).guessParents ? 'guess' : '');
          get(c).children.forEach((g, i) => { const gy = cy + 67 + 44 + i * 56; if (put(g, 'pill', at, gy, {more: kids(g)}) && !i) L.unshift([`M${X(at)} ${Y(cy + 60)}V${Y(gy)}`, get(g).tone]); });
        }
        cx -= pw;
      }
      cx -= gap;
    }
  }
  return {spots: S, paths: L, words: W};
}

// ——— הדרך בין שני אנשים ———
function route(path, o) {
  const S = new Map(), L = [], W = [], n = small.matches;
  let x = 0, y = 0;
  path.forEach((id, i) => {
    if (i) {
      const prev = path[i - 1], a = get(prev), mate = a.spouses.includes(id) && !a.parents.includes(id) && !a.children.includes(id);
      const [px, py] = [x, y], dy = a.parents.includes(id) ? -1 : a.children.includes(id) ? 1 : 0;
      x -= mate ? 236 : n ? 92 : 98; y += dy * 206;
      L.push([mate ? `M${o.x + px} ${o.y + y}H${o.x + x}` : branch(o.x + px, o.y + py + dy * 60, o.x + x, o.y + y - dy * 60), get(id).tone, 'kinline']);
      W.push([o.x + (px + x) / 2, o.y + (py + y) / 2, step(prev, id), mate ? 'step mates' : 'step']);
    }
    S.set(id, {x: o.x + x, y: o.y + y, w: 160, h: 134, kind: 'card'});
  });
  return {spots: S, paths: L, words: W};
}

// ——— מפת כל המשפחה: כוחות משיכה ודחייה מסדרים את הענפים ———
let sky;
async function chart() {
  if (sky) return sky;
  const N = [], at = new Map(), E = [], unions = new Map(), corner = {'bromberg-halpin': .15, 'nativ-halevi': 1.2, kuker: 3.3, 'dain-kogan': 4.9, joint: 0};
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (const p of people.values()) {
    const r = p.tone === 'joint' ? 20 : 240 + rnd() * 260, a = corner[p.tone] + rnd() * 1.1;
    at.set(p.id, N.length); N.push({x: Math.cos(a) * r, y: Math.sin(a) * r, vx: 0, vy: 0, r: 7 + p.weight * 2.3 + (p.face ? 5 : 0), p});
  }
  const union = ids => { const k = ids.slice().sort().join('|'); if (!unions.has(k)) { const a = N[at.get(ids[0])]; unions.set(k, N.length); N.push({x: a.x + rnd() * 9, y: a.y + rnd() * 9, vx: 0, vy: 0, r: 2}); for (const i of ids) E.push([at.get(i), unions.get(k), 20]); } return unions.get(k); };
  for (const p of people.values()) { if (p.parents.length) E.push([union(p.parents), at.get(p.id), 34]); for (const s of p.spouses) union([p.id, s]); }
  const deg = N.map(() => 0); for (const [a, b] of E) { deg[a]++; deg[b]++; }
  const pairs = [...unions].filter(([k]) => k.includes('|')).map(([k, u]) => [...k.split('|').map(i => at.get(i)), u]);
  const wedded = new Set(pairs.flatMap(([i, j]) => [i * 1e4 + j, j * 1e4 + i]));
  const wed = pull => { for (const [i, j, u] of pairs) {       // בני זוג נשארים צמודים
    const a = N[i], b = N[j], sx = N[u].x - (a.x + b.x) / 2, sy = N[u].y - (a.y + b.y) / 2;   // הילדים מושכים את שניהם יחד
    a.x += sx * .6; b.x += sx * .6; a.y += sy * .6; b.y += sy * .6;
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, m = (d - a.r - b.r - 5) / d / 2 * pull;
    a.x += dx * m; a.y += dy * m; b.x -= dx * m; b.y -= dy * m; N[u].x = (a.x + b.x) / 2; N[u].y = (a.y + b.y) / 2;
  } };
  const STEPS = 340; let t = performance.now();
  for (let s = 0; s < STEPS; s++) {
    const heat = Math.pow(1 - s / STEPS, 1.4);
    for (let i = 0; i < N.length; i++) { const a = N[i];
      for (let j = i + 1; j < N.length; j++) { const b = N[j], dx = a.x - b.x || .1, dy = a.y - b.y || .1, d2 = dx * dx + dy * dy;
        if (d2 > 160000) continue;
        const near = a.r + b.r + 11, f = Math.min(900 / (d2 + 60), 6) * heat + (a.p && b.p && d2 < near * near && !wedded.has(i * 1e4 + j) ? Math.min(3, (near / Math.sqrt(d2) - 1) * 1.6) : 0);
        a.vx += dx * f * .16; a.vy += dy * f * .16; b.vx -= dx * f * .16; b.vy -= dy * f * .16; } }
    for (const [i, j, len] of E) { const a = N[i], b = N[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - len - a.r - b.r * .5) / d * .5, wa = deg[j] / (deg[i] + deg[j]);
      a.vx += dx * f * wa; a.vy += dy * f * wa; b.vx -= dx * f * (1 - wa); b.vy -= dy * f * (1 - wa); }
    for (const a of N) { a.vx -= a.x * .0016; a.vy -= a.y * .0022; a.x += a.vx *= .62; a.y += a.vy *= .62; }
    wed(.75);
    if (performance.now() - t > 14) { await new Promise(r => setTimeout(r)); t = performance.now(); }
  }
  for (let i = 0; i < 12; i++) wed(1);
  const S = new Map(), L = [], W = [];
  for (const a of N) if (a.p) S.set(a.p.id, {x: a.x, y: a.y, w: a.r * 2, h: a.r * 2, kind: 'dot', mates: mateNames(a.p)});
  for (const [i, j] of E) { const a = N[i], b = N[j], p = a.p || b.p; L.push([`M${a.x.toFixed(1)} ${a.y.toFixed(1)}L${b.x.toFixed(1)} ${b.y.toFixed(1)}`, p.tone, 'thin', p.id]); }
  for (const edge of ['pair', 'pair in']) for (const [i, j] of pairs) { const a = N[i], b = N[j]; L.push([`M${a.x.toFixed(1)} ${a.y.toFixed(1)}L${b.x.toFixed(1)} ${b.y.toFixed(1)}`, '', edge, '', Math.max(a.r, b.r) * 2 + (edge === 'pair' ? 10 : 7)]); }
  for (const t of Object.keys(TREES)) {
    const c = [...people.values()].filter(p => p.tone === t).map(p => S.get(p.id)), mid = k => c.map(s => s[k]).sort((a, b) => a - b)[c.length >> 1];
    W.push([mid('x'), mid('y'), TREES[t], 'family', t]);
  }
  return sky = {spots: S, paths: L, words: W};
}
// מקום פנוי לשם המשפחה, קרוב ככל האפשר למרכז הענף שלה
function titles() {
  const dots = [...sky.spots.values()], used = [], px = Math.min(36, Math.max(21, innerWidth * .025));
  const f = frame(), outside = (x, y, w, h) => (x - w) * cam.k + cam.x < f.left + 6 || (x + w) * cam.k + cam.x > f.left + f.w - 6 || (y - h) * cam.k + cam.y < f.top;
  return sky.words.map(([mx, my, text, cls, tone]) => {
    const w = (text.length * px * .52 + 14) / cam.k / 2, h = px * 1.1 / cam.k / 2; let best = [mx, my], score = Infinity;
    for (let x = mx - 520; x <= mx + 520; x += 13) for (let y = my - 520; y <= my + 520; y += 13) {
      const hit = dots.filter(s => Math.abs(s.x - x) < w + s.w / 2 && Math.abs(s.y - y) < h + s.h / 2).length, clash = used.some(u => Math.abs(u.x - x) < w + u.w && Math.abs(u.y - y) < h + u.h);
      const cost = Math.hypot(x - mx, y - my) + hit * 95 + clash * 4000 + (outside(x, y, w, h) ? 4000 : 0);
      if (cost < score) { score = cost; best = [x, y]; }
    }
    used.push({x: best[0], y: best[1], w, h});
    return [...best, text, cls, tone];
  });
}
const lineage = id => { const out = [], q = [id]; while (q.length) { const x = q.pop(); out.push(x); q.push(...get(x).parents); } return out; };

// ——— מעבר בין תצוגות ———
const address = v => v.mode === 'person' ? '#' + v.id : v.mode === 'path' ? `#${v.a}~${v.b}` : '#';
let turn = 0;
async function show(next, push = true) {
  const mine = ++turn, first = !view.mode, origin = spots.get(next.id || next.a) || (view.id && spots.get(view.id)) || {x: 0, y: 0};
  if (push && address(next) !== (location.hash || '#')) history.pushState(null, '', address(next));
  if (next.mode === 'all') {
    if (!sky) $('wait').hidden = !first;
    await chart();
    if (mine !== turn) return;
  }
  $('wait').hidden = true;
  halt();
  view = next;
  document.body.classList.toggle('overview', view.mode === 'all');
  $('all').setAttribute('aria-pressed', view.mode === 'all');
  if (view.mode !== 'all') $('hello').hidden = true;
  panel.hidden = view.mode === 'all' || (!panelShown && !small.matches);
  $('panel-open').hidden = view.mode === 'all' || panelShown;
  if (view.mode === 'all') {
    stage.removeAttribute('data-tone');
    const direct = new Set(me ? lineage(me) : []);
    place(sky.spots); home(!first); draw(sky.paths.map(([d, t, c, id, w]) => [d, t, direct.has(id) ? 'kinline thin' : c, id, w]), titles());
    say('כל המשפחה');
  } else {
    const o = {x: origin.x, y: origin.y}, scene = view.mode === 'person' ? around(view.id, o) : route(view.path, o);
    stage.dataset.tone = get(view.id || view.b).tone;
    place(scene.spots, o); draw(scene.paths, scene.words);
    view.mode === 'person' ? profile(get(view.id)) : tale(view);
    panel.classList.remove('open'); grip();
    say(view.mode === 'person' ? get(view.id).name : card.querySelector('h2').textContent);
    home(!first);
  }
}
const say = text => { $('live').textContent = text; document.title = `${text} | שורשים`; };
const go = id => show({mode: 'person', id: get(id).id});
function connect(a, b) {
  const k = kin(a, b);
  if (k) return show({mode: 'path', a, b, path: k.path, term: k.term, far: far(k)});
  return false;
}
function read(push) {
  let hash = ''; try { hash = decodeURIComponent(location.hash.slice(1)); } catch {}
  const [a, b] = hash.split('~').map(get);
  if (a && b && a !== b && connect(a.id, b.id)) return;
  show(a ? {mode: 'person', id: a.id} : {mode: 'all'}, push);
}

// ——— כרטיס ———
const button = (name, text, act) => { const b = el('button', {type: 'button'}, icon(name), text); b.onclick = act; return b; };
function facts(p) {
  const all = p.records.flatMap(r => r.facts), killed = all.some(f => f.kind === 'killed') || p.holocaust;
  const names = {birth: he(p, 'נולד', 'נולדה'), birthPlace: 'מקום לידה', death: killed && !p.holocaust ? he(p, 'נרצח', 'נרצחה') : he(p, 'נפטר', 'נפטרה'), deathPlace: 'מקום הפטירה', married: he(p, 'נישא', 'נישאה'), burial: he(p, 'קבור', 'קבורה'), lived: 'מקום מגורים'};
  const order = ['birth', 'birthPlace', 'lived', 'married', 'death', 'deathPlace', 'burial'], groups = new Map(order.map(k => [k, []]));
  for (const f of all) if (f.kind !== 'killed') groups.set(f.kind, [...groups.get(f.kind) || [], f]);
  const out = el('dl');
  for (const [kind, list] of groups) {
    let keep = list.filter((f, i) => !list.some((g, j) => j !== i && (g.value === f.value ? j < i : g.value.includes(f.value))));
    if (kind === 'birth' || kind === 'death') keep = keep.filter((f, i) => !keep.some((g, j) => j !== i && Family.yearOf(g.value) === Family.yearOf(f.value) && (g.value.length > f.value.length || g.value.length === f.value.length && j < i)));
    if (!keep.length) continue;
    // כשהעצים חלוקים, מראים מי אמר מה
    out.append(el('dt', {textContent: names[kind] || kind}), el('dd', {}, keep.map(f => el('div', {}, f.value, keep.length > 1 && el('small', {textContent: ` לפי עץ ${TREES[f.tree]}`})))));
  }
  if (p.holocaust) out.append(el('dt', {textContent: 'גורל'}), el('dd', {textContent: fate(p)}));
  else if (p.fate === 'unknown') out.append(el('dt', {textContent: 'גורל'}), el('dd', {textContent: 'לא ידוע'}));
  return out.children.length ? out : null;
}
function profile(p) {
  const tie = me && p.id !== me && kin(me, p.id);
  const acts = el('div', {className: 'acts'}), slot = el('div');
  if (tie) acts.append(button('link', 'איך אנחנו קשורים?', () => connect(me, p.id)));
  acts.append(button('link', tie ? 'קשר לאדם אחר' : 'קשר לאדם אחר בעץ', () => {
    if (slot.firstChild) return slot.replaceChildren();
    const box = el('div', {className: 'picker'}, icon('search'), el('input', {type: 'search', autocomplete: 'off', placeholder: 'שם האדם השני', ariaLabel: 'שם האדם השני'}), el('div', {className: 'hits', hidden: true}));
    slot.append(box);
    picker(box, id => { if (id !== p.id && connect(p.id, id) === false) slot.replaceChildren(el('p', {className: 'doubt', textContent: `לא נמצא בעץ קשר בין ${p.short} לבין ${get(id).short}.`})); }).focus();
  }));
  acts.append(button('world', 'מאיפה באו האבות', () => { location.href = `../map/index.html#${p.id}`; }));
  acts.append(p.id === me ? button('close', 'זה לא אני', () => setMe(null)) : button('me', 'זה אני', () => setMe(p.id)));

  const pics = p.photos.filter(x => x.src), away = p.photos.filter(x => !x.src);
  function photo(x, index) {
    const caption = x.caption || p.name;
    const preview = el('button', {type: 'button', ariaHasPopup: 'dialog', ariaLabel: 'הגדלת התמונה '+caption},
      el('img', {src: x.src, alt: caption, loading: 'lazy'}));
    preview.onclick = () => openPhotoAlbum(p.name, pics, index);
    return el('figure', {}, preview, el('figcaption', {textContent: caption, title: x.credit || ''}));
  }
  const fam = (title, ids) => ids.length ? [el('h3', {textContent: title}), ids.map(i => row(get(i), () => go(i), lifeLine(get(i))))] : [];
  const link = x => web(x.url) ? el('a', {href: x.url, target: '_blank', rel: 'noopener', textContent: x.title}) : document.createTextNode(x.title || '');
  card.replaceChildren(...[
    el('h2', {textContent: p.name}),
    (p.life || p.holocaust) && el('p', {className: 'life', textContent: [p.life, fate(p)].filter(Boolean).join(' · ')}),
    p.spouses.length && el('p', {className: 'wed'}, icon('heart'), el('span', {}, `${he(p, 'בן הזוג', 'בת הזוג')} של `, p.spouses.flatMap((i, n) => { const b = el('button', {type: 'button', textContent: get(i).short}); b.onclick = () => go(i); return [n ? ' ושל ' : '', b]; }))),
    toMe(p) && el('p', {className: 'tie'}, el('em', {textContent: toMe(p) + far(tie)})),
    acts, slot,
    pics.length && el('div', {className: 'photos', tabIndex: 0, ariaLabel: 'תצלומים'}, pics.map(photo)),
    p.bio.length && el('div', {className: 'text'}, p.bio.map(t => el('p', {textContent: t}))),
    facts(p),
    (p.guesses.length || p.uncertain) && el('div', {className: 'doubt'}, el('b', {textContent: 'השערה לא מבוססת'}), (p.guesses.length ? p.guesses : ['הפרטים על האדם הזה עדיין לא אומתו.']).map(t => el('p', {textContent: t}))),
    p.stories.length && el('h3', {textContent: 'סיפורים'}),
    p.stories.map((s, i) => s.title ? el('details', {open: p.stories.length < 3 || !i && !p.bio.length}, el('summary', {textContent: s.title}), el('div', {}, s.text.map(t => el('p', {textContent: t})))) : s.text.map(t => el('p', {textContent: t}))),
    fam('הורים', p.parents), fam(p.spouses.length > 1 ? 'בני זוג' : he(p, 'בת זוג', 'בן זוג').replace('/', ' או '), p.spouses), fam('ילדים', p.children), fam('אחים ואחיות', siblings(p)),
    el('h3', {textContent: 'מקורות וקישורים'}),
    el('ul', {className: 'sources'}, [...away, ...p.links, ...p.sources].filter(x => !x.url?.startsWith('../')).map(x => el('li', {}, link(x))),
      p.records.map(r => el('li', {}, el('a', {href: `../${r.tree}/index.html#${encodeURIComponent(r.id)}`, textContent: `הכרטיס בעץ ${TREES[r.tree]}`})))),
  ].flat(3).filter(Boolean));
  card.scrollTop = 0;
}
function tale({a, b, path, term, far}) {
  const p = get(a), q = get(b), mine = a === me;
  const line = term ? (mine ? `${q.short}: ${term} שלכם` : `${q.short}: ${term} של ${p.short}`) + far : `${q.short} ו${mine ? 'אתם' : p.short} קשורים דרך נישואין`;
  const list = el('ol', {className: 'chain'});
  path.forEach((id, i) => {
    if (i) list.append(el('li', {className: 'via', textContent: step(path[i - 1], id)}));
    list.append(el('li', {}, row(get(id), () => go(id), lifeLine(get(id)))));
  });
  card.replaceChildren(el('h2', {textContent: line}), el('p', {className: 'life', textContent: path.length === 2 ? 'קשר ישיר' : `${path.length - 1} צעדים בעץ`}),
    el('div', {className: 'acts'}, button('back', `חזרה אל ${q.short}`, () => go(b)), button('link', 'הכיוון ההפוך', () => connect(b, a))), list);
  card.scrollTop = 0;
}
function setMe(id) {
  me = id; store.set(ME, id);
  $('mine').hidden = !me;
  if (me && view.id !== me) return go(me);
  if (view.mode === 'person') show(view, false);
}

// ——— כרטיס נשלף בטלפון ———
function grip() { const open = panel.classList.contains('open'); $('grip').setAttribute('aria-expanded', open); $('grip').setAttribute('aria-label', open ? 'סגירת הפרטים' : 'פתיחת הפרטים'); if (small.matches) { card.inert = !open; if (!open) card.scrollTop = 0; } else card.inert = false; }
{
  let from = null, moved = 0;
  $('grip').addEventListener('pointerdown', e => { from = {y: e.clientY, open: panel.classList.contains('open')}; moved = 0; $('grip').setPointerCapture(e.pointerId); });
  $('grip').addEventListener('pointermove', e => {
    if (!from) return;
    moved = e.clientY - from.y;
    if (Math.abs(moved) < 6) return;
    const rest = panel.offsetHeight - 84, y = Math.min(rest, Math.max(0, (from.open ? 0 : rest) + moved));
    panel.classList.add('pull'); panel.style.transform = `translateY(${y}px)`;
  });
  const end = () => { if (!from) return; panel.classList.remove('pull'); panel.style.transform = ''; if (Math.abs(moved) > 36) { panel.classList.toggle('open', moved < 0); grip(); } from = null; };
  $('grip').addEventListener('pointerup', end); $('grip').addEventListener('pointercancel', end);
  $('grip').addEventListener('click', () => { if (Math.abs(moved) < 6) { panel.classList.toggle('open'); grip(); } moved = 0; });
}

// ——— גרירה, צביטה, גלגלת ומקלדת ———
{
  const touch = new Map(); let start = null, dragged = false, flick = {x: 0, y: 0, t: 0}, spin;
  const pair = () => { const [a, b] = [...touch.values()]; return {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y)}; };
  stage.addEventListener('pointerdown', e => {
    if (e.button) return;
    halt(); cancelAnimationFrame(spin);
    touch.set(e.pointerId, {x: e.clientX, y: e.clientY});
    if (touch.size === 1) { dragged = false; start = {x: e.clientX, y: e.clientY}; flick = {x: 0, y: 0, t: 0}; }
  });
  addEventListener('pointermove', e => {
    const was = touch.get(e.pointerId);
    if (!was) return;
    if (touch.size === 1) {
      if (!dragged && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 6) return;
      if (!dragged) { dragged = true; stage.classList.add('drag'); }
      const dx = e.clientX - was.x, dy = e.clientY - was.y;
      cam.x += dx; cam.y += dy; flick = {x: dx, y: dy, t: performance.now()};
      touch.set(e.pointerId, {x: e.clientX, y: e.clientY}); apply();
    } else if (touch.size === 2) {
      const a = pair(); touch.set(e.pointerId, {x: e.clientX, y: e.clientY}); const b = pair();
      dragged = true; cam.x += b.x - a.x; cam.y += b.y - a.y; zoomAt(b.x, b.y, b.d / a.d);
    }
  });
  const lift = e => {
    if (!touch.delete(e.pointerId) || touch.size) return;
    stage.classList.remove('drag');
    if (dragged && !calm.matches && performance.now() - flick.t < 40) {
      const roll = () => { flick.x *= .93; flick.y *= .93; cam.x += flick.x; cam.y += flick.y; apply(); if (Math.hypot(flick.x, flick.y) > .4) spin = requestAnimationFrame(roll); };
      roll();
    }
  };
  addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
  stage.addEventListener('click', e => {
    if (dragged) { dragged = false; if (e.detail) return; }
    let id = e.target.closest('.node')?.dataset.id;
    if (!id && view.mode === 'all' && e.detail) {     // באצבע קל להחטיא נקודה
      const x = (e.clientX - cam.x) / cam.k, y = (e.clientY - cam.y) / cam.k; let best = 26 / cam.k;
      for (const [i, s] of spots) { const d = Math.hypot(s.x - x, s.y - y) - s.w / 2; if (d < best) { best = d; id = i; } }
    }
    if (!id) return;
    if (id === view.id && small.matches) { panel.classList.add('open'); grip(); }
    else if (id === view.id) { if (panel.hidden) $('panel-open').click(); }
    else go(id);
  });
  stage.addEventListener('wheel', e => {
    e.preventDefault(); halt(); cancelAnimationFrame(spin);
    const unit = e.deltaMode ? 30 : 1;
    zoomAt(e.clientX, e.clientY, Math.exp(-Math.max(-90, Math.min(90, e.deltaY * unit)) * (e.ctrlKey ? .012 : .0024)));
  }, {passive: false});
  stage.addEventListener('dragstart', e => e.preventDefault());
  stage.addEventListener('scroll', () => stage.scrollTo(0, 0));
  stage.addEventListener('keydown', e => {
    const dir = {ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0]}[e.key], from = spots.get(document.activeElement?.dataset?.id);
    if (!dir || !from) return;
    e.preventDefault();
    let best, score = Infinity;
    for (const [i, s] of spots) { const dx = s.x - from.x, dy = s.y - from.y, along = dx * dir[0] + dy * dir[1], off = Math.abs(dx * dir[1]) + Math.abs(dy * dir[0]); const cost = along + off * 1.5 + (off > along * 1.2 ? 1000 : 0); if (along > 4 && cost < score) { score = cost; best = i; } }
    if (!best) return;
    document.activeElement.tabIndex = -1; const n = els.get(best); n.tabIndex = 0; n.focus({preventScroll: true});
    const s = spots.get(best), f = frame(), x = s.x * cam.k + cam.x, y = s.y * cam.k + cam.y;
    if (x < f.left + 90 || x > f.left + f.w - 90 || y < f.top + 70 || y > f.top + f.h - 70) lookAt(s.x, s.y, cam.k);
  });
}
for (const b of document.querySelectorAll('[data-zoom]')) b.onclick = () => {
  if (b.dataset.zoom === 'fit') return home();
  halt(); const f = frame(); zoomAt(f.left + f.w / 2, f.top + f.h / 2, +b.dataset.zoom, true);
};

// ——— התחלה ———
const files = Promise.all(Object.keys(TREES).map(async t => {
  const r = await fetch(`../${t}/data.json`, {cache: 'no-cache'});
  if (!r.ok) throw new Error(t);
  return [t, await r.json()];
}));
files.then(list => {
  Family.load(Object.fromEntries(list));
  const old = store.get('me');           // הבחירה בעץ ברומברג חלפין
  me = get(store.get(ME))?.id || (old && get('bromberg-halpin/' + old)?.id) || null;
  $('mine').hidden = !me;
  picker($('search'), go);
  picker($('who'), setMe);
  $('all').onclick = () => show({mode: 'all'});
  $('mine').onclick = () => go(me);
  const pool = [...people.values()].filter(p => p.weight > 1); let last;
  $('story').onclick = () => {
    let p; do p = pool[Math.floor(Math.random() * pool.length)]; while (p === last || p.id === view.id);
    last = p; go(p.id);
    if (!panelShown) $('panel-open').click();
    if (small.matches) setTimeout(() => { panel.classList.add('open'); grip(); }, 900);
  };
  $('hello-close').onclick = () => { $('hello').hidden = true; home(); };
  $('panel-close').onclick = () => { panelShown = false; panel.hidden = true; $('panel-open').hidden = false; home(); $('panel-open').focus(); };
  $('panel-open').onclick = () => { panelShown = true; panel.hidden = false; $('panel-open').hidden = true; home(); card.focus(); };
  addEventListener('popstate', () => read(false));
  addEventListener('keydown', e => {
    if (e.key === '/' && !e.target.closest('input')) { e.preventDefault(); $('search').querySelector('input').focus(); }
    if (e.key === 'Escape' && panel.classList.contains('open')) { panel.classList.remove('open'); grip(); }
  });
  small.addEventListener('change', () => show(view, false));
  let wide = innerWidth, resize;
  addEventListener('resize', () => { if (small.matches && innerWidth === wide) return; wide = innerWidth; clearTimeout(resize); resize = setTimeout(() => home(false), 120); });
  $('hello').hidden = !!me || !!location.hash.slice(1);
  if (!location.hash.slice(1) && me) show({mode: 'person', id: me}, false); else read(false);
}).catch(error => {
  console.error(error);
  $('wait').textContent = location.protocol === 'file:' ? 'העץ המאוחד פועל רק דרך האתר או שרת מקומי. ההוראות נמצאות ב־README.' : 'לא הצלחנו לטעון את העץ. רעננו את העמוד ונסו שוב.';
});
})();
