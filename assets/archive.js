// This file runs before the first paint on every page.
const archiveHomeLink = `<a class="home-button" href="../index.html">
  <svg class="symbol" aria-hidden="true" viewBox="0 0 24 24">
    <path d="M3 10 12 2.5 21 10v10a1 1 0 0 1-1 1h-5v-8H9v8H4a1 1 0 0 1-1-1Z"/>
  </svg>עמוד הבית
</a>`;

(() => {
  const root = document.documentElement;
  const themeKey = 'family-tree-theme';
  const dark = matchMedia('(prefers-color-scheme: dark)');
  let preference;
  try { preference = localStorage.getItem(themeKey); } catch {}
  function setTheme() {
    root.dataset.theme = preference || (dark.matches ? 'dark' : 'light');
    const button = document.getElementById('theme');
    if (button) {
      button.title = root.dataset.theme === 'dark' ? 'מעבר למצב בהיר' : 'מעבר למצב כהה';
      button.setAttribute('aria-label', button.title);
    }
  }
  setTheme();
  dark.addEventListener('change', setTheme);

  const icons = {
    book: '<path d="M12 6C9 4 5.5 4 2 5v14c3.5-1 7-1 10 1 3-2 6.5-2 10-1V5c-3.5-1-7-1-10 1Zm0 0v14"/>',
    download: '<path d="M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4"/>',
    moon: '<path d="M20.7 14.3A9 9 0 0 1 9.7 3.1 9.1 9.1 0 1 0 20.7 14.3Z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
    up: '<path d="M12 21V3m-7 7 7-7 7 7"/>',
    down: '<path d="m6 9 6 6 6-6"/>'
  };
  const icon = name => `<svg class="symbol ${name}" aria-hidden="true" viewBox="0 0 24 24">${icons[name]}</svg>`;
  function bindTheme() {
    setTheme();
    document.getElementById('theme').onclick = () => {
      preference = root.dataset.theme === 'light' ? 'dark' : 'light';
      try { localStorage.setItem(themeKey, preference); } catch {}
      setTheme();
    };
  }
  document.addEventListener('DOMContentLoaded', () => {
    // The unified tree has its own toolbar.
    if (document.body.classList.contains('explore')) return bindTheme();
    const home = document.body.classList.contains('home');
    const base = home ? '' : '../';
    // Video, presentation, updates and findings pages have no family download target.
    const media = document.body.classList.contains('media');
    const catalog = document.body.classList.contains('updates-page')
      || document.body.classList.contains('findings-page')
      || document.body.classList.contains('questions-page');
    const contents = home ? '' : media ? archiveHomeLink : `
      ${archiveHomeLink}
      <details class="chapters">
        <summary>${icon('book')}תוכן העמוד${icon('down')}</summary>
        <nav aria-label="תוכן העמוד"></nav>
      </details>`;
    document.body.insertAdjacentHTML('afterbegin', `
      <div class="masthead">
        <div class="shell">
          <a class="brand" href="${base}index.html" aria-label="שורשים, עמוד הבית">
            <img src="${base}assets/tree.svg" width="46" height="46" alt="">שורשים
          </a>
          ${contents}
          <div class="tools">
            ${home ? `<button id="about" aria-label="על הארכיון">${icon('book')}<span>על הארכיון</span></button>` : ''}
            ${media || catalog ? '' : `<button id="download" aria-label="${home ? 'הורדת נתונים מכל העצים' : 'הורדת נתונים מהעץ'} (JSON)" title="הורדת נתונים (JSON)">
              ${icon('download')}<span>הורדת נתונים</span>
            </button>`}
            <button id="theme">${icon('moon')}${icon('sun')}</button>
          </div>
        </div>
      </div>`);
    bindTheme();
    if (media) return;
    const download = document.getElementById('download');
    if (home) {
      const about = document.getElementById('information');
      document.getElementById('about').onclick = () => about.showModal();
      about.addEventListener('click', e => { if (e.target === about) about.close(); });
      return;
    }

    if (download) download.onclick = () => document.querySelector('#dl, #save').click();
    const chapters = document.querySelector('.chapters');
    const nav = chapters.querySelector('nav');
    for (const section of document.querySelectorAll('section[id]')) {
      const heading = section.querySelector('h2');
      if (!heading) continue;
      const link = document.createElement('a');
      link.href = '#' + section.id;
      link.textContent = document.querySelector(`a[href="#${section.id}"]`)?.textContent || heading.textContent;
      nav.append(link);
    }
    document.addEventListener('click', e => {
      if (!chapters.contains(e.target) || e.target.closest('a')) chapters.open = false;
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && chapters.open) {
        chapters.open = false;
        chapters.querySelector('summary').focus();
      }
    });
    chapters.addEventListener('focusout', e => {
      if (e.relatedTarget && !chapters.contains(e.relatedTarget)) chapters.open = false;
    });

    const top = document.createElement('button');
    top.className = 'to-top';
    top.title = 'חזרה לראש העמוד';
    top.setAttribute('aria-label', top.title);
    top.innerHTML = icon('up');
    top.onclick = () => {
      document.querySelector('.masthead .home-button').focus({preventScroll: true});
      scrollTo(0, 0);
    };
    document.body.append(top);
    const onScroll = () => { top.hidden = scrollY < innerHeight * .9; };
    onScroll();
    addEventListener('scroll', onScroll, {passive: true});
  });
})();
