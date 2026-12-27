// A single rider travels between measured spots in the layout. The 3D frames
// come from rider.js. During flight only compositor transforms need to change.
Promise.resolve(window.motionReady).then(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  let lite = root.dataset.effects === 'lite';
  const find = selector => document.querySelector(selector);
  const art = find('.art');
  const roadmap = createRoadmap(request, reduced);
  const cards = [...document.querySelectorAll('.project .model')];
  const nightPose = 6;
  const skills = [...document.querySelectorAll('.skill-card')];
  const pilot = document.createElement('button');
  pilot.type = 'button';
  pilot.className = 'rider';
  pilot.hidden = true;
  pilot.setAttribute('aria-label', 'Make the developer wave');
  const image = new Image();
  image.alt = '';
  image.draggable = false;
  const sprite = document.createElement('span');
  sprite.className = 'rider-sprite';
  sprite.append(image);
  const plume = document.createElement('span');
  plume.className = 'plume';
  plume.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 4; i++) plume.append(document.createElement('i'));
  pilot.append(sprite, plume);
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
  let layout, frame = 0, last = 0, scroll = scrollY, bank = 0;
  let ready = false, dirty = true, here, from, to, departed = 0;
  let previousPose = -1, waveStart = -Infinity, boost = -Infinity, celebration = null;
  let lastSkill = -1, deskLevel = -1;

  function measure() {
    const phone = matchMedia('(max-width: 740px)').matches;
    const nav = find('header').offsetHeight;
    const start = rect(find('.wordmark')).right;
    const end = Math.min(rect(find('.tools')).left, phone ? Infinity : rect(find('nav')).left);
    const dockSize = Math.max(0, Math.min(find('.toolbar').offsetHeight - 4, end - start - 8));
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
    const compactSkills = matchMedia('(max-width: 1024px)').matches;
    const table = rect(find('.skills'));
    const title = rect(find('#skills h2'));
    const side = table.left - hero.left;
    const stack = compactSkills ? byTitle('skills', '.skills-lead p', 128, 8)
      : spot('skills', hero.left + side*.43, title.y + 208, Math.min(191, side*.61), 8);
    const links = rect(find('#contact .links'));
    const contactWidth = rect(find('#contact form')).left - hero.left;
    const contact = phone ? byTitle('contact', null, 118, 9)
      : spot('contact', hero.left + contactWidth*.435, links.y + 105, Math.min(161, contactWidth*.53), 9);
    if (phone) contact.y -= 10;
    const sceneSpots = cards.map(el => {
      const r = rect(el.parentElement);
      const model = el.dataset.model;
      const size = Math.min(113, r.width*.215);
      return spot(model, r.right - size*.58, r.top + size*.63, size);
    });
    layout = {phone, compactSkills, nav, home, dock, end, projects, about, table, stack, contact,
      base: parseFloat(getComputedStyle(pilot).width),
      side, cards: sceneSpots, rows: skills.map(el=>rect(el).y),
      max: root.scrollHeight - innerHeight};
    roadmap.measure(phone, nav, layout.max);
    dirty = false;
  }

  function request() {
    if (ready && !reduced.matches && !frame && !document.hidden) frame = requestAnimationFrame(move);
  }
  function invalidate() {
    dirty = true;
    if (reduced.matches) drawStillRoute();
    else request();
  }
  function greet() {
    waveStart = performance.now();
    boost = waveStart;
    request();
  }
  function light(index) {
    if (index === lastSkill) return;
    if (skills[lastSkill]) skills[lastSkill].classList.remove('lit');
    if (skills[index]) skills[index].classList.add('lit');
    lastSkill = index;
  }

  function destination(y, now) {
    const { phone, compactSkills, nav, home, dock, end, projects, about, table, stack, contact,
      side, rows, max } = layout;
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
    const flight = roadmap.sample(y, now);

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
      if (!cards[i].hidden && visible(landing) && dest.key === 'dock') {
        const lit = cards[i].classList.contains('active');
        dest = {...place(landing), pose: lit ? nightPose : 0};
      }
    }
    if (visible(about)) dest = place(about);
    if (dest.key !== 'about' && (compactSkills ? visible(stack) :
        table.top-y < focus && table.top+table.height-y > nav+stack.size)) {
      const t = unit((focus+y-table.top)/table.height);
      const dy = Math.max(stack.y, Math.min(table.top+table.height-stack.size*.44, y+focus));
      dest = compactSkills ? place(stack) : { ...stack, x: stack.x + side*.165*Math.sin(t*Math.PI), y: dy-y };
    }
    if (table.top-y < focus && table.top + table.height-y > nav + 30) {
      row = rows.reduce((best, v, i) => Math.abs(v-y-focus) < Math.abs(rows[best]-y-focus) ? i : best, 0);
      if (dest.key === 'dock') dest.pose = 8;
    }
    light(row);

    if (flight) dest = flight;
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
    if (reduced.matches || !ready || document.hidden) return;
    // Keep native scrolling at display speed. Limit just the rider's updates.
    if (lite && !dirty && now - last < 31) {
      request();
      return;
    }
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
    const angle = (target.pitch || 0) + bank*(to === 'roadmap' ? 3 : 11) + arc*12 + hop*9;
    pilot.classList.toggle('thrust', !!target.thrust && t > .6);
    const wobble = hop*size*(docked ? .08 : .137);
    const faceRight = to === 'roadmap' || to === 'skills' && !layout.phone;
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
      image.style.transform = 'translate3d(' + (-25*(pose%4)) + '%, ' + (-25*Math.floor(pose/4)) + '%, 0)';
      previousPose = pose;
    }
    last = now;
    scroll = y;
    if (t < 1 || Math.abs(bank) > .012 || greeting < 1450 || elapsed < 700) request();
  }

  function drawStillRoute() {
    roadmap.measure(matchMedia('(max-width: 740px)').matches, find('header').offsetHeight, root.scrollHeight - innerHeight);
  }
  function preference() {
    root.classList.toggle('travelling', ready && !reduced.matches);
    if (reduced.matches) {
      cancelAnimationFrame(frame);
      frame = 0;
      pilot.hidden = true;
      here = to = null;
      light(-1);
      pilot.classList.remove('thrust');
      roadmap.reset();
      drawStillRoute();
      return;
    }
    if (!image.src) image.src = lite ? 'assets/rider-lite.webp' : 'assets/rider.webp';
    invalidate();
  }

  image.addEventListener('load', async () => {
    // Decode the pose sheet before its first appearance in a swipe.
    if (image.decode) await image.decode().catch(() => {});
    ready = true;
    preference();
  });
  pilot.addEventListener('click', greet);
  cards.forEach((card,index) => {
    card.addEventListener('previewchange', () => {
      if (celebration && celebration.index === index) celebration = null;
      invalidate();
    });
    card.querySelector('[data-action]').addEventListener('click', () => {
      if (reduced.matches) return;
      const active = card.classList.contains('active');
      boost = performance.now();
      celebration = { index, pose: active ? nightPose : 5, until: boost + 1870 };
      setTimeout(request, 1900);
      request();
    });
  });
  find('.copy').addEventListener('click', greet);
  find('form').addEventListener('messagesent', greet);
  find('form').addEventListener('focusin', () => {
    boost = performance.now();
    request();
  });
  window.addEventListener('scroll', request, {passive:true});
  // Phone address bars can resize the viewport repeatedly during one swipe.
  let width = innerWidth, settle;
  window.addEventListener('resize', () => {
    clearTimeout(settle);
    if (width !== innerWidth) {
      width = innerWidth;
      invalidate();
    } else settle = setTimeout(invalidate, 150);
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) invalidate();
  });
  document.addEventListener('effectschange', () => {
    lite = root.dataset.effects === 'lite';
    invalidate();
  });
  if (reduced.addEventListener) reduced.addEventListener('change', preference);
  else reduced.addListener(preference);
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(invalidate);
    document.querySelectorAll('header, main > section').forEach(el => observer.observe(el));
  }
  document.fonts.ready.then(invalidate);
  preference();
});
