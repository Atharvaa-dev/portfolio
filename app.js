const root = document.documentElement;
const toggle = document.querySelector('.theme');
const menu = document.querySelector('.menu');
const nav = document.querySelector('nav');
const sections = [...document.querySelectorAll('main > section')];

function applyTheme(dark) {
  root.dataset.theme = dark ? 'dark' : 'light';
  toggle.setAttribute('aria-pressed', String(dark));
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue('--paper').trim();
}
applyTheme(root.dataset.theme === 'dark');
toggle.addEventListener('click', () => {
  applyTheme(root.dataset.theme !== 'dark');
  try { localStorage.setItem('theme', root.dataset.theme); } catch {}
});

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open', open);
  if (open) positionMarker();
}
menu.addEventListener('click', event => {
  const open = !nav.classList.contains('open');
  setMenu(open);
  if (open && event.detail === 0) nav.querySelector('a').focus();
});
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
document.addEventListener('focusin', event => {
  if (!nav.contains(event.target) && !menu.contains(event.target)) setMenu(false);
});
const phoneLayout = matchMedia('(max-width: 740px)');
if (phoneLayout.addEventListener) phoneLayout.addEventListener('change', () => setMenu(false));
else phoneLayout.addListener(() => setMenu(false));

const navLinks = document.querySelectorAll('nav a, .talk');
let current;

function positionMarker() {
  const active = nav.querySelector('a[aria-current]');
  if (!active || !nav.offsetWidth) {
    nav.style.setProperty('--marker-visible', 0);
    return;
  }
  const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = active;
  nav.style.setProperty('--marker-x', offsetLeft + 'px');
  nav.style.setProperty('--marker-y', offsetTop + 'px');
  nav.style.setProperty('--marker-width', offsetWidth + 'px');
  nav.style.setProperty('--marker-height', offsetHeight + 'px');
  nav.style.setProperty('--marker-visible', 1);
}

// Re-measure after layout changes (including expanded timeline entries and
// skill tips). A swipe only needs the scroll position and the cached stops.
let sectionTops, pageHeight;
function measureSections() {
  sectionTops = sections.map(section => section.getBoundingClientRect().top + window.scrollY);
  pageHeight = root.scrollHeight;
  markSection();
}
function markSection() {
  const y = window.scrollY;
  const line = y + Math.max(106, window.innerHeight * .28);
  let i = sections.length - 1;
  if (y + window.innerHeight < pageHeight - 2) {
    while (i > 0 && sectionTops[i] > line) i--;
  }
  const active = sections[i];
  if (active === current) return;
  current = active;
  for (const link of navLinks) {
    if (link.hash === '#' + current.id) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
  positionMarker();
}
// Lite mode keeps a solid header instead of sampling the background on every swipe.
const touchLayout = matchMedia('(pointer: coarse), (max-width: 740px)');
const toolbar = document.querySelector('.toolbar');
let glassTimer;
window.addEventListener('scroll', () => {
  markSection();
  if (!touchLayout.matches || root.dataset.effects === 'lite') return;
  toolbar.classList.add('scrolling');
  clearTimeout(glassTimer);
  glassTimer = setTimeout(() => toolbar.classList.remove('scrolling'), 150);
}, { passive: true });
window.addEventListener('resize', measureSections);
if ('ResizeObserver' in window) {
  const layout = new ResizeObserver(measureSections);
  for (const element of [document.body, ...sections]) layout.observe(element);
  new ResizeObserver(positionMarker).observe(nav);
}
document.fonts.ready.then(positionMarker);
measureSections();

if ('IntersectionObserver' in window) {
  const art = document.querySelector('.art');
  new IntersectionObserver(([entry]) => {
    art.classList.toggle('offscreen', !entry.isIntersecting);
  }).observe(art);
}

// The same actions switch between still poses on devices without WebGL.
for (const button of document.querySelectorAll('[data-action]')) {
  const holder = button.closest('.model') || button.parentElement.querySelector('.model');
  const { model } = holder.dataset;
  const poster = holder.querySelector('img');
  const hero = model === 'developer';
  let timer;
  if (hero) {
    const art = holder.parentElement;
    const screenButton = art.querySelector('.screen-view');
    screenButton.hidden = false;
    screenButton.addEventListener('click', () => {
      const open = art.classList.toggle('screen-open');
      screenButton.setAttribute('aria-pressed', String(open));
      screenButton.querySelector('span').textContent = open ? 'Back to desk' : 'View screen';
      holder.dispatchEvent(new Event('screenchange'));
      if (!holder.classList.contains('ready')) updatePoster();
    });
    button.addEventListener('click', () => {
      if (art.classList.contains('screen-open')) screenButton.click();
    });
  }

  function updatePoster() {
    const screen = hero && holder.parentElement.classList.contains('screen-open');
    const variant = screen ? '-screen' : holder.classList.contains('active') ? '-active' : '';
    const path = 'assets/' + model + variant;
    const source = holder.querySelector('source');
    if (source) source.srcset = path + '-lite.webp';
    const small = !source && (touchLayout.matches || root.dataset.effects === 'lite');
    poster.src = path + (small ? '-lite' : '') + '.webp';
  }
  function setActive(active) {
    holder.classList.toggle('active', active);
    holder.dispatchEvent(new Event('scenechange'));
    if (!holder.classList.contains('ready')) updatePoster();
  }
  function endWaveAfterDelay() {
    clearTimeout(timer);
    timer = setTimeout(() => setActive(false), 1720);
  }
  button.addEventListener('click', () => {
    setActive(hero || !holder.classList.contains('active'));
    if (!hero) return;
    clearTimeout(timer);
    if (holder.classList.contains('ready') || poster.complete || !poster.decode) endWaveAfterDelay();
    else {
      // On a slow connection the alternate still can take longer to load than a wave.
      poster.decode().catch(() => {}).then(() => {
        if (holder.classList.contains('active')) endWaveAfterDelay();
      });
    }
  });
  holder.addEventListener('poster', updatePoster);
  poster.addEventListener('click', () => {
    if (model === 'campus') holder.parentElement.querySelector('.campus-visit').click();
    else button.click();
  });
  button.classList.add('enabled');
}

// One controller survives repeated changes. Turning Live 3D off stops the
// renderer without refreshing the page or losing a drafted message.
if (canAnimate) {
  const effects = document.querySelector('.effects');
  let controller, loading;
  const isLive = () => root.dataset.effects === 'live';
  function updateSwitch() {
    effects.setAttribute('aria-checked', String(isLive()));
    effects.title = isLive() ? 'Turn off live rotation and idle animations for smoother scrolling' :
      'Enable live animation and drag to rotate the models';
  }
  function changeMode(enabled, automatic = false) {
    root.dataset.effects = enabled ? 'live' : 'lite';
    try {
      if (automatic) sessionStorage.setItem('effects', 'lite');
      else {
        sessionStorage.removeItem('effects');
        localStorage.setItem('effects', root.dataset.effects);
      }
    } catch {}
    updateSwitch();
    if (controller) controller(enabled);
    else if (enabled) watchScenes();
    else scenes.disconnect();
    document.dispatchEvent(new Event('effectschange'));
  }
  effects.hidden = false;
  updateSwitch();
  effects.addEventListener('click', () => changeMode(!isLive()));

  // A link straight to About, Skills, Roadmap or Contact should not pay
  // the cost of a WebGL context until a scene approaches the viewport.
  const scenes = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    scenes.disconnect();
    if (!isLive() || loading || controller) return;
    loading = Promise.resolve(window.motionReady).then(() => import('./interaction.js')).then(module => {
      if (module && isLive()) controller = module.start(() => changeMode(false, true));
    }).catch(() => changeMode(false, true)).finally(() => { loading = null; });
  }, { rootMargin: '120px 0px' });
  function watchScenes() {
    if (!isLive()) return;
    for (const scene of document.querySelectorAll('[data-model]')) scenes.observe(scene);
  }
  if (location.hash) window.addEventListener('pageshow', watchScenes, { once: true });
  else watchScenes();
}
