// The admin page: add and edit artists and their links. Saving goes through admin/server.py.
import { searchArtists, releaseYears, artistPage } from '../js/musicbrainz.js';

const $ = (id) => document.getElementById(id);
const THIS_YEAR = new Date().getFullYear();

function make(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text != null) el.textContent = text;
  return el;
}

// Same as plain() in admin/server.py: "The J.B.'s" and "J.B.'s" become the same text.
function plain(name) {
  return name.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('&', ' and ')
    .replace(/['"’.]/g, '').replace(/[^a-z0-9]+/g, ' ').replace(/\bthe\b/g, ' ').replace(/\s+/g, ' ').trim();
}

let artists = [];
let links = [];
let editing = null; // the name of the artist being edited, or null for a new one
let serverUp = false;

function showStatus(text, good = false) {
  const el = $('status');
  el.textContent = text;
  el.className = good ? 'message good' : 'message';
  el.hidden = !text;
}

async function loadRows(name) {
  const response = await fetch(`../data/${name}.json`, { cache: 'no-cache' });
  if (!response.ok) throw new Error(`data/${name}.json: ${response.status}`);
  return (await response.json()).rows;
}

async function load() {
  [artists, links] = await Promise.all([loadRows('artists'), loadRows('links')]);
  let list = [];
  try {
    const response = await fetch('/api/status', { cache: 'no-cache' });
    serverUp = response.ok;
    if (serverUp) list = (await response.json()).list;
  } catch {
    serverUp = false;
  }
  if (!serverUp) showStatus('The admin server isn\'t running, so nothing can be saved. Start it in the project folder with: python admin/server.py');
  drawTodo(list);
  drawRows();
  fillChoices();
}

// ---- Names from my list that aren't on the map ----

function drawTodo(list) {
  const onMap = new Map(artists.map((a) => [plain(a.artist), a.artist]));
  const missing = [];
  const near = [];
  [...new Set(list)].forEach((name) => {
    const key = plain(name);
    if (onMap.has(key)) return;
    // "Martha Reeves and the Vandellas" is probably "Martha & the Vandellas": all words of one are in the other.
    const words = new Set(key.split(' '));
    const like = [...onMap].find(([other]) => {
      const otherWords = other.split(' ');
      return otherWords.every((w) => words.has(w)) || [...words].every((w) => otherWords.includes(w));
    });
    if (like) near.push([name, like[1]]);
    else missing.push(name);
  });

  const box = $('todo-list');
  box.replaceChildren();
  const group = (title, items) => {
    const div = make('div', 'todo-group');
    const chips = make('div', 'chips');
    chips.append(...items);
    div.append(make('h3', 'small', title), chips);
    box.append(div);
  };
  if (!list.length) box.append(make('p', 'sub', serverUp ? 'Your list is empty or missing.' : 'Your list shows when the admin server is running.'));
  else if (!missing.length) box.append(make('p', 'sub', 'Nothing left to add: every name on your list is on the map.'));
  if (missing.length) {
    group(`${missing.length} to add`, missing.map((name) => {
      const chip = make('button', 'chip', name);
      chip.type = 'button';
      chip.addEventListener('click', () => openEditor(null, name));
      return chip;
    }));
  }
  if (near.length) {
    group('Probably already on the map under another spelling', near.map(([name, other]) => make('span', 'chip dim', `${name} → ${other}`)));
  }
}

// ---- The list of artists ----

function linkCount(name) {
  return links.filter((l) => l.from === name || l.to === name).length;
}

function drawRows() {
  const query = plain($('filter').value);
  const rows = artists.filter((a) => !query || plain(a.artist).includes(query))
    .sort((a, b) => a.artist.localeCompare(b.artist));
  $('rows').replaceChildren(...rows.map((a) => {
    const tr = make('tr');
    const name = make('button', 'name', a.artist);
    name.type = 'button';
    name.addEventListener('click', () => openEditor(a.artist));
    const th = make('th');
    th.scope = 'row';
    th.append(name);
    tr.append(th, make('td', 'num', `${a.from}–${a.to}`), make('td', null, a.scenes),
      make('td', 'num', linkCount(a.artist)), make('td', null, a.mbid ? 'chosen' : ''));
    return tr;
  }));
  $('list-title').textContent = `Artists on the map (${artists.length})`;
}

// Suggestions for the scene checkboxes and the link fields.
function fillChoices() {
  $('artist-names').replaceChildren(...artists.map((a) => {
    const option = make('option');
    option.value = a.artist;
    return option;
  }));
  $('link-kinds').replaceChildren(...[...new Set(links.map((l) => l.kind))].sort().map((kind) => {
    const option = make('option');
    option.value = kind;
    return option;
  }));
}

const allScenes = () => [...new Set(artists.flatMap((a) => a.scenes.split('; ').filter(Boolean)))].sort();

function sceneBox(scene, checked) {
  const label = make('label', 'check');
  const box = make('input');
  box.type = 'checkbox';
  box.value = scene;
  box.checked = checked;
  label.append(box, scene);
  return label;
}

// ---- The form ----

function linkRow(link = { outgoing: true, other: '', kind: '', detail: '' }) {
  const row = make('div', 'link-row');
  const direction = make('select');
  direction.setAttribute('aria-label', 'Direction');
  [['out', 'This artist →'], ['in', '→ This artist']].forEach(([value, text]) => {
    const option = make('option', null, text);
    option.value = value;
    direction.append(option);
  });
  direction.value = link.outgoing ? 'out' : 'in';
  const field = (value, label, list) => {
    const input = make('input');
    input.value = value;
    input.placeholder = label;
    input.setAttribute('aria-label', label);
    if (list) input.setAttribute('list', list);
    return input;
  };
  const remove = make('button', 'button', 'Remove');
  remove.type = 'button';
  remove.addEventListener('click', () => row.remove());
  row.append(direction, field(link.other, 'Other artist', 'artist-names'), field(link.kind, 'Kind, e.g. Wrote', 'link-kinds'),
    field(link.detail, 'One line of explanation'), remove);
  return row;
}

function openEditor(name, newName = '') {
  editing = name;
  const artist = artists.find((a) => a.artist === name);
  $('editor-title').textContent = artist ? `Edit ${artist.artist}` : 'Add an artist';
  $('f-name').value = artist?.artist ?? newName;
  $('f-mbid').value = artist?.mbid ?? '';
  $('f-from').value = artist?.from ?? '';
  $('f-active').checked = artist?.active === 'yes';
  $('f-to').value = artist && artist.active !== 'yes' ? artist.end_year : '';
  $('f-to').disabled = $('f-active').checked;
  const mine = artist ? artist.scenes.split('; ') : [];
  $('f-scenes').replaceChildren(...allScenes().map((s) => sceneBox(s, mine.includes(s))));
  $('f-songs').value = artist ? artist.songs.split(' · ').join('\n') : '';
  $('f-links').replaceChildren(...links.filter((l) => l.from === name || l.to === name)
    .map((l) => linkRow({ outgoing: l.from === name, other: l.from === name ? l.to : l.from, kind: l.kind, detail: l.detail })));
  $('mb-results').replaceChildren();
  $('mb-note').textContent = '';
  $('delete').hidden = !artist;
  $('editor').hidden = false;
  $('editor').scrollIntoView({ block: 'start' });
  $('f-name').focus();
}

function closeEditor() {
  $('editor').hidden = true;
  editing = null;
}

function formData() {
  const active = $('f-active').checked;
  return {
    original: editing,
    artist: {
      artist: $('f-name').value,
      from: $('f-from').value,
      to: active ? 'now' : $('f-to').value,
      scenes: [...$('f-scenes').querySelectorAll('input:checked')].map((box) => box.value),
      songs: $('f-songs').value.split('\n'),
      mbid: $('f-mbid').value,
    },
    links: [...$('f-links').children].map((row) => {
      const [direction, other, kind, detail] = row.querySelectorAll('select, input');
      return { outgoing: direction.value === 'out', other: other.value.trim(), kind: kind.value, detail: detail.value };
    }).filter((l) => l.other || l.kind || l.detail),
  };
}

async function send(path, body) {
  const button = document.activeElement;
  document.querySelectorAll('.actions button').forEach((b) => { b.disabled = true; });
  showStatus('Saving…');
  try {
    const response = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const answer = await response.json().catch(() => ({ message: `The server answered ${response.status}.` }));
    showStatus(answer.message, answer.ok);
    if (answer.ok) {
      closeEditor();
      await load();
    }
  } catch {
    showStatus('Couldn\'t reach the admin server. Is python admin/server.py still running?');
  } finally {
    document.querySelectorAll('.actions button').forEach((b) => { b.disabled = false; });
    if (button?.isConnected && !$('editor').hidden) button.focus();
  }
}

// ---- MusicBrainz: choose the artist by hand, then suggest years ----

function describe(found) {
  const span = found['life-span'] ?? {};
  const years = [span.begin?.slice(0, 4), span.ended ? (span.end?.slice(0, 4) ?? 'ended') : ''].filter(Boolean).join('–');
  return [found.disambiguation, found.type, found.country, years && `${found.type === 'Person' ? 'lived' : 'existed'} ${years}${span.ended ? '' : '–'}`]
    .filter(Boolean).join(' · ');
}

async function findOnMusicBrainz() {
  const name = $('f-name').value.trim();
  if (!name) {
    $('mb-note').textContent = 'Type a name first.';
    return;
  }
  $('mb-note').textContent = 'Searching MusicBrainz…';
  $('mb-results').replaceChildren();
  try {
    const found = await searchArtists(name);
    if (!found.length) {
      $('mb-note').textContent = 'MusicBrainz found nobody with that name.';
      return;
    }
    $('mb-note').textContent = 'Choose the right one. Check the description: several artists can share a name.';
    $('mb-results').replaceChildren(...found.map((artist) => {
      const row = make('div', 'mb-choice');
      const choose = make('button', 'button', 'Choose');
      choose.type = 'button';
      choose.addEventListener('click', () => chooseFromMusicBrainz(artist));
      const link = make('a', null, artist.name);
      link.href = artistPage(artist.id);
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      const text = make('span');
      text.append(link, ` ${describe(artist)}`);
      row.append(choose, text);
      return row;
    }));
  } catch (error) {
    console.error(error);
    $('mb-note').textContent = 'Couldn\'t reach MusicBrainz. It may be busy; try again in a moment.';
  }
}

async function chooseFromMusicBrainz(artist) {
  $('f-mbid').value = artist.id;
  $('mb-results').replaceChildren();
  $('mb-note').textContent = `Chose ${artist.name} (${describe(artist)}). Looking up their releases…`;
  let years = null;
  try {
    years = await releaseYears(artist.id);
  } catch (error) {
    console.error(error);
  }
  const span = artist['life-span'] ?? {};
  const ended = span.ended ? Number(span.end?.slice(0, 4)) || null : null;
  const facts = [];
  if (years) facts.push(`own releases ${years.first}–${years.latest}`);
  if (ended) facts.push(`${artist.type === 'Person' ? 'died' : 'ended'} ${ended}`);
  // Suggestions only fill empty fields, so nothing you typed is overwritten.
  const from = years?.first ?? (artist.type === 'Group' ? Number(span.begin?.slice(0, 4)) || null : null);
  if (from && !$('f-from').value) $('f-from').value = from;
  if (!$('f-to').value && !$('f-active').checked) {
    if (ended) $('f-to').value = ended;
    else if (years && years.latest >= THIS_YEAR - 10) $('f-active').checked = true;
    else if (years) $('f-to').value = years.latest;
    $('f-to').disabled = $('f-active').checked;
  }
  $('mb-note').textContent = `Chose ${artist.name}. MusicBrainz says: ${facts.join(', ') || 'no dates'}. `
    + 'Empty year fields were filled in from this. Please check them: first releases and end years on MusicBrainz are not always complete.';
}

// ---- Wiring ----

$('new').addEventListener('click', () => openEditor(null));
$('cancel').addEventListener('click', closeEditor);
$('filter').addEventListener('input', drawRows);
$('mb-find').addEventListener('click', findOnMusicBrainz);
$('f-active').addEventListener('change', () => { $('f-to').disabled = $('f-active').checked; });
$('add-link').addEventListener('click', () => {
  const row = linkRow();
  $('f-links').append(row);
  row.querySelector('input').focus();
});
$('add-scene').addEventListener('click', () => {
  const scene = $('f-new-scene').value.trim();
  if (!scene) return;
  const existing = [...$('f-scenes').querySelectorAll('input')].find((box) => box.value.toLowerCase() === scene.toLowerCase());
  if (existing) existing.checked = true;
  else $('f-scenes').append(sceneBox(scene, true));
  $('f-new-scene').value = '';
});
$('f-new-scene').addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    $('add-scene').click();
  }
});
$('form').addEventListener('submit', (event) => {
  event.preventDefault();
  send('/api/save-artist', formData());
});
$('delete').addEventListener('click', () => {
  const count = linkCount(editing);
  if (window.confirm(`Delete ${editing}${count ? ` and its ${count} link${count === 1 ? '' : 's'}` : ''}? This can be undone with git, not here.`)) {
    send('/api/delete-artist', { name: editing });
  }
});

load().catch((error) => {
  console.error(error);
  showStatus('Couldn\'t load the data files. Is the admin server running?');
});
