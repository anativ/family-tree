(() => {
  const families = [...document.querySelectorAll('.family')].map(link => ({
    link,
    dir: link.getAttribute('href').split('/')[0],
    name: link.querySelector('h3').textContent
  }));
  const field = document.getElementById('search');
  const results = document.getElementById('results');
  const summary = document.getElementById('summary');
  const matches = document.getElementById('matches');
  const search = document.querySelector('.lookup');
  const list = document.getElementById('families-list');
  const buttons = document.querySelectorAll('.switch button');
  function setLayout(layout) {
    list.classList.toggle('list', layout === 'list');
    for (const button of buttons) button.setAttribute('aria-pressed', button.dataset.layout === layout);
  }
  try { setLayout(localStorage.getItem('family-tree-layout') || 'grid'); } catch {}
  for (const button of buttons) button.onclick = () => {
    setLayout(button.dataset.layout);
    try { localStorage.setItem('family-tree-layout', button.dataset.layout); } catch {}
  };

  // Use the same public records for search, counts and downloads.
  function read(family) {
    if (!family.request) {
      family.request = fetch(family.dir + '/data.json', {cache: 'no-cache'})
        .then(response => {
          if (!response.ok) throw new Error(response.status);
          return response.json();
        })
        .then(data => {
          family.link.querySelector('.count').textContent = data.people.length;
          family.data = data;
        })
        .catch(() => { family.request = null; });
    }
    return family.request;
  }
  const load = () => Promise.all(families.map(read));
  let loading = true;
  const missing = () => families.filter(f => !f.data).map(f => f.name);
  const normalize = text => text.toLowerCase().replace(/[\u0591-\u05bd'״׳"]/g, '').replace(/[-־]/g,' ').trim();
  function render() {
    const query = normalize(field.value);
    matches.hidden = !query || !search.contains(document.activeElement);
    if (matches.hidden) return;
    const words = query.split(/\s+/);
    const people = [];
    for (const family of families) {
      for (const person of family.data?.people || []) {
        const name = normalize(person.name);
        if (words.every(word => name.includes(word))) {
          const rank = name === query ? 0 : name.startsWith(query) ? 1 : 2;
          people.push({person, family, rank});
        }
      }
    }
    people.sort((a,b) => a.rank - b.rank || a.person.name.localeCompare(b.person.name,'he'));
    results.replaceChildren();
    matches.scrollTop = 0;
    summary.textContent = people.length ? `תוצאות לחיפוש (${people.length})` : 'לא נמצא שם מתאים. אפשר לנסות שם חלקי.';
    if (loading) summary.textContent = 'החיפוש מתחיל מיד עם טעינת העצים…';
    else if (missing().length) summary.textContent = 'לא ניתן לחפש בעצי המשפחה הבאים — ' + missing().join(', ');
    for (const {person,family} of people) {
      const link = document.createElement('a');
      link.href = family.link.href + '#' + encodeURIComponent(person.id);
      link.innerHTML = '<span aria-hidden="true" class="portrait"></span><span><strong></strong><small></small></span><svg class="symbol" viewBox="0 0 24 24" aria-hidden="true"><use href="#arrow"/></svg>';
      link.querySelector('.portrait').textContent = person.name[0];
      link.querySelector('strong').textContent = person.name;
      const parents = person.parents?.map(id => family.data.people.find(p => p.id === id)?.name).filter(Boolean);
      const detail = person.years || person.birth || (parents?.length ? 'הורים: ' + parents.join(', ') : '');
      link.querySelector('small').textContent = 'משפחת ' + family.name + (detail ? ' · ' + detail : '');
      results.append(link);
    }
  }
  field.addEventListener('focus', () => {
    if (matchMedia('(max-width: 700px)').matches) field.scrollIntoView({block: 'start'});
    if (field.value) render();
    load().then(() => { loading = false; render(); });
  });
  field.addEventListener('input', render);
  search.addEventListener('focusout', e => {
    if (e.relatedTarget && !search.contains(e.relatedTarget)) matches.hidden = true;
  });
  document.addEventListener('pointerdown', e => {
    if (!search.contains(e.target)) matches.hidden = true;
  });
  document.addEventListener('keydown', e => {
    if (e.key === '/' && e.target !== field && !e.altKey && !e.metaKey && !e.ctrlKey && !document.querySelector('dialog[open]')) {
      e.preventDefault();
      field.focus();
    }
    if (!search.contains(e.target) || matches.hidden) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      field.focus({preventScroll:true});
      matches.hidden = true;
    }
    if (e.key === 'Enter' && e.target === field) results.firstElementChild?.click();
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (e.key === 'ArrowDown') (e.target === field ? results.firstElementChild : e.target.nextElementSibling)?.focus();
      else (e.target.previousElementSibling || field).focus();
    }
  });
  const updatesMeta = document.getElementById('home-updates-meta');
  const findingsMeta = document.getElementById('home-findings-meta');
  if (updatesMeta && location.protocol !== 'file:') {
    fetch('updates/updates.json', { cache: 'no-cache' })
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        const latest = data?.updates?.[0];
        if (!latest) return;
        const count = data.updates.length;
        updatesMeta.textContent = count === 1
          ? `עדכון אחרון: ${latest.discoveredAtDisplay}`
          : `${count} עדכונים · אחרון: ${latest.discoveredAtDisplay}`;
      })
      .catch(() => { updatesMeta.textContent = 'יומן הממצאים המאומתים'; });
  }
  if (findingsMeta && location.protocol !== 'file:') {
    fetch('findings/findings.json', { cache: 'no-cache' })
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        const findings = data?.findings || [];
        const latest = findings[0];
        if (!latest) return;
        findingsMeta.textContent = findings.length === 1
          ? `ממצא אחרון: ${latest.title}`
          : `${findings.length} ממצאים · אחרון: ${latest.title}`;
      })
      .catch(() => {});
  }
  const questionsMeta = document.getElementById('home-questions-meta');
  if (questionsMeta && location.protocol !== 'file:') {
    fetch('questions/questions.json', { cache: 'no-cache' })
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        const open = (data?.groups || []).flatMap(g =>
          (g.questions || []).filter(q => (q.status || 'open') !== 'answered'));
        if (!open.length) return;
        questionsMeta.textContent = open.length === 1
          ? 'שאלה פתוחה אחת לפי משפחה'
          : `${open.length} שאלות פתוחות לפי משפחה`;
      })
      .catch(() => {});
  }

  if (location.protocol === 'file:') {
    // Local files cannot fetch JSON in most browsers. Each tree still works offline.
    search.hidden = true;
    if (updatesMeta) updatesMeta.textContent = 'יומן הממצאים המאומתים';
    if (findingsMeta) findingsMeta.textContent = 'מסמכים, תצלומים וקישורים שלא שייכים לאדם אחד';
    if (questionsMeta) questionsMeta.textContent = 'מה עוד לא יודעים — לפי משפחה';
  } else {
    load().then(() => { loading = false; render(); });
  }

  document.addEventListener('DOMContentLoaded', () => {
    const download = document.getElementById('download');
    const message = document.getElementById('message');
    let timer;
    download.onclick = async () => {
      clearTimeout(timer);
      message.textContent = 'מכין את הקובץ…';
      download.disabled = true;
      await load();
      const trees = Object.fromEntries(families.filter(f => f.data).map(f => [f.dir, f.data]));
      if (Object.keys(trees).length) {
        const link = document.createElement('a');
        link.href = URL.createObjectURL(new Blob([JSON.stringify({trees},null,1)], {type:'application/json'}));
        link.download = 'family-trees.json';
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 2000);
        message.textContent = missing().length ? 'הקובץ ירד ללא העצים הבאים — ' + missing().join(', ') : 'הקובץ עם כל העצים מוכן.';
      } else {
        message.textContent = 'לא ניתן להוריד את כל העצים יחד. אפשר להוריד כל עץ בנפרד.';
      }
      download.disabled = false;
      timer = setTimeout(() => message.textContent = '', 6500);
    };
  });
})();
