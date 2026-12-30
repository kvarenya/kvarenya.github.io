// Shared by every page, so each part first checks that its elements are there.

// Dark mode switch. setTheme() is in pages/_head.html.
document.getElementById('themeToggle')?.addEventListener('click', () => {
  const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  setTheme(theme);
  try { localStorage.setItem('theme', theme); } catch (e) { /* storage is blocked */ }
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

// Show more / show less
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
  button.addEventListener('click', () => setOpen(!cards.classList.contains('open')));
});

// Copy email
const copyEmail = document.getElementById('copyEmail');
copyEmail?.addEventListener('click', async () => {
  const label = copyEmail.querySelector('span');
  try {
    await navigator.clipboard.writeText(copyEmail.dataset.email);
    label.textContent = 'Copied';
  } catch (e) {
    label.textContent = "Couldn't copy";
  }
  setTimeout(() => { label.textContent = 'Copy'; }, 2000);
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
