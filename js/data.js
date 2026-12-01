// Loads the JSON files and works out everything the page needs to count.

async function loadRows(name) {
  // no-cache: ask the server for a newer file instead of trusting a saved copy.
  const response = await fetch(`data/${name}.json`, { cache: 'no-cache' });
  if (!response.ok) throw new Error(`data/${name}.json: ${response.status}`);
  return (await response.json()).rows;
}

export async function loadData() {
  const [artists, links, collection] = await Promise.all(
    ['artists', 'links', 'collection'].map(loadRows));
  return { artists, links, collection };
}

export const scenesOf = (artist) => artist.scenes.split('; ').filter(Boolean);

export function headlineCounts({ artists, links, collection }) {
  return {
    artists: artists.length,
    scenes: new Set(artists.flatMap(scenesOf)).size,
    links: links.length,
    active: artists.filter((a) => a.active === 'yes').length,
    first: Math.min(...artists.map((a) => a.from)),
    records: collection.length,
    owned: new Set(collection.map((r) => r.artist)).size,
  };
}

// The first and last year the timeline has to show.
export function yearRange(artists) {
  return [Math.min(...artists.map((a) => a.from)), Math.max(...artists.map((a) => a.end_year))];
}

// How many artists sit in each scene, biggest first.
export function sceneCounts(artists) {
  const counts = new Map();
  artists.flatMap(scenesOf).forEach((s) => counts.set(s, (counts.get(s) ?? 0) + 1));
  return [...counts].map(([scene, count]) => ({ scene, artists: count }))
    .sort((a, b) => b.artists - a.artists || a.scene.localeCompare(b.scene));
}

// Your records per artist, as a Map from artist name to counts.
export function ownedPerArtist(collection) {
  const owned = new Map();
  collection.forEach((r) => {
    const o = owned.get(r.artist) ?? { artist: r.artist, records: 0, lps: 0, singles: 0, reissues: 0 };
    o.records += 1;
    if (r.kind.includes('LP')) o.lps += 1; else o.singles += 1;
    if (r.reissue === 'yes') o.reissues += 1;
    owned.set(r.artist, o);
  });
  return owned;
}

// The artists that fit the filters, earliest start year first.
export function filterArtists(artists, { scene, query }) {
  // Phone keyboards type curly apostrophes; the data uses straight ones.
  const q = query.toLowerCase().replace(/[‘’]/g, "'");
  return artists
    .filter((a) => !scene || scenesOf(a).includes(scene))
    .filter((a) => a.artist.toLowerCase().includes(q) || a.songs.toLowerCase().includes(q))
    .sort((a, b) => a.from - b.from || a.artist.localeCompare(b.artist));
}

// The links to show: only the picked artist's, or else those touching an artist that fits the filters.
export function filterLinks(links, artists, state) {
  if (state.pick) return links.filter((l) => l.from === state.pick || l.to === state.pick);
  const shown = new Set(filterArtists(artists, state).map((a) => a.artist));
  return links.filter((l) => shown.has(l.from) || shown.has(l.to));
}

// One artist's records, oldest pressing first and unknown years last.
export function recordsBy(collection, artist) {
  return collection.filter((r) => r.artist === artist)
    .sort((a, b) => (a.year ?? 9999) - (b.year ?? 9999) || a.title.localeCompare(b.title));
}

// Every artist with a direct link to this one, each named once.
export function connectedArtists(links, artist) {
  return [...new Set(links
    .filter((l) => l.from === artist || l.to === artist)
    .map((l) => (l.from === artist ? l.to : l.from)))];
}

// Plain lowercase words, without accents, punctuation or anything in brackets.
function plain(text) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/\(.*?\)/g, '').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
}

// The words of an album title in alphabetical order, so "Complete & Unbelievable: The Otis Redding
// Dictionary of Soul" equals "The Otis Redding Dictionary Of Soul - Complete & Unbelievable".
function albumWords(title) {
  return plain(title.replaceAll('&', ' and ').replace(/\[.*?\]/g, ''))
    .split(' ').filter((word) => !['the', 'a', 'and'].includes(word)).sort().join(' ');
}

// Is one of these records an LP with this album title? Singles with the same name don't count.
export function ownsAlbum(records, title) {
  const words = albumWords(title);
  return words !== '' && records.some((r) => r.kind.includes('LP') && albumWords(r.title) === words);
}

// Does the title of one of these records contain the song, or the other way round ("Shaft")?
export function ownsSong(records, song) {
  const words = ` ${plain(song)} `;
  return records.some((r) => {
    const title = ` ${plain(r.title)} `;
    return title.includes(words) || (title.length > 5 && words.includes(title));
  });
}
