// טוען את קובצי ה־JSON של האתר לארכיון אחד. האיחוד והקרבה מגיעים מ־explore/family.js.
import shared from '../explore/family.js';

export const {Family, TREES} = shared;
export const SITE = 'https://anativ.github.io/family-tree/';

// אותם כללים כמו בחיפוש בעמוד הבית
export const normalize = text => String(text).toLowerCase().replace(/[\u0591-\u05bd'״׳"]/g, '').replace(/[-־]/g, ' ').trim();
export const absolute = (url, page) => url ? new URL(url, SITE + page).href : undefined;
const join = (...parts) => parts.flat(Infinity).filter(Boolean).join('\n');
const sources = (list, page) => (list || []).filter(Boolean).map(s => ({title: s.title, url: absolute(s.url, page)}));
const people = list => (list || []).map(p => ({id: `${p.tree}/${p.id}`, name: p.name}));

export function buildArchive({trees, questions, updates, findings}) {
 Family.people.clear();
 Family.load(trees);
 const living = new Set();
 for (const [tree, data] of Object.entries(trees)) for (const p of data.people) if (p.living) living.add(Family.get(`${tree}/${p.id}`).id);

 const names = [...Family.people.values()].map(p => ({
  p,
  names: [...new Set(p.records.map(r => normalize(r.name)))],
  text: normalize(join(p.bio, p.guesses, p.records.map(r => r.facts.map(f => f.value)), p.stories.map(s => [s.title, s.text]))),
 }));

 const research = [
  ...questions.groups.flatMap(g => g.questions.map(q => ({
   kind: 'question', id: q.id, title: q.question, status: q.status || 'open', family: g.family, text: q.context, answer: q.answer,
   people: people(q.people), sources: sources(q.sources, 'questions/'), url: `${SITE}questions/#${q.id}`,
  }))),
  ...updates.updates.map(u => ({
   kind: 'update', id: u.id, title: u.title, date: u.discoveredAt, text: u.summary,
   changes: u.items.map(i => ({person: i.person, what: i.what, sources: sources(i.sources, 'updates/')})), url: `${SITE}updates/#${u.id}`,
  })),
  ...findings.findings.map(f => ({
   kind: 'finding', id: f.id, title: f.title, date: f.discoveredAt, text: f.description, howFound: f.foundHow, tags: f.tags,
   sources: sources([f.source, ...(f.related || []).map(r => ({title: r.label, url: r.url}))], 'findings/'), url: `${SITE}findings/#${f.id}`,
  })),
 ].map(item => ({item, text: normalize(JSON.stringify(item))}));

 return {living, names, research};
}
