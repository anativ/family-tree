(() => {
  const kinds = {
    person: 'אדם חדש',
    fact: 'פרטים',
    photo: 'תצלום',
    source: 'מקור'
  };

  const escape = value => String(value || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('"', '&quot;');

  const sourceList = sources => {
    if (!sources?.length) return '';
    return `<ul class="sources">${sources.map(s => s.url
      ? `<li><a href="${escape(s.url)}" target="_blank" rel="noopener">${escape(s.title)}</a></li>`
      : `<li>${escape(s.title)}</li>`).join('')}</ul>`;
  };

  const itemHtml = item => `
    <li class="item">
      <div class="item-top">
        <span class="kind">${escape(kinds[item.kind] || item.kind || 'עדכון')}</span>
        ${item.branch ? `<span class="branch">${escape(item.branch)}</span>` : ''}
        ${item.person ? `<span class="person">${escape(item.person)}</span>` : ''}
      </div>
      <p class="what">${escape(item.what)}</p>
      ${sourceList(item.sources)}
    </li>`;

  const cardHtml = update => `
    <article class="update-card" id="${escape(update.id)}">
      <header>
        <time datetime="${escape(update.discoveredAt)}">${escape(update.discoveredAtDisplay)}</time>
        <h2>${escape(update.title)}</h2>
        ${update.summary ? `<p class="summary">${escape(update.summary)}</p>` : ''}
        <div class="branch-row">${(update.branches || []).map(b => `<span class="branch">${escape(b)}</span>`).join('')}</div>
      </header>
      <ul class="items">${(update.items || []).map(itemHtml).join('')}</ul>
    </article>`;

  fetch('updates.json', { cache: 'no-cache' })
    .then(r => {
      if (!r.ok) throw new Error('updates.json missing');
      return r.json();
    })
    .then(data => {
      const list = document.getElementById('updates');
      const count = document.getElementById('update-count');
      const latest = document.getElementById('latest-stamp');
      const updates = data.updates || [];
      if (!updates.length) {
        list.innerHTML = '<p class="empty">עדיין אין עדכונים.</p>';
        return;
      }
      list.innerHTML = updates.map(cardHtml).join('');
      if (count) {
        const n = updates.length;
        count.textContent = n === 1 ? 'רשומת עדכון אחת' : `${n} רשומות עדכון`;
      }
      if (latest) latest.textContent = updates[0].discoveredAtDisplay;
    })
    .catch(() => {
      document.getElementById('updates').innerHTML =
        '<p class="empty">לא ניתן לטעון את קובץ העדכונים כרגע.</p>';
    });
})();
