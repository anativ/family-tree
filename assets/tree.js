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
      if (!input.closest('dialog')) get('family').scrollIntoView({block: 'start'});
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

  document.addEventListener('DOMContentLoaded', () => {
    const view = get('wrap');
    enableDrag(view);
    view.setAttribute('tabindex','0');
    view.setAttribute('aria-label','עץ המשפחה. אפשר לגרור, לגלול, או לשנות גודל עם הכפתורים למטה.');
  });
  return {search};
})();
