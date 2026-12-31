import { createStage } from './scene.js';
import { createEyes } from './eyes.js';
import { createEffects } from './effects.js';
import { createSound } from './sound.js';
import { KINDS, kindOf } from './pills.js';

const SECONDS = 60;
const RUB_COST = 3;
// On arrival, after rubbing your eyes once, and twice. The title gets extra blur on top of the whole scene.
const BLUR = [{ scene: .006, title: 1 }, { scene: .0045, title: .6 }, { scene: .003, title: .33 }];
const CLEAR = { scene: 0, title: 0 }, ASLEEP = { scene: .022, title: 1 };
const STREAK = 3, STREAK_BONUS = 3;
const BRIGHTER = .11, BRIGHTEST = 5; // each antidepressant adds a step of light, up to five

// How often the medicines are prescribed. The numbers match `tier` in data.js; 0 is everything.
const TIERS = ['All medicines', 'Most commonly prescribed', 'Intermediate', 'Rare', 'VIP club'];
const inTier = t => t ? MEDS.filter(m => m.tier === t) : MEDS;

const $ = id => document.getElementById(id);
const wait = ms => new Promise(r => setTimeout(r, ms));
const body = document.body.classList;

// Everything about the running game. `live` means a blurred box is waiting for an answer: only then does time pass.
export const state = { deck: [], index: 0, level: 0, left: 0, noise: 0, live: false, results: [], run: 0, tier: 0, streak: 0, whirl: 0, fx: {} };
let stage, eyes, effects, buzz;
export const sound = createSound();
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

// Every tier keeps its own best score.
const bestKey = () => state.tier ? `sleepy-xr-best-${state.tier}` : 'sleepy-xr-easy';
const getBest = () => { try { return +localStorage.getItem(bestKey()) || 0; } catch { return 0; } };
const setBest = v => { try { localStorage.setItem(bestKey(), v); } catch {} };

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
  sound.asleep(id !== 'game');
  if (id !== 'game') {
    body.remove('shaking'); eyes?.lids('asleep'); eyes?.focus(ASLEEP); }
}

function drawClock() {
  const share = Math.min(1, Math.max(0, state.left / SECONDS));
  $('wedge').style.strokeDasharray = `${share * 100} 100`;
  // The hand sweeps back towards twelve as the coloured wedge shrinks.
  $('tick-hand').setAttribute('transform', `rotate(${share * 360 + state.whirl} 50 50)`);
  $('clock').classList.toggle('late', state.left <= 10);
  $('clock').classList.toggle('paused', !state.live);
  $('clock').setAttribute('aria-label', `${Math.ceil(Math.max(0, state.left))} seconds left`);
}

let before = 0;
function tick(now) {
  const dt = Math.min(1, (now - before) / 1000); before = now;
  if (state.live) {
    state.left -= dt * pace();
    state.whirl *= Math.exp(-dt * 3.2); // after a time skip the hand spins and settles
    if (state.left <= 0) timeUp();
    drawClock();
  }
  requestAnimationFrame(tick);
}

// --- side effects -------------------------------------------------------------
// state.fx counts for how many more boxes each lasting effect holds. `light`, `shield`, `drip` and `double` are its own flags.
const pace = () => state.fx.sleep ? .6 : state.fx.opioid ? .7 : 1;
function sight() {
  if (state.fx.stimulant) return CLEAR;
  const { scene, title } = BLUR[state.level], k = state.fx.focus ? .5 : 1;
  return { scene: scene * k, title: title * k };
}

// Bring everything the player sees in line with state.fx and state.noise.
function sync() {
  const fx = state.fx;
  eyes.heavy(!!fx.sleep); eyes.steady(!!fx.mood); eyes.light(1 + BRIGHTER * (fx.light || 0));
  stage.calm(!!fx.calm);
  body.toggle('calm', !!fx.calm); body.toggle('warm', !!fx.opioid);
  effects.static(state.noise, fx.calm ? .5 : 1);
  // From the second mistake on somebody joins with every mistake.
  const figures = fx.antipsychotic ? 0 : Math.min(4, Math.max(state.noise - 1, fx.delirium ? 3 : 0));
  effects.figures(figures);
  sound.set({ ...fx, noise: state.noise, figures });
  const rows = Object.keys(KINDS).filter(k => KINDS[k].boxes && fx[k]).map(k => [k, `${fx[k]} ${fx[k] === 1 ? 'box' : 'boxes'}`]);
  if (fx.double) rows.push(['alcohol', 'next mistake']);
  if (fx.shield && !fx.mood) rows.push(['mood', 'next time skip']);
  $('active').replaceChildren(...rows.map(([k, left]) => { const li = document.createElement('li'); li.append(dot(k), `${KINDS[k].short}: ${left}`); return li; }));
}

function wearOff() {
  for (const k in KINDS) if (KINDS[k].boxes && state.fx[k]) state.fx[k]--;
}

function take(kind) {
  const fx = state.fx;
  if (KINDS[kind].boxes) fx[kind] = KINDS[kind].boxes;
  if (kind === 'benzo') fx.drip = true;
  if (kind === 'antidepressant') fx.light = Math.min(BRIGHTEST, (fx.light || 0) + 1);
  if (kind === 'dementia') state.noise = 0;
  if (kind === 'mood') fx.shield = true;
  if (kind === 'alcohol') fx.double = true;
  if (kind === 'antipsychotic') fx.delirium = 0;
  if (kind === 'delirium') fx.antipsychotic = 0;
}

function bonus(text) {
  $('bonus').textContent = text;
  $('bonus').animate([{ opacity: 0 }, { opacity: 1, offset: .12 }, { opacity: 1, offset: .7 }, { opacity: 0 }], 2000);
}

// A benzodiazepine shows itself at the next box: the clock jumps by -5 to +8 seconds while the blur drips away.
async function skipTime() {
  const run = state.run, box = state.index;
  state.fx.drip = false;
  if (state.fx.shield) {
    state.fx.shield = false; sync();
    bonus('±0 s');
  } else {
    const jumps = [-5, -4, -3, -2, 2, 3, 4, 5, 6, 7, 8], jump = jumps[Math.floor(Math.random() * jumps.length)];
    state.left = Math.max(3, state.left + jump);
    state.whirl = Math.sign(jump) * 900;
    bonus(`${jump > 0 ? '+' : '−'}${Math.abs(jump)} s`);
    sound.skip(jump);
  }
  if (state.fx.stimulant) return;
  effects.drip();
  eyes.focus({ scene: 0, title: .3 });
  await wait(3200);
  if (run === state.run && box === state.index && state.live) eyes.focus(sight());
}

function shake(on) {
  on &&= !$('gentle').checked;
  body.toggle('shaking', on);
  clearInterval(buzz);
  if (!navigator.vibrate) return; // iPhones have no vibration for web pages
  if (on) { const ring = () => navigator.vibrate([500, 200, 500, 200]); ring(); buzz = setInterval(ring, 1400); } else if (buzz) { navigator.vibrate(0); buzz = 0; }
}

function dot(kind) { const i = document.createElement('i'); i.className = 'dot'; i.style.background = KINDS[kind].color; return i; }

function say(text, kind = '') { $('msg').textContent = text; $('msg').className = kind; }
const countUp = () => { $('count').textContent = `Identified: ${state.results.filter(r => r.right).length}`; };

async function start() {
  const run = ++state.run;
  sound.start();
  stage.clear();
  const tier = +$('tier').value;
  Object.assign(state, { tier, deck: shuffle(inTier(tier)), index: 0, level: 0, left: SECONDS, noise: 0, live: false, results: [], streak: 0, whirl: 0, fx: {} });
  effects.stopDrip();
  shake(false);
  sync();
  note();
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

// What the pill does, in place of the two small buttons while they are of no use.
function note(kind) {
  $('effect').hidden = !kind; $('bar').hidden = !!kind;
  if (kind) { const s = document.createElement('span'); s.textContent = `Possible side effect: ${KINDS[kind].text}`; $('effect').replaceChildren(dot(kind), s); }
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
  note();
  eyes.focus(sight());
  say('Which medicine is this?');
  state.live = true;
  controls(true);
  if (state.fx.stimulant) { shake(true); $('rub').disabled = true; }
  if (state.fx.drip) skipTime();
  if (state.deck[state.index + 1]) cover(state.deck[state.index + 1]);
}

function reveal(right, picked) {
  state.live = false;
  state.whirl = 0;
  shake(false);
  effects.stopDrip();
  wearOff();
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
    const kind = kindOf(current());
    note(kind);
    body.add('shining'); // the pill lights up the gloom
    await stage.flyPill(KINDS[kind].color);
    body.remove('shining');
    if (run !== state.run) return;
    effects.blink(KINDS[kind].color);
    take(kind); sync();
    if (++state.streak % STREAK === 0) { state.left += STREAK_BONUS; drawClock(); bonus(`+${STREAK_BONUS} s`); }
    await wait(450);
  } else {
    state.streak = 0;
    if (picked) { // skipping a box is not a wrong guess
      effects.blink('#ff0000');
      state.noise += state.fx.double ? 2 : 1;
      state.fx.double = false;
    }
    sync();
    if (picked) sound.wrong();
    await wait(1900);
  }
  if (run !== state.run) return;
  if (++state.index === state.deck.length) return finish();
  const img = await cover(current());
  if (run !== state.run) return;
  state.level = 0;
  stage.place(state.index, img, current().title);
  eyes.focus(sight());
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
  $('verdict').textContent = `You correctly identified ${hits} of ${state.results.length} ${state.results.length === 1 ? 'medicine' : 'medicines'}.${state.index === state.deck.length ? ' That was every box on the counter.' : ''}${record ? ' This is your highest score so far.' : ''}`;
  $('doses').replaceChildren(...state.results.map(({ med, right }) => {
    const tr = document.createElement('tr'), name = cell('th', med.name);
    name.scope = 'row';
    tr.className = right ? 'hit' : 'miss';
    const type = cell('td', med.type);
    type.prepend(dot(kindOf(med)));
    tr.append(name, cell('td', med.ingredient), type, cell('td', right ? '1' : '0'));
    return tr;
  }));
  const met = new Set(state.results.filter(r => r.right).map(r => kindOf(r.med)));
  $('met-table').hidden = !met.size;
  $('met').replaceChildren(...kindRows([...met]));
  $('total').textContent = hits;
  $('max').textContent = getBest();
  $('max-name').textContent = `Maximum daily dose (your best, ${TIERS[state.tier]})`;
  show('end');
  $('end').scrollTop = 0;
  $('again').focus({ preventScroll: true });
}

const kindRows = kinds => kinds.map(k => {
  const tr = document.createElement('tr'), name = cell('th', KINDS[k].name), text = KINDS[k].text;
  name.scope = 'row'; name.prepend(dot(k));
  tr.append(name, cell('td', text[0].toUpperCase() + text.slice(1)));
  return tr;
});
$('all-kinds').append(...kindRows(Object.keys(KINDS)));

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
$('shop-photos').hidden = !MEDS.some(m => m.site);
$('ticks').innerHTML = Array.from({ length: 12 }, (_, i) => `<line x1="50" y1="8" x2="50" y2="${i % 3 ? 12 : 16}" transform="rotate(${i * 30} 50 50)"/>`).join('');

$('go').onclick = $('again').onclick = start;
$('back').onclick = () => show('start');
$('skip').onclick = () => answer(false);
$('rub').onclick = () => {
  if (!state.live || state.level === 2) return;
  state.left -= RUB_COST;
  state.level++;
  eyes.focus(sight());
  eyes.rub();
  $('rub').disabled = state.level === 2;
};
function setSound(yes) {
  $('sound').checked = yes; $('mute').textContent = yes ? 'Sound off' : 'Sound on';
  sound.mute(!yes);
  try { localStorage.setItem('sleepy-xr-sound', +yes); } catch {}
}
$('sound').onchange = () => setSound($('sound').checked);
$('mute').onclick = () => setSound(!$('sound').checked);
let quiet = false;
try { quiet = localStorage.getItem('sleepy-xr-sound') === '0'; } catch {}
if (quiet) setSound(false);
document.addEventListener('keydown', e => {
  if (e.target.tagName === 'SELECT') return; // letters pick an option there
  if (e.key.toLowerCase() === 'm' && !e.metaKey && !e.ctrlKey && !e.altKey) return setSound(!$('sound').checked);
  if (state.live && !e.metaKey && !e.ctrlKey && !e.altKey && /^[1-4]$/.test(e.key)) $('options').children[e.key - 1].click();
});

$('tier').append(...TIERS.map((name, t) => new Option(`${name} (${inTier(t).length} boxes)`, t)));
try { $('tier').value = TIERS[localStorage.getItem('sleepy-xr-tier')] ? localStorage.getItem('sleepy-xr-tier') : 0; } catch {}
$('tier').onchange = () => { try { localStorage.setItem('sleepy-xr-tier', $('tier').value); } catch {} };

// "Less flashing and shaking": on from the start for people whose device asks for less motion, and remembered.
let saved = null;
try { saved = localStorage.getItem('sleepy-xr-gentle'); } catch {}
$('gentle').checked = saved ? saved === '1' : matchMedia('(prefers-reduced-motion: reduce)').matches;
$('gentle').onchange = () => {
  effects?.gentle($('gentle').checked);
  try { localStorage.setItem('sleepy-xr-gentle', +$('gentle').checked); } catch {}
};

show('start');
requestAnimationFrame(tick);
try {
  stage = await createStage($('view'));
  eyes = createEyes($('world'), $('lids'), stage);
  effects = createEffects($('flash'), $('static'), $('crowd'), $('drip'));
  effects.gentle($('gentle').checked);
  show('start');
  sound.preload();
  $('go').disabled = false;
  $('go').textContent = 'Wake up';
} catch (error) {
  console.error(error);
  $('go').textContent = 'Not available';
  $('trouble').textContent = 'The 3D kitchen could not load. Reload the page, or try a browser with WebGL turned on.';
}
