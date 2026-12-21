import { createRenderer, makeModel } from './models.js';

const motion = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (value, limit) => Math.min(limit, Math.max(-limit, value));

export function start() {
  const renderer = createRenderer();
  const models = new Map();
  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting && !models.has(target)) {
        try {
          models.set(target, setup(target, renderer));
        } catch {
          observer.unobserve(target);
          continue;
        }
      }
      models.get(target)?.activate(isIntersecting);
    }
  });
  for (const holder of document.querySelectorAll('.model')) observer.observe(holder);

  let scheduled = false;
  function onScroll() {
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
  const rocket = name === 'rocket';
  const draw = makeModel(renderer, name);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const aspect = rocket ? 1 : hero ? .8 : 756 / 1320;
  const track = rocket && holder.closest('.flight');
  const path = rocket && track.querySelector('path');
  const phases = rocket && document.querySelectorAll('.phases li');
  const pathLength = rocket && path.getTotalLength();
  let stage = -1;
  let visible = false, frame = 0, idle = 0, reset = 0;
  let dragging = null, greeting = 0, typing = 0;
  const pose = { x: 0, y: 0, action: 0, yaw: 0, pitch: 0, progress: 0 };
  const target = { ...pose };

  function requestFrame() {
    if (!frame && visible) frame = requestAnimationFrame(render);
  }

  function render(now) {
    frame = 0;
    if (!visible) return;
    const reduced = motion.matches;
    let moving = false;
    for (const key in target) {
      const diff = target[key] - pose[key];
      if (reduced || Math.abs(diff) < .001) pose[key] = target[key];
      else {
        pose[key] += diff * .2;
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
    if (rocket) fly(progress);
    const angle = rocket ? .62 * Math.sin(progress * Math.PI * 2) : yaw + progress * offset;
    draw(ctx, angle, pitch, pose, progress);
    if (moving) requestFrame();
  }

  function resize() {
    const ratio = Math.min(2, Math.max(1.45, devicePixelRatio));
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
  function fly(t) {
    // Follow the SVG curve, with space for the nose and tail at each end.
    const pathInset = holder.offsetWidth / (2 * track.clientWidth);
    const point = path.getPointAtLength(pathLength * (pathInset + t * (1 - 2 * pathInset)));
    const x = point.x / 10;
    const y = point.y / 115 * 100 - 50;
    holder.style.transform = 'translate(calc(' + x + 'cqw - 50%), ' + y + '%)';
    const active = Math.min(2, Math.floor(t * 3));
    if (active !== stage) {
      phases.forEach((item, i) => item.classList.toggle('active', i === active));
      stage = active;
    }
  }
  function scroll() {
    if (!visible || dragging) return;
    const rect = (track || holder).getBoundingClientRect();
    const centre = rect.top + rect.height / 2;
    let next;
    if (motion.matches) next = 0;
    else if (rocket) next = Math.max(0, Math.min(1, (.91 - centre / innerHeight) / .73));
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
      if (!rocket && !dragging) restore();
    }
    if (show) {
      resize();
      scroll();
      requestFrame();
    }
    scheduleIdle();
  }

  resize();
  draw(ctx);
  holder.prepend(canvas);
  holder.classList.add('ready');
  new ResizeObserver(() => {
    if (rocket) fly(pose.progress);
    if (visible) resize();
  }).observe(track || holder);
  motion.addEventListener('change', () => activate(visible));
  const controller = { activate, scroll };
  if (rocket) {
    canvas.setAttribute('aria-hidden', 'true');
    return controller;
  }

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
