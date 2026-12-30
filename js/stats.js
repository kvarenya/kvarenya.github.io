// Private visitor stats, using GoatCounter. Put your site code between the quotes:
// for https://mysite.goatcounter.com it is 'mysite'. Leave it empty to stop counting.
const SITE_CODE = 'kvarenya';

// Clicks worth knowing about, and the name each one gets on the dashboard
const CLICKS = {
  'a[href$=".pdf"]': 'Opened the resume',
  'a[href*="linkedin.com"]': 'Opened LinkedIn',
  'a[href="https://github.com/kvarenya"]': 'Opened GitHub',
  'a[href*="/http_server"]': 'Opened the server code',
  'a[href*="orcid.org"]': 'Opened ORCiD',
  'a[href^="mailto:"]': 'Pressed the email link',
  '#copyEmail': 'Copied the email',
  '#demoRun': 'Ran the server demo',
};
const READ_MS = 3000; // how long a section stays in view before it counts as read

if (SITE_CODE) {
  document.getElementById('statsNote').hidden = false; // tell visitors

  Object.entries(CLICKS).forEach(([selector, name]) => {
    document.querySelectorAll(selector).forEach((element) => {
      element.dataset.goatcounterClick = name;
      element.dataset.goatcounterTitle = name;
    });
  });

  const timers = new Map();
  const reader = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => {
      clearTimeout(timers.get(target));
      if (!isIntersecting) return;
      timers.set(target, setTimeout(() => {
        reader.unobserve(target);
        const name = `Read ${target.querySelector('h2').textContent}`;
        window.goatcounter?.count?.({ event: true, path: name, title: name, referrer: '' });
      }, READ_MS));
    });
  }, { rootMargin: '-50% 0px -50% 0px' }); // the section in the middle of the screen
  document.querySelectorAll('section[id]').forEach((section) => reader.observe(section));

  const counter = document.createElement('script');
  counter.dataset.goatcounter = `https://${SITE_CODE}.goatcounter.com/count`;
  counter.src = 'https://gc.zgo.at/count.js';
  counter.async = true;
  document.head.append(counter);
}
