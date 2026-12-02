# Soul & funk map: project description

*Describes the project as of 2 December 2026. The numbers come from the data files on that date and change when the data changes.*

## 1. What it is

A personal, interactive web page that combines two things:

1. **A map of soul and funk:** 113 artists, when they were active, which labels and scenes they belong to, their key songs, and who wrote, produced or played for whom.
2. **My vinyl collection:** the records I own by those artists, taken from Discogs.

Together they answer questions such as: what do I own by this artist? Which key songs am I missing? Who are they connected to, and where should I dig next?

The first version was a dashboard made on claude.ai, which only works there. This project rebuilds it as a standalone website that can be hosted on GitHub Pages.

### Status

- All main features of the original dashboard have been rebuilt (steps 1–6).
- The code is in a public GitHub repository.
- The website is **not published**: GitHub Pages is off. More features come first.

## 2. The numbers

| What | Count |
| --- | --- |
| Artists | 113 |
| Still active | 30 |
| Scenes and labels | 21 |
| Direct links between artists | 65 |
| Artists without any link | 43 |
| Records I own by these artists | 185 |
| Artists I own something by | 59 |
| Artists I own nothing by | 54 |

The timeline runs from 1947 to 2026. The records consist of 111 LPs, 9 double LPs, 64 seven-inch singles and 1 twelve-inch. 50 are marked as reissues, and 11 have no pressing year.

**Scenes, by number of artists:** California 22, Motown 16, Atlantic 13, Stax 12, Boogie & disco 12, Chicago 10, Philadelphia 10, Modern revival 10, Hip-hop samples 9, Muscle Shoals 7, Jazz-funk 7, James Brown circle 6, UK 6, Norman Whitfield 6, New Orleans 5, Sam Cooke circle 4, Hi Records 4, Bacharach & David 4, Ohio 4, Houston (Duke) 2, Miami (TK) 2. An artist can be in more than one.

**Kinds of links:** Band 14, Same label 14, Wrote 12, Same producer 7, Influence 4, Cover 3, Name-check 3, Produced 2, Shared song 2, and one each of Shared writers, Family, Mentor and Circle.

## 3. What the page does

From top to bottom:

| Part | What it does |
| --- | --- |
| **Title and summary** | A sentence with the main counts, and jump links to each part |
| **Headline counts** | Artists, scenes, links, still active, artists in my crates |
| **Filters** | Search for an artist or song, choose a scene, clear everything |
| **Your crate** | My records: an overview, or one artist's crate (see below) |
| **Artists per scene** | Bar chart; click a bar to filter by that scene |
| **Connections** | Table of links, with how and why two artists are connected |
| **Timeline** | A bar per artist for their active years, with the number of records I own |
| **Artists and key songs** | Table of all artists, earliest start year first |
| **About this data** | Where the facts come from and how far to trust them |

### Filtering and choosing

- **Search and scene** can be combined. They filter the timeline, the artist table and the connections. They don't filter the crate or the scene chart.
- **Choosing an artist** anywhere opens their crate, shows all their links and highlights them in the timeline and artist table. A chosen artist's links ignore the search and scene filters.
- Choosing the same scene or artist again switches it off.

### Your crate

Without a chosen artist, it lists my ten deepest crates and every artist I own nothing by. With one, it shows:

- **Totals:** records, LPs, singles, reissues and active years.
- **Shelf:** a disc per record, placed by pressing year against the artist's active years. Big discs are LPs, small ones singles. The label is green for a compilation ("Comp" in the Discogs format, even when it is also a reissue), orange for a reissue and blue for the rest. Discs never overlap.
- **Year unknown:** records without a pressing year, listed separately.
- **Key songs:** ticked (✓) when the title of one of my records matches.
- **Record cards:** year, label, format, folder, date added, notes and a Discogs link.
- **Connected artists:** with how many of their records I own, or "dig next".
- **Studio albums:** from MusicBrainz, oldest first, with artwork, original year and a mark on those I own (see section 5).

**Pull a random record** opens a random record's crate and makes its disc spin.

### Devices and accessibility

- Follows the device's light or dark mode.
- Adapts from small phones to wide screens, with taller rows on touchscreens.
- The filters, charts, artist names and jump links work with the keyboard. The shelf discs and clicking a record card are mouse or touch only, but the cards show the same information.
- Respects the device's "reduce motion" setting.

## 4. Files

```
index.html            page structure
css/style.css         colours and layout
js/data.js            loads the data, counts, filters
js/views.js           draws the charts and tables
js/crate.js           draws the "Your crate" panel
js/albums.js          draws the studio albums
js/musicbrainz.js     looks albums up on MusicBrainz
js/app.js             connects everything and remembers the choices
admin/server.py       admin server, for my computer only
admin/index.html      admin page (with admin.js and admin.css)
js/vendor/            D3 7.9.0 (charting library) and its licence

data/artists.json     artists (generated)
data/links.json       links between artists (generated)
data/collection.json  my records by these artists (generated)
data/original-list.txt  my original artist list
data/raw/             full Discogs export; never committed

scripts/build_collection.py  makes collection.json from Discogs

reference/claude-ai-dashboard.html  original dashboard, for design only
README.md             short introduction and how-to
PROJECT.md            this file
CLAUDE.md             instructions and current status for Claude Code
requirements.txt      Python package needed by the scripts (pandas)
.gitignore            files git must leave out
.nojekyll             tells GitHub Pages to serve the files as they are
```

## 5. The data

Each JSON file has the form `{"rows": [...]}`.

### `artists.json`

| Field | Meaning |
| --- | --- |
| `artist` | Name; must be unique, because links and records refer to it |
| `from` | First active year |
| `to` | Last year as text, or `"now"` |
| `end_year` | Last year as a number (2026 for active artists) |
| `active` | `"yes"` or `"no"` |
| `scenes` | Scenes, separated by `"; "` |
| `songs` | Key songs, separated by `" · "`, best known first; can be empty |
| `mbid` | Optional: the MusicBrainz ID chosen on the admin page |

### `links.json`

| Field | Meaning |
| --- | --- |
| `id` | `L01`, `L02`, … |
| `from`, `to` | The two artists |
| `kind` | Wrote, Band, Cover, Same label, … |
| `detail` | One line of explanation |

### `collection.json`

| Field | Meaning |
| --- | --- |
| `rid` | `R001`, `R002`, …; can change when the file is regenerated |
| `artist` | The artist on the map |
| `credited` | The artist name on Discogs |
| `title` | Record title |
| `year` | Year of this pressing, not the original release; can be empty |
| `label` | Record label or labels |
| `kind` | LP, 2xLP, 7" or 12" |
| `reissue` | `"yes"` or `"no"` |
| `format` | Full Discogs format text |
| `folder` | My Discogs folder |
| `added` | Date I added it |
| `discogs_id` | Discogs release number, used for the link |
| `notes` | My notes |

### Where the data comes from

```
admin page ──> artists.json ─┐
           └─> links.json ───┤
                             ├──> website
Discogs export (CSV) ──┐     │
artists.json ──────────┴─> build_collection.py ──> collection.json
```

`artists.json` and `links.json` are the source: the admin page edits them. Don't edit `collection.json` by hand, because `build_collection.py` overwrites it.

### Rules used

- **Matching:** records are matched to artists by name. Capitals, accents, punctuation and "The" are ignored, and a list in the script handles other spellings. Joint credits are split, so a duet can match more than one artist.
- **Chaka Khan:** her solo records don't count for Rufus & Chaka Khan.
- **Double entries:** a release listed twice in Discogs counts once per artist, so a real second copy isn't counted either.
- **Reissue:** "yes" if the Discogs format contains RE, RP, RM or Unofficial.
- **Compilation:** if the Discogs format contains Comp. Worked out on the page; there is no separate field.
- **LP or single:** any kind containing "LP" counts as an LP; everything else, including a 12", counts as a single.
- **Song ticks:** compare titles only, ignoring anything in brackets. Track lists aren't known.

### Studio albums (MusicBrainz)

Fetched live when an artist is chosen, and kept in memory until the page is reloaded. Nothing is saved in the data files.

- **Artist matching:** only an exact name or alias counts. Dates, music style and country must then support it, and lookalikes need a clear winner. Otherwise a message is shown instead of albums.
- **Studio albums only:** official album releases without a second type such as Compilation or Live. Albums without a date are left out.
- **Owned:** an LP of mine with the same title words, in any order. Singles and compilations don't count. Numbers up to 99 count the same as words ("25th" = "Twenty-Fifth"). An addition after ":", " - " or "featuring" may be missing on one side, so *Black & Blue Featuring: The Love I Lost* counts as *Black & Blue*.
- **Requests:** one at a time, at least 1.1 seconds apart, tried up to four times if MusicBrainz is busy.
- **Artwork:** from the Cover Art Archive, or a plain record if there is none.

## 6. How the code works

It is plain HTML, CSS and JavaScript, with no framework and no build step. D3 draws the charts from a local copy, so only the studio albums need outside services (MusicBrainz and the Cover Art Archive).

1. `index.html` loads D3 and `js/app.js`.
2. `app.js` asks `data.js` for the three JSON files. If that fails, the page shows a message.
3. `app.js` keeps the visitor's choices in one object, `state`:
   - `scene`: the chosen scene
   - `query`: the search text
   - `pick`: the chosen artist
   - `spot`: the chosen record
4. After each choice, `redraw()` draws every panel again from the data and `state`. It puts the keyboard focus back where it was, or on the artist's name after a new pick.
5. A `ResizeObserver` redraws when a chart changes width.

The colours are variables at the top of `css/style.css`, with one set for light and one for dark mode. The choices aren't saved: reloading clears the chosen artist and scene.

## 7. Working on it

**View the site** (then open http://localhost:8000, and press Ctrl+C to stop):

```
python -m http.server 8000
```

Double-clicking `index.html` doesn't work, because browsers then block the JSON files.

**Update my collection:** export it from Discogs, save it as `data/raw/discogs-collection.csv`, then run:

```
python -m pip install -r requirements.txt
python scripts/build_collection.py
```

The first line is only needed once.

**Add or change artists and links** with the admin page:

```
python admin/server.py
```

Then open http://127.0.0.1:8000/admin/. It shows:

- **From your list, not on the map yet:** names in `data/original-list.txt` (one per line; the first line is its title) that aren't on the map. Click one to add it. Names that look like an artist already on the map, such as "Martha Reeves and the Vandellas", are listed separately.
- **The form:** name, MusicBrainz, years, scenes, key songs and links. **Find on MusicBrainz** lists the artists with that name; choose the right one by its description. Empty year fields are then filled in from MusicBrainz, to be checked: the first year is the first own release, and the last year is the death or end year. If neither is known, the artist is marked still active when they released something in the last ten years. The chosen ID is saved, so the studio albums show exactly that artist.
- **Artists on the map:** click a name to edit or delete it. Renaming an artist also renames their links.

Saving checks the input (unique name, years that make sense, at least one scene, links to artists on the map). It then writes the two files, numbers the links again, and runs `build_collection.py` if the Discogs export is there.

The server only answers this computer, and only pages it serves itself. On the public site the admin page shows that nothing can be saved.

**Save and upload changes:**

```
git status
git add <files>
git commit -m "What changed"
git push
```

## 8. Limits and open points

- **The artist facts are a draft.** Years, scenes, songs and links were written from memory and haven't been checked one by one.
- **Years are simplified.** Only an artist's main run is shown, without reunions.
- **"Still active" runs to the current year** when something is saved on the admin page. Until then, active artists end at the year of the last save.
- **New artists with another spelling on Discogs** (such as "Bobby Bland") need that spelling added to the `alias` list in `scripts/build_collection.py`, or their records aren't matched.
- **43 artists have no links.** This means none were recorded, not that none exist.
- **Albums depend on MusicBrainz**, which is often busy and can have mistakes. Owned marks miss albums under another title (my LP *Sam Cooke* isn't linked to *Songs by Sam Cooke*). Compilations never count, even one that Discogs also calls an album (such as Gladys Knight & the Pips' *The Look Of Love*).
- **MusicBrainz classification can be odd.** For example, *16 Original Hits* is listed as a Booker T. & the M.G.'s studio album.
- **Facts to check:** MusicBrainz lists Clarence Carter as died on 14 May 2026, Latimore as died on 22 August 2026, and War as ended in 1994. Here all three are "still active". Nothing has been changed; check another source first.
- **Song ticks miss album tracks** when the album has a different title.
- **Reissue marks depend on Discogs.** A later compilation may not be marked.
- **Not tested** on a real phone, with a screen reader or with an automated accessibility checker. The message for a failed data load hasn't been seen in action.

## 9. Privacy

The repository is public. It contains my artist list and, for the records on the map, titles, folders, dates added and notes. My full Discogs export stays on my computer: git ignores `data/raw/`, and it must never be committed.

Choosing an artist sends that artist's name to MusicBrainz and loads pictures from the Cover Art Archive, hosted by the Internet Archive. My collection isn't sent.

## 10. Plan

| Step | What | Status |
| --- | --- | --- |
| 1 | Page skeleton and headline counts | Done |
| 2 | Search, scene filter, artist table | Done |
| 3 | Scene chart, connections table | Done |
| 4 | Timeline | Done |
| 5 | Crate panel | Done |
| 6 | Phone, touch and keyboard use, About section, README | Done |
| – | Studio albums from MusicBrainz | Done |
| – | Admin page for adding artists | Done; my expanded list still to add |
| – | More features | Next |
| 7 | Publish with GitHub Pages | Later, when I ask for it |

**Feature ideas, not decided yet:** a drawn connection map, a "dig next" list, crate statistics, sortable tables, an owned / not owned filter, and shareable links. For the albums: a small file of checked MusicBrainz artist IDs, so the search can be skipped (faster and more reliable), and a line about MusicBrainz in "About this data". Cover images and track lists would need data from Discogs.
