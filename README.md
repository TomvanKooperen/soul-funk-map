# Soul & funk map

A map of soul and funk artists — their years, scenes, key songs and how they connect — combined with my own vinyl collection.

## The website

A plain HTML, CSS and JavaScript page, with nothing to build. It reads the JSON files in `data/`.

| File | What it does |
| --- | --- |
| `index.html` | The page structure |
| `css/style.css` | Colours and layout, for light and dark mode |
| `js/data.js` | Loads the data, counts and filters |
| `js/views.js` | Draws the charts and tables |
| `js/crate.js` | Draws the "Your crate" panel |
| `js/albums.js`, `js/musicbrainz.js` | Show an artist's studio albums from MusicBrainz |
| `js/app.js` | Connects the buttons and filters to the drawing |
| `admin/` | The admin page and its small server, for my computer only |
| `js/vendor/` | [D3](https://d3js.org) 7.9.0, the charting library, with its licence |

`reference/` holds the first version of the dashboard, which only runs on claude.ai.

## Data

| File | What it holds |
| --- | --- |
| `data/artists.json` | Artists with active years, scenes and key songs |
| `data/links.json` | Who wrote, produced or played for whom |
| `data/collection.json` | My records by artists on the map (from Discogs) |

The artist facts are a draft written from general music knowledge and still need checking.

## Updating my collection

1. Export my collection from Discogs as CSV.
2. Save it as `data/raw/discogs-collection.csv` (this folder is not committed).
3. Run:

```
python -m pip install -r requirements.txt
python scripts/build_collection.py
```

The first line is only needed once. A release listed twice in Discogs counts once.

## Adding and changing artists or links

Use the admin page, which only runs on my computer. Start it in the project folder:

```
python admin/server.py
```

Then open http://127.0.0.1:8000/admin/ (the site itself is at http://127.0.0.1:8000/). Press Ctrl+C to stop.

The admin page lists names in `data/original-list.txt` that aren't on the map yet. It can find an artist on MusicBrainz to suggest their years. Saving writes `data/artists.json` and `data/links.json` and matches my Discogs records again. On the public site the admin page can't save anything.

## Viewing the site on my computer

Run this in the project folder, then open http://localhost:8000 in a browser:

```
python -m http.server 8000
```

Press Ctrl+C to stop it. Opening `index.html` by double-clicking doesn't work, because browsers block it from loading the JSON files.
