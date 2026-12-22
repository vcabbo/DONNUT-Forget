# The game's 3D pictures

The levels, the paper ball and the crumpled pages are rendered with Blender and shipped as pictures.
The app never runs any of this: you only need it to change how something looks.

    python3 -m venv venv && . venv/bin/activate
    pip install bpy numpy scipy pillow      # Blender as a Python package (Python 3.13)
    ./render_all.sh                         # or one level: python room.py 3 1 20 && python pack.py

| Script | Makes |
| --- | --- |
| `dump.mjs` | `levels.json`: positions straight from `levels.ts`, so pictures and physics always match |
| `sim.py`, `bake.py` | a sheet of paper simulated while it is crushed, stored in `crumpleData.ts` |
| `ball.py`, `sheet.py` | 36 views of the ball, 4 crumpled-and-opened sheets |
| `room.py`, `sling.py`, `fan.py` | the levels and the fans |
| `pack.py` | everything as WebP in `assets/game`, with positions in `gameArt.ts` |

Moved something in `levels.ts`? Render that level again, or the picture will not match what the ball hits.
