# Website

The app as a website, for friends without the phone app: https://vcabbo.github.io/donnut-forget/

    scripts/website/build.sh      # makes dist/
    scripts/website/publish.sh    # puts it online (branch gh-pages)

- The app itself opens first. Its home screen has a button to the page with all levels.
- `levels.html`: the page with all levels (1 to 20, both throw styles)
- `shim.js`: starts the app on the chosen level with a throw-away list (your own lists are not touched)
- `finish.py`: puts the page and the web build together

Once, on GitHub: Settings → Pages → Deploy from a branch → `gh-pages`, folder `/ (root)`.
