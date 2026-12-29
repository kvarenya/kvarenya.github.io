// Shared by every page. Every block checks its elements exist.

// Theme toggle
const root = document.documentElement;
document.getElementById('themeToggle')?.addEventListener('click', () => {
  const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  root.setAttribute('data-theme', next);
  document.querySelector('meta[name=theme-color]').content = next === 'dark' ? '#1c1b18' : '#f0eee6';
  try { localStorage.setItem('theme', next); } catch (e) {}
});

// Phone menu
const nav = document.getElementById('nav');
const menu = document.getElementById('menuToggle');
function setMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', open);
}
if (nav && menu) {
  menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('click', (e) => { if (!nav.contains(e.target)) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
}

// Show more / show less
document.querySelectorAll('.btn-view-all').forEach((button) => {
  const grid = button.closest('.container').querySelector('.collapsible-grid');
  const hidden = grid.querySelectorAll('.grid-item-hidden').length;
  const more = `Show ${hidden} more`;
  button.textContent = more;
  button.hidden = hidden === 0;
  button.addEventListener('click', () => {
    const open = grid.classList.toggle('expanded');
    button.textContent = open ? 'Show less' : more;
    button.setAttribute('aria-expanded', open);
  });
});

// Copy email
const copy = document.getElementById('copyEmail');
copy?.addEventListener('click', async () => {
  const label = copy.querySelector('span');
  try {
    await navigator.clipboard.writeText(copy.dataset.email);
    label.textContent = 'Copied';
  } catch (e) {
    label.textContent = 'Press and hold to copy';
  }
  setTimeout(() => { label.textContent = 'Copy'; }, 2000);
});

// Underline the section being read
const links = [...document.querySelectorAll('.nav-links a[href^="#"]')];
if (links.length && 'IntersectionObserver' in window) {
  const seen = new IntersectionObserver((entries) => {
    entries.filter((e) => e.isIntersecting).forEach((e) => {
      links.forEach((a) => a.classList.toggle('current', a.hash === '#' + e.target.id));
    });
  }, { rootMargin: '-40% 0px -55% 0px' });
  document.querySelectorAll('section').forEach((s) => seen.observe(s));
}
