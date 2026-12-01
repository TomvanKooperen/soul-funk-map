// Draws the "Studio albums" part of an artist's crate, from MusicBrainz.
import { make, drawDisc } from './views.js';
import { ownsAlbum } from './data.js';
import { loadAlbums, Skipped, artistPage, albumPage, coverImage, searchPage } from './musicbrainz.js';

function outLink(text, href, className) {
  const link = make('a', className, text);
  link.href = href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

// The artwork, on top of a plain record that shows while there is no picture.
function cover(album) {
  const box = make('div', 'cover');
  const svg = d3.create('svg').attr('viewBox', '-23 -23 46 46').attr('aria-hidden', 'true');
  drawDisc(svg, 0, 0, 21, 'var(--chart-muted)');
  const image = make('img');
  image.alt = '';
  image.loading = 'lazy';
  image.referrerPolicy = 'no-referrer';
  image.addEventListener('error', () => image.remove());
  image.src = coverImage(album.id);
  box.append(svg.node(), image);
  return box;
}

function albumTile(album, owned) {
  const item = make('li');
  const link = outLink(null, albumPage(album.id), owned ? 'album have' : 'album');
  link.dataset.key = `album:${album.id}`;
  link.append(cover(album), make('div', 'album-title', album.title), make('div', null, album.year));
  if (owned) link.append(make('div', 'have-mark', '✓ In your crate'));
  item.append(link);
  return item;
}

function message(text, ...more) {
  const p = make('p', null, text);
  p.setAttribute('role', 'status');
  p.append(...more);
  return p;
}

function drawResult(el, artist, records, { match, albums }) {
  if (!match) {
    el.replaceChildren(message('No artist on MusicBrainz could be matched with confidence, so no albums are shown. ',
      outLink('Search MusicBrainz', searchPage(artist.artist))));
    return;
  }
  const about = [match.disambiguation, match.country].filter(Boolean).join(', ');
  const source = [outLink(match.name, artistPage(match.id)), about ? ` (${about})` : '', ' on MusicBrainz.'];
  if (!albums.length) {
    el.replaceChildren(message('No studio albums found for ', ...source));
    return;
  }
  const owned = albums.map((album) => ownsAlbum(records, album.title));
  const grid = make('ul', 'album-grid');
  grid.append(...albums.map((album, i) => albumTile(album, owned[i])));
  const note = make('p', null, `You own ${owned.filter(Boolean).length} of ${albums.length}, matched by title. Albums by `);
  note.append(...source);
  el.replaceChildren(note, grid);
}

export async function drawAlbums(el, artist, records) {
  el.replaceChildren(message('Looking up albums on MusicBrainz…'));
  try {
    const result = await loadAlbums(artist);
    // The page may have been redrawn while we waited; then this element is gone and nobody sees it.
    if (el.isConnected) drawResult(el, artist, records, result);
  } catch (error) {
    if (!el.isConnected) return;
    if (error instanceof Skipped) {
      drawAlbums(el, artist, records);
      return;
    }
    console.error(error);
    const retry = make('button', 'button', 'Try again');
    retry.type = 'button';
    retry.addEventListener('click', () => drawAlbums(el, artist, records));
    el.replaceChildren(message("Couldn't get the albums. MusicBrainz may be busy, or you may be offline."), retry);
  }
}
