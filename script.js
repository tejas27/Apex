const $ = (q, root = document) => root.querySelector(q);
const $$ = (q, root = document) => [...root.querySelectorAll(q)];

const progress = $('.progress span');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

// User-initiated Web Audio tribute to the high-revving 2007 V8 era.
let engineAudio;
const engineButton = $('#engineToggle');
const throttle = $('#throttle');
const rpmReadout = $('#rpmReadout');
const waveBars = $$('.waveform i');

function startEngine() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  const ctx = new AudioCtx();
  const master = ctx.createGain();
  const compressor = ctx.createDynamicsCompressor();
  const filter = ctx.createBiquadFilter();
  master.gain.value = .12;
  filter.type = 'bandpass'; filter.Q.value = 1.4; filter.frequency.value = 1050;
  master.connect(filter).connect(compressor).connect(ctx.destination);
  const oscillators = [1, 2, 3.03, 4.1].map((multiple, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = i ? 'sawtooth' : 'square';
    gain.gain.value = [.5,.23,.12,.07][i];
    osc.connect(gain).connect(master); osc.start();
    return { osc, multiple };
  });
  engineAudio = { ctx, master, filter, oscillators };
  updateEngine(Number(throttle.value));
}

function stopEngine() {
  if (!engineAudio) return;
  const { ctx, master } = engineAudio;
  master.gain.setTargetAtTime(0, ctx.currentTime, .04);
  setTimeout(() => ctx.close(), 180);
  engineAudio = null;
}

function updateEngine(rpm) {
  rpmReadout.innerHTML = `${rpm.toLocaleString()} <small>RPM</small>`;
  if (engineAudio) {
    const firingHz = rpm / 60 * 4;
    engineAudio.oscillators.forEach(({osc, multiple}) => osc.frequency.setTargetAtTime(firingHz * multiple, engineAudio.ctx.currentTime, .035));
    engineAudio.filter.frequency.setTargetAtTime(700 + (rpm - 8000) * .095, engineAudio.ctx.currentTime, .05);
  }
  waveBars.forEach((bar, i) => bar.style.height = `${14 + Math.abs(Math.sin(i * .82 + rpm / 850)) * (rpm / 230)}%`);
}

engineButton.addEventListener('click', () => {
  const active = engineButton.getAttribute('aria-pressed') === 'true';
  engineButton.setAttribute('aria-pressed', String(!active));
  engineButton.querySelector('b').textContent = active ? 'Start the V8' : 'Stop the V8';
  engineButton.querySelector('i').textContent = active ? 'Sound on' : 'Sound off';
  throttle.disabled = active;
  active ? stopEngine() : startEngine();
});
throttle.addEventListener('input', () => updateEngine(Number(throttle.value)));

addEventListener('scroll', () => {
  const max = document.documentElement.scrollHeight - innerHeight;
  progress.style.transform = `scaleX(${max ? scrollY / max : 0})`;
  if (!reducedMotion) {
    const car = $('.hero-car');
    const y = Math.min(scrollY, innerHeight) * .22;
    car.style.transform = `translate3d(${y}px, ${y * .1}px, 0)`;
  }
}, { passive: true });

const revealObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => entry.isIntersecting && entry.target.classList.add('in'));
}, { threshold: .15 });
$$('.reveal').forEach(el => revealObserver.observe(el));

const anatomy = $('.anatomy');
const anatomyNotes = $$('.anatomy-notes article');
const parts = $$('.part');
function updateAnatomy() {
  const rect = anatomy.getBoundingClientRect();
  const progress = Math.max(0, Math.min(1, -rect.top / (rect.height - innerHeight)));
  const step = Math.min(4, Math.floor(progress * 5));
  anatomyNotes.forEach((note, i) => note.classList.toggle('active', i === step));
  parts.forEach(part => {
    const index = Number(part.dataset.part);
    part.classList.toggle('explode', progress > .08);
    part.classList.toggle('dim', index !== step);
  });
}
addEventListener('scroll', updateAnatomy, { passive: true });
updateAnatomy();

const tracks = {
  monaco: { title:'MONACO GRAND PRIX', length:'3.337 km', turns:'19', type:'Street', quote:'“Precision measured in millimetres.”', path:'M126 293 C75 224 109 118 200 119 C274 120 299 171 350 157 C420 139 487 172 492 233 C497 297 435 317 406 354 C364 409 288 382 264 332 C239 280 165 346 126 293Z' },
  monza: { title:'ITALIAN GRAND PRIX', length:'5.793 km', turns:'11', type:'High speed', quote:'“The cathedral of speed.”', path:'M116 331 L132 123 Q141 89 180 95 L221 104 Q253 113 238 148 L204 227 L456 258 Q498 267 487 305 L473 348 Q463 379 427 372 L162 346 Q119 342 116 331Z' },
  suzuka: { title:'JAPANESE GRAND PRIX', length:'5.807 km', turns:'18', type:'Technical', quote:'“Rhythm, courage, consequence.”', path:'M105 259 C144 153 244 143 280 210 C306 258 214 303 262 357 C314 415 369 346 342 300 C317 260 277 294 293 235 C314 158 411 122 481 166 C530 197 498 246 453 264 C389 290 350 248 322 221' },
  silverstone: { title:'BRITISH GRAND PRIX', length:'5.891 km', turns:'18', type:'Flowing', quote:'“Where the championship began.”', path:'M117 320 L190 119 L300 161 L345 116 L485 184 L447 250 L500 301 L427 361 L341 313 L274 369 L221 309 L117 320Z' }
};

$$('.track-list button').forEach(button => button.addEventListener('click', () => {
  $$('.track-list button').forEach(b => b.setAttribute('aria-selected', String(b === button)));
  const data = tracks[button.dataset.track];
  const path = $('.track-path');
  const shadow = $('.track-shadow');
  path.style.strokeDashoffset = '2000';
  setTimeout(() => { path.setAttribute('d', data.path); shadow.setAttribute('d', data.path); path.style.strokeDashoffset = '0'; }, 180);
  $('.track-data>p').textContent = data.title;
  $('[data-stat="length"]').textContent = data.length;
  $('[data-stat="turns"]').textContent = data.turns;
  $('[data-stat="type"]').textContent = data.type;
  $('[data-stat="quote"]').textContent = data.quote;
}));

const impact = $('.impact');
let counted = false;
new IntersectionObserver(entries => {
  if (!entries[0].isIntersecting || counted) return;
  counted = true;
  $$('[data-count]').forEach(el => {
    const target = Number(el.dataset.count);
    if (reducedMotion) return el.textContent = target;
    const start = performance.now();
    const tick = now => {
      const p = Math.min(1, (now - start) / 1300);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}, { threshold: .25 }).observe(impact);
