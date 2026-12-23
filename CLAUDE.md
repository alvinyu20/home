# CLAUDE.md: home

Alvin's home page: a 3D island where each site he has built is a landmark. Public repo, plain static files, no build step. GitHub Pages serves `main`; a push is a deploy. All paths are relative because the site lives under `/home/`.

| File | What |
|---|---|
| `index.html` | The page, and the only list of sites (`<ul id="sites">`). Everything else reads from it. |
| `style.css` | Layout and page colours. The background colour `--sea` is the sea itself. |
| `js/main.js` | Connects the list, name labels and pointer/touch/keyboard input to the island. |
| `js/island.js` | Ground, roads, trees, light for each time of day, camera, render loop. |
| `js/landmarks.js` | One builder per landmark, their positions (`LANDMARKS`) and spare lots (`LOTS`). |
| `js/launch.js` | Phones: throws the current card's landmark up out of the ground (slab, shockwave, debris). |
| `js/kit.js` | Modelling helpers. Shapes are merged into one mesh per material to keep draw calls low. |
| `vendor/three.min.js` | three.js 0.188 plus `RoundedBoxGeometry` and `mergeGeometries`, bundled with esbuild. |

## Rules
- Keep the empty `.nojekyll` file. It tells GitHub Pages to publish these files as they are, with no Jekyll build. That build needs GitHub Actions, which stopped working for this account on 2026-12-22, so without the file pushes may not publish. No run shows in the Actions tab: check the live site instead.
- Add or remove a site only when Alvin asks. Not every repo belongs on the page.
- Every site has a symbol (inline svg, matching its landmark) and a description of what it does for the reader, starting with a verb and at most three lines on desktop. Check it against the site itself.
- After changing a css or js file, bump its `?v=` everywhere it is loaded, so returning visitors don't get a stale mix. `kit.js` holds shared materials: every import of it must use the same address, and the same goes for `landmarks.js`.
- Phones: the card on screen always has its landmark raised, and the map must visibly react when the card changes. The ground that rises is `plot` in `LANDMARKS`.
- The list must fit a 1280x720 window with little or no scrolling, and must work with no WebGL.
- Respect reduced motion (`still` in the code): no animation, no camera glides.
- `index.html#debug` exposes `window.island` for tests and screenshots.
- After a visual change, look at it at 1440x800 and 390x844, in day, sunset and night. `og.jpg` is a 1200x630 screenshot; retake it if the island changes a lot.
