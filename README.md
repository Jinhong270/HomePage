# Jinhong270

English

A pixel art homepage for [@Jinhong270](https://github.com/Jinhong270) with an interactive lake, live GitHub repositories, a terminal, and an original game, **Star Lake Voyage**.

Open [index.html](./index.html) in a browser. The game works offline. The GitHub profile and repository list need a connection for fresh data.

## Language

The first visit opens in English. The language selector also offers 简体中文, 繁體中文, 日本語, 한국어 and Español. The browser remembers your choice. Switching languages keeps your search, sorting, filters and expanded repository details.

- The [language files](./i18n/) contain interface text, game messages, terminal help and accessibility labels.
- [index.js](./i18n/index.js) handles language selection, English fallback, interpolation, plurals, numbers, and dates.
- Names, bios, and repository descriptions are displayed as published on GitHub.

## Explore

| Shortcut | Action |
| --- | --- |
| `H` | Return to the lake |
| `R` | Browse public repositories |
| `/` | Search names, descriptions, languages, and topics |
| `T` | Open the terminal |
| `G` | Launch Star Lake Voyage |
| `W` | Cycle through the four landscapes |
| `P` | Pause or resume the lake animation or the current game |
| `V` | Enter or leave the expanded lake view |
| `Esc` | Close a menu or dialog |

### At the lake

Choose **Sunset**, **Rain**, **Snowfall** or **Aurora** from the illustrated menu. In light mode, sunset becomes sunrise and the aurora becomes a rainbow. Tap the sky to send a shooting star across it or the water to make ripples. Expand the view and use the download button to save a PNG of the scene without the controls.

The lake remembers your scenery and pause settings. It respects reduced motion, pauses when out of sight and resumes from the same point when you return.

### Repositories and terminal

Use the bookmark beside a project to save it in this browser. **Saved** works with search, language filters and sorting. Expand a row to see the default branch, license and topics when available, or copy its HTTPS clone command. Selecting a topic searches for related repositories.

The terminal runs built-in site commands only. Try `whoami`, `find Python`, `saved`, `weather snow`, `view` or `daily`. Type `help` for the full list.

## Star Lake Voyage

Click the cat by the lake or press `G`. Steer with the mouse, a finger, the arrow keys, or `A` and `D`. Catch golden stars and dodge purple meteors.

- **Classic** gives you 60 seconds on a new route each time.
- **Daily challenge** gives you 45 seconds under the aurora. Replay the same pattern until the route changes at midnight UTC.

Every five stars charge Starwave. Press Space or tap the Starwave button to turn falling meteors into stars that fly toward your boat. Consecutive catches earn up to 3× points. The results show stars caught, longest streak and Starwaves used. Classic and daily bests are saved separately in your browser.

## Data

The site reads the [GitHub profile](https://docs.github.com/en/rest/users/users#get-a-user) and [public repositories](https://docs.github.com/en/rest/repos/repos#list-repositories-for-a-user) on each visit. An empty bio is hidden. The repository list includes all pages. The language breakdown counts repositories with a primary language.

The page can show a cached preview while it refreshes. It refreshes about every ten minutes while active, on return if the last sync was over five minutes ago, or when you press the refresh button in the footer. If GitHub is unavailable, the page shows cached data less than 48 hours old with its timestamp, or offers a retry and a link to GitHub.

## Run

The site uses HTML, CSS, JavaScript, and Canvas. It needs no build step, dependencies, or GitHub token. To host it, keep `index.html`, `styles.css`, `game.css`, `assets/`, `scripts/`, and `i18n/` together.

[JetBrains Mono](https://github.com/JetBrains/JetBrainsMono) is distributed under the [SIL Open Font License 1.1](./assets/JetBrainsMono-OFL.txt).
