# Play page

A web page to try the game: pick any level (1 to 20, both throw styles) or open the full app.

    npx expo export -p web --output-dir web-build
    python3 scripts/play-page/build.py web-build dist

`dist/` is then a normal static site that works from any folder.

- `index.html`: the level picker
- `shim.js`: starts the app on the chosen level with a throw-away list (your own lists are not touched)
- `build.py`: puts the page and the web build together
