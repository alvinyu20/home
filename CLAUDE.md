# CLAUDE.md: home

Alvin's home page: a 3D island where each site he has built is a landmark. Public repo, plain static files, no build step. GitHub Pages serves `main`; a push is a deploy. All paths are relative because the site lives under `/home/`.

| File | What |
|---|---|
| `index.html` | The page, and the only list of sites (`<ul id="sites">`). Everything else reads from it. |
| `style.css` | Layout and page colours. The background colour `--sea` is the sea itself. |
| `js/main.js` | Connects the list, name labels and pointer/touch/keyboard input to the island. |
| `js/island.js` | Ground, roads, trees, light for each time of day, camera, render loop. |
| `js/landmarks.js` | One builder per landmark, their positions (`LANDMARKS`) and spare lots (`LOTS`). |
| `js/kit.js` | Modelling helpers. Shapes are merged into one mesh per material to keep draw calls low. |
| `vendor/three.min.js` | three.js 0.188 plus `RoundedBoxGeometry` and `mergeGeometries`, bundled with esbuild. |

## Rules
- Add or remove a site only when Alvin asks. Not every repo belongs on the page.
- Every site has a symbol (inline svg, matching its landmark) and a description of what it does for the reader, starting with a verb and at most three lines on desktop. Check it against the site itself.
- After changing `style.css` or `js/main.js`, bump their `?v=` in `index.html` so returning visitors don't get a stale copy.
- The list must fit a 1280x720 window with little or no scrolling, and must work with no WebGL.
- Respect reduced motion (`still` in the code): no animation, no camera glides.
- `index.html#debug` exposes `window.island` for tests and screenshots.
- After a visual change, look at it at 1440x800 and 390x844, in day, sunset and night. `og.jpg` is a 1200x630 screenshot; retake it if the island changes a lot.
