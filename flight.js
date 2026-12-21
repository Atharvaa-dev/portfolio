// A single rider travels between measured spots in the layout. The 3D frames
// come from rider.js. During flight only compositor transforms need to change.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const find = selector => document.querySelector(selector);
  const art = find('.art');
  const track = find('.flight');
  const phases = [...document.querySelectorAll('.phases li')];
  const cards = [...document.querySelectorAll('.project .model')];
  const skills = [...document.querySelectorAll('.skills > div')];
  const pilot = document.createElement('button');
  pilot.type = 'button';
  pilot.className = 'rider';
  pilot.hidden = true;
  pilot.setAttribute('aria-label', 'Make the developer wave');
  const image = new Image();
  image.alt = '';
  image.draggable = false;
  pilot.append(image);
  document.body.append(pilot);

  const mix = (a,b,t) => a + (b-a)*t;
  const unit = v => Math.max(0, Math.min(1,v));
  const smooth = v => unit(v)**2 * (3 - 2*unit(v));
  const spot = (key, x, y, size, pose = 0) => ({key, x, y, size, pose});
  const rect = element => {
    const r = element.getBoundingClientRect();
    return { x: r.left + r.width/2, top: r.top + scrollY, y: r.top + scrollY + r.height/2,
      width: r.width, height: r.height, left: r.left, right: r.right };
  };
  const path = track.querySelector('path');
  const length = path.getTotalLength();
  const samples = Array.from({length: 101}, (_,i) => path.getPointAtLength(i*length/100));
  let layout, frame = 0, last = 0, scroll = scrollY, bank = 0;
  let ready = false, dirty = true, here, from, to, departed = 0;
  let previousPose = -1, waveStart = -Infinity, boost = -Infinity, celebration = null;
  let lastPhase = -1, lastSkill = -1, deskLevel = -1;

  function measure() {
    const phone = matchMedia('(max-width: 740px)').matches;
    const nav = find('header').offsetHeight;
    const start = rect(find('.wordmark')).right;
    const end = Math.min(rect(find('.tools')).left, phone ? Infinity : rect(find('nav')).left);
    const dockSize = Math.max(0, Math.min(nav - 4, end - start - 8));
    const dock = spot('dock', start + dockSize/2 + 5, nav/2, dockSize, 11);
    const home = rect(art);
    const hero = rect(find('#home'));
    // Position by the actual text bounds, including when the heading wraps.
    function byTitle(id, boundary, max, pose) {
      const title = rect(find('#' + id + ' h2'));
      const edge = phone ? hero.right : rect(find(boundary)).left;
      const gap = edge - title.right;
      const size = Math.max(0, Math.min(max, gap - 8, title.height + (phone ? 25 : 107)));
      return spot(id, title.right + gap/2, title.y, size, pose);
    }
    const projects = byTitle('projects', '.section-head a', phone ? 126 : Math.min(160, hero.width*.156), 5);
    const about = byTitle('about', '.story', phone ? 128 : 162, 11);
    if (!phone && matchMedia('(max-width: 900px)').matches) {
      const heading = rect(find('#about h2'));
      about.x = heading.x;
      about.y = heading.top + heading.height - 64;
      about.size = 116;
    }
    const table = rect(find('.skills'));
    const title = rect(find('#skills h2'));
    const side = table.left - hero.left;
    const stack = phone ? byTitle('skills', null, 128, 8)
      : spot('skills', hero.left + side*.45, title.y + 158, Math.min(210, side*.62), 8);
    const links = rect(find('#contact .links'));
    const contact = phone ? byTitle('contact', null, 118, 9)
      : spot('contact', hero.left + side*.435, links.y + 105, Math.min(161, side*.53), 9);
    if (phone) contact.y -= 10;
    const sceneSpots = cards.map((el,i) => {
      const r = rect(el);
      const size = Math.min(113, r.width*.215);
      return spot(i ? 'editor' : 'campus', i ? r.left + size*.57 : r.right - size*.58,
        r.top + size*.63, size);
    });
    layout = {phone, nav, home, dock, end, projects, about, table, stack, contact,
      base: parseFloat(getComputedStyle(pilot).width),
      side, roadmap: rect(track), cards: sceneSpots, rows: skills.map(el=>rect(el).y),
      max: root.scrollHeight - innerHeight};
    dirty = false;
  }

  function request() {
    if (ready && !reduced.matches && !frame) frame = requestAnimationFrame(move);
  }
  function invalidate() {
    dirty = true;
    request();
  }
  function greet() {
    waveStart = performance.now();
    boost = waveStart;
    request();
  }
  function light(index) {
    if (index === lastSkill) return;
    skills[lastSkill]?.classList.remove('lit');
    skills[index]?.classList.add('lit');
    lastSkill = index;
  }

  function destination(y, now) {
    const { phone, nav, home, dock, end, projects, about, table, stack, contact,
      side, roadmap, rows, max } = layout;
    const h = innerHeight;
    const focus = nav + (h-nav)*.42;
    const level = smooth((y + nav + home.height*.42 - home.y) / (home.height*.66));
    if (deskLevel !== level) {
      art.style.setProperty('--desk', 1 - level);
      deskLevel = level;
    }
    let dest = { ...dock, x: dock.x + Math.max(0,end - dock.x - dock.size/2 - 5)*unit(y/max) };
    let row = -1;
    const visible = p => p.y-y > nav + p.size*.42 && p.y-y < focus + p.size*.48;
    const place = p => ({ ...p, y: p.y-y });
    const trackY = roadmap.y-y;
    const route = unit((h*.83-trackY) / (h*.66));
    const phase = Math.min(2, Math.floor(route*3));
    if (lastPhase !== phase) {
      phases.forEach((el,i)=>el.classList.toggle('active',i===phase));
      lastPhase = phase;
    }

    if (level < 1) {
      light(-1);
      const lift = Math.max(0,(level - .09)/.91);
      const stop = projects.y-y;
      return spot('launch', mix(home.x,projects.x,lift), mix(home.y-y,stop,lift),
        projects.size * lift, 0);
    }
    if (projects.y-y > nav + projects.size*.43) {
      dest = place(projects);
    }
    for (let i=0; i<cards.length; i++) {
      const landing = layout.cards[i];
      if (visible(landing) && dest.key === 'dock') {
        const lit = cards[i].classList.contains('active');
        dest = {...place(landing), pose: lit ? i ? 7 : 6 : 0};
      }
    }
    if (visible(about)) dest = place(about);
    if (dest.key !== 'about' && (phone ? visible(stack) :
        table.top-y < focus && table.top+table.height-y > nav+stack.size)) {
      const t = unit((focus+y-table.top)/table.height);
      const dy = Math.max(stack.y, Math.min(table.top+table.height-stack.size*.44, y+focus));
      dest = phone ? place(stack) : { ...stack, x: stack.x + side*.165*Math.sin(t*Math.PI), y: dy-y };
    }
    if (table.top-y < focus && table.top + table.height-y > nav + 30) {
      row = rows.reduce((best, v, i) => Math.abs(v-y-focus) < Math.abs(rows[best]-y-focus) ? i : best, 0);
      if (dest.key === 'dock') dest.pose = 8;
    }
    light(row);

    if (trackY < h*.76 && trackY > nav + roadmap.height*.49 && stack.y-y < nav) {
      const size = Math.min(roadmap.height*.95, roadmap.width*.31);
      const x = mix(size*.6, roadmap.width - size*.6, route);
      const p = x/roadmap.width*100;
      const i = Math.floor(p);
      const curve = mix(samples[i].y,samples[i+1].y,p-i)/115;
      dest = spot('roadmap', roadmap.left+x, roadmap.top-y+curve*roadmap.height-size*.14, size);
    }
    if (y >= max-3 || (dest.key !== 'roadmap' &&
        (contact.y-y <= Math.max(focus,h*.57) || y >= max-130))) {
      if (contact.y-y > nav + contact.size*.44 && contact.y-y < h-contact.size*.38) {
        dest = place(contact);
      } else dest.pose = 9;
    }
    if (celebration && now < celebration.until) {
      const card = layout.cards[celebration.index];
      if (card.y-y > nav + card.size*.5 && card.y-y < h-card.size*.5) {
        dest = { ...place(card), pose: celebration.pose };
      } else if (dest.key === 'dock') dest.pose = celebration.pose;
    }
    return dest;
  }

  function move(now) {
    frame = 0;
    if (reduced.matches || !ready) return;
    if (dirty) measure();
    const y = Math.max(0,scrollY);
    const dt = Math.max(1, Math.min(48, now-last));
    const distance = y-scroll;
    const target = destination(y, now);
    const docked = target.key === 'dock';
    const jump = Math.abs(distance) > innerHeight*.8;
    if (to !== target.key || jump) {
      from = here && !jump && target.key !== 'launch' ? here : target;
      departed = from === target ? -Infinity : now;
      if (target.key === 'about') waveStart = now + 240;
      to = target.key;
      pilot.dataset.section = to;
      pilot.tabIndex = to === 'launch' ? -1 : 0;
    }
    // Time-based interpolation keeps the duration independent of frame rate.
    const t = unit((now-departed) / (docked ? 300 : 435));
    const ease = 1 - (1-t)**3;
    const arc = Math.sin(Math.PI*ease);
    const elapsed = now-boost;
    const hop = elapsed < 700 ? Math.sin(elapsed/700*Math.PI) : 0;
    const size = mix(from.size,target.size,ease) * (1-arc*.31);
    const x = mix(from.x,target.x,ease);
    const top = mix(from.y,target.y,ease) - arc*size*.29;
    here = {x, y:top, size};
    const speed = Math.min(1, Math.max(-1,distance / (dt*1.35)));
    bank += (speed - bank)*(1 - Math.exp(-dt/85));
    const angle = bank*11 + arc*12 + hop*9;
    const wobble = hop*size*(docked ? .08 : .137);
    const faceRight = to === 'roadmap' || to === 'editor' || to === 'skills' && !layout.phone;
    const greeting = now - waveStart;
    const waving = greeting >= 0 && greeting < 1450;
    let pose = t < .35 ? 0 : target.pose;
    if (waving && (to === 'about' || waveStart === boost)) {
      pose = greeting < 160 || greeting > 1290 ? 1 : Math.round(3 + Math.sin(greeting*.016));
    }
    if (pilot.hidden !== (size < 2)) pilot.hidden = size < 2;
    pilot.style.pointerEvents = t < .8 || to === 'launch' || size < 35 ? 'none' : '';
    const scale = size / layout.base;
    pilot.style.transform = 'translate3d(' + x + 'px,' + (top-wobble) + 'px,0) rotate(' +
      (faceRight ? -angle : angle) + 'deg) scale(' + (faceRight ? -1 : 1)*scale + ',' + scale + ')';
    if (pose !== previousPose) {
      image.style.transform = 'translate3d(' + (-25*(pose%4)) + '%, ' + (-100/3*Math.floor(pose/4)) + '%, 0)';
      previousPose = pose;
    }
    last = now;
    scroll = y;
    if (t < 1 || Math.abs(bank) > .012 || greeting < 1450 || elapsed < 700) request();
  }

  function preference() {
    root.classList.toggle('travelling', ready && !reduced.matches);
    if (reduced.matches) {
      cancelAnimationFrame(frame);
      frame = 0;
      pilot.hidden = true;
      here = to = null;
      light(-1);
      phases.forEach(el=>el.classList.remove('active'));
      lastPhase = -1;
      return;
    }
    if (!image.src) image.src = 'assets/rider.webp';
    invalidate();
  }

  image.addEventListener('load', () => {
    ready = true;
    preference();
  });
  pilot.addEventListener('click', greet);
  cards.forEach((card,index) => card.querySelector('button').addEventListener('click', () => {
    if (reduced.matches) return;
    const active = card.classList.contains('active');
    boost = performance.now();
    celebration = { index, pose: active ? 6 + index : 5, until: boost + 1870 };
    setTimeout(request, 1900);
    request();
  }));
  find('.copy').addEventListener('click', greet);
  find('form').addEventListener('focusin', () => {
    boost = performance.now();
    request();
  });
  window.addEventListener('scroll', request, {passive:true});
  window.addEventListener('resize', invalidate);
  reduced.addEventListener('change', preference);
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(invalidate);
    document.querySelectorAll('header, main > section').forEach(el => observer.observe(el));
  }
  document.fonts.ready.then(invalidate);
  preference();
})();
