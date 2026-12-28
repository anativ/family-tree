(() => {
  const escape = value => String(value || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('"', '&quot;');

  const tagsHtml = tags => {
    if (!tags?.length) return '';
    return `<div class="tag-row">${tags.map(t => `<span class="tag">${escape(t)}</span>`).join('')}</div>`;
  };

  const relatedHtml = related => {
    if (!related?.length) return '';
    return `<div class="related">
      <h3>קשור ל</h3>
      <ul>${related.map(r => r.url
        ? `<li><a href="${escape(r.url)}">${escape(r.label)}</a></li>`
        : `<li>${escape(r.label)}</li>`).join('')}</ul>
    </div>`;
  };

  const imageHtml = (image, title) => {
    if (!image?.file) return '';
    return `<figure class="finding-image">
      <a href="${escape(image.file)}" target="_blank" rel="noopener">
        <img src="${escape(image.file)}" alt="${escape(image.alt || title || '')}" loading="lazy">
      </a>
      ${image.caption ? `<figcaption>${escape(image.caption)}</figcaption>` : ''}
    </figure>`;
  };

  const foundHowHtml = foundHow => {
    if (!foundHow) return '';
    return `<div class="found-how">
      <h3>איך נמצא</h3>
      ${foundHow.text ? `<p>${escape(foundHow.text)}</p>` : ''}
      ${foundHow.quote ? `<blockquote><p>${escape(foundHow.quote)}</p></blockquote>` : ''}
      ${foundHow.note ? `<p class="note">${escape(foundHow.note)}</p>` : ''}
    </div>`;
  };

  const sourceHtml = source => {
    if (!source) return '';
    const title = escape(source.title || '');
    const link = source.url
      ? `<a href="${escape(source.url)}" target="_blank" rel="noopener">${title}</a>`
      : title;
    return `<div class="finding-source">
      <h3>מקור</h3>
      <p>${link}</p>
    </div>`;
  };

  const cardHtml = finding => `
    <article class="finding-card" id="${escape(finding.id)}">
      <header>
        <time datetime="${escape(finding.discoveredAt)}">${escape(finding.discoveredAtDisplay)}</time>
        <h2>${escape(finding.title)}</h2>
        ${tagsHtml(finding.tags)}
      </header>
      ${imageHtml(finding.image, finding.title)}
      ${finding.description ? `<p class="description">${escape(finding.description)}</p>` : ''}
      ${sourceHtml(finding.source)}
      ${foundHowHtml(finding.foundHow)}
      ${relatedHtml(finding.related)}
    </article>`;

  fetch('findings.json', { cache: 'no-cache' })
    .then(r => {
      if (!r.ok) throw new Error('findings.json missing');
      return r.json();
    })
    .then(data => {
      const list = document.getElementById('findings');
      const count = document.getElementById('finding-count');
      const latest = document.getElementById('latest-stamp');
      const findings = data.findings || [];

      if (!findings.length) {
        list.innerHTML = '<p class="empty">עדיין אין ממצאים כלליים.</p>';
      } else {
        list.innerHTML = findings.map(cardHtml).join('');
      }

      if (count) {
        const n = findings.length;
        count.textContent = n === 1 ? 'ממצא אחד' : `${n} ממצאים`;
      }
      if (latest) {
        latest.textContent = findings[0]?.discoveredAtDisplay || '—';
      }

      const hash = location.hash.slice(1);
      if (hash) {
        const target = document.getElementById(hash);
        if (target) {
          requestAnimationFrame(() => target.scrollIntoView({ block: 'start' }));
        }
      }
    })
    .catch(() => {
      document.getElementById('findings').innerHTML =
        '<p class="empty">לא ניתן לטעון את קובץ הממצאים כרגע.</p>';
    });
})();
