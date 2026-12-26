(() => {
  const file = JSON.stringify(exportData(DATA), null, 1);
  const {people, families, stories, sources, open} = DATA;
  const ids = Object.keys(people);
  const $ = id => document.getElementById(id);
  const one = selector => document.querySelector(selector);
  const all = selector => document.querySelectorAll(selector);
  const small = matchMedia('(max-width: 960px)');
  const motion = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
  const icon = key => `<svg aria-hidden="true" viewBox="0 0 24 24" class="symbol"><use href="#i-${key}"/></svg>`;
  const dates = text => text.replace(/\d+–\d+/g, m => `<bdi dir="ltr">${m}</bdi>`);
  const src = keys => keys.split(' ').map(key => {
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
  const first = 'pnina';
  const initial = location.hash.slice(1);
  const linked = Object.hasOwn(people,initial);
  let current = linked ? initial : first;
  let whole = false;
  const visited = [current];
  let cursor = 0;
  const card = $('card');
  const board = one('.board');
  const expanded = one('.expanded');
  const sheet = one('.sheet');
  const kin = $('kin');
  const wrap = $('wrap');
  const tree = $('tree');

  $('total').textContent = ids.length + ' בני משפחה';
  $('generations').textContent = new Set(ids.map(id => people[id].r)).size + ' דורות';
  $('story-total').textContent = stories.length + ' סיפורים';
  for (const bar of all('.profile-actions')) bar.insertAdjacentHTML('afterbegin',archiveHomeLink);
  document.addEventListener('DOMContentLoaded', () => {
    const links = [['family','עץ המשפחה','tree'],['stories','סיפורים','book'],['journey','מסע המשפחה','pin'],['questions','מחקר ומקורות','layers']];
    const nav = document.createElement('nav');
    nav.className = 'sections';
    nav.setAttribute('aria-label','ניווט בעמוד');
    nav.innerHTML = links.map(([id,label,key]) => `<a href="#${id}">${icon(key)}${label}</a>`).join('');
    one('.brand').after(nav);
    one('.chapters summary').innerHTML = 'תפריט' + icon('down');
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
    const image = p.pics.length ? `<img src="${p.pics[0][0]}" alt="">`
      : `<svg aria-hidden="true" viewBox="0 0 64 64"><use href="#cameo-${p.f?'f':'m'}"/></svg>`;
    return `<span class="avatar ${p.f?'female':'male'}">${image}</span>`;
  }

  function person(id, pos = '') {
    const p = people[id];
    return `<button type="button" class="person${p.q?' uncertain':''}" data-p="${id}" aria-pressed="${id === current}" ${pos}>
      ${portrait(id)}<span class="name">${p.n}</span>${p.y?`<small>${dates(p.y)}</small>`:''}
      ${id===current && !pos?`<span class="details-cta">לפרטים ${icon('left')}</span>`:''}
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
    const path = [];
    function descend(parents,kids) {
      if (!parents || !kids.length) return;
      const joint = rect(parents.querySelector('.union') || parents);
      const y = parents.querySelector('.union') ? joint.y : joint.bottom;
      const positions = kids.map(rect);
      const branch = (rect(parents).bottom + positions[0].top) / 2;
      for (const child of positions) {
        const dx = child.x - joint.x;
        const r = Math.min(9, Math.abs(dx)/2);
        const turn = Math.sign(dx)*r;
        path.push(`M${joint.x},${y} V${branch-r} q0,${r} ${turn},${r} H${child.x-turn} q${turn},0 ${turn},${r} V${child.top}`);
      }
    }
    const center = kin.querySelector('.center .couple');
    for (const col of kin.querySelectorAll('[data-for]')) {
      const node = center.querySelector(`[data-p="${col.dataset.for}"]`);
      descend(col.querySelector('.couple'),[node]);
    }
    // One line connects both parents to the whole group when children fill multiple rows.
    const group = kin.querySelector('.children.group');
    descend(center, group ? [group] : [...kin.querySelectorAll('.children .person')]);
    kin.querySelector('.links path').setAttribute('d',path.join(' '));
  }
  new ResizeObserver(connect).observe(kin);
  document.fonts.ready.then(connect);

  function drawFamily() {
    const [pair, kids] = households(current)[0] || [[current],[]];
    const parents = pair.map(id => parentsOf(id)?.[0] || []);
    const siblings = others(parentsOf(current)?.[1] || [], current);
    const above = parents.filter(list => list.length).length;
    const children = kids.map(id=>person(id)).join('');
    kin.innerHTML = `<svg class="links" aria-hidden="true"><path/></svg>
      ${above?`<div class="parents" style="--columns:${above}">${parents.map((list,index) =>
        list.length ? `<div data-for="${pair[index]}">${couple(list)}</div>` : '').join('')}</div>`:''}
      <div class="center">${couple(pair)}</div>
      ${kids.length>3?`<div class="children group${kids.length%2?'':' even'}"><b>${kids.length} ילדים</b>${children}</div>`
        : kids.length?`<div class="children">${children}</div>`:''}
      ${!kids.length && siblings.length?`<div class="siblings"><b>אחים ואחיות</b>${siblings.map(relative).join('')}</div>`:''}`;
    connect();
  }

  // Preserve the archive's full layout and its highlighted line of descent.
  const unit = 204, step = 152, width = 184, height = 86, inset = 32;
  const xs = ids.map(id=>people[id].x);
  const max = Math.max(...xs);
  const cx = id => inset + (max-people[id].x)*unit + width/2;
  const top = id => inset + people[id].r*step;
  function drawAll() {
    const w = (max-Math.min(...xs))*unit + width + 2*inset;
    const h = Math.max(...ids.map(top)) + height + inset;
    tree.style.width = w+'px';
    tree.style.height = h+'px';
    const edges = [], direct = [];
    for (const [pair,kids,offset=0] of families) {
      const mid = pair.reduce((total,id)=>total+cx(id),0)/pair.length;
      const y = top(pair[0]) + height/2;
      const fork = top(pair[0]) + (height+step)/2 + offset;
      if (pair.length === 2) {
        const line = `M${cx(pair[0])} ${y}H${cx(pair[1])}`;
        edges.push(line);
        if (pair.every(id=>people[id].d)) direct.push(line);
      }
      for (const kid of kids) {
        const line = `M${mid} ${y}V${fork}H${cx(kid)}V${top(kid)}`;
        edges.push(line);
        if (people[kid].d && pair.some(id=>people[id].d)) direct.push(line);
      }
    }
    tree.innerHTML = `<svg class="links" aria-hidden="true"><path d="${edges.join(' ')}"/><path class="direct" d="${direct.join(' ')}"/></svg>` +
      [...ids].sort((a,b)=>people[a].r-people[b].r || people[a].x-people[b].x)
        .map(id=>person(id,`style="left:${cx(id)-width/2}px;top:${top(id)}px"`)).join('');
  }
  function centerAll(behavior = 'instant') {
    if (!whole) return;
    const target = tree.querySelector('[aria-pressed=true]').getBoundingClientRect();
    const viewport = wrap.getBoundingClientRect();
    wrap.scrollBy({left:target.left+target.width/2-viewport.left-viewport.width/2,
      top:target.top+target.height/2-viewport.top-viewport.height/2,behavior});
  }
  function switchMode(full) {
    whole = full;
    $('overview').hidden = !whole;
    $('preview').hidden = !whole || !compact();
    kin.hidden = whole;
    $('close-kin').setAttribute('aria-pressed',!whole);
    $('all-kin').setAttribute('aria-pressed',whole);
    $('hint').textContent = whole ? 'גררו את העץ כדי לראות ענפים נוספים' : 'בחרו אדם כדי לראות את משפחתו הקרובה';
    if (whole) centerAll();
    else connect();
  }
  $('close-kin').onclick = () => switchMode(false);
  $('all-kin').onclick = () => switchMode(true);
  const [plus,minus,original] = one('.zoom').children;
  let scale = 1;
  function resize(value) {
    scale = Math.max(.4,Math.min(1.6,Math.round(value*10)/10));
    tree.style.zoom = scale;
    original.textContent = Math.round(scale*100)+'%';
    plus.disabled = scale >= 1.6;
    minus.disabled = scale <= .4;
    centerAll();
  }
  plus.onclick = () => resize(scale+.2);
  minus.onclick = () => resize(scale-.2);
  original.onclick = () => resize(1);

  function storyRow(story, includePeople) {
    return `<details class="story"><summary>${story.t}${icon('down')}</summary>
      ${story.h.map(paragraph=>`<p>${paragraph}</p>`).join('')}
      <p class="source">מקור: ${src(story.s)}</p>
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
    add(p.f?'בן זוג':'בת זוג',mine.flatMap(([pair])=>others(pair,current)));
    add('ילדים',mine.flatMap(([,kids])=>kids));
    if (up) add('אחים ואחיות',others(up[1],current));
    const personal = storiesOf(current);
    const facts = p.facts.map(([name,value])=>`<div><dt>${icon(factIcon(name))}${name}</dt><dd>${value}</dd></div>`).join('');
    const tabs = [
      ['bio','פרטים',`<p class="bio">${p.bio}</p>
        ${p.guess?`<div class="guess"><b>השערה לא מבוססת</b>${p.guess.map(t=>`<p>${t}</p>`).join('')}</div>`:''}
        ${facts?`<dl>${facts}</dl>`:''}
        ${(p.links||[]).map(([text,href])=>`<p><a href="${href}">${text}</a></p>`).join('')}
        <p class="source">מקור: ${src(p.s)}</p>`],
      ['relatives','משפחה',rows.join('')],
      ['memories',`סיפורים (${personal.length})`,personal.map(s=>storyRow(s,false)).join('')]
    ].filter(([, , html])=>html);
    card.innerHTML = `<div class="profile-top">
        <button class="tool share" title="העתקת קישור לכרטיס" aria-label="העתקת קישור לכרטיס">${icon('link')}</button>
        ${p.pics.length?`<button class="photo" aria-label="הצגת התצלום המלא">${portrait(current)}${icon('photo')}</button>`:portrait(current)}
        <h3 tabindex="-1">${p.n}</h3>
        ${p.y?`<div class="years">${dates(p.y)}</div>`:''}
      </div>
      <div class="profile-tabs" role="group" aria-label="מידע על ${p.n}">
        ${tabs.map(([id,label],index)=>`<button data-tab="${id}" aria-controls="${id}" aria-pressed="${!index}">${label}</button>`).join('')}
      </div>
      ${tabs.map(([id,,html],index)=>`<div class="profile-body" id="${id}" ${index?'hidden':''}>${html}</div>`).join('')}
      <p class="notice" role="status"></p>`;
    sheet.scrollTop = 0;
    card.scrollTop = 0;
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
    if (event.target.closest('.photo')) {
      one('#album figure').innerHTML = people[current].pics.map(([url,caption])=>`<img src="${url}" alt="${caption}"><figcaption>${caption}</figcaption>`).join('');
      $('album').showModal();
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
      sheet.close();
      one('.workspace').append(card);
    }
    $('preview').hidden = !whole || !compact();
    centerAll();
    connect();
  }
  function showProfileHeading() {
    if (card.getBoundingClientRect().top < one('.masthead').offsetHeight) {
      card.scrollIntoView({block:'start',behavior:motion()});
    }
  }
  function details() {
    if (compact()) {
      if (!sheet.open) sheet.showModal();
    } else showProfileHeading();
    card.querySelector('h3').focus({preventScroll:true});
  }
  $('preview').onclick = details;
  small.addEventListener('change',dock);
  addEventListener('resize',()=>{centerAll();connect()});
  for (const dialog of [sheet,$('album')]) dialog.addEventListener('click', e => {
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
  function select(id, remember=true) {
    if (remember && current !== id) {
      visited.splice(++cursor);
      visited.push(id);
    }
    if (id !== current && (location.protocol === 'https:' || location.protocol === 'http:')) {
      // Browsers limit how often a page can update the URL.
      clearTimeout(linkTimer);
      linkTimer = setTimeout(() => history.replaceState(null,'','#'+id), 150);
    }
    current = id;
    one('.previous').disabled = !cursor;
    one('.next').disabled = cursor === visited.length-1;
    drawFamily();
    drawProfile();
    for (const node of tree.querySelectorAll('.person')) node.setAttribute('aria-pressed',node.dataset.p === id);
    centerAll(motion());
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
  $('reset').onclick = () => { select(first); switchMode(false); resize(1); };
  document.addEventListener('click',event=>{
    const button = event.target.closest('[data-p]');
    if (!button) return;
    const wasSelected = button.dataset.p === current;
    const inChart = !!button.closest('.diagram');
    const fromProfile = card.contains(button);
    select(button.dataset.p);
    if (!inChart || wasSelected) {
      if (!inChart && !fromProfile && !expanded.open) board.scrollIntoView({block:'start'});
      details();
    } else {
      const active = one('.diagram > :not([hidden]) [aria-pressed=true]');
      if (event.detail === 0) active.focus({preventScroll:true});
      if (!compact()) showProfileHeading();
      else if (!whole && active.getBoundingClientRect().top < one('.masthead').offsetHeight) {
        active.scrollIntoView({block:'center',behavior:motion()});
      }
    }
  });
  $('jump').onchange = () => {
    if ($('jump').value) select($('jump').value);
    $('jump').value = '';
  };
  TreeUI.search(ids.map(id=>({
    id,name:people[id].n,detail:people[id].y||(id==='hava'?'בת חיים נתן':id==='havaz'?'אחות צילה':'')
  })), id=>{select(id); details()});
  $('browse').onclick = () => $('find').focus();

  const topics = [...new Set(stories.map(s=>s.g))];
  $('topics').innerHTML = topics.map((topic,index)=>`<button aria-pressed="${!index}">${topic}</button>`).join('');
  function chooseTopic(topic) {
    for (const b of $('topics').children) b.setAttribute('aria-pressed',b.textContent===topic);
    $('tales').innerHTML = stories.filter(story=>story.g===topic).map(story=>storyRow(story,true)).join('');
  }
  $('topics').onclick = e=>{if (e.target.matches('button')) chooseTopic(e.target.textContent)};
  chooseTopic(topics[0]);
  $('open').innerHTML = open.map(([title,text])=>`<details class="story"><summary>${title}${icon('down')}</summary><p>${text}</p></details>`).join('');
  $('srcs').innerHTML = Object.keys(sources).map(key=>`<li>${src(key)}</li>`).join('');
  $('save').onclick = () => {
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([file],{type:'application/json'}));
    a.download='nativ-halevi.json';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  };
  drawAll();
  select(current,false);
  dock();
  switchMode(false);
  if (linked && compact()) details();
})();
