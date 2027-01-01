// מאחד את ארבעת קובצי data.json לעץ אחד, ומחשב את הקשר בין כל שני אנשים.
const TREES = {
 'bromberg-halpin': 'ברומברג חלפין',
 'dain-kogan': 'דאין קוגן',
 'kuker': 'קוקר',
 'nativ-halevi': 'נתיב הלוי',
};

const Family = (() => {
 const people = new Map(), alias = new Map();
 const list = v => Array.isArray(v) ? v : v ? [v] : [];
 const uniq = a => [...new Set(a)];
 const he = (p, m, f) => p.sex === 'f' ? f : p.sex === 'm' ? m : `${m}/${f}`;
 const ltr = s => `\u2066${s}\u2069`;
 const MONTHS = 'ינואר פברואר מרץ אפריל מאי יוני יולי אוגוסט ספטמבר אוקטובר נובמבר דצמבר'.split(' ');
 const date = s => String(s || '').replace(/^(\d{4})-(\d\d)-(\d\d)$/, (_, y, m, d) => `${+d} ב${MONTHS[m - 1]} ${y}`);
 const yearOf = s => String(s || '').match(/\b(1[5-9]|20)\d\d\b/)?.[0];
 const fuzzy = s => /בערך|בסביבות|\?| או /.test(s || '');

 // כל עץ נשמר במבנה אחר. כאן הם מתורגמים לשפה אחת.
 function normalize(tree, data, raw) {
  const facts = [], add = (kind, value) => value && facts.push({kind, value: date(value), tree});
  const range = String(raw.label || raw.years || '').match(/^(\d{4})\s*[–-]\s*(\d{4}|\?)$/);
  let birth = raw.birth, death = raw.death;
  const named = [...list(raw.facts).map(f => [f.name, f.value]), ...Object.entries(raw.details || {})];
  for (const [name, value] of named) {
   if (/^(ילדים|בן זוג|בת זוג|הורים)$/.test(name)) continue;
   if (/^נולד/.test(name)) birth ??= value;
   else if (/^(נפטר|נרצח)/.test(name)) { death ??= value; if (/^נרצח/.test(name)) facts.push({kind: 'killed', value: '', tree}); }
   else add(/^קבור/.test(name) ? 'burial' : name, value);
  }
  if (range) { birth ??= range[1]; if (range[2] !== '?') death ??= range[2]; }
  add('birth', raw.birthHebrew && birth ? `${date(birth)}, ${raw.birthHebrew}` : birth); add('birthPlace', raw.birthPlace);
  add('death', raw.deathHebrew && death ? `${date(death)}, ${raw.deathHebrew}` : death);
  add('deathPlace', raw.deathPlace); add('married', raw.married); add('burial', raw.burial); add('lived', raw.lived);
  const link = s => ({title: s.title || s.name, url: s.url});
  const stories = list(raw.stories).map(s => {
   if (!data.stories) return {text: [s]};
   const full = data.stories.find(x => x.id === s || x.title === s);
   return full && {title: full.title, text: full.text};
  }).filter(Boolean);
  const plain = !data.stories && stories.length === 1 ? stories.pop() : null;
  return {
   tree, id: raw.id, name: raw.name, facts, stories,
   sex: {male: 'm', female: 'f'}[raw.sex] || raw.sex || raw.gender || null,
   birth, death, fate: raw.fate,
   bio: [raw.bio || raw.about, ...(plain?.text || []), raw.note].filter(Boolean),
   guesses: [...list(raw.unverified), ...list(raw.unprovenGuess), ...list(raw.unverifiedGuesses)],
   uncertain: !!raw.uncertain,
   photos: [...list(raw.photos), ...list(raw.images), ...list(data.images).filter(i => i.people?.includes(raw.id))]
    .map(x => x.file ? {src: x.file.startsWith('../') ? x.file : `../${tree}/${x.file}`, caption: x.caption, credit: x.credit, source: x.source, license: x.license} : link(x)),
   links: list(raw.links).map(link), sources: list(raw.sources).map(link),
  };
 }

 function load(files) {
  for (const group of SAME) for (const key of group) alias.set(key, group[0]);
  const at = (tree, id) => { const k = `${tree}/${id}`; return alias.get(k) || k; };
  for (const [tree, data] of Object.entries(files)) for (const raw of data.people) {
   const key = at(tree, raw.id);
   if (!people.has(key)) people.set(key, {id: key, records: [], parents: [], spouses: [], children: [], guessParents: false});
   const p = people.get(key);
   p.records.push(normalize(tree, data, raw));
   for (const r of ['parents', 'spouses', 'children']) p[r].push(...list(raw[r]).map(id => at(tree, id)));
   if (raw.unverifiedParents) { p.parents.push(...raw.unverifiedParents.map(id => at(tree, id))); p.guessParents = true; }
  }
  for (const p of people.values()) {
   for (const r of ['parents', 'spouses', 'children']) p[r] = uniq(p[r]).filter(id => people.has(id) && id !== p.id);
   p.records.sort((a, b) => (`${b.tree}/${b.id}` === p.id) - (`${a.tree}/${a.id}` === p.id));
   p.name = p.records[0].name;
   p.short = p.name.replace(/\s*\(.*?\)/g, '').replace(/ לבית .*/, '');
   p.sex = p.records.map(r => r.sex).find(Boolean) || null;
   p.trees = uniq(p.records.map(r => r.tree));
   p.tone = p.records[0].tree;
   const pick = k => p.records.map(r => r[k]).find(yearOf);
   p.birth = pick('birth'); p.death = pick('death');
   p.fate = p.records.map(r => r.fate).find(Boolean) || '';
   p.face = FACES[p.id];
   p.bio = uniq(p.records.flatMap(r => r.bio));
   p.stories = p.records.flatMap(r => r.stories).filter((s, i, a) => a.findIndex(x => (x.title || x.text[0]) === (s.title || s.text[0])) === i);
   p.guesses = uniq(p.records.flatMap(r => r.guesses));
   p.uncertain = p.records.some(r => r.uncertain);
   const once = a => a.filter((x, i) => a.findIndex(y => (y.src || y.title) === (x.src || x.title) && y.url === x.url) === i);
   p.photos = once(p.records.flatMap(r => r.photos));
   p.links = once(p.records.flatMap(r => r.links)); p.sources = once(p.records.flatMap(r => r.sources));
   p.weight = Math.min(5, p.stories.length + (p.bio.join('').length > 110) + (p.photos.length > 0));
   const b = yearOf(p.birth), d = yearOf(p.death), q = (s, y) => /לפני/.test(s) ? 'לפני ' + y : fuzzy(s) ? 'כ־' + y : y;
   p.year = +b || +d - 65 || null;
   p.life = b && d ? ltr(`${fuzzy(p.birth) ? '~' : ''}${b}–${/לפני/.test(p.death) ? '?' : d}`)
    : b ? `${he(p, 'נולד', 'נולדה')} ${q(p.birth, b)}` : d ? `${he(p, 'נפטר', 'נפטרה')} ${q(p.death, d)}` : '';
   p.holocaust = p.fate.includes('Holocaust');
  }
  for (const p of people.values()) {  // קשר שנרשם רק בצד אחד
   for (const id of p.parents) if (!people.get(id).children.includes(p.id)) people.get(id).children.push(p.id);
   for (const id of p.children) if (!people.get(id).parents.includes(p.id)) people.get(id).parents.push(p.id);
   for (const id of p.spouses) if (!people.get(id).spouses.includes(p.id)) people.get(id).spouses.push(p.id);
  }
  for (const p of people.values()) p.parents.sort((a, b) => (people.get(a).sex === 'f') - (people.get(b).sex === 'f'));
  const paint = id => { for (const c of people.get(id)?.children || []) {
   const p = people.get(c); p.tone = 'joint';
   for (const s of p.spouses) if (people.get(s).trees.length > 1 && people.get(s).tone !== 'dain-kogan') people.get(s).tone = 'joint';
   paint(c);
  } };
  paint(JOINT);
 }

 const get = id => people.get(alias.get(id) || id);
 const siblings = p => uniq(p.parents.flatMap(id => get(id).children)).filter(id => id !== p.id);

 // ——— שמות הקרבה ———
 function ups(id) {
  const found = new Map([[id, [id]]]), queue = [id];
  while (queue.length) { const x = queue.shift();
   for (const q of get(x).parents) if (!found.has(q)) { found.set(q, [...found.get(x), q]); queue.push(q); } }
  return found;
 }
 const ORD = ['', '', '', 'שנייה', 'שלישית', 'רביעית', 'חמישית', 'שישית'];
 const above = (n, p) => n === 1 ? he(p, 'אבא', 'אמא') : n === 2 ? he(p, 'סבא', 'סבתא') : n === 3 ? he(p, 'סבא רבא', 'סבתא רבתא') : he(p, 'אב קדמון', 'אם קדמונית');
 const below = (n, p) => n === 1 ? he(p, 'בן', 'בת') : n === 2 ? he(p, 'נכד', 'נכדה') : n === 3 ? he(p, 'נין', 'נינה') : he(p, 'צאצא', 'צאצאית');
 const cousin = (n, p) => he(p, 'בן דוד', 'בת דוד') + (n > 2 ? ` מדרגה ${ORD[n] || n - 1}` : '');
 const mate = p => he(p, 'בן זוג', 'בת זוג');

 function blood(a, b) {
  const A = ups(a), B = ups(b);
  let best = null;
  for (const [x, pa] of A) { const pb = B.get(x);
   if (pb && (!best || pa.length + pb.length < best.pa.length + best.pb.length)) best = {pa, pb}; }
  if (!best) return null;
  const {pa, pb} = best, u = pa.length - 1, d = pb.length - 1, p = get(b);
  const path = [...pa, ...pb.slice(0, -1).reverse()];
  let term;
  if (!u && !d) term = '';
  else if (!d) term = above(u, p);
  else if (!u) term = below(d, p);
  else if (u === 1 && d === 1) {
   const x = get(a).parents, y = p.parents, half = x.length > 1 && y.length > 1 && x.filter(i => y.includes(i)).length === 1;
   term = he(p, 'אח', 'אחות') + (half ? ' למחצה' : '');
  }
  else if (u === 1) term = d === 2 ? he(p, 'אחיין', 'אחיינית') : `${below(d - 1, p)} של ${he(get(pb[d - 1]), 'אח', 'אחות')}`;
  else if (d === 1) term = u === 2 ? he(p, 'דוד', 'דודה') : `${he(p, 'אח', 'אחות')} של ${above(u - 1, get(pa[u - 1]))}`;
  else if (u === d) term = cousin(u, p);
  else if (u > d) term = `${cousin(d, p)} של ${above(u - d, get(pa[u - d]))}`;
  else term = `${below(d - u, p)} של ${cousin(u, get(pb[d - u]))}`;
  return {term, path, u, d};
 }

 // הקשר של b אל a. הביטוי מתחבר ל״של״ או ל״שלך״.
 function kin(a, b) {
  if (a === b) return null;
  const own = blood(a, b);
  if (own) return own;
  const p = get(b), options = [];
  for (const s of get(a).spouses) {
   if (s === b) return {term: mate(p), path: [a, b]};
   const r = blood(s, b);
   if (r) options.push({path: [a, ...r.path], term: !r.d && r.u === 1 ? he(p, 'חם', 'חמות') : r.u === 1 && r.d === 1 ? he(p, 'גיס', 'גיסה') : `${r.term} של ${mate(get(s))}`});
  }
  for (const s of p.spouses) {
   const r = blood(a, s);
   if (r) options.push({path: [...r.path, b], term: !r.u && r.d === 1 ? he(p, 'חתן', 'כלה') : r.u === 1 && r.d === 1 ? he(p, 'גיס', 'גיסה') : r.u === 2 && r.d === 1 ? he(p, 'דוד', 'דודה') : `${mate(p)} של ${r.term}`});
  }
  if (options.length) return options.sort((x, y) => x.path.length - y.path.length)[0];
  const from = new Map([[a, null]]), queue = [a];   // הדרך הקצרה דרך כמה נישואים
  while (queue.length && !from.has(b)) { const x = queue.shift(), q = get(x);
   for (const n of [...q.parents, ...q.spouses, ...q.children]) if (!from.has(n)) { from.set(n, x); queue.push(n); } }
  if (!from.has(b)) return null;
  const path = []; for (let x = b; x; x = from.get(x)) path.unshift(x);
  return {term: '', path};
 }
 // מה השני בשביל הראשון, בצעד אחד לאורך הדרך
 const step = (a, b) => { const p = get(a), q = get(b);
  return p.parents.includes(b) ? above(1, q) : p.children.includes(b) ? below(1, q) : mate(q); };

 return {people, get, load, kin, step, siblings, he, yearOf};
})();

// שרת ה־MCP שבתיקייה mcp/ משתמש באותו איחוד ובאותו חישוב קרבה.
if (typeof module !== 'undefined') {
 Object.assign(globalThis, require('./links.js'));
 module.exports = {Family, TREES};
}
