// Draws the parts of the page. Each function only changes the element it is given.
// D3 (the charting library) is loaded by index.html and available as `d3`.

function make(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text != null) el.textContent = text;
  return el;
}

function messageRow(columns, text) {
  const cell = make('td', 'empty', text);
  cell.colSpan = columns;
  const row = make('tr');
  row.append(cell);
  return row;
}

// A clickable artist name. `key` lets the page find the button again after a redraw.
function artistButton(name, key, pick) {
  const button = make('button', 'name', name);
  button.type = 'button';
  button.dataset.key = key;
  button.setAttribute('aria-pressed', String(name === pick));
  return button;
}

export function fillSceneMenu(select, scenes) {
  select.replaceChildren(new Option('All scenes', ''), ...scenes.map((s) => new Option(s.scene, s.scene)));
}

export function drawSceneChart(el, scenes, selected, onSelect) {
  el.replaceChildren();
  const width = Math.max(260, el.clientWidth);
  const rowHeight = 20;
  const height = scenes.length * rowHeight;
  const svg = d3.select(el).append('svg')
    .attr('viewBox', `0 0 ${width} ${height}`).attr('height', height)
    .attr('role', 'group').attr('aria-label', 'Bar chart of how many artists sit in each scene');

  const bars = svg.selectAll('g').data(scenes).join('g')
    .attr('class', 'bar')
    .attr('transform', (d, i) => `translate(0,${i * rowHeight})`)
    .attr('role', 'button').attr('tabindex', 0)
    .attr('data-key', (d) => `scene:${d.scene}`)
    .attr('aria-pressed', (d) => String(d.scene === selected))
    .attr('aria-label', (d) => `${d.scene}, ${d.artists} ${d.artists === 1 ? 'artist' : 'artists'}`)
    .on('click', (event, d) => onSelect(d.scene))
    .on('keydown', (event, d) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      onSelect(d.scene);
    });

  // An invisible full-width box, so the whole row can be clicked.
  bars.append('rect').attr('class', 'hit').attr('width', width).attr('height', rowHeight).attr('rx', 4);
  const labels = bars.append('text').attr('class', 'label').attr('y', 14).attr('text-anchor', 'end').text((d) => d.scene)
    .classed('on', (d) => d.scene === selected);

  const longest = d3.max(labels.nodes(), (n) => n.getComputedTextLength());
  const left = longest + 12;
  labels.attr('x', left - 8);

  const x = d3.scaleLinear([0, d3.max(scenes, (d) => d.artists)], [0, width - left - 28]);
  // Square where the bar starts, rounded where it ends.
  bars.append('path')
    .attr('class', (d) => (!selected || d.scene === selected ? 'fill' : 'fill dim'))
    .attr('d', (d) => `M${left},4h${x(d.artists) - 4}a4,4 0 0 1 4,4v4a4,4 0 0 1 -4,4H${left}Z`);
  bars.append('text').attr('x', (d) => left + x(d.artists) + 5).attr('y', 14).text((d) => d.artists);
}

export function drawLinks(body, links, pick, onPick) {
  if (!links.length) {
    body.replaceChildren(messageRow(4, pick ? 'No direct links for this artist yet.' : 'No links match these filters.'));
    return;
  }
  body.replaceChildren(...links.map((link) => {
    const row = make('tr');
    ['from', 'to'].forEach((side) => {
      const button = artistButton(link[side], `${link.id}:${side}`, pick);
      button.addEventListener('click', () => onPick(link[side]));
      const cell = make('td');
      cell.append(button);
      row.append(cell);
    });
    const kind = make('td');
    kind.append(make('span', 'chip', link.kind));
    row.append(kind, make('td', null, link.detail));
    return row;
  }));
}

export function drawArtistTable(body, artists, owned, pick, onPick) {
  if (!artists.length) {
    body.replaceChildren(messageRow(6, 'No artists match these filters.'));
    return;
  }
  body.replaceChildren(...artists.map((a) => {
    const row = make('tr', a.artist === pick ? 'pickable on' : 'pickable');
    const name = make('th');
    name.scope = 'row';
    name.append(artistButton(a.artist, `artist:${a.artist}`, pick));
    row.append(
      name,
      make('td', 'num', a.from),
      make('td', 'num', a.to),
      make('td', null, a.scenes.replaceAll('; ', ' · ')),
      make('td', null, a.songs),
      make('td', 'num', owned.get(a.artist)?.records ?? ''),
    );
    // Clicks on the name button reach the row too, so one listener covers both.
    row.addEventListener('click', () => onPick(a.artist));
    return row;
  }));
}
