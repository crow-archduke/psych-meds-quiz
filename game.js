const ROUNDS = 10;
const $ = id => document.getElementById(id);
let mode, deck, round, score, level, current, done, results;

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
function judge(text, med) {
  const g = norm(text);
  const accepted = [norm(med.name), norm(med.name.split(' ')[0])];
  if (accepted.includes(g)) return 'right';
  const otherBrand = [...MEDS.map(m => m.name), ...DECOYS]
    .some(n => n !== med.name && (norm(n) === g || norm(n.split(' ')[0]) === g));
  if (!otherBrand && accepted.some(a => a.length >= 5 && distance(g, a) <= 1)) return 'right';
  // Compare without the ending so Czech and Latin forms count too (sertralin, sertralinum).
  if (g.startsWith(norm(med.ingredient).slice(0, -1))) return 'ingredient';
  return 'wrong';
}

const getBest = m => { try { return +localStorage.getItem('blurred-rx-' + m) || 0; } catch { return 0; } };
const setBest = (m, v) => { try { localStorage.setItem('blurred-rx-' + m, v); } catch {} };

function show(id) {
  for (const s of ['start', 'game', 'end']) $(s).hidden = s !== id;
  if (id === 'start') {
    const e = getBest('easy'), h = getBest('hard');
    $('best').textContent = e || h ? `Your best: easy ${e}, hard ${h} out of ${ROUNDS * 3}.` : '';
  }
}

function start(m) {
  mode = m;
  deck = shuffle(MEDS).slice(0, ROUNDS);
  round = score = 0;
  results = [];
  $('blister').innerHTML = '<li></li>'.repeat(ROUNDS);
  show('game');
  nextRound();
}

function setLevel(n) {
  level = n;
  $('frame').firstChild.className = 'b' + n;
  $('worth').textContent = `Worth ${3 - n} point${n === 2 ? '' : 's'}`;
  $('sharpen').hidden = n === 2;
}

function nextRound() {
  current = deck[round];
  done = false;
  // A fresh element each round, so an unblurred picture never flashes.
  const img = new Image();
  img.className = 'b0';
  img.alt = 'Blurred medicine box';
  img.draggable = false;
  img.src = current.img;
  $('frame').replaceChildren(img);
  setLevel(0);
  $('worth').hidden = false;
  $('score').textContent = `${score} point${score === 1 ? '' : 's'}`;
  $('msg').textContent = '';
  $('reveal').hidden = true;
  [...$('blister').children].forEach((li, i) => li.classList.toggle('now', i === round));

  $('options').hidden = mode !== 'easy';
  $('typed').hidden = mode !== 'hard';
  if (mode === 'easy') {
    const wrong = shuffle([...MEDS.map(m => m.name), ...DECOYS].filter(n => n !== current.name)).slice(0, 3);
    $('options').replaceChildren(...shuffle([current.name, ...wrong]).map(name => {
      const b = document.createElement('button');
      b.textContent = name;
      b.onclick = () => finish(name === current.name, name);
      return b;
    }));
  } else {
    $('guess').value = '';
    $('guess').focus();
  }
}

function finish(right, picked) {
  if (done) return;
  done = true;
  const points = right ? 3 - level : 0;
  score += points;
  results.push({ name: current.name, points });
  const img = $('frame').firstChild;
  img.className = '';
  img.alt = `${current.name} box`;
  $('score').textContent = `${score} point${score === 1 ? '' : 's'}`;
  $('worth').hidden = $('sharpen').hidden = true;
  $('blister').children[round].classList.add(right ? 'ok' : 'no');
  for (const b of $('options').children) {
    b.disabled = true;
    if (b.textContent === current.name) b.classList.add('ok');
    else if (b.textContent === picked) b.classList.add('no');
  }
  $('typed').hidden = true;
  $('msg').textContent = right ? `Correct, +${points}` : 'Not this time. It was:';
  $('answer').textContent = current.name;
  $('facts').textContent = `${current.ingredient}, ${current.type}. ` +
    (current.czechBox ? 'This is a Czech box.' : 'Photo shows a foreign-market box, so the Czech design may differ.');
  $('credit').replaceChildren(...creditNodes(current));
  $('next').textContent = round === ROUNDS - 1 ? 'See result' : 'Next box';
  $('reveal').hidden = false;
  $('next').focus({ preventScroll: true });
  $('reveal').scrollIntoView({ block: 'nearest' });
}

function link(href, text) {
  const a = document.createElement('a');
  a.href = href; a.textContent = text; a.target = '_blank'; a.rel = 'noopener';
  return a;
}
const creditNodes = m => [link(m.source, 'Photo'), ` by ${m.author}, `, m.licenseUrl ? link(m.licenseUrl, m.license) : m.license];

function end() {
  if (score > getBest(mode)) setBest(mode, score);
  $('total').textContent = `${score} / ${ROUNDS * 3}`;
  const share = score / (ROUNDS * 3);
  $('verdict').textContent = share >= .8 ? 'You could work behind the counter.' : share >= .5 ? 'A solid eye for boxes.' : 'Blurry in every sense. Another go?';
  $('recap').replaceChildren(...results.map(r => {
    const li = document.createElement('li');
    const a = document.createElement('span'), b = document.createElement('span');
    a.textContent = r.name; b.textContent = `+${r.points}`;
    li.append(a, b);
    return li;
  }));
  show('end');
  scrollTo(0, 0);
}

document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => start(b.dataset.mode));
$('sharpen').onclick = () => { setLevel(level + 1); if (mode === 'hard') $('guess').focus(); };
$('next').onclick = () => { if (++round < ROUNDS) nextRound(); else end(); };
$('again').onclick = () => start(mode);
$('change').onclick = () => show('start');
$('typed').onsubmit = e => {
  e.preventDefault();
  const text = $('guess').value.trim();
  if (!norm(text) || done) return;
  const verdict = judge(text, current);
  if (verdict === 'right') return finish(true);
  if (verdict === 'ingredient') {
    $('msg').textContent = 'Right substance! Now the brand name on the box.';
  } else if (level < 2) {
    setLevel(level + 1);
    $('msg').textContent = `Not ${text}. Sharpened a little, try again.`;
  } else return finish(false);
  $('guess').select();
};
document.addEventListener('keydown', e => {
  if (mode === 'easy' && !$('game').hidden && !done && !e.metaKey && !e.ctrlKey && !e.altKey && /^[1-4]$/.test(e.key)) $('options').children[e.key - 1].click();
});
$('credits').replaceChildren(...MEDS.map(m => {
  const li = document.createElement('li');
  li.append(`${m.name}: `, ...creditNodes(m));
  return li;
}));
show('start');
