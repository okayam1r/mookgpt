# MookGPT

An endless runner set in 1503, live at https://mookgpt.com.

- `docs/` is the whole website, published by GitHub Pages: plain HTML, CSS and JavaScript, no build step. Open `docs/index.html` to play.
- `docs/art.js` draws every picture. Mook's colours are in the `MOOK` block at the top.
- `docs/game.js` holds the rules, facts, intro and sound. Speed and jump settings are in the "Tuning" block.
- `database/rules.json` holds the security rules for the shared scoreboard (Firebase Realtime Database). Paste them into the database's Rules tab, then put the database address in `CLOUD` near the top of `docs/game.js`. While `CLOUD` is empty, scores stay on each device.
- `tools/make-images.js` redraws the link preview and icons (needs Playwright).
- When a file in `docs/` changes, raise the `?v=` number in `docs/index.html` so phones fetch it fresh.
- `tools/one-file.js` packs the game into a single HTML file.

Fonts: IM Fell English and EB Garamond, both under the SIL Open Font License.
