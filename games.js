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
   saga: "breaker" puts the game in the Breaker saga section at the top
         (with part: 1, 2, 3 and realm: its word). Leave it out for one-off games.
   progress: optional, for a game still being built, e.g. { done: 1, total: 7, unit: "seas" }
   ============================================================ */

window.GAMES = [
  {
    id: "glitch-city",
    title: "Glitch City",
    teaser: "A glitch has taken over the city's robots. Go anywhere, drive anything, and reboot them all into flying cubes: buses, sports cars, and one very brave lawnmower. Best on a computer, but tablets and phones work too.",
    tile: "games/glitch-city/tile.jpg",
    v: "0.12.1",
    showTitle: true,
    added: "2027-01-01"
  },
  {
    id: "cold-boot",
    title: "Cold Boot",
    teaser: "Be a white hat hacker. Bring a dead spy base back to life with real commands, then write real Python to drive a bomb robot, a dart turret and a drone. Best on a computer with a keyboard.",
    tile: "games/cold-boot/tile.svg",
    v: "1",
    showTitle: true,
    added: "2026-12-28"
  },
  {
    id: "seabreaker",
    title: "Seabreaker",
    teaser: "Part 3, the finale of the Breaker saga, now complete! Seven seas: hunt raiders in North Pacific fog, sneak a sub under the Arctic ice, guard a carrier through a North Atlantic storm, fly a Hornet over South Atlantic volcanoes, slip a sub through an Indian Ocean minefield, storm a South Pacific jungle island, and in the Southern Ocean pick your ship (even the legendary battleship Iowa), sink the super-battleship Leviathan and drive your tank into the last Kraken fortress.",
    tile: "games/seabreaker/tile.svg",
    v: "phase-7",
    saga: "breaker", part: 3, realm: "Sea",
    progress: { done: 7, total: 7, unit: "seas" },
    showTitle: true,
    added: "2026-12-15"
  },
  {
    id: "landbreaker",
    title: "Landbreaker",
    teaser: "Part 2 of the Breaker saga, after Skybreaker. Drive a Canadian tank anywhere you like, topple statues into bridges, out-fight a rival tank commander and blow up each dictator's bunker. Four worlds: the desert, frozen Frostmark, a jungle with a live volcano, and the big finale in the Axis capital city. Earn coins for new tanks and paint.",
    tile: "games/landbreaker/tile.svg",
    v: "6-maps-pad",
    saga: "breaker", part: 2, realm: "Land",
    showTitle: true,
    added: "2026-12-13"
  },
  {
    id: "skybreaker",
    title: "Skybreaker",
    teaser: "Part 1 of the Breaker saga. Fly a Canadian Hornet through four worlds: a frozen fjord, volcano islands, a desert canyon and a flying fortress above the clouds. Dogfight a mercenary ace, bomb the dictators' doomsday machines, and earn coins for new jets, up to the legendary B-2.",
    tile: "games/skybreaker/tile.svg",
    v: "pad",
    saga: "breaker", part: 1, realm: "Sky",
    showTitle: true,
    added: "2026-12-10"
  },
  {
    id: "high-ground",
    title: "High Ground",
    teaser: "A notebook-doodle battle. Pick your army to suit the ground, from rivers and swamps to the Moon, then watch them fight.",
    tile: "games/high-ground/tile.svg",
    v: "pad",
    showTitle: true,
    added: "2026-12-10"
  },
  {
    id: "spire-runner",
    title: "Spire Runner",
    teaser: "Fly a stealth jet through the neon canyons of 2090. Dodge, climb and dive past four bosses to reach the Spire.",
    tile: "games/spire-runner/tile.svg",
    v: "pad",
    showTitle: true,
    added: "2026-12-09"
  },
  {
    id: "jeff",
    title: "Jeff vs. the Apocalypse",
    teaser: "The last human alive. One antidote. A whole city of zombies in the way.",
    tile: "games/jeff/tile.svg",
    v: "pad",
    showTitle: true,
    added: "2026-12-06"
  }
];
