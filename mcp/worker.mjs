// השרת הציבורי, ב־Cloudflare Workers. הנתונים נארזים בזמן הפריסה, ולכן כל שינוי בעצים דורש פריסה חדשה.
import {createMcpHandler} from '@modelcontextprotocol/server';
import {buildArchive, SITE} from './archive.mjs';
import {createServer} from './tools.mjs';
import bromberg from '../bromberg-halpin/data.json' with {type: 'json'};
import dain from '../dain-kogan/data.json' with {type: 'json'};
import kuker from '../kuker/data.json' with {type: 'json'};
import nativ from '../nativ-halevi/data.json' with {type: 'json'};
import questions from '../questions/questions.json' with {type: 'json'};
import updates from '../updates/updates.json' with {type: 'json'};
import findings from '../findings/findings.json' with {type: 'json'};

const archive = buildArchive({
 trees: {'bromberg-halpin': bromberg, 'dain-kogan': dain, kuker, 'nativ-halevi': nativ},
 questions, updates, findings,
});
const mcp = createMcpHandler(() => createServer(() => archive));

export default {
 fetch: request => new URL(request.url).pathname === '/mcp' ? mcp.fetch(request) : Response.redirect(SITE, 302),
};
