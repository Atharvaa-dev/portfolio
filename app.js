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
window.matchMedia('(max-width: 740px)').addEventListener('change', () => setMenu(false));

const navLinks = document.querySelectorAll('nav a, .talk');
let current;
function markSection() {
  const atBottom = window.innerHeight + window.scrollY >= root.scrollHeight - 2;
  const active = atBottom ? sections.at(-1) : sections.filter(section =>
    section.getBoundingClientRect().top <= Math.max(100, window.innerHeight * .3)
  ).at(-1);
  if (!active || active === current) return;
  current = active;
  for (const link of navLinks) {
    if (link.hash === '#' + current.id) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
window.addEventListener('scroll', markSection, { passive: true });
window.addEventListener('resize', markSection);
markSection();

const email = document.querySelector('.email a');
const feedback = document.querySelector('.feedback');
document.querySelector('.copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(email.textContent);
    feedback.textContent = 'Email copied';
  } catch {
    const selection = window.getSelection();
    selection.selectAllChildren(email);
    feedback.textContent = 'Email selected. Use Copy to save it.';
  }
});
const form = document.querySelector('form');
form.addEventListener('submit', event => {
  event.preventDefault();
  const data = new FormData(form);
  const body = data.get('message').trim() + '\n\n' + data.get('name').trim() + '\n' + data.get('email');
  window.location.href = email.href + '?subject=' + encodeURIComponent('Portfolio enquiry from ' + data.get('name').trim()) +
    '&body=' + encodeURIComponent(body);
});

// Each preview link still opens the full screenshot if dialogs are unavailable.
const gallery = document.querySelector('dialog');
const previews = [...document.querySelectorAll('.preview')];
let index = 0;
function showPreview(position) {
  index = (position + previews.length) % previews.length;
  const link = previews[index];
  const image = gallery.querySelector('.shot');
  image.alt = link.dataset.caption;
  image.src = link.href;
  gallery.querySelector('h3').textContent = link.closest('article').querySelector('h3').textContent;
  gallery.querySelector('[role=status]').textContent = (index + 1) + ' of ' + previews.length;
  if (!gallery.open) gallery.showModal();
}
if (gallery.showModal) {
  previews.forEach((link, position) => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      showPreview(position);
    });
  });
  gallery.querySelector('.close').addEventListener('click', () => gallery.close());
  gallery.querySelector('.previous').addEventListener('click', () => showPreview(index - 1));
  gallery.querySelector('.next').addEventListener('click', () => showPreview(index + 1));
  gallery.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') showPreview(index - 1);
    if (event.key === 'ArrowRight') showPreview(index + 1);
  });
  gallery.addEventListener('click', event => {
    if (event.target === gallery) gallery.close();
  });
}

// The page and all links work before Three.js is downloaded, including on file://.
if (location.protocol !== 'file:' && 'IntersectionObserver' in window && 'WebGL2RenderingContext' in window) {
  import('./interaction.js').then(({ start }) => start()).catch(() => {
    // Keep the still renders when a browser blocks WebGL or module loading.
  });
}
