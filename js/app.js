// Starts the page: load the data, draw it, and redraw when a filter changes.
import { loadData, headlineCounts, sceneCounts, ownedPerArtist, filterArtists } from './data.js';
import { fillSceneMenu, drawArtistTable } from './views.js';

const byId = (id) => document.getElementById(id);

// What the visitor has chosen right now.
const state = { scene: '', query: '' };

function drawCounts(data) {
  const counts = headlineCounts(data);
  document.querySelectorAll('[data-count]').forEach((el) => {
    el.textContent = counts[el.dataset.count];
  });
}

function showMessage(text) {
  const el = byId('message');
  el.textContent = text;
  el.hidden = false;
}

function start(data) {
  const owned = ownedPerArtist(data.collection);

  function redraw() {
    byId('scene').value = state.scene;
    drawArtistTable(byId('artist-rows'), filterArtists(data.artists, state), owned);
  }

  byId('search').addEventListener('input', (e) => { state.query = e.target.value.trim(); redraw(); });
  byId('scene').addEventListener('change', (e) => { state.scene = e.target.value; redraw(); });
  byId('clear').addEventListener('click', () => {
    state.scene = '';
    state.query = '';
    byId('search').value = '';
    redraw();
  });

  drawCounts(data);
  fillSceneMenu(byId('scene'), sceneCounts(data.artists));
  // Some browsers keep typed text after a reload, so start from what the box holds.
  state.query = byId('search').value.trim();
  redraw();
}

let data;
try {
  data = await loadData();
} catch (error) {
  console.error(error);
  showMessage("Couldn't load the data. If you are running this on your own computer, start a local server (see README.md).");
}
if (data) start(data);
