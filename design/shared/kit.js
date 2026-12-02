// Shared mock content and behaviour for the five design concepts.
// Each design page supplies its own markup (via template functions) and CSS.

const DESIGNS = [
  { slug: '1-studio-night', name: 'Studio Night', closeness: 5,
    thesis: 'The homage. A night-time TV studio: glossy navy glass panels, chunky outlined answer frames, contestant plates and a lit stage staircase.' },
  { slug: '2-podium-row', name: 'Podium Row', closeness: 4,
    thesis: 'The set itself. The question hangs on a big overhead screen and the players stand behind chrome podiums that flood with the colour of their pick at Close.' },
  { slug: '3-marquee', name: 'Marquee', closeness: 3,
    thesis: 'Saturday-night variety show. Velvet curtain, a bulb-chased marquee sign, cream ticket answers with casino-chip numbers.' },
  { slug: '4-jelly', name: 'Jelly', closeness: 2,
    thesis: 'The console menu, circa 2002. Deep-blue particle haze, glossy gel capsules for answers, bubbles for players.' },
  { slug: '5-on-air', name: 'On Air', closeness: 1,
    thesis: 'A modern broadcast graphics package. Drenched teal, skewed white slabs, a score bug and contestant cards, with wipes instead of fades.' },
];

// Round 2: iterations of the three winners + two new directions in the same live-TV vibe.
const DESIGNS_R2 = [
  { slug: '1-studio-night-ii', name: 'Studio Night II', closeness: 5,
    thesis: 'The homage, pushed. The contestant column is the scoreboard: at Close every plate floods with its player’s pick, then the column widens into the standings and re-sorts.' },
  { slug: '2-marquee-ii', name: 'Marquee II', closeness: 3,
    thesis: 'The variety show, staged. A gold proscenium frames the whole screen, the answers are ticket stubs, and at the reveal the house curtain parts on the standings.' },
  { slug: '3-on-air-ii', name: 'On Air II', closeness: 1,
    thesis: 'The broadcast, gone live. Contestants are camera feeds whose name straps take the colour of their pick, and a ticker writes headlines from the rank changes.' },
  { slug: '4-big-board', name: 'Big Board', closeness: 2,
    thesis: 'Seventies prime time. A striped brown-and-orange set around a big answer board whose panels flip over at Close to show their points.' },
  { slug: '5-arena', name: 'Arena', closeness: 2,
    thesis: 'The stadium big screen. An LED wall with a visible pixel grille and a crawling ticker; the answers are lanes, and at the reveal the picks race across them.' },
];

// Round 3: five directions inside Studio Night.
const DESIGNS_R3 = [
  { slug: '1-full-volume', name: 'Full Volume', closeness: 5,
    thesis: 'Studio Night, bolder. Answers become solid slabs of colour, the lights sweep in the option colours, and the reveal crushes the wrong answers and lifts the right ones.' },
  { slug: '2-studio-2004', name: 'Studio 2004', closeness: 5,
    thesis: 'Studio Night as a 2004 console game: a low-poly set with flat lighting, chunky chamfered frames in faceted chrome with a travelling shine, and glossy plastic answer slabs.' },
  { slug: '3-studio-now', name: 'Studio Now', closeness: 3,
    thesis: 'Studio Night as a broadcast would build it today: an LED-volume backdrop, flat dark panels with hairlines, a wide modern display face, smooth blur-and-scale motion.' },
  { slug: '4-after-dark', name: 'After Dark', closeness: 3,
    thesis: 'Studio Night, cinematic. A near-black stage in haze with one warm key light; at Close the lights cut on the wrong answers and snap on over the right ones.' },
  { slug: '5-cel-shaded', name: 'Cel Shaded', closeness: 4,
    thesis: 'Studio Night drawn as a cartoon: thick ink outlines, flat two-tone shading, a halftone backdrop and squash-and-stretch on every reveal.' },
];

const QUIZ = {
  title: 'Friday Night Trivia',
  index: 4,
  total: 10,
  code: 'K7PRWX',
  text: 'Which planet has the most confirmed moons?',
  options: [
    { text: 'Saturn', points: 1000 },
    { text: 'Jupiter', points: 250 },
    { text: 'Uranus', points: 0 },
    { text: 'Neptune', points: 0 },
    { text: 'Mars', points: 0 },
    { text: 'Earth', points: -200 },
  ],
};

// pb/pa: board row before/after this question. rb/ra: rank before/after (ties share a rank).
const PLAYERS = [
  { name: 'Kwame',   avatar: 2,  pick: 0, before: 2500, gain: 1000, total: 3500, rb: 2, ra: 1, pb: 1, pa: 0, answered: true },
  { name: 'Fatima',  avatar: 6,  pick: 0, before: 2250, gain: 1000, total: 3250, rb: 3, ra: 2, pb: 2, pa: 1, answered: true },
  { name: 'Jonas',   avatar: 0,  pick: 1, before: 2750, gain: 250,  total: 3000, rb: 1, ra: 3, pb: 0, pa: 2, answered: true },
  { name: 'Lotte',   avatar: 11, pick: 0, before: 1500, gain: 1000, total: 2500, rb: 7, ra: 4, pb: 6, pa: 3, answered: true },
  { name: 'Sem',     avatar: 4,  pick: 2, before: 2250, gain: 0,    total: 2250, rb: 3, ra: 5, pb: 3, pa: 4, answered: false },
  { name: 'Yuki',    avatar: 8,  pick: 1, before: 2000, gain: 250,  total: 2250, rb: 5, ra: 5, pb: 4, pa: 5, answered: true },
  { name: 'Bram',    avatar: 13, pick: 4, before: 1750, gain: 0,    total: 1750, rb: 6, ra: 7, pb: 5, pa: 6, answered: true },
  { name: 'Marieke', avatar: 9,  pick: 5, before: 1000, gain: -200, total: 800,  rb: 8, ra: 8, pb: 7, pa: 7, answered: false },
];

const ME = PLAYERS[1]; // Fatima's phone
const byBefore = [...PLAYERS].sort((a, b) => a.pb - b.pb);
const answeredCount = PLAYERS.filter((p) => p.answered).length;

// Placeholder avatars, as shipped: a coloured circle with a number.
const AV = ['#e8524a', '#f39a2b', '#f2c94c', '#6fcf57', '#27ae60', '#2bb5a8', '#2d9cdb', '#3d63dd',
            '#7b4fd6', '#b44fd6', '#e0559d', '#f07575', '#a0785a', '#5b7c99', '#8aa63a', '#d4774a'];
const avatar = (p) =>
  `<svg class="av" viewBox="0 0 64 64" role="img" aria-label="${p.name}'s avatar"><circle cx="32" cy="32" r="32" fill="${AV[p.avatar]}"/><text x="32" y="43" text-anchor="middle" font-size="30" font-weight="800" fill="#fff" font-family="system-ui,sans-serif">${p.avatar + 1}</text></svg>`;

const ICON = {
  up: '<svg class="ic" viewBox="0 0 12 12" aria-hidden="true"><path d="M6 1.5 11 10H1z" fill="currentColor"/></svg>',
  down: '<svg class="ic" viewBox="0 0 12 12" aria-hidden="true"><path d="M6 10.5 1 2h10z" fill="currentColor"/></svg>',
  same: '<svg class="ic" viewBox="0 0 12 12" aria-hidden="true"><rect x="2" y="5" width="8" height="2" rx="1" fill="currentColor"/></svg>',
  check: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  next: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  replay: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};

const pts = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
const score = (n) => (n > 0 ? 'pos' : n < 0 ? 'neg' : 'zero');
const pickers = (i) => PLAYERS.filter((p) => p.pick === i);
// --ci: per-colour ink, for designs whose text sits directly on the option colour.
const optVars = (i) => `--c:var(--c${(i % 8) + 1});--ci:var(--i${(i % 8) + 1}, #fff)`;
const rowVars = (p) => `--b:${p.pb};--a:${p.pa};--from:${p.before};--to:${p.total}`;
const moveIcon = (p) => {
  const d = p.rb - p.ra;
  if (d > 0) return `<span class="mv up" aria-label="up ${d}">${ICON.up}${d}</span>`;
  if (d < 0) return `<span class="mv down" aria-label="down ${-d}">${ICON.down}${-d}</span>`;
  return `<span class="mv same" aria-label="no change">${ICON.same}</span>`;
};
// Rank shows the old value until the board settles, then the new one.
const rank = (p) => `<span class="rk-b">${p.rb}</span><span class="rk-a">${p.ra}</span>`;
// Animated total: CSS counts from --from to --to once the board settles.
const total = () => `<span class="count"></span>`;
const mini = (list) => list.map(avatar).join('');

const mount = (sel, html) => { document.querySelector(sel).innerHTML = html; };

function galleryHead(slug, fonts, list = DESIGNS) {
  const i = list.findIndex((d) => d.slug === slug);
  const d = list[i];
  const prev = list[(i + list.length - 1) % list.length];
  const next = list[(i + 1) % list.length];
  document.title = `${d.name} · Quiz designs`;
  return `
  <nav class="g-nav" aria-label="Designs">
    <a href="index.html">All five</a>
    <span><a href="${prev.slug}.html">← ${prev.name}</a><a href="${next.slug}.html">${next.name} →</a></span>
  </nav>
  <header class="g-head">
    <div>
      <h1><span class="g-n">${i + 1}</span>${d.name}</h1>
      <p>${d.thesis}</p>
    </div>
    <dl class="g-spec">
      <div><dt>Option colours</dt><dd class="g-sw">${[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `<i style="background:var(--c${n})"></i>`).join('')}</dd></div>
      <div><dt>Type</dt><dd>${fonts}</dd></div>
      <div><dt>Closeness to Buzz!</dt><dd class="g-close" aria-label="${d.closeness} of 5">${[1, 2, 3, 4, 5].map((n) => `<i class="${n <= d.closeness ? 'on' : ''}"></i>`).join('')}</dd></div>
    </dl>
  </header>`;
}

function playReveal(frame) {
  clearTimeout(frame.t1); clearTimeout(frame.t2); clearTimeout(frame.t3);
  const all = ['is-revealed', 'is-board', 'is-settled'];
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return frame.classList.add(...all);
  frame.classList.remove(...all);
  void frame.offsetWidth;
  frame.t1 = setTimeout(() => frame.classList.add('is-revealed'), 250);
  frame.t2 = setTimeout(() => frame.classList.add('is-board'), 1300);
  frame.t3 = setTimeout(() => frame.classList.add('is-settled'), 2400);
}

function wire() {
  document.querySelectorAll('[data-reveal]').forEach((frame) => {
    new IntersectionObserver(([e], o) => {
      if (e.isIntersecting) { playReveal(frame); o.disconnect(); }
    }, { threshold: 0.5 }).observe(frame);
  });
  document.querySelectorAll('[data-replay]').forEach((b) =>
    b.addEventListener('click', () => b.dataset.replay.split(' ').forEach((id) => playReveal(document.getElementById(id)))));
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.js-pick');
    if (!b) return;
    b.closest('[data-picks]').querySelectorAll('.js-pick').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  });
}

// Standard frame captions + replay button, shared by every design page.
const frames = ({ tvq, tvr, phone }) => `
  <main class="g-board">
    <figure class="g-fig g-wide">
      <div class="tv" id="tvq"><div class="scr">${tvq}</div></div>
      <figcaption>TV · question, <b>PC control</b> (host bar along the bottom)</figcaption>
    </figure>
    <div class="g-row">
      <figure class="g-fig g-wide">
        <div class="tv is-revealed is-board is-settled" id="tvr" data-reveal><div class="scr">${tvr}</div></div>
        <figcaption>TV · reveal + scoreboard, <b>phone control</b> (no bar)
          <button class="g-replay" type="button" data-replay="tvr">${ICON.replay}Replay reveal</button></figcaption>
      </figure>
      <figure class="g-fig g-narrow">
        <div class="phone" data-picks><div class="scr">${phone}</div></div>
        <figcaption>Player phone · answering (tap to change pick)</figcaption>
      </figure>
    </div>
  </main>`;

// Round 2 layout: both TV frames full width, then the phone answering and the phone at reveal.
const frames2 = ({ tvq, tvr, phone, phoneR }) => `
  <main class="g-board">
    <figure class="g-fig">
      <div class="tv" id="tvq"><div class="scr">${tvq}</div></div>
      <figcaption>TV · question, <b>PC control</b> (host bar along the bottom)</figcaption>
    </figure>
    <figure class="g-fig">
      <div class="tv is-revealed is-board is-settled" id="tvr" data-reveal><div class="scr">${tvr}</div></div>
      <figcaption>TV · reveal + scoreboard, <b>phone control</b> (no bar)
        <button class="g-replay" type="button" data-replay="tvr phr">${ICON.replay}Replay reveal</button></figcaption>
    </figure>
    <div class="g-phones">
      <figure class="g-fig">
        <div class="phone" data-picks><div class="scr">${phone}</div></div>
        <figcaption>Player phone · answering (tap to change pick)</figcaption>
      </figure>
      <figure class="g-fig">
        <div class="phone is-revealed is-board is-settled" id="phr" data-reveal><div class="scr">${phoneR}</div></div>
        <figcaption>Player phone · reveal (own row highlighted)</figcaption>
      </figure>
    </div>
  </main>`;
