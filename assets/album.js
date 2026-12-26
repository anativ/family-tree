// Use one dialog for the individual trees and the combined tree.
function openPhotoAlbum(name, photos, start = 0) {
  const album = document.createElement('dialog');
  album.id = 'album';
  album.setAttribute('aria-label', 'התמונות של ' + name);
  album.innerHTML = `
    <form method="dialog" class="profile-actions">
      ${archiveHomeLink}
      <button autofocus>סגירה</button>
    </form>
    <figure>
      <a class="album-image" target="_blank" rel="noopener" aria-label="הצגה בגודל מלא בלשונית חדשה"></a>
      <nav aria-label="דפדוף בתמונות">
        <button type="button" data-step="-1" aria-label="התמונה הקודמת">→</button>
        <span role="status"></span>
        <button type="button" data-step="1" aria-label="התמונה הבאה">←</button>
      </nav>
      <figcaption></figcaption>
      <div class="album-links"></div>
    </figure>`;
  const find = selector => album.querySelector(selector);
  const imageLink = find('.album-image');
  const links = find('.album-links');
  const caption = find('figcaption');
  const total = photos.length;
  let index = start;
  const addLink = (text, url) => {
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = text;
    links.append(a);
  };
  function display(step) {
    index = (index + step + total) % total;
    const {src, caption: title, credit, source, license} = photos[index];
    const img = new Image();
    img.alt = title || name;
    img.onerror = () => {
      if (imageLink.firstChild === img) imageLink.textContent = 'לא ניתן להציג את התמונה. לפתיחה בקישור ישיר';
    };
    img.src = src;
    imageLink.href = src;
    imageLink.replaceChildren(img);
    find('[role="status"]').textContent = (index + 1) + ' מתוך ' + total;
    caption.textContent = title || name;
    if (credit) {
      const by = document.createElement('small');
      by.textContent = credit;
      caption.append(by);
    }
    links.replaceChildren();
    addLink('לגודל מלא', src);
    if (source) addLink('למקור', source);
    if (license === 'CC BY-SA 3.0') addLink(license, 'https://creativecommons.org/licenses/by-sa/3.0/');
    else if (license === 'Attribution') addLink('תנאי השימוש', 'https://commons.wikimedia.org/wiki/Template:Attribution');
  }
  find('nav').hidden = total < 2;
  album.addEventListener('click', e => {
    if (e.target === album) album.close();
    if (e.target.dataset.step) display(Number(e.target.dataset.step));
  });
  album.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      display(e.key === 'ArrowRight' ? -1 : 1);
    }
  });
  let touch;
  imageLink.addEventListener('touchstart', e => {
    touch = e.touches.length === 1 ? e.touches[0] : null;
  }, {passive: true});
  imageLink.addEventListener('touchend', e => {
    if (!touch || total < 2) return;
    const dx = e.changedTouches[0].clientX - touch.clientX;
    const dy = e.changedTouches[0].clientY - touch.clientY;
    if (Math.abs(dx) > Math.max(48, 1.5 * Math.abs(dy))) {
      e.preventDefault();
      display(dx > 0 ? 1 : -1);
    }
  }, {passive: false});
  album.onclose = () => album.remove();
  document.body.append(album);
  display(0);
  album.showModal();
}
