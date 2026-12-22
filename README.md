# Alvin's island

The home page for every site I've built with Claude. Each site is a landmark on a small 3D island: hover or swipe to look closer, click to visit.

**Live site:** https://alvinyu20.github.io/home/

- Lit for your own time of day (day, sunset, night). The button in the corner changes it.
- Drag to look around. On a phone, swipe the cards and the camera follows.
- Without 3D support, the page is a plain list of links.

## Add a site

Copy an `<li>` in `index.html` and change the link, symbol, name, short description and colours. Leave out `data-landmark` and it gets a small house on the next free lot. To give it its own building, add a builder to `js/landmarks.js`.

## Run it locally

```
python3 -m http.server 8000
```

No build step. GitHub Pages serves `main`, so a push to `main` is a deploy.

## Credits

[three.js](https://threejs.org) (MIT), and the fonts Bagel Fat One and Onest (SIL Open Font License). Licences are next to the files in `vendor/` and `fonts/`.
