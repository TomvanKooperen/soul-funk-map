// Draws the parts of the page. Each function only changes the element it is given.

function make(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text != null) el.textContent = text;
  return el;
}

export function fillSceneMenu(select, scenes) {
  select.replaceChildren(new Option('All scenes', ''), ...scenes.map((s) => new Option(s.scene, s.scene)));
}

export function drawArtistTable(body, artists, owned) {
  if (!artists.length) {
    const cell = make('td', 'empty', 'No artists match these filters.');
    cell.colSpan = 6;
    const row = make('tr');
    row.append(cell);
    body.replaceChildren(row);
    return;
  }
  body.replaceChildren(...artists.map((a) => {
    const row = make('tr');
    const name = make('th', null, a.artist);
    name.scope = 'row';
    row.append(
      name,
      make('td', 'num', a.from),
      make('td', 'num', a.to),
      make('td', null, a.scenes.replaceAll('; ', ' · ')),
      make('td', null, a.songs),
      make('td', 'num', owned.get(a.artist)?.records ?? ''),
    );
    return row;
  }));
}
