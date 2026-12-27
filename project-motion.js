const { gsap, ScrollTrigger } = window;
if (gsap && ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

// The renderer owns the clock. ScrollTrigger starts an entrance, but GSAP's
// timeline advances only on visible frames, including after a touch scroll.
export function projectMotion(holder, pose, motion) {
  const campus = holder.dataset.model === 'campus';
  const intro = { gate: 0 };
  const sequence = gsap?.timeline({ paused: true });
  if (campus) sequence?.to(intro, { gate: 1, duration: 1.44, ease: 'power2.inOut' });
  const ease = gsap?.parseEase('power2.inOut') || (t => t*t*(3-2*t));
  let elapsed = 0, approach = 0, open, trigger;
  pose.time = pose.visit = 0;

  function enter() {
    elapsed = 0;
    sequence?.pause(0);
  }
  function observe() {
    trigger?.kill();
    if (!motion.matches && sequence && ScrollTrigger) {
      trigger = ScrollTrigger.create({
        trigger: holder.parentElement,
        start: 'top 94%',
        end: 'bottom 6%',
        onEnter: enter,
        onEnterBack: enter
      });
    }
  }
  observe();
  motion.addEventListener('change', observe);

  function cancelVisit() {
    open = null;
    approach = pose.visit = 0;
  }
  if (campus) {
    holder.addEventListener('campusvisit', event => {
      if (motion.matches || !holder.classList.contains('ready')) return;
      event.preventDefault();
      open = event.detail;
    });
    holder.addEventListener('scenechange', cancelVisit);
    holder.addEventListener('pointerdown', cancelVisit);
    holder.addEventListener('previewchange', cancelVisit);
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' || event.key === 'Tab') cancelVisit();
    });
    window.addEventListener('scroll', cancelVisit, { passive: true });
  }
  return {
    cancelVisit,
    get approaching() { return !!open; },
    step(dt) {
      const reduced = motion.matches;
      if (!reduced) {
        pose.time += dt;
        elapsed += dt;
        if (sequence && sequence.progress() < 1) sequence.time(elapsed);
      } else {
        pose.time = 0;
      }
      pose.gate = reduced ? 1 : sequence ? intro.gate : ease(Math.min(1, elapsed/1.44));
      if (open) {
        approach = reduced ? 1 : Math.min(1, approach + dt/.79);
        pose.visit = ease(approach);
      }
    },
    afterDraw() {
      if (open && approach === 1) {
        const show = open;
        cancelVisit();
        show();
      }
    }
  };
}
