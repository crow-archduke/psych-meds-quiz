# Sleepy XR

You just woke up, your eyes are still blurry, and there is medication on the kitchen counter. Recognise as many different Czech psychiatric medicines as you can before the clock runs out.

- **Easy:** pick from 4 names, 60 seconds. **Hard:** type the brand name, 90 seconds (small typos accepted).
- After each guess the camera pans along the counter to the next box. The clock only runs while a box is waiting for an answer.
- "Rub eyes" sharpens the picture and costs 3 seconds.

Play: https://crow-archduke.github.io/psych-meds-quiz/

Plain HTML, CSS and JavaScript with three.js, no build step. Browsers block modules opened straight from disk, so serve the folder: `python3 -m http.server`.

## Files

- `game.js`: rules, clock, answers. `scene.js`: counter, boxes, camera. `data.js`: medicines and photo credits.
- `covers/`: box fronts, straightened. `vendor/three.bundle.js`: the parts of three.js r188 the game uses.

## Sources

- Brands were checked against the [SÚKL medicines database](https://opendata.sukl.gov.cz/katalog-otevrenych-dat/databaze-lecivych-pripravku-dlp), release of 23 December 2026.
- Box photos come from Wikimedia Commons, cropped and straightened. Author, licence and source for each are in `data.js` and in the game's credits. Versions of CC BY-SA photos stay under the same licence.
- Some covers are the brand's box from another country (marked * in the credits).
- Kitchen: "Low poly kitchenette pack".

Not medical advice. Not affiliated with any manufacturer.
