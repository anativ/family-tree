function FamilyTree(DATA,options) {
  const {people,families,stories=[],sources={},open=[]} = DATA;
  const ids = Object.keys(people);
  const $ = id => document.getElementById(id);
  const one = selector => document.querySelector(selector);
  const all = selector => document.querySelectorAll(selector);
  const small = matchMedia('(max-width: 960px)');
  const motion = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
  const icon = key => `<svg aria-hidden="true" viewBox="0 0 24 24" class="symbol"><use href="#i-${key}"/></svg>`;
  familyView(icon);
  const dates = text => text.replace(/\d+–[\d?]+/g, m => `<bdi dir="ltr">${m}</bdi>`);
  const src = keys => (Array.isArray(keys) ? keys : keys.split(' ')).map(key => {
    const [label,url] = sources[key];
    return url ? `<a href="${url}">${label}</a>` : label;
  }).join(', ');

  // The archive can also supply extra fields in the local edition.
  for (const p of Object.values(people)) {
    const v = p.priv || {};
    if (v.bio) p.bio = v.bio;
    p.facts = [...(p.facts || []), ...(v.facts || [])];
    p.pics = [...(p.pics || []), ...(v.pics || [])];
  }
  for (const story of stories) story.h = story.h.map(x => x.priv || x);
  const parentsOf = id => families.find(([,kids]) => kids.includes(id));
  const households = id => families.filter(([couple]) => couple.includes(id));
  const others = (list,id) => list.filter(other => other !== id);
  const storiesOf = id => stories.filter(story => story.p.includes(id));
  const first = options.first;
  const treeNames = {'bromberg-halpin':'ברומברג חלפין','dain-kogan':'דאין קוגן','kuker':'קוקר','nativ-halevi':'נתיב הלוי'};
  const slug = Object.keys(treeNames).find(k=>document.body.classList.contains(k));
  const switcher = document.createElement('label');
  switcher.className = 'switcher';
  switcher.innerHTML = icon('down') + '<select aria-label="מעבר לעץ אחר"></select>';
  switcher.title = 'מעבר לעץ אחר';
  const menu = switcher.querySelector('select');
  for (const [key,name] of Object.entries(treeNames)) menu.add(new Option(name,key,key===slug,key===slug));
  menu.onchange = () => {
    const target = menu.value;
    menu.value = slug;
    if (target !== slug) location.assign(`../${target}/index.html`);
  };
  one('.tree-heading').append(switcher);
  for (const [id,name] of options.branches) $('jump').add(new Option(name,id));
  one('.key').innerHTML = options.key;
  let household = 0;
  // The direct line of one person: everyone above and everyone below, without side branches.
  function directLine(id) {
    const up = new Set(), down = new Set(), mates = new Set();
    const climb = [id], descend = [id];
    while (climb.length) {
      const child = climb.pop();
      for (const [pair,kids] of families) if (kids.includes(child)) {
        for (const parent of pair) if (parent !== id && !up.has(parent)) { up.add(parent); climb.push(parent); }
      }
    }
    while (descend.length) {
      for (const [pair,kids] of households(descend.pop())) {
        for (const p of pair) mates.add(p);
        for (const kid of kids) if (kid !== id && !down.has(kid)) { down.add(kid); descend.push(kid); }
      }
    }
    for (const p of [id,...up,...down]) mates.delete(p);
    return {up,down,mates};
  }
  const dialog = $('path');
  const me = $('me');
  const other = $('other');
  const initial = location.hash.slice(1);
  const linked = Object.hasOwn(people,initial);
  let current = linked ? initial : first;
  let whole = false;
  let traced = linked;
  const visited = [current];
  let cursor = 0;
  const card = $('card');
  const board = one('.board');
  const inspector = one('.inspector');
  const near = $('near');
  const expanded = one('.expanded');
  const sheet = one('.sheet');
  const kin = $('kin');
  const wrap = $('wrap');
  const tree = $('tree');

  $('total').textContent = (options.total || ids.length) + ' בני משפחה';
  $('generations').textContent = (options.generations || new Set(ids.map(id => people[id].r)).size) + ' דורות';
  $('story-total').textContent = stories.length + ' סיפורים';
  for (const bar of all('.profile-actions')) bar.insertAdjacentHTML('afterbegin',archiveHomeLink);
  document.addEventListener('DOMContentLoaded', () => {
    const links = [['family','עץ המשפחה','tree'],...options.links];
    const nav = document.createElement('nav');
    nav.className = 'sections';
    nav.setAttribute('aria-label','ניווט בעמוד');
    nav.innerHTML = links.map(([id,label,key]) => `<a href="#${id}">${icon(key)}${label}</a>`).join('');
    one('.brand').after(one('.tree-heading'),nav);
    const menuLinks = one('.chapters nav');
    const tools = one('.masthead .tools');
    const masthead = one('.masthead .shell');
    const narrow = matchMedia('(max-width:760px)');
    const legend = one('.key');
    const moveLegend = matchMedia('(max-width:970px)');
    function arrangeHeader() {
      if (moveLegend.matches) menuLinks.append(legend);
      else one('.zoom').before(legend);
      (narrow.matches ? menuLinks : masthead).append(tools);
    }
    arrangeHeader();
    narrow.addEventListener('change',arrangeHeader);
    moveLegend.addEventListener('change',arrangeHeader);
    one('.chapters summary').innerHTML = 'תפריט' + icon('down');
    const storyLink = one('.chapters [href="#stories"]');
    if (storyLink) storyLink.textContent = 'סיפורי המשפחה';
    one('.chapters nav').insertAdjacentHTML('afterbegin', '<a href="#family">עץ המשפחה</a>');
    const track = () => {
      const active = links.filter(([id]) => $(id).getBoundingClientRect().top <= 120).at(-1) || links[0];
      for (const a of nav.children) {
        if (a.hash === '#' + active[0]) a.setAttribute('aria-current','location');
        else a.removeAttribute('aria-current');
      }
    };
    track();
    addEventListener('scroll',track,{passive:true});
  });

  function portrait(id) {
    const p = people[id];
    if (p.neutral && !p.pics.length) return `<span class="avatar neutral" aria-hidden="true">${icon('person')}</span>`;
    const image = p.pics.length && !p.groupPhoto ? `<img src="${p.pics[0][0]}" data-face="${id}" alt="">`
      : `<svg aria-hidden="true" viewBox="0 0 64 64"><use href="#cameo-${p.f?'f':'m'}"/></svg>`;
    return `<span class="avatar ${p.f?'female':'male'}">${image}</span>`;
  }

  function person(id, pos = '') {
    const p = people[id];
    const role = options.showRoles && me.value && options.kin(me.value,id);
    return `<button type="button" class="person${p.added?' added':''}${p.q?' uncertain':''}" data-p="${id}" aria-pressed="${id === current}" ${pos}>
      ${portrait(id)}<span class="name">${p.short||p.n}</span>${p.y?`<small>${dates(p.y)}</small>`:''}
      ${role?`<small class="role">${role}</small>`:''}
      ${id===current && !pos?`<span class="details-cta">לפרטים ${icon('left')}</span>`:''}
      ${options.storyMarks && storiesOf(id).length?'<span class="story-mark" title="יש סיפור" aria-label="יש סיפור">'+icon('book')+'</span>':''}
      ${p.q?'<span class="question" title="זהות או קרבה לא ודאית" aria-label="זהות או קרבה לא ודאית">?</span>':''}
    </button>`;
  }
  const couple = ids => `<div class="couple">${ids.map(id => person(id)).join(`<span class="union">${icon('heart')}</span>`)}</div>`;
  const relative = id => `<button class="relative" data-p="${id}">${portrait(id)}${people[id].n}</button>`;

  // Each connection starts at a person or at the midpoint between two parents.
  // Measure the rendered cards again if a font, breakpoint or window size changes.
  function connect() {
    if (kin.hidden || !kin.offsetWidth) return;
    const bounds = kin.getBoundingClientRect();
    const rect = el => {
      const r = el.getBoundingClientRect();
      return {x:r.left + r.width / 2 - bounds.left, top:r.top - bounds.top, bottom:r.bottom - bounds.top, y:r.top + r.height/2 - bounds.top};
    };
    const path = {side:[],up:[],down:[]};
    function descend(parents,kids,line) {
      if (!parents || !kids.length) return;
      const joint = rect(parents.querySelector('.union') || parents);
      const y = parents.querySelector('.union') ? joint.y : joint.bottom;
      const positions = kids.map(rect);
      const branch = (rect(parents).bottom + positions[0].top) / 2;
      for (const child of positions) {
        if (parents.closest('.elders')) {
          // Separate adjacent lines when several grandparents are on the same side.
          path[line].push(`M${joint.x},${y} V${rect(parents).bottom} C${joint.x},${branch} ${child.x},${branch} ${child.x},${child.top}`);
          continue;
        }
        const dx = child.x - joint.x;
        const r = Math.min(9, Math.abs(dx)/2);
        const turn = Math.sign(dx)*r;
        path[line].push(`M${joint.x},${y} V${branch-r} q0,${r} ${turn},${r} H${child.x-turn} q${turn},0 ${turn},${r} V${child.top}`);
      }
    }
    const center = kin.querySelector('.center .couple');
    for (const col of kin.querySelectorAll('[data-parent]')) {
      const node = kin.querySelector(`.parents [data-p="${col.dataset.parent}"]`);
      descend(col.querySelector('.couple'),[node],node.classList.contains('up')?'up':'side');
    }
    for (const col of kin.querySelectorAll('[data-for]')) {
      const node = center.querySelector(`[data-p="${col.dataset.for}"]`);
      descend(col.querySelector('.couple'),[node],node.dataset.p===current?'up':'side');
    }
    // One line connects both parents to the whole group when children fill multiple rows.
    const group = kin.querySelector('.children.group');
    descend(center, group ? [group] : [...kin.querySelectorAll('.children > .person, .children > .couple > .person:first-child')],'down');
    for (const [line,parts] of Object.entries(path)) kin.querySelector(`.links .${line}`).setAttribute('d',parts.join(' '));
  }
  // Show another generation and the children's partners when there is room.
  let extended = false;
  new ResizeObserver(() => {
    if (near.hidden || !near.clientWidth) return;
    const wide = near.clientWidth>=1030 && near.clientHeight>=525;
    if (extended!==wide) {
      extended=wide;
      drawFamily();
    } else connect();
    revealCurrent();
  }).observe(near);
  new ResizeObserver(connect).observe(kin);
  document.fonts.ready.then(connect);

  function markCards(root,line) {
    for (const card of root.querySelectorAll('.person')) {
      for (const [name,key] of [['up','up'],['down','down'],['mate','mates']]) card.classList.toggle(name,!!line && line[key].has(card.dataset.p));
    }
  }
  function drawFamily() {
    const groups = households(current);
    const [pair,kids] = groups[household] || [[current],[]];
    const choices = groups.length>1 ? `<div class="households" role="group" aria-label="בחירת משפחה">
      ${groups.map(([pair],index)=>{
        const partner = others(pair,current)[0];
        const label = partner ? 'עם '+ (people[partner].short || people[partner].n) : 'ילדים';
        return `<button data-house="${index}" aria-pressed="${index===household}">${label}</button>`;
      }).join('')}</div>` : '';
    const parents = pair.map(id => parentsOf(id)?.[0] || []);
    const siblings = others(parentsOf(current)?.[1] || [], current);
    const above = parents.filter(list => list.length).length;
    const grandparents = extended ? parents.flat().map(id=>[id,parentsOf(id)?.[0]]) : [];
    const elders = grandparents.some(([,pair])=>pair)
      ? grandparents.map(([id,pair])=>pair ? `<div data-parent="${id}">${couple(pair)}</div>` : '<div></div>').join('')
      : '';
    const children = kids.map(id=>{
      const homes = households(id);
      if (!extended || kids.length>3 || homes.length!==1 || homes[0][0].length!==2) return person(id);
      return couple([id,...others(homes[0][0],id)]);
    }).join('');
    kin.innerHTML = `<svg class="links" aria-hidden="true"><path class="side"/><path class="up"/><path class="down"/></svg>
      ${choices}
      ${elders?`<div class="elders" style="--columns:${grandparents.length}">${elders}</div>`:''}
      ${above?`<div class="parents" style="--columns:${above}">${parents.map((list,index) =>
        list.length ? `<div data-for="${pair[index]}">${couple(list)}</div>` : '').join('')}</div>`:''}
      <div class="center">${couple(pair)}</div>
      ${kids.length>3?`<div class="children group${kids.length%2?'':' even'}"><b>${kids.length} ילדים</b>${children}</div>`
        : kids.length?`<div class="children">${children}</div>`:''}
      ${!kids.length && siblings.length?`<div class="siblings"><b>אחים ואחיות</b>${siblings.map(relative).join('')}</div>`:''}`;
    markCards(kin,directLine(current));
    connect();
  }

  kin.addEventListener('click', event => {
    const choice = event.target.closest('[data-house]');
    if (!choice) return;
    household = Number(choice.dataset.house);
    drawFamily();
    kin.querySelector('[data-house][aria-pressed=true]').focus({preventScroll:true});
  });

  // Keep the original branch coordinates. Each family also supplies its child positions.
  const phone = matchMedia('(max-width:580px)');
  phone.addEventListener('change',()=>{
    displayed = null;
    if (whole) {
      ensureLayout();
      centerAll();
      updateNavigator();
    }
  });

  let chartKey = 'main', displayed, rowStep;
  // One missing x/r used to turn every card's left into NaN and stack the full tree.
  // Only the default chart path reads people.x/r; supplied charts already have nodes.
  if (!options.charts) {
    const lacking = () => ids.filter(id => !Number.isFinite(+people[id].x) || !Number.isFinite(+people[id].r));
    const taken = r => ids.filter(id => people[id].r === r && Number.isFinite(+people[id].x)).map(id => +people[id].x);
    const freeX = (r, prefer) => {
      const spots = taken(r);
      for (let i = 0; i < 200; i++) {
        const trial = prefer + (i % 2 ? 1 : -1) * Math.ceil(i / 2);
        if (!spots.some(x => Math.abs(x - trial) < 1)) return trial;
      }
      return prefer + 4;
    };
    for (let pass = 0; pass < 12 && lacking().length; pass++) {
      for (const id of lacking()) {
        let ref, as = '';
        for (const [pair, kids] of families) {
          if (pair.includes(id)) {
            const spouse = pair.find(p => p !== id && Number.isFinite(+people[p].x) && Number.isFinite(+people[p].r));
            if (spouse) { ref = spouse; as = 'spouse'; break; }
            const child = kids.find(k => Number.isFinite(+people[k].x) && Number.isFinite(+people[k].r));
            if (child) { ref = child; as = 'parent'; break; }
          }
          if (kids.includes(id)) {
            const parent = pair.find(p => Number.isFinite(+people[p].x) && Number.isFinite(+people[p].r));
            if (parent) { ref = parent; as = 'child'; break; }
          }
        }
        if (!ref) continue;
        const r = as === 'spouse' ? people[ref].r : as === 'parent' ? people[ref].r - 1 : people[ref].r + 1;
        people[id].r = r;
        people[id].x = freeX(r, people[ref].x + 1);
      }
    }
    for (const id of lacking()) {
      people[id].x = Number.isFinite(+people[id].x) ? +people[id].x : 0;
      people[id].r = Number.isFinite(+people[id].r) ? +people[id].r : 0;
    }
  }
  const charts = options.charts || {main:{
    N:ids.map(id=>({id,g:people[id].r,x:people[id].x})),
    E:families.map(([pair,kids,off=0])=>({
      pair, kids, off,
      direct:pair.length===2 && pair.every(id=>people[id].d),
      line:kids.map(id=>people[id].d && pair.some(k=>people[k].d))
    }))
  }};
  function ensureLayout() {
    const contains = key => charts[key].N.some(n=>n.id===current);
    if (!contains(chartKey)) chartKey = Object.keys(charts).find(contains) || 'main';
    if (displayed===chartKey) return;
    const source = charts[chartKey];
    // Skip people without chart coordinates — one NaN x would collapse the whole layout.
    const N = source.N.filter(n => Number.isFinite(+n.x) && Number.isFinite(+n.g));
    if (!N.length) return;
    const narrow = phone.matches;
    const width = narrow ? 108 : 188;
    const unit = narrow ? 124 : 210;
    // Keep one full column between neighbors so cards (≈0.9 units wide) never overlap.
    untangleChart(N, 1);
    const height = (narrow ? 126 : 96) + (options.showRoles && me.value ? 28 : 0);
    const step = Math.max(162,height+34);
    rowStep = step;
    // Room around the diagram so edge cards can sit in the middle of the viewport.
    const padX = narrow ? 72 : 120;
    const padY = narrow ? 72 : 120;
    tree.style.setProperty('--full-width',width+'px');
    tree.style.setProperty('--full-height',height+'px');
    displayed = chartKey;
    const xs = N.map(n=>n.x);
    const gs = N.map(n=>n.g);
    const max = Math.max(...xs);
    const min = Math.min(...xs);
    const minG = Math.min(...gs);
    const maxG = Math.max(...gs);
    const cx = x => padX + (max-x)*unit + width/2;
    // Negative generation indexes (ancestors above the root) used to render above y=0
    // and stay unreachable by scrolling. Shift so the topmost generation starts at padY.
    const top = g => padY + (g-minG)*step;
    tree.style.width = ((max-min)*unit + width + 2*padX)+'px';
    tree.style.height = ((maxG-minG)*step + height + 2*padY)+'px';
    const paths = [];
    function edge(d,highlight,guess,pair='',kid='') {
      paths.push(`<path d="${d}" data-pair="${pair}" data-kid="${kid}" ${highlight?'class="direct"':''} ${guess?'stroke-dasharray="5 5"':''}/>`);
    }
    const at = new Map(N.map(n=>[n.id,n]));
    for (const e of source.E) {
      const pair = e.pair.map(id=>at.get(id)).filter(Boolean);
      if (!pair.length) continue;
      const key = pair.map(n=>n.id).join(' ');
      const g = pair[0].g;
      const x = pair.reduce((total,n)=>total+cx(n.x),0)/pair.length;
      const y = top(g) + height/2;
      const fork = top(g) + (height+step)/2 + (e.off || 0);
      if (pair.length===2) edge(`M${cx(pair[0].x)} ${y}H${cx(pair[1].x)}`,e.direct,false,key);
      if (!e.kids.length && e.stub) edge(`M${x} ${y}V${fork}`,false,true,key);
      e.kids.forEach((id,index)=>{
        const kid = at.get(id);
        if (!kid) return;
        // After a marriage between generations a child can sit beside or above the parents.
        const end = top(kid.g) + (kid.g>g ? 0 : height);
        edge(`M${x} ${y}V${fork}H${cx(kid.x)}V${end}`,e.line?.[index],e.guess,key,id);
      });
    }
    tree.innerHTML = `<svg class="links" aria-hidden="true">${paths.join('')}</svg>` +
      [...N].sort((a,b)=>a.g-b.g || a.x-b.x)
        .map(n=>person(n.id,`style="left:${cx(n.x)-width/2}px;top:${top(n.g)}px"`)).join('');
    // Measure real card boxes and grow/shift the canvas so every side is reachable.
    const outside = encloseCards(padX, padY);
    tree.dataset.unreachable = outside.join(' ');
    if (outside.length) console.warn('Family tree cards outside the scrollable canvas:', outside.join(', '));
    if (options.charts) one('.key').textContent = options.charts[chartKey].title;
    refreshNavigatorMap(width, height);
    trace();
  }
  // Push same-generation nodes apart in chart units. Relatives stay in order; only
  // the crowded axis is stretched. Lines are drawn by person, so they follow the cards.
  function untangleChart(N, gap) {
    const byG = new Map();
    for (const n of N) (byG.get(n.g) ?? byG.set(n.g, []).get(n.g)).push(n);
    for (const row of byG.values()) {
      row.sort((a, b) => a.x - b.x || a.id.localeCompare(b.id));
      for (let i = 1; i < row.length; i++) {
        if (row[i].x - row[i - 1].x < gap) {
          const delta = gap - (row[i].x - row[i - 1].x);
          for (let j = i; j < row.length; j++) row[j].x += delta;
        }
      }
    }
  }
  // Keep the scrollable canvas large enough for every card, with padding on all sides.
  // Read style.left/top — not offset* — because ensureLayout often runs while #overview
  // is hidden, and offsetLeft/Width are 0 under display:none.
  function cardBox(c, nodeW, nodeH) {
    const left = parseFloat(c.style.left);
    const top = parseFloat(c.style.top);
    const w = nodeW || parseFloat(tree.style.getPropertyValue('--full-width')) || 188;
    const h = nodeH || parseFloat(tree.style.getPropertyValue('--full-height')) || 96;
    return {left, top, w, h, right: left + w, bottom: top + h, ok: Number.isFinite(left) && Number.isFinite(top)};
  }
  function encloseCards(padX, padY) {
    const nodeW = parseFloat(tree.style.getPropertyValue('--full-width')) || 188;
    const nodeH = parseFloat(tree.style.getPropertyValue('--full-height')) || 96;
    const cards = [...tree.querySelectorAll('.person')];
    const boxes = cards.map(c => cardBox(c, nodeW, nodeH)).filter(b => b.ok);
    if (!boxes.length) return cards.map(c => c.dataset.p);
    let minL = Math.min(...boxes.map(b => b.left));
    let minT = Math.min(...boxes.map(b => b.top));
    const dx = minL < 0 ? padX - minL : 0;
    const dy = minT < 0 ? padY - minT : 0;
    // Only shift when cards sit in negative space (unreachable by scrolling).
    if (dx || dy) {
      cards.forEach((c, i) => {
        const b = cardBox(c, nodeW, nodeH);
        if (!b.ok) return;
        c.style.left = `${b.left + dx}px`;
        c.style.top = `${b.top + dy}px`;
      });
      const links = tree.querySelector('svg.links');
      if (links) {
        const prev = links.getAttribute('transform') || '';
        const match = /translate\(([-\d.]+),\s*([-\d.]+)\)/.exec(prev);
        const ox = match ? +match[1] : 0, oy = match ? +match[2] : 0;
        links.setAttribute('transform', `translate(${ox + dx},${oy + dy})`);
      }
      minL += dx; minT += dy;
    }
    const shifted = cards.map(c => cardBox(c, nodeW, nodeH)).filter(b => b.ok);
    const maxR = Math.max(...shifted.map(b => b.right));
    const maxB = Math.max(...shifted.map(b => b.bottom));
    tree.style.width = `${Math.ceil(Math.max(maxR + padX, parseFloat(tree.style.width) || 0))}px`;
    tree.style.height = `${Math.ceil(Math.max(maxB + padY, parseFloat(tree.style.height) || 0))}px`;
    return cardsOutsideCanvas(nodeW, nodeH);
  }
  function cardsOutsideCanvas(nodeW, nodeH) {
    const tw = parseFloat(tree.style.width) || 0;
    const th = parseFloat(tree.style.height) || 0;
    return [...tree.querySelectorAll('.person')].filter(c => {
      const b = cardBox(c, nodeW, nodeH);
      return !b.ok || b.left < -0.5 || b.top < -0.5 || b.right > tw + 0.5 || b.bottom > th + 0.5;
    }).map(c => c.dataset.p);
  }
  function refreshNavigatorMap(width, height) {
    const map = one('#navigator svg');
    if (!map) return;
    const w = parseFloat(tree.style.width) || tree.offsetWidth;
    const h = parseFloat(tree.style.height) || tree.offsetHeight;
    map.setAttribute('viewBox', `0 0 ${w} ${h}`);
    const nodeW = width || parseFloat(tree.style.getPropertyValue('--full-width')) || 188;
    const nodeH = height || parseFloat(tree.style.getPropertyValue('--full-height')) || 96;
    map.innerHTML = [...tree.querySelectorAll('.person')].map(c => {
      const b = cardBox(c, nodeW, nodeH);
      if (!b.ok) return '';
      return `<rect data-id="${c.dataset.p}" x="${b.left}" y="${b.top}" width="${b.w}" height="${b.h}" rx="15"/>`;
    }).join('') + `<rect id="window-marker"/><rect id="current-marker" width="${nodeW}" height="${nodeH}"/>`;
  }
  // Light the selected person's direct line in the full tree and fade everyone else.
  const legend = document.createElement('div');
  legend.className = 'lineage';
  legend.hidden = true;
  legend.innerHTML = `<span class="up"></span><span class="down"></span>
    <button type="button" data-act="fit">${icon('full')}הצגת כל הקו</button>
    <button type="button" data-act="clear" class="tool" aria-label="ביטול ההדגשה" title="ביטול ההדגשה">${icon('x')}</button>`;
  $('overview').append(legend);
  legend.onclick = event => {
    const act = event.target.closest('[data-act]')?.dataset.act;
    if (act==='fit') fitLine();
    if (act==='clear') untrace();
    if (act) wrap.focus({preventScroll:true});
  };
  function trace() {
    const line = traced && directLine(current);
    tree.classList.toggle('tracing',!!line);
    markCards(tree,line);
    const links = tree.querySelector('.links');
    const lit = [];
    for (const path of links?.children || []) {
      const pair = path.dataset.pair.split(' '), kid = path.dataset.kid;
      const below = id => id===current || line.down.has(id);
      const up = line && (kid ? kid===current || line.up.has(kid) : pair.length===2 && pair.every(id=>line.up.has(id)));
      const down = line && !up && (kid ? line.down.has(kid) && pair.some(below)
        : pair.some(below) && households(pair.find(below)).some(([both,kids])=>kids.length && pair.every(id=>both.includes(id))));
      path.classList.toggle('up',!!up);
      path.classList.toggle('down',!!down);
      if (up || down) lit.push(path);
    }
    links?.append(...lit);
    for (const mark of all('#navigator [data-id]')) {
      mark.classList.toggle('up',!!line && line.up.has(mark.dataset.id));
      mark.classList.toggle('down',!!line && line.down.has(mark.dataset.id));
    }
    legend.hidden = !line;
    if (!line) return;
    const shown = set => [...set].filter(id=>tree.querySelector(`[data-p="${id}"]`)).length;
    const text = (n,single,many) => n===1 ? single : `${n} ${many}`;
    const up = shown(line.up), down = shown(line.down);
    legend.querySelector('.up').textContent = up ? text(up,'הורה אחד','הורים ודורות קודמים') : 'אין הורים בעץ';
    legend.querySelector('.down').textContent = down ? text(down,'צאצא אחד','צאצאים') : 'אין צאצאים בעץ';
  }
  function untrace() {
    traced = false;
    trace();
  }
  function fitLine() {
    const boxes = [...tree.querySelectorAll('.person:is(.up,.down,.mate,[aria-pressed=true])')].map(c=>cardBox(c));
    const left = Math.min(...boxes.map(b=>b.left)), right = Math.max(...boxes.map(b=>b.right));
    const top = Math.min(...boxes.map(b=>b.top)), bottom = Math.max(...boxes.map(b=>b.bottom));
    resize(Math.max(.08,Math.min(1,(wrap.clientWidth-40)/(right-left),(wrap.clientHeight-120)/(bottom-top))));
    const canvas = tree.getBoundingClientRect(), view = wrap.getBoundingClientRect();
    wrap.scrollBy({left:canvas.left+(left+right)/2*scale-view.left-view.width/2,
                   top:canvas.top+(top+bottom)/2*scale-view.top-view.height/2+30,behavior:'instant'});
    updateNavigator();
  }
  let pressed;
  wrap.addEventListener('pointerdown',e=>{pressed=[e.clientX,e.clientY]});
  wrap.addEventListener('click',e=>{
    const still = pressed && Math.hypot(e.clientX-pressed[0],e.clientY-pressed[1])<6;
    if (still && !e.target.closest('[data-p]')) untrace();
  });
  function updateNavigator() {
    if (!whole) return;
    const marker = $('window-marker');
    const selected = tree.querySelector('[aria-pressed=true]');
    if (!marker || !selected) return;
    const w = wrap.clientWidth, h = wrap.clientHeight;
    const box = selected.getBoundingClientRect();
    const viewport = wrap.getBoundingClientRect();
    $('locate').hidden = box.right>viewport.left && box.left<viewport.right &&
      box.bottom>viewport.top && box.top<viewport.bottom;
    const max = wrap.scrollWidth-w;
    range.max = max;
    range.value = wrap.scrollLeft;
    range.disabled = !max && wrap.scrollHeight <= h;
    const currentMark = $('current-marker');
    currentMark.setAttribute('x',selected.offsetLeft);
    currentMark.setAttribute('y',selected.offsetTop);
    marker.setAttribute('x',Math.max(0,wrap.scrollLeft/scale));
    marker.setAttribute('y',Math.max(0,wrap.scrollTop/scale));
    marker.setAttribute('width',Math.min(tree.offsetWidth,w/scale));
    marker.setAttribute('height',Math.min(tree.offsetHeight,h/scale));
  }
  const navigatorMap = $('navigator');
  const range = $('seek');
  range.oninput = () => { wrap.scrollLeft = Number(range.value); };
  // Use both axes when the user drags the map. The range also works with a keyboard.
  function seek(event) {
    const box = range.getBoundingClientRect();
    const x = (event.clientX-box.left)/box.width;
    const y = (event.clientY-box.top)/box.height;
    wrap.scrollTo(x*wrap.scrollWidth-wrap.clientWidth/2, y*wrap.scrollHeight-wrap.clientHeight/2);
  }
  navigatorMap.addEventListener('pointerdown',event=>{
    if (event.button!==0) return;
    event.preventDefault();
    navigatorMap.setPointerCapture(event.pointerId);
    if (range.disabled && scale<1) resize(1);
    seek(event);
  });
  navigatorMap.addEventListener('pointermove',event=>{
    if (navigatorMap.hasPointerCapture(event.pointerId)) seek(event);
  });
  range.addEventListener('keydown',event=>{
    const directions = {ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
    const delta = directions[event.key];
    if (!delta) return;
    event.preventDefault();
    wrap.scrollBy(delta[0]*wrap.clientWidth/2,delta[1]*wrap.clientHeight/2);
  });
  wrap.addEventListener('scroll',updateNavigator,{passive:true});
  let lastWidth;
  new ResizeObserver(()=>{
    if (whole && wrap.clientWidth!==lastWidth) centerAll();
    lastWidth = wrap.clientWidth;
    updateNavigator();
  }).observe(wrap);
  function centerAll(behavior = 'instant') {
    if (!whole) return;
    const selected = tree.querySelector('[aria-pressed=true]');
    if (!selected) return;
    const target = selected.getBoundingClientRect();
    const viewport = wrap.getBoundingClientRect();
    // Keep whole generations in view when a centered card would cut off two rows.
    const step = rowStep*scale;
    const rows = Math.max(1,Math.floor((viewport.height-target.height)/step)+1);
    const inset = (viewport.height-target.height-(rows-1)*step)/2;
    const top = target.top-viewport.top-inset-Math.floor((rows-1)/2)*step;
    wrap.scrollBy({left:target.left+target.width/2-viewport.left-viewport.width/2,top,behavior});
  }
  function fitTree() {
    if (!whole || !tree.offsetWidth || !tree.offsetHeight) return;
    const next = Math.min(1, wrap.clientWidth/tree.offsetWidth, wrap.clientHeight/tree.offsetHeight);
    resize(Math.max(0.08, next));
    wrap.scrollTo({
      left: Math.max(0,(wrap.scrollWidth-wrap.clientWidth)/2),
      top: Math.max(0,(wrap.scrollHeight-wrap.clientHeight)/2)
    });
    updateNavigator();
  }
  function switchMode(full) {
    whole = full;
    $('overview').hidden = !whole;
    one('.key').hidden = !whole;
    near.hidden = kin.hidden = whole;
    $('close-kin').setAttribute('aria-pressed',!whole);
    $('all-kin').setAttribute('aria-pressed',whole);
    if (whole) {
      ensureLayout();
      centerAll();
      updateNavigator();
    } else {
      connect();
      revealCurrent();
    }
  }
  $('locate').onclick = () => {
    centerAll(motion());
    wrap.focus({preventScroll:true});
  };
  $('close-kin').onclick = () => switchMode(false);
  $('all-kin').onclick = () => switchMode(true);
  const [plus,minus,fit,original] = one('.zoom').children;
  let scale = 1;
  function resize(value,point) {
    const previous = scale;
    const bounds = tree.getBoundingClientRect();
    scale = Math.min(1.6,Math.max(.01,value));
    tree.style.zoom = scale;
    original.textContent = Math.round(scale*100)+'%';
    original.setAttribute('aria-label',original.textContent+' · '+original.title);
    plus.disabled = scale >= 1.6;
    minus.disabled = scale <= .08;
    if (point && whole) {
      const newBounds = tree.getBoundingClientRect();
      const ratio = scale/previous;
      wrap.scrollBy(newBounds.left+(point.clientX-bounds.left)*ratio-point.clientX,
                    newBounds.top+(point.clientY-bounds.top)*ratio-point.clientY);
    } else centerAll();
    updateNavigator();
  }
  function zoomStep(value,point) {
    resize(Math.max(.08,Math.min(1.6,value)),point);
  }
  const middle = () => {
    const r = wrap.getBoundingClientRect();
    return {clientX:r.left+r.width/2,clientY:r.top+r.height/2};
  };
  plus.onclick = () => zoomStep(scale+.2,middle());
  minus.onclick = () => zoomStep(scale-.2,middle());
  wrap.addEventListener('wheel',e=>{
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    zoomStep(scale*Math.exp(-e.deltaY*.008),e);
  },{passive:false});
  original.onclick = () => { resize(1); wrap.focus({preventScroll:true}); };
  fit.onclick = () => { fitTree(); wrap.focus({preventScroll:true}); };
  let pinch = null;
  const distance = ([a,b])=>Math.hypot(b.clientX-a.clientX,b.clientY-a.clientY);
  wrap.addEventListener('touchstart',event=>{
    if (event.touches.length===2) pinch = {initial:scale,gap:distance(event.touches)};
  },{passive:true});
  wrap.addEventListener('touchmove',event=>{
    if (!pinch || event.touches.length!==2 || !pinch.gap) return;
    event.preventDefault();
    const [a,b] = event.touches;
    zoomStep(pinch.initial*distance(event.touches)/pinch.gap,{
      clientX:(a.clientX+b.clientX)/2,clientY:(a.clientY+b.clientY)/2
    });
  },{passive:false});
  for (const type of ['touchend','touchcancel']) {
    wrap.addEventListener(type,()=>{pinch=null});
  }

  function storyRow(story, includePeople) {
    return `<details class="story"><summary>${story.t}${icon('down')}</summary>
      ${story.h.map(paragraph=>`<p>${paragraph}</p>`).join('')}
      ${story.s?`<p class="source">מקור: ${src(story.s)}</p>`:''}
      ${includePeople?`<div class="who">${story.p.map(relative).join('')}</div>`:''}</details>`;
  }

  const factIcon = label => /עלה|עלתה/.test(label) ? 'ship' : /קבור|מקום/.test(label) ? 'pin'
    : /ניש/.test(label) ? 'heart' : /שם/.test(label) ? 'person' : 'calendar';
  function drawProfile() {
    const p = people[current];
    const rows = [];
    const add = (label,ids) => {
      if (ids.length) rows.push(`<div><h4>${label}</h4><div class="who">${ids.map(relative).join('')}</div></div>`);
    };
    const up = parentsOf(current);
    const mine = households(current);
    if (up) add('הורים',up[0]);
    const partners = mine.flatMap(([pair])=>others(pair,current));
    add(partners.length>1?(p.f?'בני זוג':'בנות זוג'):(p.f?'בן זוג':'בת זוג'),partners);
    add('ילדים',mine.flatMap(([,kids])=>kids));
    if (up) {
      add('אחים ואחיות',others(up[1],current));
      const half = families.filter(f=>f!==up && f[0].some(id=>up[0].includes(id))).flatMap(f=>f[1]);
      add('אחים ואחיות למחצה',half);
    }
    const personal = storiesOf(current);
    const relation = me.value && options.kin?.(me.value,current);
    const fields = relation ? [['ביחס אליכם',relation],...p.facts] : p.facts;
    const facts = fields.map(([name,value])=>`<div><dt>${icon(factIcon(name))}${name}</dt><dd>${value}</dd></div>`).join('');
    const tabs = [
      ['bio','פרטים',`${p.bio?`<p class="bio">${p.bio}</p>`:''}
        ${options.more?'<button class="all-details">לכרטיס המלא ולמסמכים '+icon('left')+'</button>':''}
        ${p.guess?`<div class="guess"><b>השערה לא מבוססת</b>${p.guess.map(t=>`<p>${t}</p>`).join('')}</div>`:''}
        ${facts?`<dl>${facts}</dl>`:''}
        ${(p.links||[]).map(([text,href])=>`<p><a href="${href}">${text}</a></p>`).join('')}
        ${p.note?`<p class="source">${p.note}</p>`:''}
        ${p.s || p.source ? `<p class="source">מקור: ${p.source || src(p.s)}</p>` : ''}`],
      ['relatives','משפחה',rows.join('')],
      ['memories',`סיפורים (${personal.length})`,personal.map(s=>storyRow(s,false)).join('')]
    ].filter(([, , html])=>html);
    // Open the family tab when a record contains only a name and its source.
    if (!p.bio && !p.note && !facts && !p.guess && !p.links?.length && rows.length) {
      tabs.unshift(tabs.splice(1,1)[0]);
    }
    card.innerHTML = `<div class="profile-top">
        <button class="tool share" title="העתקת קישור לכרטיס" aria-label="העתקת קישור לכרטיס">${icon('link')}</button>
        ${p.pics.length?`<button class="photo" aria-haspopup="dialog" aria-label="${p.pics.length > 1 ? 'פתיחת אלבום עם '+p.pics.length+' תמונות' : 'הצגת התמונה המלאה'}">${portrait(current)}${icon('photo')}${p.pics.length > 1 ? `<span class="photo-count">${p.pics.length}</span>` : ''}</button>`:portrait(current)}
        <h3 tabindex="-1">${p.n}</h3>
        ${p.y?`<div class="years">${dates(p.y)}</div>`:''}
      </div>
      ${p.pics.length && (p.pics.length > 1 || p.groupPhoto) ? `<button type="button" class="view-album" aria-haspopup="dialog">${p.pics.length > 1 ? 'לכל התמונות ('+p.pics.length+')' : 'לצפייה ב'+(p.document ? 'מסמך' : 'תצלום')}${icon('left')}</button>` : ''}
      <div class="profile-tabs" role="group" aria-label="מידע על ${p.n}">
        ${tabs.map(([id,label],index)=>`<button data-tab="${id}" aria-controls="${id}" aria-pressed="${!index}">${label}</button>`).join('')}
      </div>
      ${tabs.map(([id,,html],index)=>`<div class="profile-body" id="${id}" ${index?'hidden':''}>${html}</div>`).join('')}
      <p class="notice" role="status"></p>`;
    sheet.scrollTop = 0;
    card.scrollTop = 0;
    one('#locate span').textContent = 'חזרה אל '+(p.short || p.n);
    $('preview').innerHTML = `${portrait(current)}<strong>${p.n}</strong><span>לכרטיס האישי ${icon('left')}</span>`;
  }

  card.addEventListener('click', async event => {
    const tab = event.target.closest('[data-tab]');
    if (tab) {
      for (const b of card.querySelectorAll('[data-tab]')) {
        b.setAttribute('aria-pressed',b===tab);
        $(b.dataset.tab).hidden = b !== tab;
      }
    }
    if (event.target.closest('.all-details')) options.more(current);
    if (event.target.closest('.photo, .view-album')) {
      const p = people[current];
      openPhotoAlbum(p.n, p.pics.map(([src,caption,credit,source,license])=>({src,caption,credit,source,license})));
    }
    if (event.target.closest('.share')) {
      const href = new URL(location.href);
      href.hash = current;
      const notice = card.querySelector('.notice');
      try {
        await navigator.clipboard.writeText(href.href);
        notice.textContent = 'הקישור הועתק';
        setTimeout(()=>notice.textContent='',2500);
      } catch {
        prompt('קישור לכרטיס',href.href);
      }
    }
  });

  function compact() { return small.matches || expanded.open; }
  function dock() {
    if (compact()) sheet.append(card);
    else {
      if (sheet.open) inspector.hidden = false;
      sheet.close();
      inspector.append(card);
    }
    centerAll();
    connect();
  }
  function revealCurrent() {
    if (whole || !near.clientHeight) return;
    const bounds = near.getBoundingClientRect();
    const focus = kin.querySelector('.center').getBoundingClientRect();
    if (focus.bottom > bounds.bottom || focus.top < bounds.top) {
      near.scrollTop += focus.top-bounds.top+(focus.height-bounds.height)/2;
    }
  }
  function closeProfile() {
    inspector.hidden = true;
    const active = one('.diagram > :not([hidden]) .person[aria-pressed=true]');
    active?.focus({preventScroll:true});
  }
  one('.close-profile').onclick = closeProfile;
  document.addEventListener('keydown',e=>{
    if (e.key==='Escape' && !inspector.hidden && !compact() && !one('dialog[open]') && !e.defaultPrevented) closeProfile();
    else if (e.key==='Escape' && whole && traced && !one('.sheet[open],#path[open]') && !expanded.open) untrace();
  });
  function details() {
    if (compact()) {
      if (!sheet.open) sheet.showModal();
    } else {
      inspector.hidden = false;
      card.scrollTop = 0;
    }
    card.querySelector('h3').focus({preventScroll:true});
  }
  $('preview').onclick = details;
  small.addEventListener('change',dock);

  for (const dialog of [sheet,$('path')]) dialog.addEventListener('click', e => {
    if (e.target === dialog) dialog.close();
  });
  expanded.insertAdjacentHTML('afterbegin',archiveHomeLink);
  const expand = one('.expand');
  function fullScreen(on) {
    if (on) {
      expanded.append(board);
      expanded.showModal();
    } else {
      expanded.close();
      one('.workspace').prepend(board);
    }
    dock();
    expand.innerHTML = icon(on?'reduce':'full');
    expand.title = on?'יציאה ממסך מלא':'מסך מלא';
    expand.setAttribute('aria-label',expand.title);
    expand.focus({preventScroll:true});
  }
  expand.onclick = () => fullScreen(!expanded.open);
  expanded.addEventListener('cancel',e=>{e.preventDefault();fullScreen(false)});

  // The local history follows family members without taking over browser navigation.
  let linkTimer;
  let ready = false;
  function select(id, remember=true, keepZoom=false) {
    if (remember && current !== id) {
      visited.splice(++cursor);
      visited.push(id);
    }
    if (id !== current && (location.protocol === 'https:' || location.protocol === 'http:')) {
      // Browsers limit how often a page can update the URL.
      clearTimeout(linkTimer);
      linkTimer = setTimeout(() => history.replaceState(null,'','#'+id), 150);
    }
    if (id !== current) {
      // Stay with the partner or child from the previous selection.
      household = Math.max(0,households(id).findIndex(([pair,kids])=>pair.includes(current)||kids.includes(current)));
    }
    current = id;
    if (ready) traced = true;
    one('.previous').disabled = !cursor;
    one('.next').disabled = cursor === visited.length-1;
    drawFamily();
    drawProfile();
    if (whole) ensureLayout();
    tree.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed',false);
    tree.querySelector(`[data-p="${id}"]`)?.setAttribute('aria-pressed',true);
    trace();
    if (whole && scale<.5 && !keepZoom) resize(.9);
    else centerAll(motion());
    updateNavigator();
    if (!whole) {
      near.scrollTop = 0;
      revealCurrent();
    }
  }
  addEventListener('hashchange', () => {
    clearTimeout(linkTimer);
    const target = location.hash.slice(1);
    if (Object.hasOwn(people,target)) {
      select(target);
      if (!expanded.open) board.scrollIntoView({block:'start'});
      details();
    }
  });
  one('.previous').onclick = () => select(visited[--cursor],false);
  one('.next').onclick = () => select(visited[++cursor],false);
  $('reset').onclick = () => {
    inspector.hidden = true;
    select(first);
    untrace();
    switchMode(false);
    resize(1);
    near.scrollTop = 0;
    wrap.scrollTo(0,0);
  };
  document.addEventListener('click',event=>{
    const button = event.target.closest('[data-p]');
    if (!button) return;
    if (button.closest('#dlg')) { options.more(button.dataset.p); return; }
    if (button.closest('#path')) dialog.close();
    const wasSelected = button.dataset.p === current;
    const inChart = !!button.closest('.diagram');
    const fromProfile = card.contains(button);
    select(button.dataset.p,true,tree.contains(button));
    if (button.hasAttribute('data-story')) {
      card.querySelector('[data-tab=memories]').click();
      card.querySelector('#memories details').open = true;
    }
    if (!inChart || wasSelected) {
      if (!inChart && !fromProfile && !expanded.open) board.scrollIntoView({block:'start'});
      details();
    } else {
      const active = one('.diagram > :not([hidden]) .person[aria-pressed=true]');
      if (event.detail === 0) active.focus({preventScroll:true});
    }
  });
  $('jump').onchange = () => {
    const target = $('jump').value;
    if (target) {
      if (options.charts?.[target]) visitChart(options.charts[target].root,target);
      else select(target);
    }
    $('jump').value = '';
  };
  TreeUI.search(ids.map(id=>({
    id,name:people[id].n,detail:options.searchHint?.(id)||people[id].y||''
  })), id=>{
    select(id);
    if (whole) {
      ensureLayout();
      if (scale < .45) resize(.9);
      centerAll(motion());
      wrap.focus({preventScroll:true});
    }
    details();
  });
  $('browse').onclick = () => {
    board.scrollIntoView({block:'start'});
    $('find').focus({preventScroll:true});
  };

  // Build paths from recorded parent and partner links only.
  const edges = new Map(ids.map(id=>[id,[]]));
  for (const [pair,kids] of families) {
    for (const a of pair) {
      for (const b of others(pair,a)) edges.get(a).push([b,'בזוגיות עם']);
      for (const kid of kids) {
        edges.get(a).push([kid,people[a].f?'אמא של':'אבא של']);
        edges.get(kid).push([a,people[kid].neutral?'ילד/ה של':people[kid].f?'בת של':'בן של']);
      }
    }
  }
  function showPath() {
    const start = me.value, end = other.value;
    const steps = $('steps');
    if (!start) {
      steps.textContent = 'בחרו שם כדי לראות את הקשר המשפחתי.';
      return;
    }
    const prev = new Map([[start,null]]);
    const queue = [start];
    for (const id of queue) {
      if (id===end) break;
      for (const [next,role] of edges.get(id)) {
        if (prev.has(next)) continue;
        prev.set(next,{id,role});
        queue.push(next);
      }
    }
    if (!prev.has(end)) {
      steps.textContent = 'לא נמצא קשר מתועד בעץ הזה.';
      return;
    }
    const route = [relative(end)];
    for (let p=prev.get(end);p;p=prev.get(p.id)) {
      route.unshift(relative(p.id),`<span>${p.role}</span>`);
    }
    const label = options.kin?.(start,end);
    steps.innerHTML = (label ? `<strong>${label}</strong>` : '') + route.join('');
  }
  me.add(new Option('בחירת שם',''));
  for (const id of [...ids].sort((a,b)=>people[a].n.localeCompare(people[b].n,'he'))) {
    const detail = options.searchHint?.(id) || people[id].y;
    const name = people[id].n+(detail?' · '+detail.replace(/\d+–[\d?]+/g,m=>'\u2066'+m+'\u2069'):'');
    if (id!=='unk' && !people[id].group) me.add(new Option(name,id));
    other.add(new Option(name,id));
  }
  me.value = options.identity || '';
  me.onchange = () => {
    options.remember?.(me.value);
    showPath();
    if (options.showRoles) {
      displayed=null;
      ensureLayout();
      drawFamily();
      centerAll();
    }
    drawProfile();
  };
  other.onchange = showPath;
  $('connection').onclick = () => {
    dialog.scrollTop = 0;
    other.value = current;
    showPath();
    dialog.showModal();
  };

  if ($('topics')) {
    const topics = [...new Set(stories.map(s=>s.g).filter(Boolean))];
    const render = topic => {
      for (const button of $('topics').children) button.setAttribute('aria-pressed',button.textContent===topic);
      $('tales').innerHTML = stories.filter(story=>!topic || story.g===topic).map(story=>storyRow(story,true)).join('');
    };
    $('topics').hidden = topics.length<2;
    $('topics').innerHTML = topics.map(topic=>`<button>${topic}</button>`).join('');
    $('topics').onclick = e=>{if (e.target.matches('button')) render(e.target.textContent)};
    render(topics[0]);
  }
  if ($('open')) $('open').innerHTML = open.map(([title,text])=>`<details class="story"><summary>${title}${icon('down')}</summary><p>${text}</p></details>`).join('');
  if ($('srcs')) $('srcs').innerHTML = Object.keys(sources).map(key=>`<li>${src(key)}</li>`).join('');
  if ($('save')) $('save').onclick = () => {
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([JSON.stringify(options.file,null,1)],{type:'application/json'}));
    a.download=options.filename || slug+'.json';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  };
  ensureLayout();
  select(current,false);
  ready = true;
  dock();
  switchMode(false);
  if (linked) details();
  function visitChart(id,key) {
    if (sheet.open) sheet.close();
    chartKey = key;
    select(id);
    switchMode(true);
    board.scrollIntoView({block:'start'});
  }
  return {visitChart};
}
