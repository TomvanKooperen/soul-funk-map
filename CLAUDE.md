# Soul & funk map

A personal project: a map of ~113 soul and funk artists (years, scenes, key songs, who connects to whom) combined with my own vinyl collection from Discogs.

## What's here

- `data/artists.json` — one row per artist: `artist`, `from`, `to` ("now" or a year), `end_year`, `active`, `scenes` (separated by "; "), `songs` (separated by " · ").
- `data/links.json` — direct links between artists: `id`, `from`, `to`, `kind`, `detail`.
- `data/collection.json` — my records by artists on the map: `rid`, `artist`, `credited`, `title`, `year` (pressing year, not original release), `label`, `kind` (LP, 2xLP, 7", 12"), `reissue`, `format`, `folder`, `added`, `discogs_id`, `notes`.
  All three files are `{"rows": [...]}`.
- `data/original-list.txt` — my original artist list.
- `data/raw/discogs-collection.csv` — my full Discogs export. Git-ignored: never commit it.
- `scripts/build_artists_and_links.py` — the source of truth for artists and links. Edit the lists in this script, then run it to regenerate the JSON.
- `scripts/build_collection.py` — matches a Discogs export to the artists and writes `data/collection.json`.
- `reference/claude-ai-dashboard.html` — the first version of the dashboard, made on claude.ai. It only runs inside claude.ai's dashboard runtime (it uses `dash.data`, `dash.calc`, `dash.draw`), so treat it as a design reference, not working code.

## Goal

Turn the dashboard into a standalone static website that reads the JSON files in `data/` and can be hosted on GitHub Pages. Keep the features of the reference page:
headline counts, scene filter and search, artists-per-scene chart, connections table, timeline, artist table, and the "Your crate" panel (vinyl-disc shelf, key songs ticked off, record cards with Discogs links, connected artists, "pull a random record").

## How I like to work

- I'm new to Claude Code and git: explain what you're about to do in plain words, and tell me which commands to run myself when that's useful for learning.
- Commit in small steps with clear messages.
- The artist facts were written from memory and are a draft. Don't invent new facts; if something needs checking, flag it.
- Windows machine; Python is available through Anaconda.

## Where we left off (1 December 2026)

- Done: step 1 (page skeleton and headline counts), step 2 (search, scene filter, artist table), step 3 (artists-per-scene chart, connections table, clicking an artist, D3 7.9.0 in `js/vendor/`), step 4 (timeline), step 5 (crate panel) and step 6 (phone layout, touch, keyboard jump links, "About this data", README). Charts already redraw when the window is resized. Plain HTML, CSS and JavaScript, no build step: `index.html`, `css/style.css`, `js/data.js` (load and count), `js/views.js` (draw), `js/crate.js` (draw the crate), `js/app.js` (connect).
- Feature added: studio albums from MusicBrainz in an artist's crate (`js/musicbrainz.js` looks up, `js/albums.js` draws).
- Next: more features first. Don't turn on GitHub Pages (step 7) until I ask for it.
- Agreed: public repo is fine. Legend says "Not marked as a reissue" / "Marked as a reissue". Records without a year get a "Year unknown" line in the crate shelf. Work out the year axis from the data.
- Decided: Chaka Khan's solo records don't count for Rufus & Chaka Khan, and a release listed twice in Discogs counts once (both in `scripts/build_collection.py`).
