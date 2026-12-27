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
      published: true,
      slug: 'portfolio',
      title: 'Interactive Portfolio',
      category: 'Frontend · 3D',
      model: 'editor',
      summary: 'A 3D developer guides visitors through my work, from the first wave to the rocket ride.',
      stack: ['Three.js', 'GSAP', 'JavaScript', 'CSS3', 'HTML5'],
      challenge: 'Running several 3D scenes at once can slow down scrolling on phones.',
      solution: 'I used one renderer to draw only visible scenes and paused it during swipes.',
      repo: 'https://github.com/Atharvaa-dev/portfolio',
      screenshot: 'Portfolio homepage with Atharva’s introduction and interactive 3D developer',
      caseStudy: {
        intro: 'I wanted visitors to find my projects in one click, even on a phone that can’t run WebGL. That shaped how I built the page and its 3D scenes.',
        sections: [
          {
            title: 'Architecture',
            text: 'HTML and CSS handle the layout. JavaScript builds the cards from a project list and loads Three.js separately. Each scene starts with a still render, so visitors can read the work and follow links while the 3D code loads.'
          },
          {
            title: 'One renderer for every scene',
            text: 'I built the character, campus and editor from simple shapes. I batch static parts to reduce draw calls. One WebGL renderer draws the visible scenes and copies each frame to its own canvas. A scene can keep its last frame without drawing it again.'
          },
          {
            title: 'Keeping scrolling smooth',
            text: 'An IntersectionObserver pauses scenes outside the viewport. On phones I also pause drawing during a swipe. I rendered 16 rocket poses ahead of time. ScrollTrigger tracks the trip and CSS transforms move the rider, so the roadmap doesn’t need a second 3D renderer.'
          },
          {
            title: 'Design and accessibility',
            text: 'Warm orange draws attention to the main actions. Mint and lilac separate the two projects. Visitors can drag a scene, rotate it with the arrow keys or switch to screenshots. Reduced motion keeps the rocket still and turns off scroll-driven rotation.'
          }
        ]
      }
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
    campus: [['night', 'Night view'], ['day', 'Day view']],
    editor: [['play', 'Run sketch'], ['stop', 'Stop sketch']]
  };
  const grid = document.querySelector('.projects');
  const template = document.querySelector('#project-card');
  const dialog = document.querySelector('.project-dialog');
  const gallery = dialog.querySelector('.gallery');
  const study = dialog.querySelector('.case-content');
  const close = dialog.querySelector('.close');
  const capture = gallery.querySelector('.capture');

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
    list.replaceChildren(...project.stack.map(skill => element('li', skill)));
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
    links.replaceChildren(...Array.from(card.querySelectorAll('.links a'), link => link.cloneNode(true)));

    if (showStudy) {
      const { intro, sections } = project.caseStudy;
      setStack(study.querySelector('.tags'), project);
      study.querySelector('.case-intro').textContent = intro;
      study.querySelector('.case-sections').replaceChildren(...sections.map(({ title, text }, index) => {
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
        capture.replaceChildren(zoom);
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
    if (!dialog.open) {
      dialog.showModal();
      document.dispatchEvent(new Event('projectdialog'));
    }
    dialog.scrollTop = 0;
    close.focus({ preventScroll: true });
  }

  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    capture.replaceChildren();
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
    holder.querySelector('img').src = 'assets/' + model + '.webp';
    holder.querySelectorAll('.scene-toggle span').forEach((span, i) => {
      const [icon, label] = actions[model][i];
      span.querySelector('use').setAttribute('href', '#' + icon);
      span.append(label);
    });
    controls.setAttribute('aria-label', project.title + ' preview');
    controls.children[0].addEventListener('click', () => showShots(false));
    controls.children[1].addEventListener('click', () => showShots(true));
  }

  for (const project of projects.filter(entry => entry.published === true)) {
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
