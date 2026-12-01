// Starts the page: load the data, draw it, and redraw when the visitor chooses something.
import { loadData, headlineCounts, sceneCounts, ownedPerArtist, yearRange, filterArtists, filterLinks } from './data.js';
import { fillSceneMenu, drawSceneChart, drawTimeline, drawLinks, drawArtistTable } from './views.js';

const byId = (id) => document.getElementById(id);

// What the visitor has chosen right now. `pick` is the artist they clicked.
const state = { scene: '', query: '', pick: '' };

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
  const scenes = sceneCounts(data.artists);
  const years = yearRange(data.artists);

  function redraw() {
    // Redrawing replaces the buttons, so remember which one the keyboard was on.
    const focusKey = document.activeElement?.dataset?.key;

    const artists = filterArtists(data.artists, state);

    byId('scene').value = state.scene;
    byId('pick-label').textContent = state.pick ? `· ${state.pick}` : '';
    drawSceneChart(byId('scene-chart'), scenes, state.scene, setScene);
    drawLinks(byId('link-rows'), filterLinks(data.links, data.artists, state), state.pick, setPick);
    drawTimeline(byId('timeline'), artists, years, owned, state.pick, setPick);
    drawArtistTable(byId('artist-rows'), artists, owned, state.pick, setPick);

    if (focusKey) document.querySelector(`[data-key="${CSS.escape(focusKey)}"]`)?.focus({ preventScroll: true });
  }

  // Choosing the same scene or artist again switches it off.
  function setScene(scene) { state.scene = state.scene === scene ? '' : scene; redraw(); }
  function setPick(artist) { state.pick = state.pick === artist ? '' : artist; redraw(); }

  byId('search').addEventListener('input', (e) => { state.query = e.target.value.trim(); redraw(); });
  byId('scene').addEventListener('change', (e) => { state.scene = e.target.value; redraw(); });
  byId('clear').addEventListener('click', () => {
    state.scene = '';
    state.query = '';
    state.pick = '';
    byId('search').value = '';
    redraw();
  });

  drawCounts(data);
  fillSceneMenu(byId('scene'), scenes);
  // Some browsers keep typed text after a reload, so start from what the box holds.
  state.query = byId('search').value.trim();
  redraw();

  // Draw again when a chart gets wider or narrower (window resized, phone turned).
  // Starts empty so it also draws once after loading, when the page's scrollbar has appeared.
  const charts = [byId('scene-chart'), byId('timeline')];
  let drawnWidths = '';
  const observer = new ResizeObserver(() => {
    const widths = charts.map((el) => el.clientWidth).join();
    if (widths === drawnWidths) return;
    drawnWidths = widths;
    redraw();
  });
  charts.forEach((el) => observer.observe(el));
}

let data;
try {
  data = await loadData();
} catch (error) {
  console.error(error);
  showMessage("Couldn't load the data. If you are running this on your own computer, start a local server (see README.md).");
}
if (data) start(data);
