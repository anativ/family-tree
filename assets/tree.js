// The four diagrams have different data formats and layouts.
const TreeUI = (() => {
  const get = id => document.getElementById(id);
  const motion = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';

  function search(people, select) {
    const input = get('find');
    const box = input.parentElement;
    const hits = get('hits');
    const normalize = value => value.replace(/[״׳'"]/g, '').replace(/[־-]/g, ' ').trim();
    const sorted = people.sort((a, b) => a.name.localeCompare(b.name, 'he'));
    function render() {
      const query = normalize(input.value);
      const words = query.split(/\s+/);
      const results = sorted.filter(p => words.every(word => normalize(p.name).includes(word)));
      const rank = p => normalize(p.name) === query ? 0 : normalize(p.name).startsWith(query) ? 1 : 2;
      results.sort((a,b) => rank(a) - rank(b));
      hits.replaceChildren();
      hits.hidden = false;
      hits.scrollTop = 0;
      if (!results.length) hits.textContent = 'לא נמצא שם מתאים. אפשר לנסות שם חלקי.';
      for (const person of results) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = person.name;
        if (person.detail) {
          const detail = document.createElement('small');
          detail.textContent = person.detail;
          button.append(detail);
        }
        button.onclick = () => {
          input.value = '';
          hits.hidden = true;
          input.blur();
          select(person.id);
        };
        hits.append(button);
      }
    }
    input.addEventListener('input', render);
    input.addEventListener('focus', () => {
      if (matchMedia('(max-width: 760px)').matches) input.scrollIntoView({block: 'start'});
      render();
    });
    input.addEventListener('click', () => { if (hits.hidden) render(); });
    box.addEventListener('focusout', event => {
      if (event.relatedTarget && !box.contains(event.relatedTarget)) hits.hidden = true;
    });
    document.addEventListener('pointerdown', e => {
      if (!box.contains(e.target)) hits.hidden = true;
    });
    box.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        event.preventDefault();
        input.focus({preventScroll:true});
        hits.hidden = true;
      }
      if (hits.hidden) return;
      if (event.key === 'Enter' && event.target === input) hits.firstElementChild?.click();
      if (['ArrowDown','ArrowUp'].includes(event.key)) {
        event.preventDefault();
        if (event.key === 'ArrowDown') (event.target === input ? hits.firstElementChild : event.target.nextElementSibling)?.focus();
        else (event.target.previousElementSibling || input).focus();
      }
    });
  }

  // Native scrolling handles a touchscreen. A mouse can also drag the diagram.
  function enableDrag(view) {
    let drag;
    view.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      drag = {x:e.clientX, y:e.clientY, left:view.scrollLeft, top:view.scrollTop};
    });
    view.addEventListener('pointermove', e => {
      if (!drag || !e.buttons) return;
      const x = drag.x - e.clientX, y = drag.y - e.clientY;
      if (Math.hypot(x,y) < 5 && !view.hasPointerCapture(e.pointerId)) return;
      view.setPointerCapture(e.pointerId);
      view.scrollTo(drag.left + x, drag.top + y);
    });
    for (const type of ['pointerup','pointercancel','pointerleave']) {
      view.addEventListener(type, () => { drag = null; });
    }
  }

  // Move the existing viewport into a modal so its zoom and selection survive.
  function expandControl(view) {
    const diagram = view.closest('.stage, .work');
    if (!diagram) return;
    const modal = document.createElement('dialog');
    modal.className = 'expanded';
    modal.setAttribute('aria-label', document.querySelector('h1').textContent);
    modal.innerHTML = archiveHomeLink;
    diagram.before(modal);
    const button = document.createElement('button');
    button.className = 'expand';
    button.innerHTML = '<svg class="symbol" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5"/><path d="M3 8h5V3m13 5h-5V3M8 21v-5H3m13 5v-5h5"/></svg>';
    button.title = 'הצגת העץ במסך מלא';
    button.setAttribute('aria-label', button.title);
    view.after(button);
    const hint = document.createElement('p');
    hint.className = 'diagram-hint';
    hint.textContent = 'אפשר לגרור את העץ לכל כיוון. לחיצה על שם פותחת את הכרטיס שלו.';
    diagram.after(hint);

    function move(opening) {
      const x = view.scrollLeft + view.clientWidth / 2;
      const y = view.scrollTop + view.clientHeight / 2;
      if (opening) {
        modal.append(diagram);
        modal.showModal();
      } else {
        modal.close();
        modal.after(diagram);
      }
      button.title = opening ? 'יציאה ממסך מלא' : 'הצגת העץ במסך מלא';
      button.setAttribute('aria-label', button.title);
      button.focus({preventScroll:true});
      view.scrollTo(x - view.clientWidth / 2, y - view.clientHeight / 2);
    }
    button.onclick = () => move(!modal.open);
    modal.addEventListener('cancel', e => {
      e.preventDefault();
      move(false);
    });
  }

  // Dain and Nativ use the same profile panel beside the diagram.
  function explorer() {
    const wrap = get('wrap'), tree = get('tree'), card = get('card');
    const panel = document.createElement('dialog');
    panel.className = 'sheet';
    panel.setAttribute('aria-label', 'פרטי האדם');
    panel.innerHTML = `<form method="dialog" class="profile-actions">${archiveHomeLink}<button autofocus>סגירה</button></form>`;
    const work = wrap.closest('.work');
    work.append(panel);
    const compact = matchMedia('(max-width: 960px)');
    function dock() {
      if (compact.matches) panel.append(card);
      else {
        panel.close();
        work.append(card);
      }
    }
    compact.addEventListener('change', dock);
    dock();
    panel.addEventListener('click', e => { if (e.target === panel) panel.close(); });
    const selected = () => tree.querySelector('[aria-pressed="true"]');
    function center(behavior) {
      const target = selected();
      if (!target) return;
      const r = wrap.getBoundingClientRect(), n = target.getBoundingClientRect();
      wrap.scrollBy({
        left: n.left + n.width/2 - r.left - r.width/2,
        top: n.top + n.height/2 - r.top - r.height/2,
        behavior
      });
    }
    function reveal(open = true) {
      center(open ? motion() : 'instant');
      card.scrollTop = 0;
      panel.scrollTop = 0;
      if (!open) return;
      if (compact.matches && !panel.open) panel.showModal();
      if (!compact.matches) {
        work.scrollIntoView({block:'nearest', behavior:motion()});
        const title = card.querySelector('h3');
        title.tabIndex = -1;
        title.focus({preventScroll:true});
      }
    }
    panel.addEventListener('close', () => {
      if (compact.matches) {
        wrap.scrollIntoView({block:'nearest'});
        selected()?.focus({preventScroll:true});
      }
    });
    const zoom = document.createElement('div');
    zoom.className = 'zoom';
    zoom.innerHTML = '<button aria-label="הגדלה">+</button><button aria-label="הקטנה">−</button><button aria-label="100% — גודל מקורי">100%</button>';
    wrap.after(zoom);
    let scale = 1;
    const [plus,minus,reset] = zoom.children;
    function resize(value) {
      scale = Math.min(1.6, Math.max(.4, value));
      tree.style.zoom = scale;
      reset.textContent = Math.round(scale * 100) + '%';
      reset.setAttribute('aria-label', reset.textContent + ' — חזרה לגודל המקורי');
      plus.disabled = scale >= 1.6;
      minus.disabled = scale <= .4;
      center('instant');
    }
    plus.onclick = () => resize(scale + .2);
    minus.onclick = () => resize(scale - .2);
    reset.onclick = () => resize(1);
    return reveal;
  }

  document.addEventListener('DOMContentLoaded', () => {
    const view = document.querySelector('#wrap, #view, #scroll');
    enableDrag(view);
    expandControl(view);
    const legend = document.querySelector('.legend');
    if (legend) {
      document.addEventListener('click', e => {
        if (!legend.contains(e.target)) legend.open = false;
      });
      legend.addEventListener('keydown', e => {
        if (e.key === 'Escape') legend.open = false;
      });
    }
    view.setAttribute('tabindex','0');
    view.setAttribute('aria-label','עץ המשפחה. אפשר לגרור את העץ או לגלול בו.');
  });
  return {search, explorer};
})();
