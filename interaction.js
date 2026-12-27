import { createGraphics } from './graphics.js';
import { projectMotion } from './project-motion.js';
import { createMotion } from './hero-motion.js';

const motion = matchMedia('(prefers-reduced-motion: reduce)');
const compact = matchMedia('(max-width: 740px), (pointer: coarse)');
const economy = navigator.deviceMemory <= 4 || navigator.hardwareConcurrency <= 4 ||
  navigator.connection?.saveData === true;
const clamp = (value, limit) => Math.min(limit, Math.max(-limit, value));

let scrolling = false;
let lastDraw = -1;
const waiting = new Set();

export function start(useLite) {
  let renderer;
  const renderFrame = (...args) => renderer?.(...args);
  const models = new Map();
  const onScreen = new Set();
  const dialog = document.querySelector('.project-dialog');
  function syncVisibility() {
    for (const holder of onScreen) {
      if (!renderer || dialog.open || document.hidden) models.get(holder)?.activate(false);
      else activate(holder);
    }
  }
  document.addEventListener('projectdialog', syncVisibility);
  document.addEventListener('visibilitychange', syncVisibility);
  // Build at most one new project between paints. Recheck visibility when
  // the browser has time so a quick jump past Projects does no model work.
  let pending = false;
  function prepareProject() {
    if (!renderer || pending || scrolling || document.hidden || dialog.open) return;
    const holder = [...onScreen].find(el => !models.has(el) && !el.hidden && el.dataset.model !== 'developer');
    if (!holder) return;
    pending = true;
    function prepare() {
      if (!scrolling && onScreen.has(holder)) mount(holder);
      requestAnimationFrame(() => {
        pending = false;
        prepareProject();
      });
    }
    if (window.requestIdleCallback) window.requestIdleCallback(prepare, { timeout: 170 });
    else requestAnimationFrame(prepare);
  }
  function activate(holder) {
    if (!models.has(holder) && holder.dataset.model !== 'developer') prepareProject();
    else mount(holder);
  }
  function mount(holder) {
    if (!renderer || dialog.open || document.hidden || holder.hidden) return;
    if (!models.has(holder)) {
      try {
        models.set(holder, setup(holder, renderFrame, useLite));
      } catch {
        observer.unobserve(holder.querySelector('img'));
        onScreen.delete(holder);
        return;
      }
    }
    models.get(holder).activate(true);
  }
  const observer = new IntersectionObserver(entries => {
    for (const { target: poster, intersectionRatio } of entries) {
      const target = poster.closest('[data-model]');
      if (intersectionRatio >= .06) {
        onScreen.add(target);
        if (!scrolling || models.has(target)) activate(target);
      } else {
        onScreen.delete(target);
        models.get(target)?.activate(false);
      }
    }
  }, { rootMargin: '-56px 0px 0px', threshold: .06 });
  // Posters occupy the exact scene bounds, excluding the row of buttons.
  for (const poster of document.querySelectorAll('[data-model] img')) observer.observe(poster);

  let scheduled = false;
  let settle;
  function resume() {
    scrolling = false;
    for (const holder of onScreen) {
      const model = models.get(holder);
      if (model) model.requestFrame();
      else activate(holder);
    }
  }
  function onScroll() {
    if (!renderer || motion.matches) return;
    if (compact.matches || economy) {
      // Leave the last rendered frame in place during a swipe.
      // New scenes keep their posters until scrolling ends.
      scrolling = true;
      clearTimeout(settle);
      settle = setTimeout(resume, 145);
      return;
    }
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      for (const model of models.values()) model.scroll();
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  motion.addEventListener('change', () => {
    clearTimeout(settle);
    if (scrolling) resume();
  });
  function setLive(enabled) {
    if (enabled) {
      renderer ??= createGraphics(compact.matches || economy, economy, useLite);
      if (document.querySelector('.toolbar').classList.contains('scrolling')) onScroll();
      syncVisibility();
      return;
    }
    clearTimeout(settle);
    scrolling = false;
    for (const [holder, update] of models) {
      update.activate(false);
      holder.classList.remove('ready');
      holder.dispatchEvent(new Event('poster'));
      holder.querySelector('canvas').width = 0;
    }
    renderer?.dispose();
    renderer = null;
  }
  setLive(true);
  return setLive;
}

function setup(holder, renderer, useLite) {
  const name = holder.dataset.model;
  const hero = name === 'developer';
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  const mobile = () => compact.matches || economy;
  const aspect = hero ? .8 : 756 / 1320;
  let previous = 0, nextFrame = 0;
  let slowFrames = 0, mobileRatio = economy ? 1.15 : 1.5, pendingWidth = 0;
  let drawing = false, refresh = false, stalls = 0;
  let visible = false, frame = 0, reset = 0;
  let dragging = null, greeting = 0, reaction = -Infinity;
  const animate = hero && createMotion();
  const screenButton = hero && holder.parentElement.querySelector('.screen-view');
  const pose = { x: 0, y: 0, action: 0, yaw: 0, pitch: 0, progress: 0 };
  if (hero) {
    pose.point = 0;
    pose.screen = Number(holder.parentElement.classList.contains('screen-open'));
    pose.night = Number(document.documentElement.dataset.theme === 'dark');
  }
  const target = { ...pose };
  const project = !hero && projectMotion(holder, pose, motion);

  function wanted() {
    return visible && !scrolling && !document.hidden && !holder.hidden;
  }

  function requestFrame() {
    if (!wanted() || frame) return;
    if (drawing) refresh = true;
    else frame = requestAnimationFrame(render);
  }

  async function render(now) {
    frame = 0;
    if (!wanted()) {
      waiting.delete(render);
      return;
    }
    const reduced = motion.matches;
    const elapsed = previous ? now - previous : 0;
    if (!reduced) {
      // Cap idle GPU work. Keep the full refresh rate for drags on desktop.
      const acting = dragging || (project && (project.approaching || pose.action !== target.action)) ||
        greeting || now-reaction < 1000 || pose.type > 0 ||
        pose.stretch > 0 || pose.grip > 0 || pose.point !== target.point ||
        pose.screen !== target.screen || pose.yaw !== target.yaw || pose.x !== target.x || pose.y !== target.y;
      const fps = economy ? (acting ? 24 : 15) :
        compact.matches ? (acting ? 30 : 20) : (acting ? 60 : hero ? 30 : 24);
      if (previous && now < nextFrame - 1.5) {
        requestFrame();
        return;
      }
      // On touchscreens stagger simultaneous draws. Retain the order of
      // waiting scenes so even a slow device gives every visible card a turn.
      if (mobile()) {
        waiting.add(render);
        if (lastDraw === now || waiting.values().next().value !== render) {
          requestFrame();
          return;
        }
        waiting.delete(render);
      }
      // Carry a small scheduling delay across refresh intervals on 60/90/120 Hz displays.
      nextFrame = Math.max(now - 7, Math.min(now, nextFrame)) + 1000/fps;
    }
    // Some high-DPI devices cannot sustain the frame budget. Lower the
    // render resolution only after repeated misses, never on a single hitch.
    if (mobile() && !reduced && mobileRatio > 1 && elapsed < 220) {
      slowFrames = elapsed > (economy ? 85 : 61) ? slowFrames + 1 : Math.max(0, slowFrames - 1);
      if (slowFrames >= 5) {
        mobileRatio = Math.max(1, mobileRatio - .25);
        slowFrames = 0;
        resize();
      }
    }
    const dt = Math.max(1, Math.min(hero ? 66 : 88, elapsed));
    const blend = 1 - Math.exp(-dt / 73);
    previous = now;
    for (const key in target) {
      const diff = target[key] - pose[key];
      if (reduced || Math.abs(diff) < .001) pose[key] = target[key];
      else {
        if (key === 'screen') pose[key] += clamp(diff, dt/720);
        else if (key === 'action') pose[key] += clamp(diff, dt/1100);
        else pose[key] += diff * (key === 'point' ? 1 - Math.exp(-dt/118) : blend);
      }
    }

    if (hero) {
      const waveTime = greeting ? Math.max(0, (now - greeting)/1000) : -1;
      animate(pose, elapsed, waveTime, (now - reaction)/1000, reduced);
    } else project.step(dt/1000);

    const { progress, yaw, pitch } = pose;
    const offset = hero ? -.39 : .28;
    const angle = yaw + progress * offset;
    lastDraw = now;
    const width = pendingWidth, height = Math.round(width * aspect);
    let image;
    drawing = true;
    refresh = false;
    try {
      const started = performance.now();
      image = await renderer(name, [width, height, angle, pitch, pose, progress], wanted);
      if (!image || !wanted() || width !== pendingWidth || reduced !== motion.matches) return;
      if (refresh && !holder.classList.contains('ready')) return;
      // An older GPU can report generous CPU and memory limits. Time actual
      // draws after startup, ignoring idle intervals, swipes and hidden tabs.
      if (!reduced && previous && holder.classList.contains('ready')) {
        stalls = performance.now() - started > 110 ? stalls + 1 : Math.max(0, stalls - 1);
        if (stalls >= 5) {
          useLite();
          return;
        }
      }
      // Leave the last good frame in place across resizes and late worker replies.
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(image, 0, 0);
      if (!holder.classList.contains('ready')) {
        holder.classList.add('ready');
        previous = nextFrame = 0;
        if (hero && greeting) greeting = performance.now();
      }
      if (project) project.afterDraw();
    } catch {
      if (wanted()) useLite();
    } finally {
      image?.close?.();
      drawing = false;
      if (refresh || !motion.matches) requestFrame();
    }
  }

  function resize() {
    const ratio = mobile() ? Math.min(mobileRatio, devicePixelRatio) : Math.min(2, Math.max(1.45, devicePixelRatio));
    const max = economy ? 480 : hero ? (compact.matches ? 720 : 1040) : (compact.matches ? 680 : 980);
    const width = Math.min(max, Math.round(holder.clientWidth * ratio));
    if (!width || width === pendingWidth) return;
    pendingWidth = width;
    requestFrame();
  }
  function turn(horizontal, vertical = 0) {
    target.yaw = horizontal;
    target.pitch = vertical;
    requestFrame();
  }
  function scroll() {
    if (!visible || dragging) return;
    // Keep scrolling on the compositor on phones. A tap or drag still renders in 3D.
    if (mobile()) {
      if (target.progress) {
        target.progress = 0;
        requestFrame();
      }
      return;
    }
    const rect = holder.getBoundingClientRect();
    const centre = rect.top + rect.height / 2;
    let next;
    if (motion.matches) next = 0;
    else if (hero) next = Math.min(1, Math.max(0, -rect.top / rect.height));
    else next = clamp((.50 - centre / innerHeight) * 1.78, 1);
    if (next === target.progress) return;
    target.progress = next;
    requestFrame();
  }

  function activate(show) {
    waiting.delete(render);
    visible = show;
    stalls = 0;
    if (!show && project) project.cancelVisit();
    if (!show || motion.matches) {
      if (hero) {
        reaction = -Infinity;
        target.point = 0;
        target.night = Number(document.documentElement.dataset.theme === 'dark');
      }
      target.x = target.y = 0;
      if (!dragging) restore();
    }
    previous = nextFrame = 0;
    if (show) {
      resize();
      scroll();
      requestFrame();
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }

  resize();
  // First paint is scheduled by activate, so opening the page only renders each scene once.
  holder.prepend(canvas);
  new ResizeObserver(() => {
    if (visible) resize();
  }).observe(holder);
  motion.addEventListener('change', () => activate(visible));
  compact.addEventListener('change', () => activate(visible));
  const controller = { activate, scroll, requestFrame };

  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'slider');
  canvas.setAttribute('aria-label', 'Rotate the 3D ' + name);
  if (!hero) canvas.setAttribute('aria-description', 'Tap or press Enter to preview the student dashboard.');
  canvas.setAttribute('aria-valuemin', '-90');
  canvas.setAttribute('aria-valuemax', '90');
  canvas.setAttribute('aria-valuenow', '0');
  canvas.setAttribute('aria-valuetext', 'Default view. Drag or use the arrow keys to rotate. Home resets the view.');

  function rotate(degrees) {
    if (hero && target.screen) screenButton.click();
    clearTimeout(reset);
    holder.classList.add('used');
    const value = Math.round(clamp(degrees, 90));
    canvas.setAttribute('aria-valuenow', String(value));
    canvas.setAttribute('aria-valuetext', value + ' degrees');
    turn(value * Math.PI / 180);
  }
  function restore() {
    clearTimeout(reset);
    canvas.setAttribute('aria-valuenow', '0');
    canvas.setAttribute('aria-valuetext', 'Default view');
    turn(0);
  }
  function action() {
    const active = holder.classList.contains('active');
    if (hero) {
      greeting = active ? performance.now() : 0;
      target.point = target.x = target.y = 0;
    } else {
      target.action = Number(active);
      if (!holder.classList.contains('ready')) pose.action = target.action;
    }
    restore();
  }
  holder.addEventListener('scenechange', action);
  if (holder.classList.contains('active')) action();

  function trigger() {
    holder.parentElement.querySelector(name === 'campus' ? '.campus-visit' : '[data-action]').click();
  }
  if (hero) {
    const projects = document.querySelector('.actions a[href="#projects"]');
    const theme = document.querySelector('.theme');
    holder.addEventListener('screenchange', () => {
      target.screen = Number(holder.parentElement.classList.contains('screen-open'));
      if (!holder.classList.contains('ready')) pose.screen = target.screen;
      target.point = target.x = target.y = 0;
      restore();
    });
    theme.addEventListener('click', () => {
      target.night = Number(document.documentElement.dataset.theme === 'dark');
      if (visible && !motion.matches) reaction = performance.now();
      requestFrame();
    });
    let hovering = false;
    function point(event) {
      if (event?.type === 'pointerenter') hovering = event.pointerType !== 'touch';
      if (event?.type === 'pointerleave') hovering = false;
      if (motion.matches || dragging || greeting) return;
      const looking = hovering || projects.matches(CSS.supports('selector(:focus-visible)') ? ':focus-visible' : ':focus');
      if (looking) {
        if (target.screen) screenButton.click();
        restore();
        const art = holder.getBoundingClientRect();
        const button = projects.getBoundingClientRect();
        const dy = art.top + art.height*.35 - button.top - button.height/2;
        pose.slope = clamp(dy / Math.max(100, art.left - button.left), 1);
      }
      target.point = Number(looking);
      target.x = 0;
      target.y = looking ? pose.slope*.77 : 0;
      requestFrame();
    }
    for (const event of ['pointerenter', 'pointerleave', 'focus', 'blur']) {
      projects.addEventListener(event, point);
    }
    point();
  }
  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    clearTimeout(reset);
    canvas.setPointerCapture(event.pointerId);
    dragging = {
      x: event.clientX, y: event.clientY, start: +canvas.getAttribute('aria-valuenow'),
      moved: false, last: event.clientX, time: event.timeStamp, speed: 0, width: holder.clientWidth
    };
  });
  canvas.addEventListener('pointermove', event => {
    if (!event.isPrimary) return;
    if (dragging) {
      const dx = dragging.x - event.clientX;
      const dy = event.clientY - dragging.y;
      if (!dragging.moved && Math.hypot(dx, dy) > 6) {
        // Vertical touch movement belongs to native scrolling, even when
        // the finger starts on the model. Never treat that swipe as a tap.
        if (event.pointerType === 'touch' && Math.abs(dy) > Math.abs(dx)) {
          dragging = null;
          return;
        }
        dragging.moved = true;
      }
      if (dragging.moved) {
        const elapsed = event.timeStamp - dragging.time;
        if (!hero && elapsed > 0) {
          const velocity = (dragging.last - event.clientX)/Math.max(8, elapsed);
          dragging.speed = .46*dragging.speed + .54*velocity;
          dragging.last = event.clientX;
          dragging.time = event.timeStamp;
        }
        rotate(dragging.start + 210 * dx / dragging.width);
      }
    } else if (!motion.matches && event.pointerType !== 'touch' && !+canvas.getAttribute('aria-valuenow')) {
      const rect = holder.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - .5;
      const y = (event.clientY - rect.top) / rect.height - .5;
      if (hero) {
        if (greeting || target.screen) return;
        target.x = clamp(x * 2.5, 1);
        target.y = clamp(-y * 1.9, 1);
        requestFrame();
      } else turn(x * .73, y * .19);
    }
  });
  canvas.addEventListener('pointerup', event => {
    if (!dragging || !event.isPrimary) return;
    if (!dragging.moved) trigger();
    else if (!hero && !motion.matches && event.timeStamp-dragging.time < 85) {
      // Project a short glide from release speed and let the damped camera settle.
      const glide = clamp(210 * dragging.speed * 92 / dragging.width, 24);
      rotate(+canvas.getAttribute('aria-valuenow') + glide);
    }
  });
  canvas.addEventListener('pointercancel', () => {
    if (!dragging) return;
    dragging = null;
    restore();
  });
  canvas.addEventListener('lostpointercapture', event => {
    if (!dragging || !event.isPrimary) return;
    if (dragging.moved && !motion.matches) reset = setTimeout(restore, 1500);
    dragging = null;
  });
  canvas.addEventListener('pointerleave', () => {
    if (dragging || +canvas.getAttribute('aria-valuenow')) return;
    target.x = target.y = 0;
    turn(0);
  });
  canvas.addEventListener('keydown', event => {
    const delta = { ArrowLeft: -15, ArrowRight: 15, ArrowUp: 15, ArrowDown: -15 };
    if (event.key in delta) rotate(+canvas.getAttribute('aria-valuenow') + delta[event.key]);
    else if (event.key === 'Home' || event.key === 'Escape') {
      if (hero && target.screen) screenButton.click();
      restore();
    }
    else if (event.key === 'End') rotate(90);
    else if (event.key === 'Enter' || event.key === ' ') trigger();
    else return;
    event.preventDefault();
  });
  canvas.addEventListener('blur', restore);
  return controller;
}
