# Soul & funk map

A map of soul and funk artists — their years, scenes, key songs and how they connect — combined with my own vinyl collection.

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
python scripts/build_collection.py
```

## Changing artists or links

Edit the lists in `scripts/build_artists_and_links.py`, then run:

```
python scripts/build_artists_and_links.py
```

## Viewing the site on my computer

Run this in the project folder, then open http://localhost:8000 in a browser:

```
python -m http.server 8000
```

Press Ctrl+C to stop it. Opening `index.html` by double-clicking doesn't work, because browsers block it from loading the JSON files.
