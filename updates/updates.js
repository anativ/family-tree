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

  const contactHtml = item => {
    if (!item.contact) return '';
    if (item.contactKind === 'email') {
      return `<a class="outreach-contact" href="mailto:${escape(item.contact)}">${escape(item.contact)}</a>`;
    }
    if (item.contactKind === 'url' || /^https?:\/\//i.test(item.contact)) {
      return `<a class="outreach-contact" href="${escape(item.contact)}" target="_blank" rel="noopener">${escape(item.contact)}</a>`;
    }
    return `<span class="outreach-contact">${escape(item.contact)}</span>`;
  };

  const outreachHtml = item => `
    <article class="outreach-card" id="${escape(item.id)}">
      <header>
        <div class="outreach-top">
          <span class="status status-${escape(item.statusKind || 'pending')}">${escape(item.status)}</span>
          ${item.branch ? `<span class="branch">${escape(item.branch)}</span>` : ''}
        </div>
        <h3>${escape(item.archive)}</h3>
        <div class="outreach-contact-row">
          <span class="label">ארכיון / מקור</span>
          ${contactHtml(item)}
        </div>
        <time datetime="${escape(item.sentAt)}">${escape(item.sentAtDisplay)}</time>
      </header>
      <div class="outreach-body">
        <h4>למה פנינו / מה ביקשנו</h4>
        <p>${escape(item.why)}</p>
        ${item.reply ? `<h4>תשובה</h4><p>${escape(item.reply)}</p>` : ''}
      </div>
    </article>`;

  fetch('updates.json', { cache: 'no-cache' })
    .then(r => {
      if (!r.ok) throw new Error('updates.json missing');
      return r.json();
    })
    .then(data => {
      const list = document.getElementById('updates');
      const outreachList = document.getElementById('outreach-list');
      const count = document.getElementById('update-count');
      const outreachCount = document.getElementById('outreach-count');
      const latest = document.getElementById('latest-stamp');
      const updates = data.updates || [];
      const outreach = data.outreach || [];

      if (outreachList) {
        outreachList.innerHTML = outreach.length
          ? outreach.map(outreachHtml).join('')
          : '<p class="empty">עדיין אין פניות לארכיונים.</p>';
      }

      if (!updates.length) {
        list.innerHTML = '<p class="empty">עדיין אין עדכונים.</p>';
      } else {
        list.innerHTML = updates.map(cardHtml).join('');
      }

      if (count) {
        const n = updates.length;
        count.textContent = n === 1 ? 'רשומת עדכון אחת' : `${n} רשומות עדכון`;
      }
      if (outreachCount) {
        const n = outreach.length;
        outreachCount.textContent = n === 0 ? 'אין פניות פתוחות'
          : n === 1 ? 'פנייה אחת לארכיון'
          : `${n} פניות לארכיונים`;
      }
      if (latest) {
        const stamps = [
          updates[0]?.discoveredAtDisplay,
          outreach[0]?.sentAtDisplay
        ].filter(Boolean);
        latest.textContent = updates[0]?.discoveredAtDisplay || stamps[0] || '—';
      }
    })
    .catch(() => {
      document.getElementById('updates').innerHTML =
        '<p class="empty">לא ניתן לטעון את קובץ העדכונים כרגע.</p>';
      const outreachList = document.getElementById('outreach-list');
      if (outreachList) {
        outreachList.innerHTML = '<p class="empty">לא ניתן לטעון את הפניות כרגע.</p>';
      }
    });
})();
