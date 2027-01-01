// השרת המקומי, בשביל Claude Code ו־Claude Desktop. קורא את הקבצים מהתיקייה, וטוען אותם מחדש כשהם משתנים.
import {execSync} from 'node:child_process';
import {existsSync, readFileSync, statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

// בהפעלה הראשונה אחרי clone מתקינים את החבילות. stdout שמור לפרוטוקול, ולכן הפלט הולך ל־stderr.
if (!existsSync(new URL('node_modules/@modelcontextprotocol/server', import.meta.url)))
 execSync('npm ci --omit=dev --ignore-scripts --no-audit --no-fund', {cwd: fileURLToPath(new URL('.', import.meta.url)), stdio: ['ignore', 2, 2]});

const {serveStdio} = await import('@modelcontextprotocol/server/stdio');
const {buildArchive, TREES} = await import('./archive.mjs');
const {createServer} = await import('./tools.mjs');

const file = path => new URL(`../${path}`, import.meta.url);
const read = path => JSON.parse(readFileSync(file(path), 'utf8'));
const trees = Object.keys(TREES), logs = ['questions/questions.json', 'updates/updates.json', 'findings/findings.json'];
const watched = [...trees.map(t => `${t}/data.json`), ...logs];

let stamp, archive;
function getArchive() {
 const now = watched.map(path => statSync(file(path)).mtimeMs).join();
 if (now !== stamp) {
  const [questions, updates, findings] = logs.map(read);
  archive = buildArchive({trees: Object.fromEntries(trees.map(t => [t, read(`${t}/data.json`)])), questions, updates, findings});
  stamp = now;
 }
 return archive;
}

serveStdio(() => createServer(getArchive));
