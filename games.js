/* ============================================================
   EZRA.QUEST — THE GAME LIST
   Every tile on the home page comes from this list.

   To add a game:
   1. Put the game in its own folder:  games/<folder>/index.html
   2. Put its tile picture in the same folder (tile.svg, tile.png or tile.jpg)
   3. Copy one block below, paste it at the TOP of the list, fill it in.

   showTitle: true  -> the arcade writes the game's name on the tile
   showTitle: false -> use when the tile picture already has the name on it
   added: the date it went up (YYYY-MM-DD). Shows a NEW badge for 3 weeks.
   v: optional. Change it when you update a game, so browsers load the new version.
   ============================================================ */

window.GAMES = [
  {
    id: "landbreaker",
    title: "Landbreaker",
    teaser: "Part 2 of the Breaker saga, after Skybreaker. Drive a Canadian tank anywhere you like, topple statues into bridges, out-fight a rival tank commander and blow up each dictator's bunker. Four worlds: the desert, frozen Frostmark, a jungle with a live volcano, and the big finale in the Axis capital city. Earn coins for new tanks and paint.",
    tile: "games/landbreaker/tile.svg",
    v: "5-tanks",
    showTitle: true,
    added: "2026-12-13"
  },
  {
    id: "skybreaker",
    title: "Skybreaker",
    teaser: "Part 1 of the Breaker saga. Fly a Canadian Hornet through four worlds: a frozen fjord, volcano islands, a desert canyon and a flying fortress above the clouds. Dogfight a mercenary ace, bomb the dictators' doomsday machines, and earn coins for new jets, up to the legendary B-2.",
    tile: "games/skybreaker/tile.svg",
    showTitle: true,
    added: "2026-12-10"
  },
  {
    id: "high-ground",
    title: "High Ground",
    teaser: "A notebook-doodle battle. Pick your army to suit the ground, from rivers and swamps to the Moon, then watch them fight.",
    tile: "games/high-ground/tile.svg",
    showTitle: true,
    added: "2026-12-10"
  },
  {
    id: "spire-runner",
    title: "Spire Runner",
    teaser: "Fly a stealth jet through the neon canyons of 2090. Dodge, climb and dive past four bosses to reach the Spire.",
    tile: "games/spire-runner/tile.svg",
    showTitle: true,
    added: "2026-12-09"
  },
  {
    id: "jeff",
    title: "Jeff vs. the Apocalypse",
    teaser: "The last human alive. One antidote. A whole city of zombies in the way.",
    tile: "games/jeff/tile.svg",
    showTitle: true,
    added: "2026-12-06"
  }
];
