// Whole-screen effects: blinks in a colour, TV static, figures in the static, and blur that drips off the view.
const FIGURES = 9, WIDE = 6; // picture 6 has words in it: shown larger and further in, so they can be read
const wait = ms => new Promise(r => setTimeout(r, ms));
const between = (a, b) => a + Math.random() * (b - a);
// Corners of the view, as the middle of a figure in % of the screen.
const CORNERS = [[9, 24], [91, 34], [8, 62], [92, 64]];

export function createEffects(flash, noise, crowd, drip) {
  const ctx = noise.getContext('2d');
  // The same grain lies over the figures and is multiplied with them, so that they consist of static themselves.
  const grain = document.createElement('canvas'), grainCtx = grain.getContext('2d');
  let level = 0, haunted = 0, image, pixels, last = 0, seed = 1, gentle = false;

  function frame(now) {
    requestAnimationFrame(frame);
    if ((!level && now > haunted) || now - last < (gentle ? 400 : 40)) return;
    last = now;
    const w = Math.ceil(innerWidth / 2), h = Math.ceil(innerHeight / 2);
    if (noise.width !== w || noise.height !== h || !image) {
      noise.width = grain.width = w; noise.height = grain.height = h;
      image = ctx.createImageData(w, h); pixels = new Uint32Array(image.data.buffer);
    }
    seed = (Math.random() * 0xffffffff) | 1; // a new seed for every picture, so the grain never stands still
    for (let i = 0; i < pixels.length; i++) {
      seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
      const v = seed & 255;
      pixels[i] = 0xff000000 | v << 16 | v << 8 | v;
    }
    ctx.putImageData(image, 0, 0);
    if (now < haunted) grainCtx.drawImage(noise, 0, 0);
  }
  requestAnimationFrame(frame);

  // Four places for figures, one per corner. Each stands still, trembles, and now and then zaps away.
  const figures = CORNERS.map(corner => {
    const el = document.createElement('div'), img = document.createElement('img');
    img.alt = ''; el.append(img); crowd.append(el);
    const f = { el, img, corner, on: false, next: 0 };
    f.put = (dx = 0, dy = 0) => { el.style.left = `${corner[0] + dx}%`; el.style.top = `${corner[1] + dy}%`; };
    f.put();
    return f;
  });
  crowd.append(grain);
  const look = f => {
    const taken = figures.map(o => o.pic);
    do f.pic = 1 + Math.floor(Math.random() * FIGURES); while (taken.includes(f.pic));
    f.el.classList.toggle('wide', f.pic === WIDE);
    f.img.src = `assets/shadows/${f.pic}.webp`;
  };
  async function zap(f) {
    f.busy = true;
    for (let i = 0; i < 3; i++) { f.put(between(-7, 7), between(-8, 8)); await wait(45); }
    if (Math.random() < .4) { // out of the view, and back later as somebody else
      f.put(f.corner[0] < 50 ? -45 : 45, between(-10, 10));
      await wait(between(900, 3200));
      if (f.on) look(f);
      f.put(between(-4, 4), between(-5, 5));
    }
    f.next = performance.now() + between(1200, 5000);
    f.busy = false;
  }
  setInterval(() => {
    if (gentle || document.hidden) return;
    for (const f of figures) if (f.on && !f.busy && performance.now() > f.next) zap(f);
  }, 100);

  return {
    gentle(on) { gentle = on; crowd.classList.toggle('gentle', on); },
    blink(color) {
      flash.style.background = color;
      flash.animate([{ opacity: 0 }, { opacity: gentle ? .22 : .8, offset: gentle ? .4 : .18 }, { opacity: 0 }], { duration: gentle ? 1100 : 480, easing: 'ease-out' });
    },
    // Each step adds a little less than the one before, so the game stays playable: 7%, 13%, 19%, ... at most 60%.
    static(count, share = 1) { level = count; noise.style.opacity = .6 * (1 - .88 ** count) * share; },
    // How many figures stand in the corners (0 to 4). Those who leave melt into a blur.
    figures(count) {
      haunted = count ? Infinity : Math.min(haunted, performance.now() + 2000); // those who leave need grain until they are gone
      const order = figures.filter(f => f.on), free = figures.filter(f => !f.on).sort(() => Math.random() - .5);
      while (order.length > count) { const f = order.pop(); f.on = false; f.el.classList.remove('on'); }
      while (order.length < count) {
        const f = free.pop(); order.push(f);
        f.on = true; f.next = performance.now() + between(1500, 5000);
        f.el.className = 'on'; look(f);
      }
    },
    // The blur breaks into wet layers that slide down and off the screen.
    drip() {
      const columns = innerWidth < 700 ? 5 : 8, width = 100 / columns;
      const layers = [];
      for (let c = 0; c < columns; c++) for (const [top, height, late] of [[-6, 62, 900], [44, 64, 0]]) {
        const el = document.createElement('i'), cut = between(-16, 14), wide = width * between(1.35, 2.3), mid = (c + .5) * width + between(-3, 3);
        el.style.cssText = `left:${mid - wide / 2}%;width:${wide}%;top:${top}%;height:${height + cut}%;border-radius:0 0 50% 50%/0 0 ${between(14, 34)}% ${between(14, 34)}%`;
        drip.append(el); layers.push(el);
        const delay = late + between(0, 1300);
        (gentle
          ? el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1500, delay, fill: 'both' })
          : el.animate([{ transform: 'none' }, { transform: 'translateY(4%) scaleY(1.05)', offset: .35 }, { transform: 'translateY(210%) scaleY(1.5)' }], { duration: between(900, 1600), delay, easing: 'cubic-bezier(.6,0,.9,.6)', fill: 'both' })
        ).finished.then(() => el.remove(), () => {});
      }
      this.stopDrip = () => layers.forEach(l => l.remove());
    },
    stopDrip() {},
  };
}
