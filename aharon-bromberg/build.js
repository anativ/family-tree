// בונה את התמליל בעמוד מתוך transcript.txt, וכותב גם transcript.md ו־transcript.pdf.
// מריצים מתיקיית האתר: node aharon-bromberg/build.js
// ב־index.html מתעדכנים רק הקטעים שבין <!-- build:שם --> ל־<!-- /build:שם -->. את השאר עורכים ישירות.
// ה־PDF נוצר רק אם Google Chrome או Chromium מותקנים. אפשר להצביע עליהם במשתנה CHROME.
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');

const DIR = __dirname, SITE = 'https://anativ.github.io/family-tree/aharon-bromberg/';
const TITLE = 'אהרון לייב ברומברג מספר את סיפור בריחתו מוורשה';
const WHO = { a: 'אהרון', q: 'רינת' };
const NOTE = 'התמליל נעשה בעזרת מודל לזיהוי דיבור בעברית ועבר עריכה. [לא ברור] מסמן מקום שבו הדיבור לא נשמע בבירור, '
  + 'ו־[?] מסמן מילה שהשמיעה שלה לא ודאית. ייתכנו טעויות, בעיקר בשמות מקומות.';
const LONG_PARAGRAPH = 320; // אחרי כמה תווים פסקה של אותו דובר נחתכת

const secs = ts => ts.split(':').reduce((s, p) => s * 60 + +p, 0);
const fmt = s => { s = Math.floor(s); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const escape = t => t.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const rich = t => escape(t)
  .replaceAll('[לא ברור]', '<span class="unclear">[לא ברור]</span>')
  .replaceAll('[?]', '<span class="unclear" title="השמיעה לא ודאית">[?]</span>');

// ---------- קריאת התמליל ----------
let lede = '', duration = 0, breakHere = true;
const chapters = [];
fs.readFileSync(path.join(DIR, 'transcript.txt'), 'utf8').split('\n').forEach((raw, i) => {
  const line = raw.trim();
  if (!line) { breakHere = true; return; }
  if (line.startsWith('//')) return;
  const fail = () => { throw new Error(`transcript.txt, שורה ${i + 1}: ${line}`); };
  if (line.startsWith('@lede ')) lede = line.slice(6).trim();
  else if (line.startsWith('@duration ')) duration = +line.slice(10);
  else if (line.startsWith('## ')) {
    const [t, stop, title] = line.slice(3).split('|').map(s => s.trim());
    if (!title) fail();
    chapters.push({ t: secs(t), stop, title, turns: [] });
    breakHere = true;
  } else {
    const m = line.match(/^([aq])\s+(\d+:\d{2}(?::\d{2})?)\s+(.+)$/);
    if (!m || !chapters.length) fail();
    const [, who, t, text] = m, turns = chapters.at(-1).turns, last = turns.at(-1);
    const long = last && last.segs.reduce((n, s) => n + s.text.length, 0) > LONG_PARAGRAPH;
    if (breakHere || !last || last.who !== who || long) turns.push({ who, segs: [] });
    turns.at(-1).segs.push({ t: secs(t), text });
    breakHere = false;
  }
});
if (!duration) throw new Error('חסרה שורת @duration ב־transcript.txt');
let previous = -1;
for (const c of chapters) for (const turn of c.turns) for (const { t } of turn.segs) {
  if (t < previous) throw new Error(`הזמנים חוזרים אחורה ב־${fmt(t)}`);
  if (t > duration) throw new Error(`הזמן ${fmt(t)} אחרי סוף ההקלטה`);
  previous = t;
}

// ---------- העמוד ----------
const transcript = chapters.map((c, i) => [
  `<section class="chapter" id="ch-${i + 1}" data-t="${c.t}">`,
  `<h2><span aria-hidden="true"></span><span class="title">${rich(c.title)}</span></h2>`,
  ...c.turns.map(turn => {
    const t0 = turn.segs[0].t;
    const segs = turn.segs.map(s => `<span class="seg" data-t="${s.t}">${rich(s.text)}</span>`).join(' ');
    return `<p class="turn ${turn.who}"><button class="ts" type="button" data-seek="${t0}" aria-label="ניגון מ־${fmt(t0)}">${fmt(t0)}</button><span class="text">${segs}</span></p>`;
  }),
  '</section>'].join('\n')).join('\n');

// התחנות על הדרך. כל שם עולה לשורה העליונה או התחתונה, איפה שיש לו מקום.
const TRACK = 860, width = label => 6.6 * label.length + 6, rows = [null, null];
const stops = chapters.filter(c => c.stop !== '-').map(c => {
  const at = 100 * c.t / duration;
  const room = row => rows[row] ? (at - rows[row].at) / 100 * TRACK - (width(rows[row].stop) + width(c.stop)) / 2 : Infinity;
  const low = room(0) < 10 && room(1) > room(0) ? 1 : 0;
  if (Math.max(room(0), room(1)) < 10) console.warn(`אזהרה: השם ״${c.stop}״ עלול לגעת בשכן שלו`);
  rows[low] = { at, stop: c.stop };
  return `<button class="stop${low ? ' low' : ''}" type="button" data-seek="${c.t}" style="inset-inline-start:${at.toFixed(3)}%" `
    + `aria-label="קפיצה אל: ${escape(c.title)}"><span class="dot"></span><span class="label">${rich(c.stop)}</span></button>`;
}).join('\n');

const pagePath = path.join(DIR, 'index.html');
const parts = { lede: rich(lede), dur: fmt(duration), stops, transcript };
let page = fs.readFileSync(pagePath, 'utf8').replace(/(<!-- build:(\w+) -->)[\s\S]*?(<!-- \/build:\2 -->)/g, (all, open, name, close) => {
  if (!(name in parts)) throw new Error(`index.html: אין קטע בשם ${name}`);
  const value = parts[name]; delete parts[name];
  return value.includes('\n') ? `${open}\n${value}\n${close}` : open + value + close;
});
if (Object.keys(parts).length) throw new Error(`index.html: חסרים הסימונים ${Object.keys(parts).join(', ')}`);
page = page.replace(/aria-valuemax="\d+"/, `aria-valuemax="${Math.floor(duration)}"`);
fs.writeFileSync(pagePath, page);
const count = chapters.reduce((n, c) => n + c.turns.reduce((m, turn) => m + turn.segs.length, 0), 0);
console.log(`index.html: ${chapters.length} פרקים, ${count} משפטים`);

// ---------- Markdown ----------
const md = [`# ${TITLE}`, '', lede, '', `ההקלטה, עם תמליל שמתקדם יחד איתה: ${SITE}`, '', NOTE, ''];
for (const c of chapters) {
  md.push(`## ${c.title}`, '');
  for (const turn of c.turns) md.push(`**${WHO[turn.who]}** (${fmt(turn.segs[0].t)}): ${turn.segs.map(s => s.text).join(' ')}`, '');
}
fs.writeFileSync(path.join(DIR, 'transcript.md'), md.join('\n'));
console.log('transcript.md');

// ---------- PDF ----------
const font = (family, file, weights, hebrew) => `@font-face { font-family: "${family}"; font-weight: ${weights}; `
  + `src: url(data:font/woff2;base64,${fs.readFileSync(path.join(DIR, '../assets', file)).toString('base64')}) format("woff2");`
  + `${hebrew ? ' unicode-range: U+0590-05FF,U+FB1D-FB4F,U+20AA;' : ''} }`;
const printable = `<!doctype html>
<html lang="he" dir="rtl"><head><meta charset="utf-8"><title>${TITLE}</title>
<style>
${font('Frank Ruhl Libre', 'frank-ruhl-libre-latin-wght-normal.woff2', '300 900')}
${font('Frank Ruhl Libre', 'frank-ruhl-libre-hebrew-wght-normal.woff2', '300 900', true)}
${font('Assistant', 'assistant-latin-wght-normal.woff2', '200 800')}
${font('Assistant', 'assistant-hebrew-wght-normal.woff2', '200 800', true)}
@page { size: A4; margin: 20mm 19mm 22mm;
  @bottom-center { content: counter(page); font-family: Assistant, sans-serif; font-size: 9pt; color: #59675f; } }
* { box-sizing: border-box; }
body { margin: 0; color: #273e33; font-family: "Frank Ruhl Libre", serif; font-size: 11.5pt; line-height: 1.62; }
h1 { margin: 0; color: #1c4436; font-weight: 750; font-size: 28pt; line-height: 1.05; letter-spacing: -.02em; }
h1 span { display: block; margin-top: 5pt; color: #8e5921; font-weight: 500; font-size: 15pt; letter-spacing: 0; }
.lede { margin: 14pt 0 0; max-width: 140mm; }
.meta { margin: 10pt 0 0; max-width: 140mm; font-family: Assistant, sans-serif; font-size: 9pt; line-height: 1.55; color: #59675f; }
.meta a { color: #1c4436; unicode-bidi: isolate; }
hr { border: 0; border-top: .5pt solid #dfdfd3; margin: 16pt 0 4pt; }
h2 { margin: 16pt 0 6pt; padding-inline-start: 13mm; color: #1c4436; font-weight: 750; font-size: 13.5pt; break-after: avoid; }
.turn { display: grid; grid-template-columns: 13mm 1fr; align-items: baseline; margin: 0 0 6pt; orphans: 2; widows: 2; }
.ts { font-family: Assistant, sans-serif; font-size: 8.5pt; color: #59675f; direction: ltr; text-align: right; }
.turn.q .text { font-family: Assistant, sans-serif; font-size: 10pt; line-height: 1.6; color: #59675f; }
.unclear { font-family: Assistant, sans-serif; font-size: .8em; color: #7a8780; }
</style></head><body>
<h1>אהרון לייב ברומברג<span>מספר את סיפור בריחתו מוורשה</span></h1>
<p class="lede">${rich(lede)}</p>
<p class="meta">השאלות של רינת מופיעות בכתב הזה, ומימין לכל פסקה מופיע הזמן שלה בהקלטה. ${rich(NOTE)}<br>ההקלטה, עם תמליל שמתקדם יחד איתה: <a href="${SITE}" dir="ltr">${SITE}</a></p>
<hr>
${chapters.map(c => [`<h2>${rich(c.title)}</h2>`, ...c.turns.map(turn =>
  `<p class="turn ${turn.who}"><span class="ts">${fmt(turn.segs[0].t)}</span><span class="text">${turn.segs.map(s => rich(s.text)).join(' ')}</span></p>`)].join('\n')).join('\n')}
</body></html>`;

const printPath = path.join(os.tmpdir(), 'aharon-bromberg-print.html');
fs.writeFileSync(printPath, printable);
const chrome = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium', 'google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser']
  .filter(Boolean).find(c => !spawnSync(c, ['--version'], { stdio: 'ignore' }).error);
if (!chrome) {
  console.log(`לא נמצא Chrome, ולכן transcript.pdf לא עודכן. אפשר לפתוח את ${printPath} בדפדפן ולשמור כ־PDF.`);
} else {
  const pdf = path.join(DIR, 'transcript.pdf');
  const run = spawnSync(chrome, ['--headless=new', '--disable-gpu', '--no-pdf-header-footer', '--virtual-time-budget=10000',
    `--print-to-pdf=${pdf}`, 'file://' + printPath], { stdio: 'ignore' });
  if (run.status !== 0) throw new Error('Chrome לא הצליח ליצור את transcript.pdf');
  console.log('transcript.pdf');
}
