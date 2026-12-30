// The server demo in Projects. Every request holds a thread for 10 ms, so the
// number of threads is how many requests can be worked on at the same time.
const REQUESTS = 50;
const WAIT_MS = 10;
const SLOWED = 12; // how much slower than real life the demo plays
const KEEP = 3; // results shown next to the one for a single thread

const demoGrid = document.getElementById('demoGrid');
const demoCount = document.getElementById('demoCount');
const demoLabel = document.getElementById('demoLabel');
const demoThreads = document.getElementById('demoThreads');
const demoResults = document.getElementById('demoResults');
const squares = Array.from({ length: REQUESTS }, () => demoGrid.appendChild(document.createElement('i')));
let results = []; // { threads, ms }, the single thread first, then newest last
let played = false; // whether the visitor has tried it yet
let frame = 0;

const totalMs = (threads) => Math.ceil(REQUESTS / threads) * WAIT_MS;
const threadText = (threads) => `${threads} ${threads === 1 ? 'thread' : 'threads'}`;

// Show the grid as it is `ms` after the requests arrive
function draw(threads, ms) {
  const round = Math.floor(ms / WAIT_MS);
  squares.forEach((square, i) => {
    const turn = Math.floor(i / threads);
    square.className = turn < round ? 'answered' : (turn === round && ms >= 0 ? 'working' : '');
  });
  const answered = Math.min(REQUESTS, Math.max(0, round) * threads);
  demoCount.textContent = `${answered} of ${REQUESTS} answered, ${Math.max(0, Math.round(ms))} ms`;
}

function finish(threads) {
  const ms = totalMs(threads);
  draw(threads, ms);
  if (!played) demoCount.textContent += '. Now give it more threads.';
  const others = results.filter((r) => r.threads !== 1 && r.threads !== threads);
  if (threads !== 1) others.push({ threads, ms });
  results = [{ threads: 1, ms: totalMs(1) }, ...others.slice(-KEEP)];
  demoResults.replaceChildren(...[...results].sort((a, b) => a.threads - b.threads).map((r) => {
    const row = document.createElement('li');
    row.classList.toggle('latest', r.threads === threads);
    const bar = document.createElement('span');
    bar.style.width = `${(100 * r.ms) / totalMs(1)}%`;
    const time = document.createElement('b');
    time.textContent = `${r.ms} ms`;
    row.append(threadText(r.threads), bar, time);
    return row;
  }));
}

function run() {
  cancelAnimationFrame(frame);
  const threads = Number(demoThreads.value);
  if (lessMotion.matches) { // set in js/site.js
    finish(threads);
    return;
  }
  const start = performance.now();
  const step = (now) => {
    const ms = Math.max(0, now - start) / SLOWED;
    if (ms >= totalMs(threads)) {
      finish(threads);
      return;
    }
    draw(threads, ms);
    frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
}

demoThreads.addEventListener('input', () => {
  played = true;
  cancelAnimationFrame(frame);
  demoLabel.textContent = threadText(Number(demoThreads.value));
  draw(1, -1);
});
demoThreads.addEventListener('change', run); // let go of the slider to run it
document.getElementById('demoRun').addEventListener('click', () => {
  played = true;
  run();
});

// Play once with a single thread when the demo comes into view
draw(1, -1);
new IntersectionObserver((entries, observer) => {
  if (!entries.some((entry) => entry.isIntersecting)) return;
  observer.disconnect();
  if (results.length === 0) run();
}, { threshold: 0.6 }).observe(demoGrid);
