// Draws the "Your crate" panel: an overview, or the records of the picked artist.
import { make, drawDisc } from './views.js';
import { recordsBy, ownsSong, connectedArtists, isCompilation } from './data.js';
import { drawAlbums } from './albums.js';

const isLP = (record) => record.kind.includes('LP');
// Green for a compilation (even a reissued one), orange for a reissue, blue for the rest.
function labelColor(record) {
  if (isCompilation(record)) return 'var(--compilation)';
  return record.reissue === 'yes' ? 'var(--reissue)' : 'var(--not-reissue)';
}
const reissueText = (record) => (record.reissue === 'yes' ? 'Marked as a reissue' : 'Not marked as a reissue');
const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;

function artistChip(name, extra, dim, onPick) {
  const chip = make('button', dim ? 'chip dim' : 'chip', extra ? `${name} · ${extra}` : name);
  chip.type = 'button';
  chip.dataset.key = `crate:${name}`;
  chip.addEventListener('click', () => onPick(name));
  return chip;
}

function chipRow(title, chips, heading = 'h4') {
  const row = make('div', 'chips');
  row.append(...chips);
  return [make(heading, 'small', title), row];
}

function discIcon(record, size, spin) {
  const svg = d3.create('svg').attr('class', 'disc-icon').attr('width', size).attr('height', size)
    .attr('viewBox', '-23 -23 46 46').attr('aria-hidden', 'true');
  drawDisc(svg, 0, 0, isLP(record) ? 21 : 14, labelColor(record), spin);
  return svg.node();
}

function drawOverview(el, data, owned, onPick) {
  const deepest = [...owned.values()]
    .sort((a, b) => b.records - a.records || a.artist.localeCompare(b.artist)).slice(0, 10);
  const missing = data.artists.filter((a) => !owned.has(a.artist));
  el.append(
    ...chipRow('Your deepest crates', deepest.map((c) => artistChip(c.artist, c.records, false, onPick)), 'h3'),
    ...chipRow('Not in your crates yet', missing.map((a) => artistChip(a.artist, '', true, onPick)), 'h3'),
  );
}

// Your records placed by pressing year, against the years the artist was active.
function drawShelf(el, artist, records, spot, onSpot) {
  const shelf = make('div', 'shelf chart');
  el.append(shelf);
  const width = Math.max(200, shelf.clientWidth);
  const years = records.map((r) => r.year);
  const x = d3.scaleLinear(
    [Math.min(artist.from, ...years) - 1, Math.max(artist.end_year, ...years) + 2],
    [16, width - 16],
  );

  // Put each disc on the lowest row where it doesn't touch another one.
  const rows = [];
  const discs = records.map((record) => {
    const radius = isLP(record) ? 12 : 8;
    const cx = x(record.year);
    let row = 0;
    while (rows[row]?.some((d) => Math.abs(d.cx - cx) < d.radius + radius + 2)) row += 1;
    const disc = { record, radius, cx, row };
    (rows[row] ??= []).push(disc);
    return disc;
  });

  const step = 27;
  const floor = 24 + rows.length * step;
  const svg = d3.select(shelf).append('svg')
    .attr('viewBox', `0 0 ${width} ${floor + 26}`).attr('height', floor + 26)
    .attr('role', 'img').attr('aria-label', `Your records by ${artist.artist}, placed by pressing year. They are listed below.`);

  const bandStart = x(artist.from);
  svg.append('rect').attr('class', 'band').attr('x', bandStart).attr('y', 2)
    .attr('width', x(artist.end_year + 1) - bandStart).attr('height', floor - 2).attr('rx', 6);
  svg.append('text').attr('x', Math.min(bandStart + 6, width - 72)).attr('y', 16).text('active years');
  svg.append('g').attr('class', 'axis').attr('transform', `translate(0,${floor})`)
    .call(d3.axisBottom(x).ticks(Math.max(2, Math.min(10, Math.floor(width / 70)))).tickFormat(d3.format('d')).tickSizeOuter(0));

  const tip = make('div', 'tip');
  tip.hidden = true;
  shelf.append(tip);
  discs.forEach(({ record, radius, cx, row }) => {
    const cy = floor - 14 - row * step;
    const disc = drawDisc(svg, cx, cy, radius, labelColor(record), record.rid === spot);
    disc.append('circle').attr('class', 'hit').attr('r', 12);
    disc.classed('clickable', true)
      .on('click', () => onSpot(record.rid))
      .on('pointermove', (event) => {
        tip.replaceChildren(
          make('strong', null, record.title),
          make('div', null, `${record.year} · ${record.kind} · ${record.label}`),
          make('div', null, isCompilation(record) ? `Compilation · ${reissueText(record).toLowerCase()}` : reissueText(record)),
        );
        tip.hidden = false;
        const [px, py] = d3.pointer(event, shelf);
        tip.style.left = `${Math.max(0, Math.min(px + 12, shelf.clientWidth - tip.offsetWidth))}px`;
        tip.style.top = `${py + 16}px`;
      })
      .on('pointerleave', () => { tip.hidden = true; });
  });
}

function drawUndated(el, records, spot, onSpot) {
  const row = make('div', 'undated');
  row.append(make('span', null, 'Year unknown:'));
  records.forEach((r) => {
    const item = make('button', 'undated-record');
    item.type = 'button';
    item.dataset.key = `undated:${r.rid}`;
    item.append(discIcon(r, 24, r.rid === spot), make('span', null, r.title));
    item.addEventListener('click', () => onSpot(r.rid));
    row.append(item);
  });
  el.append(row);
}

function recordCard(r, spot, onSpot) {
  const card = make('div', r.rid === spot ? 'record-card spot' : 'record-card');
  card.id = `record-${r.rid}`;
  const body = make('div', 'record-body');
  body.append(
    make('div', 'record-title', r.title),
    make('div', null, `${r.year ?? 'Year unknown'} · ${r.label}`),
    make('div', null, r.format + (r.reissue === 'yes' ? ' · reissue' : '')),
  );
  if (r.credited.toLowerCase() !== r.artist.toLowerCase()) body.append(make('div', null, `Credited to ${r.credited}`));
  body.append(make('div', null, [`Folder: ${r.folder}`, `Added ${r.added}`, r.notes].filter(Boolean).join(' · ')));
  if (/^\d+$/.test(r.discogs_id)) {
    const link = make('a', null, 'View on Discogs');
    link.href = `https://www.discogs.com/release/${r.discogs_id}`;
    link.target = '_blank';
    link.rel = 'noopener';
    body.append(link);
  }
  card.append(discIcon(r, 46, r.rid === spot), body);
  card.addEventListener('click', (event) => { if (!event.target.closest('a')) onSpot(r.rid); });
  return card;
}

function drawArtist(el, data, owned, { pick, spot }, onPick, onSpot) {
  const artist = data.artists.find((a) => a.artist === pick);
  const records = recordsBy(data.collection, pick);
  const totals = owned.get(pick);

  const top = make('div', 'crate-top');
  const name = make('h3', null, pick);
  name.id = 'crate-name';
  name.tabIndex = -1; // lets the page move the keyboard here after a pick
  const back = make('button', 'button', 'Show all crates');
  back.type = 'button';
  back.addEventListener('click', () => onPick(pick));
  top.append(name, back);

  const stats = totals
    ? [count(totals.records, 'record', 'records'), count(totals.lps, 'LP', 'LPs'), count(totals.singles, 'single', 'singles'), count(totals.reissues, 'reissue', 'reissues')].join(' · ')
    : 'Nothing by this artist in your crates yet.';
  el.append(top, make('p', 'sub', `${stats} · active ${artist.from}–${artist.to}`));

  const dated = records.filter((r) => r.year);
  const undated = records.filter((r) => !r.year);
  if (dated.length) drawShelf(el, artist, dated, spot, onSpot);
  if (undated.length) drawUndated(el, undated, spot, onSpot);

  const songs = artist.songs.split(' · ').filter(Boolean).map((song) => {
    const have = ownsSong(records, song);
    return make('span', have ? 'chip have' : 'chip', have ? `✓ ${song}` : song);
  });
  if (songs.length) el.append(...chipRow(records.length ? 'Key songs' : 'Start digging with', songs));
  if (records.length) el.append(make('p', 'sub note', '✓ means one of your records carries that title. Songs on albums with another title are not ticked.'));

  if (records.length) {
    const cards = make('div', 'records');
    cards.append(...records.map((r) => recordCard(r, spot, onSpot)));
    el.append(make('h4', 'small', 'On your shelf'), cards);
  }

  const others = connectedArtists(data.links, pick)
    .sort((a, b) => (owned.get(b)?.records ?? 0) - (owned.get(a)?.records ?? 0));
  if (others.length) {
    el.append(...chipRow('Connected artists, and what you own by them',
      others.map((n) => artistChip(n, owned.get(n)?.records ?? 'dig next', !owned.has(n), onPick))));
  }

  const albums = make('div', 'albums');
  el.append(make('h4', 'small', 'Studio albums'), albums);
  drawAlbums(albums, artist, records);
}

export function drawCrate(el, data, owned, state, onPick, onSpot) {
  el.replaceChildren();
  if (state.pick) drawArtist(el, data, owned, state, onPick, onSpot);
  else drawOverview(el, data, owned, onPick);
}
