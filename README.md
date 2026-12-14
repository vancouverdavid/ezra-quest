# Adding a game

1. Make a folder in `games/` named for the game, e.g. `games/space-cats/`.
2. Put the game's page in it as `index.html`.
3. Put a tile picture in the same folder: `tile.png`, `tile.jpg` or `tile.svg` (4:3 shape looks best, about 800 × 600).
4. Open `games.js`, copy one game's block, paste it at the top of the list and fill it in.

That's it: the home page builds the tiles from `games.js`, and `play.html#<folder>` opens the game full window.

## Search engines

`sitemap.xml` lists the home page and each game for Google. When a game is added, add its line there too (or rerun the sitemap script).
