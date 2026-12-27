// One rider is shared with the rest of the page. This controller supplies
// its position, pose and bank for the portion of the trip inside the roadmap.
function createRoadmap(request, reduced) {
  const { gsap, ScrollTrigger } = window;
  if (gsap && ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
  const section = document.getElementById('roadmap');
  const panel = section.querySelector('.map-panel');
  const track = section.querySelector('.flight');
  const items = [...section.querySelectorAll('.phases li')];
  const dots = items.map(el => el.querySelector('.beacon'));
  const trail = track.querySelector('.travelled');
  const replay = section.querySelector('.replay');
  const clamp = n => Math.max(0, Math.min(1, n));
  // Match the GSAP easing on the library-free path.
  const leg = n => {
    const t = clamp(n);
    return t < .5 ? 2*t*t : 1-2*(1-t)**2;
  };
  const distance = { legs: 0 };
  // A short rest at each stop gives the rider time to show the new prop.
  const timeline = gsap && gsap.timeline({ paused: true })
    .to(distance, { legs: 1, duration: .32, ease: 'power1.inOut' }, .14)
    .to(distance, { legs: 2, duration: .33, ease: 'power1.inOut' }, .58);

  let route, trigger, lastStop = -1, landedAt = -Infinity, lastLeg = -1;
  let replayAt = null, replayY = 0, shown = false;
  let position = 0, lastFrame = -Infinity;

  function illuminate(index) {
    if (index === lastStop) return;
    items.forEach((item, i) => {
      item.classList.toggle('lit', i <= index);
      item.classList.toggle('active', i === index);
    });
    lastStop = index;
  }

  function reset() {
    if (trigger) trigger.kill();
    trigger = null;
    replayAt = null;
    lastFrame = landedAt = -Infinity;
    shown = false;
    replay.hidden = true;
    illuminate(-1);
    trail.style.clipPath = 'none';
    lastLeg = -1;
  }

  // Build the SVG and the flight coordinates from the very same control
  // points. The geometry is measured only when layout or typography changes.
  function measure(phone, nav, max) {
    const bounds = track.getBoundingClientRect();
    const panelRect = panel.getBoundingClientRect();
    const sectionRect = section.getBoundingClientRect();
    const panelY = sectionRect.top + scrollY + section.clientTop + parseFloat(getComputedStyle(section).paddingTop);
    const top = panelY + bounds.top - panelRect.top;
    const pin = getComputedStyle(panel).position === 'sticky';
    const pinStart = pin ? panelY - parseFloat(getComputedStyle(panel).top) : 0;
    const hold = pin ? parseFloat(getComputedStyle(section, '::after').height) : 0;
    const points = dots.map(dot => {
      const r = dot.getBoundingClientRect();
      return { x: r.left + r.width/2 - bounds.left, y: r.top + r.height/2 - bounds.top, r: r.width/2 };
    });
    const lane = parseFloat(getComputedStyle(dots[0]).marginTop);
    const size = phone ? lane*.88 : Math.min(177, points[0].y*.706);
    const legs = [];
    let path = 'M' + points[0].x + ' ' + points[0].y;
    for (let i = 0; i < 2; i++) {
      const a = points[i], b = points[i+1];
      const dx = b.x-a.x, dy = b.y-a.y;
      const bend = phone ? -lane*.76 : Math.min(size*.72, dx*.315);
      const c = phone ? { x: a.x+bend, y: a.y+dy*.21 } : { x: a.x+dx*.27, y: a.y-bend };
      const d = phone ? { x: b.x+bend, y: a.y+dy*.77 } : { x: a.x+dx*.73, y: b.y-bend };
      legs.push({a,b,c,d});
      path += ' C' + [c.x,c.y,d.x,d.y,b.x,b.y].join(' ');
    }
    track.querySelector('.course').setAttribute('d', path);
    trail.setAttribute('d', path);
    lastLeg = -1;
    const usable = innerHeight - nav;
    const firstY = top + points[0].y;
    const lastY = top + points[2].y;
    const anchor = sectionRect.top + scrollY - nav;
    // Phones scroll down alongside the text. Give each stop enough room
    // below the sticky header for the entire rider, even on short screens.
    const clearance = size + points[0].r + 15;
    let start = firstY - nav - usable*(phone ? .61 : .86);
    let end = pin ? pinStart+hold+30 : lastY-nav-Math.max(clearance, usable*.37);
    if (phone) {
      start = Math.max(anchor-48, start);
      end = Math.min(end, start + (top + points[1].y - nav - clearance - start)/.64);
      start = Math.min(start, firstY-nav-clearance-(end-start)*.2);
    }
    end = Math.min(end, max);
    start = Math.min(end-100, start);
    route = { phone, top, left: bounds.left, width: bounds.width, height: bounds.height,
      pinStart, hold, points, size, legs, start, end, nav };
    replay.hidden = !pin;
    if (!pin) replayAt = null;
    if (reduced.matches) {
      if (trigger) reset();
      return;
    }
    if (trigger) trigger.refresh();
    else if (gsap && ScrollTrigger) {
      trigger = ScrollTrigger.create({
        id: 'learning-flight', trigger: section,
        start: () => route.start, end: () => route.end,
        onUpdate: request, onRefresh: request
      });
    }
  }

  function pointAt(value) {
    const i = Math.min(1, Math.floor(value));
    const { a, b, c, d } = route.legs[i];
    const t = value - i, u = 1-t;
    const cubic = k => u*u*u*a[k] + 3*u*u*t*c[k] + 3*u*t*t*d[k] + t*t*t*b[k];
    return { x: cubic('x'), y: cubic('y'), lift: Math.sin(t*Math.PI) };
  }

  replay.addEventListener('click', () => {
    replayAt = performance.now();
    replayY = scrollY;
    lastFrame = -Infinity;
    request();
  });

  function sample(y, now) {
    const {phone, top, left, width, height, pinStart, hold, points, size, start, end, nav} = route;
    const panelTop = top - y + Math.min(hold, Math.max(0, y-pinStart));
    const first = panelTop + points[0].y;
    const last = panelTop + points[2].y;
    if (first > innerHeight || last < 0) {
      replayAt = null;
      shown = false;
      illuminate(first > innerHeight ? -1 : 2);
      lastFrame = -Infinity;
      return null;
    }
    if (replayAt !== null && Math.abs(y - replayY) > 2) replayAt = null;
    const replaying = replayAt !== null;
    const progress = replaying ? clamp((now-replayAt)/4250) :
      trigger ? trigger.progress : clamp((y-start)/(end-start));
    if (timeline) timeline.time(progress);
    else distance.legs = leg((progress-.14)/.32) + leg((progress-.58)/.33);

    // A small, time-based lag filters touch jitter without changing the
    // page's native scroll position. Snap on first paint and anchor jumps.
    const dt = now-lastFrame;
    const delta = distance.legs-position;
    position += delta * (dt > 210 || Math.abs(delta) < .002 ? 1 : 1-Math.exp(-dt/52));
    lastFrame = now;
    const pt = pointAt(position);
    if (position !== lastLeg) {
      trail.style.clipPath = phone ? 'inset(0 0 ' + 100*(1-pt.y/height) + '% 0)' :
        'inset(0 ' + 100*(1-pt.x/width) + '% 0 0)';
      lastLeg = position;
    }
    const stop = position > 1.975 ? 2 : position > .975 ? 1 : 0;
    const inView = first < innerHeight - 10 && panelTop + pt.y > nav + .94*size + points[0].r;
    if (inView && (stop > lastStop || !shown)) landedAt = now;
    shown = inView;
    illuminate(first < innerHeight - 10 ? stop : -1);
    if (!inView) return null;

    const age = now-landedAt;
    const landing = stop === 2 && age < 610;
    const bounce = landing ? Math.sin(age/610 * Math.PI*2.5) * (1-age/610)**2 * size*.098 : 0;
    const flying = pt.lift > .12;
    const pose = flying ? 0 : landing && age < 105 ? 15 : 12 + Math.round(position);
    const pitch = (phone ? 11 : 16) * -Math.sin(position*2*Math.PI);
    const moving = position !== distance.legs;
    if (moving || landing || (replaying && progress < 1)) request();
    return {
      key: 'roadmap',
      // Leave space for the lit icon as the rider circles around it.
      x: left + (phone ? Math.max(size*.19, pt.x - size*(.13+.34*pt.lift)) : pt.x),
      y: panelTop+pt.y - points[0].r - size*(.55 - .14*pt.lift) + bounce,
      size: size*(phone ? 1-.15*pt.lift : 1), pose, pitch, thrust: flying && moving
    };
  }
  return { measure, sample, reset };
}
