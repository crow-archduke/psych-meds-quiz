import { createStage } from './scene.js';

const SECONDS = { easy: 60, hard: 90 };
const RUB_COST = 3;
// Blur as a share of the box width: on arrival, after rubbing your eyes once, and twice.
const BLUR = [.012, .0065, .003];

const $ = id => document.getElementById(id);
const wait = ms => new Promise(r => setTimeout(r, ms));
const body = document.body.classList;

// Everything about the running game. `live` means a blurred box is waiting for an answer: only then does time pass.
export const state = { mode: '', deck: [], index: 0, level: 0, left: 0, live: false, results: [], run: 0 };
let stage;
const current = () => state.deck[state.index];
const names = () => [...MEDS.map(m => m.name), ...DECOYS];

const shuffle = list => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

function distance(a, b) {
  let row = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++)
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

// "right", "ingredient" (active substance instead of the brand) or "wrong"
export function judge(text, med) {
  const g = norm(text);
  const accepted = [norm(med.name), norm(med.name.split(' ')[0])];
  if (accepted.includes(g)) return 'right';
  const otherBrand = names().some(n => n !== med.name && (norm(n) === g || norm(n.split(' ')[0]) === g));
  if (!otherBrand && accepted.some(a => a.length >= 5 && distance(g, a) <= 1)) return 'right';
  // Compare without the ending so Czech and Latin forms count too (sertralin, sertralinum).
  if (g.startsWith(norm(med.ingredient).slice(0, -1))) return 'ingredient';
  return 'wrong';
}

const getBest = m => { try { return +localStorage.getItem('sleepy-xr-' + m) || 0; } catch { return 0; } };
const setBest = (m, v) => { try { localStorage.setItem('sleepy-xr-' + m, v); } catch {} };

const images = new Map();
function cover(med) {
  if (!images.has(med)) {
    const img = new Image();
    img.src = med.cover;
    images.set(med, img.decode().then(() => img));
  }
  return images.get(med);
}

function show(id) {
  for (const s of ['start', 'game', 'end']) $(s).hidden = s !== id;
  $('clock').toggleAttribute('hidden', id !== 'game');
  body.toggle('playing', id === 'game');
  body.toggle('asleep', id !== 'game');
  if (id === 'start') {
    const e = getBest('easy'), h = getBest('hard');
    $('best').textContent = e || h ? `Your best: ${e} on easy, ${h} on hard.` : 'The clock only runs while a box is waiting for your answer.';
  }
}

function drawClock() {
  const total = SECONDS[state.mode], share = Math.max(0, state.left / total);
  $('wedge').style.strokeDasharray = `${share * 100} 100`;
  // The hand sweeps back towards twelve as the coloured wedge shrinks.
  $('tick-hand').setAttribute('transform', `rotate(${share * 360} 50 50)`);
  $('clock').classList.toggle('late', state.left <= 10);
  $('clock').classList.toggle('paused', !state.live);
  $('clock').setAttribute('aria-label', `${Math.ceil(Math.max(0, state.left))} seconds left`);
}

let before = 0;
function tick(now) {
  const dt = Math.min(1, (now - before) / 1000); before = now;
  if (state.live) {
    state.left -= dt;
    if (state.left <= 0) timeUp();
    drawClock();
  }
  requestAnimationFrame(tick);
}

function say(text, kind = '') { $('msg').textContent = text; $('msg').className = kind; }
const countUp = () => { $('count').textContent = `${state.results.filter(r => r.right).length} recognised`; };

async function start(mode) {
  const run = ++state.run;
  stage.clear();
  Object.assign(state, { mode, deck: shuffle(MEDS), index: 0, left: SECONDS[mode], live: false, results: [] });
  show('game');
  body.add('shut');
  countUp(); drawClock();
  controls(false);
  say('Good morning…');
  const first = cover(current());
  await Promise.all([first, wait(900)]);
  if (run !== state.run) return;
  stage.place(0, await first, BLUR[0]);
  stage.panTo(0);
  body.remove('shut');
  await wait(900);
  if (run === state.run) ask();
}

function controls(on) {
  const easy = state.mode === 'easy';
  $('options').hidden = !easy;
  $('typed').hidden = easy;
  for (const el of $('typed').querySelectorAll('input,button')) el.disabled = !on;
  for (const b of $('options').children) b.disabled = !on;
  $('rub').disabled = !on || state.level === 2;
  $('skip').disabled = !on;
}

function deal() {
  const wrong = shuffle(names().filter(n => n !== current().name)).slice(0, 3);
  $('options').replaceChildren(...shuffle([current().name, ...wrong]).map(name => {
    const b = document.createElement('button');
    b.textContent = name;
    b.onclick = () => answer(name === current().name, name);
    return b;
  }));
}

function ask() {
  state.level = 0;
  if (state.mode === 'easy') deal();
  $('guess').value = '';
  say('Which one is this?');
  state.live = true;
  controls(true);
  if (state.mode === 'hard') $('guess').focus({ preventScroll: true });
  if (state.deck[state.index + 1]) cover(state.deck[state.index + 1]);
}

function reveal(right, picked) {
  state.live = false;
  state.results.push({ med: current(), right });
  stage.blur(0);
  controls(false);
  for (const b of $('options').children) {
    if (b.textContent === current().name) b.classList.add('ok');
    else if (b.textContent === picked) b.classList.add('no');
  }
  countUp(); drawClock();
}

async function answer(right, picked) {
  if (!state.live) return;
  const run = state.run;
  reveal(right, picked);
  say(`${right ? 'Yes' : 'No'}, ${current().name}: ${current().ingredient}`, right ? 'ok' : 'no');
  await wait(right ? 1100 : 1900);
  if (run !== state.run) return;
  if (++state.index === state.deck.length) return finish('You recognised your way through the whole counter.');
  const img = await cover(current());
  if (run !== state.run) return;
  stage.place(state.index, img, BLUR[0]);
  say('');
  $('options').replaceChildren(...Array.from({ length: 4 }, () => { const b = document.createElement('button'); b.disabled = true; b.textContent = '\u00a0'; return b; }));
  $('guess').value = '';
  body.add('panning');
  await stage.panTo(state.index);
  body.remove('panning');
  if (run === state.run) ask();
}

async function timeUp() {
  const run = state.run;
  state.left = 0;
  reveal(false);
  say(`Time's up. That was ${current().name}.`, 'no');
  await wait(2000);
  if (run === state.run) finish();
}

function finish(note) {
  const hits = state.results.filter(r => r.right).length, record = hits > getBest(state.mode);
  if (record) setBest(state.mode, hits);
  $('total').textContent = `${hits} recognised`;
  $('verdict').textContent = [note, record ? 'A new best.' : `Your best is ${getBest(state.mode)}.`].filter(Boolean).join(' ');
  $('recap').replaceChildren(...state.results.map(({ med, right }) => {
    const li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span');
    li.className = right ? 'hit' : 'miss';
    b.textContent = med.name;
    s.textContent = `${med.ingredient}, ${med.type}`;
    li.append(b, s);
    return li;
  }));
  show('end');
  $('end').scrollTop = 0;
  $('again').focus({ preventScroll: true });
}

function link(href, text) {
  const a = document.createElement('a');
  a.href = href; a.textContent = text; a.target = '_blank'; a.rel = 'noopener';
  return a;
}
$('credits').replaceChildren(...MEDS.map(m => {
  const li = document.createElement('li');
  li.append(`${m.name}${m.czechBox ? '' : '*'}: `, link(m.source, 'photo'), ` by ${m.author}, `, m.licenseUrl ? link(m.licenseUrl, m.license) : m.license);
  return li;
}));
$('ticks').innerHTML = Array.from({ length: 12 }, (_, i) => `<line x1="50" y1="8" x2="50" y2="${i % 3 ? 12 : 16}" transform="rotate(${i * 30} 50 50)"/>`).join('');

document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => start(b.dataset.mode));
$('again').onclick = () => start(state.mode);
$('change').onclick = () => show('start');
$('skip').onclick = () => answer(false);
$('rub').onclick = () => {
  if (!state.live || state.level === 2) return;
  state.left -= RUB_COST;
  stage.blur(BLUR[++state.level]);
  $('rub').disabled = state.level === 2;
  if (state.mode === 'hard') $('guess').focus({ preventScroll: true });
};
$('typed').onsubmit = e => {
  e.preventDefault();
  const text = $('guess').value.trim();
  if (!norm(text) || !state.live) return;
  const verdict = judge(text, current());
  if (verdict !== 'ingredient') return answer(verdict === 'right');
  say('Right substance! Now the brand on the box.');
  $('guess').select();
};
document.addEventListener('keydown', e => {
  if (state.mode === 'easy' && state.live && !e.metaKey && !e.ctrlKey && !e.altKey && /^[1-4]$/.test(e.key)) $('options').children[e.key - 1].click();
});

show('start');
$('best').textContent = 'Finding the kitchen…';
requestAnimationFrame(tick);
try {
  stage = await createStage($('view'));
  document.querySelectorAll('[data-mode]').forEach(b => { b.disabled = false; });
  show('start');
} catch (error) {
  console.error(error);
  $('best').textContent = 'The 3D kitchen could not load. Reload the page, or try a browser with WebGL turned on.';
}
