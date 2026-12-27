(() => {
  // Each slug maps to assets/screenshots/<slug>.jpg and <slug>-mobile.jpg.
  // Fill in the details and links, then set published to true to show a card.
  const projects = [
    {
      published: true,
      slug: 'smart-campus-management',
      title: 'Smart Campus Management',
      category: 'Full-stack',
      model: 'campus',
      summary: 'Students check attendance, view timetables and submit coursework in one place.',
      stack: ['Node.js', 'Express', 'MySQL', 'JavaScript'],
      challenge: 'Everyone needs campus notices, but each class has its own assignments.',
      solution: 'I filtered coursework by course and semester and kept announcements open to all students.',
      repo: 'https://github.com/Atharvaa-dev/smart-campus-management',
      demo: 'https://smart-campus-management-rouge.vercel.app/login.html',
      screenshot: 'Smart Campus sign-in page with the campus illustration and student login form'
    },
    {
      published: false,
      slug: 'rajasthan-handicrafts',
      title: 'Rajasthan Handicrafts E-commerce',
      category: 'E-commerce',
      summary: 'Shopping and product management for Rajasthan handicrafts.',
      stack: [], challenge: '', solution: '', repo: '', demo: ''
    },
    {
      published: false,
      slug: 'smart-irrigation',
      title: 'Smart Irrigation System',
      category: 'IoT',
      summary: 'Irrigation monitoring and automation.',
      stack: [], challenge: '', solution: '', repo: '', demo: ''
    },
    {
      published: false,
      slug: 'django-web-application',
      title: 'Django Web Application',
      category: 'Python backend',
      summary: 'A web application with a Django backend.',
      stack: ['Python', 'Django'], challenge: '', solution: '', repo: '', demo: ''
    },
    {
      published: false,
      slug: 'ai-document-assistant',
      title: 'AI Document Assistant',
      category: 'AI integration',
      summary: 'An assistant for working with documents.',
      stack: [], challenge: '', solution: '', repo: '', demo: ''
    }
  ];

  const actions = {
    campus: [['night', 'Night view'], ['day', 'Day view']]
  };
  const grid = document.querySelector('.projects');
  const template = document.querySelector('#project-card');
  const dialog = document.querySelector('.project-dialog');
  const gallery = dialog.querySelector('.gallery');
  const study = dialog.querySelector('.case-content');
  const close = dialog.querySelector('.close');
  const capture = gallery.querySelector('.capture');

  // Keep the gallery usable on mobile browsers predating native dialogs.
  let returnFocus;
  function closeGallery() {
    if (dialog.showModal) dialog.close();
    else {
      dialog.removeAttribute('open');
      dialog.dispatchEvent(new Event('close'));
      if (returnFocus) returnFocus.focus({ preventScroll: true });
    }
  }
  if (!dialog.showModal) {
    dialog.classList.add('basic-dialog');
    dialog.setAttribute('role', 'dialog');
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && dialog.hasAttribute('open')) closeGallery();
    });
  }

  function fill(container, ...items) {
    container.textContent = '';
    container.append(...items);
  }

  function element(tag, text) {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
  }

  function screenshot(project, mobile, dashboard = false) {
    const slug = dashboard ? 'campus-dashboard' : project.slug;
    const path = 'assets/screenshots/' + slug + (mobile ? '-mobile' : '') + '.jpg';
    const image = new Image();
    image.className = mobile ? 'mobile-shot' : 'desktop-shot';
    const description = dashboard ? 'Student dashboard showing sample attendance and coursework' : project.screenshot;
    image.alt = (description || project.title) + (mobile ? ' on mobile' : ' on desktop');
    image.decoding = 'async';
    image.addEventListener('error', () => {
      const placeholder = element('span', mobile ? 'Mobile screenshot' : 'Desktop screenshot');
      placeholder.className = 'missing-shot ' + image.className;
      placeholder.append(element('code', path));
      image.replaceWith(placeholder);
    }, { once: true });
    image.src = path;
    return image;
  }

  function select(group, second) {
    group.children[0].setAttribute('aria-pressed', String(!second));
    group.children[1].setAttribute('aria-pressed', String(second));
  }

  function setStack(list, project) {
    fill(list, ...project.stack.map(skill => element('li', skill)));
    list.hidden = !project.stack.length;
  }

  function showDetails(project, card, showStudy, dashboard = false) {
    dialog.classList.toggle('viewing-images', !showStudy);
    dialog.querySelector('#dialog-title').textContent = project.title;
    dialog.querySelector('#dialog-view').textContent = dashboard ? 'Dashboard · Sample data' :
      showStudy ? 'Project case study' : 'Project screenshots';
    gallery.hidden = showStudy;
    study.hidden = !showStudy;
    const links = dialog.querySelector('.dialog-links');
    fill(links, ...Array.from(card.querySelectorAll('.links a'), link => link.cloneNode(true)));

    if (showStudy) {
      const { intro, sections } = project.caseStudy;
      setStack(study.querySelector('.tags'), project);
      study.querySelector('.case-intro').textContent = intro;
      fill(study.querySelector('.case-sections'), ...sections.map(({ title, text }, index) => {
        const section = document.createElement('div');
        section.append(element('span', String(index + 1).padStart(2, '0')), element('h4', title), element('p', text));
        return section;
      }));
    } else {
      const sizes = gallery.querySelector('.switcher');
      const showSize = mobile => {
        select(sizes, mobile);
        const image = screenshot(project, mobile, dashboard);
        const zoom = document.createElement('button');
        zoom.type = 'button';
        zoom.className = 'zoom-shot';
        zoom.setAttribute('aria-label', 'Zoom ' + image.alt);
        zoom.setAttribute('aria-pressed', 'false');
        zoom.title = 'Click to zoom';
        zoom.onclick = () => {
          const enlarge = zoom.getAttribute('aria-pressed') === 'false';
          zoom.setAttribute('aria-pressed', String(enlarge));
          zoom.title = enlarge ? 'Click to fit' : 'Click to zoom';
        };
        image.addEventListener('error', () => zoom.replaceWith(...zoom.childNodes));
        zoom.append(image);
        fill(capture, zoom);
        capture.scrollTo(0, 0);
      };
      sizes.children[0].onclick = () => showSize(false);
      sizes.children[1].onclick = () => showSize(true);
      showSize(matchMedia('(max-width: 600px)').matches);
    }

    if (project.caseStudy) {
      const change = element('button', showStudy ? 'Screenshots' : 'Case Study');
      change.type = 'button';
      change.className = 'button';
      change.onclick = () => showDetails(project, card, !showStudy);
      links.append(change);
    }
    if (!dialog.hasAttribute('open')) {
      if (dialog.showModal) dialog.showModal();
      else {
        returnFocus = document.activeElement;
        dialog.setAttribute('open', '');
      }
      document.dispatchEvent(new Event('projectdialog'));
    }
    dialog.scrollTop = 0;
    close.focus({ preventScroll: true });
  }

  close.addEventListener('click', closeGallery);
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) closeGallery();
  });
  dialog.addEventListener('close', () => {
    capture.textContent = '';
    document.dispatchEvent(new Event('projectdialog'));
  });

  function setupPreview(card, project) {
    const holder = card.querySelector('.model');
    const controls = card.querySelector('.preview-switch');
    const shots = card.querySelector('.screens');
    const devices = shots.querySelector('.devices');
    const model = project.model;
    shots.setAttribute('aria-label', 'Expand screenshots of ' + project.title);
    shots.addEventListener('click', () => showDetails(project, card, false));

    function showShots(show) {
      if (show && !devices.childElementCount) {
        devices.append(screenshot(project, false), screenshot(project, true));
      }
      holder.hidden = show;
      shots.hidden = !show;
      select(controls, show);
      holder.dispatchEvent(new Event('previewchange'));
    }

    if (!actions[model]) {
      showShots(true);
      controls.remove();
      holder.remove();
      return;
    }

    holder.dataset.model = model;
    if (model === 'campus') {
      const visit = element('button', 'Dashboard');
      visit.type = 'button';
      visit.className = 'campus-visit';
      visit.setAttribute('aria-haspopup', 'dialog');
      visit.setAttribute('aria-label', 'Preview student dashboard with sample data');
      visit.append(card.querySelector('.expand svg').cloneNode(true));
      holder.after(visit);
      visit.addEventListener('click', () => {
        const open = () => showDetails(project, card, false, true);
        const zoom = new CustomEvent('campusvisit', { cancelable: true, detail: open });
        // If the model is unavailable or motion is reduced, open immediately.
        if (holder.dispatchEvent(zoom)) open();
      });
    }
    const small = document.documentElement.dataset.effects === 'lite' ||
      matchMedia('(max-width: 740px), (pointer: coarse)').matches;
    holder.querySelector('img').src = 'assets/' + model + (small ? '-lite' : '') + '.webp';
    holder.querySelectorAll('.scene-toggle span').forEach((span, i) => {
      const [icon, label] = actions[model][i];
      span.querySelector('use').setAttribute('href', '#' + icon);
      span.append(label);
    });
    controls.setAttribute('aria-label', project.title + ' preview');
    controls.children[0].addEventListener('click', () => showShots(false));
    controls.children[1].addEventListener('click', () => showShots(true));
  }

  const published = projects.filter(entry => entry.published === true);
  if (published.length > 1) document.querySelector('#work-title span').textContent = 'Selected projects';
  for (const project of published) {
    const card = template.content.firstElementChild.cloneNode(true);
    const find = selector => card.querySelector(selector);
    card.id = (project.model === 'campus' ? 'campus' : project.slug) + '-details';
    card.setAttribute('aria-labelledby', project.slug + '-title');
    find('.project-type').textContent = project.category;
    find('h3').id = project.slug + '-title';
    find('h3').textContent = project.title;
    find('.summary').textContent = project.summary;
    setStack(find('.tags'), project);
    if (project.challenge && project.solution) {
      find('dd').textContent = project.challenge;
      find('dd:last-child').textContent = project.solution;
    } else find('.project-notes').remove();
    for (const key of ['repo', 'demo']) {
      const link = find(key === 'repo' ? '.source' : '.demo');
      if (!project[key]) link.remove();
      else {
        link.href = project[key];
        link.setAttribute('aria-label', link.textContent.trim() + ' for ' + project.title);
      }
    }
    if (project.caseStudy) find('.study').addEventListener('click', () => showDetails(project, card, true));
    else find('.study').remove();
    if (!find('.links').childElementCount) find('.links').remove();
    setupPreview(card, project);
    grid.append(card);
  }
})();
