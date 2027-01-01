import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {Client, StreamableHTTPClientTransport} from '@modelcontextprotocol/client';
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio';
import worker from './worker.mjs';

const transports = {
 stdio: () => new StdioClientTransport({command: process.execPath, args: [fileURLToPath(new URL('stdio.mjs', import.meta.url))]}),
 worker: () => new StreamableHTTPClientTransport(new URL('https://example.com/mcp'), {fetch: (url, init) => worker.fetch(new Request(url, init))}),
};
// הגרסאות הישנות של הפרוטוקול פותחות ב־initialize, והחדשה (2026-07-28) בלי פתיחה
for (const [name, transport] of Object.entries(transports)) for (const mode of ['legacy', 'auto']) test(`${name}, ${mode}`, async t => {
 const client = new Client({name: 'test', version: '1'}, {versionNegotiation: {mode}});
 await client.connect(transport());
 t.after(() => client.close());
 const raw = (tool, args = {}) => client.callTool({name: tool, arguments: args});
 const call = async (tool, args) => { const r = await raw(tool, args); assert.ok(!r.isError, r.content[0].text); return JSON.parse(r.content[0].text); };

 assert.deepEqual((await client.listTools()).tools.map(x => x.name).sort(), ['find_relationship', 'get_lineage', 'get_person', 'search_people', 'search_research']);

 const {people} = await call('search_people', {query: 'פייגה זיסל ויינברג'});
 assert.equal(people[0].id, 'bromberg-halpin/fz');
 assert.ok((await call('search_people', {query: 'אוסטרוב', limit: 3})).people.every(p => p.matched === 'record text'));

 const fz = await call('get_person', {person: 'bromberg-halpin/fz'});
 assert.deepEqual(await call('get_person', {person: 'https://anativ.github.io/family-tree/bromberg-halpin/index.html#fz'}), fz);
 assert.ok(fz.children.length && fz.sources.length);
 assert.ok(fz.photos.every(p => p.url.startsWith('http')));

 // קישורים יחסיים ו־HTML מהאתר הופכים לכתובות מלאות
 const al = await raw('get_person', {person: 'bromberg-halpin/al'});
 assert.doesNotMatch(al.content[0].text, /<a |\.\.\//);
 assert.match(al.content[0].text, /family-tree\/aharon-bromberg\/index\.html\)/);

 // אדם שמופיע בכמה עצים הוא אדם אחד, לפי כל אחד מהמזהים
 assert.equal((await call('get_person', {person: 'nativ-halevi/hagai'})).id, (await call('get_person', {person: 'bromberg-halpin/hag'})).id);

 const up = await call('get_lineage', {person: 'kuker/hagi', direction: 'ancestors', generations: 2});
 assert.equal(up.generations[0].people.length, 2);
 assert.ok(up.more);

 const kin = await call('find_relationship', {person_a: 'bromberg-halpin/fz', person_b: fz.children[0].id});
 assert.equal(kin.byBlood, true);
 assert.equal(kin.generationsDownToB, 1);

 const open = await call('search_research', {kind: 'question', status: 'open', limit: 2});
 assert.equal(open.results.length, 2);
 assert.ok(open.results.every(r => r.status === 'open'));

 assert.ok((await raw('get_person', {person: 'kuker/nobody'})).isError);
});
