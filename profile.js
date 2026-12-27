(() => {
  const portrait = document.querySelector('.portrait');
  const front = portrait.querySelector('.portrait-face');
  const back = portrait.querySelector('.portrait-back');
  const flip = portrait.querySelector('.flip');
  const photo = portrait.querySelector('img');

  function showBack(open) {
    portrait.classList.add('turnable');
    portrait.classList.toggle('flipped', open);
    flip.setAttribute('aria-expanded', String(open));
    flip.setAttribute('aria-label', open ? 'Back to portrait' : 'Flip portrait to see what I’m looking for');
    flip.querySelector('span').textContent = open ? 'Back' : 'Flip';
    front.inert = open;
    back.inert = !open;
    front.setAttribute('aria-hidden', String(open));
    back.setAttribute('aria-hidden', String(!open));
  }
  photo.addEventListener('error', () => photo.hidden = true);
  if (photo.complete && !photo.naturalWidth) photo.hidden = true;
  flip.hidden = false;
  front.addEventListener('click', () => flip.click());
  flip.addEventListener('click', () => showBack(!portrait.classList.contains('flipped')));
  portrait.addEventListener('keydown', event => {
    if (event.key === 'Escape' && portrait.classList.contains('flipped')) {
      showBack(false);
      flip.focus({ preventScroll: true });
    }
  });

  const skills = document.querySelector('.skills');
  const header = document.querySelector('header');
  const allowTilt = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  const inline = matchMedia('(max-width: 740px), (pointer: coarse)');
  const focusSelector = CSS.supports('selector(:focus-visible)') ? ':focus-visible' : ':focus';
  let current = null;

  // Keep the explanation next to the badge, clear of the floating nav and the
  // edges of the viewport. The tip moves with its card during a swipe.
  function positionTip() {
    if (!current) return;
    const { button, tip, card } = current;
    if (inline.matches) {
      if (tip.parentElement !== card) card.append(tip);
      return;
    }
    if (tip.parentElement === card) button.after(tip);
    const box = button.getBoundingClientRect();
    const centre = box.left + box.width/2;
    const room = tip.offsetWidth/2 + 15;
    const shift = Math.max(room-centre, Math.min(0, innerWidth-room-centre));
    tip.style.setProperty('--shift', shift + 'px');
    const limit = header.offsetHeight + tip.offsetHeight + 18;
    const nearRider = innerWidth <= 1024 && current.card.classList.contains('frontend') &&
      box.top - tip.offsetHeight < current.card.getBoundingClientRect().top;
    tip.classList.toggle('below', box.top < limit ||
      (nearRider && box.bottom + tip.offsetHeight + 24 < innerHeight));
  }

  function dismiss() {
    if (!current) return;
    current.tip.hidden = true;
    if (current.tip.parentElement === current.card) current.button.after(current.tip);
    current.button.classList.remove('selected');
    current.card.classList.remove('exploring');
    current = null;
  }

  function show(button, pinned = false) {
    if (current && current.button === button) {
      if (pinned) current.pinned = true;
      return;
    }
    dismiss();
    const card = button.closest('.skill-card');
    const tip = document.getElementById(button.getAttribute('aria-describedby'));
    current = { button, tip, card, pinned };
    card.classList.add('exploring');
    button.classList.add('selected');
    tip.hidden = false;
    positionTip();
  }

  for (const button of skills.querySelectorAll('.skill')) {
    const item = button.closest('li');
    item.addEventListener('pointerenter', event => {
      if (!inline.matches && event.pointerType === 'mouse' && !(current && current.pinned)) show(button);
    });
    item.addEventListener('pointerleave', event => {
      if (!inline.matches && event.pointerType === 'mouse' && current && current.button === button && !current.pinned &&
          !button.matches(focusSelector)) dismiss();
    });
    button.addEventListener('focus', () => {
      if (button.matches(focusSelector)) show(button);
    });
    button.addEventListener('blur', () => {
      if (current && current.button === button && !inline.matches) dismiss();
    });
    button.addEventListener('click', () => {
      if (current && current.button === button && current.pinned) {
        dismiss();
        return;
      }
      show(button, true);
      if (inline.matches && current.tip.getBoundingClientRect().bottom > innerHeight) {
        current.tip.scrollIntoView({ block: 'nearest' });
      }
    });
  }

  // Wait until click so collapsing a previous note cannot move a badge
  // away from a finger in the middle of a tap.
  document.addEventListener('focusin', event => {
    if (current && !skills.contains(event.target)) dismiss();
  });
  document.addEventListener('click', event => {
    if (current && !current.button.contains(event.target) && !current.tip.contains(event.target)) dismiss();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') dismiss();
  });
  window.addEventListener('resize', positionTip);
  if (inline.addEventListener) inline.addEventListener('change', positionTip);
  else inline.addListener(positionTip);

  // One scheduled update for the card under the mouse. Touch gestures stay
  // native, and keyboard users get the same information without the tilt.
  for (const card of skills.children) {
    let frame = 0, x, y;
    function reset() {
      cancelAnimationFrame(frame);
      frame = 0;
      card.style.removeProperty('--rx');
      card.style.removeProperty('--ry');
    }
    card.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || !allowTilt.matches || document.documentElement.dataset.effects === 'lite') return;
      x = event.clientX;
      y = event.clientY;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const r = card.getBoundingClientRect();
        const tilt = amount => Math.min(1, Math.max(-1, amount*2-1));
        card.style.setProperty('--rx', -1.9*tilt((y-r.top)/r.height) + 'deg');
        card.style.setProperty('--ry', 1.9*tilt((x-r.left)/r.width) + 'deg');
      });
    }, { passive: true });
    card.addEventListener('pointerleave', reset);
    if (allowTilt.addEventListener) allowTilt.addEventListener('change', reset);
    else allowTilt.addListener(reset);
  }
})();
