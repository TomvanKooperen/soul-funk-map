// Looks up an artist's studio albums on MusicBrainz (https://musicbrainz.org). No key needed.
// Browsers send their own User-Agent and don't let a page replace it.

const API = 'https://musicbrainz.org/ws/2';
const GAP = 1100; // MusicBrainz allows one request per second
const TRIES = 4; // it often answers "busy", so try again a few times

export const artistPage = (id) => `https://musicbrainz.org/artist/${id}`;
export const albumPage = (id) => `https://musicbrainz.org/release-group/${id}`;
export const coverImage = (id) => `https://coverartarchive.org/release-group/${id}/front-250`;
export const searchPage = (name) => `https://musicbrainz.org/search?type=artist&query=${encodeURIComponent(name)}`;

// Thrown when the visitor has moved on to another artist before a request was sent.
export class Skipped extends Error {}

// ---- Requests: one at a time, at least GAP apart ----

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
let queue = Promise.resolve();
let lastStart = 0;

function request(path, wanted) {
  const turn = queue.then(async () => {
    for (let attempt = 1; ; attempt += 1) {
      if (!wanted()) throw new Skipped();
      await sleep(Math.max(0, lastStart + GAP - Date.now()));
      if (!wanted()) throw new Skipped();
      lastStart = Date.now();
      const response = await fetch(`${API}/${path}&fmt=json`, {
        referrerPolicy: 'no-referrer',
        signal: AbortSignal.timeout(15000),
      });
      if (response.ok) return response.json();
      const busy = response.status === 503 || response.status === 429;
      if (!busy || attempt === TRIES) throw new Error(`MusicBrainz answered ${response.status}`);
      await sleep(attempt * 1500);
    }
  });
  queue = turn.catch(() => {}); // a failed request must not stop the next one
  return turn;
}

// ---- Finding the right artist ----

// "The J.B.’s" and "J.B.'s" become the same text.
function plainName(name) {
  return name.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
    .replaceAll('&', ' and ').replace(/['’‘".“”]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').replace(/\bthe\b/g, '').replace(/\s+/g, ' ').trim();
}

const STYLE = /soul|funk|r&b|rnb|rhythm (and|&) blues|motown|disco|gospel|blues|jazz/i;
const yearOf = (date) => (date ? Number(date.slice(0, 4)) : null);

// Do the dates on MusicBrainz fit ours? Returns points, 0 if unknown, or null if they can't be right.
function datePoints(artist, found) {
  const begin = yearOf(found['life-span']?.begin);
  const end = yearOf(found['life-span']?.end);
  if (end && end < artist.from) return null;
  // Nobody makes records years after their death.
  if (found.type === 'Person' && end && end + 3 < artist.end_year) return null;
  if (!begin) return 0;
  if (found.type === 'Person') {
    const age = artist.from - begin; // age at the first records
    return age >= 5 && age <= 60 ? 2 : null;
  }
  if (found.type === 'Group') {
    const late = begin - artist.from;
    if (late > 25 || late < -30) return null;
    if (late > 10) return 0; // perhaps renamed later, so this proves nothing
    return Math.abs(late) <= 3 ? 3 : 2;
  }
  return 0;
}

// Picks the right artist from the search results, or null if that can't be done with confidence.
export function chooseArtist(artist, results) {
  const wantedName = plainName(artist.artist);
  const country = artist.scenes.split('; ').includes('UK') ? 'GB' : 'US';

  // Only exact names count, and only if the dates are possible.
  let sameName = 0;
  const candidates = [];
  results.forEach((found) => {
    const ownName = plainName(found.name) === wantedName;
    const alias = (found.aliases ?? []).some((a) => plainName(a.name) === wantedName);
    if (!ownName && !alias) return;
    sameName += 1;
    const dates = datePoints(artist, found);
    if (dates === null) return;
    const words = [found.disambiguation ?? '', ...(found.tags ?? []).map((t) => t.name)].join(' ');
    const style = STYLE.test(words) ? 3 : 0;
    const home = found.country === country ? 1 : 0;
    candidates.push({ found, ownName, dates, style, home, proof: dates + style + home, points: (ownName ? 1 : 0) + dates + style + home });
  });

  const [best, second] = candidates.sort((a, b) => b.points - a.points);
  if (!best || best.proof === 0) return null; // a name alone isn't enough
  if (!best.ownName && !best.dates) return null; // known by this name only as an alias: the dates must fit
  // Lookalikes exist, so the music must fit too, and the dates or the country.
  if (sameName > 1 && !(best.style && (best.dates || best.home))) return null;
  if (second && best.points - second.points < 2) return null; // too close to call
  return best.found;
}

// ---- Albums ----

async function search(name, limit, wanted) {
  const words = name.replace(/["\\]/g, ' ').replace(/\s+/g, ' ').trim();
  const query = encodeURIComponent(`artist:"${words}" OR alias:"${words}"`);
  return (await request(`artist?query=${query}&limit=${limit}`, wanted)).artists ?? [];
}

// An artist chosen by hand on the admin page has its MusicBrainz ID saved: then no guessing is needed.
async function findArtist(artist, wanted) {
  if (artist.mbid) return request(`artist/${artist.mbid}?inc=aliases`, wanted);
  return chooseArtist(artist, await search(artist.artist, 25, wanted));
}

// Studio albums only: MusicBrainz gives compilations, live albums, soundtracks and so on a second type.
// Albums without any date are left out; those are mostly unlabelled collections.
export function studioAlbums(groups) {
  return groups
    .filter((g) => g['primary-type'] === 'Album' && !g['secondary-types']?.length && g['first-release-date'])
    .map((g) => ({ id: g.id, title: g.title, date: g['first-release-date'], year: yearOf(g['first-release-date']) }))
    .sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
}

async function findAlbums(id, wanted) {
  const groups = [];
  for (;;) {
    const answer = await request(
      `release-group?artist=${id}&type=album&release-group-status=website-default&limit=100&offset=${groups.length}`, wanted);
    const page = answer['release-groups'] ?? [];
    groups.push(...page);
    if (!page.length || groups.length >= answer['release-group-count']) return studioAlbums(groups);
  }
}

// ---- For the admin page ----

// The artists MusicBrainz finds for a name, best first, for choosing by hand.
export const searchArtists = (name) => search(name, 10, () => true);

// The first and latest year of an artist's own releases (no compilations or live albums).
export async function releaseYears(id) {
  const years = [];
  for (let offset = 0, pages = 0; pages < 4; pages += 1) {
    const answer = await request(
      `release-group?artist=${id}&release-group-status=website-default&limit=100&offset=${offset}`, () => true);
    const page = answer['release-groups'] ?? [];
    page.filter((g) => !g['secondary-types']?.length && g['first-release-date'])
      .forEach((g) => years.push(yearOf(g['first-release-date'])));
    offset += page.length;
    if (!page.length || offset >= answer['release-group-count']) break;
  }
  return years.length ? { first: Math.min(...years), latest: Math.max(...years) } : null;
}

// ---- What the page uses ----

const cache = new Map(); // artist name -> promise of the result
let current = ''; // the artist the visitor is looking at

// Gives { match, albums }, where match is null if the artist couldn't be identified.
// Fails with Skipped, or with another error if MusicBrainz can't be reached. Failures aren't kept.
export function loadAlbums(artist) {
  const name = artist.artist;
  current = name;
  if (!cache.has(name)) {
    const wanted = () => current === name;
    const result = (async () => {
      const match = await findArtist(artist, wanted);
      return { match, albums: match ? await findAlbums(match.id, wanted) : [] };
    })();
    cache.set(name, result);
    result.catch(() => cache.delete(name));
  }
  return cache.get(name);
}
