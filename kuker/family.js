{
  const file = toData(P,ST,OPEN,SRC);
  const people = {}, families = [];
  const data = Object.fromEntries(file.people.map(p=>[p.id,p]));
  const months = 'ינואר פברואר מרץ אפריל מאי יוני יולי אוגוסט ספטמבר אוקטובר נובמבר דצמבר'.split(' ');
  const date = value => {
    const [year,month,day] = value.split('-');
    return day ? `${+day} ב${months[month-1]} ${year}` : value;
  };
  const text = value => (value||'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
    .replace(/\{\{(.+?)\}\}/g,'<mark><strong>השערה לא מבוססת</strong> $1</mark>');
  const stories = ST.map(([t,p,paragraphs,s])=>({t,p,h:paragraphs.map(text),s}));
  for (const p of file.people) {
    const facts = [];
    if (p.birth) facts.push(['לידה',[date(p.birth),text(p.birthHebrew)].filter(Boolean).join('<br>')]);
    if (p.death) facts.push(['פטירה',[date(p.death),text(p.deathHebrew)].filter(Boolean).join('<br>')]);
    if (p.married) facts.push(['נישואין',date(p.married)]);
    if (p.burial) facts.push(['קבורה',text(p.burial)]);
    const b = p.birth?.slice(0,4), d = p.death?.slice(0,4), f = p.sex==='f';
    const y = b&&d ? b+'–'+d : d ? (f?'נפטרה ':'נפטר ')+d : b ? (f?'נולדה ':'נולד ')+b : '';
    const s = [...new Set([...P[p.id].src,...stories.filter(st=>st.p.includes(p.id)).flatMap(st=>st.s)])];
    people[p.id] = {n:text(p.name),short:text(P[p.id].y),neutral:!p.sex,f,y,bio:text(p.bio),note:text(p.note),
      guess:p.unprovenGuess?[text(p.unprovenGuess)]:null,facts,s,pics:p.images?.map(i=>[i.file,text(i.caption),i.credit,i.source])};
  }

  // Reserve one horizontal interval for each branch. The report lists a child under
  // one parent and can identify the other parent separately.
  function branch(id,r,start) {
    const {spouses,children} = data[id];
    const row = spouses.length===2 ? [spouses[0],id,spouses[1]] : [id,...spouses];
    const known = children.length ? data[children[0]].parents : [];
    const partner = known.find(k=>k!==id);
    if (children.length && !partner) families.push([[id],children]);
    for (const spouse of spouses) {
      families.push([[id,spouse],spouse===partner?children:[]]);
    }
    const size = row.length;
    let end = start;
    for (const child of children) end = branch(child,r+1,end);
    const width = Math.max(end-start,size);
    const origin = start+(width-size)/2;
    row.forEach((key,index)=>Object.assign(people[key],{r,x:origin+index}));
    return start+width;
  }
  branch('moshe',0,0);
  // The main branch already contains the spouses. Add their parents above them.
  function ancestors(id, offset = 0) {
    const parents = data[id].parents;
    const kids = data[parents[0]].children;
    const {x,r} = people[id];
    parents.forEach((key,i)=>Object.assign(people[key],{x:x+offset+i,r:r-1}));
    kids.filter(key=>key!==id).forEach((key,i)=>Object.assign(people[key],{x:x+2+i,r}));
    families.push([parents,kids]);
  }
  ancestors('rachel',.5);
  ancestors('hanarachel');
  ancestors('breina');
  ancestors('simdisk',1);
  ancestors('abdisk');
  ancestors('hrivka',-1);
  ancestors('vitaseg');
  ancestors('ahseg',-1);
  ancestors('yehudaseg');
  ancestors('sarahseg');
  ancestors('eliyahuseganc');
  ancestors('gitelkramer');
  ancestors('matit');
  ancestors('toiba');
  ancestors('yaakovmich');
  ancestors('badanamich');
  ancestors('michelhakohen');
  ancestors('libadevora');
  ancestors('eliezerhakohen');
  ancestors('israeldatnuva');
  ancestors('chaimmichel');
  ancestors('shragamich');
  ancestors('sheinatoiba');
  ancestors('zeligaryeh');
  ancestors('zeligmother');
  ancestors('miriamkamin');
  ancestors('yonatova');
  ancestors('mosheziv');
  ancestors('avrahamkia');
  // Spouses and children the ancestor walk never reached (for example Moshe's
  // children, or Simcha's other wives) still need chart coordinates. Place them
  // beside an already-laid-out relative without moving anyone who is already set.
  // A final pass also catches anyone still missing coords so one gap cannot NaN
  // the whole full-tree layout.
  function fillGaps() {
    const occupied = r => {
      const spots = [];
      for (const p of Object.values(people)) if (p.r === r && Number.isFinite(p.x)) spots.push(p.x);
      return spots;
    };
    const freeX = (r, prefer) => {
      const spots = occupied(r);
      // Cards are ~0.9 units wide; keep a full unit free so neighbors do not overlap.
      for (let i = 0; i < 240; i++) {
        const trial = prefer + (i % 2 ? 1 : -1) * Math.ceil(i / 2);
        if (!spots.some(x => Math.abs(x - trial) < 1)) return trial;
      }
      return prefer + 4;
    };
    const linkCouple = (a, b) => {
      if (!families.some(([pair]) => pair.includes(a) && pair.includes(b))) families.push([[a, b], []]);
    };
    // A child belongs to both recorded parents, not only to the one it was reached through.
    const linkChild = (parent, child) => {
      const parents = data[child].parents.includes(parent) ? data[child].parents : [parent];
      if (families.some(([pair, kids]) => pair.includes(parent) && kids.includes(child))) return;
      const same = families.find(([pair]) => pair.length === parents.length && parents.every(key => pair.includes(key)));
      if (same) same[1].push(child);
      else families.push([[...parents], [child]]);
    };
    const placed = id => Number.isFinite(people[id]?.x) && Number.isFinite(people[id]?.r);
    // One person, their spouses and all their descendants, laid out around x = 0.
    function household(id, r, taken) {
      const fresh = key => !placed(key) && !taken.has(key);
      taken.add(id);
      const mates = data[id].spouses.filter(fresh);
      mates.forEach(key => taken.add(key));
      const row = mates.length > 1 ? [mates[0], id, ...mates.slice(1)] : [id, ...mates];
      const kids = side([...new Set([id, ...mates].flatMap(key => data[key].children))].filter(fresh), r + 1, taken);
      const width = Math.max(kids.width, row.length);
      return {width, cells: [
        ...row.map((key, i) => ({key, r, x: (width - row.length) / 2 + i})),
        ...kids.cells.map(cell => ({...cell, x: cell.x + (width - kids.width) / 2}))
      ]};
    }
    // Several households side by side.
    function side(ids, r, taken) {
      const cells = [];
      let width = 0;
      for (const id of ids) {
        if (taken.has(id)) continue;
        const block = household(id, r, taken);
        cells.push(...block.cells.map(cell => ({...cell, x: cell.x + width})));
        width += block.width;
      }
      return {width, cells};
    }
    // Move a whole block to the closest free spot, so a family is never split up.
    function settle({cells, width}, center) {
      if (!cells.length) return 0;
      const spots = new Map([...new Set(cells.map(cell => cell.r))].map(r => [r, occupied(r)]));
      const start = center - (width - 1) / 2;
      for (let i = 0; i < 600; i++) {
        const shift = start + (i % 2 ? 1 : -1) * Math.ceil(i / 2) / 2;
        if (i < 599 && cells.some(cell => spots.get(cell.r).some(x => Math.abs(x - cell.x - shift) < 1))) continue;
        for (const {key, r, x} of cells) Object.assign(people[key], {x: x + shift, r});
        return cells.length;
      }
    }
    for (let pass = 0; pass < 12; pass++) {
      let added = 0;
      const ready = () => Object.keys(data).filter(placed);
      for (const id of ready()) for (const spouse of data[id].spouses) {
        if (placed(spouse)) continue;
        Object.assign(people[spouse], {x: freeX(people[id].r, people[id].x + 1), r: people[id].r});
        added++;
      }
      for (const id of ready()) {
        const parents = data[id].parents.filter(key => !placed(key));
        added += settle({width: parents.length, cells: parents.map((key, x) => ({key, x, r: people[id].r - 1}))}, people[id].x);
      }
      for (const id of ready()) {
        const pair = [id, ...data[id].spouses.filter(placed)];
        const kids = data[id].children.filter(key => !placed(key));
        const middle = pair.reduce((sum, key) => sum + people[key].x, 0) / pair.length;
        // Each child's household takes its own closest spot; one long row would only fit far away.
        for (const key of kids) if (!placed(key)) added += settle(side([key], people[id].r + 1, new Set()), middle);
      }
      if (!added) break;
    }
    // Last resort: anyone still without a place sits beside the nearest relative.
    for (const id of Object.keys(people)) {
      if (Number.isFinite(people[id]?.x) && Number.isFinite(people[id]?.r)) continue;
      const rel = data[id];
      const ref = [...(rel?.spouses || []), ...(rel?.parents || []), ...(rel?.children || [])]
        .find(other => Number.isFinite(people[other]?.x) && Number.isFinite(people[other]?.r));
      if (!ref) {
        Object.assign(people[id], {x: freeX(0, 0), r: 0});
        continue;
      }
      const sameGen = (rel.spouses || []).includes(ref);
      const asParent = (rel.children || []).includes(ref);
      const r = sameGen ? people[ref].r : asParent ? people[ref].r - 1 : people[ref].r + 1;
      Object.assign(people[id], {x: freeX(r, people[ref].x + 1), r});
      if (sameGen) linkCouple(id, ref);
      else if (asParent) linkChild(id, ref);
      else linkChild(ref, id);
    }
  }
  fillGaps();
  // Every recorded couple and every recorded child gets a line, each exactly once.
  for (const id of Object.keys(data)) {
    for (const spouse of data[id].spouses) {
      if (!families.some(([pair]) => pair.includes(id) && pair.includes(spouse))) families.push([[id, spouse], []]);
    }
    const parents = data[id].parents;
    if (!parents.length || families.some(([, kids]) => kids.includes(id))) continue;
    const same = families.find(([pair]) => pair.length === parents.length && parents.every(key => pair.includes(key)));
    if (same) same[1].push(id);
    else families.push([[...parents], [id]]);
  }
  // Same-generation collisions (two spouses/siblings landing on one x) overlap on screen.
  function resolveOverlaps(gap = 1) {
    const byR = new Map();
    for (const [id, p] of Object.entries(people)) {
      if (!Number.isFinite(p.x) || !Number.isFinite(p.r)) continue;
      (byR.get(p.r) ?? byR.set(p.r, []).get(p.r)).push({id, p});
    }
    for (const row of byR.values()) {
      row.sort((a, b) => a.p.x - b.p.x || a.id.localeCompare(b.id));
      for (let i = 1; i < row.length; i++) {
        if (row[i].p.x - row[i - 1].p.x < gap) {
          const delta = gap - (row[i].p.x - row[i - 1].p.x);
          for (let j = i; j < row.length; j++) row[j].p.x += delta;
        }
      }
    }
  }
  resolveOverlaps();
  // Families of one generation share the gap below it. Give lines that would run
  // over each other their own height.
  const lanes = new Map();
  const reach = families.filter(([, kids]) => kids.length).map(family => {
    const middle = family[0].reduce((sum, id) => sum + people[id].x, 0) / family[0].length;
    const all = [middle, ...family[1].map(id => people[id].x)];
    return {family, r: people[family[0][0]].r, from: Math.min(...all), to: Math.max(...all)};
  }).filter(line => line.to > line.from).sort((a, b) => a.from - b.from);
  for (const {family, r, from, to} of reach) {
    const row = lanes.get(r) ?? lanes.set(r, [0, 8, -8, 15, -15].map(off => ({off, to: -Infinity}))).get(r);
    const lane = row.find(lane => lane.to < from - .1) ?? row.reduce((a, b) => b.to < a.to ? b : a);
    lane.to = Math.max(lane.to, to);
    family[2] = lane.off;
  }
  FamilyTree({people,families,stories,sources:SRC,open:OPEN.map(([title,value])=>[title,text(value)])},{
    first:'israel', file, filename:'kuker-family-tree.json', storyMarks:true,
    branches:[['avz','אברהם צבי ורחל'],['israel','ישראל קוקר'],['shlomo','שלמה קוקר'],['shimon','שמעון חיים קוקר'],
      ['hd','חיים דן קוקר'],['simdisk','דיסקין ויאניווער'],['vitaseg','משפחת סגל'],['azn','נתיב'],['hedvar','רמון'],['gadi','נוה'],['ora','רואה'],['bilha','בן־דוד'],['shulamit','שלייפר'],['esthermich','מיכלין'],['michelhakohen','משפחת מיכל הכהן'],['mordechaicaspi','כספי'],['yitzhakshv','שבדרון'],['lipmankamin','קמיניץ'],['israelfrumkin','פרומקין'],['yaakovkstern','שטרן ושצ׳יחה']],
    links:[['stories','סיפורים','book'],['open-questions','שאלות פתוחות','layers'],['sources','מקורות','link']],
    key:'<div><svg class="symbol" aria-hidden="true" viewBox="0 0 24 24"><use href="#i-book"/></svg>סיפור משפחתי</div>',
    searchHint:id=>people[id].y || (data[id].parents.length?'הורה: '+people[data[id].parents[0]].n:'')
  });
}
