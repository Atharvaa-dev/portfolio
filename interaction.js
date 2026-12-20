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
      models.get(target)?.(isIntersecting);
    }
  });
  for (const holder of document.querySelectorAll('.model')) observer.observe(holder);
  renderer.domElement.addEventListener('webglcontextlost', () => {
    observer.disconnect();
    for (const [holder, update] of models) {
      update(false);
      holder.classList.remove('ready');
      holder.querySelector('canvas')?.remove();
    }
  });
}

function setup(holder, renderer) {
  const name = holder.dataset.model;
  const interactive = name === 'computer';
  const draw = makeModel(renderer, name);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const aspect = interactive ? .8 : 756 / 1320;
  let visible = false, frame = 0, blink = 0, reset = 0;
  let yaw = 0, pitch = 0, targetYaw = 0, targetPitch = 0, face = 0;
  let dragging = null;

  function render() {
    frame = 0;
    if (!visible) return;
    const blend = motion.matches ? 1 : .2;
    yaw += (targetYaw - yaw) * blend;
    pitch += (targetPitch - pitch) * blend;
    const moving = Math.abs(targetYaw - yaw) + Math.abs(targetPitch - pitch) > .001;
    if (!moving) { yaw = targetYaw; pitch = targetPitch; }
    draw(ctx, yaw, pitch, face);
    if (moving) requestFrame();
  }
  function requestFrame() {
    if (!frame && visible) frame = requestAnimationFrame(render);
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
    targetYaw = horizontal;
    targetPitch = vertical;
    requestFrame();
  }
  function scheduleBlink() {
    clearTimeout(blink);
    if (!interactive || motion.matches || !visible || dragging) return;
    blink = setTimeout(() => {
      face = 1;
      requestFrame();
      blink = setTimeout(() => {
        face = 0;
        requestFrame();
        scheduleBlink();
      }, 145);
    }, 4200 + Math.random() * 2700);
  }
  function activate(show) {
    visible = show;
    if (!show || motion.matches) {
      clearTimeout(blink);
      face = 0;
      if (!dragging && interactive) restore();
      else if (!interactive) turn(0);
    }
    if (show) {
      resize();
      requestFrame();
      scheduleBlink();
    }
  }
  resize();
  draw(ctx);
  holder.append(canvas);
  holder.classList.add('ready');
  new ResizeObserver(resize).observe(holder);
  motion.addEventListener('change', () => activate(visible));
  if (!interactive) {
    canvas.setAttribute('aria-hidden', 'true');
    holder.addEventListener('pointermove', event => {
      if (motion.matches || event.pointerType === 'touch') return;
      const r = holder.getBoundingClientRect();
      turn(((event.clientX - r.left) / r.width - .5) * .73, ((event.clientY - r.top) / r.height - .5) * .19);
    });
    holder.addEventListener('pointerleave', () => turn(0));
    return activate;
  }

  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'slider');
  canvas.setAttribute('aria-label', 'Rotate the smiling 3D computer');
  canvas.setAttribute('aria-valuemin', '-90');
  canvas.setAttribute('aria-valuemax', '90');
  canvas.setAttribute('aria-valuenow', '0');
  canvas.setAttribute('aria-valuetext', 'Front view. Drag or use the arrow keys to rotate. Home resets the view.');
  function rotate(degrees) {
    clearTimeout(blink);
    clearTimeout(reset);
    holder.classList.add('used');
    const value = Math.round(clamp(degrees, 90));
    canvas.setAttribute('aria-valuenow', String(value));
    canvas.setAttribute('aria-valuetext', value + ' degrees');
    face = 2;
    turn(value * Math.PI / 180);
  }
  function restore() {
    clearTimeout(reset);
    canvas.setAttribute('aria-valuenow', '0');
    canvas.setAttribute('aria-valuetext', 'Front view');
    face = 0;
    turn(0);
    scheduleBlink();
  }
  function release() {
    if (!dragging) return;
    dragging = null;
    if (motion.matches) {
      face = 0;
      requestFrame();
    } else {
      reset = setTimeout(restore, 1100);
    }
  }
  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    dragging = { x: event.clientX, start: +canvas.getAttribute('aria-valuenow') };
    rotate(dragging.start);
  });
  canvas.addEventListener('pointermove', event => {
    if (dragging && event.isPrimary) {
      rotate(dragging.start + 210 * (dragging.x - event.clientX) / holder.clientWidth);
    } else if (!motion.matches && event.pointerType === 'mouse' && !+canvas.getAttribute('aria-valuenow')) {
      const rect = holder.getBoundingClientRect();
      turn((.5 - (event.clientX - rect.left) / rect.width) * .32,
        (.5 - (event.clientY - rect.top) / rect.height) * .09);
    }
  });
  canvas.addEventListener('lostpointercapture', release);
  canvas.addEventListener('pointerleave', () => {
    if (!dragging && !+canvas.getAttribute('aria-valuenow')) turn(0);
  });
  canvas.addEventListener('keydown', event => {
    const delta = { ArrowLeft: -15, ArrowRight: 15, ArrowUp: 15, ArrowDown: -15 };
    if (event.key in delta) rotate(+canvas.getAttribute('aria-valuenow') + delta[event.key]);
    else if (event.key === 'Home' || event.key === 'Escape') restore();
    else if (event.key === 'End') rotate(90);
    else return;
    event.preventDefault();
  });
  canvas.addEventListener('blur', restore);
  return activate;
}
