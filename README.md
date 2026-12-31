# Sleepy XR

You just woke up, your eyes are still blurry, and there is medication on the kitchen counter. Recognise as many different Czech psychiatric medicines as you can before the clock runs out.

- Pick one of 4 names. You have 60 seconds and one guess per box.
- Choose how often the medicines are prescribed: most commonly prescribed, intermediate, rare or VIP club. Each has its own best score.
- After each guess the camera pans along the counter to the next box. The clock only runs while a box is waiting for an answer.
- "Rub eyes" sharpens the picture and costs 3 seconds.
- Every medicine you identify has a side effect that depends on its category. Every mistake adds static, and figures appear in it.
- Three correct answers in a row give 3 extra seconds.
- Contains flashing and shaking. The start screen has a switch that reduces both.

Play: https://crow-archduke.github.io/psych-meds-quiz/

Plain HTML, CSS and JavaScript with three.js, no build step. Browsers block modules opened straight from disk, so serve the folder: `python3 -m http.server`.

## Files

- `game.js`: rules, clock, answers. `scene.js`: counter, boxes, light, camera. `eyes.js`: drifting blur and eyelids. `pills.js`: medicine categories, their colours and side effects. `effects.js`: screen blinks, static, figures, dripping blur. `sound.js`: the soundtrack and what each medicine does to it. `data.js`: medicines and photo credits.
- `covers/`: box fronts, straightened. `vendor/three.bundle.js`: the parts of three.js r188 the game uses.

## Sources

- Brands were checked against the [SÚKL medicines database](https://opendata.sukl.gov.cz/katalog-otevrenych-dat/databaze-lecivych-pripravku-dlp), release of 23 December 2026.
- Difficulty tiers use packs prescribed from January to November 2026, all versions of a brand together, from the [SÚKL eRecept open data](https://opendata.sukl.cz/katalog-otevrenych-dat/historie-predepsanych-vydanych-lecivych-pripravku-ze-systemu-erecept): over 350,000, over 100,000, over 20,000, and fewer. Hospital use is not counted.
- 24 box photos come from Wikimedia Commons, cropped and straightened. Author, licence and source for each are in `data.js` and in the game. Versions of CC BY-SA photos stay under the same licence.
- 139 product photos come from pharmacy and manufacturer websites (entries with `site` in `data.js`), cropped and straightened. They are **not** under a free licence: rights stay with their owners, including PharmData s.r.o., whose watermark many of them carry.
- Some Commons covers are the brand's box from another country (marked * in the credits).
- `assets/music/`: the soundtrack, made for this game by the project owner, as four stems of one 64-bar loop.
- `assets/shadows/`: pictures supplied by the project owner, cropped and faded.
- Kitchen: "Low poly kitchenette pack".

Not medical advice. Not affiliated with any manufacturer.
