// Short sequences from the same developer rig as the live scene. The desk
// is painted once. Only the rectangle around the head and arms changes.
(() => {
  const root = document.documentElement;
  const art = document.querySelector('.art');
  const model = art.querySelector('.model');
  const poster = model.querySelector('img');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const sheet = new Image();
  const canvas = document.createElement('canvas');
  canvas.className = 'poses';
  canvas.setAttribute('aria-hidden', 'true');
  sheet.decoding = 'async';
  sheet.fetchPriority = 'low';
  const connection = navigator.connection || {};
  const onDemand = connection.saveData || /^(slow-)?2g$/.test(connection.effectiveType);
  const blink = [1, 2, 1, 0];
  const typing = [3, 4, 5, 6, 7, 6, 5, 7, 6, 5, 4, 3, 0];
  const wave = [8, 9, 10, 11, 14, 15, 16, 15, 14, 13, 12, 13, 14,
    15, 16, 15, 14, 13, 12, 13, 14, 11, 10, 9, 8, 0];
  const looks = [17, 18, 19, 0, 20, 21, 22];
  let visible = false, scrolling = false, ready = false, requested = false;
  let pendingWink = false;
  let ctx, timer, settle, drag, suppressClick = false, last = -1, idleIndex = 0;
  const enabled = () => root.dataset.effects === 'lite' && !reduced.matches &&
    !art.classList.contains('screen-open') && !document.hidden && visible;

  function paint(pose) {
    if (pose === last || !ctx || scrolling || !enabled()) return;
    // The two pointing poses reach farther to the left. Restore that strip
    // from the desk when the arm comes back down.
    if (last >= 26 && pose < 26) {
      ctx.clearRect(0, 0, 176, 236);
      ctx.drawImage(poster, 0, 0, poster.naturalWidth*176/500, poster.naturalHeight*236/400,
        0, 0, 176, 236);
    }
    const x = pose < 26 ? 176 : 72;
    const sx = pose < 26 ? pose%6 * 176 : 352 + (pose-26)*280;
    const width = 352 - x;
    ctx.clearRect(x, 0, width, 236);
    ctx.drawImage(sheet, sx, Math.floor(pose/6)*236, width, 236, x, 0, width, 236);
    last = pose;
  }

  function idle() {
    // Sleep between gestures. There is no permanent animation loop.
    timer = setTimeout(() => {
      if (idleIndex++ % 2) play(blink, 64);
      else play(typing, 135);
    }, idleIndex ? 1900 : 450);
  }
  function play(frames, interval) {
    clearTimeout(timer);
    const start = performance.now();
    let index = 0;
    function step() {
      if (!ctx || !enabled() || scrolling) return;
      // Skip missed poses on busy phones instead of stretching a short
      // gesture over several seconds or drawing a burst of catch-up frames.
      const elapsed = Math.floor((performance.now() - start) / interval);
      index = Math.min(frames.length - 1, Math.max(index, elapsed));
      paint(frames[index++]);
      if (index < frames.length) timer = setTimeout(step, interval);
      else idle();
    }
    step();
  }

  function sync() {
    clearTimeout(timer);
    if (!enabled()) {
      clearTimeout(settle);
      scrolling = pendingWink = false;
      if (ctx) {
        model.classList.remove('gesturing');
        canvas.remove();
        canvas.width = 0;
        ctx = drag = null;
        last = -1;
      }
      return;
    }
    if (scrolling || !poster.complete || !poster.naturalWidth) return;
    if (!sheet.src && (!onDemand || requested)) sheet.src = 'assets/gestures.webp';
    if (!ready) return;
    if (!ctx) {
      // A tap made before the sheet arrives already has a still wave.
      // Wait for the desk image before caching the background.
      if (!/\/developer(-lite)?\.webp$/.test(poster.currentSrc || poster.src)) return;
      canvas.width = 500;
      canvas.height = 400;
      ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(poster, 0, 0, 500, 400);
      model.append(canvas);
      model.classList.add('gesturing');
    }
    if (pendingWink) {
      pendingWink = false;
      play([23, 24, 25, 25, 24, 23, 0], 84);
    } else if (model.classList.contains('active')) play(wave, 64);
    else {
      paint(0);
      idle();
    }
  }
  sheet.addEventListener('load', async () => {
    if (sheet.decode) await sheet.decode().catch(() => {});
    ready = !!sheet.naturalWidth;
    sync();
  });
  poster.addEventListener('load', sync);
  model.addEventListener('scenechange', () => {
    if (model.classList.contains('active')) {
      pendingWink = false;
      requested = true;
      sync();
    }
  });
  model.addEventListener('screenchange', () => {
    if (art.classList.contains('screen-open')) sync();
  });
  document.querySelector('.theme').addEventListener('click', () => {
    if (ctx && !drag) {
      pendingWink = true;
      sync();
    }
  });
  const projects = document.querySelector('.actions .primary');
  function point() {
    if (ctx && !drag && !model.classList.contains('active')) play([26, 27, 27, 27, 27, 26, 0], 130);
  }
  projects.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') point(); });
  projects.addEventListener('focus', point);

  // Follow horizontal drags in seven steps. Do not capture a vertical swipe
  // or interfere with the browser's scrolling and pinch zoom.
  poster.addEventListener('pointerdown', event => {
    suppressClick = false;
    if (!event.isPrimary || !enabled()) return;
    if (ctx) drag = { x: event.clientX, y: event.clientY, step: poster.clientWidth/15 };
  });
  poster.addEventListener('pointermove', event => {
    if (!event.isPrimary || !drag || !ctx || scrolling) return;
    const dx = event.clientX-drag.x, dy = event.clientY-drag.y;
    if (!suppressClick && Math.max(Math.abs(dx), Math.abs(dy)) < 8) return;
    if (!suppressClick && Math.abs(dy) > Math.abs(dx)) {
      drag = null;
      return;
    }
    suppressClick = true;
    clearTimeout(timer);
    paint(looks[Math.max(0, Math.min(6, 3 + Math.round(dx/drag.step)))]);
  });
  function release() {
    if (drag && suppressClick && ctx) {
      const index = looks.indexOf(last);
      if (index >= 0) play(index < 3 ? looks.slice(index, 4) : looks.slice(3, index+1).reverse(), 100);
    }
    drag = null;
  }
  for (const event of ['pointercancel', 'pointerup', 'pointerleave']) poster.addEventListener(event, release);
  poster.addEventListener('click', event => {
    if (suppressClick) event.stopImmediatePropagation();
    suppressClick = false;
  }, true);

  function observe() {
    const rect = poster.getBoundingClientRect();
    visible = rect.bottom > 0 && rect.top < innerHeight;
    sync();
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }, { rootMargin: '-56px 0px 0px' }).observe(poster);
  } else {
    observe();
    window.addEventListener('resize', observe);
  }
  window.addEventListener('scroll', () => {
    if (root.dataset.effects !== 'lite' || reduced.matches) return;
    if (!visible && 'IntersectionObserver' in window) return;
    clearTimeout(timer);
    clearTimeout(settle);
    scrolling = true;
    drag = null;
    settle = setTimeout(() => {
      scrolling = false;
      if ('IntersectionObserver' in window) sync();
      else observe();
    }, 160);
  }, { passive: true });
  document.addEventListener('visibilitychange', sync);
  document.addEventListener('effectschange', sync);
  if (reduced.addEventListener) reduced.addEventListener('change', sync);
  else reduced.addListener(sync);
})();
