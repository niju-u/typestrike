# Type Strike

A retro pixel-art space shooter you play by typing. Every enemy, asteroid and missile carries a word. Type it to fire before it reaches your ship.

Type Strike runs in the browser on desktop and phones. It is plain HTML, CSS and JavaScript, with no build step and nothing to install.

## Getting started

```
git clone https://github.com/niju-u/typestrike.git
```

Then either:

- open `index.html` in a browser, or
- serve the folder with any web server (with Laragon, place it in `www` and open the matching `.test` address).

An internet connection is only used to load the Press Start 2P font.

## How to play

1. **Type** the word on a target. Its first letter locks on.
2. **Finish the word** to fire. Tough targets take several words.
3. **Protect your hull.** Anything that reaches your ship costs health, and you start with five hearts.
4. **Grab power-ups** by typing the word on a glowing capsule.
5. **Clear the level's target count** to move on. Every fifth level is a boss.

Wrong keys don't fire, but they break your combo and lower your accuracy.

### Controls

| Key | Action |
|---|---|
| A–Z | Type |
| Backspace | Undo the last letter |
| Esc | Drop the current word and pick another target |
| Tab | Pause or resume |
| Enter | Start from the title screen |

On phones and tablets the on-screen keyboard opens automatically.

## Sectors

| Sector | Levels | Boss | What to expect |
|---|---|---|---|
| Outer Space | 1–5 | Xyrax the Devourer | Scout patrols and drifting rock |
| Meteor Zone | 6–10 | Gravlok the Mountain | Dense asteroid fields that split apart |
| Alien Territory | 11–15 | Queen Zyth | Aggressive ships and advanced vocabulary |
| Dark Nebula | 16–20 | Umbrax, Shadow of the Void | Reduced visibility and elite squadrons |
| Galactic Core | 21–25 | Omega Core | The final sector, with a four-phase boss |

After level 25 the sectors loop, getting harder each time. Beating bosses permanently evolves your ship.

## Power-ups

| Power-up | Rarity | Type |
|---|---|---|
| Double Shot | Common | Weapon |
| Shield | Common | Modifier |
| Triple Shot | Rare | Weapon |
| Rapid Fire | Rare | Modifier |
| Spread Shot | Epic | Weapon |
| Laser Cannon | Epic | Weapon |
| Mega Ship | Epic | Modifier |
| Ultimate | Legendary | Weapon |

You can hold one weapon at a time. Modifiers stack on top of it.

## Words

The game has more than 6,300 words of 2 to 12 letters. They average three letters on level 1 and grow with every level.

Words you haven't seen come first, followed by the ones you saw longest ago. This history is kept between sessions. To add words, put them in one of the lists at the top of `js/words.js`; they are sorted by length and de-duplicated automatically.

## Saved data

Progress is stored in the browser's `localStorage`, on your device only:

| Key | Contents |
|---|---|
| `typestrike.save.v1` | High score, unlocked levels, ship tier and sound setting |
| `typestrike.words.v1` | The order in which words were last seen |

Clearing the site's data resets both.

## Project structure

```
index.html         Page, HUD and menu markup
site.webmanifest   App name and icons
css/style.css      All styling
icons/             Favicons and app icons
js/
  words.js         Word lists and word selection
  audio.js         Sound effects synthesised with Web Audio
  sprites.js       Pixel-art sprites drawn in code
  levels.js        Sectors, difficulty, bosses and power-ups
  game.js          Game engine and canvas rendering
  ui.js            Screens, HUD and save data
  main.js          Startup, input and game flow
```

When you change a script or the stylesheet, raise its `?v=` number in `index.html` so browsers load the new version.
