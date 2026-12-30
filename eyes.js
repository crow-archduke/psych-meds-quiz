// The player's eyes: blur over the whole view that hunts for focus, and heavy lids with soft edges.
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// How far the lids are open, as the gap between lid and mid-view in % of the height.
const LIDS = { shut: -4, asleep: 26, awake: 45 }, HEAVY = 33;

export function createEyes(world, lids, stage) {
  const [upper, lower] = lids.querySelectorAll('path');
  let blur = 0, blurGoal = 0, title = 0, titleGoal = 0, open = LIDS.shut, openGoal = LIDS.asleep, speed = 2.5, droop = 0, nextDroop = 5, last = 0, t = 0, heavy = false, steady = 0, steadyGoal = 0, light = 1, lightGoal = 1;

  // The eye opening is an almond. Wide open, its corners lie far outside the screen; closing brings them into view.
  function draw(gap) {
    const out = 50 * Math.min(1, Math.max(0, (gap - 14) / 31)) - 3, left = -out, right = 100 + out;
    const lid = (edge, curve) => `M-60 ${edge}V50H${left}Q50 ${curve} ${right} 50H160V${edge}Z`;
    upper.setAttribute('d', lid(-30, 50 - 2 * gap));
    lower.setAttribute('d', lid(130, 50 + 2 * gap));
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.25, (now - last) / 1000); last = now; t += dt;

    const follow = still ? 1 : 1 - Math.exp(-dt * 8);
    blur += (blurGoal - blur) * follow; title += (titleGoal - title) * follow;
    steady += (steadyGoal - steady) * follow; light += (lightGoal - light) * follow;
    // Focus drifts in and out and now and then nearly catches, but never does.
    const hunt = still ? 1 : 1 + (1 - steady) * (.19 * Math.sin(t * 1.15) + .1 * Math.sin(t * 2.6 + 1) - .08 * Math.max(0, Math.sin(t * .47)) ** 6);
    const px = blur * hunt * stage.boxPixels();
    world.style.filter = [px > .15 && `blur(${px.toFixed(2)}px)`, light > 1.005 && `brightness(${light.toFixed(3)})`].filter(Boolean).join(' ') || 'none';
    stage.blurTitle(title * (1 + (hunt - 1) * .6));

    const goal = heavy && openGoal === LIDS.awake ? HEAVY : openGoal;
    open += (goal - open) * (still ? 1 : 1 - Math.exp(-dt * speed));
    if (!still && openGoal === LIDS.awake) {
      nextDroop -= dt;
      if (nextDroop < -2.6) nextDroop = 3.5 + Math.random() * 4;
      // One slow, heavy half-blink: down over most of its length, then back up.
      droop = nextDroop < 0 ? Math.sin(Math.PI * Math.min(1, -nextDroop / 2.6) ** .8) ** 2 * 12 : 0;
    } else droop = 0;
    draw(open - droop + (still ? 0 : Math.sin(t * .8) * 1.2));
  }
  requestAnimationFrame(frame);

  return {
    // `scene`: blur over everything, as a share of the box width. `title`: extra blur on the name, 1 = unreadable.
    focus({ scene, title }) { blurGoal = scene; titleGoal = title; },
    heavy(on) { heavy = on; },
    steady(on) { steadyGoal = +on; },
    light(amount) { lightGoal = amount; },
    lids(name, pace = 2.5) { openGoal = LIDS[name]; speed = pace; },
    async rub() {
      if (still) return;
      this.lids('shut', 16);
      await new Promise(r => setTimeout(r, 260));
      if (openGoal === LIDS.shut) this.lids('awake', 7);
    },
  };
}
