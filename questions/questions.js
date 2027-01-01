(() => {
  const escape = value => String(value || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('"', '&quot;');

  const assetUrl = file => {
    if (!file) return '';
    if (/^https?:\/\//i.test(file) || file.startsWith('../') || file.startsWith('/') || file.startsWith('img/')) {
      return file;
    }
    return '../' + file;
  };

  const personHref = person => {
    if (!person?.id || !person?.tree) return null;
    return `../${encodeURIComponent(person.tree)}/index.html#${encodeURIComponent(person.id)}`;
  };

  const peopleHtml = people => {
    if (!people?.length) return '';
    return `<div class="people-row">
      <h5>אנשים קשורים</h5>
      <ul class="people-list">${people.map(p => {
        const href = personHref(p);
        const name = escape(p.name || p.id || '');
        return href
          ? `<li><a href="${escape(href)}">${name}</a></li>`
          : `<li><span>${name}</span></li>`;
      }).join('')}</ul>
    </div>`;
  };

  const imagesHtml = images => {
    if (!images?.length) return '';
    return `<div class="images-grid">
      <h5>תצלומים ומסמכים</h5>
      <div class="images-row">${images.map(image => {
        const src = assetUrl(image.file);
        const alt = escape(image.alt || '');
        const credit = image.credit ? `<figcaption>${escape(image.credit)}</figcaption>` : '';
        return `<figure class="question-image">
          <a href="${escape(src)}" target="_blank" rel="noopener">
            <img src="${escape(src)}" alt="${alt}" loading="lazy">
          </a>
          ${credit}
        </figure>`;
      }).join('')}</div>
    </div>`;
  };

  const sourcesHtml = sources => {
    if (!sources?.length) return '';
    return `<div class="sources-block">
      <h5>מקורות</h5>
      <ul class="sources-list">${sources.map(s => s.url
        ? `<li><a href="${escape(s.url)}" target="_blank" rel="noopener">${escape(s.title || s.url)}</a></li>`
        : `<li><span>${escape(s.title || '')}</span></li>`
      ).join('')}</ul>
    </div>`;
  };

  const answerHtml = q => {
    if (!q.answer) return '';
    return `<div class="answer-block">
      <h5>תשובה</h5>
      <p class="answer">${escape(q.answer)}</p>
    </div>`;
  };

  const questionHtml = q => `
    <article class="question-card" id="${escape(q.id)}" data-status="${escape(q.status || 'open')}">
      <header>
        <h4>${escape(q.question)}</h4>
      </header>
      ${q.context ? `<p class="context">${escape(q.context)}</p>` : ''}
      ${answerHtml(q)}
      ${peopleHtml(q.people)}
      ${imagesHtml(q.images)}
      ${sourcesHtml(q.sources)}
    </article>`;

  const groupHtml = (group, questions, suffix = '') => {
    if (!questions.length) return '';
    return `<section class="family-block" id="${escape(group.id)}${suffix}" data-family="${escape(group.id)}">
      <header>
        <h3>${escape(group.family)}</h3>
        ${group.side ? `<p class="family-side">${escape(group.side)}</p>` : ''}
      </header>
      <div class="question-list">${questions.map(questionHtml).join('')}</div>
    </section>`;
  };

  const searchable = (group, q) => [
    group.family,
    group.side,
    q.question,
    q.context,
    q.answer,
    ...(q.people || []).map(p => p.name),
    ...(q.sources || []).map(s => s.title)
  ].filter(Boolean).join(' ').toLowerCase();

  let data = null;
  let activeTree = 'all';
  let activeFamily = 'all';
  let query = '';

  const openQuestions = groups => groups.flatMap(g =>
    (g.questions || []).filter(q => (q.status || 'open') !== 'answered')
      .map(q => ({ group: g, question: q }))
  );

  const answeredQuestions = groups => groups.flatMap(g =>
    (g.questions || []).filter(q => q.status === 'answered')
      .map(q => ({ group: g, question: q }))
  );

  const filtered = items => items.filter(({ group, question }) => {
    if (activeTree !== 'all' && group.tree !== activeTree) return false;
    if (activeFamily !== 'all' && group.id !== activeFamily) return false;
    if (!query) return true;
    return searchable(group, question).includes(query);
  });

  const byGroup = items => {
    const map = new Map();
    for (const item of items) {
      if (!map.has(item.group.id)) map.set(item.group.id, { group: item.group, questions: [] });
      map.get(item.group.id).questions.push(item.question);
    }
    return [...map.values()];
  };

  // העצים לפי הסדר ב־questions.json, וכל עץ עם המשפחות שלו, כדי שיהיה ברור את מי לשאול.
  const treesHtml = (items, suffix = '') => data.trees.map(tree => {
    const groups = byGroup(items.filter(({ group }) => group.tree === tree.id));
    if (!groups.length) return '';
    const n = groups.reduce((sum, g) => sum + g.questions.length, 0);
    return `<section class="tree-block" id="tree-${escape(tree.id)}${suffix}">
      <header class="tree-head">
        <h2>${escape(tree.name)} <span class="count">${n}</span></h2>
        <p><b>את מי לשאול:</b> ${escape(tree.ask)}</p>
        <a class="family-tree-link" href="../${escape(tree.id)}/index.html">לעץ ${escape(tree.name)}</a>
      </header>
      <div class="family-groups">${groups.map(({ group, questions }) => groupHtml(group, questions, suffix)).join('')}</div>
    </section>`;
  }).join('');

  const chip = (kind, id, label, count, active) => `
      <button type="button" class="chip" data-${kind}="${escape(id)}" aria-pressed="${active === id}">
        ${escape(label)}<span class="count">${count}</span>
      </button>`;

  const renderChips = () => {
    const open = openQuestions(data.groups);
    const count = test => open.filter(({ group }) => test(group)).length;
    document.getElementById('tree-chips').innerHTML = chip('tree', 'all', 'כל העצים', open.length, activeTree)
      + data.trees.map(t => chip('tree', t.id, t.name, count(g => g.tree === t.id), activeTree)).join('');
    const families = document.getElementById('family-chips');
    families.hidden = activeTree === 'all';
    families.innerHTML = families.hidden ? '' : chip('family', 'all', 'כל המשפחות', count(g => g.tree === activeTree), activeFamily)
      + data.groups.filter(g => g.tree === activeTree && count(x => x === g))
        .map(g => chip('family', g.id, g.family, count(x => x === g), activeFamily)).join('');
  };

  const render = () => {
    const openItems = filtered(openQuestions(data.groups || []));
    const answeredItems = filtered(answeredQuestions(data.groups || []));
    const groupsEl = document.getElementById('groups');
    const answeredSection = document.getElementById('answered');
    const answeredGroups = document.getElementById('answered-groups');
    const answeredSummary = document.getElementById('answered-summary');
    const count = document.getElementById('question-count');

    renderChips();

    groupsEl.innerHTML = openItems.length
      ? treesHtml(openItems)
      : '<p class="empty">לא נמצאו שאלות פתוחות לסינון הזה.</p>';

    if (answeredItems.length) {
      answeredSection.hidden = false;
      const n = answeredItems.length;
      answeredSummary.textContent = n === 1 ? 'שאלה אחת שנענתה' : `${n} שאלות שנענו`;
      answeredGroups.innerHTML = treesHtml(answeredItems, '-answered');
    } else {
      answeredSection.hidden = true;
      answeredGroups.innerHTML = '';
    }

    if (count) {
      const n = openItems.length;
      count.textContent = n === 1 ? 'שאלה פתוחה אחת' : `${n} שאלות פתוחות`;
    }
  };

  const scrollToHash = () => {
    const hash = location.hash.slice(1);
    if (!hash) return;
    const target = document.getElementById(hash);
    if (!target) return;
    const answeredHost = target.closest('#answered');
    if (answeredHost) {
      const fold = answeredHost.querySelector('details');
      if (fold) fold.open = true;
    }
    requestAnimationFrame(() => target.scrollIntoView({ block: 'start' }));
  };

  fetch('questions.json', { cache: 'no-cache' })
    .then(r => {
      if (!r.ok) throw new Error('questions.json missing');
      return r.json();
    })
    .then(json => {
      data = json;
      const latest = document.getElementById('latest-stamp');
      if (latest) {
        const raw = data.updated || '';
        latest.textContent = raw
          ? raw.split('-').reverse().join('.')
          : '—';
      }

      document.getElementById('family-chips').addEventListener('click', e => {
        const button = e.target.closest('[data-family]');
        if (!button) return;
        activeFamily = button.dataset.family;
        render();
      });
      document.getElementById('tree-chips').addEventListener('click', e => {
        const button = e.target.closest('[data-tree]');
        if (!button) return;
        activeTree = button.dataset.tree;
        activeFamily = 'all';
        render();
      });

      const search = document.getElementById('question-search');
      search.addEventListener('input', () => {
        query = search.value.trim().toLowerCase();
        render();
      });

      render();
      scrollToHash();
    })
    .catch(() => {
      document.getElementById('groups').innerHTML =
        '<p class="empty">לא ניתן לטעון את קובץ השאלות כרגע.</p>';
    });

  addEventListener('hashchange', scrollToHash);
})();
