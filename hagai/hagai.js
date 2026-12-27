(() => {
  const $ = id => document.getElementById(id);
  const show = document.querySelector('.show'), stage = document.querySelector('.stage');
  const slides = [...stage.querySelectorAll('.slide')];
  let at = 0;
  function go(to) {
    at = Math.max(0, Math.min(slides.length - 1, to));
    slides.forEach((slide, i) => { slide.hidden = i !== at; });
    $('place').textContent = `${at + 1} מתוך ${slides.length}`;
    $('back').disabled = at === 0;
    $('next').disabled = at === slides.length - 1;
    $('notes').textContent = slides[at].querySelector('aside').textContent;
  }
  new ResizeObserver(() => {
    const scale = stage.clientWidth / 1920;
    for (const slide of slides) slide.style.transform = `scale(${scale})`;
  }).observe(stage);
  $('back').onclick = () => go(at - 1);
  $('next').onclick = () => go(at + 1);
  $('more').onclick = () => {
    $('notes').hidden = !$('notes').hidden;
    $('more').setAttribute('aria-expanded', !$('notes').hidden);
  };
  // Hebrew reads right to left, so the left arrow moves forward.
  show.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'PageDown') go(at + 1);
    else if (e.key === 'ArrowRight' || e.key === 'PageUp') go(at - 1);
    else return;
    e.preventDefault();
  });
  let from = null;
  stage.addEventListener('pointerdown', e => { from = [e.clientX, e.clientY]; show.focus({preventScroll: true}); });
  stage.addEventListener('pointerup', e => {
    if (!from) return;
    const x = e.clientX - from[0], y = e.clientY - from[1];
    if (Math.abs(x) > 45 && Math.abs(x) > Math.abs(y) * 1.5) go(at + (x > 0 ? 1 : -1));
    from = null;
  });
  stage.addEventListener('pointercancel', () => { from = null; });
  if (document.fullscreenEnabled) {
    $('full').hidden = false;
    $('full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : show.requestFullscreen();
    document.addEventListener('fullscreenchange', () => {
      $('full').textContent = document.fullscreenElement ? 'יציאה ממסך מלא' : 'מסך מלא';
      if (document.fullscreenElement) show.focus();
    });
  }
  go(0);
})();
