# MookGPT

An endless runner set in 1503, live at https://mookgpt.com.

- `site/` is the whole website: plain HTML, CSS and JavaScript, no build step. Open `site/index.html` to play.
- `site/art.js` draws every picture. Mook's colours are in the `MOOK` block at the top.
- `site/game.js` holds the rules, facts, intro and sound. Speed and jump settings are in the "Tuning" block.
- `tools/make-images.js` redraws the link preview and icons (needs Playwright).
- `tools/one-file.js` packs the game into a single HTML file.

Fonts: IM Fell English and EB Garamond, both under the SIL Open Font License.
