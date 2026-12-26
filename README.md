# Jinhong270

English

A pixel art homepage for [@Jinhong270](https://github.com/Jinhong270) with live GitHub data, an interactive terminal, and an original game, **Star Lake Voyage**.

Open [index.html](./index.html) in a browser. The game works offline. The GitHub profile and repository list need a connection for fresh data.

## Language

The first visit opens in English. Use the language selector in the header to switch between English and Simplified Chinese. The browser remembers your choice. Switching languages keeps the current search, programming language filter, and sort order.

- [en.js](./i18n/en.js) and [zh-CN.js](./i18n/zh-CN.js) contain the interface text, game messages, terminal help, and accessibility labels.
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

Try `whoami`, `repos`, or `help` in the terminal. It only runs built-in site commands. The header toggles light and dark modes, and the footer refreshes GitHub data.

## Star Lake Voyage

Click the cat by the lake or press `G`. Steer with the mouse, a finger, the arrow keys, or `A` and `D`. Catch golden stars and dodge purple meteors for 60 seconds.

Every five stars charge Starwave. Press Space or tap the Starwave button to turn falling meteors into stars that fly toward your boat. Consecutive catches earn up to 3× points. Press `P` to pause or resume and Escape to exit. Your best score stays in your browser.

## Data

The site reads the [GitHub profile](https://docs.github.com/en/rest/users/users#get-a-user) and [public repositories](https://docs.github.com/en/rest/repos/repos#list-repositories-for-a-user) on each visit. An empty bio is hidden. The repository list includes all pages. The language breakdown counts repositories with a primary language.

The page refreshes while active about every ten minutes and on return if the last sync was over five minutes ago. If GitHub is unavailable, the page shows cached data up to 48 hours old with its timestamp, or offers a retry and a link to GitHub.

## Run

The site uses HTML, CSS, JavaScript, and Canvas. It needs no build step, dependencies, or GitHub token. To host it, keep `index.html`, `styles.css`, `game.css`, `assets/`, `scripts/`, and `i18n/` together.

[JetBrains Mono](https://github.com/JetBrains/JetBrainsMono) is distributed under the [SIL Open Font License 1.1](./assets/JetBrainsMono-OFL.txt).
