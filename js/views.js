// Draws the parts of the page. Each function only changes the element it is given.
// D3 (the charting library) is loaded by index.html and available as `d3`.

export function make(tag, className, text) {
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

// Fingers need taller rows than a mouse does.
const touch = () => matchMedia('(pointer: coarse)').matches;

// Lets Enter and Space do the same as a click on a chart element.
function onActivate(selection, action) {
  selection
    .on('click', (event, d) => action(d))
    .on('keydown.activate', (event, d) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      action(d);
    });
}

// A vinyl record, drawn into an SVG. The line on its label makes the spinning visible.
export function drawDisc(parent, cx, cy, radius, labelColor, spin = false) {
  const disc = parent.append('g').attr('class', 'disc').attr('transform', `translate(${cx},${cy})`);
  const inner = disc.append('g').attr('class', spin ? 'spin' : null);
  inner.append('circle').attr('class', 'vinyl').attr('r', radius);
  if (radius > 7) {
    [0.82, 0.64].forEach((k) => inner.append('circle').attr('class', 'groove').attr('r', radius * k));
  }
  inner.append('circle').attr('r', radius * 0.45).style('fill', labelColor);
  if (spin) inner.append('line').attr('class', 'mark').attr('y1', -radius * 0.2).attr('y2', -radius * 0.42);
  inner.append('circle').attr('class', 'hole').attr('r', Math.max(1, radius * 0.1));
  return disc;
}

const recordsText = (n) => `${n} ${n === 1 ? 'record' : 'records'} in your crate`;

export function fillSceneMenu(select, scenes) {
  select.replaceChildren(new Option('All scenes', ''), ...scenes.map((s) => new Option(s.scene, s.scene)));
}

export function drawSceneChart(el, scenes, selected, onSelect) {
  el.replaceChildren();
  const width = Math.max(200, el.clientWidth);
  const rowHeight = touch() ? 28 : 20;
  const middle = rowHeight / 2;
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
    .call(onActivate, (d) => onSelect(d.scene));

  // An invisible full-width box, so the whole row can be clicked.
  bars.append('rect').attr('class', 'hit').attr('width', width).attr('height', rowHeight).attr('rx', 4);
  const labels = bars.append('text').attr('class', 'label').attr('y', middle + 4).attr('text-anchor', 'end').text((d) => d.scene)
    .classed('on', (d) => d.scene === selected);

  const longest = d3.max(labels.nodes(), (n) => n.getComputedTextLength());
  const left = longest + 12;
  labels.attr('x', left - 8);

  const x = d3.scaleLinear([0, d3.max(scenes, (d) => d.artists)], [0, width - left - 28]);
  // Square where the bar starts, rounded where it ends.
  bars.append('path')
    .attr('class', (d) => (!selected || d.scene === selected ? 'fill' : 'fill dim'))
    .attr('d', (d) => `M${left},${middle - 6}h${x(d.artists) - 4}a4,4 0 0 1 4,4v4a4,4 0 0 1 -4,4H${left}Z`);
  bars.append('text').attr('x', (d) => left + x(d.artists) + 5).attr('y', middle + 4).text((d) => d.artists);
}

export function drawTimeline(el, artists, [firstYear, lastYear], owned, pick, onPick) {
  el.replaceChildren();
  if (!artists.length) {
    el.append(make('p', 'empty', 'No artists match these filters.'));
    return;
  }
  const width = Math.max(200, el.clientWidth);
  const rowHeight = touch() ? 28 : 18;
  const middle = rowHeight / 2;
  const top = 24;
  const bottom = top + artists.length * rowHeight;
  const axisBelow = artists.length > 20; // repeat the years under a long timeline
  const height = bottom + (axisBelow ? 24 : 4);
  const svg = d3.select(el).append('svg')
    .attr('viewBox', `0 0 ${width} ${height}`).attr('height', height)
    .attr('role', 'group').attr('aria-label', "Timeline of each artist's active years. Use the up and down arrow keys to move between artists.");

  const left = Math.min(220, width * 0.36);
  // A bar runs to the end of its last year, so the axis does too.
  const x = d3.scaleLinear([firstYear, lastYear + 1], [left, width - 40]);

  const decades = d3.range(Math.ceil(firstYear / 10) * 10, lastYear + 1, 10);
  svg.append('g').selectAll('line').data(decades).join('line').attr('class', 'grid')
    .attr('x1', x).attr('x2', x).attr('y1', top - 4).attr('y2', bottom);
  (axisBelow ? [14, bottom + 18] : [14]).forEach((y) => {
    svg.append('g').selectAll('text').data(decades.filter((d) => width > 560 || d % 20 === 0)).join('text')
      .attr('x', x).attr('y', y).attr('text-anchor', 'middle').text((d) => d);
  });

  // Tab stops once in the timeline: at the picked artist, or else the first one.
  const tabStop = artists.some((a) => a.artist === pick) ? pick : artists[0].artist;
  const rows = svg.append('g').selectAll('g').data(artists).join('g')
    .attr('class', (d) => (pick && d.artist !== pick ? 'bar faded' : 'bar'))
    .attr('transform', (d, i) => `translate(0,${top + i * rowHeight})`)
    .attr('role', 'button').attr('tabindex', (d) => (d.artist === tabStop ? 0 : -1))
    .attr('data-key', (d) => `timeline:${d.artist}`)
    .attr('aria-pressed', (d) => String(d.artist === pick))
    .attr('aria-label', (d) => `${d.artist}, ${d.from} to ${d.to}, ${d.scenes.replaceAll('; ', ', ')}, ${recordsText(owned.get(d.artist)?.records ?? 0)}`)
    .call(onActivate, (d) => onPick(d.artist))
    .on('keydown.move', (event) => {
      const next = { ArrowDown: 'nextElementSibling', ArrowUp: 'previousElementSibling' }[event.key];
      if (!next) return;
      event.preventDefault();
      event.currentTarget[next]?.focus();
    });

  rows.append('rect').attr('class', 'hit').attr('width', width).attr('height', rowHeight).attr('rx', 4);
  rows.append('text').attr('class', 'label').attr('x', left - 8).attr('y', middle + 4).attr('text-anchor', 'end')
    .classed('on', (d) => d.artist === pick)
    .text((d) => d.artist)
    .each(function shorten(d) {
      // Too long for its space? Cut letters until it fits. The pop-up shows the full name.
      let name = d.artist;
      while (this.getComputedTextLength() > left - 12) {
        name = name.slice(0, -1);
        this.textContent = `${name.trimEnd()}…`;
      }
    });
  rows.append('rect').attr('class', (d) => (d.active === 'yes' ? 'fill' : 'fill ended'))
    .attr('x', (d) => x(d.from)).attr('y', middle - 5).attr('height', 10).attr('rx', 2)
    .attr('width', (d) => x(d.end_year + 1) - x(d.from));
  rows.filter((d) => owned.has(d.artist)).each(function addDisc(d) {
    const end = x(d.end_year + 1) + 10;
    drawDisc(d3.select(this), end, middle, 6, 'var(--accent)');
    d3.select(this).append('text').attr('x', end + 9).attr('y', middle + 4).text(owned.get(d.artist).records);
  });

  const tip = make('div', 'tip');
  tip.hidden = true;
  el.append(tip);
  function showTip(d, left0, top0) {
    const n = owned.get(d.artist)?.records;
    tip.replaceChildren(
      make('strong', null, d.artist),
      make('div', null, `${d.from}–${d.to}`),
      make('div', null, d.scenes.replaceAll('; ', ' · ')),
      make('div', null, n ? recordsText(n) : 'Not in your crate yet'),
    );
    tip.hidden = false;
    tip.style.left = `${Math.max(0, Math.min(left0, el.clientWidth - tip.offsetWidth))}px`;
    tip.style.top = `${top0}px`;
  }
  const hideTip = () => { tip.hidden = true; };
  rows
    .on('pointermove', (event, d) => {
      const [px, py] = d3.pointer(event, el);
      showTip(d, px + 12, py + 16);
    })
    .on('pointerleave', hideTip)
    .on('focus', (event, d) => {
      if (!event.currentTarget.matches(':focus-visible')) return;
      showTip(d, x(d.from), top + (artists.indexOf(d) + 1) * rowHeight + 4);
    })
    .on('blur', hideTip);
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
