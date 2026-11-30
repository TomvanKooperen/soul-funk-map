// Starts the page: load the data, then fill it in.
import { loadData, headlineCounts } from './data.js';

function drawCounts(data) {
  const counts = headlineCounts(data);
  document.querySelectorAll('[data-count]').forEach((el) => {
    el.textContent = counts[el.dataset.count];
  });
}

function showMessage(text) {
  const el = document.getElementById('message');
  el.textContent = text;
  el.hidden = false;
}

try {
  drawCounts(await loadData());
} catch (error) {
  console.error(error);
  showMessage("Couldn't load the data. If you are running this on your own computer, start a local server (see README.md).");
}
