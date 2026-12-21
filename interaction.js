import { createRenderer, makeModel } from './models.js';

const motion = matchMedia('(prefers-reduced-motion: reduce)');
const compact = matchMedia('(max-width: 740px), (pointer: coarse)');
const clamp = (value, limit) => Math.min(limit, Math.max(-limit, value));

let scrolling = false;

export function start() {
  const renderer = createRenderer();
  const models = new Map();
  const onScreen = new Set();
  function activate(holder) {
    if (!models.has(holder)) {
      try {
        models.set(holder, setup(holder, renderer));
      } catch {
        observer.unobserve(holder);
        onScreen.delete(holder);
        return;
      }
    }
    models.get(holder).activate(true);
  }
  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) {
        onScreen.add(target);
        if (!scrolling || models.has(target)) activate(target);
      } else {
        onScreen.delete(target);
        models.get(target)?.activate(false);
      }
    }
  });
  for (const holder of document.querySelectorAll('[data-model]')) observer.observe(holder);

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
    if (compact.matches) {
      // Leave each last frame in place during a swipe, including a running sketch.
      // New scenes keep their posters until scrolling ends.
      scrolling = true;
      clearTimeout(settle);
      settle = setTimeout(resume, 145);
      return;
    }
    if (scheduled || motion.matches) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      for (const model of models.values()) model.scroll();
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  renderer.domElement.addEventListener('webglcontextlost', () => {
    clearTimeout(settle);
    onScreen.clear();
    observer.disconnect();
    for (const [holder, update] of models) {
      update.activate(false);
      holder.classList.remove('ready');
      holder.dispatchEvent(new Event('poster'));
      holder.querySelector('canvas')?.remove();
    }
  });
}

function setup(holder, renderer) {
  const name = holder.dataset.model;
  const hero = name === 'developer';
  const draw = makeModel(renderer, name);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const aspect = hero ? .8 : 756 / 1320;
  let previous = 0;
  let visible = false, frame = 0, idle = 0, reset = 0;
  let dragging = null, greeting = 0, typing = 0;
  const pose = { x: 0, y: 0, action: 0, yaw: 0, pitch: 0, progress: 0 };
  const target = { ...pose };

  function requestFrame() {
    if (!frame && visible) frame = requestAnimationFrame(render);
  }

  function render(now) {
    frame = 0;
    if (!visible || scrolling) return;
    const reduced = motion.matches;
    const dt = Math.max(1, Math.min(45, now - previous));
    const blend = 1 - Math.exp(-dt / 73);
    previous = now;
    let moving = false;
    for (const key in target) {
      const diff = target[key] - pose[key];
      if (reduced || Math.abs(diff) < .001) pose[key] = target[key];
      else {
        pose[key] += diff * blend;
        moving = true;
      }
    }

    if (hero) {
      const t = now - greeting;
      const typingTime = now - typing;
      // Ease the arm up, wave at the wrist and lower it back to the keys.
      const lift = Math.max(0, Math.min(t / 360, (1700 - t) / 420, 1));
      pose.wave = greeting ? (reduced ? 1 : lift * lift * (3 - 2 * lift)) : 0;
      pose.swing = reduced ? 0 : Math.sin(t * .014);
      pose.blink = typing && typingTime < 145;
      const busy = typing && typingTime < 1040 && !greeting;
      pose.type = busy ? Math.sin(typingTime * .021) : 0;
      moving ||= !reduced && (busy || greeting && t < 1700);
    }
    if (name === 'editor') {
      pose.time = reduced ? 0 : now * .001;
      moving ||= !reduced && target.action > 0;
    }

    const { progress, yaw, pitch } = pose;
    const offset = hero ? -.39 : name === 'editor' ? -.27 : .28;
    const angle = yaw + progress * offset;
    draw(ctx, angle, pitch, pose, progress);
    if (!holder.classList.contains('ready')) holder.classList.add('ready');
    if (moving) requestFrame();
  }

  function resize() {
    const ratio = compact.matches ? Math.min(1.5, devicePixelRatio) : Math.min(2, Math.max(1.45, devicePixelRatio));
    const width = Math.min(1400, Math.round(holder.clientWidth * ratio));
    if (width === canvas.width) return;
    canvas.width = width;
    canvas.height = Math.round(width * aspect);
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
    if (compact.matches) {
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

  function scheduleIdle() {
    clearTimeout(idle);
    if (!hero || motion.matches || !visible) return;
    idle = setTimeout(() => {
      if (!dragging && !greeting) {
        typing = performance.now();
        requestFrame();
      }
      scheduleIdle();
    }, 4300 + Math.random() * 2300);
  }

  function activate(show) {
    visible = show;
    if (!show || motion.matches) {
      typing = 0;
      target.x = target.y = 0;
      if (!dragging) restore();
    }
    if (show) {
      resize();
      scroll();
      requestFrame();
    }
    scheduleIdle();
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

  const labels = { developer: 'developer', campus: 'campus', editor: 'code editor' };
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'slider');
  canvas.setAttribute('aria-label', 'Rotate the 3D ' + labels[name]);
  canvas.setAttribute('aria-valuemin', '-90');
  canvas.setAttribute('aria-valuemax', '90');
  canvas.setAttribute('aria-valuenow', '0');
  canvas.setAttribute('aria-valuetext', 'Default view. Drag or use the arrow keys to rotate. Home resets the view.');

  function rotate(degrees) {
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
      typing = 0;
      target.x = target.y = 0;
    } else target.action = Number(active);
    restore();
  }
  holder.addEventListener('scenechange', action);
  if (holder.classList.contains('active')) action();

  function trigger() {
    holder.parentElement.querySelector('[data-action]').click();
  }
  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    clearTimeout(reset);
    canvas.setPointerCapture(event.pointerId);
    dragging = { x: event.clientX, y: event.clientY, start: +canvas.getAttribute('aria-valuenow'), moved: false };
  });
  canvas.addEventListener('pointermove', event => {
    if (!event.isPrimary) return;
    if (dragging) {
      const dx = dragging.x - event.clientX;
      if (Math.hypot(dx, dragging.y - event.clientY) > 6) dragging.moved = true;
      if (dragging.moved) rotate(dragging.start + 210 * dx / holder.clientWidth);
    } else if (!motion.matches && event.pointerType !== 'touch' && !+canvas.getAttribute('aria-valuenow')) {
      const rect = holder.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - .5;
      const y = (event.clientY - rect.top) / rect.height - .5;
      if (hero) {
        if (greeting) return;
        target.x = clamp(x * 2.5, 1);
        target.y = clamp(-y * 1.9, 1);
        requestFrame();
      } else turn(x * .73, y * .19);
    }
  });
  canvas.addEventListener('pointerup', event => {
    if (dragging && !dragging.moved && event.isPrimary) trigger();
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
    else if (event.key === 'Home' || event.key === 'Escape') restore();
    else if (event.key === 'End') rotate(90);
    else if (event.key === 'Enter' || event.key === ' ') trigger();
    else return;
    event.preventDefault();
  });
  canvas.addEventListener('blur', restore);
  return controller;
}
