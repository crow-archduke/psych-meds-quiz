// The soundtrack: four stems that play in step, and what the medicines do to them.
const STEMS = ['drums', 'sub', 'tones', 'voices'];
const LOOP = 64 * 4 * 60 / 173;           // 64 bars at 173 bpm
const START = .15;                        // the files carry .4 s more than one loop, so the seam never falls on their edges
const LEVEL = { drums: 1, sub: 1, tones: .25, voices: 1 };
const VOLUME = .42;
const OPEN = 19000;                       // low-pass fully open
const db = v => 10 ** (v / 20);

export function createSound() {
  let ctx, nodes, files, starting, on = true, wanted = false, scene = {}, asleep = false;

  const fetchAll = () => files ??= Promise.all(STEMS.map(n => fetch(`assets/music/${n}.m4a`).then(r => { if (!r.ok) throw Error(n); return r.arrayBuffer(); })));

  function noiseBuffer(seconds, shape = () => 1, channels = 1) {
    const b = ctx.createBuffer(channels, seconds * ctx.sampleRate, ctx.sampleRate);
    for (let c = 0; c < channels; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * shape(i / d.length); }
    return b;
  }
  const gain = v => { const g = ctx.createGain(); g.gain.value = v; return g; };
  const filter = (type, frequency, extra = {}) => { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = frequency; for (const k in extra) f[k].value = extra[k]; return f; };
  const wave = (frequency, depth, target) => { const o = ctx.createOscillator(), g = gain(depth); o.frequency.value = frequency; o.connect(g).connect(target); o.start(); return g.gain; };

  function build(buffers) {
    const n = nodes = { gain: {} };
    // stems -> music -> tone filters -> glue (stands in for the master compressor of the mix) -> out
    n.music = gain(1); n.low = filter('lowpass', OPEN, { Q: .8 }); n.high = filter('highshelf', 1800, { gain: 0 });
    const drive = gain(2.2), glue = ctx.createDynamicsCompressor();
    glue.threshold.value = -16; glue.ratio.value = 4; glue.attack.value = .012; glue.release.value = .16; glue.knee.value = 8;
    n.out = gain(0);
    n.music.connect(n.low).connect(n.high).connect(drive).connect(glue).connect(n.out).connect(ctx.destination);
    n.wet = gain(0);
    const room = ctx.createConvolver(); room.buffer = noiseBuffer(2.6, t => (1 - t) ** 3, 2);
    n.high.connect(n.wet).connect(room).connect(n.out);

    // One control value sets the speed of every stem, so they can never drift apart.
    const speed = ctx.createConstantSource(); speed.offset.value = 1; speed.start(); n.speed = speed.offset;
    const wobble = gain(1); speed.connect(wobble); n.wow = wave(.55, 0, wobble);
    const at = ctx.currentTime + .08;
    const play = (buffer, from, to) => { const s = ctx.createBufferSource(); s.buffer = buffer; s.loop = true; s.loopStart = from; s.loopEnd = to; return s; };
    STEMS.forEach((name, i) => {
      const s = play(buffers[i], START, START + LOOP), g = n.gain[name] = gain(LEVEL[name]);
      s.playbackRate.value = 0; wobble.connect(s.playbackRate); // the control value alone decides
      s.connect(g);
      if (name === 'tones' || name === 'drums') { const shaky = gain(1); n[`shake_${name}`] = wave(name === 'tones' ? 11 : 7.2, 0, shaky.gain); g.connect(shaky).connect(n.music); } else g.connect(n.music);
      s.start(at, START);
    });

    // The people in the static whisper: the voices again, slowed down, thin and moving from side to side.
    const bar = LOOP / 64, whisper = play(buffers[3], 2 * bar, 5.9 * bar);
    whisper.playbackRate.value = .6; n.whisper = gain(0);
    const side = ctx.createStereoPanner?.() ?? gain(1); if (side.pan) wave(.13, .85, side.pan);
    whisper.connect(filter('highpass', 350)).connect(n.whisper).connect(side).connect(n.out);
    side.connect(gain(.8)).connect(room);
    whisper.start(at, 2 * bar);

    // The hiss of the white noise.
    const hiss = play(noiseBuffer(3), 0, 3); n.hiss = gain(0);
    hiss.connect(filter('highpass', 900)).connect(n.hiss).connect(n.out); hiss.start();
  }

  // Where the sound should be, given what the player has taken.
  function apply(seconds = .5) {
    if (!nodes) return;
    const s = scene, t = ctx.currentTime, to = (param, v, k = seconds) => { param.cancelScheduledValues(t); param.setTargetAtTime(v, t, k / 3); };
    let rate = 1, low = OPEN;
    if (s.sleep) { rate *= .84; low = Math.min(low, 1000); }
    if (s.opioid) { rate *= .93; low = Math.min(low, 2200); }
    if (s.stimulant) { rate *= 1.1; low = OPEN; }
    if (s.mood) rate = 1; // steady
    if (asleep) { low = 420; }
    to(nodes.speed, rate, seconds * 1.5);
    to(nodes.low.frequency, low);
    to(nodes.high.gain, (s.light || 0) * 1.7 + (s.focus ? 4 : 0));
    to(nodes.wow, s.double && !s.mood ? .035 : 0);
    to(nodes.shake_tones, s.stimulant ? .7 : 0); to(nodes.shake_drums, s.stimulant ? .3 : 0);
    to(nodes.wet.gain, s.opioid ? .55 : s.delirium ? .3 : 0);
    to(nodes.gain.drums.gain, LEVEL.drums * (s.calm ? .16 : 1));
    to(nodes.gain.sub.gain, LEVEL.sub * (s.focus ? .5 : s.mood ? 1.25 : 1));
    to(nodes.gain.tones.gain, LEVEL.tones * db((s.light || 0) * 2 + (s.calm ? 9 : 0) + (s.focus ? 4 : 0)));
    to(nodes.gain.voices.gain, s.antipsychotic ? 0 : LEVEL.voices);
    to(nodes.whisper.gain, asleep ? 0 : .3 * (s.figures || 0), 1.5);
    to(nodes.hiss.gain, asleep ? 0 : .11 * (1 - .88 ** (s.noise || 0)) * (s.calm ? .5 : 1));
    to(nodes.out.gain, VOLUME * (asleep ? .6 : 1), 1);
  }

  async function start() { // has to begin inside a tap or click, or the browser keeps it silent
    wanted = true;
    if (!on) return;
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    ctx.resume();
    if (nodes) return apply();
    starting ??= fetchAll()
      .then(list => Promise.all(list.map(b => ctx.decodeAudioData(b))))
      .then(buffers => { build(buffers); files = null; apply(); })
      .catch(error => { console.warn('No soundtrack:', error); starting = files = null; });
    await starting;
  }

  const wake = () => { if (ctx && on && wanted && !document.hidden && ctx.state !== 'running') ctx.resume(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) ctx?.suspend(); else wake(); });
  document.addEventListener('pointerdown', wake); // after a phone call or a locked screen

  return {
    start,
    preload() { if (on) fetchAll().catch(() => { files = null; }); },
    mute(off) { on = !off; if (off) ctx?.suspend(); else if (wanted) start(); },
    // `next`: the lasting effects in state.fx, plus `noise` and `figures`.
    set(next) { scene = { ...next }; apply(); },
    // On the leaflet and the results the music goes on behind closed eyes.
    asleep(yes) { if (asleep !== yes) { asleep = yes; apply(1.2); } },
    // Time skips: the record is pushed forwards or held back, and the sound drips down with the blur.
    skip(jump) {
      if (!nodes) return;
      apply(.4);
      const t = ctx.currentTime, back = nodes.speed, low = nodes.low.frequency;
      const goal = scene.sleep ? .84 : 1;
      back.cancelScheduledValues(t); back.setTargetAtTime(jump > 0 ? 1.9 : .3, t, .1); back.setTargetAtTime(goal, t + .7, .22);
      low.cancelScheduledValues(t); low.setTargetAtTime(350, t, .12); low.setTargetAtTime(scene.sleep ? 1000 : OPEN, t + 1.1, .6);
      setTimeout(() => apply(.8), 2600);
    },
    // A mistake: the music drops out for a moment behind a burst of static.
    wrong() {
      if (!nodes) return;
      const t = ctx.currentTime, m = nodes.music.gain, h = nodes.hiss.gain;
      m.cancelScheduledValues(t); m.setTargetAtTime(.04, t, .012); m.setTargetAtTime(1, t + .38, .12);
      h.cancelScheduledValues(t); h.setTargetAtTime(.2, t, .01); h.setTargetAtTime(.11 * (1 - .88 ** (scene.noise || 0)) * (scene.calm ? .5 : 1), t + .3, .15);
    },
    get debug() { return { ctx, nodes, scene }; },
  };
}
