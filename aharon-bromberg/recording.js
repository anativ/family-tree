// הנגן: התמליל מסמן את המשפט שמתנגן וגולל אחריו, והדרך היא ציר הזמן.
// קישור לרגע מסוים: index.html#t=שניות
(() => {
  const audio = document.querySelector('audio');
  const root = document.documentElement;
  const player = document.querySelector('.player');
  const playButton = player.querySelector('.play');
  const speedButton = player.querySelector('.speed');
  const current = player.querySelector('.current');
  const now = player.querySelector('.now');
  const route = player.querySelector('.route');
  const fill = route.querySelector('.fill');
  const head = route.querySelector('.head');
  const stops = [...route.querySelectorAll('.stop')];
  const segs = [...document.querySelectorAll('.seg')];
  const chapters = [...document.querySelectorAll('.chapter')];
  const resume = document.querySelector('.resume');
  const segStarts = segs.map(s => +s.dataset.t);
  const chapterStarts = chapters.map(c => +c.dataset.t);
  const stopStarts = stops.map(s => +s.dataset.seek);
  const DURATION = +route.getAttribute('aria-valuemax');
  const speeds = [1, 1.25, 1.5, 0.75];

  const fmt = s => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  // The last index whose start time is at or before t.
  const lastAt = (starts, t) => {
    let lo = 0, hi = starts.length - 1, found = -1;
    while (lo <= hi) { const mid = (lo + hi) >> 1; if (starts[mid] <= t + .05) { found = mid; lo = mid + 1; } else hi = mid - 1; }
    return found;
  };
  const duration = () => (isFinite(audio.duration) && audio.duration > 0 ? audio.duration : DURATION);

  let follow = true, active = -1, activeChapter = -1, activeStop = -1;

  function seek(t, play = true) {
    audio.currentTime = Math.min(Math.max(t, 0), duration() - .1);
    render();
    if (play) audio.play();
  }

  function render() {
    const t = audio.currentTime, part = Math.min(1, t / duration());
    fill.style.width = part * 100 + '%';
    head.style.insetInlineStart = part * 100 + '%';
    current.textContent = fmt(t);
    route.setAttribute('aria-valuenow', Math.floor(t));
    route.setAttribute('aria-valuetext', fmt(t));

    const c = lastAt(chapterStarts, t);
    if (c !== activeChapter) {
      activeChapter = c;
      now.textContent = c >= 0 ? chapters[c].querySelector('h2 .title').textContent : '';
    }
    const s = lastAt(stopStarts, t);
    if (s !== activeStop) {
      activeStop = s;
      stops.forEach((stop, i) => { stop.classList.toggle('passed', i <= s); stop.classList.toggle('current', i === s); });
    }
    const i = lastAt(segStarts, t);
    if (i !== active) {
      if (active >= 0) segs[active].classList.remove('on');
      active = i;
      if (i >= 0) {
        segs[i].classList.add('on');
        if (follow && !audio.paused) keepInView(segs[i]);
      }
    }
  }

  function keepInView(el) {
    const box = el.getBoundingClientRect(), top = player.getBoundingClientRect().bottom, height = innerHeight;
    if (box.top < top + 40 || box.bottom > height * .72) {
      const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
      scrollTo({ top: scrollY + box.top - (top + (height - top) * .3), behavior: smooth ? 'smooth' : 'auto' });
    }
  }

  // Scrolling away while it plays stops the follow, until "back to the playing line".
  function stopFollowing() {
    if (audio.paused || !follow) return;
    follow = false;
    resume.hidden = false;
  }
  function followAgain() { follow = true; resume.hidden = true; }
  ['wheel', 'touchmove'].forEach(type => addEventListener(type, stopFollowing, { passive: true }));
  addEventListener('keydown', e => {
    if (['PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown'].includes(e.key) && e.target === document.body) stopFollowing();
  });
  resume.addEventListener('click', () => { followAgain(); if (active >= 0) keepInView(segs[active]); });

  playButton.addEventListener('click', () => (audio.paused ? audio.play() : audio.pause()));
  player.querySelector('.back').addEventListener('click', () => seek(audio.currentTime - 15, !audio.paused));
  speedButton.addEventListener('click', () => {
    const next = speeds[(speeds.indexOf(audio.playbackRate) + 1) % speeds.length];
    audio.playbackRate = next;
    speedButton.textContent = next + '×';
  });
  audio.addEventListener('play', () => {
    root.classList.add('is-playing');
    playButton.setAttribute('aria-label', 'השהיה');
    followAgain();
    if (active >= 0) keepInView(segs[active]);
    tick();
  });
  audio.addEventListener('pause', () => { root.classList.remove('is-playing'); playButton.setAttribute('aria-label', 'ניגון'); });
  audio.addEventListener('timeupdate', render);
  function tick() { render(); if (!audio.paused) requestAnimationFrame(tick); }

  document.addEventListener('click', e => {
    const target = e.target.closest('[data-seek]');
    if (target) { seek(+target.dataset.seek); followAgain(); return; }
    const seg = e.target.closest('.seg');
    if (seg && !getSelection().toString()) { seek(+seg.dataset.t); followAgain(); }
  });

  // Dragging along the route. Time runs right to left.
  const partAt = x => { const box = route.getBoundingClientRect(); return Math.min(1, Math.max(0, (box.right - x) / box.width)); };
  let dragging = false;
  route.addEventListener('pointerdown', e => {
    if (e.target.closest('.stop')) return;
    dragging = true;
    route.setPointerCapture(e.pointerId);
    audio.currentTime = partAt(e.clientX) * duration();
    render();
  });
  route.addEventListener('pointermove', e => { if (dragging) { audio.currentTime = partAt(e.clientX) * duration(); render(); } });
  route.addEventListener('pointerup', () => {
    if (!dragging) return;
    dragging = false;
    followAgain();
    if (audio.paused) audio.play();
  });
  route.addEventListener('keydown', e => {
    const step = { ArrowLeft: 5, ArrowRight: -5, PageDown: 60, PageUp: -60 }[e.key];
    if (step) { e.preventDefault(); seek(audio.currentTime + step, !audio.paused); }
    if (e.key === 'Home') { e.preventDefault(); seek(0, !audio.paused); }
  });
  document.addEventListener('keydown', e => {
    if (e.key === ' ' && (e.target === document.body || e.target === route)) {
      e.preventDefault();
      audio.paused ? audio.play() : audio.pause();
    }
  });

  if (location.hash.startsWith('#t=')) {
    const t = +location.hash.slice(3);
    if (t >= 0) audio.addEventListener('loadedmetadata', () => seek(t, false), { once: true });
  }
  render();
})();
