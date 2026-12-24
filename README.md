# Axolotl Buddy

A side-scrolling platformer about Tiko, a pink axolotl with gold flecks who lives in the canals of Mexico.

**Play it:** https://keith-o.github.io/axolotl-buddy/ (needs a keyboard)

Eat tiny fish and snails to level up, collect pesos, dodge or bonk herons and anglerfish, and get home to decorate your cave.

| Key | Action |
|---|---|
| Arrows / WASD | Swim and run |
| Space | Jump |
| E or Enter | Shop, stairs, explore |
| 1 / 2 | Sombrero / bubble shield |
| Esc, M | Pause, sound |

## Saves

Progress is kept in each player's own browser (`localStorage`). There are no accounts and no server.

## Run locally

Plain JavaScript and canvas, with no build step:

    python3 -m http.server 8123

`level.js` holds the level layout, `art.js` the drawing, and `game.js` everything else.
