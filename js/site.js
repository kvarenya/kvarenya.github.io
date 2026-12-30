// Shared by every page, so each part first checks that its elements are there.

const lessMotion = matchMedia('(prefers-reduced-motion: reduce)');

// Tidy the address: /cv.html becomes /cv, and /index.html becomes /
const canonical = document.querySelector('link[rel="canonical"]')?.href;
if (canonical?.startsWith(`${location.origin}/`)) {
  const tidy = canonical + location.search + location.hash;
  if (tidy !== location.href) history.replaceState(history.state, '', tidy);
}

// Dark mode switch. The new colours spread out from the button where the browser
// supports it. setTheme() is in pages/_head.html.
const root = document.documentElement;
const themeToggle = document.getElementById('themeToggle');
themeToggle?.addEventListener('click', () => {
  const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('theme', theme); } catch (e) { /* storage is blocked */ }
  if (lessMotion.matches || !document.startViewTransition) {
    setTheme(theme);
    return;
  }
  const button = themeToggle.getBoundingClientRect();
  const x = button.left + button.width / 2;
  const y = button.top + button.height / 2;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  root.classList.add('theming');
  const change = document.startViewTransition(() => setTheme(theme));
  change.ready.then(() => root.animate(
    { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
    { duration: 550, easing: 'ease-in-out', pseudoElement: '::view-transition-new(root)' },
  )).catch(() => { /* skipped, for example by a second press */ });
  change.finished.finally(() => root.classList.remove('theming'));
});

// Follow the device's own light and dark setting, unless the visitor has used the switch
const deviceDark = matchMedia('(prefers-color-scheme: dark)');
deviceDark.addEventListener('change', () => {
  let saved = null;
  try { saved = localStorage.getItem('theme'); } catch (e) { /* storage is blocked */ }
  if (!saved) setTheme(deviceDark.matches ? 'dark' : 'light');
});

// Phone menu
const nav = document.getElementById('nav');
const menuToggle = document.getElementById('menuToggle');
if (nav && menuToggle) {
  const setMenu = (open) => {
    nav.classList.toggle('open', open);
    menuToggle.setAttribute('aria-expanded', open);
  };
  menuToggle.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  document.addEventListener('click', (e) => {
    if (!nav.contains(e.target) || e.target.closest('a')) setMenu(false);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
}

// On phones, the header slides away while scrolling down and comes back on the way up.
// Inside a section it shows that section's name, and a slim strip with it stays in view.
if (nav) {
  const sectionName = document.getElementById('logoSection');
  const reading = new IntersectionObserver((entries) => {
    entries.filter((entry) => entry.isIntersecting).forEach((entry) => {
      const title = entry.target.querySelector('h2')?.textContent;
      if (title) sectionName.textContent = title;
      nav.classList.toggle('named', Boolean(title));
    });
  }, { rootMargin: '-20% 0px -75% 0px' });
  document.querySelectorAll('section').forEach((section) => reading.observe(section));

  nav.addEventListener('click', (e) => {
    if (!matchMedia('(max-width: 768px)').matches || !nav.matches('.away.named')) return;
    e.preventDefault(); // the first tap on the strip only brings the header back
    nav.classList.remove('away');
  });
  nav.addEventListener('focusin', (e) => {
    if (e.target.matches(':focus-visible')) nav.classList.remove('away'); // reached with the keyboard
  });

  let lastY = scrollY;
  addEventListener('scroll', () => {
    const y = Math.max(0, Math.min(scrollY, root.scrollHeight - innerHeight)); // ignore the iPhone bounce
    if (y < 60) nav.classList.remove('named');
    if (Math.abs(y - lastY) < 8) return;
    nav.classList.toggle('away', y > lastY && y > 80);
    lastY = y;
  }, { passive: true });
}

// Show more / show less, sliding the extra cards in and out
document.querySelectorAll('.show-more').forEach((button) => {
  const cards = button.previousElementSibling;
  const extra = cards.querySelectorAll('.card-extra').length;
  const setOpen = (open) => {
    cards.classList.toggle('open', open);
    button.textContent = open ? 'Show less' : `Show ${extra} more`;
    button.setAttribute('aria-expanded', open);
  };
  setOpen(false);
  button.hidden = extra === 0;
  button.addEventListener('click', async () => {
    if (cards.classList.contains('moving')) return;
    const opening = !cards.classList.contains('open');
    const from = cards.offsetHeight;
    setOpen(opening);
    if (lessMotion.matches) return;
    const to = cards.offsetHeight;
    cards.classList.add('open', 'moving'); // keep the extra cards visible while they slide away
    await cards.animate(
      { height: [`${from}px`, `${to}px`] },
      { duration: 380, easing: 'cubic-bezier(.2, .7, .2, 1)' },
    ).finished;
    cards.classList.remove('moving');
    cards.classList.toggle('open', opening);
  });
});

// Copy email
const copyEmail = document.getElementById('copyEmail');
copyEmail?.addEventListener('click', async () => {
  const label = copyEmail.querySelector('span');
  try {
    await navigator.clipboard.writeText(copyEmail.dataset.email);
    label.textContent = 'Copied';
    copyEmail.classList.add('copied');
  } catch (e) {
    label.textContent = 'Couldn’t copy';
  }
  setTimeout(() => {
    label.textContent = 'Copy';
    copyEmail.classList.remove('copied');
  }, 2000);
});

// Mark the section being read in the menu
const sectionLinks = [...document.querySelectorAll('.nav-links a[href^="#"]')];
if (sectionLinks.length) {
  const observer = new IntersectionObserver((entries) => {
    entries.filter((entry) => entry.isIntersecting).forEach((entry) => {
      sectionLinks.forEach((a) => a.classList.toggle('current', a.hash === `#${entry.target.id}`));
    });
  }, { rootMargin: '-40% 0px -55% 0px' });
  document.querySelectorAll('section').forEach((section) => observer.observe(section));
}

// iPhones only show the pressed-in style when something is listening for touches
document.addEventListener('touchstart', () => {}, { passive: true });

// Keyboard shortcuts: D for dark mode, C to copy the email, 1 to 6 for the menu
const email = document.querySelector('a[href^="mailto:"]')?.href.replace('mailto:', '');
const note = document.createElement('p');
note.className = 'note';
note.setAttribute('role', 'status');
document.body.append(note);
let noteTimer;
function showNote(text) {
  note.textContent = text;
  note.classList.add('on');
  clearTimeout(noteTimer);
  noteTimer = setTimeout(() => note.classList.remove('on'), 2500);
}
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  const key = e.key.toLowerCase();
  if (key === 'd') themeToggle?.click();
  if (key === 'c' && email) {
    navigator.clipboard.writeText(email).then(() => showNote('Email copied'), () => showNote('Couldn’t copy the email'));
  }
  if (/^[1-6]$/.test(key)) document.querySelectorAll('.nav-links a')[key - 1]?.click();
});
