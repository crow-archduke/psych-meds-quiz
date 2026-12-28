import { createStage } from './scene.js';
import { createEyes } from './eyes.js';
import { createEffects } from './effects.js';

const SECONDS = 60;
const RUB_COST = 3;
// On arrival, after rubbing your eyes once, and twice. The title gets extra blur on top of the whole scene.
const BLUR = [{ scene: .006, title: 1 }, { scene: .0045, title: .6 }, { scene: .003, title: .33 }];
const CLEAR = { scene: 0, title: 0 }, ASLEEP = { scene: .022, title: 1 };
const PILLS = ['#ff2d55', '#ff7a00', '#ffd500', '#5dff2e', '#00ffb3', '#00d5ff', '#2f6bff', '#8a3dff', '#ff3df2'];

const $ = id => document.getElementById(id);
const wait = ms => new Promise(r => setTimeout(r, ms));
const body = document.body.classList;

// Everything about the running game. `live` means a blurred box is waiting for an answer: only then does time pass.
export const state = { deck: [], index: 0, level: 0, left: 0, wrong: 0, live: false, results: [], run: 0 };
let stage, eyes, effects, pill;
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

const getBest = () => { try { return +localStorage.getItem('sleepy-xr-easy') || 0; } catch { return 0; } };
const setBest = v => { try { localStorage.setItem('sleepy-xr-easy', v); } catch {} };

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
  if (id !== 'game') { eyes?.lids('asleep'); eyes?.focus(ASLEEP); }
}

function drawClock() {
  const share = Math.max(0, state.left / SECONDS);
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
const countUp = () => { $('count').textContent = `Identified: ${state.results.filter(r => r.right).length}`; };

async function start() {
  const run = ++state.run;
  stage.clear();
  effects.static(0);
  Object.assign(state, { deck: shuffle(MEDS), index: 0, level: 0, left: SECONDS, wrong: 0, live: false, results: [] });
  show('game');
  eyes.lids('shut', 6);
  countUp(); drawClock();
  blank();
  controls(false);
  say('Good morning.');
  const first = cover(current());
  await Promise.all([first, wait(900)]);
  if (run !== state.run) return;
  stage.place(0, await first, current().title);
  stage.panTo(0);
  eyes.focus(BLUR[0]);
  eyes.lids('awake', 2.2);
  await wait(1100);
  if (run === state.run) ask();
}

function controls(on) {
  for (const b of $('options').children) b.disabled = !on;
  $('rub').disabled = !on || state.level === 2;
  $('skip').disabled = !on;
}

// Four empty lines keep the panel the same height while the camera moves.
function blank() {
  $('options').replaceChildren(...Array.from({ length: 4 }, () => { const b = document.createElement('button'); b.disabled = true; b.textContent = '\u00a0'; return b; }));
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
  deal();
  say('Which medicine is this?');
  state.live = true;
  controls(true);
  if (state.deck[state.index + 1]) cover(state.deck[state.index + 1]);
}

function reveal(right, picked) {
  state.live = false;
  state.results.push({ med: current(), right });
  eyes.focus(CLEAR);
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
  say(`${right ? 'Correct.' : 'Incorrect.'} ${current().name} (${current().ingredient})`, right ? 'ok' : 'no');
  if (right) {
    pill = shuffle(PILLS.filter(c => c !== pill))[0]; // never the same colour twice in a row
    body.add('shining'); // the pill lights up the gloom
    await stage.flyPill(pill);
    body.remove('shining');
    if (run !== state.run) return;
    effects.blink(pill);
    await wait(450);
  } else {
    if (picked) { // skipping a box is not a wrong guess
      effects.blink('#ff0000');
      effects.static(++state.wrong);
    }
    await wait(1900);
  }
  if (run !== state.run) return;
  if (++state.index === state.deck.length) return finish();
  const img = await cover(current());
  if (run !== state.run) return;
  stage.place(state.index, img, current().title);
  eyes.focus(BLUR[0]);
  say('');
  blank();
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

const cell = (tag, text) => { const c = document.createElement(tag); c.textContent = text; return c; };

function finish() {
  const hits = state.results.filter(r => r.right).length, record = hits > getBest();
  if (record) setBest(hits);
  $('verdict').textContent = `You correctly identified ${hits} of ${state.results.length} ${state.results.length === 1 ? 'medicine' : 'medicines'}.${record ? ' This is your highest score so far.' : ''}`;
  $('doses').replaceChildren(...state.results.map(({ med, right }) => {
    const tr = document.createElement('tr'), name = cell('th', med.name);
    name.scope = 'row';
    tr.className = right ? 'hit' : 'miss';
    tr.append(name, cell('td', med.ingredient), cell('td', med.type), cell('td', right ? '1' : '0'));
    return tr;
  }));
  $('total').textContent = hits;
  $('max').textContent = getBest();
  show('end');
  $('end').scrollTop = 0;
  $('again').focus({ preventScroll: true });
}

function link(href, text) {
  const a = document.createElement('a');
  a.href = href; a.textContent = text; a.target = '_blank'; a.rel = 'noopener';
  return a;
}
$('credits').replaceChildren(...MEDS.filter(m => m.license).map(m => {
  const li = document.createElement('li');
  li.append(`${m.name}${m.czechBox ? '' : '*'}: `, link(m.source, 'photo'), ` by ${m.author}, `, m.licenseUrl ? link(m.licenseUrl, m.license) : m.license);
  return li;
}));
$('shops').append(...MEDS.filter(m => m.site).flatMap((m, i) => [i ? ', ' : '', link(m.source, m.name)]), '.');
$('ticks').innerHTML = Array.from({ length: 12 }, (_, i) => `<line x1="50" y1="8" x2="50" y2="${i % 3 ? 12 : 16}" transform="rotate(${i * 30} 50 50)"/>`).join('');

$('go').onclick = $('again').onclick = start;
$('back').onclick = () => show('start');
$('skip').onclick = () => answer(false);
$('rub').onclick = () => {
  if (!state.live || state.level === 2) return;
  state.left -= RUB_COST;
  eyes.focus(BLUR[++state.level]);
  eyes.rub();
  $('rub').disabled = state.level === 2;
};
document.addEventListener('keydown', e => {
  if (state.live && !e.metaKey && !e.ctrlKey && !e.altKey && /^[1-4]$/.test(e.key)) $('options').children[e.key - 1].click();
});

show('start');
requestAnimationFrame(tick);
try {
  stage = await createStage($('view'));
  eyes = createEyes($('world'), $('lids'), stage);
  effects = createEffects($('flash'), $('static'));
  show('start');
  $('go').disabled = false;
  $('go').textContent = 'Wake up';
} catch (error) {
  console.error(error);
  $('go').textContent = 'Not available';
  $('trouble').textContent = 'The 3D kitchen could not load. Reload the page, or try a browser with WebGL turned on.';
}
