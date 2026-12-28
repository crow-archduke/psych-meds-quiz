// Whole-screen effects: a short blink in a colour, and TV static that builds up with every wrong guess.
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function createEffects(flash, noise) {
  const ctx = noise.getContext('2d');
  let wrong = 0, image, pixels, last = 0, seed = 1;

  function frame(now) {
    requestAnimationFrame(frame);
    if (!wrong || now - last < (still ? 400 : 40)) return;
    last = now;
    const w = Math.ceil(innerWidth / 2), h = Math.ceil(innerHeight / 2);
    if (noise.width !== w || noise.height !== h || !image) {
      noise.width = w; noise.height = h;
      image = ctx.createImageData(w, h); pixels = new Uint32Array(image.data.buffer);
    }
    seed = (Math.random() * 0xffffffff) | 1; // a new seed for every picture, so the grain never stands still
    for (let i = 0; i < pixels.length; i++) {
      seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
      const v = seed & 255;
      pixels[i] = 0xff000000 | v << 16 | v << 8 | v;
    }
    ctx.putImageData(image, 0, 0);
  }
  requestAnimationFrame(frame);

  return {
    blink(color) {
      flash.style.background = color;
      flash.animate([{ opacity: 0 }, { opacity: still ? .3 : .8, offset: .18 }, { opacity: 0 }], { duration: 480, easing: 'ease-out' });
    },
    // Each step adds a little less than the one before, so the game stays playable: 7%, 13%, 19%, ... at most 60%.
    static(count) { wrong = count; noise.style.opacity = .6 * (1 - .88 ** count); },
  };
}
