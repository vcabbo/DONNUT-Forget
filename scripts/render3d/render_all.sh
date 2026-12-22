#!/bin/sh
# Renders everything again (about an hour on 4 cores), then packs it into the app.
set -e
cd "$(dirname "$0")"; mkdir -p out
node --experimental-strip-types --no-warnings dump.mjs
python sim.py 1            # the sheet being crumpled → sim1.npz
python bake.py             # → src/game/shared/crumpleData.ts
python ball.py 0 1
for i in 0 1 2 3; do python sheet.py $i; done
python fan.py stand; python fan.py wall
for n in 1 2 3 4 5 6 7 8 9 10; do python room.py $n 1 20; python sling.py $n .95 24; done
python pack.py             # → assets/game + src/game/shared/gameArt.ts
