import {McpServer} from '@modelcontextprotocol/server';
import {z} from 'zod';
import {Family, TREES, SITE, absolute, normalize} from './archive.mjs';

const INSTRUCTIONS = `Read-only access to the Nativ family archive at ${SITE}: four family trees (Bromberg-Halpin, Dain-Kogan, Kuker, Nativ-Halevi) merged into one, with stories, sources and open research questions.
The records are in Hebrew. Search with Hebrew spelling, and try variants (ברומברג, חלפין / הלפרין) when a name is not found. Answer in the language the user writes in.
Anything under "unverified", or marked parentsUnverified, is a guess without a source. Always say so when you use it.
The archive lists living relatives by name only. Do not look up or add personal details about them.
Link to the "url" of the people you mention.`;

const plain = s => s?.replace(/[\u2066-\u2069]/g, '');
// בכמה סיפורים יש קישורי HTML. כל כרטיס נמצא בתיקייה אחת מתחת לשורש, ולכן הכתובות היחסיות מתחילות ב־../
const prose = s => s.replace(/<a [^>]*?href="([^"]+)"[^>]*>(.*?)<\/a>/g, (_, url, text) => `${text} (${absolute(url, 'explore/')})`).replace(/<[^>]+>/g, '');
const link = s => ({title: s.title, url: absolute(s.url, 'explore/')});
const brief = id => { const p = Family.get(id); return {id: p.id, name: p.name, life: plain(p.life) || undefined}; };
const card = r => `${SITE}${r.tree}/index.html#${encodeURIComponent(r.id)}`;
const words = query => normalize(query).split(/\s+/).filter(Boolean);
const reply = data => ({content: [{type: 'text', text: JSON.stringify(data)}]});

// מזהה כמו kuker/hagi, או קישור לכרטיס באתר
function find(ref) {
 let text = ref.trim();
 try { text = decodeURIComponent(text); } catch {}
 const hit = text.match(new RegExp(`(${Object.keys(TREES).join('|')})/(?:index\\.html)?#?([^#/?~]+)$`));
 const p = hit && Family.get(`${hit[1]}/${hit[2]}`);
 if (!p) throw new Error(`No person "${ref}". Use an id from search_people, such as "bromberg-halpin/fz", or a link to a card on the site.`);
 return p;
}

const person = z.string().describe('Person id from search_people, such as "bromberg-halpin/fz", or a link to their card on the site');
const readOnly = {readOnlyHint: true, openWorldHint: false};

// getArchive נקרא בכל בקשה, כדי שהשרת המקומי יראה שינויים בקבצים
export function createServer(getArchive) {
 const server = new McpServer({name: 'family-tree', title: 'עצי המשפחה', version: '1.0.0', websiteUrl: SITE}, {instructions: INSTRUCTIONS});

 server.registerTool('search_people', {
  title: 'Search people',
  description: 'Find people in the family archive by name, or by a place, occupation or event in their record. Name matches come first. Use Hebrew. Returns ids for the other tools.',
  inputSchema: z.object({
   query: z.string().min(1).describe('All words must match, for example "פייגה ברומברג" or "אוסטרוב"'),
   tree: z.enum(Object.keys(TREES)).optional().describe('Only people who appear in this tree'),
   limit: z.number().int().min(1).max(100).default(20),
  }),
  annotations: readOnly,
 }, async ({query, tree, limit}) => {
  const {names} = getArchive(), want = words(query), whole = want.join(' ');
  if (!want.length) return reply({total: 0, people: []});
  const rank = x => x.names.includes(whole) ? 0
   : x.names.some(n => n.startsWith(whole)) ? 1
   : x.names.some(n => want.every(w => n.includes(w))) ? 2
   : want.every(w => x.text.includes(w) || x.names.some(n => n.includes(w))) ? 3 : 4;
  const found = names.filter(x => !tree || x.p.trees.includes(tree)).map(x => ({p: x.p, rank: rank(x)})).filter(x => x.rank < 4)
   .sort((a, b) => a.rank - b.rank || a.p.name.localeCompare(b.p.name, 'he'));
  return reply({total: found.length, people: found.slice(0, limit).map(({p, rank}) => ({
   ...brief(p.id), trees: p.trees, parents: p.parents.map(id => Family.get(id).name), matched: rank === 3 ? 'record text' : 'name',
  }))});
 });

 server.registerTool('get_person', {
  title: 'Get a person',
  description: 'Everything the archive holds on one person: dates and places, close relatives, biography, stories, photos and sources. Facts name the tree they come from, because the trees sometimes disagree.',
  inputSchema: z.object({person}),
  annotations: readOnly,
 }, async args => {
  const {living} = getArchive(), p = find(args.person), names = [...new Set(p.records.map(r => r.name))];
  const facts = [];
  for (const f of p.records.flatMap(r => r.facts)) {
   const same = facts.find(x => x.kind === f.kind && x.value === f.value);
   if (same) same.trees.push(f.tree); else facts.push({kind: f.kind, value: f.value, trees: [f.tree]});
  }
  return reply({
   ...brief(p.id), otherNames: names.slice(1), sex: p.sex, living: living.has(p.id) || undefined, fate: p.fate || undefined,
   uncertain: p.uncertain || undefined, facts,
   parents: p.parents.map(brief), parentsUnverified: p.guessParents || undefined,
   spouses: p.spouses.map(brief), children: p.children.map(brief), siblings: Family.siblings(p).map(brief),
   bio: p.bio.map(prose), stories: p.stories.map(s => ({title: s.title, text: s.text.map(prose)})), unverified: p.guesses.map(prose),
   photos: p.photos.map(x => x.src ? {url: absolute(x.src, 'explore/'), caption: x.caption, credit: x.credit} : link(x)),
   links: p.links.map(link), sources: p.sources.map(link),
   url: card(p.records[0]), otherCards: p.records.slice(1).map(card),
  });
 });

 server.registerTool('get_lineage', {
  title: 'Get ancestors or descendants',
  description: 'List a person\'s ancestors or descendants, generation by generation. "via" is the id of the relative one generation closer to that person.',
  inputSchema: z.object({
   person,
   direction: z.enum(['ancestors', 'descendants']),
   generations: z.number().int().min(1).max(20).default(4),
  }),
  annotations: readOnly,
 }, async args => {
  getArchive();
  const start = find(args.person), next = args.direction === 'ancestors' ? 'parents' : 'children';
  const seen = new Set([start.id]), out = [];
  let row = [start];
  while (row.length && out.length < args.generations) {
   const people = [];
   for (const from of row) for (const id of from[next]) if (!seen.has(id)) {
    seen.add(id);
    const guess = (args.direction === 'ancestors' ? from : Family.get(id)).guessParents;
    people.push({...brief(id), via: from.id, unverified: guess || undefined});
   }
   if (people.length) out.push({generation: out.length + 1, people});
   row = people.map(x => Family.get(x.id));
  }
  return reply({person: brief(start.id), direction: args.direction, total: seen.size - 1, more: row.some(p => p[next].some(id => !seen.has(id))), generations: out});
 });

 server.registerTool('find_relationship', {
  title: 'Find how two people are related',
  description: 'Work out how two people are related, by blood or marriage, and list everyone on the path between them. The Hebrew relationship reads "person_b is the … of person_a".',
  inputSchema: z.object({person_a: person, person_b: person}),
  annotations: readOnly,
 }, async args => {
  getArchive();
  const a = find(args.person_a), b = find(args.person_b);
  if (a === b) return reply({related: true, samePerson: true, person: brief(a.id)});
  const kin = Family.kin(a.id, b.id);
  if (!kin) return reply({related: false, person_a: brief(a.id), person_b: brief(b.id)});
  const blood = kin.u !== undefined;
  return reply({
   related: true, person_a: brief(a.id), person_b: brief(b.id),
   relationship: kin.term ? `${b.name}: ${kin.term} של ${a.name}` : 'קשר דרך כמה נישואים',
   byBlood: blood, commonAncestor: blood ? brief(kin.path[kin.u]) : undefined,
   generationsUpFromA: kin.u, generationsDownToB: kin.d,
   path: kin.path.map((id, i) => ({...brief(id), relationToPrevious: i ? Family.step(kin.path[i - 1], id) : undefined})),
   url: `${SITE}explore/#${a.id}~${b.id}`,
  });
 });

 server.registerTool('search_research', {
  title: 'Search the research log',
  description: 'Search the genealogy research behind the trees: open and answered questions, verified updates to the trees, and general archive findings. Without a query, lists the latest entries.',
  inputSchema: z.object({
   query: z.string().optional().describe('Hebrew words, all of which must match'),
   kind: z.enum(['question', 'update', 'finding']).optional(),
   status: z.enum(['open', 'answered']).optional().describe('Questions only'),
   limit: z.number().int().min(1).max(50).default(5),
  }),
  annotations: readOnly,
 }, async ({query = '', kind, status, limit}) => {
  const want = words(query);
  const found = getArchive().research.filter(({item, text}) => (!kind || item.kind === kind) && (!status || item.status === status) && want.every(w => text.includes(w)))
   .map(x => x.item).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  return reply({total: found.length, results: found.slice(0, limit)});
 });

 return server;
}
